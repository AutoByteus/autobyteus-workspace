# Implementation Handoff

## Read First

- **This is round 2 (IR-002).** A stop of a computer that stays now closes its browser first, so a login made just before is kept (DS-006, CR-002). Commit `e5dec70f34`.
- **One test is red on purpose.** `tests/architecture/others/node-access-boundaries.test.ts` fails for `NAS-86` alone (`expected [ 'NAS-86' ] to deeply equal []`). It is red on the base too and is not a regression of this ticket: a paired phone can still change stored keys through GraphQL. That is **FU-910-06** (autobyteus-782), out of this ticket on Ryan's word (DEC-014). Do not name NAS-86 in a test here.
- **Two other tests are red on the base** and are left as follow-ups (DEC-015): FU-910-07 and FU-910-08.
- **DS-005 is not built.** ARCH-REV-004 and ARCH-REV-005 cover only DS-005. The valid design reviews are **ARCH-REV-003** (DS-001 to DS-004) and **ARCH-REV-006** (DS-006).
- **The fix is not yet proven on a real Computer Engine.** API/E2E's MKC-01 to MKC-04, red on CR-002, have to run again. I did not run them.

## Upstream Artifact Package

All in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-910-agent-kept-computers/tickets/in-progress/autobyteus-910-agent-kept-computers/`.

- Upstream review applicability: architecture review selected (High) and passed, ARCH-REV-003 for SR-004 and ARCH-REV-006 for SR-013
- Requirements doc: `requirements-doc.md` (Approved, SR-013)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md` (SR-013)
- Supplemental task artifacts: `follow-ups.md`; `phone-credential-secrets.md` (not part of this ticket)
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework: `code-review-report.md` (CRR-002: CR-002; CRR-001: CR-001), `api-e2e-execution-coverage-report.md` (API-REV-001)

## Current Implementation Summary

- **The computer work (REQ-001 to REQ-008).** Agents get `stop_computer`. `create_computer { name }` makes a plain computer that stays, the same record and lifecycle as one made in Settings. A stop is refused with `COMPUTER_IN_USE` while a computer starts or a command runs or waits in it; commands are counted in memory in `ComputerManager`. At most 8 computers can stay (was 4). Tool texts, journal lines, app texts and docs follow.
- **A stop keeps a fresh login (DS-006, round 2).** Chromium writes a login to disk only every half minute or so. `KeptComputers.stop` now closes the browser of a running computer over DevTools and waits for its process to end before Docker's stop: at most 10 s, and the stop goes on when the browser does not answer. This covers the agent's, the user's and the idle stop and Restart.
- **Repairs added during the round on Ryan's word (AC-010 to AC-013).** Tests that were red on the base, and four text-size classes in the phone settings sheet. The access-model cases for NAS-83 to 85 and the phone case are e2e tests, normally API/E2E's to write; I wrote them because AC-011 was assigned to this round.

- Implementation cycle: Rework
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: IR-002
- Related solution revision IDs: SR-001 to SR-013 (current SR-013)
- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-006
- Related code-review revision IDs: CRR-001, CRR-002
- Related API/E2E revision IDs: API-REV-001
- Related delivery revision IDs: N/A
- Triggering finding IDs: CR-002 (High), CR-001 (Low)
- Branch: `codex/autobyteus-910-agent-kept-computers` (local, not pushed); base `2adb47d78c`. `origin/personal` is at `e19bc82c07` and is not merged; the one non-ticket file changed on both sides is `GLOSSARY.md`.
- Last source or test commit: `e5dec70f34`. Later commits hold ticket documents only.

## Routing Classification (Mandatory)

- Task size: Medium
- Architecture risk: High
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification: Confirmed
- Evidence: the tool contract changed (new input, new tool, new refusal) and a stop now meets other agents' commands. DS-006 changes how every computer that stays stops. No stored shape, route, permission or deployment change. The repairs are tests and four CSS classes.
- Selected route: Code Review
- Lightweight implementation self-review: Not Applicable
- New design impact or escalation trigger: None

## Reviewed Behavior Implementation Trace

