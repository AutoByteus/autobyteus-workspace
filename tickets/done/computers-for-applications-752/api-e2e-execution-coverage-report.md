# API/E2E Execution Coverage Report: Computers for applications (autobyteus-752)

## Round

- Coverage investigation: `tickets/in-progress/computers-for-applications-752/api-e2e-coverage-investigation.md` (round 2 section)
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-003`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 3, `/code_reviewer` CRR-007 Pass of IR-006 (SR-006, `269868385a`, records `c70ce4ea18`,
  head `ecbbd3384f`). The change is a type-only port and an architecture guard. This round proves the emitted runtime is
  unchanged (API-R08), reruns the architecture tests (API-R09), and reuses IMP-32..34 (API-R00). The round-2 results
  below stand for the head.
- Round 2's trigger: round 2. `/code_reviewer` CRR-005 Pass at review commit `314d2e498a`. In it:
  - the merge `45a8905c9a` of `origin/personal` `098398976e` (autobyteus-80, v1.5.16-beta.2, SDK 0.1.3);
  - SR-004 and SR-005 (`ef8bee5dbf`);
  - IR-004 (`0fe9f0888c`).

  During the round, CRR-006 Pass arrived (`947ce5d1b7`: the demo's licence only, DEC-009; review commit `e166880cf2`).
  The fresh clone, the packaged app and the demo pack ran at `e166880cf2`.
- Prior round reviewed: round 2 (API-REV-002, `d8d513f0ce`; test code passed CRR-008). Before it, round 1 (API-REV-001, `82e3f147aa`). Its rows here are replaced by the round-2 results; the
  revision record keeps the round-1 record.
- Base merged since the prior round: Yes, `45a8905c9a`. Rerun plan: TESTING.md "After a base refresh", applied to
  delivery's sets (`evidence/delivery/DEL-09-base-refresh-2026-12-09.txt`: 2 conflicts, 23 files changed on both
  sides). The implementation's groups 1–4 (IMP-14..22) are reused (API-R00). API/E2E's part, written in the
  investigation's round-2 section, reran:
  - the whole server E2E;
  - the fresh-start build and the SDK `verify` steps (the SDK `package.json`s and the contracts' `src/index.ts`
    changed on both sides);
  - the apps pack;
  - 739's live suites (the manager's create changed);
  - CFA-01..10, plus the new CFA-11 (AC-012);
  - the standalone host, SDK 0.1.2's Brief Studio and the packaged app.
- Deviations from the investigation's plan, and why:
  - API-R02 ran at `e166880cf2`, not `314d2e498a`: CRR-006 arrived before the clone started. The reviewer asked for
    the demo to be packed from it. No server or SDK source differs between the two.
  - The round-1 deviations stand:
    - idle limit 3 minutes;
    - restart by SIGTERM;
    - L11 and L13 use `claude-haiku-5-5`;
    - `verify-packed`'s `pnpm@latest` line is replaced by three pnpm versions (FU-752-04, still open; latest is now 12.28.0).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752/tickets/in-progress/computers-for-applications-752/evidence/` (index: `evidence/API-README.md`; round-2 files end in `-r2`)

## Routing Classification

