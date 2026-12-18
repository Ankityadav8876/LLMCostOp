import compression from "compression";
import express from "express";
import { PGlite } from "@electric-sql/pglite";
import pg from "pg";
import { readFileSync } from "node:fs";
import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";
import { z } from "zod";
import { intake, lines, report, money, type Report } from "./engine";
import { prompt } from "./prompt";

const env = process.env,
	port = Number(env.PORT || 3000);
const origin = new URL(env.PUBLIC_URL || `http://localhost:${port}`).origin;
export const db: {
	query: (q: string, p: unknown[]) => Promise<{ rows: unknown[] }>;
	close?: () => Promise<void>;
} = env.DATABASE_URL
	? new pg.Pool({ connectionString: env.DATABASE_URL })
	: new PGlite(env.DATA_DIR || ".data");
const sql = async (query: string, params: unknown[] = []) =>
	(await db.query(query, params)).rows as Record<string, unknown>[];
await sql(
	"CREATE TABLE IF NOT EXISTS reports(id uuid PRIMARY KEY, result jsonb NOT NULL, created timestamptz DEFAULT now())",
);
await sql(
	"CREATE TABLE IF NOT EXISTS leads(id uuid PRIMARY KEY, report uuid REFERENCES reports, contact jsonb NOT NULL, delivered boolean DEFAULT false, created timestamptz DEFAULT now())",
);
await sql(
	"CREATE TABLE IF NOT EXISTS quotas(bucket text PRIMARY KEY, hits integer, created timestamptz DEFAULT now())",
);
async function allowed(bucket: string, max: number) {
	const rows = await sql(
		"INSERT INTO quotas VALUES($1,1,now()) ON CONFLICT(bucket) DO UPDATE SET hits=quotas.hits+1 WHERE quotas.hits<$2 RETURNING hits",
		[bucket, max],
	);
	return rows.length > 0;
}
const app = express();
app.use(compression());
app.use(
	"/assets",
	express.static("dist/assets", { maxAge: "1y", immutable: true }),
);
app.get("/healthz", async (_req, res) => {
	await sql("SELECT 1");
	res.json({ status: "ok" });
});
app.disable("x-powered-by");
if (env.PROXY_HOPS) app.set("trust proxy", Number(env.PROXY_HOPS));
app.use(express.json({ limit: "16kb" }));
app.use("/api", async (req, res, next) => {
	res.set("Cache-Control", "no-store");
	if (req.method === "POST") {
		const ip = createHash("sha256")
			.update(req.ip || "unknown")
			.digest("hex");
		const endpoint = req.path.toLowerCase().replace(/\/+$/, "");
		const key =
			endpoint === "/intake" ? "ai" : endpoint === "/leads" ? "lead" : "report";
		if (
			!(await allowed(
				key + ip + Math.floor(Date.now() / 3600000),
				key === "report" ? 60 : 5,
			))
		) {
			res
				.status(429)
				.json({ error: "Hourly limit reached. Try again next hour." });
			return;
		}
	}
	next();
});
app.post("/api/reports", async (req, res) => {
	const result = report(lines.parse(req.body));
	const id = randomUUID();
	await sql("INSERT INTO reports(id,result) VALUES ($1,$2)", [
		id,
		JSON.stringify(result),
	]);
	res.json({ id, result });
});
async function get(id: string) {
	if (!z.uuid().safeParse(id).success) return;
	return (await sql("SELECT result FROM reports WHERE id=$1", [id]))[0]
		?.result as Report | undefined;
}
app.get("/api/reports/:id", async (req, res) => {
	const result = await get(req.params.id);
	if (!result) {
		res.status(404).json({ error: "Report not found." });
		return;
	}
	res.json(result);
});
app.post("/api/intake", async (req, res) => {
	const description = z
		.string()
		.trim()
		.min(5)
		.max(1200)
		.parse(req.body?.description);
	const fallback = " Enter your workload manually below.";
	if (!env.GROQ_API_KEY) {
		res.status(503).json({ error: `AI intake is offline.${fallback}` });
		return;
	}
	// Reserve $0.05 before every attempt, including timeouts. No retries.
	if (
		Buffer.byteLength(prompt + description) > 16000 ||
		!(await allowed(`daily:${new Date().toISOString().slice(0, 10)}`, 100))
	) {
		res.status(429).json({ error: `Daily AI budget reached.${fallback}` });
		return;
	}
	try {
		const response = await fetch(
			"https://api.groq.com/openai/v1/chat/completions",
			{
				method: "POST",
				signal: AbortSignal.timeout(15000),
				headers: {
					Authorization: `Bearer ${env.GROQ_API_KEY}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					model: "openai/gpt-oss-20b",
					reasoning_effort: "low",
					max_completion_tokens: 2200,
					response_format: { type: "json_object" },
					messages: [
						{ role: "system", content: prompt },
						{ role: "user", content: description },
					],
				}),
			},
		);
		if (!response.ok) throw new Error("Intake service unavailable");
		const data = await response.json();
		res.json(intake.parse(JSON.parse(data.choices[0].message.content)));
	} catch {
		res
			.status(502)
			.json({ error: `AI couldn't extract reliable values.${fallback}` });
	}
});
const contact = z.strictObject({
	email: z.email().max(254),
	company: z.string().max(100),
	role: z.string().max(80),
	band: z.string().max(30),
	intent: z.enum(["report", "alerts", "call"]),
});
app.post("/api/leads", async (req, res) => {
	const id = z.uuid().parse(req.body?.id);
	const details = contact.parse(req.body.contact);
	const result = await get(id);
	if (!result) {
		res.status(404).json({ error: "Report not found." });
		return;
	}
	const key = randomUUID();
	await sql("INSERT INTO leads(id,report,contact) VALUES($1,$2,$3)", [
		key,
		id,
		JSON.stringify(details),
	]);
	let delivered = false;
	if (env.RESEND_API_KEY && env.EMAIL_FROM && env.PUBLIC_URL) {
		try {
			const response = await fetch("https://api.resend.com/emails", {
				method: "POST",
				signal: AbortSignal.timeout(10000),
				headers: {
					Authorization: `Bearer ${env.RESEND_API_KEY}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					from: env.EMAIL_FROM,
					to: [details.email],
					subject: "Your Tokenwise savings report",
					text:
						"Estimated monthly savings of " +
						money(result.savings) +
						". View your public report at " +
						origin +
						"/r/" +
						id,
				}),
			});
			delivered = response.ok;
			if (delivered)
				await sql("UPDATE leads SET delivered=true WHERE id=$1", [key]);
		} catch {
			/* Durable lead remains available for follow-up. */
		}
	}
	res.json({ delivered });
});

app.get("/r/:id", async (req, res) => {
	const result = await get(req.params.id);
	if (!result) {
		res.status(404).send("Report not found");
		return;
	}
	const url = `${origin}/r/${req.params.id}`,
		title = `${money(result.savings)} potential monthly savings | Tokenwise`;
	res.send(
		readFileSync("dist/index.html", "utf8").replace(
			"<!--meta-->",
			`<meta property="og:type" content="website"><meta property="og:url" content="${url}"><meta property="og:title" content="${title}"><meta property="og:image" content="${url}/card.png"><meta name="twitter:card" content="summary_large_image"><meta name="twitter:title" content="${title}"><meta name="twitter:image" content="${url}/card.png">`,
		),
	);
});
app.get("/r/:id/card.png", async (req, res) => {
	const result = await get(req.params.id);
	if (!result) {
		res.sendStatus(404);
		return;
	}
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="#10362e"/><g fill="white" font-family="sans-serif"><text x="85" y="120" font-size="52">Tokenwise</text><text x="85" y="330" font-size="90" font-weight="bold">${money(result.savings)}</text><text x="85" y="420" font-size="45">Potential monthly LLM savings</text><text x="85" y="550" font-size="32">Compare six providers · Powered by Meterline</text></g></svg>`;
	res
		.set("Cache-Control", "public,max-age=86400")
		.type("png")
		.send(await sharp(Buffer.from(svg)).png().toBuffer());
});
app.use(express.static("dist"));
const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
	const bad =
		err instanceof z.ZodError || err.status === 400 || err.status === 413;
	res.status(bad ? 400 : 500).json({
		error: bad
			? "Check your entries and try again."
			: "Unable to complete request. Please retry.",
	});
};
app.use(errors);
export const server = app.listen(port, env.HOST || "127.0.0.1", () =>
	console.log(`Tokenwise ${origin}`),
);
