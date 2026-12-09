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

### Round 2 (API-REV-002; review commit `314d2e498a`, CRR-005)

| Time | Case | Step | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-09 | — | Plan | — | the investigation's round-2 section: reuse IMP-13..29; rerun the whole server E2E, fresh-start build, SDK verify, apps pack, 739 live, CFA-01..10, L11..L13; new CFA-11 (AC-012). TR-001 already corrected by delivery (`992277351e`) |
| 2026-12-09 | — | Server build | Pass | `pnpm -C autobyteus-server-ts build` at `314d2e498a` + the suite change: exit 0, bootstrap smoke passed |
| 2026-12-09 | API-L01..L10, API-L14 | Run 1 started | | CFA-01..11, built server, pinned image; no labelled container before |
| 2026-12-09 | API-R06 | Docs read | Finding for delivery | `docs/custom-application-development.md` line 624 says computers need "an SDK release later than 0.1.2 and an AutoByteus later than 1.5.16-beta.1"; after the merge, 0.1.3 and 1.5.16-beta.2 are both published without computers, and the branch's SDK packages are at 0.1.3, the published number |
| 2026-12-09 | API-L01..L10, API-L14 | Run 1 | Not a product result (environment fault, mine) | CFA-01..05 and 10 passed. During the run I ran `pnpm test-vault status` in the worktree, which rebuilds the server's `dist/`. CFA-06's Enter after Stop then failed (500 "Application worker entrypoint could not be resolved"), and CFA-11, 07, 08 and 09 failed at their first query with the same message. No container left. Kept as `evidence/API-L01-L14-cfa-r2/run1-environment-fault.txt` |
| 2026-12-09 | API-L01..L10, API-L14 | Run 2 started | | same command; the worktree is not touched during the run |
| 2026-12-09 | API-L01..L10, API-L14 | Run 2 | Pass | 11/11 in 380 s. CFA-11: the delete resolved `{deleted:true, binding:null}`, the container was already gone, the node's records went 1 → 0, page/backend/Studio lists `[]`, stream 4404, repeated delete `{deleted:true}`, events only READY. CFA-08 again 2 deliveries, 1 distinct (FU-752-05). 9 computers seen, none left. `evidence/API-L01-L14-cfa-r2/run2.txt` |
| 2026-12-09 | API-R01 | Started | | whole server E2E under `env -i` (background); the worktree is not touched during the run |
| 2026-12-09 | API-R01 | Run 1 | Not run (command fault) | `pnpm -C autobyteus-server-ts test:e2e`: `test:e2e` is the root script ("Command not found"); rerun from the root |
| 2026-12-09 | API-R01 | Finished | Pass | `Test Files 149 passed \| 195 skipped (344)`, `Tests 682 passed \| 930 skipped (1612)`, 1614 s; `application-run-deletion.e2e` and `application-run-control.e2e` passed; no labelled container. `evidence/API-R01-whole-e2e.txt` |
| 2026-12-09 | — | New commits | — | `/code_reviewer` CRR-006: `947ce5d1b7` (IR-005, DEC-009: the demo's licence only) and `e166880cf2`. Nothing to exercise; the demo is packed and imported from `e166880cf2` from here on (the fresh clone started at it) |
| 2026-12-09 | API-R02..R04 | Started | | fresh `--no-local` clone at `e166880cf2` (background) |
| 2026-12-09 | API-L12 | Finished | Pass | Brief Studio built with SDK 0.1.2 on the built server: enter ready, createBrief 200, briefs contain it, status ready, page computers `[]`. `evidence/API-L12-brief-studio-sdk-012.json` |
| 2026-12-09 | API-L11 | Finished | Pass | demo repacked at `e166880cf2` (pack and validate exit 0); standalone host: page list 409 `COMPUTERS_NEED_STUDIO`, remove 500 "Computers need AutoByteus Studio.", the haiku agent's create refused, probe list/remove `COMPUTERS_NEED_STUDIO`, no events. `evidence/API-L11-standalone-host.json` |
| 2026-12-09 | API-R02..R04 | Finished | Pass (API-R03 with FU-752-04) | fresh clone at `e166880cf2`: frozen install, `build:electron:mac -- --arm64` exit 0 (typecheck PASS), Prisma, terminal runtime and spawn probe verified, packaged server has the computers modules; SDK unittest OK, builds and tests 15/34/10/102, release test 13/13, `application-sdk:verify` OK; `verify-packed` fails at corepack `pnpm@latest` (now 12.28.0). Reruns: pnpm 10.28.2, 11.7.0, 12.28.0 pass at 0.1.3; four `npm publish --dry-run` exit 0; three apps pack and validate; computer-desk typecheck exit 0. `evidence/API-R02-R04-fresh-clone-r2.log` |
| 2026-12-09 | API-R05 | Finished | Pass | DSK-01..05 pass (DSK-06/07 skip, no vault), 436 s; `plain-computer-live` PLC-01..04 pass with `autobyteus/chrome-vnc:1.5.0`; no container left. `evidence/API-R05-computer-live-r2.txt` |
| 2026-12-09 | API-L13 | Finished | Pass | the fresh `.app` (1.5.16-beta.2, `e166880cf2`), isolated instance, demo packed in the clone, claude-haiku-5-5: listed ready, ready event, View typing not reached, Control typing reached, Remove → `removed_by_application`, "The computer was removed."; no container, no `/tmp/i752-*` left. `evidence/API-L13-r2/` |
| 2026-12-09 | API-R07 | Finished | Pass | server typecheck: production 0; tests 871 = baseline; none in the changed suite or fixture |

### Round 3 (API-REV-003; IR-006 at `c70ce4ea18`, head `ecbbd3384f`, CRR-007/008)

| Time | Case | Step | Result | Notes |
| --- | --- | --- | --- | --- |
| 2026-12-09 | — | Plan | — | IR-006 is a type-only port and a guard test. Compare the emitted runtime with the pre-IR-006 build the live runs used; rerun the architecture tests; reuse IMP-32..34 |
| 2026-12-09 | API-R08 | Finished | Pass | pre-IR-006 `dist/` copied aside; server rebuilt at `ecbbd3384f` (exit 0); no `.js` differs; 7 `.d.ts` differ; the new port module is `export {};` and no `.js` imports it. Round-2 live results stand |
| 2026-12-09 | API-R09 | Finished | Pass | `tests/architecture` 17 files, 86 tests, including `application-computers-dependency-rules.test.ts` (3) |
