# Measuring qualified demand

The North Star is the monthly count of new accounts that book a qualified call after finishing a report. Qualification means a real buyer, at least $1,000 in estimated monthly savings, and a workload whose quality and deployment constraints Meterline could support. Count each account once. Separate existing customers requesting expansion from new business. A single report may support a quarter of procurement work, so repeat visits reveal little about value.

## Inputs

1. Completed reports per 100 unique calculator starts, segmented by referral and entry mode. This diagnoses token estimation friction.
2. Share of completed reports exceeding $1,000 monthly savings, excluding samples. This tests whether distribution reaches meaningful workloads.
3. Call opt-ins per qualifying report. Compare this with actual bookings to identify follow-up delays.

## Instrumentation plan

Start with calculator opened, sample loaded, intake succeeded or failed, report created, link copied, contact consented and call booked. Connect events through a random session identifier and report ID. Record coarse savings buckets and channels. Keep emails, raw descriptions, prompts and company names out of analytics. Reconcile bookings with the private lead record and remove test accounts before calculating conversion. This is proposed instrumentation.

If fewer than two of the first 100 high-savings reports lead to a qualified booking, pause additional distribution. Interview willing users about feasibility, unmodeled contracts and trust. If the obstacle is quality risk, test a report that recommends one low-risk task migration with an explicit evaluation plan. Compare booking rates on the next 100 eligible reports.
