# Architecture

~~~mermaid
flowchart LR
    A[React draft] --> B[Express intake]
    B --> C[Groq JSON]
    C --> D[Zod validation]
    D --> E[Editable review]
    A --> E
    E --> F[Report API]
    F --> G[Deterministic engine]
    G --> H[(Postgres)]
    H --> I[Public report and Sharp preview]
    I --> J[Private lead API]
    J --> H
    J --> K[Resend]
~~~

React handles dynamic workload rows. Vite builds the static client. TypeScript and Zod keep one contract across runtime boundaries. Express serves the app, inserts crawler metadata, and owns credentials. The browser stores drafts and recent links locally. Only submitted AI descriptions reach Groq. Strict public inputs exclude free text. UUIDs give unlisted access, not authentication. Anyone with the link can read the workload. Saved reports preserve prices even after catalog changes.

Each candidate is priced independently. Input and output cost equals requests times the token-rate dot product divided by one million. We assume at most 90% warm reads after one mandatory miss and a shared prefix of at least 512 tokens for the listed Claude models, 4,096 for Gemini and 1,024 otherwise. See PRICING_SOURCES.md for assumptions. An ineligible current model must have a replacement within the original list cost before we count savings. Otherwise the line remains at baseline with a warning. The lead form offers price alerts when savings come only from commitment. Cache savings are capped below by zero. For each model, compare caching alone with batching whole eligible requests and caching the remaining traffic. Each model has its own initial cache miss. Compare staying, switching to the cheapest eligible total and routing up to 30% of balanced traffic, rounded down to whole requests. The split models routine follow-ups in roughly one request out of three. It requires an accurate rules-based classifier. Apply a fictional 20% commitment to remaining spend. Totals preserve full precision until display.

## Limits

JSON bodies stop at 16 KB. Each IP gets five attempts per hour for each of intake and leads and 60 for reports. PostgreSQL upserts reserve one of 100 global UTC-day requests before contacting Groq. Failed attempts count. With a 16,000-byte prompt plus description ceiling, even budgeting 32,000 input tokens including framing and 2,200 completion tokens at [Groq rates](https://console.groq.com/docs/models) gives $0.006232 per attempt. Reserving $0.05 per attempt caps the modeled daily budget at $5. One fetch, 15-second timeout, no tools or retry. Missing key, timeout or invalid response leaves manual entry available. Use a dedicated key, one shared quota database and recheck the bound on pricing changes. Database failure prevents dispatch.

## At 10,000 daily reports

Run stateless replicas with pooled Postgres, expire old quota buckets, cache immutable report images at the edge and queue emails with idempotency and retries. Bound public reads at the edge. Establish retention and deletion procedures before collecting real contacts. Track latency and abandonments separately for manual and AI entry. The fixed AI budget continues to limit extraction independently of report volume.

