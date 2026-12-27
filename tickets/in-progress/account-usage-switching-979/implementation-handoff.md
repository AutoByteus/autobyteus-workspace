# Implementation Handoff

Ticket: account-usage-switching-979 (Project Task `autobyteus-979`). Worktree
`/Users/normy/autobyteus_org/autobyteus-worktrees/account-usage-switching-979`, branch `codex/account-usage-switching-979`.

## Upstream Artifact Package

All paths are in `tickets/in-progress/account-usage-switching-979/` of that worktree.

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High); passed in round 3
- Requirements doc: `requirements-doc.md` (Approved, SR-009: SR-005; SR-006 adds the FU-002 test fix to In Scope; SR-007 the failed turn of the asking agent, taken back by SR-008 and restored by SR-009)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md`
- Supplemental task artifacts: `evidence/` (the solution's), `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md` (ARCH-REV-002: Pass for SR-005; ARCH-REV-003: Pass for SR-007)
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md`,
  `code-review-revision-record.md` (CRR-001), `evidence/CRR-001-claude-asking-agent-at-limit.txt`

## Current Implementation Summary

For an agent whose tools include `switch_agent_runtime_account`, `list_available_agent_runtimes` answers by account: each
runtime that runs on an account names the one in use and every other one, each with its own limits. The new tool switches the
account through the page's own switch (`AgentRuntimeStatusService.useAccount`); when the asking agent runs on the switched
runtime it gets the result and is stopped last, when its turn ends or after one minute. Every other reader of the report
keeps today's by-runtime format.

The design's four steps, one commit each:

1. `ccf7bd403d` — the service reads into a model where limits belong to their account (`runtime-reading.ts`), and the
   by-runtime format is a view of it. Existing tests passed unchanged.
2. `6bee13c952` — `readAccounts`, the by-account view, the list tool.
3. `b037af28fd` — `askedBy` through the switch; `RuntimeAccountRestart` stops the asking agent last.
4. `c72ae1ee65` — the switch tool on both hosts, registration, its work journal line, docs and glossary.

Two more commits are test code only:

- `16495e111c` — the built-server end-to-end test, its helper and the stand-in program's two additions.
- `ba051d7d96` — **FU-002, added to this ticket by SR-006**: `application-account-switch.e2e.test.ts` was red on the base
  (8 of 16 cases). The two expectations after `continueTurn` follow autobyteus-97's rule (`ATTACHED`), and after each case,
  also a failed one, the runs it opened are ended and its added account removed. **The delivery report must mention this
  commit.**

IR-002, after the first code review (CRR-001):

- `10eb0f1242` — **CR-001, as SR-007 designs it**: the search for usage-limit runs that follows the asking agent's own stop
  is told who asked (`LimitStoppedRuns.find(kind, besides, askedBy?)`), and takes that one run for any open failure of the
  runtime. No wait and no new signal; every other run still needs the usage limit.
- `7f33774440` — **CR-002**: the "busy" refusal names what causes it, another account change of the runtime.

The package's documents and evidence are committed after them. The other commits in between are the Solution Designer's.

During IR-002 the user's decision on CR-001 reached this round in three steps, all relayed by the Code Reviewer and the
Solution Designer: first take the continuation out (SR-008), then keep it if reasonable, and add nothing further for a
failing asking agent (SR-009, DEC-006). Nothing had been taken out when the second message came.

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-005` to `SR-009`
- Related architecture-review revision IDs: `ARCH-REV-002`, `ARCH-REV-003`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001`, `CR-002`

The architecture reviewer's points to watch:

| Point | What was done |
| --- | --- |
| `useAccount`: read the installed version before the refusals | Done that way; a test runs two switches at once on a runtime nothing has checked: one succeeds, one is `BUSY` |
| Call `continueRuns` again also when the asking agent was not busy | Done; a test has a turn that failed at the limit. Only this call names the asking agent |
| AR-006: no "kept for other versions" in module documents | The documents say the by-runtime format's readers ask what the node can run now |
| `RuntimeReading.inUse` holds only the signed-in half | Done: its type is the signed-in half of `AccountReading` |

