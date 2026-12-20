import { useState } from "react";
import {
	ArrowRight,
	LoaderCircle,
	Link2,
	TrendingDown,
	CalendarDays,
	ChartColumn,
	ChartSpline,
	Activity,
} from "lucide-react";
import {
	models,
	providers,
	money,
	lines,
	type Line,
	type Report,
} from "../../shared/engine";

export const logos = [
	"openai",
	"claude-color",
	"gemini-color",
	"mistral-color",
	"deepseek-color",
	"groq",
];
export function Logo({ provider }: { provider: string }) {
	return (
		<img
			alt=""
			width={20}
			height={20}
			src={`/${logos[providers.indexOf(provider)]}.svg`}
		/>
	);
}
export function compact(v: number) {
	return v.toLocaleString("en-US", {
		notation: "compact",
		maximumFractionDigits: 1,
	});
}

export function Preview({
	items,
	busy,
	review,
}: {
	items: Line[];
	busy: boolean;
	review: boolean;
}) {
	const [focus, setFocus] = useState(-1);
	const valid = lines.safeParse(items).success;
	if (review || !valid)
		return (
			<aside className="summary paused">
				<Activity />
				<h2>{review ? "Review your workloads" : "Complete your workload"}</h2>
				<p>
					{review
						? "Check all inferred fields before calculating your estimate."
						: "Enter valid request and token counts to see your monthly costs."}
				</p>
				<Calculate busy={busy || !valid} />
			</aside>
		);
	const totals = [0, 0],
		tokens = [0, 0];
	for (const item of items) {
		const model = models.find((m) => m.name === item.model);
		if (!model) continue;
		const scale =
			(item.requests *
				(item.offPeak && model.provider === "DeepSeek" ? 0.5 : 1)) /
			1e6;
		for (const [i, key] of (["input", "output"] as const).entries()) {
			totals[i] += item[key] * model[key] * scale;
			tokens[i] += item[key] * item.requests;
		}
	}
	const total = totals[0] + totals[1];
	const slices = totals.map((v) => (v / total) * 100);
	const labels = ["Input tokens", "Output tokens"];
	return (
		<aside className="summary">
			<div className="between">
				<h2>Monthly spend</h2>
				<span className="live">
					<i /> Live estimate
				</span>
			</div>
			<div className="bill">
				{money(total)} <span>/ month</span>
			</div>
			<div className="donut" title="Share of spend by token type">
				<svg
					viewBox="0 0 220 220"
					role="img"
					aria-label={`Input ${slices[0].toFixed(1)}%, output ${slices[1].toFixed(1)}% of monthly cost`}
				>
					{Array.from({ length: 96 }, (_, i) => (
						<path
							key={i}
							d="M110 3v5"
							stroke="#57716c"
							strokeWidth="1.2"
							transform={`rotate(${i * 3.75} 110 110)`}
						/>
					))}
					{slices.map((v, i) => (
						<circle
							key={i}
							r="83"
							cx="110"
							cy="110"
							pathLength="100"
							transform={`rotate(${i ? slices[0] * 3.6 - 90 : -90} 110 110)`}
							fill="none"
							stroke={i ? "#ad9cff" : "#a4f6b0"}
							strokeWidth="23"
							strokeDasharray={`${v - Math.min(v * 0.1, 0.65)} 100`}
							opacity={focus < 0 || focus === i ? 1 : 0.35}
						/>
					))}
				</svg>
				<div>
					<strong>
						{focus < 0
							? compact(tokens[0] + tokens[1])
							: `${slices[focus].toFixed(1)}%`}
					</strong>
					{focus < 0 ? "Tokens / month" : labels[focus]}
				</div>
			</div>
			{totals.map((v, i) => (
				<button
					type="button"
					key={i}
					className="between costrow"
					aria-pressed={focus === i}
					onClick={() => setFocus(focus === i ? -1 : i)}
					onBlur={() => setFocus(-1)}
					onMouseEnter={() => setFocus(i)}
					onMouseLeave={() => setFocus(-1)}
				>
					<span>
						<i />
						{labels[i]} <span>{compact(tokens[i])}</span>
					</span>
					<b>{money(v)}</b>
				</button>
			))}
			<div className="between annual">
				<span>
					<CalendarDays />
					Annual spend
				</span>
				<b>{money(total * 12)}</b>
			</div>
			<Calculate busy={busy} />
		</aside>
	);
}
function Calculate({ busy }: { busy: boolean }) {
	return (
		<>
			<button type="submit" className="primary" disabled={busy}>
				{busy && <LoaderCircle />}Calculate savings <ArrowRight />
			</button>
			<div className="note">
				<Link2 />
				Creates a public link with usage details
			</div>
		</>
	);
}

