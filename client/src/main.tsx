import { useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
	ArrowRight,
	BookOpen,
	History,
	X,
	ShieldCheck,
	Calculator,
	ReceiptText,
} from "lucide-react";
import { money } from "../../shared/engine";

import { Editor } from "./Editor";
import { Results } from "./Results";
import { load } from "./storage";
import "@fontsource-variable/inter/index.css";
import "./style.css";
const id = location.pathname.split("/")[2];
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
			<main>{id ? <Results id={id} /> : <Editor />}</main>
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
createRoot(document.getElementById("root") as HTMLElement).render(<App />);