Both points that were designed but not run are now run on the built server: a switch on a server whose Agent Runtimes page
was not opened since its start, and an asking agent whose turn fails at the old account's limit (on Codex; see Known Risks
for the other runtimes).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Medium`
- Architecture risk (`Low`/`High`): `High`
- Design classification section / evidence reference: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: 21 source files, all within the owners the design names; no UI and no
  stored data. High stands: a tool contract grows and carries an account's email, and the order in which live runs are stopped
  changes for one caller.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

Paths under `autobyteus-server-ts/src/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Every account with its own limits | `agent-tools/agent-runtimes/list-available-agent-runtimes-contract.ts` (`listAvailableAgentRuntimesFor`) → `AvailableAgentRuntimesService.readAccounts` → `available-agent-runtimes/{runtime-account-read,runtime-reading}.ts` | As designed. Other accounts are read in parallel after the shared reading |
| UC-002 | The agent switches, as the Switch button | `switch-agent-runtime-account-contract.ts` → `AgentRuntimeStatusService.useAccount(kind, id, askedBy)` → `RuntimeAccountRestart` | As designed |
| UC-003 | The asking agent finishes, then moves; also after a turn that failed | `restart-resume/runtime-account-restart.ts` (`restartOutdatedRuns`, `restartAfterItsTurn`, `ASKING_AGENT_TURN_LIMIT_MS`) → `limit-stopped-runs.ts` (`find(…, askedBy)`) | As designed |
| UC-004 | Refusals change nothing, in words | `switch-agent-runtime-account-contract.ts` (`ACCOUNT_REFUSALS`, `RUNTIME_REFUSALS`); the refusals are thrown before `accounts.use` | As designed. A removal's refusal codes are in the table only for its type to be complete |
| UC-005 | The page's and phone's Switch unchanged | GraphQL calls `useAccount(kind, id)` with no `askedBy` | Unchanged; the page's answer does not carry the new `accountInUse` |
| UC-006 | Every other reader unchanged | `read`, `readWithSignIn`, `readWithSettings`, `readRuntime`, the peer answer: `toRuntimeEntry` keeps the fields and their order | Unchanged; existing tests pass as written |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes` (FU-002 is in it since SR-006)

## Key Files Or Areas

- `available-agent-runtimes/`: the model (`runtime-reading.ts`), one account's sign-in and limits (`runtime-account-read.ts`),
  the step helpers that left the service (`runtime-read-steps.ts`), the report's by-account types.
- `agent-tools/agent-runtimes/` and `agent-tools/mcp/providers/`: the two tools on both hosts.
- `restart-resume/runtime-account-restart.ts`: the order of stops.
- `runtime-management/agent-runtimes/`: `useAccount`.

## Important Assumptions

- A runtime's account switch is asked by at most one tool call of one run at a time; the existing "another change in progress"
  refusal covers two switches that overlap.

## Known Risks

- A real second account of Codex, Grok or Antigravity was never read this way (design, Risks). A failure would show as
  "could not be read" in that account's row.
- If the same run switched twice within one turn, there would be two waits for that turn and both would end in a stop of a
  stopped run. Not guarded: the design has one wait per switch.
- Provider terms: QR-003, read again before a release.
- CR-001's case on a runtime that names the limit later (Claude, Grok, Antigravity) is shown by unit tests with the real
  search and claims over real trace files (a failure without a kind; the code does not look at which runtime it is), not on
  a built server. The design's Guidance For Implementation asks for a built-server case on Claude; it was not added, on the
  user's word relayed during this round (DEC-006: no further work on this case). The run that showed the fault (`CRR-001`)
  was not repeated against the fix.
- An asking agent whose turn failed for another reason than the limit is continued once on the new account (DEC-006).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `Shared Structure Looseness`
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now`
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: step 1 is that refactor and passed every existing test unchanged.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes` (none found; the moved helpers left the service with no re-export)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: None
- Changed source implementation files stayed within proactive size-pressure guardrails (no file taken over `>500` or grown while already over it by this change; files already over it and not grown added to `follow-ups.md`; `>220` assessed/acted on): `Yes`
- Notes: effective non-empty lines: `build-studio-server.ts` 497 (one line changed, none added), `agent-runtime-status-service.ts`
  445, `available-agent-runtimes-service.ts` 420; no source file changes by more than 220 lines.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: `accounts.json` is written by its existing owner in its existing shape
- Migration implementation and focused checks, only when `Migration Required`: `N/A`
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- No dependency changed. `pnpm install --frozen-lockfile` was run in the worktree.
- Tests and the typecheck import built packages: run `pnpm -C autobyteus-server-ts test:integration:prepare` first. Its
  untracked `dist/` folders are removed again at the end of each round.

## Test Impact Plan

Written before changing code, on `e8533edfec`; the e2e rows of the coverage table were brought up to date when the new test
was written and when SR-006 added FU-002.

Picked groups: every group whose feature the change touches, and every group the catalog names for this kind of change.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `runtime-management` | The report's service reads into a new model and gains a read by account; `useAccount` changes | 10 Runtime availability |
| `agent-tools` | The list tool answers by account for some agents; new switch tool on both hosts; adapter list grows | — |
| `restart-resume` | `RuntimeAccountRestart` stops the asking agent last | — |
| `work-journal` | A line for the new platform tool; its completeness test reads the adapter list | — |
| `autobyteus-runtime` | The AutoByteus tool resolver passes the agent's tool names | 10 |
| `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime` | The catalog names every runtime group for an availability change; their unit tests are run, their live suites need real providers | 10 |
| `app-config` | Launch readiness reads `readWithSignIn`, which now goes through the new model | 10 |
| `llm-providers` | Model Routing checks with `readWithSettings`; the Model Router calls the list tool (AC-008) | — |
| `remote-collaboration` | A peer's answer comes from `listAvailableAgentRuntimes` (AC-008) | — |
| `server-lifecycle` | The composition passes one more argument; the agent tool loader registers the unit that grows | 9 Server composition |
| `others` | Every ticket | — |

Unaffected areas: the groups not picked, gathered under one reason each.

- No web, phone or desktop code changes, and no shared GraphQL type or document changes: `composer`, `conversation-view`,
  `run-settings`, `background-tasks`, `app-pages`, `desktop-shell`, `web-shell`, `phone`, `ios-app`, `android-app`,
  `stream-contracts`, `settings`, `updates`
- No stored data, migration or storage owner changes: `migrations`, `memory`, `memory-sync`, `run-history`, `projects`,
  `context-files`, `user-files`, `file-explorer`, `workspaces`, `file-shares`
- No change to how a run starts, streams, ends or is delegated; the switch reuses the existing stop and continue:
  `agent-runs`, `streaming`, `teams`, `orgs`, `collaboration`, `runtime-switch`, `compaction`, `token-usage`
- No exposure rule, default tool or MCP server management changes (the new tool is opt-in): `mcp-and-tool-lists`, `skills`,
  `agent-definitions`, `agent-packages`
- Unrelated features: `terminal`, `app-catalog`, `app-runtime`, `app-sdks`, `computers`, `node-access`, `remote-access`,
  `extensions`, `message-gateway`, `build-release`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`

