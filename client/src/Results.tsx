import { useState, useEffect } from "react";
import {
	ArrowRight,
	ArrowLeft,
	Check,
	Copy,
	Mail,
	Printer,
	FileChartColumn,
} from "lucide-react";
import { savingsSummary, tiers, money, type Report } from "../../shared/engine";
import { Graphs, Logo } from "./charts";

import { save } from "./storage";
import { api } from "./api";
import { providerOf } from "./providers";
export function Results({ id }: { id: string }) {
	const [result, set] = useState<Report>(),
		[message, say] = useState("Loading report…"),
		[copied, copy] = useState(false);
	useEffect(() => {
		api(`reports/${id}`)
			.then(set)
			.catch(() => say("Unable to load this report."));
	}, [id]);
	if (!result) return <p>{message}</p>;
	const { rows } = result;
	const summary = savingsSummary(result);
	return (
		<div className="results">
			<div className="between">
				<button
					type="button"
					onClick={() => {
						save(
							"draft",
							rows.map((r) => r.line),
						);
						save("marks", []);
						save("pendingReview", false);
						save("mode", "manual");
						location.assign("/");
					}}
				>
					<ArrowLeft />
					Edit workloads
				</button>
				<div className="row">
					<button
						className="outline print"
						type="button"
						onClick={() => window.print()}
					>
						<Printer />
						Save PDF
					</button>
					<button
						type="button"
						className="outline"
						onClick={async () => {
							try {
								await navigator.clipboard.writeText(location.href);
								copy(true);
							} catch {
								window.prompt("Copy this public link", location.href);
							}
						}}
					>
						{copied ? <Check /> : <Copy />}
						{copied ? "Link copied" : "Copy public link"}
					</button>
				</div>
			</div>
			<div className="intro">
				<h1>Your savings report</h1>
				<p>
					Estimated costs in USD based on your current usage and model choices.
				</p>
			</div>
			<Graphs result={result} />
			<section className="panel separate">
				<div>
					<b>{money(summary.technical)}</b> monthly savings before commitment
				</div>
				<div>
					+ <b>{money(summary.commitment)}</b> with a hypothetical 20% Meterline
					discount
				</div>
			</section>
			{rows.some((r) => r.blocked) && (
				<p role="status">
					Some tasks need a more expensive model to meet your quality target.
					Those lines contribute no savings.
				</p>
			)}
			<section className="panel method">
				<details>
					<summary>How we calculated this</summary>
					<p>
						We compare a full switch against routing up to 30% to an economy
						model for balanced workloads. This assumes roughly one easy request
						in three can be identified by rules. Frontier tasks never route
						down. Negative contributions mean higher list prices.
					</p>
					<p>
						We price the selected traffic using a 90% cache hit scenario for
						prefixes of 512 tokens on listed Claude models, 4,096 on Gemini and
						1,024 elsewhere. We round eligible volumes down to whole requests.
						We compare caching alone with half-price batching plus caching on
						the remaining requests. Each model starts with a cold cache.
						Meterline’s hypothetical 20% commitment applies last to remaining
						spend. No existing discounts assumed. Test quality, cache
						eligibility and actual hit rates before migrating.
					</p>
				</details>
			</section>
			<Lead id={id} summary={summary} />
			<h2 className="rec">
				<FileChartColumn />
				Workload recommendations
			</h2>
			{rows.map(
				(
					{
						line,
						current,
						optimized,
						target,
						route,
						routedRequests,
						reason,
						options,
						changes,
						blocked,
						alternatives,
					},
					i,
				) => (
					<section className="panel breakdown recommendation" key={i}>
						<h2>
							Workload {i + 1} · {line.task}
						</h2>
						<p>
							{line.requests.toLocaleString()} requests/mo · {line.input} in /{" "}
							{line.output} out · {line.quality} · {line.prefix}% repeated ·{" "}
							{line.batch}% delayable {line.offPeak ? "· Off-peak" : ""}
						</p>
						<div className="move">
							<div>
								<Logo provider={providerOf(line.model)} />
								{line.model} <strong>{money(current)}</strong>
							</div>
							<ArrowRight />
							<div>
								<Logo provider={providerOf(target)} />
								{blocked
									? "No qualifying switch"
									: route
										? `${routedRequests?.toLocaleString() ?? "30%"} to ${target}`
										: target}{" "}
								<strong>{money(optimized)}</strong>
							</div>
							<b>Save {money(current - optimized)}/mo</b>
						</div>
						<p>
							{reason} {route ? "The optimized price covers both models." : ""}
						</p>
						<details>
							<summary>Compare plans and savings by lever</summary>
							{alternatives && (
								<div className="scenarios">
									<h3>Monthly plans before commitment</h3>
									<p>
										These are mutually exclusive options. Each includes eligible
										caching and batch discounts.
									</p>
									{[
										["Keep current model", alternatives.stayCost],
										[`Use ${alternatives.switchName}`, alternatives.switchCost],
										[
											`Route ${alternatives.routeRequests?.toLocaleString() ?? "30%"} to ${alternatives.routeName}`,
											alternatives.routeCost,
										],
									].map(([name, value]) => (
										<p key={name} className="between">
											{name}
											<b>
												{typeof value === "number"
													? money(value)
													: "Not applicable"}
											</b>
										</p>
									))}
									<h3>Selected plan savings</h3>
								</div>
							)}
							{Object.entries(changes).map(([k, v]) => (
								<p key={k}>
									{k} · {money(v)}
								</p>
							))}
						</details>
						<h3>Top three models at your quality level</h3>
						<p>Monthly cost including cache and batch, before commitment.</p>
						{options.map((m) => (
							<div className="option" key={m.name}>
								<div>
									<Logo provider={m.provider} />
									<b>{m.name}</b>
								</div>
								<span>{tiers[m.tier]}</span>
								<span>
									{m.provider === providerOf(line.model)
										? "Same provider"
										: "Provider change"}{" "}
									· {m.batch ? "Batch available" : "No batch modeled"}
									<br />$
									{m.input *
										(line.offPeak && m.provider === "DeepSeek" ? 0.5 : 1)}{" "}
									in / $
									{m.output *
										(line.offPeak && m.provider === "DeepSeek" ? 0.5 : 1)}{" "}
									out per 1M
								</span>
								<b>{money(m.total)}</b>
								<i
									style={{
										width: `${(m.total / options[options.length - 1].total) * 100}%`,
									}}
								/>
							</div>
						))}
					</section>
				),
			)}
		</div>
	);
}
function Lead({
	id,
	summary,
}: {
	id: string;
	summary: ReturnType<typeof savingsSummary>;
}) {
	const [status, say] = useState(""),
		[busy, wait] = useState(false);
	const { intent, efficient } = summary;
	return (
		<form
			className="panel breakdown lead"
			onSubmit={async (e) => {
				e.preventDefault();
				wait(true);
				const contact = Object.fromEntries(new FormData(e.currentTarget));
				try {
					const r = await api("leads", {
						id,
						contact: {
							...contact,
							intent: contact.interest ? intent : "report",
							interest: undefined,
						},
					});
					say(
						r.delivered
							? "Saved. Your report email was accepted for delivery."
							: "Saved. Email delivery unavailable. Copy the public link above.",
					);
				} catch (e) {
					say(String(e));
				} finally {
					wait(false);
				}
			}}
		>
			<h2>
				<Mail />
				{intent === "alerts"
					? efficient
						? "Your stack is already efficient"
						: "Limited savings on this stack"
					: intent === "call"
						? "Capture more savings with Meterline"
						: "Save your report"}
			</h2>
			<p>
				{intent === "call"
					? "The estimate includes a hypothetical 20% commitment discount. Request a call to discuss eligibility."
					: intent === "alerts"
						? efficient
							? "No cheaper technical plan met your requirements. The only modeled savings come from a hypothetical commitment. Sign up for price drops."
							: "Your projected savings are under $50 a month. Sign up for price drops instead of switching right away."
						: "Get a copy by email. Your contact details stay private."}
			</p>
			<div className="row">
				<input
					name="email"
					type="email"
					aria-label="Email"
					required
					maxLength={254}
					placeholder="you@company.com"
				/>
				<button type="submit" className="primary" disabled={busy}>
					Save report
				</button>
			</div>
			{intent !== "report" && (
				<label className="check">
					<input name="interest" type="checkbox" />
					{intent === "alerts"
						? "Notify me when prices drop"
						: "Request a call with Meterline"}
				</label>
			)}
			<details>
				<summary>Optional company details</summary>
				<div className="grid">
					<input
						name="company"
						maxLength={100}
						placeholder="Company"
						aria-label="Company"
					/>
					<input
						name="role"
						maxLength={80}
						placeholder="Role"
						aria-label="Role"
					/>
					<select name="band" aria-label="Monthly spend">
						<option value="">Monthly spend</option>
						<option>Under $1k</option>
						<option>$1k – $10k</option>
						<option>Over $10k</option>
					</select>
				</div>
			</details>
			<div role="status">{status}</div>
		</form>
	);
}
