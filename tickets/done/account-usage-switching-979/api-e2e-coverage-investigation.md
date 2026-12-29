# API/E2E Coverage Investigation

`T/` is this ticket's folder, `S/` is `autobyteus-server-ts/`, `E/` is `T/evidence/`,
`BY-AGENT` is `S/tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent.e2e.test.ts`.

## Investigation Meta

- Requirements Doc: `T/requirements-doc.md` (Approved, SR-009 package; content SR-005)
- Investigation Notes: `T/investigation-notes.md`
- Solution Revision Record: `T/solution-revision-record.md`
- Design Spec: `T/design-spec.md` (SR-009)
- Supplemental Task Artifacts: `E/terms-2026-12-27.md`, `E/claude-two-accounts-2026-12-27.txt`, `E/claude-usage-of-one-account.mjs`, `T/follow-ups.md`
- Design Review Report: `T/design-review-report.md`
- Architecture Review Revision Record: `T/architecture-review-revision-record.md` (ARCH-REV-003, Pass)
- Implementation Handoff: `T/implementation-handoff.md`
- Implementation Revision Record: `T/implementation-revision-record.md` (IR-002)
- Code Review Report: `T/code-review-report.md` (CRR-002, Pass)
- Code Review Revision Record: `T/code-review-revision-record.md`
- Delivery Revision Record: `N/A`
- API/E2E Revision Record: `T/api-e2e-revision-record.md` (after the first result)
- Current API/E2E Revision ID: `N/A`
- Current Investigation Round: 1
- Trigger: `/code_reviewer`, implementation review round 2 passed, 2026-12-27
- Prior Investigation Reviewed: none
- Latest Authoritative Investigation: this one

## Current Requirement And Design Basis

Branch `codex/account-usage-switching-979` at `832d608a54` (worktree). No source or test file changed after
`7f33774440` (`git diff --name-only 7f33774440 HEAD`: ticket documents only). To prove:

- An agent with both tools gets every account of each account runtime, each with its own limits (REQ-001, 002; AC-001, 002).
- `switch_agent_runtime_account` has the page Switch's effects, also on a server whose page was never opened (REQ-003; AC-003).
- An agent that switches its own runtime gets the result, finishes its turn (at most 60 s), then is stopped; unfinished work
  (over a minute, background task, failed turn) continues with the notice, otherwise the next message starts it on the new
  account (REQ-005; AC-004, 005). Design: "A message that arrives meanwhile goes to the live run as usual, or waits for the
  stop and starts the run on the new account (E-10)".
- Only on the user's word, refusals in words, others unchanged and no other account read for them (REQ-004, 006, 007;
  AC-006 to 008; QR-001, 002).
