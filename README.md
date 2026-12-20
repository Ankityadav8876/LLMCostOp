# Tokenwise

[Open in VS Code, check the database and deploy](DEPLOYMENT.md)

Tokenwise helps engineers and founders estimate how much of their LLM bill they could save by changing models, routing requests and using discounts. It combines multiple workloads into one shareable cost report with a breakdown for each task.

[Manual form](screens/home.png) · [AI intake](screens/intake.png) · [Report](screens/report.png) · [Local demo](screens/demo.webm)

![Tokenwise calculator](screens/home.png)

## Local setup

Use Node 22.15+ and npm. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. This builds once and starts Express. Restart after changes. Use Load example for a two-line scenario. No keys are required to calculate, store or share locally. Use one server per PGlite directory.

## Project structure

Run npm commands from the root. One package manifest and lockfile cover the full app.

| Location | Contents |
|---|---|
| [client/src](client/src) | React app shell, workload editor, charts, report view, browser storage, API client, CSV importer and CSS |
| [client/public](client/public) | Provider icons, branding and sample CSV |
| [server/src](server/src) | Express entry point, environment configuration, PostgreSQL access and AI prompt |
| [server/src/routes](server/src/routes) | Report creation, public pages and cards, AI extraction and lead emails |
| [shared](shared) | Typed model catalog, Zod schemas and deterministic savings calculations |
| [tests](tests) | Engine, API and browser tests |
| [screens](screens) | Demo, screenshots and sample report |

Vite builds the client into root `dist/`. Express serves it and the API on one origin. Assignment documents stay at the root.

## External services

See [the integration checklist](INTEGRATIONS.md). On a fresh clone copy `.env.example` to `.env` at the root. Keep it private.

| Variable | Purpose |
|---|---|
| PORT, HOST | Defaults to 3000 on loopback. Use 0.0.0.0 on a container host. |
| PUBLIC_URL | Canonical HTTPS origin for social cards and email links |
| DATABASE_URL | Managed Postgres connection string with TLS. Without it the server uses PGlite under DATA_DIR or .data |
| PROXY_HOPS | Trusted reverse proxy count, zero by default. Configure only behind a known fixed proxy chain. |
| GROQ_API_KEY | Dedicated key for JSON intake. Missing key opens manual mode |
| RESEND_API_KEY, EMAIL_FROM | Resend key and verified sender. Delivery also requires PUBLIC_URL |

## Deployment

Create a Node web service with persistent managed Postgres. Configure the above variables and use `npm ci && npm run build` followed by `npm start`. The database role must be able to create tables. Check report and card URLs externally, send a test email to a controlled inbox, verify proxy settings, and measure mobile Lighthouse before launch. No public deployment has been made. Local report links work on the serving machine only.

## Decisions

1. React keeps repeated forms and inference labels synchronized without a page builder.
2. One Express service lets the API and social crawlers use the same report snapshot.
3. Embedded Postgres reduces setup time. Hosted deployments need shared durable storage.
4. Explicit task ratings make recommendations inspectable but require validation with real prompts.
5. The calculator uses a conservative batch overlap rule, which can understate discounts where stacking is supported.

Read [architecture](ARCHITECTURE.md), [rates](PRICING_SOURCES.md), [tiers](MODEL_TIERS.md), [prompt](PROMPTS.md) and [test instructions](TESTS.md). Provider marks come from @lobehub/icons-static-svg. Prices are a dated snapshot. Alerts and calls are interest records for follow-up. No automated repricing worker or scheduling integration runs.

![AI input](screens/intake.png)
![Savings](screens/report.png)

## Interactive analysis

The manual calculator previews current input and output charges. Select either token row to inspect its share of spend. The pricing explorer links to official tables for six providers. Load example uses a mixed chat and classification workload that exercises every savings lever. On the report, choose 6M or 12M and focus a month to compare cumulative expenses assuming constant usage. Save PDF opens the browser print dialog. The print view omits the private contact form.
[Sample PDF report](screens/sample-report.pdf)

## Usage import

Choose **Import CSV** on the manual form. Use one month of model-level data with a supported model ID, request counts and total input/output tokens. See [sample CSV](client/public/example-usage.csv). OpenAI-style num_model_requests and Anthropic-style uncached_input_tokens with separate cache columns are supported. Exports without request counts need that column added. Averages are rounded. Review all default task, quality and discount values before calculating. Raw CSV data stays local.

## Container deployment

Build with `docker build -t tokenwise .` and run with `docker run --rm --env-file .env -p 127.0.0.1:3000:3000 -v tokenwise-data:/home/node/.data tokenwise`. Set HOST=0.0.0.0 inside the container if overriding it. The health endpoint is /healthz. For a hosted deployment use an external Postgres database and the public HTTPS origin. The container configuration has not been exercised locally.

See [requirement audit](REQUIREMENTS.md) for local verification and outstanding submission work.
