# API/E2E Coverage Investigation · autobyteus-163 (Round 38) · claude-shared-owner

## Investigation Meta

All upstream documents are in this folder.

- Requirements Doc: `requirements-doc.md` (Approved, SR-001 to SR-008)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01` to `SD-10`
- Design Review Report / Record: `design-review-report.md`, `architecture-review-revision-record.md` (ARCH-REV-002, Pass)
- Implementation Handoff / Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-005)
- Code Review Report / Record: `code-review-report.md`, `code-review-revision-record.md` (CRR-004, Pass)
- Delivery Revision Record: N/A
- API/E2E Revision Record: `api-e2e-revision-record.md` (created with the first result)
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: 1
- Trigger: code review Pass `CRR-004`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

A server refactor with no intended change in behaviour. `runtime-management` stops importing `agent-execution`: four readers of SDK values move to `claude-sdk-values.ts`, and dead code in the touched files goes (E9 items 1-33). Head `37e8695f66`, last code commit `b5ed60369e`, base `751733192f`. 25 source files, 15 test files.

What must hold: running an agent on Claude (text, tools, approval, background tasks, compaction, token use, interrupt, errors, the not-signed-in message) is unchanged, and so are the model list, the usage reading and the sign-in check (UC-002, UC-003; REQ-002; AC-002, AC-003). The structural criteria (AC-001, AC-004) were measured by the implementation.

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001, UC-002, UC-003.
- Real-use scenarios added: none beyond the use cases; the journeys of `API-01` are the ordinary things a user does with a Claude agent.
- Scenarios that fit no listed use case: None.
- Scenarios the designer rejected: None.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 SDK client depends on nothing in `agent-execution` | Changed (structure) | requirements, E1-E5 | Reuse the implementation's search, cycle check and typecheck |
| UC-002 A run on Claude | Passing through | requirements; design DS-002 | Prove unchanged: same journeys on the old and the new build |
| UC-003 Model list, usage, sign-in check | Passing through | requirements; design DS-003 | Same |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | Claude session, coordinator, projectors, converter, turn tracker | Unit suites with a fake SDK (`IMP-04`) | Fakes hand over frames the real CLI may shape differently | Built server, real CLI, scripted model |
| API / transport / contract | Yes | WebSocket events of a Claude run; SEGMENT_END lost four fields nobody writes | Converter unit tests, conversation order | A changed event sequence nobody asserts | Old-against-new event comparison |
| Frontend component / state | No | Web untouched; it reads the same events | — | — | — |
| Browser integration / user journey | No | — | — | — | — |
| Authentication / session / permissions | Yes | Tool permission answer; not-signed-in error; session close | Unit; gated suites | The real CLI's answer to a denial, and its error text | Same comparison |
| Desktop renderer / shell | No | — | — | — | — |
| Process / lifecycle | Yes | Closing a session is now `release()` only | Unit; `BCM-08` | Two live suites with a changed close step never ran | Derived runs with a stand-in provider |
| Persisted-data transition | No | Nothing stored changes | — | — | — |
| Worker / queue / distributed coordination | No | — | — | — | — |
| External integration | Yes | Claude Agent SDK and `claude` CLI | `IMP-11`, `IMP-13`, `IMP-15`, `IMP-16` on earlier commits | Code changed after them; model's side scripted | Rerun on head; real CLI |

## Project Execution Discovery

- Worktree: `/home/autobyteus/workspace/.codex/worktrees/claude-shared-owner`
- Stack: TypeScript server (`autobyteus-server-ts`), vitest, Claude Agent SDK 0.3.280, `claude` CLI 2.1.358, Node v22.23.5.
- Testing guideline: `TESTING.md` (root); test catalog `TEST-CATALOG.md`.
- Conflicting or unclear instructions: None.
- Changed build-input paths: None (server source and tests only; DEC-004 agrees). No fresh-start build.
- Secrets: N/A. No provider key is used; live suites that spend the user's credits are not run.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` "Runtime offers and agent launches" | A change to how agents run on a runtime | Start an agent on the real CLI: instructions reach the model, an AutoByteus tool runs, a reply arrives; local model endpoint, disposable homes, record versions |
| `TESTING.md` "Environments, credentials and data" | Safety | `env -i`, throwaway `HOME` and `CLAUDE_CONFIG_DIR`, current `dist` for built-server suites, one heavy run at a time |
| `TESTING.md` "Rerun by impact" | Reuse | Rerun a recorded case when code it exercises changed after its commit |
| `TEST-CATALOG.md` | Group pick | Below |
| Task message (code reviewer) | Limits | No live suite on credits without the user's yes; leave his node, data and agents alone; `--maxWorkers=2`; no push, release or tag |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Server build | `autobyteus-server-ts` | `pnpm build` (corepack shim) | heavy job | exit 0 | — |
| Built server per suite | `autobyteus-server-ts` | `startBuiltTestServer` (`test-support/live-e2e/`) | runtime root under `tests/.tmp` | GraphQL answers | the helper's `stop()` and `removeOwnedTestRuntime` |
| Scripted Anthropic model | in the test process | loopback HTTP server | no account | listening | closed by the suite |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Agent and team definitions, workspaces | GraphQL mutations on a throwaway node | own data root | removed with the runtime root |
| Claude sign-in | a launcher that exports an invented key; no key for the signed-out case | `ANTHROPIC_BASE_URL` on loopback; network namespace with loopback only | removed with the runtime root |