Search: every name the change removes or renames, and every owner it changes. No public name is removed or renamed; the
helpers that move out of the service are private to it. `git grep -lnE <pattern>` over `autobyteus-server-ts/tests`,
`autobyteus-web/tests`, `autobyteus-ts/tests`.

| Name Or Owner | Command (pattern) | Tests Found |
| --- | --- | --- |
| `AvailableAgentRuntimesService` | `AvailableAgentRuntimesService\|configureAvailableAgentRuntimesService\|available-agent-runtimes-service` | `unit/available-agent-runtimes/{service,concurrency}`, `unit/agent-tools/agent-runtimes/list-…`, `unit/compositions/runtime-limit-reading` |
| List tool | `listAvailableAgentRuntimes\|list-available-agent-runtimes\|list_available_agent_runtimes` | journal converters, `e2e/{model-routing,projects,remote-collaboration,run-events,runtime}`, `unit/{agent-definition,agent-tools,available-agent-runtimes,model-routing,remote-collaboration}`, two fixtures |
| `useAccount` | `useAccount\|useAgentRuntimeAccount` | `unit/runtime-management/…/runtime-accounts`, web phone probe `mobile-accounts-902-cases.mjs` (GraphQL, unchanged) |
| `RuntimeAccountRestart` | `restartOutdatedRuns\|RuntimeAccountRestart` | `unit/restart-resume/runtime-account-restart`, `unit/runtime-management/…/runtime-accounts`, `unit/api/graphql/runtime-management/agent-runtimes-resolver`, `helpers/runtime-account-fixtures` |
| Tool resolver, adapter list, tool unit, journal converters | `resolveAutoByteusAgentTools\|buildDefaultAgentToolMcpAdapterProviders\|registerAgentRuntimesTools\|discoveryToolConverters` | `unit/agent-execution/backends/autobyteus/…-resolver`, `unit/agent-tools/**`, `unit/agent-execution/shared/**/…-parity`, `unit/startup/…/agent-tool-loader`, `architecture/…/application-framework-boundaries`, `integration/agent-tools/mcp/…-routes`, `agent-work-journal/…/platform-completeness` |

