import type React from "react";
import { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
	ArrowRight,
	ArrowLeft,
	BookOpen,
	Check,
	ChevronDown,
	CircleHelp,
	Copy,
	History,
	Layers,
	LoaderCircle,
	Mail,
	Plus,
	RotateCcw,
	SlidersHorizontal,
	Sparkles,
	Trash2,
	X,
	ShieldCheck,
	FlaskConical,
	FileUp,
	MessagesSquare,
} from "lucide-react";
import {
	initial,
	savingsSummary,
	models,
	providers,
	tasks,
	qualities,
	tiers,
	money,
	lines,
	type Line,
	type Report,
} from "./engine";
import "@fontsource-variable/inter/index.css";
import "./style.css";

import { Preview, Graphs, Catalog, Logo, logos } from "./charts";
import {
	Calculator,
	ReceiptText,
	Printer,
	FileChartColumn,
} from "lucide-react";
const providerOf = (m: string) =>
	models.find((a) => a.name === m)?.provider || "OpenAI";
const id = location.pathname.split("/")[2];
function load<T>(key: string, fallback: T): T {
	try {
		return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
	} catch {
		return fallback;
	}
}
function save(key: string, value: unknown) {
	try {
		localStorage.setItem(key, JSON.stringify(value));
	} catch {}
}
async function api(path: string, body?: unknown) {
	const response = await fetch(
		`/api/${path}`,
		body
			? {
					method: "POST",
					headers: { "Content-Type": "application/json" },
					body: JSON.stringify(body),
				}
			: {},
	);
	const data = await response.json();
	if (!response.ok) throw Error(data.error);
	return data;
}
function Brand() {
	return (
		<a className="brand" href="/">
			<img height="34" width="34" alt="" src="/logo.svg" />
			Tokenwise
		</a>
	);
}
function App() {
	const dialog = useRef<HTMLDialogElement>(null);
	const [modal, show] = useState("");
	function open(s: string) {
		show(s);
		dialog.current?.showModal();
	}
	const history = load<{ id: string; date: string; savings: number }[]>(
		"history",
		[],
	);
	return (
		<>
			<header>
				<nav>
					<Brand />
					<div className="links">
						<a href="/" aria-current={!id ? "page" : undefined}>
							<Calculator />
							Calculator
						</a>
						<button type="button" onClick={() => open("My reports")}>
							<History />
							My reports
						</button>
						<a href="/#pricing">
							<ReceiptText />
							Pricing
						</a>
					</div>
					<button
						className="outline"
						type="button"
						onClick={() => open("How it works")}
					>
						<BookOpen />
						How it works
					</button>
				</nav>
			</header>
			<main>{id ? <Results /> : <Editor />}</main>
			<footer>
				<span>
					<ShieldCheck />
					No account required
				</span>
				<span>Pricing checked Dec 18, 2026</span>
				<span>
					Powered by <b>Meterline</b>
				</span>
			</footer>
			<dialog ref={dialog} aria-label={modal}>
				<div className="between">
					<h2>{modal}</h2>
					<button
						type="button"
						aria-label="Close"
						onClick={() => dialog.current?.close()}
					>
						<X />
					</button>
				</div>
				{modal === "My reports" ? (
					history.length === 0 ? (
						<p>Your last 20 reports will appear here on this device.</p>
					) : (
						history.map((item) => (
							<a className="between saved" key={item.id} href={`/r/${item.id}`}>
								{item.date} · {money(item.savings)}/mo saved <ArrowRight />
							</a>
						))
					)
				) : (
					<>
						<h3>1. Describe your traffic</h3>
						<p>
							Use average billed tokens per request. Add a workload for each
							model and task. AI estimates are editable before analysis.
						</p>
						<h3>2. Compare the options</h3>
						<p>
							We compare six providers using published token rates and estimated
							task tiers. Test quality on real examples before switching. We
							compare routing with switching, then apply caching, batch and a
							hypothetical 20% commitment.
						</p>
						<h3>3. Share your estimate</h3>
						<p>
							Calculating creates an unlisted public link with models and
							volumes. Contact details stay private. Drafts and recent links are
							saved on this browser.
						</p>
					</>
				)}
			</dialog>
		</>
	);
}
function Select({
	label,
	value,
	options,
	onChange,
	icon,
	mark,
}: {
	label: string;
	value: string;
	options: readonly string[];
	onChange: (v: string) => void;
	icon?: React.ReactNode;
	mark?: boolean;
}) {
	return (
		<label>
			{label}
			{mark && <small>Inferred</small>}
			<span className="select">
				{icon}
				<select
					className={icon ? "withIcon" : ""}
					value={value}
					onChange={(e) => onChange(e.target.value)}
				>
					{options.map((o) => (
						<option key={o}>{o}</option>
					))}
				</select>
				<ChevronDown />
			</span>
		</label>
	);
}
const example: Line[] = [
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
		task: tasks[1],
		requests: 500000,
		input: 800,
		output: 50,
		batch: 95,
	},
];
function Editor() {
	const upload = useRef<HTMLDialogElement>(null);
	const [csvError, failImport] = useState("");
	const [review, setReview] = useState(() => load("pendingReview", false));
	async function importFile(file: File) {
		try {
			if (file.size > 1_000_000) throw Error("CSV must be under 1 MB.");
			const { parseUsage } = await import("./usage");
			const imported = parseUsage(await file.text());
			replace(
				imported,
				imported.map(() => ["task", "quality", "batch", "prefix"]),
			);
			say(
				"Review monthly totals, task, quality and discount assumptions. Token averages are rounded.",
			);
			upload.current?.close();
		} catch (e) {
			failImport(e instanceof Error ? e.message : "Unable to read this file.");
		}
	}
	const [items, set] = useState<Line[]>(
		() => lines.safeParse(load("draft", null)).data || [initial],
	);
	const [inferred, mark] = useState<string[][]>(() => load("marks", []));
	const [ai, toggle] = useState(() => load<string>("mode", "manual") === "ai"),
		[description, type] = useState(() => load("description", ""));
	const [busy, wait] = useState(false),
		[message, say] = useState("");
	useEffect(() => {
		save("draft", items);
		save("pendingReview", review);
		save("marks", inferred);
		save("description", description);
		save("mode", ai ? "ai" : "manual");
	}, [items, inferred, description, ai, review]);
	function replace(values: Line[], marks: string[][] = []) {
		set(values);
		setReview(marks.length > 0);
		mark(marks);
		toggle(false);
		say("");
	}
	async function submit() {
		wait(true);
		say("");
		try {
			if (ai) {
				const data = await api("intake", { description });
				replace(
					lines.parse(
						data.workloads.map(
							({ inferred, ...v }: Line & { inferred: string[] }) => v,
						),
					),
					data.workloads.map((v: { inferred: string[] }) => v.inferred),
				);
				say("Review the inferred values before calculating.");
			} else {
				const { id, result } = await api("reports", items);
				save(
					"history",
					[
						{
							id,
							date: new Date().toLocaleDateString(),
							savings: result.savings,
						},
						...load("history", []),
					].slice(0, 20),
				);
				location.assign(`/r/${id}`);
			}
		} catch (e) {
			say(e instanceof Error ? e.message : "Please try again.");
			toggle(false);
		} finally {
			wait(false);
		}
	}
	return (
		<>
			<section className="intro between">
				<div>
					<h1>LLM cost optimizer</h1>
					<p>Compare models and find ways to lower your monthly API bill.</p>
				</div>
				<a className="providers" href="#pricing">
					<div>
						{providers.map((p) => (
							<span key={p}>
								<Logo provider={p} />
							</span>
						))}
					</div>
					{providers.length} providers · {models.length} models
				</a>
			</section>
			<form
				className={ai ? "editor ai" : "editor"}
				onSubmit={(e) => {
					e.preventDefault();
					submit();
				}}
			>
				<div className="panel entry">
					<div className="toolbar between">
						<div className="tabs">
							{["Manual input", "Describe with AI"].map((v, i) => (
								<button
									type="button"
									key={v}
									disabled={busy}
									aria-pressed={ai === !!i}
									onClick={() => {
										toggle(!!i);
										say("");
									}}
								>
									{i ? <Sparkles /> : <SlidersHorizontal />}
									{v}
								</button>
							))}
						</div>
						<button
							type="button"
							disabled={busy}
							className="link"
							onClick={() => replace(example)}
						>
							<FlaskConical />
							Load example
						</button>
					</div>
					{message && <p role="status">{message}</p>}
					{ai ? (
						<section className="work">
							<h2>Describe your workload</h2>
							<p>
								Include your model, monthly volume, and task. Leave out
								sensitive data.
							</p>
							<textarea
								aria-label="Workload description"
								required
								minLength={5}
								maxLength={1200}
								value={description}
								onChange={(e) => type(e.target.value)}
								placeholder="We run a support chatbot on OpenAI with 40k chats a month, a long system prompt, and a nightly job that tags 200k tickets…"
							/>
							<div className="between">
								<span>{description.length} / 1200</span>
								<button type="submit" disabled={busy} className="primary">
									{busy ? <LoaderCircle /> : <Sparkles />}Extract workloads
								</button>
							</div>
						</section>
					) : (
						<>
							{items.map((l, i) => {
								const provider = providerOf(l.model);
								function edit(patch: Partial<Line>) {
									set(items.map((v, j) => (j === i ? { ...l, ...patch } : v)));
									mark(
										inferred.map((v, j) =>
											i === j ? v.filter((k) => !(k in patch)) : v,
										),
									);
								}
								const has = (k: string) => inferred[i]?.includes(k);
								return (
									<section className="work" key={i}>
										<div className="between heading">
											<h2>
												<span className="tile">
													<Layers />
												</span>
												Workload {i + 1}
											</h2>
											<div className="row">
												<button
													type="button"
													title="Duplicate workload"
													aria-label="Duplicate workload"
													disabled={items.length >= 10}
													onClick={() =>
														replace(
															[...items, l],
															[
																...items.map((_, j) => inferred[j] || []),
																inferred[i] || [],
															],
														)
													}
												>
													<Copy />
												</button>
												<button
													type="button"
													title={
														items.length > 1
															? "Remove workload"
															: "Reset workload"
													}
													aria-label={
														items.length > 1
															? "Remove workload"
															: "Reset workload"
													}
													onClick={() =>
														items.length > 1
															? replace(
																	items.filter((_, j) => i !== j),
																	inferred.filter((_, j) => i !== j),
																)
															: replace([initial])
													}
												>
													{items.length > 1 ? <Trash2 /> : <RotateCcw />}
												</button>
											</div>
										</div>
										<div className="grid fields">
											<Select
												label="Provider"
												mark={has("model")}
												value={provider}
												options={providers}
												icon={
													<img
														alt=""
														src={`/${logos[providers.indexOf(provider)]}.svg`}
													/>
												}
												onChange={(p) =>
													edit({
														model: models.find((m) => m.provider === p)?.name,
														offPeak: false,
													})
												}
											/>
											<Select
												label="Model"
												mark={has("model")}
												value={l.model}
												options={models
													.filter((m) => m.provider === provider)
													.map((m) => m.name)}
												onChange={(model) => edit({ model })}
											/>
											<Select
												label="Task type"
												icon={<MessagesSquare />}
												mark={has("task")}
												value={l.task}
												options={tasks}
												onChange={(task) =>
													edit({ task: task as Line["task"] })
												}
											/>
											<Select
												label="Quality requirement"
												icon={<ShieldCheck />}
												mark={has("quality")}
												options={qualities}
												value={l.quality}
												onChange={(quality) =>
													edit({ quality: quality as Line["quality"] })
												}
											/>
										</div>
										<div className="grid volume">
											{(["requests", "input", "output"] as const).map(
												(k, n) => (
													<label key={k}>
														{
															[
																"Requests / month",
																"Avg. input tokens",
																"Avg. output tokens",
															][n]
														}
														{has(k) && <small>Inferred</small>}
														<input
															required
															inputMode="numeric"
															pattern="[0-9,]+"
															value={l[k] ? l[k].toLocaleString("en-US") : ""}
															onChange={(e) => {
																const val = Number(
																	e.target.value.replaceAll(",", ""),
																);
																if (Number.isSafeInteger(val) && val >= 0) {
																	const max = [1e9, 100000, 16000][n];
																	e.target.setCustomValidity(
																		val > max
																			? `Maximum ${max.toLocaleString()}`
																			: "",
																	);
																	edit({ [k]: val });
																}
															}}
														/>
													</label>
												),
											)}
										</div>
										{provider === "DeepSeek" && (
											<label className="check">
												<input
													type="checkbox"
													checked={l.offPeak}
													onChange={(e) => edit({ offPeak: e.target.checked })}
												/>
												Use off-peak rates{" "}
												{has("offPeak") && <small>Inferred</small>}
											</label>
										)}
										<div className="grid lower">
											{(["prefix", "batch"] as const).map((k, n) => (
												<label key={k}>
													<span className="between">
														<span>
															{n ? "Batch eligible" : "Repeated prefix"}{" "}
															<span
																className="hint"
																data-tip={
																	n
																		? "Requests that can wait up to 24 hours."
																		: "Input tokens shared at the start of each prompt."
																}
															>
																<CircleHelp />
															</span>
														</span>
														<b>{l[k]}%</b>
													</span>
													{has(k) && <small>Inferred</small>}
													<input
														type="range"
														min="0"
														max="100"
														value={l[k]}
														style={{
															background: `linear-gradient(90deg,#008462 ${l[k]}%,#e0e9e6 ${l[k]}%)`,
														}}
														onChange={(e) => edit({ [k]: +e.target.value })}
													/>
													<div className="hinttext">
														{n
															? "Requests that can wait 24 hours"
															: "Shared input across requests"}
													</div>
												</label>
											))}
										</div>
									</section>
								);
							})}
							<div className="actions between">
								<button
									type="button"
									className="outline"
									disabled={items.length >= 10}
									onClick={() => set([...items, initial])}
								>
									<Plus />
									Add workload
								</button>
								<button
									className="link"
									type="button"
									onClick={() => {
										failImport("");
										upload.current?.showModal();
									}}
								>
									<FileUp />
									Import CSV
								</button>
							</div>
						</>
					)}
				</div>
				{!ai && (
					<Preview
						items={items}
						busy={busy}
						review={review || inferred.some((v) => v.length > 0)}
					/>
				)}
			</form>
			<dialog aria-label="Import monthly usage" ref={upload}>
				<div className="between">
					<h2>Import monthly usage</h2>
					<button
						type="button"
						aria-label="Close"
						onClick={() => upload.current?.close()}
					>
						<X />
					</button>
				</div>
				<p>
					Choose one month of usage with model, requests, input tokens and
					output tokens. A successful import replaces your draft. Files stay in
					this browser.
				</p>
				<p>
					<a href="/example-usage.csv" download>
						Download example CSV
					</a>{" "}
					· 1 MB maximum
				</p>
				<input
					type="file"
					aria-label="Monthly usage CSV"
					accept=".csv,text/csv"
					onChange={(e) => {
						const file = e.target.files?.[0];
						if (file) importFile(file);
						e.target.value = "";
					}}
				/>
				{csvError && <p role="alert">{csvError}</p>}
			</dialog>
			<Catalog />
		</>
	);
}
function Results() {
	const [result, set] = useState<Report>(),
		[message, say] = useState("Loading report…"),
		[copied, copy] = useState(false);
	useEffect(() => {
		api(`reports/${id}`)
			.then(set)
			.catch(() => say("Unable to load this report."));
	}, []);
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
						We compare a full switch against routing 30% to an economy model for
						balanced workloads. This assumes roughly one easy request in three
						can be identified by rules. Frontier tasks never route down.
						Negative contributions mean higher list prices.
					</p>
					<p>
						We price the selected traffic using a 90% cache hit scenario for
						prefixes of 512 tokens on listed Claude models, 4,096 on Gemini and
						1,024 elsewhere. On delayable traffic we use the larger of cache
						savings and 50% batch savings where available. Meterline’s
						hypothetical 20% commitment applies last to remaining spend. No
						existing discounts assumed. Test quality, cache eligibility and
						actual hit rates before migrating.
					</p>
				</details>
			</section>
			<Lead summary={summary} />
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
										? `30% to ${target}`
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
											`Route 30% to ${alternatives.routeName}`,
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
function Lead({ summary }: { summary: ReturnType<typeof savingsSummary> }) {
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
createRoot(document.getElementById("root") as HTMLElement).render(<App />);
