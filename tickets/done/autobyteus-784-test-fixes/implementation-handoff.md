# Implementation Handoff: autobyteus-784, parts B, C and D

## Upstream Artifact Package

All in `tickets/in-progress/autobyteus-784-test-fixes/`.

- Upstream review applicability and handoff-rule result: `Medium` / `High`, so architecture review ran. ARCH-REV-002 on SR-003: Pass.
- Requirements doc: `requirements-doc.md` (implementation added rows to "Changed Assertions", marked IR-001)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `handoff.md`, `follow-ups.md` (FU-003 to FU-005 are implementation's), `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

- **Part B (server).** A run whose own stop is under way is no longer retired by a read. It stays published until the stop removes it, so its viewers get the last events.
- **Part C (model menu).** The runtime list scrolls. The side menu is one element beside the menu, placed at its row's height, instead of a child of each row.
- **Part C (probes).** Two new fixtures (`app-shell-stub.mjs`: what the app shell asks on every page, and the name of any request nobody answered; `full-screen.mjs`: the browser's full screen, or a stand-in) and the single probes of the design's table.
- **Part D (phone probe).** The relay closes after the phones.
- **Two waits beyond the design**, both found only in the clean checkout. `system-instruction-activity` waits for the narrow layout after the resize, before it measures. `extensions-page` repeats the provider choice and the "Download" click until the node has the choice (60 s at most): the settings page puts an unsaved choice back every 4 s (FU-002), so D-5's wait alone lost the click once. With a dead button it still fails R3 (IMP-15).
- Both low review findings are done. AR-007: every repaired probe uses the helper for the window's own questions. AR-008: `agent-org-draft-retention` names an unknown operation that its own server receives.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-003
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: a few server files, one web component, two probe fixtures and about 20 probe files. The risk stays with part B: what the registry answers during a stop.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. The registry needs no third answer, and the menu keeps its hover behavior with the side menu outside the list.

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | A view open during a stop is told the step ended and the run is offline | `AgentRunTermination.isFinishUnderWay` → `AgentRun.isTerminating()` → `AgentRunActivationRegistry.getActiveRun` answers "not active" without retiring | Done. BSV passes; it fails without the guard line (IMP-02) |
| UC-002 | A runtime that dies by itself is found and let go at the next read | Same `getActiveRun`: no stop under way, so it retires as before | Unchanged. Unit cases |
| UC-003 | A send or start during a stop ends the old runtime first | `getRetiredRun` also answers a published run that is stopping and no longer active, so `claim` refuses and `releaseRetiredRun` joins the stop | Done. `agent-run-manager.test.ts`, registry cases |
| UC-004 | Every runtime row can be reached inside the model menu; its models open beside it | `components/chat/ChatModelMenu.vue`: the list is `overflow-y-auto`; the side menu is its sibling with a measured `bottom`; scrolling closes it | Done. U01 to U05, component tests |
| UC-005 | The named probes pass when the product is right and fail when it isn't | `tests/e2e/fixtures/app-shell-stub.mjs`, `full-screen.mjs`, the probes | Done. 21 of 21 probes pass twice in a row from a fresh clone (IMP-14); each planted fault fails (IMP-15), except the console error in `fresh-run-auto-approval` (FU-005) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `autobyteus-server-ts/src/agent-execution/runtime/agent-run-activation-registry.ts` (the High-risk part), with `domain/agent-run-termination.ts` and `domain/agent-run.ts`
- `autobyteus-web/components/chat/ChatModelMenu.vue`
- `autobyteus-web/tests/e2e/fixtures/app-shell-stub.mjs`, `full-screen.mjs`
- `autobyteus-web/tests/e2e/app-pages/application-header-and-links-probe.mjs` (largest probe change)
- Docs made true again: `autobyteus-server-ts/docs/modules/agent_execution.md`, `autobyteus-web/docs/chat.md`

## Important Assumptions

- The extensions probe needs an `autobyteus-extensions` checkout whose `voice-input/server/index.mjs` exports `VERSION`: commit `2ab2024` or later. The design's `9fc4543` (2.0.2) and `0a3b2d6` (2.0.1) don't, and the probe stops at "voice runtime pin" with them.
- The model menu's side menu is placed when it opens (design, Key Tradeoffs).

## Known Risks

- **Three probes don't fail on a `console.error`** (they do on an uncaught page error): `fresh-run-auto-approval` (FU-005), `chat-composer-menus-open-upward` and `extensions-page`. None did before. `TESTING.md` says probes fail on browser errors.
- **Four probes discard the errors of the first load as warm-up**, as at the base: `agent-org-draft-retention`, `run-expand-motion`, `workspaces-sidebar-dock`, `notice-row-presentation`. An error after it fails them (IMP-15).
- **`chat-composer-menus-open-upward` U06 was not run**: it needs a Claude sign-in for tests. The user's was not used.
- A probe's pass can depend on whether a lazy page mounts before the next step. That happened once: the navigation probe's `redock` opens `/chat` (fixed, IMP-11). Two runs in a row is what catches it.
- Stale assertions hidden behind an earlier failure can still exist in cases no run reaches (notes, R-1). One was found: B-005 and Applications.
- FU-003 and FU-004: two older model menu faults, not repaired.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Bug Fix`
- Reviewed root-cause classification: missing state in the read (B); a side menu that forbids its list to scroll (P-2); shell answers copied into every probe (C)
- Reviewed refactor decision: `Refactor Needed Now` for the shell helper only, for the probes repaired here
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: —

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (the repaired probes' own shell answers, agent team detail's small server, `HEADING_TOP`, the side menu inside each row, the navigation probe's unused `blocked` list)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Size guardrails: `Yes`. Largest changed source files, non-empty lines: `configured-agent-execution-handle.ts` 499 (unchanged count, comment only), `agent-run.ts` 498, `ChatModelMenu.vue` 466. No delta over 220.
- Notes: —

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Deviation: `None`

## Environment Or Dependency Notes

- Clean checkout, in order: `pnpm install --frozen-lockfile`; `pnpm -C autobyteus-server-ts prebuild` and `build`; `pnpm -C autobyteus-web exec nuxt prepare`; `pnpm --filter "@autobyteus/application-frontend-sdk..." run build`; `pnpm -C autobyteus-web build:mobile-web` (phone probe).
- Extensions probe: `--extensions-repo=<checkout>`, about 2 GB of downloads per run, `ffmpeg` and macOS `say`.
- Node 22.21.1, Google Chrome.

## Test Impact Plan

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change. Written before the first code change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-runs` | Part B changes what a read of a run being stopped does | 4 (stop) |
| `streaming`, `run-history`, `teams`, `orgs`, `collaboration`, `app-runtime`, `phone`, `conversation-view` | A stop is what they report or read | 4 (stop) |
| `projects` | BSV, the proof of part B, and a named probe | — |
| `run-settings`, `composer` | Part C changes the model menu; named probes | — |
| `llm-providers`, `runtime-switch`, `app-config` | Their tests reach into the model menu | — |
| `user-files`, `workspaces`, `codex-runtime`, `app-pages`, `extensions` | Probes repaired here | 7 (the two new probe fixtures, for the probes that import them) |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- No run stop, model menu, probe fixture or named probe is involved: every other group (the other `*-runtime` groups, `background-tasks`, `compaction`, `memory*`, `context-files`, `restart-resume`, the `ts-*` packages, builds, native apps and the rest).

Search: every name the change removes or renames, and every owner it changes. Nothing is removed or renamed.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `AgentRunActivationRegistry`, `AgentRunTermination`, `getRetiredRun`, `forceReleaseRuntime`, `releaseRetiredRun` | `grep -rln … autobyteus-server-ts/tests` | 30 files and fixtures; those with their own run doubles are the risk (a double without `isTerminating` fails) |
| `ChatModelMenu` | `grep -rln ChatModelMenu autobyteus-web` | `ChatModelMenu.spec.ts`, `ChatModelMenu.refresh.spec.ts`, `ModelRoutingManager.spec.ts` |
| `chat-model-submenu`, `chat-runtime-*`, `chat-model-menu`, `data-runtime` | `grep -rnE … autobyteus-web` (tests and probes) | 6 more specs and about 20 probes; only the upward probe and the two menu specs find the side menu **inside its row** |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `server/tests/unit/agent-execution/runtime/agent-run-activation-registry.test.ts` | `agent-runs` | `Needs Update` + `Add` | AC-002 | Its run double gets `isTerminating`; new cases for read, claim, listing, release during a stop |
| `server/tests/unit/agent-execution/agent-runs/agent-run.test.ts` | `agent-runs` | `Add` | AC-002 | `isTerminating` from the start of a finish to its end, accepted, refused or thrown |
| `server/tests/unit/agent-execution/agent-runs/agent-run-manager.test.ts` | `agent-runs` | `Add` | AC-002, UC-003 | A send during a stop joins the finish under way (DS-003) |
| `server/tests/e2e/projects/projects/background-step-stop-own-view.e2e.test.ts` (BSV) | `projects` | `Still Valid` (unchanged) | AC-001 | The proof; fails at the base |
| Other server tests of the picked groups | several | `Still Valid` | REQ-002 | No stop under way behaves as before |
| `web/components/chat/__tests__/run-settings/ChatModelMenu.spec.ts` | `run-settings` | `Needs Update` + `Add` | AC-003 | The side menu's `bottom`; pointer's way; scroll closes it; drill-in survives a scroll |
| `ChatModelMenu.refresh.spec.ts` and the 7 other specs that use the menu | several | `Still Valid` | UC-004 | They find the side menu by its test ID or use rows |
| `web/tests/e2e/composer/chat-composer-menus-open-upward-probe.mjs` | `composer` | `Needs Update` | AC-003, AC-004 | New selector; U01 and U03 assert the new behavior |
| The other probes of the design's table "Single probes" | several | `Needs Update` | AC-004 to AC-007 | As the table says |
| `web/tests/e2e/phone/mobile-accounts-902-cases.mjs` | `phone` | `Needs Update` (teardown only) | AC-008 | Order of closing |
| `web/tests/e2e/run-settings/existing-run-model-config-probe.mjs` | `run-settings` | `Still Valid` | AC-004 | Only proven |

- Selected to run: the checks below.

## Checks Run

All on macOS 26 (arm64), Node 22.21.1. Evidence files are in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence File | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | The three run unit files, without and with the fix | 205e347512 | registry, run, termination | AC-002 | Pass | `IMP-01-server-unit-stop.log` | without: `5 failed \| 124 passed`; with: `129 passed` |
| IMP-02 | BSV five times; once without the read guard | 29c2743ee0 | stop with a view open | AC-001 | Pass | `IMP-02-stop-view-*.log` | five `1 passed`; `1 failed` without the line |
| IMP-03 | Server typecheck and build | 29c2743ee0 | server | — | Pass (rerun as IMP-12) | `IMP-03-server-typecheck-build.log` | — |
| IMP-04 | The 489 server unit files of the picked groups | 29c2743ee0 | server | REQ-002 | Pass | `IMP-04-server-unit.log` | `3890 passed` |
| IMP-05 | Stop integration and scripted-Antigravity E2E | 29c2743ee0 | stops across runtimes | REQ-001, REQ-002 | Pass | `IMP-05-server-stop-integration.log` | `27 passed \| 2 skipped`, `38 passed \| 3 skipped` |
| IMP-06 | Menu spec, three mutants, 80 component files | 205e347512 | model menu | AC-003 | Pass | `IMP-06-web-component-tests.log` | `671 passed`; each mutant `1 failed` |
| IMP-07 | Web typecheck and boundary guards | 205e347512 | web | — | Pass (rerun as IMP-16) | `IMP-07-web-typecheck-guards.log` | — |
| IMP-08 | Composer menus U01 to U05; the base; four planted faults | 205e347512 | model menu, probe | AC-003, AC-005 | Pass | `IMP-08-composer-menus-probe.log` | U01–U05 `Pass`; base and each fault `Fail` |
| IMP-09 | Screenshot of the side menu cut, at the base | 86f6cdb73d | — | FU-003 | — | `IMP-09-side-menu-cut-at-base.png` | first letters cut at x = 322 |
| IMP-10 | Phone MSP-902, then two planted faults | 31ddb8e398 | phone probe teardown | AC-008 | Pass | `IMP-10-phone-accounts.log` | 15/15, 0 unknown errors; each plant `Fail` |
| IMP-11 | Navigation and composer mention, cold and warm | 80584b813f | two probes | AC-004 | Pass | `IMP-11-navigation-race.log` | the `/chat` requests before; `unanswered [] console errors 0` after |
| IMP-12 | After the second base merge: server typecheck, build, run unit tests, BSV three times | e88bf498b5 | where the two sides meet | AC-001, AC-002 | Pass | `IMP-12-server-after-merge.log` | `448 passed`; `760 … baseline 760`; three BSV passes |
| IMP-13 | Extensions probe from `9fc4543`, then `d4108b0` | 21093dccaa | extensions probe | AC-004 | Pass with `d4108b0` | `IMP-13-extensions-page.log` | `voice runtime pin` with 9fc4543 |
| IMP-14 | Fresh clone, install, build; every probe in scope twice; header-and-links and full mode also in Chromium | 21093dccaa, 04824805e2 | all 21 probes | AC-004, AC-006, AC-007 | Pass | `IMP-14-probes-clean-checkout.log` | `probes with two passing runs in a row: 21 of 21` |
| IMP-15 | Planted faults in the clone, one per changed assertion, plus an unknown request and a console error | 04824805e2 | probes' failing side | AC-005 | Pass | `IMP-15-planted-faults.log` | each changed assertion's plant `exit 1`; 13/13 name the unknown request; 12/13 fail on a console error (FU-005) |
| IMP-16 | Gates: web typecheck and guards, module cycles, licensing, artifact hygiene, test catalog, secrets; base-changed server tests | 04824805e2 (repository gates: with the records) | whole repository | — | Pass | `IMP-16-gates.log` | `[typecheck] PASS`; `393 passed`; `no new reciprocal folder pair` |

- Base merged this round: twice. `5712e96675` (merge `29c2743ee0`, before the server checks) and `0398aec419` (merge `e88bf498b5`). After the second, the sides met in `agent-run.ts`, `agent-run-manager.ts` and its test (the base moved two imports): rerun IMP-12 and IMP-16; IMP-04 to IMP-06 stand. Two later base commits touch only ticket records and docs, and are not merged.
- Not run, and why: composer menus U06 (needs a Claude sign-in for tests); real-provider runs; the other Antigravity-gated server E2E files; a second real extensions release as the starting version (2.0.1 can't be imported).

## Frontend Rendered-Result Check

- Affected surfaces / journeys: the new-chat and running-conversation model menu in a wide window. The phone sheet and drill-in forms don't change.
- References: `requirements-doc.md` REQ-003, AC-003; `design-spec.md` "Part C: The Model Menu".
- Existing design system reviewed: the menu's own classes; the Workspace menu's scrolling list beside it.
- Rendered surface: `chat-composer-menus-open-upward-probe.mjs` (real Nuxt dev server and built server), Google Chrome.
- States and viewports: 1512×952, 1280×720, 1024×520, 1024×440, 260 px high, and 390×844; runtime list unscrolled and scrolled; side menu to the right and to the left; search results; two and one available runtime. Screenshots of the side menu (both sides) and of the scrolled list were looked at.
- Issues found and corrected: none in the new layout. Two older ones are FU-003 (side menu cut where neither side has room) and FU-004 (ArrowDown from search lands on the second row).
- Supporting evidence: IMP-06, IMP-08, IMP-09, IMP-14. Not verified: a window zoomed by the browser.

## Downstream Coverage Hints / Suggested Scenarios

- **Stop a run that has a background step, with its view open and something reading runs** (the run tree, a second window). This is the user's path to part B's fault; BSV covers it with scripted Antigravity, not with a real provider.
- **Send to a run while its stop is under way.** A person can do this right after Stop. Expected: the old runtime ends, then the message is delivered; no second runtime.
- **A second starting version for AC-007:** a copy of the extensions checkout with only `voice-input/extension.json`'s version changed (IMP-14 ran one as 2.1.7). A real 2.0.1 checkout can't be imported by the probe.
- **U06** of the composer menus probe, with a Claude sign-in for tests.
- The Antigravity-gated server E2E files beyond those in IMP-05 and IMP-12 have not run on this change.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. The checks here are implementation-scoped. AC-004 to AC-008 were run by implementation and are still API/E2E's to judge.
