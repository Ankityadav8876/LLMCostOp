# Meterline Round 1 readiness

Private local build reviewed on 2026-12-18. The application can be demonstrated locally. The submission is incomplete.

## Product acceptance

| Brief | Local result | Remaining evidence |
|---|---|---|
| 1. Workload input | Up to ten lines, six providers, twenty models, six task types, quality, prefix, batch, persistent drafts and inferred fields. | DeepSeek lists only two distinct models. Peak and off-peak rates are separate choices. Recheck the catalog before submission. |
| 2. Natural language | Server-side Groq JSON call, Zod validation, editable review, inference labels, manual fallback and saved mode. | Provider responses simulated. Verify a real intake and document the prompt comparison. |
| 3. Cost engine | Published text rates, per-task tiers, separate full switch and routing alternatives, cache writes and reads, batch overlap protection and optional 20% discount. Unaffordable upgrades stay at baseline. | Quality ratings are judgments based on documentation. Cache hits and the routing split are scenarios. |
| 4. Report | Three headline figures, interactive projections, five savings bars, pre-commitment savings, top three options, per-line plans, print, share and appropriate follow-up. | Verify with real workloads and compare against invoices. |
| 5. Leads | PostgreSQL storage, optional fields, call and alert interest, Resend integration, hourly limits, global daily reservations, timeouts and strict inputs. | Configure a dedicated Groq key, verified sender, Resend key, public origin and hosted database. Test a real inbox. |
| 6. Public sharing | UUID routes, immutable snapshots, generated PNG and social card tags, no contact data in public input or output. | Loopback links are local. A public deployment and external crawler check are pending. |

## Deliverables

- README.md contains setup, screenshots, local demo, container instructions and five decisions. Add the public URL after deployment.
- ARCHITECTURE.md, TESTS.md, PRICING_SOURCES.md, MODEL_TIERS.md and PROMPTS.md cover the technical design, source assumptions and test plan.
- GTM.md, UNIT_ECONOMICS.md, LANDING_COPY.md and METRICS.md are drafts. Business metrics and margins are hypothetical.
- BUILD_LOG.md has one actual date. The hours entry needs the applicant's recorded time. Five further daily entries and commits on at least five actual calendar days are still required.
- RETRO.md includes implementation notes. The applicant's own five answers, personal scores and real prompt experiment are incomplete.
- CUSTOMER_CONVERSATIONS.md contains an interview plan only. Three real interviews with quotes and product implications are required.
- .github/workflows/ci.yml runs lint, type-check, tests and build. Hosted green checks, public repository, deployed app, deployed Lighthouse and submission remain pending. No files were published.

## Local verification

The 2026-12-18 Lighthouse 12.8.2 mobile run on the local calculator scored performance 89, accessibility 100, best practices 100. The first performance score was 76 before compression and font preloading. The assignment requires 85, 90 and 90 on the deployed origin. Local scores cannot establish compliance there.

The test suite has 24 unit tests, five API tests with simulated providers and three Chrome flows. See TESTS.md. A local Docker build was interrupted by insufficient disk space. Verify it separately if deploying via Docker.

## Optional features

Monthly usage CSV imports and a launch draft are included. No live model spot-check, automatic repricing emails or embeddable widget. Alert opt-ins are stored for follow-up.