Server paths are under `autobyteus-server-ts/src`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Use a computer by name (preserved) | `run_in_computer` -> `ComputerManager.runIn` -> `requireUsable` -> `asCommand` counts it -> record read in a step -> `KeptComputers.start` when stopped -> Docker exec | The command is now counted before anything it waits for |
| UC-002 | `stop_computer` | tool manifest / native tool -> `ComputerManager.stopIn` -> `KeptComputers.stop(id, "agent", admit)` -> `usableComputerOf` | A stopped one succeeds. A record being removed answers not found |
| UC-003 | No stop during a command or a start | `admit` in `stopIn`, asked inside the stop's own step | The user's Stop and the idle stop pass no `admit` |
| UC-004 | No stop of a temporary computer | `stopIn` -> `COMPUTER_ARGUMENT_INVALID`, names `destroy_computer` | |
| UC-005 | Named creation | `ComputerManager.create` -> `SharedFolders.listNamesFor` -> `KeptComputers.createForRun` -> `add` (run active, below 4 running, below 8 kept, name free) -> folders -> `start(wait)` -> `createdComputerOf` | `name` with `autobyteus` is refused in `computer-tool-contract.ts` |
| UC-006, UC-007 | Found later; shown as the user's | Ordinary kept record, existing paths | Real-engine restart case not run |
| UC-008 | A failed creation leaves nothing; one ended from outside stays | `createForRun` catch -> `takeBack`, or `COMPUTER_START_INTERRUPTED` with what remains | See Known Risks on a container left until the next engine start |
| UC-009 | Temporary creation (preserved) | `TemporaryComputers.create`; answer built by `createdComputerOf`, `name: null` | |
| UC-010 | Application's agents | `create` refuses a name; `requireUsable` refuses the user's computers on stop | |
| UC-011 | The user's own actions (preserved, but its Stop keeps a fresh login) | `KeptComputers`; `maxKept: 8` | |
| UC-002, 006, 011 (DS-006) | A login made just before a stop is kept | `KeptComputers.stop` -> `closeBrowser` (`computers/computer-browser-close.ts`) -> Docker stop, both in one `engine.whenRunning` call | Only for a computer that was `ready`. A refused agent's stop closes nothing. Not yet run on a real engine |

- Changes stayed within the requirements doc's Scope Guardrail: Yes. The repairs outside the computer work are AC-010 to AC-013.

## Key Files Or Areas

- `autobyteus-server-ts/src/computers/`: `computer-manager.ts`, `computer-kept.ts`, `computer-browser-close.ts` (new), `computer-readiness.ts` (exports `CDP_VERSION_URL`), `shared-folders.ts`, `computer-views.ts`, `computer-calls.ts`, `computer-refusal.ts`, `computer-settings.ts`, `computer-temporary.ts`
- `autobyteus-server-ts/src/agent-tools/computers/`: contract, manifest, native tools
- New tests: `autobyteus-server-ts/tests/unit/computers/computer-agent-kept.test.ts` (21 cases), `computer-browser-close.test.ts` (4 cases)
- Web: `utils/computerToolResult.ts`, `stores/managedComputersStore.ts`, `localization/messages/{en,zh-CN}/sharedFolders.ts`, `pages/settings.vue`

## Important Assumptions

- Commands need no stored count: after a node restart no command runs, because every computer was stopped (design).

## Known Risks

