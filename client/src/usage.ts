import Papa from "papaparse";
import { initial, models, lines } from "../../shared/engine";

export function parseUsage(text: string) {
	if (text.length > 1_000_000) throw Error("CSV must be under 1 MB.");
	const result = Papa.parse<Record<string, string>>(text, {
		header: true,
		delimiter: ",",
		skipEmptyLines: "greedy",
		transformHeader: (s) => s.trim().toLowerCase().replace(/[ -]+/g, "_"),
	});
	if (
		result.errors.length ||
		!result.data.length ||
		Object.keys(result.meta.renamedHeaders ?? {}).length
	)
		throw Error("Check the CSV header, quoting and column count.");
	const totals = new Map<
		string,
		{ requests: number; input: number; output: number }
	>();
	for (const [index, row] of result.data.entries()) {
		const field = (...keys: string[]) =>
			keys
				.map((k) => row[k]?.trim())
				.find((value) => value !== undefined && value !== "");
		const count = (...keys: string[]) => {
			const value = field(...keys);
			if (!value || !/^\d+$/.test(value) || !Number.isSafeInteger(+value))
				throw Error(`Row ${index + 2} needs an integer ${keys[0]} column.`);
			return Number(value);
		};
		const name = (field("model", "model_name") || "")
			.toLowerCase()
			.replace(/[- ._]/g, "")
			.replace(/20\d{6}$/, "");
		const match = models.find(
			(m) => m.name.toLowerCase().replace(/[- ._]/g, "") === name,
		);
		if (!match)
			throw Error(
				`Unsupported or missing model on row ${index + 2}. Check the pricing table for supported names.`,
			);
		const entry = totals.get(match.name) || {
			requests: 0,
			input: 0,
			output: 0,
		};
		const requests = count(
			"num_model_requests",
			"requests",
			"request_count",
			"num_requests",
			"n_requests",
		);
		const output = count(
			"output_tokens",
			"completion_tokens",
			"generated_tokens_total",
		);
		const input =
			field("uncached_input_tokens") !== undefined
				? count("uncached_input_tokens") +
					[
						"cache_read_input_tokens",
						"cache_creation_input_tokens",
						"cache_creation_5m_input_tokens",
						"cache_creation_1h_input_tokens",
					]
						.filter(
							(key) =>
								field(key) !== undefined &&
								!(
									key.startsWith("cache_creation_") &&
									key !== "cache_creation_input_tokens" &&
									field("cache_creation_input_tokens") !== undefined
								),
						)
						.reduce((n, k) => n + count(k), 0)
				: count("input_tokens", "prompt_tokens", "context_tokens_total");
		if (!requests) {
			if (input || output)
				throw Error(`Row ${index + 2} has tokens but no requests.`);
			continue;
		}
		entry.requests += requests;
		entry.output += output;
		entry.input += input;
		if (
			![entry.requests, entry.output, entry.input].every(Number.isSafeInteger)
		)
			throw Error("CSV totals exceed the supported range.");
		totals.set(match.name, entry);
	}
	const parsed = lines.safeParse(
		Array.from(totals, ([model, t]) => ({
			...initial,
			model,
			requests: t.requests,
			input: Math.round(t.input / t.requests),
			output: Math.round(t.output / t.requests),
			prefix: 0,
			batch: 0,
		})),
	);
	if (!parsed.success)
		throw Error(
			"Use 1–10 models with positive request counts and average token counts within the calculator limits.",
		);
	return parsed.data;
}
