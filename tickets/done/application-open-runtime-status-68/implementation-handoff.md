# Implementation Handoff

Paths are from the repository root. `T/` = `tickets/in-progress/application-open-runtime-status-68/`, `E/` = `T/evidence/`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High) and passed (ARCH-REV-004 of SR-006, commit `465d5ff6ed`); received from the architecture reviewer.
- Requirements doc: `T/requirements-doc.md`
- Investigation notes: `T/investigation-notes.md`
- Solution revision record: `T/solution-revision-record.md`
- Design spec: `T/design-spec.md`
- Supplemental task artifacts: `T/handoff-solution-design.md`, `T/probes/`, `T/evidence/*.json`
- Design review report: `T/design-review-report.md`
- Architecture review revision record: `T/architecture-review-revision-record.md`
- Triggering rework report: `N/A`

## Current Implementation Summary

Opening an application asks no agent runtime. The launch-configuration view is read from disk: package, agent definitions, saved choices. The runtime check moved to `ApplicationDefinitionRuntimeReadiness` and runs only for selected applications (the standalone host's start). What only showed the check's answer is removed: the notice's runtime lines and fixes, its sign-in button, "Check again", `ApplicationLaunchIssue.cause`, and the adapter's `missing`. A Codex that is not installed now reads as one plain sentence, and a `codex` that ends at once no longer ends the server.

- Implementation cycle: `Initial`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-004`
- Related code-review / API/E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`
- Code commits on `fix/autobyteus-68-application-open-runtime-status` (not pushed): `eca3f6b7fe`, `1c83ab3471`, `e1d5853cd0`. This handoff and the `IMP-*` evidence are in the commit after them.

## Routing Classification

- Task size: `Medium`
- Architecture risk: `High`
- Design classification reference: `T/design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence: 20 source files (+200 / −597, mostly removal), 30 test files, 6 documents. `requireRunnable` no longer says that the runtime is ready, and an optional field left a shared contract. No kept state, no stored data, no concurrency added.
- Selected route: `Code Review`
- Lightweight implementation self-review for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`. No page needs `HOST_CAPABILITY` issues from the view, and no failed start or turn was found that does not reach the application.

## Reviewed Behavior Implementation Trace

`LC/` = `autobyteus-server-ts/src/application-platform/launch-configuration/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Phone opens without a runtime | `LC/application-launch-configuration-service.ts` (no validator; readiness from the slots' own issues); the phone's reading is unchanged | Done. Timing (AC-001, AC-009) not measured here |
| UC-002 | Desktop Enter does not depend on a runtime | same view; `applicationLaunchReadinessNotice.ts`, `ApplicationLaunchReadinessNotice.vue`, `useApplicationLaunchSetup.ts` | Done. Browser: signed out, no notice, Enter on (IMP-15) |
| UC-003 | List marks from the saved setup | same view | Done (IMP-16). Signed-out row on the phone (AC-011) not exercised |
| UC-004 | Start and turn say what is wrong | `requireRunnableConfiguration` (disk) → existing start paths; `codex-app-server-client.ts`, new `codex-app-server-process-failure.ts` | Done. Signed out, Codex missing, ends at once, model not offered (IMP-07, 08, 10, 12, 19) |
| UC-005 | Sign in, send again, answered | no code: nothing is kept between attempts | Signed-out message proven; **the answer after signing in is not proven** (AC-003) |
| UC-006 | Save and Reset ask no runtime | `upsertOverride` / `removeOverride` → same view; Save's model check unchanged | Done (IMP-08) |
| UC-007 | Start, install, reload ask no runtime | `application-definition-runtime-readiness.ts`: no host issues without a selection | Done (IMP-08, 09). AC-005's exact shape (2 applications, team of 3) is not built |
| UC-008 | Standalone start still refuses | same file: `validate()` per slot with a configuration and no issue, selected applications only | Preserved, by unit test (IMP-04). No real-process signed-out standalone run |
| UC-009 | Running application's page | unchanged | Unchanged |

- Changes stayed within the Scope Guardrail: `Yes`. A single agent's first start got no model check (DEC-003).

## Key Files Or Areas

- View and standalone check: `LC/application-launch-configuration-service.ts`, `…/runtime/application-definition-runtime-readiness.ts`, `…/runtime/create-application-orchestration-services.ts`
- Codex client: `autobyteus-server-ts/src/runtime-management/codex/client/` (`codex-app-server-client.ts`, new `codex-app-server-process-failure.ts`)
- Contract: `autobyteus-application-sdk-contracts/src/{execution-resources,index}.ts` (`cause` removed; `requireRunnable` JSDoc; no version bump)
- Web: the notice (builder and component), `useApplicationLaunchSetup.ts`, `ApplicationLaunchSetupPanel.vue`, `MobileApplicationConfigure.vue`, locales
- Scripted runtimes: `tests/fixtures/agent-runtimes-fake-cli.mjs` has two new states, off unless a test writes them: `codex-unlisted-model` and `grok-session-signed-out`

## Important Assumptions

- AR-011: AC-007's failure carries the runtime's or the run check's own words; AutoByteus adds none.
- The reviewer's two order rules for the Codex client are built: the remembered error is read before the process object, and first requests at `nextTick` and `setImmediate` are tested.

## Known Risks

- The notice now reads "Fix it in one of these ways:" above its single fix. The text is unchanged (it already did so for a saved choice alone).
- The phone's Configure shows the notice without the fix line, as before. AC-010's fix text is shown on the desktop only.
- Windows: a `codex` that exists only as `.cmd` cannot be spawned by Node (already so) and would now read "isn't installed". Not verified on Windows.
- Exit 127 for another reason also reads "isn't installed" (the design's accepted risk).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: behavior change with removal
- Reviewed root-cause classification: a pre-check that repeats what the start does, placed in a view that needs only the disk
- Reviewed refactor decision: `No Refactor Needed` (the removal is the repair)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`: `evaluateApplicationReadiness`, `cause` and its type, `missing` and `ApplicationMissingCredential`, `ApplicationRuntimeSignInFix.vue`, `adoptCheckedLaunchView`, the setup composable's `checkAgain` / `checking` / `checkFailed`, 30 unread locale keys in each language, and `useAgentRuntimes().signIn` / `cancelSignIn` (not in the design's file list; their only caller was the removed component).
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None`
- Source size guardrails: `Yes`. Largest changed source file is 446 non-empty lines (SDK `index.ts`); the Codex client went from 490 to 408. No file changed by more than 220 lines.

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Persisted Data / State Transition Decision")
- Implementation follows it: `Yes`. Nothing stored is read or written differently.

## Environment Or Dependency Notes

- Node 22. Web tests need `nuxi prepare` once and the rebuilt contract packages.
- `test:integration:prepare` leaves untracked `dist/` folders; the three it added were removed. `autobyteus-application-backend-sdk/dist/` and `…-sdk-contracts/dist/` remain untracked and must not be committed.
- `origin/personal` is 10 commits past the base `aae0b37b50`. Not merged: no file was changed on both sides and a trial merge is clean.

## Test Impact Plan

The design named the tests that hold today's rule. The search below was finished during the change; it and the runs added two: the architecture boundary count and a stale comment in the key-problem test.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `app-config` | launch settings, setup without a default runtime, web setup probe assert the old refusal | 3, 7, 10 |
| `app-runtime` | configuration service, readiness, validator, guard, adapter, contract type | 3, 5 |
| `app-pages` | notice, setup panel, setup utilities, reload repair, key problem | 3, 5 |
| `codex-runtime` | the client's end and spawn errors | — |
| `phone` | Configure and the phone's application cases | 3 |
| `agent-runtimes-page` | RA-01/02 assert the old refusal; the composable lost two members; the page reads Codex through the client | 3, 7, 10 |
| `runtime-availability` | Codex availability and sign-in are read through the client | 7, 10 |
| `others` | the architecture test counts application Vue files | 3 |
| `projects`, `run-settings`, `updates`, `llm-providers` | built on the scripted runtimes, which got two states | 7 |

Unaffected areas:

- Code untouched and no test reads application readiness, `cause` or the changed Codex texts (the only failure text that changes is "not installed"): `claude-runtime`, `antigravity-runtime`, `grok-runtime`, `acp-runtime`, `deepseek-runtime`, `autobyteus-runtime`, `agent-runs`, `streaming`, `run-history`, `run-list`, `teams`, `orgs`, `collaboration`
- The composition change is inside the application platform; server startup order and migrations are unchanged: `server-lifecycle`, `migrations`, `nodes`, `remote-collaboration`
- Nothing they build on changed: all remaining groups

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `cause`, `HOST_CAPABILITY`, `requireRunnable`, `HOST_REQUIREMENT_MISSING`, `APPLICATION_SETUP_REQUIRED` | `git grep -lE` over test files | application-platform unit, REST execution-resource unit, launch-settings / key-problem / update-skill-folders e2e, context-capabilities and Brief Studio integration, web notice / panel / gate / phone specs; other hits use the words for normal runs |
| `ApplicationRuntimeSignInFix`, `adoptCheckedLaunchView`, `checkAgain`, `signIn` / `cancelSignIn`, setup fixtures | `git grep -nE` | their two specs, `applicationSetupFixtures.ts`, the architecture boundary test |
| `describeCodexAppServerSpawnFailure`, "process closed unexpectedly", "client is not started", "process error" | `git grep -lE` | client, client-manager, lost-process unit tests; reload-repair e2e |
| `agent-runtimes-fake-cli` | `git grep -lE` | the groups of kind 7 above |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| server unit `application-platform/*` (configuration service, readiness, validator, guard, adapter, lifecycle), `application-orchestration/application-picked-model-save` | `app-runtime` | Needs Update | REQ-001, 003, 008 | no runtime asked by the view; `cause` / `missing` gone; standalone still checks |
| `codex-app-server-client.test.ts` | `codex-runtime` | Needs Update | REQ-005 | the describe function moved |
| `codex-app-server-client-absent-program.test.ts` | `codex-runtime` | Add | REQ-005, 006, AC-006 | real processes; failed 4 of 4 on the base client |
| `application-model-no-longer-offered-built-server.e2e` | `app-runtime` | Add | AC-007 | single agent's first message; team start refusal |
| `application-launch-settings.e2e` (LS-06) | `app-config` | Needs Update | AC-003 part | now the error after the start, not a refusal before it |
| `application-setup-without-default-runtime-{startup,import}.e2e` and their helper | `app-config` | Needs Update | REQ-001 | assert that no runtime program is started |
| `application-import-codex-launch.e2e` (IC-02), `application-reload-repair.e2e` (RE-03) | `app-config`, `app-pages` | Needs Update | REQ-001 | `RUNNABLE` |
| `agent-runtimes-running-agents.e2e` (RA-01/02) | `agent-runtimes-page` | Needs Update | REQ-001 | runnable while signed out |
| `application-agent-key-problem.e2e` | `app-pages` | Needs Update | — | comment only |
| `application-framework-boundaries.test.ts` | `others` | Needs Update | REQ-007 | one Vue file fewer |
| web notice builder spec, notice component spec, panel `notRunnable` spec | `app-pages` | Replace | AC-010 | around a saved choice; kept: once per slot, no identifiers, "on {node}", Chinese |
| web `MobileApplicationConfigure.spec.ts` | `phone` | Needs Update | AC-004 | no fix line or button |
| web `ApplicationRuntimeSignInFix.spec.ts` | `app-pages` | Stale / Remove | REQ-007 | it proved the sign-in button, which is gone; signing in stays on Settings, whose tests are unchanged |
| web `applicationLaunchProfile.adoptCheckedLaunchView.spec.ts` | `app-pages` | Stale / Remove | REQ-007 | it proved that "Check again" keeps drafts; "Check again" is gone |
| web setup probe (S01, S05, new S06) | `app-config` | Needs Update | AC-004, AC-010 | no runtime notice; saved-choice notice |
| phone cases MSP-781-1/-3, MSP-86-1 | `phone` | Needs Update | AC-004 | "not set up" now comes from an unreadable saved choice |
| client-manager, lost-process, update-skill-folders, context-capabilities, gate and phone-screen specs | various | Still Valid | — | run and passed (IMP-03, 06, 11, 13) |
| tests of the `projects`, `run-settings`, `updates`, `llm-providers`, `runtime-availability` groups that use the scripted runtimes | various | Still Valid | — | the new states are off unless written; the e2e and probes among them were not run |

- Selected to run: IMP-01 to IMP-19

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `app-config` | 15 → 15 | Still one feature | same files, application configuration and launch |
| `app-runtime` | 116 → 117 | Still one feature | the added file is what an application's agent does at a start |
| `app-pages` | 84 → 82 | Still one feature | two specs of removed behaviour gone |
| `codex-runtime` | 57 → 58 | Still one feature | the added file is the app-server client |
| `phone` | 108 → 108 | Still one feature | same files |
| `agent-runtimes-page` | 11 → 11 | Still one feature | same files |
| `others` | 58 → 58 | Still one feature | one count changed |

`pnpm check:test-catalog`: OK (IMP-17).

## Checks Run

Environment E1: Linux, Node 22.23, `env -i`, scratch `HOME` and `TMPDIR`, no provider keys, scripted runtimes only. "`eca3f6b7fe` (pre)" = run on the uncommitted tree that became `eca3f6b7fe`, same source and tests. Full commands head each evidence file.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | new client test against the base client | base client | E1 | Codex client on the base | AC-006 | `Fail` (expected) | `E/IMP-01-client-on-base.log` | `4 failed (4)`, `write EPIPE` |
| IMP-02 | vitest: Codex client folder, tracked imports | `1c83ab3471` | E1 | Codex client | AC-006 | `Pass` | `E/IMP-02-codex-unit.log` | `59 passed (59)` |
| IMP-03 | vitest: application unit folders | `eca3f6b7fe` (pre) | E1 | application platform, orchestration, standalone host, REST | UC-006–008 | `Pass` after rerun | `E/IMP-03-application-unit.log` | `551 passed (553)`, then `27 passed (27)` |
| IMP-04 | vitest: `tests/architecture`, Codex, application-platform | `eca3f6b7fe` (pre) | E1 | boundaries, platform | UC-008, AC-008 | `Pass` after rerun | `E/IMP-04-architecture-platform.log` | `302 passed (304)`, then `28 passed (28)` |
| IMP-05 | server typecheck | `1c83ab3471` | E1 | server source and tests | — | `Pass` | `E/IMP-05-typecheck.log` | `production errors: 0; … (baseline 712 in 242 files)` |
| IMP-06 | vitest: application integration, application-backend and Codex backend unit | `1c83ab3471` | E1 | built applications, backends | UC-004 | `Pass` | `E/IMP-06-integration.log` | `545 passed (545)` |
| IMP-07 | e2e model no longer offered | `eca3f6b7fe` (pre) | E1, built server | start and turn | AC-007 | `Pass` | `E/IMP-07-e2e-model-not-offered.log` | `2 passed (2)` |
| IMP-08 | e2e setup without default runtime | `eca3f6b7fe` (pre) | E1, built server | view, save, import, signed-out member | AC-005 part, REQ-001 | `Pass` | `E/IMP-08-e2e-setup-without-default.log` | `8 passed (8)` |
| IMP-09 | e2e import Codex, reload repair, running agents | `eca3f6b7fe` (pre) | E1, built server | view after import and reload | REQ-001 | `Pass` | `E/IMP-09-e2e-import-reload-runtimes.log` | `13 passed (13)` |
| IMP-10 | e2e launch settings | `eca3f6b7fe` (pre) | E1, built server | launches, signed-out AGY and Grok | UC-004 | `Pass` | `E/IMP-10-e2e-launch-settings.log` | `6 passed (6)` |
| IMP-11 | e2e key problem, update skill folders | `e1d5853cd0` | E1 | `requireRunnable` users | UC-004 | `Pass` | `E/IMP-11-e2e-app-pages.log` | `4 passed (4)`, `2 passed (2)` |
| IMP-12 | ticket probe: Codex missing / not installed | `eca3f6b7fe` (pre) | E1, built server | agent and team start | REQ-005 | `Pass` | `E/IMP-12-start-without-codex.log` | `"detail": "Codex App Server isn't installed on this node. …"` |
| IMP-13 | web unit, changed folders | `eca3f6b7fe` (pre) | E1 | notice, panel, phone, composables | AC-010 | `Pass` after rerun | `E/IMP-13-web-unit.log` | `404 passed (405)`, then `11 passed (11)` |
| IMP-14 | web typecheck, boundary and localization guards | `eca3f6b7fe` (pre) | E1 | web | — | `Pass` | `E/IMP-14-web-typecheck-guards.log` | `production errors: 0` |
| IMP-15 | web setup probe in Chrome | `eca3f6b7fe` (pre) | E1, built server | desktop setup page | AC-004, AC-010 | `Pass` | `E/IMP-15-web-setup-probe.log`, `E/IMP-15-*.png` | S01–S06 `Pass` |
| IMP-16 | phone probe, three cases | `eca3f6b7fe` (pre) | E1, built server and phone build | phone list, opening, Configure | AC-004 | `Pass` | `E/IMP-16-phone-probe.log`, `E/IMP-16-*.png` | `mobile-shell probe: Pass` |
| IMP-17 | gates, and the unused-code check of server and web | `1c83ab3471`, web `e1d5853cd0` | E1 | repository | — | `Pass` | `E/IMP-17-gates.log` | module cycles `no new reciprocal folder pair`; unused check: 0 in changed files |
| IMP-18 | vitest: runtime-management, llm-management, available runtimes | `e1d5853cd0` | E1 | readers of the Codex client | — | `Pass` | `E/IMP-18-runtime-unit.log` | `705 passed (705)` |
| IMP-19 | ticket probe `codex-exits-at-once.mjs` | `e1d5853cd0` | E1, built server | Codex client, real process | AC-006 | `Pass` | `E/IMP-19-codex-exits-at-once.log` | three `refused:` lines, `exit code 0` |

`1c83ab3471` changes one expression (the runtime kind written as its literal, to avoid a new folder cycle) with the same sentence; the pre-`eca3f6b7fe` e2e and probe results were not repeated for it.

- Base merged this round: `No`
- Not run:
  - AC-001, AC-002, AC-009: the timing before and after on phone and desktop (`T/probes/open-timing.mts`).
  - AC-003: after signing in, the same conversation answers; the screenshot of the chat and the agents area.
  - AC-005 in its exact shape (2 applications × team of 3).
  - AC-006's server test (20 starts, then the server answers). The client test makes 27 starts with 127.
  - AC-011: a signed-out runtime's row on the phone.
  - Real runtimes (the ticket probes' Codex and Claude cases), Windows, the whole `test:unit` and web unit suites, the other web probes and the rest of the picked groups' e2e.

## Frontend Rendered-Result Check

- Affected surfaces: the application page and Configure panel (notice, Enter), the phone's list, not-set-up screen and Configure.
- References: requirements "UI, Interaction, And Experience Requirements" (removal only, no new text); design spec file table.
- Existing design reviewed: the notice component itself and its two hosts; no new component or style.
- Rendered surface: built server with the web app in Chrome (`TESTING.md` probes), and the built phone client.
- Inspected: signed out (Codex, Antigravity, Grok) no notice and Enter on; unreadable saved choice in English and Chinese with Reset opening Enter; phone not-set-up screen, Configure with the notice, saving a model opens the application.
- Found and corrected: nothing visual. Observed: the two points under Known Risks.
- Checks: IMP-15, IMP-16. Not verified: the phone in Chinese with this notice, keyboard and screen-reader behaviour of the notice (no control is left in it).

## Downstream Coverage Hints / Suggested Scenarios

- A runtime that never answers (`T/probes/slow-codex.mjs`): tap on the phone and Enter on the desktop, against the base. This is the user's own case.
- Signed out, open, send, sign in under Settings → Agent Runtimes, send again in the same conversation: the normal way a person meets this.
- A node without Codex: start from an application, read the sentence where the application shows it.

## API / E2E / Executable Coverage Investigation And Execution Still Required

The items under "Not run", and API/E2E's own pick of groups.