- What the user wants, as the request states it: an agent names every account with its limits and switches when asked.
- DEC-006: a failing asking agent needs no further work.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-006.
- Real-use scenarios added from the implemented behavior: E2E-01, 02 (the asking agent is a Team member or an Org's agent;
  design walk claims it, only standalone runs are tested), E2E-03 (a manager whose delegated agent works on the same runtime:
  the Project Task Manager's own way of working), E2E-06 (he sends another message while the agent still answers).
- Scenarios that fit no listed use case: none so far.
- Rejected by the designer as unsupported (not tested): the four of the requirements' "Rejected Or Unclear Scenarios".

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | New | REQ-001, 002 | Built server (reused), real accounts read only, real programs, a real model |
| UC-002 | New | REQ-003, 004 | Built server (reused), real programs, a real model |
| UC-003 | New | REQ-005 | Built server: member kinds, delegated work, one minute, background task, a message meanwhile; real programs |
| UC-004 | New | REQ-006 | Unit per refusal and one on the built server (reused) |
| UC-005 | Passing through | E-04 | Account-switch end-to-end files (reused) |
| UC-006 | Passing through | E-02, E-08 | Existing consumers' tests not yet run (REP-05); no-switch agent (reused) |
| Web typecheck over the server source | Changed boundary | TESTING.md "Both typechecks" | Not in the handoff's checks: run it (REP-01) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Account reading, switch, order of stops | Unit, built-server E2E | Real timer; member kinds | Built server |
| API / transport / contract | Yes | Two agent tools over Agent Tools MCP; native tool | Unit, built-server E2E through MCP | Whether real programs offer, call and pass back the two tools | Real programs behind a fence |
| Frontend component / state | No | No web code | — | — | — |
| Browser integration / user journey | No | No web code; the tool picker lists registered tools | — | The picker's data lists the new tool | GraphQL check (E2E-07) |
| Authentication / session / permissions | Yes | Reading each account's sign-in; an email in two tools' answers | Unit, E2E with stand-ins | What the vendor answers for a second real account | Real accounts, read only |
| Desktop renderer / web-equivalent UI | No | — | — | — | — |
| Desktop shell | No | — | — | — | — |
| Process / lifecycle | Yes | The asking agent is stopped after its turn or 60 s | Unit (controlled clock), E2E | 60 s on a real clock; a queued message at the stop | Built server |
| Persisted-data transition | No | `Not Affected` | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | Vendor programs' tool use and usage requests; a model reading the tool text | Stand-ins | Real programs; a real model | Fenced programs; test vault model |

## Project Execution Discovery

- Assigned task worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/account-usage-switching-979`
- Project type and runtime stack: pnpm monorepo, Node 22.23.1, server `S/` (vitest), web `autobyteus-web/` (Nuxt)
- Project testing guideline path(s): `TESTING.md`, `TEST-CATALOG.md`
- Conflicting, missing, or unclear project instructions: TESTING.md's "start a narrower check above load 20" against the
  user's standing word not to pause for load (shared memory `founder-rule-machine-load`): run one heavy job at a time.
- Changed build-input paths: none (no manifest, lockfile, config, workflow or generation change)
- Required environment variables or secrets: `Yes` for the live model case only (test vault); no other

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | Project | `test:integration:prepare` before server tests; E2E under `env -i`; built server from `pnpm -C S build`; both typechecks; never the user's app or `~/.autobyteus`; test vault for real keys |
| `TEST-CATALOG.md` | Project | Groups and folders; `others` every ticket |
| Request (code review) | Ticket | The user's real accounts are only read, never switched, signed in or out; no email address in committed files or logs; no release |
| `T/design-spec.md` "Guidance For Implementation" | Ticket | Invented `@example.com` addresses in tests; the Agent Runtimes page not opened before a switch |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Built packages and server | worktree root | `test:integration:prepare`, `pnpm -C S build` (`E/API-00-prepare-and-build.log`) | done | exit 0 | Remove the SDK `dist/` folders it creates, at the end |
| Test node with stand-in vendor programs | `S/` | `builtRuntimeAccountsNode` (test helper) | temporary data folder and ports | GraphQL answers | The test disposes it |
| Real vendor programs | `S/` | temporary probe, adapted from 959's | invented accounts, scripted model on loopback, `sandbox-exec` fence (no outside network, the user's sign-ins unreadable) | the fence check in the probe | the probe disposes |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Invented accounts | `agent-runtimes-e2e-harness` | `@example.invalid` addresses | Disposed with the node |
| Live model | Test vault, OpenAI key (Anthropic key is used up until 2027-01-01) | Accounts stay invented; the switch changes only them | Instance removed |
| The two real Claude accounts | Read through the new `readAccounts`, identity writes into a temporary copy of the account list | Vendor read requests only; no `use`, login or logout; emails masked before anything is written | Temporary folder removed; checksum of the real account list before and after |

## Independent Group Pick

Written 2026-12-27 from `requirements-doc.md`, `design-spec.md`, `TEST-CATALOG.md`, the list of changed files and a search
of the tests for changed names, **before** reading the implementation handoff.

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `runtime-management` | The list tool's report by account, the account reads, `useAccount`, the Agent Runtimes page's Switch (passing through) | 10 (readiness) |
| `restart-resume` | The asking agent is stopped last; `LimitStoppedRuns.find` takes who asked | 4 (stop) |
| `agent-tools` | New tool `switch_agent_runtime_account`, changed list tool, both MCP adapters | 2 |
| `mcp-and-tool-lists` | One more registered tool and MCP adapter; tests may pin exact tool lists | 2 |
| `work-journal` | The journal's line for the switch | — |
| `server-lifecycle` | The server composition passes who asked; the tool is registered at start | 9 |
| `others` | Runs on every ticket | — |

Search hits outside these groups (candidates, not whole groups): `llm-providers` (`model-routing-delegation`,
`model-router-tools`), `collaboration` (`delegation-runtime-choice`), `remote-collaboration` (`peer-gateway`,
`remote-delegation-two-server`), `agent-runs` (`usage-limit-switch-built-server`), `agent-definitions`
(`internal-agents`), `phone` (`mobile-accounts-902-cases`, `mobile-delegated-launches-cases`), `deepseek-runtime`
(`deepseek-harness-live`, live).

Not picked: the runtime backend groups (no backend code changed), `teams`, `orgs` (their runs are stopped and continued
through the unchanged root; the account tests in `runtime-management` cover those member kinds), and the rest (no changed
file, name or behavior reaches them).

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `runtime-management`, `agent-tools`, `restart-resume`, `work-journal`, `server-lifecycle`, `others` | Both | Reuse recorded unit and account E2E results; add the built-server cases |
| `mcp-and-tool-lists` | API/E2E only (the plan: opt-in tool, no exposure rule) | Its E2E files that list an agent's tools (REP-05). Difference is real but small: the plan's search found no pinned list there |
| `llm-providers`, `remote-collaboration` | Implementation only as groups; search hits for me | Their named E2E files (REP-05); unit tests reused |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | Implementation only | Unit tests reused (IMP-02). Live suites not run: no backend code changed. Real programs are covered by J-01 to J-04 |
| `app-config` | Implementation only | Reused (IMP-02; the by-runtime view's GraphQL E2E in IMP-04). The service did not change since |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `BY-AGENT` (3 cases, new with the change) | List by account on four runtimes; page-like switch; asking agent finishes; failed turn continued | AC-001, 003 to 006, 008 | Still Valid | Read; IMP-10 | Reuse; add cases |
| `S/tests/e2e/runtime/runtime-management/{runtime-account*,application-account-switch}` | The page's switch and continuations | AC-008 | Still Valid | IMP-10, 69/69 | Reuse |
| `S/tests/unit/available-agent-runtimes/**`, list and switch tool tests, restart and finder tests | Accounts, caps, refusals, order | AC-001, 002, 005 to 008, QR-001 | Still Valid | IMP-02, IMP-09 | Reuse |
| `S/tests/fixtures/agent-runtimes-fake-cli.mjs` | Stand-in programs | — | Needs Update | Antigravity cannot hold a turn and release it | Add `agy-turn` = `held` (E2E-06) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REP-01 | UC-006; TESTING.md gate | No user sequence | Web typecheck | Existing Test | `pnpm -C autobyteus-web typecheck` | Not in the handoff's checks |
| REP-02 | — | No user sequence | Catalog, hygiene, licensing, module cycles, secrets | Existing Test | the project's checks, on the final commit | Gates |
| REP-03 | AC-005 to 008, QR-001 | No user sequence | Unit, typecheck | Reused | IMP-02, IMP-09 | No source or test change since `7f33774440` (IMP-09); IMP-02's later changes ran again in IMP-09 |
| REP-04 | AC-003 to 006, 008 | No user sequence | Built server, account switch files | Reused | IMP-10 (69/69), IMP-04 (rest of the folder) | Same; files run by IMP-04 only do not reach the restart or finder |
| REP-05 | UC-006; AC-008 | No user sequence | Consumers of the reader and of the tool lists, not run as E2E or integration | Existing Test | `vitest run` of model-routing delegation, delegation runtime choice, two-server delegation, usage-limit switch, MCP routes integration, internal agents, tool-list E2E, work-journal E2E | IMP-02 excluded `*.integration.test.ts`; no recorded run of these |
| REP-06 | AC-003 to 006, 008 | No user sequence | Built server, the account-runtime folder | Existing Test | the whole `runtime-management` folder on the final test code | The stand-in program changed |
| REP-07 | UC-003; AC-005 | No user sequence | Built server, Claude asking agent at the limit | Reused | the code reviewer's CRR-002 run | Run on `832d608a54`; DEC-006 |
| E2E-01 | UC-003; AC-004 | Passed | Built server, Team member asks | Durable | a Team member on Codex calls list and switch of Codex; another member works | Member kind not covered |
| E2E-02 | UC-003; AC-004 | Passed | Built server, Org agent asks | Durable | the same with an Org's agent | Member kind not covered |
| E2E-03 | UC-003; AC-003, 004 | Passed | Built server, delegated work | Durable | a manager delegates to an agent on the same runtime, switches while it works; the delegate reports afterwards | His manager's way of working |
| E2E-04 | UC-003; AC-005 | UC-003, as written | Built server, real clock | Durable | the asking agent's turn goes on over 60 s | Only a controlled clock so far |
| E2E-05 | UC-003; AC-005 | UC-003, as written | Built server, background task | Durable | asking agent on Antigravity whose turn ends with a background command running (macOS) | Only unit so far |
| E2E-06 | UC-003; REQ-005 | Passed | Built server, a message while the agent still answers | Durable | asking agent on Antigravity (queues the message); send a second message, then end the turn. Expected: the agent gets it on the new account and it shows once | The design's E-10 claim. Expected result revised after the first run: the message is not taken as input of its own; the turn it starts is cut by the stop, and the continued agent finds it in the journal it is told to read (`evidence/API-E2E-06-mid-answer-diagnosis.log`, with a no-switch control) |
| E2E-07 | UC-002; AC-007 | UC-002, as written | Built server, tool catalog | Durable | GraphQL tools list holds the switch tool | He must be able to give it to his manager |
| J-01, 02, 03, 04 | UC-001 to 003; AC-001, 004 | UC-003, as written | Real Codex, Claude Code, Grok, Antigravity | Temporary Probe | agent on that program with both tools: list, switch own runtime, answer, next message on the new account; on Claude and Codex also a message while it answers | Real programs are slow and local; stand-ins cannot show that a program accepts and passes on the tools |
| J-05 | UC-001, 002; AC-001, REQ-004 | UC-001, as written | A real model reading the tools' texts and answers | Temporary Probe | AutoByteus agent on an OpenAI model (test vault), invented accounts: asks what is left, then asks to switch | A model cannot be a repository test |
| J-06 | UC-001; AC-001, QR-001 | UC-001, as written | The two real Claude accounts | Temporary Probe | the worktree's by-account answer with the real programs, read only; widened to all four vendors | Real accounts exist on this machine only |

- Test progress log needed: `Yes`

### Reality Checks

| Case ID | The Whole Sequence | Who Does It, And Why | Coincidences It Needs | What The Test Holds, Delays Or Scripts, And How Long That Takes In Real Use | Result | For `Drop` |
| --- | --- | --- | --- | --- | --- | --- |
| E2E-01 | A member of a Team with both tools is asked to switch its own runtime, switches, answers | The user, who talks to that member | 0 | The turn is held until the switch returned; a real answer takes seconds | Passed | |
| E2E-02 | The same with an agent of an Org | The same | 0 | The same | Passed | |
| E2E-03 | A manager delegates work to an agent on the same runtime; the user asks the manager to switch while that agent works; later the agent reports | The user: the account is nearly used up while work is running | 0 | Turns held by stand-ins; real delegated work takes minutes to hours | Passed | |
| E2E-06 | The user asks for a switch, and while the agent still writes its answer sends the next instruction | The user, adding what to do next; sending while an agent works is ordinary | 0 | The turn is held until the message is sent; a real answer takes seconds, at most the minute | Passed | |

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| E2E-01, 02, 03 | `S/tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent-members.e2e.test.ts` | Member kinds and delegated work are untested |
| E2E-04, 05, 06 | `S/tests/e2e/runtime/runtime-management/runtime-account-switch-by-agent-timing.e2e.test.ts` | Real clock, background task and a waiting message are untested |
| E2E-07 | `BY-AGENT` | The tool must be offered to agent definitions |
| E2E-01 to 07 | `S/tests/e2e/helpers/runtime-account-switch-by-agent.ts` | What the three files share |

## Durable Coverage To Update

| Case ID | Existing Path / Test | Required Update | Notes |
| --- | --- | --- | --- |
| E2E-05, 06 | `S/tests/fixtures/agent-runtimes-fake-cli.mjs` | `agy-turn` = `held`: the turn ends once `release-turn` = `complete`, as Codex's does; `agy-tool-server-configs.jsonl` records each Antigravity run's tool server, as Codex's is recorded | Test fixture only |
| E2E-07 | `BY-AGENT` | Its shared parts moved to the new helper; its three cases unchanged | Rerun with the new files |

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

N/A — no web or desktop code changed.

## Live Environment And Fixture Plan

- Startup order: build (done); built-server tests; then fenced real programs; then the live model; then the real-account read.
- Environment choices: `env -i` with a temporary HOME for every run except J-06, which needs the real HOME for the vendor's
  keychain sign-in.
- Evidence to capture: model requests' tool lists and tool results (real programs), turn records per account, server log
  lines, the live model's transcript and tool calls, the real accounts' names and limits with emails masked.
- Owned processes and temporary state: test nodes, vendor processes they start, the test vault sharing node if I start it.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| A switch of the user's real accounts | Not permitted | The vendors' behavior at a real switch is that of the page's Switch (498, 959) | Yes | For delivery |
| A second real account of Codex, Grok, Antigravity | This node has one of each | A read would show "could not be read" for that account | Yes | For delivery |
| Node-installs container test | It proves installs and updates on an image node, which the change does not touch | Low | No | — |
| Windows, Linux | This machine is macOS | No platform code changed | No | — |

## Ambiguities Or Reroute Triggers

None so far.

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `Yes`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: —
- Notes: none
