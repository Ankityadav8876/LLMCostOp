import type React from "react";
import { useState, useEffect, useRef } from "react";
import {
	ChevronDown,
	CircleHelp,
	Copy,
	Layers,
	LoaderCircle,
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
	models,
	providers,
	tasks,
	qualities,
	draftLines,
	lines,
	type Line,
} from "../../shared/engine";
import { Preview, Catalog, Logo, logos } from "./charts";
import { load, save } from "./storage";
import { api } from "./api";
import { providerOf } from "./providers";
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
export function Editor() {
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
		() => draftLines.safeParse(load("draft", null)).data || [initial],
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
	function replace(
		values: Line[],
		marks: string[][] = [],
		pending = marks.length > 0,
	) {
		set(values);
		setReview(pending);
		mark(marks);
		toggle(false);
		say("");
	}
	async function submit() {
		if (busy) return;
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
															review,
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
																	review,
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
															ref={(input) => {
																const max = [1e9, 100000, 16000][n];
																input?.setCustomValidity(
																	l[k] > max
																		? `Maximum ${max.toLocaleString()}`
																		: "",
																);
															}}
															pattern="[0-9,]+"
															value={l[k] ? l[k].toLocaleString("en-US") : ""}
															onChange={(e) => {
																const val = Number(
																	e.target.value.replaceAll(",", ""),
																);
																if (Number.isSafeInteger(val) && val >= 0) {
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
