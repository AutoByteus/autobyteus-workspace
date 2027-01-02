# Implementation Handoff · autobyteus-163 (Round 38) · claude-shared-owner

## Upstream Artifact Package

All in `tickets/in-progress/claude-shared-owner/`.

- Upstream review applicability and handoff-rule result: architecture review passed (ARCH-REV-002, 9.95, AR-003 Low) under the user's standing rule that every design is reviewed. The same rule asks for an independent code review after implementation.
- Requirements doc: `requirements-doc.md` (Approved, SR-001, widened by SR-003, SR-004 and SR-005)
- Investigation notes: `investigation-notes.md` (E9 dead code, E10 reader copies, E11 the trial)
- Solution revision record: `solution-revision-record.md` (SR-001 to SR-005)
- Design spec: `design-spec.md`
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01` to `SD-06`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `code-review-report.md` and `code-review-revision-record.md` (CRR-001, Fail: CR-001, CR-002); `solution-handoff.md` (SR-005)

## Current Implementation Summary

`runtime-management` no longer imports `agent-execution`, and the touched files carry no copy of the moved readers.

The code is three diffs applied unchanged, then one test-only commit of my own:

- `evidence/SD-01-trial.diff` (`4e67588732`): the move. The four readers of SDK values have their own file, `runtime-management/claude/client/claude-sdk-values.ts`; the SDK's package name is a local constant of `claude-sdk-client.ts`; the SDK's `PermissionMode` replaces our `ClaudeSdkPermissionMode`; the client's folder calls `console` directly.
- `evidence/IMP-14-dead-returns-proposal.diff` (SR-004, `fe6fc0f230`): two returned values nobody reads.
- `evidence/SD-04-sr005.diff` (SR-005, `151dfdc0e4`): CR-001, CR-002 and what the designer's repeated scans found (E9 items 11-16, E10). The tree outside `tickets/` is identical to `trial-163-crr-local`.
- `2f7d10465c` (mine, test files only): six pieces nothing uses, in test files the ticket touches. See "Beyond The Design".

Commits on `codex/claude-shared-owner` (not pushed):

| Commit | What |
| --- | --- |
| `eeb4f336f9` to `3c5d8adbd4` | Design and architecture review documents |
| `411a890fdf` | The Test Impact Plan, before any code |
| `4e67588732` | SD-01: source and tests, 32 files |
| `81de831f95` to `1621fce107` | IR-001 documents; SR-004 documents |
| `fe6fc0f230` | SR-004: 1 source file, +3/-6 |
| `7639d50f29` to `803906a867` | IR-002 documents; code review CRR-001; SR-005 documents |
| `151dfdc0e4` | SR-005: 12 source and 2 test files, +60/-129 |
| `2f7d10465c` | Test cleanup: 5 test files, +9/-15 |
| the commits above it | Documents and evidence of IR-003 |

Against base `751733192f`, outside `tickets/`: 35 files, +222/-327 (23 source files +109/-272; 12 test files +113/-55).

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-003`
- Related solution revision IDs: SR-001 to SR-005
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001
- Related API/E2E / delivery revision IDs: N/A
- Triggering finding IDs: CR-001, CR-002 (earlier: DI-01, resolved by SR-004)

## CRR-001 Findings · resolved

- **CR-001 (dead code).** `processToolLifecycleChunk` and its call are gone; a tool name is `string`, with no check for `null`; `approveTool` (coordinator and `ClaudeSession`), `resolveToolApprovalDecision` and `emitClaudeTokenUsageEvent` take every input from their callers. The coordinator's tests feed frames through `processOrderedClaudeContentBlocks`, as a session does.
- **CR-002 (reader copies).** The seven the review named and seven more call the readers (E10).
- **The four pieces of `claude-session.ts` the review asked the designer to decide:** the getters `permissionMode` and `workingDirectory`, the default of `reason`, and the option `listeners` are gone (E9 items 13, 14; FU-004 is done here).

## Beyond The Design

