import { z } from "zod";
import { prompt } from "../prompt";
import { allowed } from "../database";
import { env } from "../config";
import { intake as intakeSchema } from "../../../shared/engine";
import { Router } from "express";
export const intake = Router();
intake.post("/api/intake", async (req, res) => {
	const description = z
		.string()
		.trim()
		.min(5)
		.max(1200)
		.parse(req.body?.description);
	const fallback = " Enter your workload manually below.";
	if (!env.GROQ_API_KEY) {
		res.status(503).json({ error: `AI intake is offline.${fallback}` });
		return;
	}
	// Reserve $0.05 before every attempt, including timeouts. No retries.
	if (
		Buffer.byteLength(prompt + description) > 16000 ||
		!(await allowed(`daily:${new Date().toISOString().slice(0, 10)}`, 100))
	) {
		res.status(429).json({ error: `Daily AI budget reached.${fallback}` });
		return;
	}
	try {
		const response = await fetch(
			"https://api.groq.com/openai/v1/chat/completions",
			{
				method: "POST",
				signal: AbortSignal.timeout(15000),
				headers: {
					Authorization: `Bearer ${env.GROQ_API_KEY}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify({
					model: "openai/gpt-oss-20b",
					reasoning_effort: "low",
					max_completion_tokens: 2200,
					response_format: { type: "json_object" },
					messages: [
						{ role: "system", content: prompt },
						{ role: "user", content: description },
					],
				}),
			},
		);
		if (!response.ok) throw new Error("Intake service unavailable");
		const data = await response.json();
		res.json(intakeSchema.parse(JSON.parse(data.choices[0].message.content)));
	} catch {
		res
			.status(502)
			.json({ error: `AI couldn't extract reliable values.${fallback}` });
	}
});
