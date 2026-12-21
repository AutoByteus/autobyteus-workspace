# API/E2E execution coverage report — runtime-accounts-498
## Round
API-REV-001, first validation from CRR-003; no base merge. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/evidence.
## Routing classification
Large / High, reviewed; Code Review (proportional on success).
## Tested builds and environments
M: worktree 5d37a6b1eb + stated test edits, macOS arm64, Node 22.23.1. Clean test roots and scripted CLIs.
## Cases
| ID | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
|---|---|---|---|---|---|---|---|---|
| API-01 | 1–10 / 1–14 partial | Reused, units/components | IMP-06–08,10–16 | IR-005 | Pass | See implementation-handoff.md Checks Run | IMP-11 both resumeAfterRemove; IMP-13 183; IMP-16 37 | No later product changes; reuse unaffected selections only, CR fixes supersede earlier results. Not counting IMP-08 timeout rerun as clean proof. |
| API-02 | 1,2,9 / 1,3,11 | Default GraphQL | Vitest commands in evidence | M | Pass | API-02-default.txt | SB-01–03 plus 15 AR passes incl secret scan | Initial 17 failures: authOf needs startup vault (upstream 45af15e904), abort cascaded. Ported synthetic keyrings & AR-04 wait c0668cfa15. 17/18 then AR-882 read old channel during CHECKING: usage extends previous check beyond version; wait for its timestamp and new version status 392de64ae5, reran that file. |
| API-03 | 1–3,7,9 / 1–4,9,11,12,14 partial | Node+CLI+filesystem | Vitest in evidence | M | Pass | API-03-accounts.txt | 4 passed incl command execution, denied unsigned Use, reading, removal, mode/share and canary checks | Scripted CLI not real auth. History file read, not conversational resume. Added Codex unknown+recovery after first pass. |
| API-10a | 3,4,9 / 1,4,5,12 | Real launch AGY/Claude/Codex | inspected E-20, IMP-02/11, gated tests | M | Not Tested | IMP-02-agy-history.txt | no model turn | Real launch including tool not covered by scripted tests. Evidence decision requested 2026-12-21. |
| API-04 | 1,9,10 / 1,11,13 | built no-key node, GraphQL vs MCP, application readiness, updates | Commands in evidence; integration:prepare also builds SDKs and Brief Studio | M | Pass | API-04-consumers.txt | no-key 1, AAR 6 then AAR-01 1, RA 4, notifications 3 | AAR-01 privacy regex caught the required local accountId. Now prove Default first then scan all else, assert no id in MCP. No live API-key turn. Notification vault baseline from abaf056b48. |
| API-05 | 3–8 / 4–11,14 | GraphQL + WS + CLI | Vitest file in evidence; Work held, switch Default, busy Remove refused, late limit, Continue, Use Work, next input, 401, explicit Use Default, Remove, another input, stored frame | M | Pass | API-05-turns.txt | 5 passed including rerun API-03, got a 401 | Same thread ID over 5 turns incl post-removal. Scripted Codex only. |
| API-06 (pre-merge batch only) | all | repository gates | commands in excerpt | M at 8f27ab23ec | Pass | API-06-premerge.txt | 9 OK markers incl typechecks, codegen, 40 contract passes; ticket mode 0 new pairs | Not integrated. Other planned checks not yet run. |

## Pause — not a validation result
Solution Designer requested a pause for integration of origin/personal (201d765e88). This is pre-merge evidence only. No test processes outstanding. Reassess coverage on return against the merged package and shared/reusing-test-results.md. Remove the obsolete API-key choice half of AC-013 from the active plan after #888; keep relay. DEC-004 confirmed: AGY real tool/reply Not Tested; other local-only checks pending. No final score or validation result issued.
