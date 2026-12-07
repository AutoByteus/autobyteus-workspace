# API/E2E Coverage Investigation

The plan. Results, confidence and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-010)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-010)
- Design Spec: `design-spec.md` (SR-010, § SR-010 Addition)
- Supplemental Task Artifacts: `follow-ups.md` (FU-001..FU-014); autobyteus-36's `tickets/done/lead-radar-application/evidence/api-e2e/API-24-round3-no-codex-login-quarantine.log` and its FU-008
- Design Review Report: `N/A — not applicable` (the report in the folder is of the retired SR-004 design)
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `implementation-handoff.md`
- Implementation Revision Record: `implementation-revision-record.md` (IR-004)
- Code Review Report / Revision Record: `code-review-report.md` (CRR-003, failure origin of API-REV-001: CR-004 = F1, CR-005 = F2, CR-006 = F3). No source review of CR-004..CR-006 was requested: the handoff rule sends Medium / Low straight to API/E2E, although CRR-003 asked for one (reported by the implementation engineer)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002` (written with this round's result)
- Current Investigation Round: 2
- Trigger: `/implementation_engineer`, IR-004 handoff
- Prior Investigation Reviewed: round 1 (API-REV-001, `Fail`: F1, F2, F3)
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

An application whose required slot cannot run for a host reason stays `ACTIVE`: its setup reads and saves, launches are refused (409 `APPLICATION_SETUP_REQUIRED`), and only definition errors quarantine. The application page (autobyteus-732's layout, unchanged) shows one plain notice at the top of Agents with the fixes in order and "Check again", a plain reason under Enter, plain texts for a saved or chosen agent or team that cannot be used, and a part's Save/Cancel row stays in view while it has unsaved changes. SR-010 adds: "Sign in" works on a runtime the node has not checked yet (the node reads that one runtime's installed version first; the page never starts a check); a start that is refused says TXT-SIGNIN-NOT-STARTED with the command; a sign-in that ends without signing in says Studio's "Sign-in didn't finish. Try again."; a stale saved choice gets TXT-FIX-SAVED only; TXT-KEY-PROVIDER reads "a model from {provider}". Commit under test: `7c96d004a1` (code final at `4ae48d0fcd`; no base merged since round 1). `origin/personal` is ahead of the merge base `e787c3a0dd` and is the delivery stage's to integrate.

## Supported Scenarios And Real Usage

- Designer scenarios covered: SCN-001..SCN-008.
- Real-use scenarios added, each with its real trigger:
  - SCN-A1: the user presses "Sign in to Codex App Server" right after the node started (the desktop app starts its server on launch) or on a node whose update checks are off. Trigger: the notice's button. Reason to add: the node accepts a sign-in only for a runtime it has checked (`AgentRuntimeStatusService.requireIdleInstalledRow`), and the page only reads.
  - SCN-A2: the user installs Lead Radar from Studio's application list (the real catalog), not by a local import. Trigger: the list's Install.
  - SCN-A3 (round 2): the user presses the button while the runtime cannot take a sign-in: the node is stopped or restarting, or a Codex update started from Settings → Agent Runtimes is still running. Triggers: Settings' Update button, then the application page's button.
  - SCN-A4 (round 2): the user's own saved team gains a member, so the saved choice is stale but its fields can be edited. Trigger: editing the team in Studio.
- Designer scenarios recorded as contrived: none.

## Changed Behavior Summary

| Behavior ID / Boundary | Change Type | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| BEH-001, BEH-002: host issues no longer quarantine | Changed | design DS-001/002 | Real signed-out Codex at start, import, reload, list install |
| BEH-003: plain notice, reason, Check again | Added | REQ-003..REQ-007 | Real browser on a real node for each fix kind |
| BEH-004: another choice makes it runnable | Preserved, newly reachable | REQ-003 | PUT → RUNNABLE → **launch starts a run** |
| BEH-005, BEH-006: definition errors quarantine; standalone fails fast | Preserved | REQ-002, REQ-009 | Existing tests; one real standalone start |
| BEH-009: Save/Cancel stays in view | Added | SR-009 | Reuse the probe at 1280×800; add narrow widths |
| BEH-010: gone or refused choice in plain words | Changed | REQ-022 | A really deleted shared agent or team, not a rewritten response |
| `ApplicationLaunchIssue.cause` (optional) | Added | design § Data Contract | Real causes from real CLIs; fresh-start build (contract package) |
| SR-010: `AgentRuntimeStatusService.startSignIn` is async with a one-row version read | Changed | design § SR-010 Addition | Real never-checked nodes; the GraphQL mutation on a never-checked server (durable) |
| SR-010: sign-in fix says refused and unfinished; button waits while starting | Changed | AC-006, TXT-SIGNIN-NOT-STARTED | Real refusals (not staged), real declined sign-in, double press during a slow read |
| SR-010: "Choose another" only for capability issues; provider-key wording | Changed | CR-006 | Deleted and changed saved teams; the causes that keep "Choose another" |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | readiness split, causes | unit + e2e with a scripted CLI | what a real signed-out CLI reports | Live API on a built node with the real CLIs |
| API / transport / contract | Yes | `cause` on launch issues | contracts test, e2e | release build of the contract package | fresh-start build, SDK verify |
| Frontend component / state | Yes | panel, notice, editors, gate | component specs with a faked `useAgentRuntimes` and fake node | the real sign-in, real runtime rows | Browser on a real node |
| Browser integration / user journey | Yes | application page | probe with one rewritten GET | the real signed-out and gone-choice states, narrow widths | Browser journeys |
| Authentication / session / permissions | Yes | runtime sign-in from the page | mocks only | whether the button really starts and finishes a sign-in | Real `codex login`, real `claude auth status` |
| Desktop renderer / web-equivalent UI | Yes | same web code | as above | none beyond the browser | Browser |
| Desktop shell / Electron | No | no `electron/` change | — | — | — |
| Process / lifecycle | Yes | startup, catalog transitions | e2e | restart with a deleted saved choice | Built node restart |
| Persisted-data transition | No | nothing stored changes | — | — | — |
| Worker / queue / distributed | No | — | — | — | — |
| External integration | Yes | Codex and Claude CLIs; public application list | scripted CLI | real CLI output | real CLIs, real list |

## Project Execution Discovery

- Assigned task worktree: `/home/autobyteus/workspace/autobyteus-55`
- Project type and runtime stack: pnpm monorepo; Node 22 server (Fastify, GraphQL), Nuxt web, Electron
- Project testing guideline: `TESTING.md` (root); no closer guideline for the changed folders
- Conflicting, missing, or unclear instructions: none
- Changed build-input paths: `autobyteus-application-sdk-contracts/src/execution-resources.ts` (contract and SDK package). `autobyteus-web/package.json` changes only a `test:*` line. → fresh-start build cases API-07, API-08
- Required environment variables or secrets available: `Yes` — Codex and Claude sign-ins on this host (used as TESTING.md § Test-only runtime CLI settings allows), test vault with `provider.anthropic.api-key` only

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` § Cheap gates and whole suites | API/E2E runs the whole server E2E suite once; the phone probe when renderer code the phone bundle includes changed | `pnpm test:e2e` under `env -i` with a resolved temp `HOME` |
| `TESTING.md` § Fresh-start build | contract package changed | fresh clone, frozen install, the release job's steps; SDK `verify` steps |
| `TESTING.md` § Test-only runtime CLI settings | never edit the user's CLI config | temp `CODEX_HOME` + symlink to `auth.json` for a signed-in Codex; a wrapper in front of `claude` |
| `TESTING.md` § Browser probes | probe-owned node, Nuxt dev, Chromium | owner credential via `fixtures/probe-node-access.mjs` |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built node | `autobyteus-server-ts` | `node dist/app.js --port <free> --data-dir <own>` | own data root, db, `HOME`, `CODEX_HOME` | `GET /rest/health` | kill own process group |
| Studio web | `autobyteus-web` | `pnpm dev --port <free>` with `BACKEND_NODE_BASE_URL` | one at a time | `GET /applications` 200 | kill own process group |
| Chromium | — | `playwright-core`, `/usr/bin/chromium`, headless | — | — | `browser.close()` |
| Codex CLI 0.172.0 | — | real CLI, signed out through an empty `CODEX_HOME` | `codex login` listens on 127.0.0.1:1455 (free before the run) | `account/read` | login process ends or is cancelled |
| Claude CLI 2.1.335 | — | wrapper: signed-out temp config, or the user's own login | only `--version`, `auth status` and model listing | `auth status --json` | none |
| Scripted model (native runtime) | — | OpenAI-compatible loopback server announced as LM Studio (ASM-001) | no provider spend | `/v1/models` | close server |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Lead Radar 1.0.0 | public application list (real install) or the v1.0.0 release asset | public package | removed with the data root |
| Brief Studio, Socratic | bundled / importable packages of this worktree | — | removed with the data root |
| Shared team to delete | GraphQL create / delete | own node | removed with the data root |
| Codex sign-in | symlink to the user's `auth.json` in a temp `CODEX_HOME` | file never read, copied or printed | symlink removed |
| Claude sign-in | wrapper runs the real CLI with the user's own config | read-only commands; no run | none |
| Tavily key | a dummy value | never a real key | removed with the data root |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| server `tests/e2e/runtime/application-setup-without-default-runtime-{startup,import}.e2e.test.ts` + helper | signed-out default: available, causes, launch refused, other choice runnable, reset, sign-in | AC-001..AC-004, AC-007 | `Needs Update` | no case launches **after** the switch, although AC-003 names "PUT → RUNNABLE → launch" | add the launch case (API-05) |
| server `application-reload-repair.e2e.test.ts` | reload, repair, definition error quarantines | AC-002, AC-010 | `Still Valid` | diff read | whole suite |
| server `application-import-codex-launch.e2e.test.ts` | IC-01..IC-03 | AC-013 | `Still Valid` | read | whole suite |
| server unit tests of readiness, validator, guard, adapter | causes and scope split | AC-008, AC-010, AC-011 | `Still Valid` | IMP-42 | reuse |
| web specs (notice util, notice view, sign-in fix, panel, team editor, gate, adoption, settings) | TXT texts and states with a faked sign-in and fake node | AC-004..AC-008, AC-023, AC-028..AC-030 | `Still Valid` for what they assert; **no case for a sign-in that does not finish**, and the faked `useAgentRuntimes` cannot show the node refusing a sign-in | read | IMP-39 reused; real checks API-10..API-12 |
| web probe `application-setup-without-default-runtime-probe.mjs` | page journeys with one rewritten GET | AC-003, 005, 012, 021, 023, 028, 031 | `Still Valid` | IMP-32 | reuse |
| (none) | a deleted saved shared team does not quarantine, at reload and restart, and Reset works | REQ-001, AC-028, SCN-007 | `Add Durable Coverage` | only unit tests with fakes | API-05 |
| server `tests/e2e/runtime/agent-runtimes-graphql.e2e.test.ts` | check, update, sign-in, cancel, time-out, refusals through GraphQL | AC-006 | `Still Valid`; every sign-in in it follows a check, so it cannot show the F2 state | read | rerun (API-22); add a never-checked file |
| server unit `agent-runtime-status-service.test.ts` | SR-010 read, refusals | AC-006 | `Still Valid` | IMP-46 | reuse |
| web `ApplicationRuntimeSignInFix.spec.ts`, notice builder spec | refused, unfinished, stale-choice fixes, with a faked `useAgentRuntimes` | AC-006, AC-008 | `Still Valid` for what they assert; the fake cannot show what a real refusal does | IMP-50 | reuse; real refusals in API-21 |

