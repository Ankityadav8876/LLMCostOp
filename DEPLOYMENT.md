# Tokenwise from VS Code to Render

## Open and run

Open VS Code, choose File → Open Folder and select LLMCostOp, the folder containing package.json. Choose Terminal → New Terminal. Run all commands here. Use Node 22.15 or a newer Node 22 release. In PowerShell use npm.cmd if execution policy blocks npm.ps1.

1. On a fresh checkout run `npm ci`. Copy `.env.example` to `.env` only if .env does not already exist.
2. Run `npm run dev:local` and open http://127.0.0.1:3100. This uses .devdata and disables external services. Stop with Ctrl+C. You can also use Terminal → Run Task → Tokenwise - Local demo.
3. Expand README.md in Explorer for the assignment documents. Expand package.json for configuration files. Generated folders are hidden only in Explorer.
4. Use `npm run lint`, `npm run typecheck`, `npm test` and `npm run test:e2e`. The last command builds the client and uses Chrome with a disposable database. Stop other local servers before rebuilding to avoid replacing served files mid-request.

## Project map

| Folder | Purpose |
|---|---|
| client/src and client/public | React interface, charts, CSV import and assets |
| server/src and server/src/routes | Express, database, AI and email endpoints |
| shared | Workload schemas, prices and cost engine |
| scripts | Local demo and read-only database diagnostics |
| tests | Unit, API and browser tests |
| screens | Submission screenshots and recording |
| .vscode and .github/workflows | Editor tasks and CI |

## Before deploying

1. Open [Neon](https://console.neon.tech/). Verify organization org-cool-lab-99548909, project fragrant-night-22342523 and branch br-fragrant-scene-bi41wu7a. Select Connect, the correct database and role, and copy the complete pooled URL into DATABASE_URL. Keep its TLS options. Never paste the connection string into chat or Git.
2. Run `npm run check:db`. This checks tables and permissions without writes. ENOTFOUND means the hostname did not resolve. Verify the URL and branch in Neon. On a network that permits public DNS, setting `NEON_DNS_FALLBACK=google` enables a fallback only for Neon when local resolution fails. It sends the endpoint hostname to Google Public DNS over HTTPS. PostgreSQL credentials go directly to Neon with full TLS verification. Leave this setting unset on the host unless necessary. A successful connection alone cannot establish the branch ID.
3. Run `npm run dev`. This initializes reports, leads and quotas on the selected database if absent. Check http://127.0.0.1:3000/healthz and the Neon tables. Local records are not copied.
4. Use a dedicated Groq key. Test a real extraction with non-sensitive data and confirm review before pricing. Resend's test sender only supports the account owner's inbox. For other recipients [verify a sender domain](https://resend.com/domains) and set EMAIL_FROM to an address on it.
5. Review `git status --short` and `git diff --stat`. Run `git check-ignore .env` and confirm .env is ignored. Review .env.example for credentials. Commit only reviewed files. Run `git log -1 --oneline` to confirm the intended change is committed.

## Deploy only when ready to share

A private GitHub repository can back a publicly reachable Render service. Report links expose workload data to anyone with the link. Use synthetic workloads for external tests.

1. Create an empty private GitHub repository. Review `git remote -v`. If no origin exists, run `git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPO.git` using your actual URL. Run `git push -u origin main` and check GitHub Actions.
2. In the [Render dashboard](https://dashboard.render.com/) select New → Web Service. Connect the repository and choose main. Use Node as the runtime, leave Root Directory blank and select a plan after reviewing the cost. One service runs the full application.
3. Set Build Command to `npm ci --include=dev && npm run build`, Start Command to `npm start`, and Health Check Path to `/healthz`. Use Node 22.15+ within the 22.x line. Set HOST to 0.0.0.0. Leave PORT to Render.
4. In Environment, add DATABASE_URL, GROQ_API_KEY, RESEND_API_KEY and EMAIL_FROM as private service variables. Set PUBLIC_URL to the actual service HTTPS origin, for example https://your-service.onrender.com. If unknown until creation, set it immediately after the first deployment and redeploy before sharing. Never use localhost for production. Configure PROXY_HOPS for the verified trusted proxy chain. Check that different clients do not share one hourly quota.
5. Create the web service. Confirm the build succeeded, then check /healthz returns {"status":"ok"}. Generate a report and reopen its link in a private window. Check /r/REPORT_ID/card.png, verify email delivery to a controlled inbox and confirm the link points at your deployed service. Confirm the record persists after a restart.
6. Run mobile Lighthouse on the deployed URL. The assignment requires 85 performance, 90 accessibility and 90 best practices. Add the deployed URL to README.md. The assignment separately requires a public GitHub repo, real interviews and dated development history. Change visibility only after a deliberate privacy review.

References include [Render web services](https://render.com/docs/web-services), [Node deployment](https://render.com/docs/deploy-node-express-app), [Neon connections](https://neon.com/docs/connect/connect-from-any-app) and [Resend sender limits](https://resend.com/docs/knowledge-base/403-error-resend-dev-domain).