Coverage decisions: the picked groups' tests and the search's hits. A new test goes into its group's folder. Paths under
`autobyteus-server-ts/tests/`.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| Existing `unit/available-agent-runtimes/**`, list-tool and `runtime-limit-reading` tests | `runtime-management`, `agent-tools` | `Still Valid` | REQ-007, AC-008 | The by-runtime format does not change; step 1 passed them unchanged |
| `unit/available-agent-runtimes/available-agent-runtimes-accounts.test.ts` | `runtime-management` | `Add` | AC-001, AC-002, AC-008, QR-001 | Accounts with their own limits; signed out, failed and hung program; none read for others |
| `unit/agent-tools/agent-runtimes/list-available-agent-runtimes-tool.test.ts` | `agent-tools` | `Needs Update` | AC-001, AC-008 | Each host answers by account only for an agent with the switch tool |
| `unit/agent-tools/agent-runtimes/switch-agent-runtime-account-tool.test.ts` | `agent-tools` | `Add` | AC-006, AC-007 | Each refusal, the answer, the text, who has the tool |
| `unit/runtime-management/agent-runtimes/**` | `runtime-management` | `Needs Update` | AC-003 | Switch on a runtime nothing has checked; `askedBy` passed on; fakes follow the new signature |
| `unit/restart-resume/runtime-account-restart.test.ts` | `restart-resume` | `Needs Update` | AC-004, AC-005 | Asking agent last, one minute, background task, failed at the limit, switched back |
| `agent-work-journal/…/platform-tool-converters.test.ts` | `work-journal` | `Needs Update` | QR-002 | The switch line |
| `agent-work-journal/…/platform-completeness.test.ts` | `work-journal` | `Still Valid` | | It fails until the line exists |
| `e2e/runtime/runtime-management/runtime-account-switch-by-agent.e2e.test.ts` | `runtime-management` | `Add` | AC-001, AC-003, AC-004, AC-005, AC-006, AC-008, QR-002 | Built server, stand-in programs, real Agent Tools MCP, page never opened |
| `e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts` | `runtime-management` | `Needs Update` | | Its built-server start moved to `e2e/helpers/runtime-accounts-built-node.ts`, which the new test uses too; its cases are unchanged |
| `e2e/runtime/runtime-management/application-account-switch.e2e.test.ts` | `runtime-management` | `Needs Update` | AC-008, SR-006 | Stale since autobyteus-97 (IMP-06), not by this change: two expectations, and clean-up after a failed case |
| Other existing `e2e/runtime/runtime-management/**` | `runtime-management` | `Still Valid` | AC-008 | The page's report and switch are unchanged |

The stand-in program `fixtures/agent-runtimes-fake-cli.mjs` gains two things the new test needs: a Codex turn that ends when
the test releases it (`codex-turn` = `held`), and an account's own used percent (`<account file>-used`) for Codex and Claude.

