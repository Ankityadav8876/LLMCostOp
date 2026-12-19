# External integration checklist

The manual calculator, CSV import, charts, PDF printing, local report links, card generation and local lead storage work without external accounts. The server reads `.env` from the repository root on startup. Restart it after editing the file. Do not put provider credentials in client files, browser storage, screenshots or variables prefixed with VITE_.

## 1. Plain-English workload extraction

- Open [Groq API keys](https://console.groq.com/keys). Create a dedicated key and set `GROQ_API_KEY`.
- [The intake route](server/src/routes/intake.ts) sends only the prompt and submitted description to Groq using openai/gpt-oss-20b. Omit sensitive data from descriptions.
- Try **Describe with AI** with a short example. Check the inferred fields before calculating. If unavailable, manual entry remains enabled.

## 2. Transactional email

- Create a [Resend API key](https://resend.com/api-keys) with sending access and set `RESEND_API_KEY`.
- Configure a [verified sending domain](https://resend.com/domains) and use an address on it for `EMAIL_FROM`, for example reports@your-domain.example. See [Resend setup](https://resend.com/docs/send-with-nodejs).
- Set `PUBLIC_URL` to the origin serving the app, including the scheme. A loopback address only works on the same machine. Use a reachable HTTPS origin before emailing recipients on other devices.
- [The lead route](server/src/routes/leads.ts) saves the contact before trying to send. Test with an inbox you control. A successful API response confirms acceptance, not inbox delivery.

## 3. Database

- Local development uses PGlite in `.data/`. Leave `DATABASE_URL` blank for this mode. Use `DATA_DIR` only to change the local directory.
- For shared hosting use a PostgreSQL connection string from a service such as [Neon](https://neon.com/docs/connect/connect-from-any-app) or your own server. Set `DATABASE_URL` with the TLS options supplied by your host.
- [Database initialization](server/src/database.ts) creates reports, leads and quotas. Changing databases does not migrate existing records. Use one shared quota database per Groq key across replicas.

## 4. Hosting and access

- No hosting account is required while the project is private. To deploy later, use a Node host or a container, set PORT and HOST as required and configure PUBLIC_URL. Only change PROXY_HOPS for a known trusted proxy topology.
- Use GET /healthz to check database connectivity. Test an unlisted report and its /card.png URL. Anyone with the report link can see model and usage data.
- A GitHub account is only needed for remote hosting and GitHub Actions. No GitHub token belongs in the app.

## Services you can skip

No OpenAI, Anthropic, Gemini, Mistral or DeepSeek keys are used for price comparisons. Rates come from [the versioned catalog](shared/engine.ts) with [documented sources](PRICING_SOURCES.md). There is no live price feed. Call requests and price-alert interests are stored as leads. No CRM, booking service or automated notification worker is connected.