## Independent Group Pick

Deviation: I read the implementation handoff, its Test Impact Plan included, before writing this pick. The pick below is from the catalog's "Needed when" and "Code" lines against the diff.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `claude-runtime` | Claude backend and SDK client changed | — |
| `runtime-availability` | Usage limits and models are read through the changed SDK client | — |
| `runtime-accounts`, `agent-runtimes-page` | Their E2E suites drive the real SDK client against a fake `claude` CLI: sign-in, usage, turns | — |
| `agent-tools`, `codex-runtime`, `grok-runtime`, `deepseek-runtime` | Two `agent-tools/mcp` files changed and these use them | — |
| `token-usage` | Claude usage reading changed | — |
| `work-journal`, `secrets` | Their tests changed | — |
| `llm-providers` | Claude model catalog reads through the SDK client | — |
| `others` | Every ticket | — |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| `claude-runtime`, `agent-tools`, `codex-runtime`, `grok-runtime`, `deepseek-runtime`, `token-usage`, `work-journal`, `secrets`, `llm-providers`, `others` | Both | Reuse `IMP-04`; rerun the real-CLI and conversation-order checks (`REPO-02`, `REPO-03`) |
| `runtime-availability` | API/E2E only | Run (`REPO-01`) |
| `agent-runtimes-page`, `runtime-accounts` | API/E2E only (the implementation ran one file of `runtime-accounts`) | Run (`REPO-01`) |
| `teams`, `agent-runs`, `user-files` | Implementation only (their tests import a touched file) | Reuse `IMP-04` |

### Group Evaluation

Judged from each group's files after the cases ran. `pnpm check:test-catalog`: 3842 files in 83 groups, OK.

