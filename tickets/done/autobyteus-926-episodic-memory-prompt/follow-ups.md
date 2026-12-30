# Follow-ups

| ID | Found by (role, document) | What is wrong, where | Evidence | Why outside this ticket | Urgent | Suggested Task description | Sent |
|---|---|---|---|---|---|---|---|
| FU-001 | API/E2E execution report API-05 | Nuxt compiler exhausted V8 heap on Node 22.23.1 in the web typecheck. Same package gate passed with NODE_OPTIONS=--max-semi-space-size=192. | evidence/API-05-web.txt, API-05-heap.txt, API-05-retry.txt | No web app or build-input changes. Cross-package compilation passed both times. No assertion or baseline change. | No; no persistent suite failure observed | Check peak Nuxt compiler heap headroom on developer and build hosts and decide whether to tune it. | `/project_task_manager`, 2026-12-30, with the ticket's result; probably already covered by autobyteus-1018 |
