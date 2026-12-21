# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent (`Yes`/`No`) | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Solution Designer, data-contract.md | Images, speech and video made with a provider's key are not measured or priced at all (`autobyteus-ts/src/multimedia/*`) | No usage event leaves the media clients (Read 2026-12-21) | The ticket's limits refuse them at the limit and say they are not counted; measuring them needs per-image and per-second prices | No | "Measure and price images, speech and video per key, show them in the Token Meter and Statistics, and count them toward spend limits." | |
