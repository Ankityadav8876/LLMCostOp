import { defineConfig } from "@playwright/test";
const baseURL = "http://127.0.0.1:3197";
export default defineConfig({
	testDir: "tests",
	testMatch: "**/*.spec.ts",
	use: { baseURL, channel: process.env.BROWSER_CHANNEL || "chrome" },
	webServer: {
		command: "node --import tsx server/src/index.ts",
		url: `${baseURL}/healthz`,
		env: {
			PORT: "3197",
			HOST: "127.0.0.1",
			PUBLIC_URL: baseURL,
			DATA_DIR: "memory://",
			DATABASE_URL: "",
			PROXY_HOPS: "0",
			GROQ_API_KEY: "",
			RESEND_API_KEY: "",
			EMAIL_FROM: "",
		},
		reuseExistingServer: false,
	},
});
