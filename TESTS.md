# Verification

Run npm test after npm ci. The first eighteen tests live in tests/engine.test.ts. Four API tests run in tests/api.test.ts. The API suite needs loopback access and uses an isolated in-memory Postgres instance with simulated external services.

1. Convert request volumes and per-million rates into current dollars.
2. Sum separate workloads.
3. Keep frontier comparisons in tier.
4. Exclude short cache prefixes.
5. Apply half-price batch to uncached requests.
6. Avoid overlapping cache and batch discounts.
7. Reconcile all contributions across every model, quality and task combination.
8. Accept a valid AI estimate with inferred keys.
9. Reject invented model names.
10. Reject missing inference arrays and invalid percentages.
11. Reject contact data in public inputs.
12. Check all five savings levers in a mixed workload and exclude a simultaneous switch on routed requests.

Run npm run lint, npm run typecheck and npm run build for CI parity.

Run `npm run test:e2e` from the root with Chrome installed. Playwright builds the client, starts a disposable local server on 127.0.0.1:3197 and uses in-memory storage with external providers disabled. The first flow in tests/smoke.spec.ts checks live recalculation, provider pricing, six-month projections, month selection, six model options and print rendering. It writes screenshots to test-results/screens, checks AI fallback, persists two rows across reload, creates a public report, checks Open Graph metadata and card status, saves a synthetic lead, checks privacy and tests for horizontal overflow at 375px. No live provider calls are tested.



13. Check declared cache floors and example cache hits on Gemini and Claude.
14. Exclude savings when no affordable upgrade meets the required tier.
15. Offer price alerts when savings depend entirely on a commitment.
16. Route small and large savings to the correct signup.
17. Weight CSV totals by request volume and reject unknown models.
18. Count separately billed cache usage once.

The four tests in tests/api.test.ts run in order against a single disposable database to exercise quota state.

1. Simulated Groq success, invalid schema and timeout fallback.
2. Oversize rejection and exhausted daily reservation before dispatch.
3. Equivalent endpoint paths use the same hourly quota.
4. Simulated Resend URL, database lead persistence, public privacy, size and rate limits.

The second test in tests/smoke.spec.ts uploads the example CSV, supplies a simulated AI extraction, verifies that inferred fields and review state survive a reload, then edits the result and calculates. Both browser tests use the same command above.
