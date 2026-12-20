import { savingsSummary, cacheMinimum } from "../shared/engine";
import { test } from "node:test";
import { postgresOptions } from "../server/src/postgres";
import assert from "node:assert/strict";
test("Neon DNS fallback requires explicit opt-in and keeps TLS hostname verification", () => {
	const uri = "postgresql://example.neon.tech/db?sslmode=require";
	const normal = postgresOptions(uri, "");
	assert.equal(normal.stream, undefined);
	const local = postgresOptions(uri, "google");
	assert.equal(typeof local.stream, "function");
	const target = new URL(local.connectionString ?? "");
	assert.equal(target.hostname, "example.neon.tech");
	assert.equal(target.searchParams.get("sslmode"), "verify-full");
	assert.equal(local.enableChannelBinding, true);
});
test("other PostgreSQL servers keep their connection and resolver settings", () => {
	const uri = "postgresql://localhost:5432/test";
	const config = postgresOptions(uri, "google");
	assert.equal(config.connectionString, uri);
	assert.equal(config.stream, undefined);
});
import {
	initial,
	estimate,
	report,
	models,
	qualities,
	intake,
	tasks,
	lines,
} from "../shared/engine";
test("per-million units", () => assert.equal(estimate(initial).current, 3200));
test("a single request cannot be split across models or batched fractionally", () => {
	const row = estimate({
		...initial,
		model: "Mistral 5 Flash",
		requests: 1,
		batch: 50,
	});
	assert.equal(row.route, false);
	assert.equal(row.alternatives.routeCost, null);
	assert.equal(row.changes["Batch processing"], 0);
});
test("a cache miss on each routed model is charged independently", () => {
	const line = {
		...initial,
		model: "Mistral 5 Flash",
		requests: 4,
		input: 3500,
		prefix: 60,
		batch: 0,
	};
	const row = estimate(line);
	assert.equal(row.route, true);
	assert.equal(row.routedRequests, 1);
	assert.ok(
		Math.abs(
			row.changes["Prompt caching"] - (2 * 2100 * (0.21 - 0.025)) / 1e6,
		) < 1e-12,
	);
});
test("full batch pricing replaces smaller cache savings in the attribution", () => {
	const row = estimate({
		...initial,
		quality: qualities[2],
		input: 5000,
		prefix: 85,
		output: 6000,
		batch: 100,
	});
	assert.equal(row.changes["Prompt caching"], 0);
	assert.equal(row.changes["Batch processing"], row.options[0].base / 2);
});
test("CSV rejects contradictory volume and duplicate headers", async () => {
	const { parseUsage } = await import("../client/src/usage");
	assert.throws(() =>
		parseUsage(
			"model,requests,input_tokens,output_tokens\ngpt-6-luna,0,1,5\ngpt-6-luna,2,100,20",
		),
	);
	assert.throws(() =>
		parseUsage(
			"model,requests,input_tokens,input_tokens,output_tokens\ngpt-6-luna,2,1,100,20",
		),
	);
});
test("monthly totals", () =>
	assert.equal(report([initial, initial]).current, 6400));
test("frontier never routes down", () => {
	const r = estimate({ ...initial, quality: qualities[2] });
	assert.ok(!r.route && r.options.every((m) => m.tier === 2));
});
test("short prefix has no cache benefit", () =>
	assert.equal(estimate(initial).changes["Prompt caching"], 0));
test("full batch halves uncached spend", () => {
	const r = estimate({ ...initial, batch: 100 });
	assert.equal(r.changes["Batch processing"], r.options[0].base / 2);
});
test("cache and batch do not overlap", () => {
	const r = estimate({
		...initial,
		quality: qualities[2],
		input: 5000,
		output: 1,
		prefix: 100,
		batch: 100,
	});
	assert.ok(r.changes["Prompt caching"] > 0);
	assert.equal(r.changes["Batch processing"], 0);
});
test("all modeled changes reconcile across catalog", () => {
	for (const m of models)
		for (const task of tasks)
			for (const quality of qualities) {
				const r = estimate({
					...initial,
					model: m.name,
					task,
					quality,
					input: 6000,
					prefix: 85,
					batch: 55,
				});
				assert.ok(
					Math.abs(
						r.current -
							r.optimized -
							Object.values(r.changes).reduce((a, b) => a + b, 0),
					) < 1e-7,
				);
				assert.ok(r.optimized >= 0 && r.optimized <= r.current);
			}
});
test("valid AI estimate", () =>
	assert.ok(
		intake.safeParse({ workloads: [{ ...initial, inferred: ["input"] }] })
			.success,
	));
