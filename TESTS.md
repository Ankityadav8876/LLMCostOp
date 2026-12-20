# Verification

Run npm test after npm ci. The 24 tests in tests/engine.test.ts include the 22 cases below plus two PostgreSQL configuration tests. These verify that Neon uses verified TLS with explicit DNS fallback opt-in and that other PostgreSQL connections keep their original resolver settings. Five API tests run in tests/api.test.ts. The API suite needs loopback access and uses an isolated in-memory Postgres instance with simulated external services.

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

Run `npm run test:e2e` from the root with Chrome installed. Playwright builds the client, starts a disposable local server on 127.0.0.1:3197 and uses in-memory storage with external providers disabled. The main workflow in tests/smoke.spec.ts checks live recalculation, provider pricing, six-month projections, month selection, six model options and print rendering. It writes screenshots to test-results/screens, checks AI fallback, persists two rows across reload, creates a public report, checks Open Graph metadata and card status, saves a synthetic lead, checks privacy and tests for horizontal overflow at 375px. No live provider calls are tested.



13. Check declared cache floors and example cache hits on Gemini and Claude.
14. Exclude savings when no affordable upgrade meets the required tier.
15. Offer price alerts when savings depend entirely on a commitment.
16. Route small and large savings to the correct signup.
17. Weight CSV totals by request volume and reject unknown models.
18. Count separately billed cache usage once.

19. Keep routing and batch counts whole for small workloads.
20. Charge independent cache misses on each model.
21. Attribute full batch savings without counting cache savings twice.
22. Reject contradictory CSV totals and duplicate headers.

The five tests in tests/api.test.ts reset the in-memory quotas before each case.

1. Simulated Groq success, invalid schema and timeout fallback.
2. Oversize rejection and exhausted daily reservation before dispatch.
3. Equivalent endpoint paths use the same hourly quota.
4. Accept an email-only lead.
5. Simulated Resend URL, database lead persistence, public privacy, size and rate limits.

The first browser test checks recovery from malformed local storage, duplication, unfinished drafts and reset. The third test in tests/smoke.spec.ts uploads the example CSV, supplies a simulated AI extraction, verifies that inferred fields and review state survive a reload, then edits the result and calculates. All three browser tests use the same command above.
