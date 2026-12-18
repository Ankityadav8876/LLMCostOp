# Implementation retrospective

Draft based on the local build and test record. These notes describe the Codex-assisted implementation. The applicant still needs to add personal observations, a real prompt trial and self-ratings.

## 1. The hardest bug

The original recommendation logic compared each eligible model with the current model after discounts. That looked reasonable until the quality selector and the baseline disagreed. A customer could choose a small economy model and require frontier quality. Every qualifying option might cost more. The calculator would keep the cheaper model, then count the hypothetical commitment as savings. The arithmetic still reconciled, so checking that the chart added up was insufficient.

The revealing case was a workload on Ministral 3 (3B) with the strictest quality requirement. The previous code could warn about the upgrade and still put savings from the ineligible model in the headline. The new decision checks the tier first. If no qualifying option fits the original list-price budget, the calculator leaves that workload at baseline, explains the gap and shows the qualifying alternatives. It claims zero savings for the line. A regression test now asserts that the workload is flagged, the baseline stays unchanged and all three comparisons meet the quality floor. This case exposed why recommendation tests need to cover the meaning of the output as well as conservation of dollars.

## 2. A decision that changed

The first design used a single repeated-prefix threshold of 1,024 tokens for every provider. That simplified the form and gave every candidate a comparable cache scenario. Checking the provider documentation more closely showed that the simplification could reverse a recommendation. A repeated prefix of 1,500 tokens is long enough for the selected Claude models but too short for the Gemini 4 models in this catalog.

The calculator now evaluates the minimum separately for each candidate. The thresholds for the listed Claude, Gemini and OpenAI models are 512, 4,096 and 1,024 tokens respectively. The remaining providers retain a documented modeling assumption. This keeps the input form unchanged while making the estimates easier to challenge. A regression test checks both sides of the Gemini threshold and a short eligible Claude prefix. A second change separated the theoretical commitment from technical savings. A visitor who already uses the cheapest viable setup can now see that their entire opportunity depends on a contract. That visitor gets a price alert option even if the hypothetical contract discount is large.

## 3. Prompt evolution

The phrase “a nightly job that tags 200k tickets” exposed an ambiguity during prompt review. The first draft had a rule for converting daily traffic to monthly counts. It did not explicitly separate job cadence from volume. Interpreting the number as tickets per night would produce six million tickets in a 30-day month. Reading it as the total volume of a monthly workload produces 200,000. Neither interpretation can be verified from the sentence alone.

The revised prompt chooses the monthly interpretation unless the user explicitly says “per night” and asks the model to flag the request count and any estimated batch percentage. The manual review screen preserves those flags after a reload. Provider simulations exercise schema handling, fallback and editable review. They cannot establish what a live model would infer. No live provider key was available during this build. A real failed output and a controlled rerun are still needed for the assignment. Use the same input, model and completion limit for both versions and record every field that changed.

## 4. AI assistance

Codex generated the React interface, Express routes, PostgreSQL access, cost engine, test fixtures, CI workflow and initial documentation. It also inspected provider pricing pages, exercised the interface through Chrome and drafted the business assumptions. The application itself uses an LLM only for translating text into proposed workload fields. All prices and recommendations come from deterministic code.

One concrete coding error was an import of an Inter font stylesheet that the installed package did not contain. Vite failed before the app could render. Inspecting the package files showed that the variable font package offered an index stylesheet. Changing the import fixed the build. A second issue surfaced in the cost model when checking the shared cache threshold against provider documentation. Successful compilation alone would have missed that problem.

The commercial assumptions and task tiers need independent validation. No customer quotes, personal hours, historical commits or live service outcomes were generated as evidence. Synthetic provider responses are marked as such in the test documentation. A human reviewer still needs to confirm that the recommendations are credible for their own workload and explain which product choices they would retain.

## 5. Personal self-rating pending

Use the applicant’s own scores and evidence for discipline, code quality, design sense, problem-solving and product thinking. The existing build evidence is insufficient to assign personal ratings.