const sources: Record<string, string> = {
	OpenAI: "https://developers.openai.com/api/docs/pricing",
	Anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
	Google: "https://ai.google.dev/gemini-api/docs/pricing",
	Mistral: "https://docs.mistral.ai/inference/pricing?currency=usd",
	DeepSeek: "https://api-docs.deepseek.com/quick_start/pricing",
	Groq: "https://console.groq.com/docs/models",
};
export function Catalog() {
	const [provider, change] = useState(providers[0]);
	const filtered = models.filter((m) => m.provider === provider);
	const max = Math.max(...filtered.map((m) => m.output));
	return (
		<section id="pricing" className="panel catalog">
			<div className="between">
				<h2>
					<ChartColumn />
					Model pricing
				</h2>
				<span>USD per 1M tokens · Standard rates</span>
			</div>
			<div className="filters">
				{providers.map((p) => (
					<button
						type="button"
						key={p}
						aria-pressed={p === provider}
						onClick={() => change(p)}
					>
						<Logo provider={p} />
						{p}
					</button>
				))}
			</div>
			<div className="rate">
				<b>Model</b>
				<b>Input</b>
				<b>Output</b>
				<b>Cache read</b>
			</div>
			{filtered.map((m) => (
				<div className="rate" key={m.name}>
					<strong>{m.name}</strong>
					{[m.input, m.output, m.read].map((v, i) => (
						<span key={i}>
							{i === 2 && v === m.input ? "—" : `$${v}`}
							{i !== 2 && <i style={{ width: `${(v / max) * 100}%` }} />}
						</span>
					))}
				</div>
			))}
			<a href={sources[provider]} target="_blank" rel="noreferrer">
				View official {provider} pricing ↗
			</a>
			{provider === "DeepSeek" && (
				<p>
					Peak prices shown. Select off-peak pricing in your workload for the
					lower rates.
				</p>
			)}
		</section>
	);
}
export function Graphs({ result }: { result: Report }) {
	const [months, change] = useState(12);
	const [selected, pick] = useState(0);
	const { current, optimized, savings, rows } = result;
	// PostgreSQL JSONB does not preserve insertion order. Keep lever colors stable.
	const contributions = (
		[
			"Model switch",
			"Smart routing",
			"Prompt caching",
			"Batch processing",
			"Meterline commitment",
		] as const
	).map((key) => ({
		key,
		value: rows.reduce((sum, r) => sum + r.changes[key], 0),
	}));
	const peak = Math.max(
		...contributions.map((v) => Math.abs(v.value)),
		0.000001,
	);
	const active = selected || months;
	return (
		<>
			<div className="stats">
				{[current, optimized, savings * 12].map((v, i) => (
					<section className="panel" key={i}>
						<span>
							{
								[
									"Current monthly spend",
									"Optimized monthly spend",
									"Annual savings",
								][i]
							}
						</span>
						<strong>{money(v)}</strong>
						{
							[
								<span key="a">
									{rows.length} workload{rows.length > 1 ? "s" : ""} ·{" "}
									{compact(rows.reduce((n, r) => n + r.line.requests, 0))}{" "}
									requests
								</span>,
								<span key="b">
									<TrendingDown /> {((100 * savings) / current).toFixed(1)}%
									lower with commitment
								</span>,
								<span key="c">{money(savings)} saved per month</span>,
							][i]
						}
					</section>
				))}
			</div>
			<div className="graphs">
				<section className="panel breakdown">
					<div className="between">
						<h2>
							<ChartSpline />
							Projected spend
						</h2>
						<div className="tabs">
							{[6, 12].map((n) => (
								<button
									type="button"
									aria-pressed={months === n}
									key={n}
									onClick={() => {
										change(n);
										pick(0);
									}}
								>
									{n}M
								</button>
							))}
						</div>
					</div>
					<div className="legend">
						<span>Current</span>
						<span>Optimized</span>
					</div>
					<div className="plot">
						{[1, 0.75, 0.5, 0.25, 0].map((t) => (
							<div
								className="axis"
								key={t}
								style={{ top: `${(1 - t) * 100}%` }}
							>
								<span>${compact(current * months * t)}</span>
							</div>
						))}
						<svg
							role="img"
							aria-label={`Cumulative spend after ${months} months, ${money(current * months)} versus ${money(optimized * months)} optimized`}
							viewBox="0 0 400 160"
							preserveAspectRatio="none"
						>
							{[current, optimized].map((v, i) => {
								const y = 160 * (1 - v / current);
								const color = i ? "#008361" : "#8272d8";
								return (
									<g key={i}>
										<path
											d={`M0 160 L400 ${y} V160 Z`}
											fill={color}
											opacity=".1"
										/>
										<path
											d={`M0 160 L400 ${y}`}
											stroke={color}
											strokeWidth="3"
											vectorEffect="non-scaling-stroke"
										/>
									</g>
								);
							})}
						</svg>
						{Array.from({ length: months }, (_, i) => (
							<button
								key={i}
								type="button"
								aria-label={`Month ${i + 1}`}
								style={{
									left: `${((i + 1) / months) * 100}%`,
									width: `${100 / months}%`,
								}}
								aria-pressed={active === i + 1}
								onClick={() => pick(i + 1)}
								onMouseEnter={() => pick(i + 1)}
								onFocus={() => pick(i + 1)}
							>
								<i style={{ top: `${100 - ((i + 1) * 100) / months}%` }} />
								<i
									style={{
										top:
											100 -
											((((i + 1) * 100) / months) * optimized) / current +
											"%",
									}}
								/>
								<span>{i + 1}</span>
							</button>
						))}
					</div>
					<div className="readout">
						Month {active} · {money(current * active)} →{" "}
						<b>{money(optimized * active)}</b>
					</div>
					<p>Running totals at constant monthly usage.</p>
				</section>
				<section className="panel breakdown">
					<h2>
						<ChartColumn />
						Monthly savings by lever
					</h2>
					{contributions.map(({ key, value }) => (
						<div className="bar" key={key}>
							<div className="between">
								{key}
								<b>{money(value)}</b>
							</div>
							<div className="track">
								<div
									style={{
										width: `${(Math.abs(value) / peak) * 100}%`,
										background: value < 0 ? "#c74750" : undefined,
									}}
								/>
							</div>
						</div>
					))}
					<div className="between net">
						Total monthly savings <b>{money(savings)}</b>
					</div>
				</section>
			</div>
		</>
	);
}
