# API/E2E Coverage Investigation: Computers (autobyteus-739)

## Investigation Meta

- Requirements Doc: `tickets/in-progress/computers-739/requirements-doc.md` (Approved at SR-006/SR-009; DEC-001..DEC-012)
- Investigation Notes: `…/investigation-notes.md`
- Solution Revision Record: `…/solution-revision-record.md` (SR-009)
- Design Spec: `…/design-spec.md` (DS-001..DS-009)
- Supplemental Task Artifacts: `…/data-contract.md`, `…/rename-inventory.md`, `…/probes/`, `…/follow-ups.md`. Also the skills PR https://github.com/AutoByteus/autobyteus-skills/pull/12 (worktree `/Users/normy/autobyteus_org/autobyteus-skills-worktrees/autobyteus-computers-739`, `a06a1eb`) and browser-docker `186fbd6` (`/Users/normy/autobyteus_org/browser_docker-worktrees/chromium-no-sandbox-switch`).
- Design Review Report: `…/design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record: `…/architecture-review-revision-record.md`
- Implementation Handoff: `…/implementation-handoff.md` (IR-001)
- Implementation Revision Record: `…/implementation-revision-record.md`
- Code Review Report: `…/code-review-report.md` (CRR-001 Pass)
- Code Review Revision Record: `…/code-review-revision-record.md`
- Delivery Revision Record: N/A
- API/E2E Revision Record: `…/api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `API-REV-002` (round 2, after the base merge); `API-REV-001` round 1 (Pass)
- Current Investigation Round: 2
- Trigger: `/code_reviewer` CRR-001 Pass. Code `e180c02607`; probe `cb0b5db523`; docs `0912e2f186`, `2b5b27791c`. Base `origin/personal` `7bba46634d`.
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

One concept, the **computer**: a disposable Linux desktop with Chromium in its own container, created and operated by an agent with `create_computer`, `run_in_computer` and `destroy_computer`. It comes in two kinds:
- **Plain:** the pinned base image, no AutoByteus, no credential.
- **With AutoByteus:** 581's sandbox node, now with a published screen port.