- **A failed named creation can leave its container and volumes for a while.** When the engine is no longer running at cleanup, they are removed at its next start. This is what the user's Delete already does; no new cleanup was added.
- **The Computer Engine's own stops still lose a login made just before** (Off, Update, Remove, Restart now, AutoByteus quitting): they do not go through `KeptComputers.stop` (FU-910-11, DEC-017).
- **A login a site keeps only for the browser's session** ends with any stop, as before.
- **A browser that does not answer adds up to 10 s to a stop**, and other starts and stops wait in the engine's queue that long.
- **An agent can stop a computer** while a person works on its screen, or while a delegated run works inside one with AutoByteus (accepted, DEC-005).
- **A paired phone and stored secrets (not this ticket, FU-910-06).** Probed on the base: `evidence/IMP-14-phone-vault-writes-on-base.log`, `evidence/IMP-15-phone-stored-key-redirect-on-base.log`.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: No Refactor Needed, beyond one shared answer builder and moving a `mkdir` after the refusing step (both done)
- Implementation matched the reviewed assessment: Yes
- Routed as `Design Impact`: N/A
- Notes: AR-005: the new read is `KeptComputers.remaining(id)`; the existing private `current` is unchanged.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: None
- Legacy old-behavior retained in scope: No
- Dead code in the touched files and modules removed: Yes (none found beyond the two planned removals)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: Yes (`CreateComputerInput` is a union of the two forms)
- Canonical shared design guidance reapplied: Yes
- Deviations from a design principle: None
- Size guardrails: Yes. Largest changed source files, non-empty lines: `computer-manager.ts` 476, `settings.vue` 459 (not grown), `computer-kept.ts` 444. No file changed by more than 220 lines.
- Notes: `computer-manager.ts` is close to 500; the next addition there needs a split.

## Persisted Data Transition Check (When Applicable)

- Approved decision: Not Affected
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows it: Yes. `computers.json` gets no new field, value or state.
- Deviation: None

## Environment Or Dependency Notes

- macOS arm64, Node v22.23.1. Checks ran with `env -i` and `HOME=/tmp/910-home`, one heavy run at a time. Load averages were 10 to 35.
- Base comparisons ran in a separate copy, `/tmp/910-base` (git archive of `2adb47d78c`). It is outside the repository and can be deleted.
- Test-owned nodes only. Nothing of the user's AutoByteus, computers, VM or Docker was touched.
- No dependency changed.

## Test Impact Plan

Written before changing code; `node-access` and `settings` were added when the scope grew.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `computers` | The changed feature | — |
| `agent-tools` | A new tool `stop_computer`; `create_computer` gains `name` | 2 (tools a run gets) |
| `work-journal` | The journal lines of the computer tools change | — |
| `web-shell` | App texts under `autobyteus-web/localization` change | — |
| `server-lifecycle` | Search hit: the tool loader registers the computer tools | — |
| `conversation-view` | Search hit: tool cards of `create_computer` | — |
| `mcp-and-tool-lists`, `collaboration`, `app-runtime` | A tool is added to the registry | 2 |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | A tool is added to the registry | 2 |
| `others` | Every ticket; later also the repaired tests (AC-012, AC-013) | — |
| `node-access` | Added: the NAS tests (AC-011) | — |
| `settings` | Added: `pages/settings.vue` (AC-013) | — |

