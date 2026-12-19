import express from "express";
import compression from "compression";
import { createHash } from "node:crypto";
import { z } from "zod";
import { sql, allowed } from "./database";
import { env, port, origin } from "./config";
import { intake } from "./routes/intake";
import { leads } from "./routes/leads";
import { reports } from "./routes/reports";
const app = express();
app.use(compression());
app.use(
	"/assets",
	express.static("dist/assets", { maxAge: "1y", immutable: true }),
);
app.get("/healthz", async (_req, res) => {
	await sql("SELECT 1");
	res.json({ status: "ok" });
});
app.disable("x-powered-by");
if (env.PROXY_HOPS) app.set("trust proxy", Number(env.PROXY_HOPS));
app.use(express.json({ limit: "16kb" }));
app.use("/api", async (req, res, next) => {
	res.set("Cache-Control", "no-store");
	if (req.method === "POST") {
		const ip = createHash("sha256")
			.update(req.ip || "unknown")
			.digest("hex");
		const endpoint = req.path.toLowerCase().replace(/\/+$/, "");
		const key =
			endpoint === "/intake" ? "ai" : endpoint === "/leads" ? "lead" : "report";
		if (
			!(await allowed(
				key + ip + Math.floor(Date.now() / 3600000),
				key === "report" ? 60 : 5,
			))
		) {
			res
				.status(429)
				.json({ error: "Hourly limit reached. Try again next hour." });
			return;
		}
	}
	next();
});
app.use(intake, leads, reports);
app.use(express.static("dist"));
const errors: express.ErrorRequestHandler = (err, _req, res, _next) => {
	const bad =
		err instanceof z.ZodError || err.status === 400 || err.status === 413;
	res.status(bad ? 400 : 500).json({
		error: bad
			? "Check your entries and try again."
			: "Unable to complete request. Please retry.",
	});
};
app.use(errors);
export const server = app.listen(port, env.HOST || "127.0.0.1", () =>
	console.log(`Tokenwise ${origin}`),
);
