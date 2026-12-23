# API/E2E Coverage Investigation

`T/` is this ticket's folder, `W/` is `autobyteus-web/`, `S/` is `autobyteus-server-ts/`.

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md` (SR-002, Approved)
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md`
- Design Spec: `T/design-spec.md`
- Supplemental Task Artifacts: `T/solution-handoff.md`, `T/evidence/claude-status-with-inherited-key.{mjs,txt}`, `T/follow-ups.md`
- Design Review Report: `N/A — not applicable`
- Architecture Review Revision Record: `N/A — not applicable`
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md` (IR-001)
- Code Review Report / Revision Record: `N/A — not applicable` (direct route)
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `T/api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` (on completion)
- Current Investigation Round: 1
- Trigger: `/implementation_engineer`, IR-001, direct route (Small, Low); commit `2960ad6cf8`
- Prior Investigation Reviewed: none
- Release to carry to delivery: DEC-001 / SR-002, a new **beta** after the merge into `personal`; no stable

## Current Requirement And Design Basis

Claude's sign-in check (`claude auth status --json`) is started with the environment Claude's agents get
(`buildClaudeSignInSpawnEnvironment`, DD-1), so an API key in the node's settings no longer reaches it. With a key and a
sign-in the account shows its email (AC-001); with a key and no sign-in it is signed out (AC-002); without a key, and
with a login token, nothing changes (AC-003). Preserved: relayed nodes and added accounts; no running agent is stopped
when the email is first learned. No web code changes.

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001, UC-002
- Real-use scenarios added from investigating the implemented behavior (case IDs in Planned Cases): signing in from the page after seeing "signed out" (API-04, under UC-002)
- Scenarios that fit no listed use case: `None`
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 sign-in and a key in the node's settings | `Changed` (broken before) | E-05, E-07 | prove the email on the phone and the desktop |
| UC-002 key, no sign-in | `Changed` | E-05 | prove "signed out" on both, and that signing in then works |
| Login token, no key | `Passing through` | requirements, Preserved | unchanged result |
| Relayed node; node set to run Claude on an API key | `Passing through` | `agent-runtime-sign-in-reader.ts:52` answers from the relay before the strategy is called | the changed line is not reached; no new case |
| Added Claude accounts | `Passing through` | `account.build` already drops keys for them | unchanged |
| First identity learned while runs exist | `Passing through` | `runtime-accounts.ts:111`: runs are outdated only when an earlier identity existed | unchanged code; existing unit tests (IMP-04) |

Wording found: AC-001 says email **and organization** are shown. By the existing rule (498 REQ-002,
`agentRuntimesPresentation.ts:66-68`) a screen shows the organization only where two accounts share an email. The design
keeps the screens as they are, so: email on screen, organization in the node's list. Not a reroute.

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | environment of one vendor command | unit, e2e with stand-ins (IMP-04, IMP-08) | stand-ins copy the real CLI's answer | real CLI, isolated |
| API / transport / contract | No | same fields, other values | GraphQL e2e | — | — |
| Frontend component / state | No | — | component specs | — | — |
| Browser integration / user journey | Yes (values shown) | built phone page, desktop page | none ran (implementation left it to this stage) | the reported screen itself | browser |
| Authentication / session / permissions | Yes | which sign-in is reported | unit cases | real CLI with key / token | real CLI, isolated |
| Desktop renderer / web-equivalent UI | Yes (values shown) | Agent Runtimes page | — | same | browser |
| Desktop shell / Electron-specific integration | No | — | — | — | — |
| Process / lifecycle | No | — | — | — | — |
| Persisted-data transition | No | nothing stored changes shape | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | Claude Code CLI 2.1.354 | E-05 (designer's run) | built node with the real CLI; its answer for a login token never observed | real CLI, isolated |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-email-unknown-923`, `codex/claude-email-unknown-923`
- Project type and runtime stack: pnpm workspace; Node 22 server, Nuxt web and phone page
- Project testing guideline: `TESTING.md`, `TEST-CATALOG.md`
- Conflicting, missing, or unclear project instructions: none found
- Changed build-input paths: `None` (server source, tests and a module document; the new import stays inside the server package)
- Required secrets: `N/A` (made-up key)

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | project testing rules | `env -i` with temp HOME; one heavy run at a time, none above load 20; module cycles `--ticket` at API/E2E |
| `AGENTS.md` | repository rules | no `.env` or environment keys |
| handoff | ticket constraints | public repository; do not open the user's settings or keys, change his accounts, or touch his running app |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Test node | `S/` | `node dist/app.js` with own data dir and port | temp HOME; settings file holds `ANTHROPIC_API_KEY=synthetic-not-a-key` | `/rest/health` | SIGTERM, temp root removed |
| Phone page | `W/` | `pnpm build:mobile-web`, served by the node at `/mobile` | heavy | page loads | build output ignored by Git |
| Desktop page | `W/` | `pnpm dev` pointed at the test node | heavy | HTTP 200 | process group stopped |
| Claude | — | stand-in `agent-runtimes-fake-cli.mjs`; installed `claude` 2.1.354 behind a wrapper | wrapper: fresh `CLAUDE_CONFIG_DIR`, network blocked by a dead proxy, updater off | `claude --version` | temp folders removed |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Claude sign-in | stand-in state file; `@example.invalid` addresses | no real account | removed |
| API key, login token | made-up strings | never a real value | removed |
| Real CLI config | empty folder per run | its sign-in item is named after the folder, so the user's is never looked up; settings come from that folder | removed |