| Group | Test Files Now | Your Answer | Reason | The Plan's Answer | Where They Differ |
| --- | --- | --- | --- | --- | --- |
| `claude-runtime` | 63 | Still one feature | Backend session, SDK client and their live and stand-in suites; the new `claude-sdk-values.test.ts` proves what the client reads from SDK values | Still one feature | None |
| `agent-tools` | 21 | Still one feature | The edited projector test is about the form of tool results, which the group names; the browser tool tests are placed here by the catalog on purpose, and this ticket adds none | Still one feature | None |
| `work-journal` | 27 | Still one feature | The edited suite is how a stopped Claude call reads in the journal | Still one feature | None |
| `secrets` | 26 | Still one feature | The edited live suite calls real providers with vault keys, which is the vault's credentials in use | Still one feature | None |

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/.../claude-sdk-values.test.ts` (new) | The four readers | REQ-001 | Still Valid | `IMP-04` | Reuse |
| Claude unit suites changed by the ticket (output events, coordinator, session, opening, streaming session, turn tracker, token usage, gating, config) | Same behaviour through the new signatures; `release()` closes | AC-002 | Still Valid | `IMP-04` | Reuse |
| `e2e/runtime/claude-runtime/claude-busy-agent-message-loopback`, `claude-keyed-session-restore`, `integration/.../claude-session-resume-check` | Real CLI and SDK, scripted model | UC-002 | Still Valid | `IMP-13` on `b202275d80` | Rerun on head |
| `claude-agent-auth-marker-reply.e2e.test.ts`, its two no-credential cases | Not-signed-in failure with Claude's text as details | UC-002 | Still Valid | `IMP-15` on `b202275d80`; SR-008 then changed that event | Rerun on head |
| `integration/runtime-management/claude/client/claude-sdk-client.integration.test.ts` (gated) | Streaming, resume, Stop contract on the real CLI | UC-002 | Still Valid; close step rewritten, never run | type check only | Run its body against a stand-in provider (`API-02`) |
| `e2e/secret-management/secrets/real-e2e-provider-capabilities.e2e.test.ts`, Claude API key block (gated) | One Claude answer through the relay | UC-003 | Still Valid; close step rewritten, never run | type check only | Same (`API-03`) |
| `runtime-availability`, `agent-runtimes-page`, `runtime-accounts` E2E with `agent-runtimes-fake-cli.mjs` | Sign-in, usage, model list, Claude turns on a fake CLI | UC-003 | Still Valid | not run on this branch | Run (`REPO-01`) |
| `test-support/conversation-order` | Claude converter into the web's order | UC-002 | Still Valid | `IMP-05` on `b202275d80`; converter changed since | Rerun (`REPO-02`) |

## Planned Cases

| Case ID | Use Case And Criteria | Reality Check | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- | --- |
| REU-01 | UC-001 · AC-001, AC-004 | No user sequence | search, cycles, typecheck, unused names | Reused | `IMP-02`, `IMP-06`, `IMP-08`, `IMP-09` | `IMP-02`, `08`, `09` ran on the last code commit; no import changed after `IMP-06` |
| REU-02 | UC-002, UC-003 · AC-002, AC-003 | No user sequence | server suites, emitted JavaScript | Reused | `IMP-04`, `IMP-10` | ran on the last code commit `b5ed60369e` |
| REU-03 | UC-003 · AC-002, AC-003 | UC-*, as written | real SDK load; model list old against new | Reused | `IMP-11`, `IMP-16` | nothing under `runtime-management` changed after them |
| REPO-01 | UC-003 · AC-002, AC-003 | No user sequence | real SDK client, fake CLI | Existing Test | the three folders' E2E and the `runtime-availability` unit folders | not run on this branch |
| REPO-02 | UC-002 · AC-002 | No user sequence | Claude events into the web's order | Existing Test | `pnpm test:conversation-order --maxWorkers=2` | converter changed after `IMP-05` |
| REPO-03 | UC-002 · AC-002, AC-003 | UC-*, as written | built server, real CLI, scripted model | Existing Test | the three suites of `IMP-13` and the two no-credential cases of `IMP-15`, on head, loopback only | code they exercise changed after them |
| API-01 | UC-002, UC-003 · REQ-002, AC-002 | UC-*, as written | built server, real CLI and SDK, scripted model, old build against new | Temporary Probe | the same journeys on both builds; compare events, what the model is sent, stored history, token use, model list, usage, sign-in, CLI arguments | `TESTING.md` asks for a real-CLI start; only a comparison shows "unchanged". Not durable: it needs the old build |
| API-02 | UC-002 · AC-003 | No user sequence | the gated SDK client suite's body | Temporary Probe | the test file with only its key and home imports swapped; provider calls answered by a scripted model; loopback only | runs the rewritten close step without credits |
| API-03 | UC-003 · AC-003 | No user sequence | the Claude API key block of the gated capability suite | Temporary Probe | the block's statements on a fresh `ClaudeSdkClient` and relay, same stand-in; as written, and with the account the client requires (the block as written fails before it opens a CLI, on the old build too: FU-009) | same |

- Test progress log needed: Yes

`API-01` journeys, each one thing a user does with a Claude agent (all "UC-*, as written"): J01 a reply in several blocks with thinking, spacing and non-Latin text; J02 built-in tools run automatically, one of them failing; J03 a tool approved, denied, and stopped while it waits; J04 Stop while the model is silent and while a command runs, then the next message; J05 a command sent to the background and its end reported; J06 an AutoByteus tool and a tool of the user's MCP server; J07 a team member messages another with `send_message_to`; J08 the provider refuses a request (bad request, wrong key), then the next message; J09 `/compact`; J10 the run is ended and continued after a node restart; J11 not signed in; J12 model list, usage reading, sign-in check and the token meter.

Changes made while the cases ran (the journeys and what they prove are the same):

- J07: the team socket sends member status, not member turns, so both turns are read from what each member stored.
- J08: a 401 is retried by the CLI for minutes; the second refusal is a 404, and a reply that breaks off mid-stream was added.
- J11: a running CLI keeps its sign-in, so a third message goes to a new CLI process (run ended, then continued).
- All journeys: the server finds `claude` on `PATH` (the explicit-path setting is what `REPO-03` uses), and the stand-in model sends input token counts in the final usage event, as the real API does. Without them the server dropped the event and the per-call usage tracker, a changed file, did not run.
- `API-02`, `API-03`: a process watch beside the unchanged bodies shows each case's CLI process and that it is gone after close.

### Reality Checks

All cases are `UC-*, as written` or `No user sequence`: no row needed.

## Durable Coverage To Add

None. The behaviour is unchanged, the moved readers have their own test, and the comparison needs the old build.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None by API/E2E.

## Live Environment And Fixture Plan

- Order: build → `REPO-01` → `REPO-02` → `REPO-03` → `API-01` → `API-02` → `API-03`. One heavy run at a time.
- Environment: `env -i`, throwaway `HOME`/`CLAUDE_CONFIG_DIR`; `REPO-03`, `API-*` inside `unshare --net` with loopback only, so nothing can reach a provider.
- Old build: the changed source files compiled from `751733192f` into a copy of `dist`, bind-mounted over `dist` in a private mount namespace. The new file is removed from that copy.
- Evidence: normalized captures of both builds and their difference; server logs; suite logs.
- Owned processes and state: the suites' servers, `tests/.tmp` folders and `/var/tmp/a163`; all removed at the end.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| The gated suites that need a vault key or a signed-in CLI, with a real model | They spend the user's credits; his yes is required | A real model sends frame mixes the script does not; low, since the CLI is real and no reading of a frame changed | No | None unless the user wants it |
| macOS, Windows | Not available here | `claude-sdk-executable-path.ts` changed only where its helper and warning come from | No | None |

## Ambiguities Or Reroute Triggers

None.

## Investigation Decision

- Proceed To API/E2E Execution: Yes
- Repository-Resident Durable Coverage Will Be Added / Updated / Moved / Removed: No
- Reroute Required Before Validation Execution: No
- Recommended Owner If Reroute Required: N/A
- Notes: direct low-risk input package (Small / Low), which also had architecture and code review under the user's standing rule.