`2f7d10465c` removes six pieces that no caller or test uses, in test files the ticket touches. All are on the base too. In Scope says dead code in the touched files goes; these are test files, so emitted source JavaScript (AC-002) is unaffected.

| File (under `autobyteus-server-ts/tests/`) | Removed |
| --- | --- |
| `unit/.../session/claude-session-tool-use-coordinator.test.ts` | the options `runId` and `activeTurnId` of `buildRunContext` (a touched file since SR-005) |
| `helpers/fake-claude-streaming-sdk.ts` | the option `onOpen`; the parameter `id` of `assistantText` |
| `integration/runtime-management/claude/client/claude-sdk-client.integration.test.ts` | the parameter `timeoutMs` of `nextResult` |
| `agent-work-journal/services/work-journal-claude-stopped-call.test.ts` | the returned key `turnId` |
| `unit/.../session/claude-session-tool-gating.test.ts` | the returned key `sdkClient` |

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"; design-review-report.md, "Routing Classification Review"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 23 source files, one of them type-only in its change; no API, stored shape, dependency or build input changes; one folder pair less, none new; emitted JavaScript differs only as AC-002 lists.
- Selected route: `Code Reviewer`. Small/Low alone would go to API/E2E; the user's standing rule asks for an independent code review after implementation, and CRR-001 returns here.
- Lightweight implementation self-review completed for the direct route: `Not Applicable` (code review is selected)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

C = `autobyteus-server-ts/src/runtime-management/claude/client`; A = `autobyteus-server-ts/src/agent-execution/backends/claude`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The SDK client depends on nothing in `agent-execution` | `C/claude-sdk-client.ts`, `claude-sdk-control-query.ts`, `claude-sdk-model-normalizer.ts`, `claude-sdk-streaming-session.ts` → `C/claude-sdk-values.ts`; the files of A import the readers from C | AC-001, AC-004: the pair is gone at depths 1, 2 and 3 |
| UC-002 | A run on Claude is unchanged | SDK message → `claude-sdk-streaming-session.ts` → `A/session/claude-session.ts` → content-block processor, tool-use coordinator, text segment projector → `A/events/claude-session-event-converter.ts` | Same events. IMP-13 drove it with the real CLI and a scripted model |
| UC-003 | Model list and sign-in check are unchanged | `ClaudeSdkClient` → `claude-sdk-control-query.ts` → `claude-sdk-model-normalizer.ts` | Model list byte-identical to base (IMP-16) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

What I read for SR-005's rewrites, beyond running them:

- `processOrderedClaudeContentBlocks` returns `false` only for a non-object or an empty block list, where the removed coordinator method's loop had nothing to run.
- All three callers of `upsertObservedToolInvocation` pass a non-empty name.
- `displayName` of a model descriptor only ever holds what `asString` returned; `normalizeClaudeAgentToolsToolNameForEvent` itself trims and answers `null` for `null`.

## Key Files Or Areas

- `runtime-management/claude/client/`: the new values file, the client, control query, model normalizer, executable path, streaming session.
- `agent-execution/backends/claude/`: the session, its tool-use coordinator, content-block processor, output events, text segment projector, token usage, turn tracker, the event converter, `claude-runtime-shared.ts`, the session config, and import lines elsewhere.

## Important Assumptions

- `PermissionMode` allows `dontAsk` and `auto`, which ours did not. Nothing passes them: both session settings are built from `DEFAULT_CLAUDE_PERMISSION_MODE` (DEC-002, design "Key Tradeoffs").

## Known Risks

