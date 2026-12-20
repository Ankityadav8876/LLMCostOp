import { randomUUID } from "node:crypto";
import { z } from "zod";
import { env, origin } from "../config";
import { sql, getReport } from "../database";
import { money } from "../../../shared/engine";
import { Router } from "express";
export const leads = Router();
const contact = z.strictObject({
	email: z.email().max(254),
	company: z.string().max(100).default(""),
	role: z.string().max(80).default(""),
	band: z.string().max(30).default(""),
	intent: z.enum(["report", "alerts", "call"]).default("report"),
});
leads.post("/api/leads", async (req, res) => {
	const id = z.uuid().parse(req.body?.id);
	const details = contact.parse(req.body.contact);
	const result = await getReport(id);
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