## Independent Group Pick

The handoff arrived with the request and I read its Test Impact Plan before picking, so this pick is not blind.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `runtime-management` | the changed code | 10 |
| `app-config` | launch readiness reads the same reader | 10 |
| every `*-runtime` group | named by the catalog for a readiness change | 10 |
| `others` | every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `runtime-management` | Both | reuse IMP-04 and IMP-08 |
| `app-config` | Both | reuse IMP-05, IMP-08 |
| `*-runtime` | Both | not run: no test of these drives the sign-in check or uses the changed helpers (search in the handoff, rechecked with `git grep`) |
| `others` | Both | rerun the server folder on `2960ad6cf8` (the source changed after IMP-06) |
| `app-pages`, `updates`, `run-history`, `projects`, `llm-providers`, `phone`, `run-settings` | Implementation only | they share the stand-in CLI. Its new branch answers only when `ANTHROPIC_API_KEY` reaches `auth status`, and after the fix the one caller of that command drops it, so these tests cannot reach it. Server ones reused (IMP-05); web probes not run |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `S/tests/unit/runtime-management/agent-runtimes/agent-runtime-strategies.test.ts` | key with and without sign-in; login token; JSON and text answers | AC-001…003 | `Still Valid` (new cases) | IMP-01 red, IMP-08 | keep |
| `S/tests/e2e/runtime/runtime-management/claude-sign-in-with-inherited-api-key.e2e.test.ts` | key in the node's settings file to the account list | AC-001, AC-002 | `Still Valid` (new) | IMP-02 red, IMP-04, IMP-08 | keep |
| `S/tests/e2e/runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts` | account states without a key | AC-003 | `Still Valid` | IMP-04 | keep |
| `W/tests/e2e/runtime-management/agent-runtimes-settings-probe.mjs`, `W/tests/e2e/phone/mobile-accounts-902-cases.mjs` | the two screens with stand-in accounts | — | `Out Of Scope` | screens unchanged, new branch unreachable | none |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, UC-002; AC-001…003 | `No user sequence` | server unit, integration, e2e | Reused | IMP-04, IMP-05, IMP-08 | the only source change after IMP-04 removes unreachable branches, and IMP-08 reran what exercises that file |
| API-02 | AC-002, AC-003 | `No user sequence` | installed Claude 2.1.354 | Temporary Probe | `claude auth status --json` in an empty config folder, network blocked: no key; made-up key; made-up login token; both. Booleans only | a measurement of the vendor program; not durable: needs the vendor's CLI |
| API-03 | UC-001; AC-001 | `UC-001, as written` | built node, built phone page, desktop page | Journey | settings file holds a made-up key, Claude signed in; open Accounts on the phone and Agent Runtimes on the desktop. Then the same with the check as on the base | the reported screen. Not durable: the screens are unchanged and the node's path has a durable e2e |
| API-04 | UC-002; AC-002, AC-001 | `Passed` | the same, sign-in included | Journey | no sign-in: both screens say not signed in; on the desktop press Sign in and finish; both show the email | the new "signed out" must lead to a working sign-in |
| API-05 | UC-002; AC-002 | `UC-002, as written` | built node with the installed Claude, phone page | Journey | settings file holds a made-up key, empty Claude config; open Accounts. With the check as on the base, then as fixed | the vendor program itself instead of the stand-in |
| API-06 | — | `No user sequence` | repository gates | Existing Test | server `others` folder; `check:module-cycles --ticket`; hygiene, licensing, test catalog, diff check, secret gate | required at this stage, and the source changed after IMP-06 |
| API-07 | UC-002; AC-002 | `No user sequence` | installed Claude 2.1.354 | Temporary Probe | added during the run: `claude auth login` in an empty config folder, sandboxed (no browser, no network), with and without a made-up key; does the sign-in start the same way? Not completed | the fix makes Sign in appear for a user with a key, and the sign-in command still gets the key |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| API-04 | The node has a key and no Claude sign-in; the user opens Agent Runtimes, sees Claude not signed in, presses Sign in, finishes Claude's login, looks at the account | The user of UC-002, looking why his Claude agents do not start; Sign in is what the page offers him | 0 | Claude's login is the stand-in's prompt, answered by the test; a real one is a browser round trip. Nothing is held or timed | `Passed` | — |

## Durable Coverage To Add

None. The node path has the new unit and e2e cases; the screens do not change.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Desktop framework: Electron
- Web-equivalent behavior: the Agent Runtimes page shows the node's account list
- Shell-specific or lifecycle behavior: none changed
- Approach: the page in a browser against a test node; no packaged app
- The user's running application and `~/.autobyteus` are not touched

## Live Environment And Fixture Plan

- Order: build server and phone page; start the node; start the desktop page; pair a headless phone
- Evidence: the text of each screen's Claude lines and the node's list, as text files. No screenshot is committed (public repository)
- Owned processes and temporary state: the node, the dev server, headless browsers, one temp root

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| The user's own email showing on his own phone | his account and key are not opened | low: E-05 showed the email through the agents' environment with his sign-in on the same CLI version | Yes | he sees it after installing the beta |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None | | | |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: load at the start was 35; builds wait until it is under 20 or the light work is done.