- The two live suites whose close step changed (`real-e2e-provider-capabilities`, `claude-sdk-client.integration`) are type-checked, not run: they spend the user's credits. The same holds for my `nextResult` edit in the second.
- `TESTING.md`, "Runtime offers and agent launches", asks for an agent start on the real CLI before merging a change to how agents run on a runtime. IMP-13 did that on `151dfdc0e4` with CLI 2.1.358 and a scripted model on loopback. No paid model was called.
- Four faults in the touched code have no test, on the base either (E8): a wrong SDK package name (covered here by IMP-11), a lost debug-log line, a lost warning about an unusable Claude path, a status event without its status.
- **One lead I left, for the reviewer to judge:** `event.method.trim()`, twice in `claude-session-event-converter.ts`. Every producer in the backend passes a `ClaudeSessionEventName` constant, none with surrounding space, so it changes nothing in a run. I kept it: it normalizes the `string` input of the converter's public `convert()`, it repeats no reader, and removing it is an emitted change AC-002 does not list.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Refactor (a dependency cycle between two folders)
- Reviewed root-cause classification: File Placement Or Responsibility Drift
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no re-export, no alias)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`: E9 items 1-16 and the six test pieces above. Rulings on the scan's remaining leads are below; the one open judgement is `event.method.trim()` under "Known Risks".
- Dead code found elsewhere, added to `follow-ups.md`: none new. I added a note to FU-002 (one more export-only name since SR-005, and two in a test helper).
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within size guardrails: `Yes`. All under 500 non-empty lines; the three largest shrank: `claude-session.ts` 485 → 478, the tool-use coordinator 491 → 453, the event converter 468 → 449.

### Remaining leads of `unused-scan` (IMP-12)

`src`, 111 leads:

- `export-local` 22: names exported although only their own file uses them (FU-002). One is new with `claude-session.ts`: `ClaudeSessionInputResult`.
- `key-all` 32: objects handed whole to the SDK, an event, a permission answer, or (`getStatusSnapshotSource`) spread into the backend's status input.
- `member` 37: SDK and wire shapes and members read through an interface. Three only tests use: `hasCompletedTurn`, `processState`, `setCachedModuleForTesting` (FU-005).
- `return` 5: E9's two kept values, and three generic SDK-call wrappers whose result is used.
- `supplied` 15: SDK shapes and options tests set (FU-002, FU-005). `integrationRunAccess` and `providerRelayAccess` are false leads: the session manager supplies them in a literal without a declared type, which the script does not count. `systemInstructionCaptureService` is set by tests only (FU-005).

Tests, 62 leads: two export-only names of the fake SDK helper; one discriminant handed whole to the SDK; `key-all` and `member` leads of frames and test doubles read whole or through an interface; `return` values that pass through a generic wrapper or a callback; three optional properties of types that describe what arrives, all read.

The scan does not see conditions that can never hold, values that change nothing (a trim, a fallback), or unused locals and imports. Locals and imports: IMP-09 and IMP-20. The rest: the design's scans on the 23 source files (SD-05) and my reading.

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md, "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`; no stored or exchanged shape changes.

## Environment Or Dependency Notes

- Linux aarch64 container, Node v22.23.5, checks under `env -i` with an empty HOME. `pnpm` is not on `PATH`; a corepack shim stood in. No dependency change. No provider call with a key; no user node or data touched.

## Test Impact Plan

Written before any code change, from `TEST-CATALOG.md`; rows for SR-005 added in IR-003. S = `autobyteus-server-ts`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `claude-runtime` | All source files are the Claude SDK client and the Claude backend | 3 (the interrupt outcome loses `stillQueued`; a streaming session loses `requestClose`; the coordinator loses `processToolLifecycleChunk`) |
| `work-journal` | Its stopped-call suite fakes the interrupt outcome and drives the Claude session | 3 |
| `secrets` | A live suite there closes its session with the removed method | 3 |
| `token-usage` | Seven tests import a touched file (token usage reading) | — |
| `teams`, `agent-runs`, `user-files` | Their tests import a touched file | — |
| `llm-providers` | The Claude model catalog reads through the SDK client (`claude` in the path, AC-003) | — |
| `others` | Every ticket; holds `test-support/conversation-order`, which imports the Claude event converter and compaction tracker (TESTING.md asks for `test:conversation-order`), and architecture tests | — |

Unaffected areas: the groups not picked.

