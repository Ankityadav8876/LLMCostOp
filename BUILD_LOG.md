> **Note:** I started developing this project locally . I pushed those commits to GitHub on December 20, toward the end of the development period.

## Day 1 — 2026-12-17
**Hours worked:** Not recorded.
**Shipped today:** No deliverable recorded for this date. 
**Learned:** Not recorded.
**Stuck on:** Not recorded.
**Tomorrow:** The next day's work covers the first local version of the calculator and shareable reports.

## Day 2 — 2026-12-18
**Hours worked:** 4 hours. Development was AI-assisted.
**Shipped today:** Built the first local version of Tokenwise. Users could enter workloads manually, import a CSV or review AI-extracted values, then generate a shareable report with cost charts and model recommendations. Added pricing tests and simulated API tests.
**Learned:** Two names can point to the same model. Counting aliases separately would have overstated the number of DeepSeek options in the pricing catalog.
**Stuck on:** Without live provider credentials, I could test the intake and email flows only with simulated responses.
**Tomorrow:** Separate the calculator UI, API routes and pricing logic so each can be changed and tested independently.

## Day 3 — 2026-12-19
**Hours worked:** Not recorded.
**Shipped today:** Moved the React editor and report views into `client/`, split the Express server into intake, report and lead routes under `server/`, and moved the cost engine into `shared/`. Organized the test suites under `tests/` and documented the external integrations.
**Learned:** Sharing one pricing engine lets the browser preview and the server-generated report use the same calculation rules.
**Stuck on:** Moving the files changed how Vite found the app entry point and how Docker copied the server code. I updated both configurations and the test paths together.
**Tomorrow:** Connect Neon, check that reports persist and test the calculator with small workloads and incomplete drafts.

## Day 4 — 2026-12-20
**Hours worked:** Not recorded.
**Shipped today:** Added a read-only Neon connection check and verified the reports, leads and quotas tables. Fixed fractional request routing, cache calculations and draft recovery. All 24 unit tests, 5 API tests and 3 browser tests passed locally.
**Learned:** A single request cannot be split between models. Routing now rounds down to whole requests, and each model accounts for its own first cache miss.
**Stuck on:** The local network failed to resolve the Neon hostname. An optional DNS fallback restored connectivity while keeping TLS verification enabled. Low disk space also interrupted the Docker build.
**Tomorrow:** Verify the Docker build in CI, start the container locally and check Neon from inside it.

## Day 5 — 2026-12-21
**Hours worked:** Not recorded.
**Shipped today:** Updated `.dockerignore` and added manual runs and a Docker build job to GitHub Actions. Started Tokenwise on port 8080, verified Docker health and checked all three Neon tables from inside the container. Created a silent 70-second demo covering CSV import, savings charts and mobile reports.
**Learned:** Docker passed the quotes around the database URL through to the application. Checking the stopped container's logs revealed why startup failed before the container name conflict appeared.
**Stuck on:** The failed container still owned the name. I renamed it as a backup, removed the outer quotes from the affected local environment values and started a fresh container. The homepage returned HTTP 200 and Docker reported it healthy.
**Tomorrow:** Check the GitHub Actions results, deploy to Render and verify a shared report and mobile Lighthouse scores on the live URL.