- Task size: Large
- Architectural risk: High
- Input route: Reviewed
- Successful-output route: Code Review
- Proportional test-code review decision: round 2's suite and fixture changes passed CRR-008. Round 3 changes no durable test code: Not Applicable, as the reviewer stated.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | Round 3: `ecbbd3384f` (code `c70ce4ea18`), the server rebuilt. Round 2: `314d2e498a` server source (unchanged at `e166880cf2`), worktree, plus this round's uncommitted suite and fixture change | macOS (Darwin 25.5), Apple Silicon, Docker Desktop | Node 22; `autobyteus-server-ts/dist` built from the worktree; desktop image `autobyteus/chrome-vnc@sha256:665ba198…` (the release pin) | `env -i` with a fresh temp HOME; test-owned runtime roots; scripted AGY CLI; the test vault for L11 and L13 only |
| ENV-4 | `e166880cf2`, fresh `--no-local` clone in `/tmp/a752/fresh2/clone` | same Mac | Node 22.23.1, pnpm 10.28.2, npm 10.9.8, corepack 0.34.0 | frozen install; `AUTOBYTEUS_BUILD_FLAVOR=personal`, unsigned |
| ENV-5 | `e166880cf2`, the ENV-4 clone's `AutoByteus.app` (personal, arm64, 1.5.16-beta.2) | same Mac | packaged Electron app via `pnpm isolated-app start --app … --data-root /tmp/i752-*` | own data root; owner credential from the node's control socket (memory only); Anthropic key from the test vault |

