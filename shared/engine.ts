import { z } from "zod";
export const tasks = [
	"Chat",
	"Classification / extraction",
	"Summarisation",
	"Code generation",
	"RAG / Q&A",
	"Agentic / multi-step",
] as const;
export const qualities = [
	"Cheapest that works",
	"Good enough is fine",
	"Must stay frontier",
] as const;
export const tiers = ["Economy", "Balanced", "Frontier"];
function model(
	provider: string,
	name: string,
	input: number,
	output: number,
	read: number,
	levels: string,
	write = input,
	batch = true,
) {
	return { provider, name, input, output, read, levels, write, batch };
}
export const models = [
	model("OpenAI", "GPT-6.3 Astra", 8, 40, 0.4, "222222", 10),
	model("OpenAI", "GPT-6.2 Sol", 2, 10, 0.1, "121111", 2.5),
	model("OpenAI", "GPT-6.1 Terra", 1, 5, 0.05, "111010", 1.25),
	model("OpenAI", "GPT-6 Luna", 0.1, 0.5, 0.01, "010000", 0.125),
	model("Anthropic", "Claude Fable 5.2", 8, 40, 0.2, "222222", 10),
	model("Anthropic", "Claude Opus 5.5", 4, 20, 0.2, "222222", 5),
	model("Anthropic", "Claude Sonnet 5.5", 2, 10, 0.1, "121111", 2.5),
	model("Anthropic", "Claude Haiku 5.5", 0.1, 0.5, 0.01, "010000", 0.125),
	model("Google", "Gemini 4 Carbon", 4, 20, 0.2, "222222"),
	model("Google", "Gemini 4 Neon", 3, 15, 0.15, "121111"),
	model("Google", "Gemini 4 Hydrogen", 1.5, 7.5, 0.075, "111010"),
	model("Mistral", "Mistral Large 4", 0.7, 2.1, 0.07, "111111"),
	model("Mistral", "Mistral 5 Flash", 0.21, 0.6, 0.025, "111010"),
	model("Mistral", "Mistral 5 Nano", 0.105, 0.3, 0.0125, "010000"),
	model("Mistral", "Ministral 3 (3B)", 0.1, 0.1, 0.1, "000000"),
	model(
		"DeepSeek",
		"DeepSeek V4 Pro",
		1.32,
		3.96,
		0.044,
		"111111",
		1.32,
		false,
	),
	model(
		"DeepSeek",
		"DeepSeek V4.1 Flash",
		0.3,
		1.2,
		0.006,
		"111010",
		0.3,
		false,
	),
	model("Groq", "GPT-OSS 120B", 0.33, 0.71, 0.165, "111110"),
	model("Groq", "GPT-OSS 20B", 0.17, 0.36, 0.085, "010000"),
	model("Groq", "Qwen3.8 27B", 0.8, 4, 0.8, "111111", 0.8, false),
];
export const providers = [...new Set(models.map((m) => m.provider))];
export const line = z.strictObject({
	model: z.enum(models.map((m) => m.name)),
	task: z.enum(tasks),
	quality: z.enum(qualities),
	requests: z.int().min(1).max(1e9),
	input: z.int().min(1).max(100000),
	output: z.int().min(1).max(16000),
	prefix: z.int().min(0).max(100),
	batch: z.int().min(0).max(100),
	offPeak: z.boolean(),
});
export const lines = z.array(line).min(1).max(10);
// A cleared numeric field is represented by zero until the user finishes editing.
const draftCount = z.int().min(0).max(Number.MAX_SAFE_INTEGER);
export const draftLines = z
	.array(
		line.extend({
			requests: draftCount,
			input: draftCount,
			output: draftCount,
		}),
	)
	.min(1)
	.max(10);