- Selected to run: see Checks Run.

### IR-002 (CR-001 as designed in SR-007, and CR-002)

Written before changing code, on `40bd667e87`, and brought up to date after SR-009. `LimitStoppedRuns.find` gains an optional
argument, the words of one refusal change; nothing is removed or renamed. Picked groups: `restart-resume` (the finder and the
restart), `agent-tools` (the refusal's words), `runtime-management` (the account-switch tests that run the changed code),
`others`. Every other group is unaffected: the change is inside the second search of one account change and one tool's text.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `unit/restart-resume/limit-stopped-runs.test.ts` | `restart-resume` | `Needs Update` | REQ-005 | The asking run counts with any open failure; its other conditions stay; another run still needs the usage limit |
| `unit/restart-resume/runtime-account-restart.test.ts` | `restart-resume` | `Needs Update` | AC-005 | Only the search after its stop names the asking run; a failure that is no limit gives one continue and no second; an interrupted or stopped asking agent is not continued |
| `unit/agent-tools/agent-runtimes/switch-agent-runtime-account-tool.test.ts` | `agent-tools` | `Needs Update` | AC-006 | Asserts the words of the busy refusal |
| `e2e/runtime/runtime-management/{runtime-account*,application-account-switch}` | `runtime-management` | `Still Valid` | AC-005, AC-008 | They run the switch and the restart; no case added (above, DEC-006) |

## Checks Run

Evidence files are in `evidence/`. Every run is under `env -i` with a temporary HOME; no key, no vault, no real account.
Environment of all rows: macOS (Darwin 25.6.0 arm64), Node 22.23.1, pnpm 10.28.2.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | In `autobyteus-server-ts`: `node ./scripts/typecheck.mjs` | `ba051d7d96` | as above | server `src` and tests | — | Pass | `IMP-01-typecheck.log` | `production errors: 0; test-file errors: 759 in 261 files (baseline 759 in 261 files)` |
| IMP-02 | `vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal --exclude "**/*.integration.test.ts" --maxWorkers=4` | `c72ae1ee65` (the new e2e helper was added, untracked, while it ran) | as above | all server unit, migration, architecture and journal tests | REQ-001 to REQ-007, AC-005 to AC-008 | Fail: 1 case, the untracked helper; passed in IMP-03 once committed | `IMP-02-unit-suite.txt` | `Tests  1 failed \| 12435 passed \| 9 skipped (12445)` |
| IMP-03 | `vitest run` on `tracked-imports`, `unit/agent-tools/agent-runtimes`, the two unit files that run the stand-in program | `fa3aac317f` | as above | what changed after IMP-02 | AC-001, AC-006 to AC-008 | Pass | `IMP-03-unit-rerun.txt` | `Test Files  5 passed (5)`, `Tests  90 passed (90)` |
| IMP-04 | `pnpm build`, then `vitest run tests/e2e/runtime/runtime-management --no-file-parallelism`; `test:integration:prepare`, then the two failed files again | `c72ae1ee65` + the test changes of `16495e111c` | as above; built server, stand-in vendor programs, real Agent Tools MCP | the two tools, the switch, the restart of runs, the page's report and switch | AC-001, AC-003 to AC-006, AC-008, QR-002 | Fail: 8 cases of `application-account-switch`, red on the base too (IMP-06), fixed in IMP-07. All other files pass (`agent-runtimes-running-agents` after its prerequisite) | `IMP-04-e2e-runtime-management.txt` | `runtime-account-switch-by-agent.e2e.test.ts (3 tests)`; `979-EVIDENCE list by account`; `979-EVIDENCE switch` |
| IMP-05 | `check_licensing.py`, `check_repository_artifact_hygiene.py`, `pnpm check:test-catalog`, `git diff --check origin/personal...HEAD`, `pnpm check:module-cycles --ticket` | `8930bc3b9f` (run again on the committed package: IMP-08) | as above | the whole tree | — | Pass | `IMP-05-gates.txt`, `IMP-05-module-cycles.log` | `no new reciprocal folder pair (exit 0)` |
| IMP-06 | `application-account-switch` in a temporary worktree at the base; then with only the two expectations changed, there and on this branch | `e8533edfec` | as above | the base, without this ticket | SR-006 | Fail on the base (8 of 16); 16/16 with the two expectations | `IMP-06-base-application-account-switch.txt` | `Tests  8 failed \| 8 passed (16)`, then `Tests  16 passed (16)` |
| IMP-07 | `application-account-switch`; then a throwaway copy with one expectation put back to `FAILED` | `ba051d7d96` | as above | an application's agents at a Switch; the clean-up after a failed case | AC-008, SR-006 | Pass; in the control only the forced case fails | `IMP-07-application-switch.txt` | `Tests  16 passed (16)`, then `Tests  1 failed \| 15 passed (16)` |
| IMP-08 | IMP-05's five checks again, and `scripts/check_secrets.sh origin/personal..HEAD` | `f659130f53` (the committed package) | as above | the whole tree; the branch's 14 commits | — | Pass | `IMP-08-gates-and-secrets.txt` | `secret gate: PASS (no secrets found)`; `no new reciprocal folder pair (exit 0)` |
| IMP-09 | `test:integration:prepare`; then `node ./scripts/typecheck.mjs`, `vitest run tests/unit/restart-resume tests/unit/agent-tools/agent-runtimes`, IMP-08's six checks | `7f33774440` | as above | the changed source and tests; the whole tree | REQ-005, AC-005, AC-006 | Pass | `IMP-09-typecheck-unit-gates.txt` | `Tests  170 passed (170)`; `test-file errors: 759 in 261 files (baseline 759 in 261 files)`; `secret gate: PASS` |
| IMP-10 | `vitest run tests/e2e/runtime/runtime-management/{runtime-account,application-account-switch} --no-file-parallelism`, on IMP-09's build | `7f33774440` | as above; built server, stand-in vendor programs | every account switch: the restart of runs and the search for stopped ones | AC-003 to AC-006, AC-008 | Pass | `IMP-10-e2e-account-switch.txt` | `Test Files  8 passed (8)`, `Tests  69 passed (69)` |

Module cycles, disposition of the 3 review findings: accepted. The new switch contract calls the status service, as the
design's ownership map has it, so these files join the one cyclic group the server's source already has (439 files to 446;
the folder groups keep their members). No new reciprocal folder pair; undoing it means breaking that old group, which is
outside this ticket. IR-002 adds no edge (the same 3 findings).

IR-002 reuses IMP-02 (the full unit suite): of the source it covers, only the restart, the finder, the notice's comments and
the switch tool's words changed after it, and their folders ran again in IMP-09. IMP-10 replaces IMP-07 and the
account-switch files of IMP-04.

- Base merged this round: `No`
- Not run, and why (left to API/E2E, gated, needs a live system): the live runtime suites (`available-agent-runtimes-live-agents`
  and the runtimes' own: real providers); the node-installs container test (skipped: it needs Docker); the four vendors' real
  accounts; AC-005's one minute on a real clock (controlled clock only); web checks (no web, GraphQL or contract change);
  Linux and Windows; a built-server case of CR-001 on a late-naming runtime (Known Risks).

## Frontend Rendered-Result Check (When Applicable)

`Not Applicable`: no web, phone or desktop code changes; the tool picker already lists registered tools.

## Downstream Coverage Hints / Suggested Scenarios

- A live agent on a real runtime calls the list and reads both real Claude accounts (read only): AC-001's second half. The
  stand-ins prove the path, not what the vendor answers for a second account.
- A live agent on a real Claude or Codex runtime is told the switch tool's text and asked a question that does not ask for a
  switch: it lists and does not switch (REQ-004). The text is what carries this.
- Never switch, sign in or sign out the user's real accounts.

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Live runtimes: whether each runtime's program offers the two tools to a real model and passes the result back.
- AC-005's one minute on a real clock: proven here with a controlled clock only.
- The real accounts of the four vendors, read only.