ENV-2 and ENV-3 were round 1's clone and app at `82e3f147aa` (API-REV-001).

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R00 | all | implementation checks after the merge, SR-004/005, IR-004 and IR-006 | Reused: IMP-13..IMP-29, and IMP-32..IMP-34 for IR-006 on `c70ce4ea18` (implementation handoff; round 1 reused IMP-01..IMP-12) | — | Pass | — | — | They ran on `45a8905c9a`, `ef8bee5dbf` and the IR-004 commit, by delivery's four groups. Only docs and the demo's licence (`947ce5d1b7`) followed, and IMP-30/31 cover the licence. IMP-27 is the `COMPUTER_RUN_ENDED` proof the reviewer named |
| API-R01 | all (preserved behavior) | whole server E2E | `pnpm -C autobyteus-server-ts build`; from the root `env -i PATH HOME=<fresh temp> TMPDIR pnpm test:e2e` | ENV-1 | Pass | `evidence/API-R01-whole-e2e-r2.txt`, `.log.gz` | `Test Files  149 passed \| 195 skipped (344)`; `Tests  682 passed \| 930 skipped (1612)`; `✓ tests/e2e/applications/application-run-deletion.e2e.test.ts (4 tests)` | Skipped files are gated live suites, the CFA suite among them (run as API-L01..L14). A first launch with `pnpm -C autobyteus-server-ts test:e2e` ran nothing (`test:e2e` is a root script) |
| API-R02 | build | fresh-start desktop build | `evidence/API-R02-R04-fresh-clone.sh <worktree> /tmp/a752/fresh2` (round 1's script) | ENV-4 | Pass | `evidence/API-R02-R04-fresh-clone-r2.log` | `build exit 0`; `[typecheck] PASS`; `prisma verify exit 0`; `spawn probe exit 0`; `present: dist/application-computers/studio-application-computer-service.js`; `AutoByteus_personal_macos-arm64-1.5.16-beta.2.dmg` | Signing, notarization and the signing-policy check need the runner's secrets: not tested |
| API-R03 | QR-002, AC-011 | application SDK workflow `verify` steps (0.1.3 with `agentExecution.delete` and 752's computers) | same script, section API-R03; the reruns at the end of the log | ENV-4 | Pass (with FU-752-04) | `evidence/API-R02-R04-fresh-clone-r2.log`, `evidence/API-R03-verify-packed-corepack-r2.log` | `unittest exit 0`; tests `# pass 15`, `# pass 34`, `Tests  10 passed`, `# pass 102`; `Application SDK versions are consistent.`; `[verify-packed] the packed packages at 0.1.3 install, create a starter, pack and validate` with pnpm 10.28.2, 11.7.0 and 12.28.0; four `npm publish --dry-run … 0.1.3.tgz exit 0`; packed frontend SDK `exports .,./computer-screen` | The step as written still fails at the corepack `pnpm@latest` launch (`Cannot find module '…/pnpm/12.28.0/bin/pnpm.cjs'`), FU-752-04. Note for delivery: 0.1.3 is already on npm (autobyteus-80) without computers, so this branch's packages carry a published version number; the dry run does not check that |
| API-R04 | AC-011 | in-repository applications pack and validate | same script, section API-R04 | ENV-4 | Pass | `evidence/API-R02-R04-fresh-clone-r2.log` | `computer-desk: pack exit 0; validate exit 0`; same for brief-studio and socratic-math-teacher; `computer-desk typecheck exit 0` | the demo at its AGPL licence (`947ce5d1b7`) |
| API-R05 | 739 preserved (SR-005: `create` checks the run is active) | 739's `computer-desktop-live` DSK-01..05 and `plain-computer-live` PLC-01..04 | commands in `evidence/API-R05-computer-live-r2.txt` | ENV-1 | Pass | `evidence/API-R05-computer-live-r2.txt`, `evidence/API-R05-r2/DSK-*.json`, `PLC-*.json` | `Tests  5 passed \| 2 skipped (7)`; `Tests  4 passed (4)`; DSK-04 `fifthViewer` `4429`, unknown `4404`; DSK-05 fifth `COMPUTER_LIMIT_REACHED` | `plain-computer-live`'s own file changed in this ticket (`isRunActive: () => true`), so it ran too. DSK-06/07 need the vault and the node image (739's scope), not rerun |
| API-L01 | UC-001, UC-004; AC-001, AC-005, SCN-A1 | CFA-01 | `tests/e2e/applications/application-computers-live.e2e.test.ts` (command in the file header and `evidence/API-README.md`) | ENV-1 | Pass | `evidence/API-L01-L14-cfa-r2/run2.txt`, `CFA-01.json` | `agentStatesSeen: ["starting","ready"]`; page list = backend list, with both computers, `agentRunId` and `bindingId`; one READY each; other app `[]`, `[]`, `[]` | SR-005's queued `listComputers` answers the same list |
| API-L02 | UC-002, UC-003; AC-002, AC-003, REQ-012 | CFA-02 | same suite | ENV-1 | Pass | `CFA-02.json` | `afterView` has no `cfa02view`; `afterControl` has `about:blank#cfa02control`; `lastUsedAt.afterView` = `start`, `afterControl` later | — |
| API-L03 | UC-002; AC-004 | CFA-03 and CFA-04 | same suite | ENV-1 | Pass | `CFA-03.json`, `CFA-04.json` | fifth `closeCode: 4429, reason: COMPUTER_DESKTOP_TOO_MANY_VIEWERS`; `afterClosingFour: {"opened":true}`; `viewerEnd: {"code":4502,"reason":"COMPUTER_DESKTOP_DISCONNECTED"}` | — |
| API-L04 | UC-005, UC-006; AC-006, AC-007 | CFA-04 | same suite | ENV-1 | Pass | `CFA-04.json` | `crossApp` and `unknown` `COMPUTER_NOT_FOUND` "This application has no computer …"; `removed: true`; reasons `removed_by_application` and `destroyed_by_agent` | — |
| API-L05 | UC-009, UC-006; AC-008, REQ-011, SCN-A3 | CFA-05 | same suite | ENV-1 | Pass | `CFA-05.json` | user's computer: A and B lists `[]`, streams `4404`, removals `COMPUTER_NOT_FOUND`, no events; B's computer only in B's list and events | — |
| API-L06 | UC-007, UC-005; AC-006 (`application_stopped`), AC-005 alternate, SCN-A2, SCN-A4 | CFA-06 | same suite | ENV-1 | Pass | `CFA-06.json` | ready Stop: `state: "stopped"`, `lastFailure: null`, `containerGone: true`, page query `409 APPLICATION_STOPPED`, list `[]`, after Enter one `application_stopped`; starting Stop: `stateAtStop: "starting"`, container gone, `events: []` | Stop on the merged run control (80's) still removes after the bindings end |
| API-L07 | UC-005; AC-006 (`idle`) | CFA-07 | same suite (idle limit 3 min) | ENV-1 | Pass | `CFA-07.json` | `removedAfterS: 190`; `reason: "idle"` | — |
| API-L08 | UC-005; AC-006 (`node_restarted`), DS-009 | CFA-08 | same suite | ENV-1 | Pass | `CFA-08.json` | `containerKeptWhileNodeDown: true`; `reason: "node_restarted"`; `distinctRemovedEvents: 1` | `removedDeliveries: 2` again (FU-752-05, within the at-least-once contract) |
| API-L09 | UC-007; REQ-010 (package removal) | CFA-09 | same suite | ENV-1 | Pass | `CFA-09.json` | `containerGone: true`; `studioList: {"computers": []}`; `bEventsUnchanged: true` | — |
| API-L10 | UC-001, UC-002; NAS-70/71, QR-001 | CFA-10 | same suite | ENV-1 | Pass | `CFA-10.json` | `phoneList: {"status":403,"code":"NODE_ROUTE_NOT_PERMITTED"}`; phone stream `closeCode: 4403, reason: PHONE_ACCESS_ROUTE_REFUSED`; owner `200` | — |
| API-L14 | UC-007; AC-012, REQ-010 (SR-004, DS-011), SCN-A5 | CFA-11 (new): the backend's `agentExecution.delete(bindingId)` while the binding's agent has a ready computer, then the same delete again | same suite; the fixture's new query `deleteBinding` | ENV-1 | Pass | `CFA-11.json` | `deleted: {"deleted":true,"binding":null}`; `containerGone: true` (read right after the delete resolved); `nodeCountBefore: 1`, `nodeCountAfter: 0`; `pageAfter: []`, `backendAfter: []`, `studioList: {"computers":[]}`; `repeated: {"deleted":true,"binding":null}`; stream `closeCode: 4404`; `eventsAfter: [["COMPUTER_READY",null]]` (5 s after) | The node's count is its records file (`<runtime root>/computers/computers.json`), what the limit counts. Not live, as the reviewer decided: the starting computer, the failure path and an ended binding (IMP-27), and `COMPUTER_RUN_ENDED` (IMP-27) |
| API-L11 | UC-008; AC-009, REQ-013 | the standalone host | demo repacked at `e166880cf2`; `node probes/api-l11-standalone-host.mjs` (command in `evidence/API-README.md`) | ENV-1 | Pass | `evidence/API-L11-standalone-host-r2.json` | demo `pageList` `409 COMPUTERS_NEED_STUDIO`; `removeCommand` `500 {"detail":"Computers need AutoByteus Studio."}`; `refusalTextInRunRecords: true`; probe `list()`/`remove()` `ApplicationComputersError` `COMPUTERS_NEED_STUDIO`; `"pass": true` | the merged `start-standalone-application-host.ts` |
| API-L12 | QR-002; AC-010 | Brief Studio as built with SDK 0.1.2 | the round-1 build (`evidence/API-L12-build.log`); `node probes/api-l12-brief-studio-sdk-012.mjs` | ENV-1 | Pass | `evidence/API-L12-brief-studio-sdk-012-r2.json` | `enter {"status":200,"state":"ready"}`; `createBrief` 200; `containsCreated: true`; `status` `ready`, `lastFailure: null`; `pageComputers` `{"computers":[]}` | the merged protocol, handler and context factory |
| API-L13 | UC-001..UC-003, UC-006; SCN-001, SCN-002, SCN-010; AC-001..AC-004 in real Studio | the demo in the packaged app | `node probes/api-l13-packaged-app-computer-desk.mjs` (command in `evidence/API-README.md`) on ENV-4's `.app` and demo | ENV-5 | Pass | `evidence/API-L13-r2/API-L13-packaged-app-computer-desk.{json,log}`, `API-L13-*.png` | `"listed":["ready"]`, `"viewTypingReached":false`, `"controlTypingReached":true`, `"eventsAfterRemove":["removed (removed_by_application) · cmp_92450e4e63","ready · cmp_92450e4e63"]`; `API-L13-screen-control-typed.png`: Control pressed, the computer's Chromium at `example.com/cfa752control` | the hand-merged Studio composition in the packaged server |
| API-R06 | AC-011, AC-012 | docs against behavior | read the round's doc changes: `docs/custom-application-development.md` ("Delete the runs your application started", § Computers) and `autobyteus-server-ts/docs/modules/computers.md` | — | Pass, with one stale line for delivery | this report | the delete section's claims (computers removed with no `computerRemoved` event, `get` no longer returns the binding, a repeated call finishes) match API-L14; `run_deleted` is listed as not reported; `COMPUTER_RUN_ENDED` is documented | The § Computers "Versions" line (line 624: "an SDK release later than 0.1.2 and an AutoByteus later than 1.5.16-beta.1") was written before the merge. SDK 0.1.3 and v1.5.16-beta.2 are both released without computers, so the line now names releases that lack them. It belongs to delivery's docs sync, together with the version for DEC-006 (API-R03's note) |
| API-R08 | UC-001..UC-009 (behavior unchanged by IR-006) | the built server's runtime code | copy aside the pre-IR-006 `dist/` that every round-2 live run used; `pnpm -C autobyteus-server-ts build` at `ecbbd3384f`; `diff -rq <before> <after> -x '*.map'` | ENV-1 | Pass | `evidence/API-R08-emitted-runtime-diff-r3.txt` | `.js files that differ: 0`; only `.d.ts` files differ (7); the new `application-computer-removal.js` is `export {};`, imported by no emitted `.js` | The runtime is identical, so API-R01..R06 and API-L01..L14 stand for `c70ce4ea18`. API-R05 and API-R07 ran from source between 20:45 and 20:55, while IR-006 may already have been in the shared worktree; the result holds either way, and IMP-32 is the typecheck on `c70ce4ea18` |
| API-R09 | — (SR-006 dependency rule) | `tests/architecture` | `env -i PATH HOME=<fresh temp> TMPDIR pnpm -C autobyteus-server-ts exec vitest run tests/architecture --no-watch` | ENV-1 | Pass | `evidence/API-R09-architecture-r3.log` | `✓ tests/architecture/application-computers-dependency-rules.test.ts (3 tests)`; `Test Files  17 passed (17)`; `Tests  86 passed (86)` | — |
| API-R07 | — | server typecheck with this round's suite and fixture change | `pnpm -C autobyteus-server-ts typecheck` | ENV-1 | Pass | `evidence/API-R07-server-typecheck-r2.log` | `production errors: 0; test-file errors: 871 in 284 files (baseline 871 in 284 files)`; `errors naming the changed suite or fixture: 0` | — |

Run 1 of API-L01..L14 was not a product result. During it I rebuilt the worktree's server (`pnpm test-vault status`
builds first), so CFA-06's Enter failed with "Application worker entrypoint could not be resolved", and so did the cases
after it. Run 2 touched nothing and is authoritative
(`evidence/API-L01-L14-cfa-r2/run1-environment-fault.txt`, `run2.txt`).

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-L01, API-L13 | Proven | — |
| AC-002 | Yes | API-L02, API-L13 | Proven | — |
| AC-003 | Yes | API-L02, API-L13 | Proven | — |
| AC-004 | Yes | API-L03, API-L02 (unknown → 4404), API-L13 | Proven | — |
| AC-005 | Yes | API-L01, API-L06 (held until Enter) | Proven | — |
| AC-006 | Yes | API-L04, API-L06, API-L07, API-L08 (each reason); API-L06 starting Stop (no events) | Proven | — |
| AC-007 | Yes | API-L04 | Proven | — |
| AC-008 | Yes | API-L05, API-L01 | Proven | — |
| AC-009 | Yes | API-L11 | Proven | — |
| AC-010 | Yes | API-L12 | Proven | — |
| AC-011 | No | API-R06, API-R04, API-R03 | Proven | — |
| AC-012 | Yes | API-L14 (ready computer, repeated delete, live); IMP-27 (starting computer, a failing removal, an ended binding; reused in API-R00) | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 85% | 97% | API-L01..L14, API-R06; AC-012's other branches by IMP-27 | `COMPUTER_REMOVED_WHILE_STARTING` and `COMPUTER_RUN_ENDED` in unit/integration tests only (races not reproducible live on purpose) | — |
| Changed-boundary execution directness | 80% | 97% | API-L01..L14 (real page routes, worker IPC, the backend's `agentExecution.delete`, journal, Docker), API-L13 | — | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | API-L13 (real app, iframe, real model), API-L11 (real host and model) | most suite runs use the scripted AGY CLI, not a model | — |
| Environment, configuration, identity, and fixture fidelity | 80% | 95% | ENV-4/5 fresh clone and packaged app at `e166880cf2`; pinned release image; owner and phone credentials | idle limit shortened by a module hook | — |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 96% | API-L03, L06..L10, L14 (repeat), API-R05 | duplicate delivery at restart (FU-752-05, within contract) | fix of FU-752-05 |
| User-surface, browser, and desktop-shell confidence | 60% | 95% | API-L13 | one journey, one model | — |
| Durable regression coverage quality and relevance | 88% | 96% | the gated suite CFA-01..11 | gated (Docker, macOS): not in the default E2E run | — |

- Overall post-repository confidence: 78%
- Overall final confidence: 95% (the mean of 95.86, rounded down)
- Calculation method: the mean of the seven final scores, rounded down; no applicable category below 95%.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: Yes
- Any final applicable category below `90%`: No
- Default final confidence target of `95%` met: Yes
- Confidence-limiting residual risks:
  - FU-752-04: the SDK release check's launcher, outside this ticket, still open.
  - FU-752-05: duplicate delivery at restart, within the contract.
  - FU-752-07 and FU-752-03, as the reviewer lists them.
  - The reviewer's C-03: a removal lost if the process dies mid-removal, reconciled with `list()`; not reproducible on purpose.
  - The docs' "Versions" line and the SDK version number, both for delivery (API-R06, API-R03).

## Broader Validation Decision (Mandatory)

- Decision: Required
- Execution mode: Live API, Lifecycle, Project Desktop Validation
- Confidence gap or residual risk it addresses: AC-012 had only integration coverage with a scripted Docker. The merge
  reached Stop, the list, create, the standalone host and the Studio composition. Gain: AC-012 proven with a real
  computer through the real backend context, and every round-1 criterion proven again on the merged tree.
- Browser validation needed, and why or why not: yes, as the packaged app's real iframe (API-L13). No Studio renderer
  source changed in this ticket, so no web suites.
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed: as round 1, on the fresh clone's `.app` at `e166880cf2` (1.5.16-beta.2): an isolated instance,
  driven over raw CDP, with the page's own controls inside its out-of-process frame.
- Cases proving web-equivalent behavior: API-L13. Shell-specific or lifecycle behavior: API-R02 (packaging), API-L13
  (embedded node, isolated instance stop).
- Effect on any already-running desktop application: None (own data root and ports; the user's AutoByteus untouched).
- Behavior not directly proven and its confidence consequence: none material.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: computer records are Not Affected; the journal families are Directly Usable — No Migration.
- Representative existing data used: 739 computer records read by the restart sweep (API-L08), and the journal with
  run events beside the new families (API-L01..L09).
- Approved transition followed without an unnecessary migration: Yes
- Cases proving the direct-use outcome: API-L08, API-L06.
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: No
- Residual untested persisted-data risk: none.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: No (QR-002 is the existing SDK 0.1.2 apps continuing to work, not a compatibility path)
- Compatibility-only or legacy-retention behavior observed in implementation: No
- Durable coverage added or retained only for compatibility-only behavior: No
- Reroute classification used: —
- Upstream recipient notified: —

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: round 3 No; round 2 Yes (below, reviewed in CRR-008)

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-computers-live.e2e.test.ts` | Updated: CFA-11, the helper `nodeComputerIds`, the header's case list | API-L14 (and API-L01..L10 reran) | — |
| `autobyteus-server-ts/tests/fixtures/application-computers/build-package.mjs` | Updated: the backend query `deleteBinding` (`context.agentExecution.delete`, then `get`), header comment | API-L14 | — |

- Added or updated paths attached for proportional test-code review: Yes
- Diff or repository evidence supplied for removed paths: —

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The agent's model in API-L01..L10, L14, API-R05 and the L11 probe fixture | scripted AGY CLI (`CALL_TOOL:`) calling the real tools over the real MCP host | exact tool calls, repeatable, no cost | none for the computers path; real models in API-L11 and API-L13 |
| The idle limit | module hook rewriting `idleMinutes: 30` to 3 in the built server's process | a 30-minute wait | the sweep itself is real |
| The demo's default model (Codex) | its slot set to Anthropic `claude-haiku-5-5` (L13), or a packed copy's default (L11) | the OpenAI key is refused since 2026-12-07 | the demo's page and backend are unchanged |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Computers (Docker containers) of every case | Yes | removed by the product and by each suite's exact-name failsafe | `docker ps -a --filter label=autobyteus.computer` empty after every run (CFA `cleanup.json`: 9 seen, none left) |
| Test runtime roots and temp HOMEs | Yes | `removeOwnedTestRuntime` / `rm` in each suite and probe | removed |
| Isolated app instance `/tmp/i752-*` | Yes | `isolated-app stop`; the probe removes the data root | stopped; none left |
| Round 1's clone `/tmp/a752/fresh` | Yes | removed at the start of this round | removed |
| Fresh clone `/tmp/a752/fresh2`, npm pnpm 12.28.0 `/tmp/a752/p12b`, SDK 0.1.2 source `/tmp/a752/sdk012` | Yes | kept until delivery (the clone's `.app` is the tested build); removable | kept |
| The worktree's packed demo `applications/computer-desk/dist/` (untracked) | Yes | repacked at `e166880cf2` for API-L11 | kept, untracked |
| Probes `probes/api-l11-*.mjs`, `api-l12-*.mjs`, `api-l13-*.mjs` | Yes | kept with the evidence, unchanged this round | kept |

## Latest Authoritative Result

- Result: Pass
- Criteria not proven, parts only the user can check, or accepted as unverified risk: None
- Evidence decisions requested: None
- Preliminary classification and recommended owner: —
- Next recipient: `/delivery_engineer`. Round 2's test code passed review (CRR-008), and round 3 changes no test code, so no test-code review is due and the package is ready for delivery. The reviewer stated this in its CRR-007/008 message. (Round 2 went to `/code_reviewer` for that review.)
- Notes:
  - For delivery:
    - the § Computers "Versions" line (API-R06);
    - the SDK packages are at 0.1.3, a number already published without computers, so publication under DEC-006
      needs a new version (API-R03).
  - FU-752-04 and FU-752-05 are unchanged in `follow-ups.md`.
  - TR-001 was corrected by delivery in `992277351e`.
  - Not mine, not committed: `project-rule-lessons.md` and the other roles' uncommitted edits.
  - The reviewer's doc lines for delivery (CRR-007):
    - the Apache SDK READMEs point to the AGPL demo;
    - the skill's refusal table needs `COMPUTER_REMOVED_WHILE_STARTING` and `COMPUTER_RUN_ENDED`;
    - the optional reconcile note (C-03).
  - `follow-ups.md` has two FU-752-08 rows; the Solution Designer owns them.