- No changed name, contract or owner reaches their tests (search below): every other group.
- Named `claude` but not picked, because no changed name, contract or owner reaches them: `app-pages`, `autobyteus-runtime`, `runtime-accounts`, `ts-llm`, `ts-agent`, `build-release`. Their server files, where there are any, are still in the run below: the `runtime-accounts` one ran and passed, the live ones skip by their gates.

Search: `git grep -lw <name> -- S/tests autobyteus-web/tests autobyteus-web/stores test-support autobyteus-ts/tests`.

| Name Or Owner | Tests Found |
| --- | --- |
| `claude-runtime-shared` (moved: the four readers, the package name, `ClaudeSdkPermissionMode`, `toLowerTrimmed`, `logger.error`) | 4 tests import it, only for `logger` and `ClaudeSessionEvent`, which stay |
| `resolveClaudePermissionMode` | `claude-session-config.test.ts` |
| `requestToolApprovalDecision` | `claude-session-tool-gating.test.ts` (a stand-in) |
| `stillQueued` | `claude-sdk-streaming-session.test.ts`, `claude-session.test.ts`, `work-journal-claude-stopped-call.test.ts`, `tests/helpers/fake-claude-streaming-sdk.ts` |
| `requestClose` | `real-e2e-provider-capabilities.e2e.test.ts`, `claude-sdk-client.integration.test.ts`, `claude-sdk-streaming-session.test.ts`; the test double's own member, read by `claude-session.test.ts` and `claude-session-manager.test.ts` |
| `CLAUDE_AGENT_SDK_MODULE_NAME`, `ClaudeSdkPermissionMode`, `toLowerTrimmed`, `resolveClaudeIncrementalDelta`, `createStatusEvent`, `normalizeToolNameForEvent` | None |
| `debugFile` | `claude-sdk-session-opening.test.ts` (the SDK's own option) |
| `processToolLifecycleChunk` | `claude-session-tool-use-coordinator.test.ts` (6 calls), `claude-session-tool-gating.test.ts` (a stand-in) |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `claude-sdk-values.test.ts` | `claude-runtime` | Add | REQ-001, REQ-002 | The readers get their own owner; no test read them directly |
| Two cases for the result's remaining text | `claude-runtime` | Add | AC-002 | The one function SD-01 rewrites |
| A case for what `release()` closes | `claude-runtime` | Add | DEC-005 | It is now the only way to close a session |
| The `resolveClaudePermissionMode` case | `claude-runtime` | Stale / Remove | E9 | The function goes; the bootstrapper's tests hold the value |
| Stand-ins and expectations with `stillQueued`, `requestClose`, `requestToolApprovalDecision` | `claude-runtime`, `work-journal`, `secrets` | Needs Update | E9, DEC-005 | Removed members |
| The six calls of `processToolLifecycleChunk` and the stand-in | `claude-runtime` | Needs Update | E9 item 11, CR-001 | Frames go in as a session sends them |
| The test double's `requestClose` | `claude-runtime` | Still Valid | AR-003 | Its own record that a session was closed |
| All other tests of the picked groups and the search's hits | the groups above | Still Valid | UC-002, UC-003 | Behaviour is unchanged |

- Selected to run: every server test with `claude` in its path, importing a touched file, reaching a session through the manager or backend, or driving the fake Claude SDK; `tests/architecture`; `pnpm test:conversation-order` (IMP-04, IMP-05). Live suites that need a key or a login are not run: they spend the user's credits. What needs neither was run with the network cut off (IMP-13, IMP-15).

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `claude-runtime` | 62 → 63 | Still one feature | The new file reads the values the Claude SDK returns; the other changes are to Claude session and client cases |
| `work-journal` | 27 → 27 | Still one feature | One stand-in's interrupt outcome and one unread key |
| `secrets` | 26 → 26 | Still one feature | One live case's close step |

- SR-004 and SR-005 add, move or rename no test file.

## Checks Run

Server build, suites and scans ran on `151dfdc0e4`, the last source commit; what the test cleanup reaches ran again on `2f7d10465c`. Under `env -i`, empty HOME, Linux aarch64, Node v22.23.5, uid 0, one heavy job at a time. S = `autobyteus-server-ts`. Evidence in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts build` | `151dfdc0e4` | server source | AC-002 | Pass | `IMP-01-server-build.log` | `# exit 0` |
| IMP-02 | server typecheck (`node ./scripts/typecheck.mjs` in S) | `2f7d10465c` | server source and tests | AC-004 | Pass | `IMP-02-server-typecheck.log` | `production errors: 0; test-file errors: 711 in 242 files` (baseline) |
| IMP-04 | S vitest, `--maxWorkers=2`: 92 selected files and `tests/architecture` | `151dfdc0e4` | the Claude client and backend, their callers, architecture rules | AC-003 | Pass | `IMP-04-server-suites.log` | `Test Files  89 passed \| 21 skipped (110)`, `Tests  769 passed \| 115 skipped (884)`; the skips are gates (three of them run in IMP-13, two in IMP-15) |
| IMP-05 | `pnpm test:conversation-order --maxWorkers=2` | `151dfdc0e4` | Claude event converter and compaction tracker into the web's order | UC-002 | Pass | `IMP-05-conversation-order.log` | `Tests  85 passed (85)`, `[guard:web-boundary] Passed.` |
| IMP-06 | `pnpm check:module-cycles --ticket` | `151dfdc0e4` | the committed tree | AC-004 | Pass | `IMP-06-module-cycles.log` | `depth 1 75 -> 74; depth 2 217 -> 216; depth 3 248 -> 247`, `new reciprocal folder pairs: 0`, `review: no finding` |
| IMP-08 | searches of AC-001, with E9 items 10-16. On the parent `803906a867` each check of items 11-16 finds its case | `151dfdc0e4` | the repository | AC-001 | Pass | `IMP-08-ac001-search.log` | `fail=0`; `count: 1` for the package name |
| IMP-09 | `tsc -p tsconfig.build.json --noEmit --noUnusedLocals --noUnusedParameters` | `151dfdc0e4` | server source | AC-001 | Pass | `IMP-09-unused-names.log` | none of the 23 touched source files among the 39 pre-existing lines (the command exits 2 on those) |
| IMP-10 | emitted JavaScript per touched source file, base against head; head against the built `dist`; changed lines against SD-03 | `151dfdc0e4` | 23 source files | AC-002 | Pass | `IMP-10-emitted-js.log` | `equals the transpiled HEAD source in 23 of 23`; differs in 22 (`claude-session-state-input.ts` is types only), with the same 259 removed and added lines as SD-03 |
| IMP-11 | the built client loads the real SDK; a copy with another package name as control | `4e67588732` | `loadModuleSafe`, unchanged since | AC-003, UC-003 | Pass | `IMP-11-real-sdk-load.log` | `typeof query = function`; control `no SDK` |
| IMP-12 | `unused-scan` over the 23 changed source files and the 12 changed test files | `151dfdc0e4` (`src`), `2f7d10465c` (tests) | changed files | REQ-001 | Pass | `IMP-12-unused-scan-*.log` | `leads: 111` in `src`, `leads: 62` in tests; rulings above |
| IMP-13 | `RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK`, `RUN_CLAUDE_RESTORE_LOOPBACK`, `RUN_CLAUDE_CLI_INTEGRATION`: real `claude` 2.1.358 through the real SDK, scripted model on loopback, in a network namespace with loopback only | `151dfdc0e4` | built server, CLI, SDK: tools, Stop, move to background, restore, ending a run | UC-002, UC-003 | Pass | `IMP-13-real-cli-scripted-model.log` | `private network: loopback only`, `2.1.358 (Claude Code)`, `Test Files  3 passed (3)`, `Tests  12 passed (12)` |
| IMP-15 | `RUN_CLAUDE_E2E=1`, `-t 'without credentials\|preserves live descriptions'`: the not-signed-in cases of `claude-agent-auth-marker-reply` on both CLIs, and `claude-model-catalog.integration`; loopback only, no key, no login | `151dfdc0e4` | session error path; model list through the SDK client | UC-002, AC-003 | Auth: Pass (2 cases). Catalog: not run under the conditions it needs (signed in); signed out it fails, as base code does (IMP-16) | `IMP-15-real-cli-no-credentials.log` | `Tests  1 failed \| 2 passed \| 2 skipped (5)`, `missing live Claude alias 'default'` |
| IMP-16 | `ClaudeModelCatalog.listModels()` with the same CLI, on head source and on base source (`751733192f`, then restored) | `151dfdc0e4` | model catalog, SDK client, normalizer, readers | AC-002, AC-003 | Pass | `IMP-16-model-list-base-vs-head.log` | `cmp: identical` (`opus fable sonnet haiku`) |
| IMP-17 | licensing, artifact hygiene, Secret Gate, test catalog, on the documents commit | `GATES_COMMIT` | the branch | — | Pass | `IMP-17-gate-*.log` | each `# exit 0`; `secret gate: PASS` |
| IMP-19 | S vitest: the 12 test files that import the fake Claude SDK helper or that the cleanup edits | `2f7d10465c` | the edited tests and helper | — | Pass | `IMP-19-edited-test-files.log` | `Test Files  11 passed \| 1 skipped (12)`, `Tests  120 passed \| 13 skipped (133)`; skipped: the live `claude-sdk-client.integration` |
| IMP-20 | `tsc -p tsconfig.tests.json --noEmit --noUnusedLocals --noUnusedParameters`, filtered to the ticket's test files | `2f7d10465c` | 12 test files | REQ-001 | Pass | `IMP-20-unused-names-tests.log` | `in the 12 test files the ticket changes: 0` (166 such lines elsewhere under `tests/`) |

- Superseded, kept as history: IMP-07 (by IMP-17), IMP-14 (the trial SR-004 then applied), IMP-18 (its files are in IMP-04).
- Reused, not rerun: the web typecheck of SD-05 (production 0, tests 84 in 34 files, baseline), run on `trial-163-crr-local`, whose tree outside `tickets/` is that of `151dfdc0e4`; no web or `test-support` file refers to a file `2f7d10465c` edits. The design's old-against-new comparison on random input and its 11 injected faults (SD-05, SD-06), on the same tree; the faults of SD-02.
- Base merged this round: `No`. `origin/personal` is at `6db0e7a26c`, two document commits of autobyteus-836 past the base, 4 files, none changed by this branch.
- Not run, and why: 16 skipped suites, and the two signed-in cases of `claude-agent-auth-marker-reply`. The skipped set is the same as in IR-002.
  - Need the test vault's provider key: `application-agent-conversation-claude-background-task`, `autobyteus-claude-5-5-live`, `claude-agent-effort-only-live`, `claude-delegated-background-task`, `claude-agent-streaming-session-lifecycle`, `claude-prompt-cache-ttl-live`, `claude-agent-run-backend-factory.integration`, `claude-sdk-client.integration`, `real-e2e-provider-capabilities`. Their "test-owned loopback provider" is a relay to the real provider (TESTING.md, "Claude Code").
  - Need a signed-in CLI: `claude-monitor-tool`, `claude-self-turn-input`, `claude-team-member-background-task`.
  - Send real model turns: `claude-self-started-turn-lifecycle`, `claude-agent-compaction-rotation`, `claude-agent-background-task`, `claude-team-inter-agent-roundtrip`.
  - `claude-model-catalog.integration`, under the conditions it needs (signed in). Also macOS and Windows.

## Frontend Rendered-Result Check

Not Applicable: server only; no rendered surface changes.

## Downstream Coverage Hints / Suggested Scenarios

- IMP-13's three suites need no credits and are the cheapest real-CLI proof of this change. `claude-model-catalog.integration` needs a signed-in CLI: it expects a `default` row, which a signed-out one does not list (IMP-15, IMP-16).
- With the user's yes only: a run on a real Claude model that streams text, uses a tool, is interrupted and then stopped.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it: independent group pick, coverage and pass/fail. Nothing above is API/E2E sign-off.
