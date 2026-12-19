import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import sharp from "sharp";
import { origin } from "../config";
import { sql, getReport } from "../database";
import { lines, report, money } from "../../../shared/engine";
import { Router } from "express";
export const reports = Router();
reports.post("/api/reports", async (req, res) => {
	const result = report(lines.parse(req.body));
	const id = randomUUID();
	await sql("INSERT INTO reports(id,result) VALUES ($1,$2)", [
		id,
		JSON.stringify(result),
	]);
	res.json({ id, result });
});
reports.get("/api/reports/:id", async (req, res) => {
	const result = await getReport(req.params.id);
	if (!result) {
		res.status(404).json({ error: "Report not found." });
		return;
	}
	res.json(result);
});
reports.get("/r/:id", async (req, res) => {
	const result = await getReport(req.params.id);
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
reports.get("/r/:id/card.png", async (req, res) => {
	const result = await getReport(req.params.id);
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