export type Line = z.infer<typeof line>;
export const intake = z.strictObject({
	workloads: z
		.array(line.extend({ inferred: z.array(line.keyof()) }))
		.min(1)
		.max(5),
});
export const initial: Line = {
	model: models[0].name,
	task: "Chat",
	quality: qualities[1],
	requests: 100000,
	input: 1500,
	output: 500,
	prefix: 40,
	batch: 20,
	offPeak: false,
};
export function cacheMinimum(provider: string) {
	return provider === "Anthropic" ? 512 : provider === "Google" ? 4096 : 1024;
}
export function estimate(l: Line) {
	const price = (m: (typeof models)[number], requests: number) => {
		const factor = m.provider === "DeepSeek" && l.offPeak ? 0.5 : 1;
		const base =
			(l.input * m.input + l.output * m.output) * ((requests * factor) / 1e6);
		const repeated = Math.floor((l.input * l.prefix) / 100);
		// Each model's non-batch traffic has its own first cache miss.
		function cacheSavings(count: number) {
			if (count < 2 || repeated < cacheMinimum(m.provider)) return 0;
			const hits = Math.min(count * 0.9, count - 1);
			const saved =
				hits * (m.input - m.read) - (count - hits) * (m.write - m.input);
			return Math.max(0, (repeated * saved * factor) / 1e6);
		}
		const delayable = m.batch ? Math.floor((requests * l.batch) / 100) : 0;
		const batchOnly = requests ? base * 0.5 * (delayable / requests) : 0;
		const cacheOnly = cacheSavings(requests);
		const regularCache = cacheSavings(requests - delayable);
		const useBatch = batchOnly + regularCache > cacheOnly;
		const batch = useBatch ? batchOnly : 0;
		const cache = useBatch ? regularCache : cacheOnly;
		return {
			...m,
			base,
			cache,
			batch,
			total: base - cache - batch,
			tier: Number(m.levels[tasks.indexOf(l.task)]),
		};
	};
	const rank = (requests: number) =>
		models.map((m) => price(m, requests)).sort((a, b) => a.total - b.total);
	const ranked = rank(l.requests);
	const currentModel = models.find((m) => m.name === l.model);
	if (!currentModel) throw new Error("Unknown model");
	const cur = price(currentModel, l.requests);
	const floor = qualities.indexOf(l.quality);
	const options = ranked.filter((m) => m.tier >= floor);
	const best = options[0];
	const routedRequests = Math.floor((l.requests * 30) / 100);
	const easy = routedRequests ? rank(routedRequests)[0] : cur;
	const retained = price(currentModel, l.requests - routedRequests);
	const mix = retained.total + easy.total;
	const canRoute =
		floor === 1 &&
		cur.tier >= floor &&
		easy.name !== cur.name &&
		easy.tier === 0 &&
		mix < cur.total;
	const route = canRoute && mix < best.total;
	// Never book savings on an ineligible workload without an affordable replacement.
	const blocked = cur.tier < floor && best.total > cur.base;
	const switchModel =
		!route && !blocked && (cur.tier < floor || best.total < cur.total);
	const target = route ? easy : switchModel ? best : cur;
	const blend = (k: "base" | "cache" | "batch" | "total") =>
		route ? retained[k] + easy[k] : target[k];
	const delta = cur.base - blend("base");
	const remaining = blocked ? cur.base : blend("total");
	const committed = blocked ? 0 : remaining * 0.2;
	const changes = {
		"Model switch": route ? 0 : delta,
		"Smart routing": route ? delta : 0,
		"Prompt caching": blocked ? 0 : blend("cache"),
		"Batch processing": blocked ? 0 : blend("batch"),
		"Meterline commitment": committed,
	};
	return {
		line: l,
		routedRequests: route ? routedRequests : 0,
		blocked,
		alternatives: {
			switchCost: best.total,
			switchName: best.name,
			routeCost: canRoute ? mix : null,
			routeRequests: routedRequests,
			routeName: easy.name,
			stayCost: cur.tier >= floor ? cur.total : null,
		},
		current: cur.base,
		optimized: remaining - committed,
		target: target.name,
		route,
		options: options.slice(0, 3),
		changes,
		reason: route
			? "Test the cheapest option on easy requests and keep the rest on your current model."
			: switchModel
				? "Lowest estimated cost at your requested task tier after cache and batch discounts."
				: cur.tier < floor
					? "No model meets the requested tier within your list-price budget. This line stays at baseline with no savings claimed."
					: "Your current model already beats or matches the eligible alternatives.",
	};
}
export function report(input: Line[]) {
	const rows = input.map(estimate);
	const current = rows.reduce((n, r) => n + r.current, 0),
		optimized = rows.reduce((n, r) => n + r.optimized, 0);
	return { current, optimized, savings: current - optimized, rows };
}
export type Report = ReturnType<typeof report>;
export function savingsSummary(result: Report) {
	const commitment = result.rows.reduce(
		(total, row) => total + row.changes["Meterline commitment"],
		0,
	);
	const technical = Math.max(0, result.savings - commitment);
	const efficient = technical < 0.005 && !result.rows.some((r) => r.blocked);
	return {
		commitment,
		technical,
		efficient,
		intent:
			efficient || result.savings < 50
				? "alerts"
				: result.savings > 1000
					? "call"
					: "report",
	};
}
export const money = (n: number) =>
	n.toLocaleString("en-US", {
		style: "currency",
		currency: "USD",
		maximumFractionDigits: n >= 10000 ? 0 : 2,
	});