Kind 3 (a limit, refusals and a field's shape change) adds no group beyond these: only `computers` and `agent-tools` tests assert the old behavior.

Unaffected areas:

- Build no tool list and read no computer behavior: `runtime-management`, `runtime-switch`, `agent-runs`, `streaming`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `skills`, `memory`, `memory-sync`, `agent-definitions`, `agent-packages`, `teams`, `orgs`, `run-history`, `restart-resume`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `projects`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`, `remote-access`, `remote-collaboration`, `llm-providers`, `updates`, `migrations`, `message-gateway`, `stream-contracts`
- Own their sources, which do not change: `phone`, `ios-app`, `android-app`, `desktop-shell`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `build-release`, `extensions`

Search (`git grep`, `tickets/` excluded):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| Tool names (a list gains `stop_computer`) | `git grep -n list_computers` / `create_computer` / `computer-manager-harness` | `computer-tool-contract.test.ts`, `computer-manager.test.ts`, `computer-engine-shared-kept-live.e2e.test.ts`, `computerToolResult.spec.ts`, `toolCardPresentation.spec.ts`, `ToolCallIndicator.spec.ts`, `agent-tools-mcp-json-text-lists.e2e.test.ts`, `agent-tool-loader.test.ts`, `application-framework-boundaries.test.ts`, `platform-completeness.test.ts` |
| `manager.create(`, `new ComputerManager(` | `git grep -n 'manager\.create(\|new ComputerManager('` | `computer-manager-harness.ts`, `plain-computer-live.e2e.test.ts`, `run-binding-deletion-computers.integration.test.ts` |
| `maxKept`, `kept: 4` | `git grep -n 'maxKept\|kept: 4'` | `computer-kept.test.ts`, `computers-route.test.ts`, `ComputersPanel.spec.ts`, `computers-panel-probe.mjs`, `managedComputersStore.spec.ts` |
| Old refusal texts | `git grep -n` of each in test files | None |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/computers/computer-kept.test.ts` | `computers` | Needs Update | AC-002, AC-004, AC-005 | 8 kept; folders made after the step; new texts |
| `computer-manager.test.ts`, `computer-manager-harness.ts` | `computers` | Needs Update | AC-001 to AC-007 | `name` in input and answer |
| `computer-agent-kept.test.ts` | `computers` | Add | AC-001 to AC-007 | New behavior |
| `shared-folders.test.ts` | `computers` | Needs Update | AC-005 | `listNamesFor` |
| `computer-tool-contract.test.ts` | `agent-tools` | Needs Update | REQ-001, REQ-004, REQ-008 | Fifth tool; `name`; stop's selector |
| `platform-tool-converters.test.ts` | `work-journal` | Needs Update | REQ-008 | Lines for named create and stop |
| `computerToolResult.spec.ts` | `computers` | Needs Update | AC-008 | `stop_computer` refreshes the tab |
| `managedComputersStore.spec.ts` | `computers` | Needs Update | AC-007 | Limit shown before the node answers is 8 |
| `ComputersPanel.spec.ts` | `computers` | Needs Update | AC-008 | New text |
| `run-binding-deletion-computers.integration.test.ts`, `plain-computer-live.e2e.test.ts` | `computers` | Needs Update | — | `name: null` in the input |
| `computer-engine-shared-kept-live.e2e.test.ts` | `computers` | Needs Update | AC-001, AC-002 | Tool list gains `stop_computer`; the new case is not added |
| `computers-route.test.ts`, `computers-panel-probe.mjs` | `computers` | Still Valid | — | Their `4` is a fixture the answer carries |
| `application-run-single-stop.integration.test.ts` | `app-runtime` | Needs Update | AC-010 | Its harness passed `{}` as the lifecycle service |
| `node-access-model.e2e.test.ts` | `node-access` | Add | AC-011 | NAS-83 to 85; also an unnamed phone case at `/rest/vault` |
| `node-https-port.test.ts`, `test-vault-selection.e2e.test.ts` | `node-access` | Needs Update | AC-011 | NAS-87 to 89 named; one assertion made stricter |
| `team-stream-clients-wait-for-connected.test.ts` | `others` | Needs Update | AC-012 | Knows the helper that waits; one new case guards it |
| `app-font-size-fixed-px-audit.integration.test.ts` | `others` | Needs Update | AC-013 | Names the file that replaced a deleted one |
| `codex-turn-lifecycle-native-to-live-projection.integration.test.ts` | `codex-runtime` | Needs Update | AC-013 | Fake lacked `processAccount` |
| `computer-browser-close.test.ts` | `computers` | Add | AC-001 (DS-006) | The `docker exec`, its failures, and the sent script run against a stand-in DevTools |
| `computer-kept.test.ts`, stop cases | `computers` | Add; one Needs Update | AC-001 (DS-006) | Closed before Docker's stop for the four ways to stop; a failed closing still stops; the stop-during-start case now expects the earlier stop's closing |
| `computer-agent-kept.test.ts`, two cases | `computers` | Needs Update | AC-003 | A closing is an `exec` too: one assertion now means "no command ran", one waits for the command by name; a refused stop closes nothing |
| Other search hits and the other picked groups' tests | all | Still Valid | — | No behavior they assert changes |

Round 2 touches only `computers` sources (`studio-application-computer-service.ts` and `managedComputersStore.ts` change a comment).

- Selected to run: see Checks Run

## Checks Run

IMP-01 to IMP-18 are round 1. Round 2 changed server source under `computers/` only, so IMP-19 to IMP-22 rerun what it reaches; the other rows stand (the web change is a comment). Evidence files are in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts typecheck` | `e57f6d014c` | macOS arm64, Node 22.23.1, `env -i` | Server source and tests | — | Pass | `IMP-01-server-typecheck.log` | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-02 | Licensing, artifact hygiene, `check:test-catalog`, `check:module-cycles --ticket` | `e57f6d014c` | same | Whole repository | — | Pass | `IMP-02-gates.log` | `result: no new reciprocal folder pair (exit 0)` |
| IMP-03 | Server integration files of the picked groups (50) | `7174feaeb7` | same | Server | AC-004, AC-009 | Fail (1, fixed: IMP-05) | `IMP-03-server-integration.log` | `1 failed | 171 passed | 54 skipped` |
| IMP-04 | The failing file of IMP-03 on the base | `2adb47d78c` | base copy | Base | AC-010 | Fail (base) | `IMP-04-single-stop-on-base.log` | the same SR-008 case |
| IMP-05 | The single-stop file after the fix | `f19eaf4122` | same | Test harness | AC-010 | Pass | `IMP-05-single-stop-fixed.log` | `7 passed (7)` |
| IMP-06 | Server unit and architecture files of the picked groups (475) | `7174feaeb7` | same | Server | AC-001 to AC-007, AC-009 | Fail (2; see IMP-07, 16, 17) | `IMP-06-server-unit.log` | `2 failed | 4472 passed | 9 skipped`; computer suites listed |
| IMP-07 | The two failing files of IMP-06 on the base | `2adb47d78c` | base copy | Base | AC-011, AC-012 | Fail (base) | `IMP-07-two-unit-failures-on-base.log` | the same two cases |
| IMP-08 | Web Nuxt files of the picked groups (182), then the fixed files | `f19eaf4122`; fixes to `3e5de9c436` | same | Web | AC-007, AC-008, AC-013 | Pass after fixes | `IMP-08-web-nuxt.log` | `4 failed | 1327 passed` (all four on base too); then `30 passed (30)` |
| IMP-09 | Web `typecheck`, `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | `1fe9c38844` | same | Web | — | Pass | `IMP-09-web-typecheck-guards.log` | `test-file errors: 85 in 35 files (baseline 85 in 35 files)` |
| IMP-10 | Server build, `pnpm test:conversation-order` | `5eb12ec613` | same | Server runtime closure + web | — | Pass | `IMP-10-conversation-order.log` | `85 passed (85)` |
| IMP-11 | `pnpm test:native-input-history`, branch and base | `5eb12ec613`, `2adb47d78c` | same | Test-support | — | Fail (base, FU-910-07) | `IMP-11-native-input-history.log` | `Failed to resolve import "~/services/agentCollaboration/agentRunCollaborationChildHydration"` |
| IMP-12 | `node --test` of the 8 `scripts/` test files | `1fe9c38844` | same | Repository scripts | — | Pass | `IMP-12-node-script-tests.log` | `pass 116`, `fail 0` |
| IMP-13 | Rendered looks (below) | content of `7174feaeb7`; `3e5de9c436` | Nuxt dev server, Playwright | Computers panel, restart dialog, phone settings sheet | AC-008, AC-013 | Pass | `IMP-13-*.png`, `IMP-13-rendered-looks.log` | see below |
| IMP-16 | The stream check, also with the helper's wait removed | `029dfd291b` | same; mutation in the base copy | Test check | AC-012 | Pass | `IMP-16-stream-check.log` | `4 passed (4)`; mutated: the new case fails |
| IMP-17 | Access model, boundaries, and the NAS-87 to 89 files | `e57f6d014c`; content of `854a0c760b` | same | Node access tests | AC-011 | Pass; 1 known red (NAS-86) | `IMP-17-node-access.log` | `(27 tests)` pass; `expected [ 'NAS-86' ] to deeply equal []` |
| IMP-18 | Web Nuxt files of `settings` (27), failing one also on base | `e57f6d014c`, `2adb47d78c` | same | Settings web | AC-013 | Fail (base, FU-910-08) | `IMP-18-web-settings-group.log` | `1 failed | 171 passed`; `expected { …(41) } to deeply equal { …(42) }` |
| IMP-19 | Server unit and integration files of the `computers` group (25) | `e5dec70f34` | macOS arm64, Node 22.23.1, `env -i` | `computers` | AC-001 to AC-007, AC-009 | Pass | `IMP-19-computers-group.log` | `284 passed (284)`; `computer-browser-close.test.ts (4 tests)` |
| IMP-20 | `pnpm -C autobyteus-server-ts typecheck` | content of `e5dec70f34` | same | Server source and tests | — | Pass | `IMP-20-server-typecheck.log` | `production errors: 0; test-file errors: 773 in 265 files (baseline 773 in 265 files)` |
| IMP-21 | Licensing, artifact hygiene, `check:test-catalog`, `check:module-cycles --ticket` | `e5dec70f34` | same | Whole repository | — | Pass | `IMP-21-gates.log` | `result: no new reciprocal folder pair (exit 0)` |
| IMP-22 | Server build, `pnpm test:conversation-order`, built script read back | `e5dec70f34` | same | Server runtime closure + web | — | Pass | `IMP-22-build-conversation-order.log` | `85 passed (85)` |

IMP-14 and IMP-15 are the probes of the phone's GraphQL access on the base. They check nothing of this change.

- Base merged this round: No
- Not run, and why:
  - Real Computer Engine run (MKC-01 to MKC-04, the design's reproduction of CR-002): left to API/E2E, which owns that engine. My evidence for the script itself is the design's measured probe (`evidence/DES-01-close-browser-before-stop/`); the product's script differs only by the added `existsSync` import and no log line.
  - Server E2E suites other than those named above, and all web browser probes (`computers`, `conversation-view`, `web-shell`, `settings`): left to API/E2E.
  - Server tests of `settings` and the other `node-access` tests: their sources and files are unchanged.
  - `autobyteus-ts` tests: its sources are unchanged.
  - Live provider suites: gated, no provider behavior changes.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: Settings -> Computers (empty state, list with a named computer), the Computers tab, the Computer Engine restart dialog, and the phone settings sheet
- References: AC-008, AC-013, DEC-009, `design-spec.md` "Texts"
- Reviewed: the existing Computers panel and manager components; no new component
- Surface used: a Nuxt dev server with a temporary fixture page and stubbed node data, driven by Playwright; the page was removed afterwards
- Inspected: English and Chinese; empty, listed and restart-dialog states; the settings sheet at the default and the largest App font size
- Found and corrected: the sheet's four `text-[15px]` ignored the App font size; now `text-[0.9375rem]`. Default unchanged (15px at a 16px root); largest 18.75px, nothing cut, no sideways overflow
- Check IDs and limitations: IMP-13. A running tile shows "Cannot reach the node" because the node data is stubbed. The tab's refresh after a real `stop_computer` is covered by a unit test only.

## Downstream Coverage Hints / Suggested Scenarios

- **Run MKC-01 to MKC-04 again** (`computer-engine-shared-kept-live.e2e.test.ts`, API/E2E's cases). MKC-02 and MKC-04 were red at `1f3d5ce406`.
- **A login followed at once by the user's Stop** (design, "Guidance For Implementation"). SKL-06 does this with a 35 s wait in between (`await wait(35_000)`); without that wait it is this case. Keep a wait where a later case needs one for the engine's own stop. I changed no live case.
- **Note whether open tabs are still offered after a stop and start** (asked by the Architecture Reviewer). Nothing promises them and nobody measured it.
- Worth a look on the real engine: a stop still ends within a few seconds (the probe measured about 0.5 s for the closing).
- A real `stop_computer` while the Computers tab is open: the tab shows Stopped.
- A real agent's choice of tool texts: a name for something to come back to, none for a quick task.

## API / E2E / Executable Coverage Investigation And Execution Still Required

The real-engine run above. NAS-86 stays red (FU-910-06).
