# API/E2E Execution Coverage Report: Computers for applications (autobyteus-752)

## Round

- Coverage investigation: `tickets/in-progress/computers-for-applications-752/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1; `/code_reviewer` CRR-002 Pass. Code `c92cc8895d`, `aca4dc3851`, `3457dcf130`, `623b7706bb`; docs `82e3f147aa`.
- Prior round reviewed: none
- Base merged since the prior round: No
- Deviations from the investigation's plan, and why:
  - CFA-07 idle limit: 3 minutes, not 2. That gives the other cases' computers room; with 2 they could be idle-removed mid-case.
  - CFA-08 node restart: a normal stop (SIGTERM) and restart, not a kill. The manager keeps computers over a shutdown (`computer-manager.ts`: "the computers themselves go at the next start"), so both lead to the same start sweep.
  - API-L11: run on the server build's `startStandaloneApplicationHost` (what `autobyteus-app dev/start` runs) instead of through `autobyteus-app dev`. The host refuses to start the demo with its default Codex model (no account here; the OpenAI key is refused since 2026-12-07) and has no slot setting, so a copy of the packed demo uses Anthropic `claude-haiku-5-5` on the native runtime through the test vault. Its page and backend are unchanged. The computer probe fixture adds the backend's `list()`/`remove()` codes.
  - API-L13: the demo's agent set to `claude-haiku-5-5` (native runtime, test vault) through the slot setting, for the same OpenAI reason.
  - API-R03: the `verify-packed` step's corepack `pnpm@latest` launcher fails on any commit (FU-752-04). The step's checks ran with pnpm 10.28.2, 11.7.0 (corepack) and 12.26.0 (npm-installed) instead.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752/tickets/in-progress/computers-for-applications-752/evidence/` (index: `evidence/API-README.md`; my files start with `API-`)

## Routing Classification