test("rejects invented model", () =>
	assert.ok(
		!intake.safeParse({
			workloads: [{ ...initial, model: "???", inferred: [] }],
		}).success,
	));
test("rejects missing inference flags and bad percentages", () => {
	assert.ok(!intake.safeParse({ workloads: [initial] }).success);
	assert.ok(
		!intake.safeParse({
			workloads: [{ ...initial, inferred: [], prefix: 105 }],
		}).success,
	);
});
test("rejects contact data in public input", () =>
	assert.ok(
		!lines.safeParse([{ ...initial, email: "test@example.org" }]).success,
	));
test("mixed example covers all levers without stacking a switch on routed traffic", () => {
	const r = report([
		{
			...initial,
			model: "Mistral 5 Flash",
			requests: 2000000,
			input: 3500,
			prefix: 60,
		},
		{
			...initial,
			model: "Claude Sonnet 5.5",
			requests: 500000,
			input: 800,
			output: 50,
			task: tasks[1],
			batch: 95,
		},
	]);
	assert.ok(r.rows[0].route);
	assert.equal(r.rows[0].changes["Model switch"], 0);
	for (const k of Object.keys(
		r.rows[0].changes,
	) as (keyof (typeof r.rows)[0]["changes"])[])
		assert.ok(r.rows.some((row) => row.changes[k] > 0));
});

test("cache floors depend on the provider", () => {
	assert.equal(cacheMinimum("Google"), 4096);
	assert.equal(cacheMinimum("Anthropic"), 512);
	const run = (input: number) =>
		estimate({ ...initial, input, prefix: 100, quality: qualities[2] }).options;
	assert.equal(run(1024).find((m) => m.provider === "Google")?.cache, 0);
	assert.ok(run(4096).some((m) => m.provider === "Google" && m.cache > 0));
	assert.ok(run(512).some((m) => m.provider === "Anthropic" && m.cache > 0));
});
test("no savings claimed for unaffordable frontier upgrade", () => {
	const row = estimate({
		...initial,
		model: "Ministral 3 (3B)",
		quality: qualities[2],
	});
	assert.ok(row.blocked);
	assert.equal(row.current, row.optimized);
	assert.equal(row.alternatives.stayCost, null);
	assert.ok(row.options.every((m) => m.tier === 2));
});
test("commitment-only savings on efficient traffic offer alerts", () => {
	const r = report([
		{
			...initial,
			model: "Ministral 3 (3B)",
			requests: 50000000,
			quality: qualities[0],
			batch: 0,
		},
	]);
	assert.ok(r.savings > 1000);
	assert.equal(savingsSummary(r).intent, "alerts");
	assert.equal(savingsSummary(r).technical, 0);
});
test("low and high savings receive distinct follow-up offers", () => {
	assert.equal(
		savingsSummary(report([{ ...initial, requests: 1 }])).intent,
		"alerts",
	);
	assert.equal(savingsSummary(report([initial])).intent, "call");
});
test("CSV totals are weighted by requests and reject unknown models", async () => {
	const { parseUsage } = await import("../client/src/usage");
	const header = "model,num_model_requests,input_tokens,output_tokens\n";
	const [line] = parseUsage(
		`${header}gpt-6-luna,2,100,20\ngpt-6-luna,8,200,80`,
	);
	assert.deepEqual([line.requests, line.input, line.output], [10, 30, 10]);
	assert.throws(() => parseUsage(`${header}unknown,20,10,5`));
});
test("CSV includes separately billed cache tokens once", async () => {
	const { parseUsage } = await import("../client/src/usage");
	const [line] = parseUsage(
		"model,requests,uncached_input_tokens,cache_read_input_tokens,cache_creation_input_tokens,cache_creation_5m_input_tokens,output_tokens\nclaude-haiku-5-5,2,100,200,300,300,20",
	);
	assert.equal(line.input, 300);
});