## Planned Cases

Round 2 plan. Prior failures first (API-11, API-12, API-16). The delta since round 1 is nine files: the runtime status service, the sign-in fix, the notice builder, two locale files, and their tests.

| Case ID | Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-11 | AC-006, SCN-004 | sign-in that does not finish | `Journey` (rerun first) | decline in the browser → Studio's failure text and the button; reload; zh-CN; try again → completes | F1 |
| API-12 | AC-006, SCN-A1 | button before any runtime check | `Journey` (rerun first) | just started; update checks off; slow version read with a double press; the node's other rows untouched | F2 |
| API-16 | AC-028, AC-008, SCN-007, SCN-A4 | stale saved choice | `Journey` (rerun first) | deleted team: one fix, both ways back; a team that gained a member | F3 |
| API-21 | AC-006 (SR-010 refused) | a start the node cannot take | `Journey` (new) | Codex update running; node stopped → TXT-SIGNIN-NOT-STARTED + command; the next press works | implementation staged this state by rewriting the answer |
| API-22 | AC-006 | server E2E, real studio server over GraphQL | `Durable` (new) | sign-in on a never-checked server; unfinished then completed; not installed; existing runtime suites; negative control; typecheck | nothing durable reaches F2's state through the API |
| API-09 | AC-002, AC-003, AC-005, AC-009, AC-023 | Lead Radar 1.0.0, real signed-out Codex | `Journey` (rerun) | as round 1 | its page shows the changed notice and fix |
| API-10 | AC-006 | real Codex sign-in | `Journey` (rerun) | Cancel; completion → notice gone | sign-in start and template changed |
| API-13 | AC-006 | node that cannot open a browser | `Journey` (rerun) | as round 1 | template changed |
| API-14 | AC-007, AC-029 | real Claude | `Journey` (rerun) | as round 1 | the command line's template changed |
| API-15 | AC-008 | other causes | `Journey` (rerun) | as round 1 | provider wording; "Choose another" filter |
| API-17 | AC-030 | Configure panel | `Journey` (rerun) | as round 1 | it renders the changed fix |
| API-18 | REQ-004, REQ-023, AC-012, AC-031 | narrow widths | `Temporary Probe` (rerun) | as round 1, plus the unfinished and refused lines | new lines in the notice |
| API-01 | AC-008, AC-010, AC-011, AC-013 | server unit, typecheck, architecture | `Reused` | IMP-46, IMP-48, IMP-49; IMP-23, IMP-24, IMP-42, IMP-43 stand | the changed service is covered by the newer runs; readiness untouched |
| API-02 | AC-004..AC-008, AC-012, AC-013, AC-023, AC-028..AC-030 | web specs, typecheck, guards, mutants | `Reused` | IMP-50..IMP-53; IMP-21, IMP-30, IMP-39..IMP-41 stand | newer runs on the changed files |
| API-03 | AC-001, AC-002 | red on the base and under mutation | `Reused` | IMP-29, IMP-31 | readiness untouched |
| API-04 | AC-003, AC-005, AC-012, AC-021, AC-023, AC-028, AC-031 | browser probe | `Reused` | IMP-55 (on `4ae48d0fcd`) | newer run |
| API-05 | AC-003, AC-028, REQ-001 | server E2E, setup and launch | `Reused` | round 1 | the delta touches no readiness or setup code |
| API-06 | AC-013, all server | whole server E2E suite | `Reused` | round 1 | `TESTING.md`: once per ticket; the delta reaches the runtime suites only (API-22) |
| API-07, API-08 | — (build) | desktop and SDK jobs from a fresh clone | `Reused` | round 1 (`3322f07d68`) | no build input and no new cross-package import since |
| API-19 | AC-011 | standalone host | `Reused` | round 1 | startup and readiness untouched |
| API-20 | — | phone bundle | `Reused` | round 1 | the phone offers no application page; the delta is application components and their texts |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-05 | `tests/e2e/runtime/application-setup-without-default-runtime-startup.e2e.test.ts` (SU-04) | AC-003's launch after the switch |
| API-05 | `tests/e2e/runtime/application-setup-without-default-runtime-import.e2e.test.ts` (SI-04) | a deleted saved team never quarantines and Reset works (real configuration service) |
| API-22 | `tests/e2e/runtime/agent-runtimes-sign-in-before-check.e2e.test.ts` (round 2) | AC-006: the mutation on a server that has checked nothing; a separate server, because the existing file checks first |

## Durable Coverage To Update / Remove

None beyond the additions. No test became untrue (the implementation updated the ones that asserted the old quarantine).

## Desktop Application Validation Plan

- Desktop framework: Electron; no shell code changed.
- Web-equivalent behavior: the whole change. Validated in Chromium against a built node.
- Shell-specific behavior: none changed.
- No running AutoByteus is touched: own ports, data roots, `HOME`.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Completing the OpenAI consent page in a browser | needs the user typing their account; the CLI's result (a written `auth.json`, process exit) is reproduced | the vendor's page itself | No (vendor behavior, unchanged) | none |
| DeepSeek Harness key missing on a real node | `dsh` not installed here | covered by unit and component tests | No | none |
| Packaged Electron window | no shell change | none material | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None before execution | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes` (rounds 1 and 2)
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Notes: execution discovery, environment and data above are unchanged in round 2. Round-2 evidence files carry `-r2` so the round-1 failure evidence that CRR-003 cites stays as it was.
