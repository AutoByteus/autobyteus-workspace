# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-08 14:45 | API-R01 | Started |  | server build, then the whole server E2E under env -i (background) |
| 2026-12-08 15:14 | API-R01 | Finished | Pass | 147 files passed, 194 skipped (gated); 674 tests passed; 1721 s. `evidence/API-R01-whole-e2e.txt` (+ `.log.gz`) |
| 2026-12-08 15:15 | — | Server typecheck | Pass | production 0 errors; tests 924 = baseline 924 (the new suite and fixture add none) |
| 2026-12-08 15:15 | API-L01..L10 | Run 1 | Fail (test fault) | 3 passed, 7 failed: the suite took the first package of `importApplicationPackage`'s answer (it lists every package), so "app B" was app A. Fixed: the new app is the one not listed before the import |
| 2026-12-08 15:21 | API-L01..L10 | Observation | — | CFA-08: the `node_restarted` event reached the backend twice, same `eventId`, 11 ms apart. Within the at-least-once contract; the suite now counts distinct `eventId`s everywhere. Cause read: pre-existing `ApplicationExecutionEventDispatchService.startDrain` race (the running mark is set after an await). Follow-up candidate |
| 2026-12-08 15:22 | API-L01..L10 | Run 2 | Pass | 10/10 in 323 s; no container left. CFA-08 again 2 deliveries, 1 distinct event. `evidence/API-L01-L10-cfa/` |
| 2026-12-08 15:29 | API-R02..R04 | Started |  | fresh --no-local clone: desktop build, SDK verify job steps, in-repository apps pack and validate (background) |
| 2026-12-08 15:38 | API-R02 | Finished | Pass | fresh clone: frozen install; `build:electron:mac -- --arm64` exit 0 (typecheck PASS, guards passed); Prisma, terminal runtime and spawn probe verified; the packaged server holds the application computers modules |
| 2026-12-08 15:38 | API-R03 | Finished | Pass (one step's launcher: FU-752-04) | unittest 11 OK; four builds and tests pass; release test 13/13; `application-sdk:verify` OK; `verify-packed` fails at `corepack pnpm@latest` (pnpm 12.26.0 layout; also in an empty folder). Reruns: pnpm 10.28.2, 11.7.0, 12.26.0 all pass; four `npm publish --dry-run` exit 0 |
| 2026-12-08 15:38 | API-R04 | Finished | Pass | computer-desk, brief-studio, socratic-math-teacher pack and validate exit 0; computer-desk typecheck exit 0 |
| 2026-12-08 15:39 | FU-752-04 | Urgent follow-up | — | added to follow-ups.md; Solution Designer told its ID |
| 2026-12-08 15:41 | API-L11 | Run 1–2 | Not a product result | the demo's standalone host refused to start: its required slot's default Codex has no account, then AGY has no credential readiness on a standalone host. Probe changed: a copy of the packed demo with its agent defaulting to the native runtime and claude-haiku-5-5 (vault) |
| 2026-12-08 15:44 | API-L11 | Run 3–4 | Pass | page list 409 COMPUTERS_NEED_STUDIO; command refused (500 `detail` "Computers need AutoByteus Studio."; the check read only the code in run 3); a real haiku agent's create_computer refused "Computers are not available on this server."; probe fixture: backend list/remove ApplicationComputersError COMPUTERS_NEED_STUDIO; no events |
| 2026-12-08 15:46 | API-L12 | Finished | Pass | Brief Studio at tag application-sdk-v0.1.2 (bundle without 752 code): import, Enter ready, page entry 200, createBrief + briefs, status ready. First probe run used a wrong GraphQL body shape (probe fault) |
| 2026-12-08 15:42 | API-R05 | Finished | Pass | DSK-01..05 pass, DSK-06/07 skipped (no vault); 448 s; no container left |
| 2026-12-08 15:51 | API-L13 | Finished | Pass | packaged app (fresh clone), isolated instance, demo with claude-haiku-5-5: listed ready, ready event, Show, View typing not reached, Control typing reached, Remove → removed (removed_by_application), list empty, "The computer was removed."; no container left |
| 2026-12-08 15:52 | API-L01..L10 | Run 3 | Pass | CFA-02 now reads `lastUsedAt` (AC-002/003 on the page route): unchanged after View, later after Control. 10/10 in 381 s; CFA-08 again 2 deliveries, 1 distinct event; no container left. Authoritative: `evidence/API-L01-L10-cfa/run3.txt` |
| 2026-12-08 16:00 | — | Server typecheck | Pass | after the CFA-02 change: production 0; tests 924 = baseline |