- Task size: Large
- Architectural risk: High
- Input route: Reviewed
- Successful-output route: Code Review
- Proportional test-code review decision: Required (new durable suite and fixture)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `82e3f147aa` (worktree), plus this round's uncommitted suite and fixture | macOS (Darwin 25.5), Apple Silicon, Docker Desktop | Node 22; `autobyteus-server-ts/dist` built from the worktree; desktop image `autobyteus/chrome-vnc@sha256:665ba198…` (the release pin, on this Mac) | `env -i` with a fresh temp HOME; test-owned runtime roots; scripted AGY CLI; the test vault for L11/L13 only |
| ENV-2 | `82e3f147aa`, fresh `--no-local` clone in `/tmp/a752/fresh/clone` | same Mac | Node 22.23.1, pnpm 10.28.2, npm 10.9.8, corepack 0.34.0 | frozen install; `AUTOBYTEUS_BUILD_FLAVOR=personal`, unsigned |
| ENV-3 | `82e3f147aa`, the ENV-2 clone's `AutoByteus.app` (personal, arm64, 1.5.15) | same Mac | packaged Electron app via `pnpm isolated-app start --app … --data-root /tmp/i752-*` | own data root; owner credential from the node's control socket (memory only); Anthropic key from the test vault |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R00 | all | implementation checks | Reused: IMP-01..IMP-12 (implementation handoff) | — | Pass | — | — | The code is unchanged since those checks. This round reran the suites that cover their ground where TESTING.md assigns them to API/E2E. |
| API-R01 | all (preserved behavior) | whole server E2E | `pnpm -C autobyteus-server-ts build`; `env -i PATH HOME=<fresh temp> TMPDIR pnpm -C autobyteus-server-ts test:e2e` | ENV-1 | Pass | `evidence/API-R01-whole-e2e.txt`, `.log.gz` | `Test Files  147 passed \| 194 skipped (341)`; `Tests  674 passed \| 919 skipped (1593)` | Skipped files are gated live suites. The new suite was written after this run started and is not among the 341. |
| API-R02 | build | fresh-start desktop build | `evidence/API-R02-R04-fresh-clone.sh` (frozen install, `build:electron:mac -- --arm64`, the job's verify steps) | ENV-2 | Pass | `evidence/API-R02-R04-fresh-clone.log` | `build exit 0`; `[typecheck] PASS`; `prisma verify exit 0`; `spawn probe exit 0`; `present: dist/application-computers/studio-application-computer-service.js` | Signing, notarization and the signing-policy check need the runner's secrets: not tested. |
| API-R03 | QR-002, AC-011 | application SDK workflow `verify` steps | same script, section API-R03; reruns at the end of the log | ENV-2 | Pass (with FU-752-04) | `evidence/API-R02-R04-fresh-clone.log`, `evidence/API-R03-verify-packed-corepack.log` | `unittest exit 0`; tests 15/34/10/102 pass; `Application SDK versions are consistent.`; `[verify-packed] the packed packages at 0.1.2 install, create a starter, pack and validate` (pnpm 10.28.2, 11.7.0, 12.26.0); four `npm publish --dry-run … exit 0`; packed frontend SDK `deps {"@novnc/novnc":"1.7.0-g7c36fab",…} exports .,./computer-screen` | The step as written fails at `corepack pnpm@latest --version` (`Cannot find module '…/pnpm/12.26.0/bin/pnpm.cjs'`), also in an empty folder, so on any commit. Urgent follow-up FU-752-04, sent to the Solution Designer. |
| API-R04 | AC-011 | in-repository applications pack and validate | same script, section API-R04 | ENV-2 | Pass | `evidence/API-R02-R04-fresh-clone.log` | `computer-desk: pack exit 0; validate exit 0`; same for brief-studio and socratic-math-teacher; `computer-desk typecheck exit 0` | — |
| API-R05 | BEH-001 preserved, AR-001 | 739's `computer-desktop-live` DSK-01..05 on the changed manager | command in `evidence/API-README.md` | ENV-1 | Pass | `evidence/API-R05-computer-desktop-live.txt`, `evidence/API-R05-dsk/DSK-*.json` | `Tests  5 passed \| 2 skipped (7)`; DSK-03 `closeCode: 4502`; DSK-04 `fifthViewer` `4429` | DSK-06/07 need the vault and node image (739-only scope), not rerun. |
| API-L01 | AC-001, AC-005, SCN-A1 | CFA-01 | `tests/e2e/applications/application-computers-live.e2e.test.ts` (command in the file header and `evidence/API-README.md`) | ENV-1 | Pass | `evidence/API-L01-L10-cfa/run3.txt`, `CFA-01.json` | `agentStatesSeen: ["starting","ready"]`; page list = backend list = both computers with `agentRunId`/`bindingId`; READY events, member's `displayName: "operator"`; other app `pageList: [], backendList: [], events: []` | — |
| API-L02 | AC-002, AC-003, REQ-012 | CFA-02 | same suite | ENV-1 | Pass | `CFA-02.json` | `afterView` has no `cfa02view`; `afterControl` has `about:blank#cfa02control`; `lastUsedAt.afterView` = `start`, `afterControl` later; other app and unknown `closeCode: 4404`; wrong token `list: 404`, stream `status: 404`; `mode=edit` → `4400` | — |
| API-L03 | AC-004 | CFA-03 (5th screen) and CFA-04 (removed while shown) | same suite | ENV-1 | Pass | `CFA-03.json`, `CFA-04.json` | fifth `closeCode: 4429, reason: COMPUTER_DESKTOP_TOO_MANY_VIEWERS`; after closing four `{"opened":true}`; `viewerEnd: {"code":4502,"reason":"COMPUTER_DESKTOP_DISCONNECTED"}` | The SDK's mapping of these closes to `removed`/`too-many-screens`/`not-available` was proven in IMP-07 (unit) and API-L13 ("The computer was removed." in the real page). |
| API-L04 | AC-006 (`destroyed_by_agent`, `removed_by_application`), AC-007 | CFA-04 | same suite | ENV-1 | Pass | `CFA-04.json` | `crossApp` `COMPUTER_NOT_FOUND` "This application has no computer …"; `removed: true`; reasons `removed_by_application` (member's, producer `operator`) and `destroyed_by_agent`; removing again → `COMPUTER_NOT_FOUND` | — |
| API-L05 | AC-008, REQ-011, SCN-A3 | CFA-05 | same suite | ENV-1 | Pass | `CFA-05.json` | user's computer: A and B lists `[]`, streams `4404`, removals `COMPUTER_NOT_FOUND`, no events; Studio's own list shows it `ready`; B's computer only in B's list and events | — |
| API-L06 | AC-006 (`application_stopped`), AC-005 alternate (held until Enter), SCN-A2, SCN-A4 | CFA-06 | same suite | ENV-1 | Pass | `CFA-06.json` | ready Stop: `state: "stopped"`, `lastFailure: null`, container gone, page query `409 APPLICATION_STOPPED`, after Enter `COMPUTER_REMOVED … application_stopped`; starting Stop: `stateAtStop: "starting"`, container gone, `events: []` | `create_computer`'s own `COMPUTER_REMOVED_WHILE_STARTING` was not observable live: Stop ends the run first, so no tool result reaches the agent or the tool log (`createResult: "not logged (the run ended first)"`). That code is proven by IMP-03's lifecycle unit tests. |
| API-L07 | AC-006 (`idle`) | CFA-07 | same suite (idle limit 3 min through `short-idle-hook.mjs`) | ENV-1 | Pass | `CFA-07.json` | `[["COMPUTER_READY",null],["COMPUTER_REMOVED","idle"]]`; removed after ~200 s | — |
| API-L08 | AC-006 (`node_restarted`), DS-009 | CFA-08 | same suite | ENV-1 | Pass | `CFA-08.json` | `containerKeptWhileNodeDown: true`; `reason: "node_restarted"`; `distinctRemovedEvents: 1` | `removedDeliveries: 2` in every run: the same event (same `eventId`) delivered twice, 11 ms apart. Allowed by the at-least-once contract; pre-existing dispatch race (FU-752-05). |
| API-L09 | REQ-010 (package removal) | CFA-09 | same suite | ENV-1 | Pass | `CFA-09.json` | `containerGone: true`; `bEventsUnchanged: true` | "No event" cannot be read from the removed app itself (its storage goes with it). The relay drops `application_removed` (IMP-03 unit), and the other app received nothing. |
| API-L10 | NAS-70/71, QR-001 | CFA-10 (and the wrong token in CFA-02) | same suite | ENV-1 | Pass | `CFA-10.json` | `phoneList: {"status":403,"code":"NODE_ROUTE_NOT_PERMITTED"}`; phone stream `closeCode: 4403, reason: PHONE_ACCESS_ROUTE_REFUSED`; owner `200` | — |
| API-L11 | AC-009, REQ-013 | the standalone host | `node probes/api-l11-standalone-host.mjs` (command in `evidence/API-README.md`) | ENV-1 | Pass | `evidence/API-L11-standalone-host.json` | demo: `pageList 409 COMPUTERS_NEED_STUDIO`; `removeCommand` `500 {"detail":"Computers need AutoByteus Studio."}`; haiku agent's run records hold "Computers are not available on this server."; probe fixture: `ApplicationComputersError` `COMPUTERS_NEED_STUDIO` for `list()` and `remove()`; `"pass": true` | A command's thrown error reaches the page as `500 { detail }` without its code. That is the existing command route, not 752. The demo shows the message. |
| API-L12 | AC-010, QR-002 | Brief Studio as built with SDK 0.1.2 | build at tag `application-sdk-v0.1.2` (`evidence/API-L12-build.log`); `node probes/api-l12-brief-studio-sdk-012.mjs` | ENV-1 | Pass | `evidence/API-L12-build.log`, `evidence/API-L12-brief-studio-sdk-012.json` | bundle has no `COMPUTERS_NEED_STUDIO`/`computerReady`; `enter {"status":200,"state":"ready"}`; `createBrief` 200; `briefs` `containsCreated: true`; `status` `ready`, `lastFailure: null` | — |
| API-L13 | SCN-001, SCN-002, SCN-010; AC-001..AC-004 in real Studio | the demo in the packaged app | `node probes/api-l13-packaged-app-computer-desk.mjs` (command in `evidence/API-README.md`) | ENV-3 | Pass | `evidence/API-L13/API-L13-packaged-app-computer-desk.{json,log}`, `API-L13-*.png` | `"listed":["ready"]`, `"viewTypingReached":false`, `"controlTypingReached":true`, `"eventsAfterRemove":["removed (removed_by_application) · cmp_…","ready · cmp_…"]`, `"screenNoticeAfterRemove":"The computer was removed."`; `API-L13-screen-control-typed.png`: Control pressed, the computer's Chromium at `example.com/cfa752control` | The page ran in the real sandboxed iframe (an out-of-process frame) with its page token, over the embedded node's real routes. |
| API-R06 | AC-011 | docs and demo against behavior | read `docs/custom-application-development.md` § Computers, `autobyteus-server-ts/docs/modules/computers.md`, the demo | — | Pass | this report | every documented code, route, close, reason and limit matched a live result above | One line for delivery: § Computers "Versions" refers to "their row in the table above", but the SDK version table (line 27–30) has no row after 0.1.2 yet. It needs the row when the SDK release is cut. The reviewer's doc notes (the skill's refusal table, the reconcile-after-restart note) stand. |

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
| AC-011 | No | API-R06, API-R04 | Proven | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 97% | API-L01..L13, API-R06 | `COMPUTER_REMOVED_WHILE_STARTING` seen in unit tests only (not observable live) | — |
| Changed-boundary execution directness | 75% | 97% | API-L01..L10 (real page routes, worker IPC, journal, Docker), API-L13 | — | — |
| Cross-boundary integration realism and mock gap | 70% | 95% | API-L13 (real app, iframe, real model), API-L11 (real host and model) | Most suite runs use the scripted AGY CLI, not a model | — |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | ENV-2/3 fresh clone and packaged app; pinned release image; owner and phone credentials | idle limit shortened by a module hook | — |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 96% | API-L03, L06, L07, L08, L09, L10, API-R05 | duplicate delivery at restart (FU-752-05, within contract) | fix of FU-752-05 |
| User-surface, browser, and desktop-shell confidence | 60% | 95% | API-L13 | one journey, one model | — |
| Durable regression coverage quality and relevance | 85% | 95% | the new gated suite CFA-01..10 | gated (Docker, macOS): not in the default E2E run | — |

- Overall post-repository confidence: 74%
- Overall final confidence: 96%
- Calculation method: the mean of the seven final scores, rounded down; no applicable category below 95%.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: Yes
- Any final applicable category below `90%`: No
- Default final confidence target of `95%` met: Yes
- Confidence-limiting residual risks: FU-752-04 (the SDK release check's launcher, outside this ticket); FU-752-05 (duplicate delivery, within contract); the reviewer's C-03 (a removal lost if the process dies mid-removal; reconciled with `list()`), not reproducible on purpose.

## Broader Validation Decision (Mandatory)

- Decision: Required
- Execution mode: Live API, Lifecycle, Project Desktop Validation
- Confidence gap or residual risk it addresses: the page routes, the worker IPC, the event journal and Stop/restart had only unit coverage, and the SDK's screen view had only a fake host. Gain: every AC proven over the real boundaries.
- Browser validation needed, and why or why not: yes, as the packaged app's real iframe (API-L13). No Studio renderer source changed, so no web suites.
- If `Not Required`: —
- If `Blocked`: —

## Desktop Application Validation (When Applicable)

- Approach executed: the fresh-start build's `.app` in an isolated instance (`isolated-app start --app … --data-root /tmp/i752-*`), driven over raw CDP: the hash route to the app, Enter, then the page's own controls inside its out-of-process frame. Typing went to the computer's screen through real mouse and key events on the window.
- Cases proving web-equivalent behavior: API-L13. Shell-specific or lifecycle behavior: API-R02 (packaging), API-L13 (embedded node, isolated instance stop).
- Effect on any already-running desktop application: None (own data root and ports; the user's AutoByteus untouched).
- Behavior not directly proven and its confidence consequence: none material.

## Persisted-Data Transition Checks (When Applicable)

- Approved persisted-data decision: computer records Not Affected; journal families Directly Usable — No Migration.
- Representative existing data used: 739 computer records read by the restart sweep (API-L08); the journal with run events beside the new families (API-L01..L09).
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

- Repository-resident durable coverage added, updated, or removed this round: Yes

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-computers-live.e2e.test.ts` | Added | API-L01..L10 | — |
| `autobyteus-server-ts/tests/fixtures/application-computers/build-package.mjs`, `build-package.d.mts` | Added | API-L01..L10, API-L11 | — |
| `autobyteus-server-ts/tests/fixtures/application-computers/short-idle-hook.mjs`, `short-idle-loader.mjs` | Added | API-L07 | — |

- Added or updated paths attached for proportional test-code review: Yes
- Diff or repository evidence supplied for removed paths: —

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| The agent's model in API-L01..L10, API-R05 and the L11 probe fixture | scripted AGY CLI (`CALL_TOOL:`) calling the real tools over the real MCP host | exact tool calls, repeatable, no cost | none for the computers path; real models in API-L11 and API-L13 |
| The idle limit | module hook rewriting `idleMinutes: 30` to 3 in the built server's process | a 30-minute wait | the sweep itself is real |
| The demo's default model (Codex) | its slot set to Anthropic `claude-haiku-5-5` (L13) / a packed copy's default (L11) | the OpenAI key is refused since 2026-12-07 | the demo's page and backend unchanged |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Computers (Docker containers) of every case | Yes | removed by the product and by each suite's exact-name failsafe | `docker ps -a --filter label=autobyteus.computer` empty after every run |
| Test runtime roots and temp HOMEs | Yes | `removeOwnedTestRuntime` / `rm` in each suite and probe | removed |
| Isolated app instance `/tmp/i752-*` | Yes | `isolated-app stop`, data root removed by the probe | stopped; no `/tmp/i752-*` left |
| Fresh clone `/tmp/a752/fresh`, SDK 0.1.2 source `/tmp/a752/sdk012`, npm pnpm 12 `/tmp/a752/p12`, corepack home `/tmp/a752/corepack-home` | Yes | kept until delivery (the fresh clone's `.app` is the tested build); removable | kept |
| Probes `probes/api-l11-*.mjs`, `api-l12-*.mjs`, `api-l13-*.mjs` | Yes | kept with the evidence | kept |

## Latest Authoritative Result

- Result: Pass
- Criteria not proven, parts only the user can check, or accepted as unverified risk: None
- Evidence decisions requested: None
- Preliminary classification and recommended owner: —
- Next recipient from `get_handoff_rules`: `/code_reviewer` (test-code review of the added suite and fixture)
- Notes: follow-ups FU-752-04 (urgent, sent to the Solution Designer) and FU-752-05 are in `follow-ups.md`. Delivery doc line: the SDK version table row after 0.1.2 (API-R06). The untracked `project-rule-lessons.md` is not mine and is not committed.