Behavior to prove:
- `create_computer` returns when Chromium's CDP answers inside (REQ-004).
- A timed-out command is stopped inside (REQ-006).
- Guardrails are shared by both kinds (REQ-005): only the creating run, at most 4, removed 30 minutes after the last use (a command, Control-mode input, or a request from the computer's node), and removed at node start.
- Studio's Computers tab shows the viewed run's computers with View/Control tiles, and the tool card offers Open computer (REQ-007). It goes through `/ws/computer-desktop`, which is owner only (a phone is refused), with View dropping input, 4404 for an unknown or removed computer, and no per-run check (data-contract §2.1).
- The base image's switch is `CHROMIUM_NO_SANDBOX=1` (REQ-010).
- A sealed migration from sandboxes (REQ-011).
- The skill `autobyteus-computers` (REQ-012) and a security statement (REQ-013).

Release gate (DEC-008): the shipped pin (`docker/system-level.json`) is still the old base, which reads only `mobile-safe`. So every live check of a plain computer uses the local base `autobyteus-local/chrome-vnc:739-default`, in-process (TESTING.md § Computers). A built or packaged host cannot run a plain computer before step 11.

DEC-012 (2026-12-08): the paid-inference Codex turn of CMP-01 is accepted as unverified risk.

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001 (browse with a login handoff), SCN-003 (computer with AutoByteus, delegation), SCN-004 (removal paths and upgrade), SCN-005 (base image).
- Real-use scenarios added from the implementation, each with its real trigger:
  - SCN-A1: several runs each create a computer at the same time (the limit of four, counted for both kinds).
  - SCN-A2: the user keeps a computer's screen open in View while the agent is idle. Watching must not keep it alive; the open stream ends with 4502 when the idle sweep removes it.
  - SCN-A3: a delegated run on a computer with AutoByteus that lasts longer than the idle time keeps the computer; when the run ends, idle removal follows.
  - SCN-A4: a real-model agent following the skill drives the computer's Chromium through the browser-automation launcher in attach-only mode, meets a login, hands it to the user, and continues once the user logs in through Control.
  - SCN-A5: the packaged desktop app. `docker` is found from the packaged server's PATH, the staged server holds `docker/system-level.json`, and the Computers tab shows a real computer through the embedded node's real route.
- Technically possible but unsupported (not tested): computers on Linux/Windows hosts; remote computers from a paired node (FU-739-02); phone computer tiles (FU-739-05); zh plain computers (FU-739-04).

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001 tools and codes renamed | Changed | REQ-001, IMP-14 | Reused unit, search; whole suites for stale names |
| BEH-002/004 plain kind, CDP ready gate | Added | REQ-002, REQ-004, IMP-08 | Reused PLC-01; new live suite on the real routes |
| BEH-003 node kind | Changed (renamed, screen port) | REQ-003, IMP-09 | Reused CMP-*; node-kind screen in the packaged app (L08) |
| BEH-005 timeout inside | Added | REQ-006, IMP-08 PLC-02 | Reused |
| BEH-006 Computers tab, stream route | Added | REQ-007, IMP-11 (node stub) | **New**: the real route with a real RFB client; the real Studio in the packaged app |
| BEH-009 base switch | Changed | REQ-010, IMP-12/13 | Reused |
| BEH-010 idle, restart, delegated use | Changed (DEC-011) | REQ-005, PLC-03 (injected clock), CMP-06 | **New**: real-time idle on the real host with View open, Control use, a long delegated run |
| BEH-010 migration | Added | REQ-011, IMP-10 | Reused |
| Packaging: `files` adds `docker/system-level.json` | Changed (build input) | server `package.json` | **New**: fresh-start build and the staged file |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | `ComputerManager`, readiness, records, idle | Unit + IMP-08/09 | Real-time idle with View/Control on the real routes | Live (in-process host) |
| API / transport / contract | Yes | `/ws/computer-desktop`, `GET /rest/computers`, tool contracts | Unit (route, filter, viewers) | The real gate with a real RFB client | Live |
| Frontend component / state | Yes | `ComputersPanel`, `DesktopTile`, Open computer | Web units (IMP-06), IMP-11 (stub) | Real node route in the real Studio | Packaged app |
| Browser integration / user journey | Yes | login handoff | IMP-11 | Real Studio against a real node | Packaged app |
| Authentication / session / permissions | Yes | owner-only route, phone refused (NAS-68/69, renumbered from NAS-64/65 after the merge) | Unit | Real phone credential at the real gate | Live |
| Desktop renderer / web-equivalent UI | Yes | Computers tab | IMP-11 | — | Packaged app |
| Desktop shell / Electron-specific integration | Yes | docker on the packaged server's PATH; staged `system-level.json` | IMP-15 (code path only) | Real package | Packaged app (isolated instance) |
| Process / lifecycle | Yes | idle sweep, start sweep | PLC-03/04, CMP-07 | Real time; several at once | Live |
| Persisted-data transition | Yes | migration | IMP-10 | — | Reused |
| Worker / queue / distributed coordination | Yes | the computer's node ↔ host (DS-009) | CMP-06 | Keep-alive beyond the idle time | Live |
| External integration | Yes | Docker Desktop, providers, browser-docker image | IMP-08..13 | — | Reused |

## Project Execution Discovery

- Assigned worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-739` (branch `codex/computers-739`).
- Project: pnpm monorepo (Node 22 server, Nuxt/Electron web, Docker images).
- Testing guideline: `TESTING.md` (root). No closer one.
- Notable rules:
  - § Cheap gates and whole suites: server source → the whole server E2E is API/E2E's. Web source → the whole phone probe is API/E2E's (`MobileRunMenu.vue` and `components/mobile/*` changed).
  - § Choosing the path: "tool units a host registers at start" → the whole unit, whole `test:integration` and whole E2E suites, plus the gated tool-list search.
  - § Computers.
  - Rerun by impact.
- Conflicting or unclear instructions:
  - The reviewer asked to prove "another run's computer answers 4404". data-contract §2.1 says "The owning run is not checked: the user owns every run"; 4404 is for an unknown, not-ready or removed computer. I test the contract: another run's `GET /rest/computers` lists none, and a removed computer answers 4404.
  - TESTING.md runs `test:conversation-order` when conversation code changed (`ToolCallIndicator.vue`), without naming the role; implementation did not run it, so I run it.
- Changed build-input paths (`git diff --name-only 7bba46634d...HEAD`):
  - `autobyteus-server-ts/package.json` (`files` + `docker/system-level.json`)
  - `autobyteus-web/nuxt.config.ts` and `tsconfig.cross-package-tests.json` (a renamed test file in a list)
  - `autobyteus-web/generated/graphql.ts`
  - `autobyteus-server-ts/docker/README.md` (doc only)
  - → Fresh-start desktop build (API-R08). The build-only release run (`pnpm release:test`) for the gate-list change is delivery's, before the merge (RELEASE.md).
- Secrets: the test vault has anthropic, grok, deepseek, gemini, glm and kimi. OpenAI is configured but refused (`expired_secret_key`, checked 2026-12-07T20:38Z) → DEC-012.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Cheap gates and whole suites | Who runs which whole suite | E2E under `env -i … HOME=$(mktemp -d)`; phone probe `pnpm -C autobyteus-web test:e2e:mobile-shell` |
| `TESTING.md` § Choosing the path (tool units) | Tool-unit rule | Whole unit, integration and E2E suites + gated tool-list search |
| `TESTING.md` § Computers | Live computers | Test-owned host; one at a time where it can; exact container names; plain → in-process manager with the local base before publish; afterwards `docker ps -a --filter label=autobyteus.computer` empty |
| `TESTING.md` § Fresh-start build | Build inputs changed | Fresh `--no-local` clone; frozen install; the desktop job's macOS ARM64 build and verify steps |
| `docs/isolated-app-instances.md` | Packaged app | `pnpm --silent isolated-app start --app <.app>` with `AUTOBYTEUS_TEST_VAULT`; stop by instance ID |
| `tests/e2e/helpers/studio-runtime-test-server.ts` | In-process host | `startStudioE2eRuntimeServer` composes the real studio (gate, routes, `composeComputers`) |
| `tests/e2e/node-access/node-access-model.e2e.test.ts` | Phone credential | Owner `POST /rest/remote-access/pairing-sessions` → `POST …/pairing-exchanges` |
| `tests/e2e/computers/*.e2e.test.ts` | Existing live suites | Gates `RUN_COMPUTER_LIVE_E2E=1`, image variables |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Local images | — | kept by implementation: `autobyteus-local/chrome-vnc:739-default` (c4fa37e080ba), `:739-zh`, `autobyteus-local/autobyteus-server:739` (3da7b7626151; package at e180c02607 on the local base) | — | `docker image inspect` | `docker rmi` after validation |
| In-process host (new suite) | `autobyteus-server-ts` | `startStudioE2eRuntimeServer` with `computer-images.js` mocked to the local base and `idleMinutes` 2 (TESTING.md § Computers) | own data root (test setup) | listening | `close`; computers destroyed; failsafe by exact name |
| Packaged app | fresh-start build output | `isolated-app start --app <AutoByteus.app>` with the vault | does not touch the user's app | `isolated-app list` | `isolated-app stop <id>` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| A page in the computer's Chromium | `run_in_computer` → CDP `PUT /json/new?<data: URL>` inside | — | destroyed with the computer |
| A login site for SCN-A4 | A probe-owned HTTP server on the host loopback, reached from the computer at `host.docker.internal:<port>` | test-made password, not a credential | stopped |
| Phone credential | pairing session + exchange (owner) | never printed | memory only |
| Agent package (node kind) | temp folder, native haiku default launch | — | removed |

## Persisted Data Transition Coverage Basis

- Approved decision: `Migration Required` (DEC-004 A), sealed migration `20261207_sandboxes_to_computers`.
- Evidence: unit fixtures (IMP-02) and MIG-01 live on a built server, twice (IMP-10). Both reused: the code is unchanged since `e180c02607`.
- Reroute required: none.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/e2e/computers/plain-computer-live.e2e.test.ts` | PLC-01..04 | AC-002, 004, 005 | Still Valid | IMP-08 | Reuse |
| `tests/e2e/computers/computer-live.e2e.test.ts` (from 581) | CMP-01..08 | AC-003, 004 | Still Valid | IMP-09 | Reuse; Codex part DEC-012 |
| `tests/e2e/computers/sandboxes-migration-live.e2e.test.ts` | MIG-01 | AC-010 | Still Valid | IMP-10 | Reuse |
| `autobyteus-web/tests/e2e/computers-panel-probe.mjs` | CP-01..06 (node stub) | AC-006 | Still Valid | IMP-11 | Reuse |
| `tests/unit/computers/*`, `desktop-streams/*`, `api/websocket/computer-desktop.test.ts`, migration tests | units | all | Still Valid | IMP-02 | Reuse |
| Gated tool-list suites (`codex-agent-tools-empty-list`, `search-memory-default-tool-live`) | exact tool lists | REQ-001 | Still Valid | grep | Run (no model) |

## Planned Cases

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-R00 | all | implementation checks | Reused | IMP-01 (server typecheck), IMP-02 (whole unit), IMP-03 (web typecheck), IMP-04 (localization), IMP-05/06 (web suites), IMP-07 (build), IMP-08..15 | Code at HEAD = `e180c02607` (`git diff --name-only e180c02607 HEAD` outside tickets: only the panel probe) |
| API-R01 | REQ-001, REQ-007 | cheap gates not run by implementation | Existing Test | `pnpm -C autobyteus-web codegen:check`; `guard:web-boundary`; after my test changes, `pnpm -C autobyteus-server-ts typecheck` | GraphQL generated file changed; new test file |
| API-R03 | all, tool units | whole `test:integration` | Existing Test | `test:integration:prepare`, then `test:integration` | Tool-unit rule; the reviewer's run lacked the prerequisites |
| API-R04 | all | whole server E2E | Existing Test | `env -i PATH HOME=<temp> TMPDIR pnpm test:e2e` | API/E2E's whole suite |
| API-R05 | REQ-001 | gated exact tool lists | Existing Test | search; `RUN_CODEX_E2E=1 … codex-agent-tools-empty-list`; `SEARCH_MEMORY_LIVE_E2E=agy …` | Tool-unit rule |
| API-R06 | REQ-007 (phone label) | whole phone probe | Existing Test | `pnpm -C autobyteus-web test:e2e:mobile-shell` (after `build:mobile-web`) | Phone renderer changed |
| API-R07 | REQ-007 (tool card) | `test:conversation-order` | Existing Test | `pnpm test:conversation-order` | Conversation code changed |
| API-R08 | packaging | Fresh-start desktop build | Existing Test | fresh clone; frozen install; desktop job steps; plus `docker/system-level.json` in the staged and packaged server | Build inputs changed |
| API-L01 | AC-006 (another run's view), AC-002 | real `GET /rest/computers` | Durable (gated) | `DSK-01` in new `tests/e2e/computers/computer-desktop-live.e2e.test.ts` (in-process host, local base, idle 2 min) | Real route and gate |
| API-L02 | AC-006 (View/Control), AC-004 (use) | real `/ws/computer-desktop` with a real RFB client | Durable (gated) | `DSK-02` | Real route and gate |
| API-L03 | AC-004 (watching is not use, typing is), SCN-A2 | real-time idle sweep | Durable (gated) | `DSK-03` | Real time, real sweep |
| API-L04 | QR-003, data-contract §2.1 | phone refused, 4404, 4429 | Durable (gated) | `DSK-04` | Real gate |
| API-L05 | AC-004 (limit), SCN-A1 | four alive at once + fifth refused | Durable (gated) | `DSK-05` | Never live before |
| API-L06 | AC-004 (delegated work), SCN-A3 | node kind, long delegated run, idle 2 min | Durable (gated, vault) | `DSK-06` | CMP-06 only showed `lastUsedAt` moving |
| API-L07 | SCN-001, SCN-A4, AC-002, AC-005, REQ-012 | real model + skills + login handoff through Control | Journey (gated, vault) | `DSK-07` | The skill's route, live |
| API-L08 | SCN-A5, AC-006, REQ-007 | packaged app (isolated instance) | Journey | the fresh build's `.app`; a plain computer (expected `COMPUTER_START_FAILED` on the old pin, after Docker and the image are found); a computer with AutoByteus (`AUTOBYTEUS_COMPUTER_NODE_IMAGE` set as a node setting) opened from the tool card, Control typing | Packaged PATH and staged pin, and the real Studio against a real node |
| API-L09 | AC-003 (Codex) | CMP-01 Codex turn | — | — | Accepted risk, DEC-012 |

- Test progress log needed: Yes.

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-L01..L07 | `autobyteus-server-ts/tests/e2e/computers/computer-desktop-live.e2e.test.ts` (gated `RUN_COMPUTER_LIVE_E2E=1` + `COMPUTER_DESKTOP_LIVE_E2E_IMAGE`; DSK-06/07 also need the vault and `COMPUTER_DESKTOP_LIVE_E2E_NODE_IMAGE`) | The real stream route, real-time idle and the limit had no live coverage; later releases need them rerunnable |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Shell: Electron; embedded server.
- Web-equivalent behavior: the panel (IMP-11 with a stub) and the real route (API-L01..L04).
- Shell-specific behavior: `docker` from the packaged server's PATH; the staged `docker/system-level.json`.
- Approach: an isolated instance of the fresh-start build (API-R08's `.app`), started with `isolated-app start --app`; the user's AutoByteus is untouched.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| CMP-01 Codex turn with paid inference | OpenAI key expired | Low (relay carried the call; 581 proved Codex through this code) | No | **Accepted risk DEC-012**; rerun if the key is renewed before delivery |
| Plain computers on a built or packaged host | the shipped pin is the old base (step 11) | release gate | No | DEC-008; delivery after publish |
| zh plain computers, phone tiles, Linux/Windows | deferred by design | — | No | FU-739-04, FU-739-05 |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| The reviewer's "another run's computer answers 4404" vs data-contract §2.1 "The owning run is not checked" | None (the contract governs; I test the contract) | data-contract §2.1; `computer-desktop.ts` | — (noted to the reviewer) |

## Round 2 Rerun Plan (after the base merge)

- Merge `3a662cec26` of `origin/personal` `74c8df2408` (stable 1.5.15, 736 Your VPN); then `1884520f82` (NAS-68/69 renumbering: tests and the contract document only). Validated before: code `e180c02607` (API-REV-001). Product code at HEAD `ffa3b05565` = `3a662cec26`.
- Sets: own = `git diff --name-only 7bba46634d e180c02607`; incoming = `git diff --name-only e180c02607 3a662cec26`.
- Both:
  - `peer-pairing.ts` (resolved by hand) and `peer-directory.ts`;
  - `api/rest/index.ts`;
  - `NodeRow.vue` and its spec;
  - `generated/graphql.ts`;
  - `computers-panel-probe.mjs`;
  - docs.
- Layer changes: none. Only `autobyteus-web/tests/e2e/fixtures/nodes-sections-layout.page.vue` came in, which no case of mine uses.
- Build inputs: only the web `package.json` version bump came in.
- **Stands (recorded):**
  - Cheap gates: IMP-16 (typechecks, codegen, at `3a662cec26`).
  - Meeting-point unit, integration and architecture tests: IMP-17. NAS fix: IMP-19. Rename search: IMP-18. The reviewer's 582 unit tests.
- **Rerun:**
  - API-R01c: server typecheck at HEAD. Tests changed after IMP-16, and so does my DSK-06 edit.
  - API-L01..L07: the whole DSK suite. Every case goes through the gate's network admission, which the incoming change rewrote (`network-admission.ts`, `node-network-service.ts`). DSK-06 pairs through `peer-pairing.ts` and calls the host through `peer-client.ts`/`peer-connector.ts`. It runs on a node image rebuilt from the merged code, `autobyteus-local/autobyteus-server:739-r2`, because the node's own pairing side changed too. DSK-06 now also asserts the meeting point the implementation reasoned from code: the computer's peer record has `provider: null`.
  - CMP-05, CMP-07, CMP-08 of `computer-live.e2e.test.ts` (built host, real start, image `…:739-r2`): unpair, start-sweep peer removal (`peer-directory.ts`), the shared-folder refusal. CMP-01..04 and CMP-06 are not rerun. Their pairing, relay and delegation paths are covered by DSK-06 on the same merged code, and CMP-01 would stop at its Codex turn (DEC-012).
  - IMP-11 / the panel probe (CP-01..06): both sides changed `computers-panel-probe.mjs`.
- **Still valid, with the reason:**
  - API-R03, API-R04, API-R05, API-R07: whole suites; no layer change came in.
  - API-R06 (phone probe): no phone code came in.
  - API-R08 (fresh-start build): the only incoming build input is the version bump.
  - API-R09 (skill): unchanged.
  - API-L08 (packaged app): its packaging parts are unchanged; its admission and pairing parts are rerun through DSK and CMP.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added: Yes (`computer-desktop-live.e2e.test.ts`)
- Reroute Required Before Validation Execution: No
