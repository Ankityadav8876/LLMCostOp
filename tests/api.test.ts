import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { initial } from "../shared/engine";

Object.assign(process.env, {
	PORT: "0",
	HOST: "127.0.0.1",
	DATABASE_URL: "",
	DATA_DIR: "memory://",
	PUBLIC_URL: "https://reports.example.org",
	GROQ_API_KEY: "test",
	RESEND_API_KEY: "test",
	EMAIL_FROM: "test@example.org",
	PROXY_HOPS: "0",
});
const { server } = await import("../server/src/index");
const { db } = await import("../server/src/database");
if (!server.listening) await once(server, "listening");
const address = server.address();
if (!address || typeof address === "string") throw Error("Missing test port");
const origin = `http://127.0.0.1:${address.port}`;
const localFetch = globalThis.fetch;
const post = (path: string, body: unknown) =>
	localFetch(`${origin}/api/${path}`, {
		method: "POST",
		headers: { "content-type": "application/json" },
		body: JSON.stringify(body),
	});
let calls = 0;
let sent = "";
const data = { workloads: [{ ...initial, inferred: ["input", "output"] }] };
globalThis.fetch = async (url, options) => {
	const content = String(options?.body);
	if (String(url) === "https://api.resend.com/emails") {
		sent = content;
		return Response.json({ id: "provider-id" });
	}
	if (String(url) !== "https://api.groq.com/openai/v1/chat/completions")
		throw Error("Unexpected outbound request");
	calls++;
	const payload = JSON.parse(content);
	if (payload.messages[1].content === "timeout")
		throw new DOMException("Timeout", "TimeoutError");
	const output =
		payload.messages[1].content === "invalid" ? { workloads: [] } : data;
	return Response.json({
		choices: [{ message: { content: JSON.stringify(output) } }],
	});
};
beforeEach(async () => {
	await db.query("DELETE FROM quotas", []);
});
after(async () => {
	globalThis.fetch = localFetch;
	server.close();
	await db.close?.();
});
test("AI success returns editable lines, invalid output and timeout return manual fallback", async () => {
	const res = await post("intake", { description: "monthly chat" });
	assert.deepEqual(await res.json(), data);
	for (const description of ["invalid", "timeout"]) {
		const failed = await post("intake", { description });
		assert.equal(failed.status, 502);
		assert.match(await failed.text(), /manually/);
	}
});
test("rejects oversize description and exhausted global budget before provider dispatch", async () => {
	const before = calls;
	assert.equal(
		(await post("intake", { description: "a".repeat(1201) })).status,
		400,
	);
	await db.query("INSERT INTO quotas(bucket,hits) VALUES ($1,100)", [
		`daily:${new Date().toISOString().slice(0, 10)}`,
	]);
	const response = await post("intake", { description: "monthly chat" });
	assert.equal(response.status, 429);
	assert.match(await response.text(), /Daily AI budget/);
	assert.equal(calls, before);
});
test("IP limit also covers alternate capitalization and trailing slash", async () => {
	for (let i = 0; i < 5; i++)
		assert.equal((await post("intake", {})).status, 400);
	const res = await post("INTAKE/", { description: "monthly chat" });
	assert.equal(res.status, 429);
	assert.match(await res.text(), /Hourly limit/);
});
test("email alone is enough to request a report", async () => {
	const { id } = await (await post("reports", [initial])).json();
	const response = await post("leads", {
		id,
		contact: { email: "solo@example.org" },
	});
	assert.ok(response.ok);
	assert.match(sent, /solo@example\.org/);
});
test("email uses canonical public URL, stored contact stays private and lead limit holds", async () => {
	const { id } = await (await post("reports", [initial])).json();
	const contact = {
		email: "dev@example.org",
		role: "Engineer",
		company: "Private Ltd",
		band: "Under $1k",
		intent: "report",
	};
	const res = await post("leads", { id, contact });
	assert.deepEqual(await res.json(), { delivered: true });
	assert.ok(sent.includes(`https://reports.example.org/r/${id}`));
	assert.deepEqual(JSON.parse(sent).to, [contact.email]);
	const saved = await db.query(
		"SELECT contact,delivered FROM leads WHERE report=$1",
		[id],
	);
	assert.deepEqual(saved.rows, [{ contact, delivered: true }]);
	const publicData = await (
		await localFetch(`${origin}/api/reports/${id}`)
	).text();
	assert.ok(
		!publicData.includes(contact.company) &&
			!publicData.includes(contact.email),
	);
	for (let i = 0; i < 4; i++)
		assert.equal(
			(
				await post("leads", {
					id,
					contact: { ...contact, company: "x".repeat(101) },
				})
			).status,
			400,
		);
	assert.equal((await post("leads/", { id, contact })).status, 429);
});
