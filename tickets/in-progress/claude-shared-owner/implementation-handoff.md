# Implementation Handoff · autobyteus-163 (Round 38) · claude-shared-owner

## Upstream Artifact Package

All in `tickets/in-progress/claude-shared-owner/`.

- Upstream review applicability and handoff-rule result: architecture review passed (ARCH-REV-002, 9.95, AR-003 Low) under the user's standing rule that every design is reviewed. The same rule asks for an independent code review after implementation.
- Requirements doc: `requirements-doc.md` (Approved, SR-001, widened by SR-003 to SR-008). **DEC-007 says what stays, DEC-008 where the cleanup stops, DEC-009 how a later find is handled.**
- Investigation notes: `investigation-notes.md` (E9 dead code, items 1-33; E10 reader copies; E11, E12 the trials)
- Solution revision record: `solution-revision-record.md` (SR-001 to SR-008)
- Design spec: `design-spec.md`
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01` to `SD-10`, `evidence/CRR-003-trial.diff`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `code-review-report.md` and `code-review-revision-record.md` (CRR-003, Fail: CR-004); `solution-handoff.md` (SR-008)

## Current Implementation Summary

`runtime-management` no longer imports `agent-execution`, the touched files carry no copy of the moved readers, and the dead code found in them is gone (E9 items 1-33), within DEC-007 and DEC-008.

The code is five of the designer's diffs and one of the reviewer's applied unchanged, one line of mine, and test-only edits:

- `evidence/SD-01-trial.diff` (`4e67588732`): the move. The four readers of SDK values have their own file, `runtime-management/claude/client/claude-sdk-values.ts`; the SDK's package name is a local constant of `claude-sdk-client.ts`; the SDK's `PermissionMode` replaces our `ClaudeSdkPermissionMode`; the client's folder calls `console` directly.
- `evidence/IMP-14-dead-returns-proposal.diff` (SR-004, `fe6fc0f230`): two returned values nobody reads.
- `evidence/SD-04-sr005.diff` (SR-005, `151dfdc0e4`): CR-001, CR-002 and E9 items 11-16, E10.
- `2f7d10465c` (mine, test files only): six pieces nothing uses, in test files the ticket touches. CRR-002 accepted it.
- `evidence/SD-07-sr006.diff` (SR-006, `b202275d80`): CR-003's eight pieces and five more of the same kind (E9 items 17-29). The tree outside `tickets/` is that of `trial-163-sr006-local`.
- `evidence/SD-10-mcp-marker.diff` and three test defaults (SR-007, `5a1997c52e`): E9 item 30, my question A; the defaults are my question C.
- `evidence/CRR-003-trial.diff` (SR-008, `8133ee5a26`): CR-004's two pieces (E9 items 31, 32).
- `b5ed60369e` (mine, under DEC-009): E9 item 33, one line of the tool-use coordinator.

Commits on `codex/claude-shared-owner` (not pushed):

| Commit | What |
| --- | --- |
| `eeb4f336f9` to `3c5d8adbd4` | Design and architecture review documents |
| `411a890fdf` | The Test Impact Plan, before any code |
| `4e67588732` | SD-01: source and tests, 32 files |
| `81de831f95` to `1621fce107` | IR-001 documents; SR-004 documents |
| `fe6fc0f230` | SR-004: 1 source file, +3/-6 |
| `7639d50f29` to `803906a867` | IR-002 documents; code review CRR-001; SR-005 documents |
| `151dfdc0e4`, `2f7d10465c` | SR-005: 14 files, +60/-129; test cleanup: 5 files, +9/-15 |
| `42ff5b2b78` to `c122799f28` | IR-003 documents; code review CRR-002; SR-006 documents |
| `b202275d80` | SR-006: 9 source and 4 test files, +37/-105 |
| `cb72194798`, `77d3d97ad0` | Check evidence on `b202275d80`; SR-007 documents |
| `5a1997c52e` | SR-007: 3 source and 4 test files, +7/-85 |
| `7947d4ffb7`, `c43ab8854a` | IR-004 documents |
| `41557c2a3a`, `7680534200` | Code review CRR-003; SR-008 documents |
| `8133ee5a26` | SR-008: 2 source files, +2/-5 |
| `b5ed60369e` | E9 item 33: 1 source file, -1; its E9 row; FU-005 |
| the commits above it | Documents and evidence of IR-005 |

Against base `751733192f`, outside `tickets/`: 40 files, +264/-519 (25 source files +143/-445; 15 test files +121/-74).

- Implementation cycle: `Rework`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-005`
- Related solution revision IDs: SR-001 to SR-008
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review revision IDs: CRR-001 to CRR-003
- Related API/E2E / delivery revision IDs: N/A
- Triggering finding IDs: CR-004 (earlier: CR-001 to CR-003, DI-01, resolved)

## Where The Designer Asks You To Look

- **DEC-007** (`requirements-doc.md`): checks that may look unneeded and stay. Values the SDK sends; checks the compiler needs; refusals of a wrong public call; the two settle-once guards (`finalize` in the coordinator, `settle` in the turn tracker); the converter's reading of loose event `params`, except fields no event has.
- **DEC-008**: `agent-tools/mcp/mcp-tool-source.ts` and `mcp-effective-tool-result-projector.ts` lose only what E9 item 30 left without a user. The rest of `McpEffectiveResultSource` is unused too and stays, because removing it changes Codex, Grok and DeepSeek: a recorded deviation from Principle 17, FU-008.
- **DEC-009**: I removed one piece under it, E9 item 33. In `finalize` of the tool-use coordinator, `timeoutHandle = null` was written and never read: only `finalize` reads the handle, and it returns at once after its first call. It is in one of the 23 files, changes no behaviour and touches no other source file; its E9 row is in the same commit.

## CRR-003 Finding · resolved

**CR-004**, two pieces that never apply: gone, by the reviewer's own diff, each checked against its caller:

- `createEvent`, the one caller of `deriveClaudeAgentRunStatusHint`, asks only when the event type is not `ERROR`.
- `resolveClaudeTurnTerminalError`, the one place that builds a not-signed-in failure, always fills `details`.

## CRR-002 Finding · resolved

**CR-003**, the eight pieces: gone (E9 items 17-24), with five the designer found (25-29) and one I found (30). I checked each against its callers before committing:

- Text projector: every caller of `emitTextDelta` passes a non-empty text, a full-message or result segment is completed in the step that fills it, and only `finishTurn` completes the generic segment. So `aggregate`, the empty-delta check and the completed or empty checks could never hold.
- Only `ClaudeSession.handleFrame` calls `ClaudeTurnTracker.observe`, after returning for `stream_event`, and the tracker hands on only `asObject` records.
- `canUseTool` and `stderr` are set after `buildQueryOptions` under the same conditions as before; `claude-sdk-client.test.ts` pins both ("passes the session's canUseTool callback through…", "forwards stderr diagnostics callback…").
- The two producers of a segment's end write none of the four removed fields.
- The tool-completed event is built in one place, with none of the fields the MCP marker check read, and the converter was that check's only caller in `src`.

CR-001 and CR-002 were resolved in IR-003 (CRR-002 confirms it).

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"; design-review-report.md, "Routing Classification Review"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 25 source files, 2 of them with type-only changes; no API, stored shape, dependency or build input changes; one folder pair less, none new; emitted JavaScript differs only as AC-002 lists.
- Selected route: `Code Reviewer`. Small/Low alone would go to API/E2E; the user's standing rule asks for an independent code review after implementation, and CRR-003 returns here.
- Lightweight implementation self-review completed for the direct route: `Not Applicable` (code review is selected)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

C = `autobyteus-server-ts/src/runtime-management/claude/client`; A = `autobyteus-server-ts/src/agent-execution/backends/claude`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | The SDK client depends on nothing in `agent-execution` | `C/claude-sdk-client.ts`, `claude-sdk-control-query.ts`, `claude-sdk-model-normalizer.ts`, `claude-sdk-streaming-session.ts` → `C/claude-sdk-values.ts`; the files of A import the readers from C | AC-001, AC-004: the pair is gone at depths 1, 2 and 3 |
| UC-002 | A run on Claude is unchanged | SDK message → `claude-sdk-streaming-session.ts` → `A/session/claude-session.ts` → content-block processor, tool-use coordinator, text segment projector → `A/events/claude-session-event-converter.ts` → (MCP tool results) `agent-tools/mcp` projector | Same events. IMP-13 drove it with the real CLI and a scripted model (`b202275d80`) |
| UC-003 | Model list and sign-in check are unchanged | `ClaudeSdkClient` → `claude-sdk-control-query.ts` → `claude-sdk-model-normalizer.ts` | Model list byte-identical to base (IMP-16) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `runtime-management/claude/client/`: the new values file, the client, control query, model normalizer, executable path, streaming session.
- `agent-execution/backends/claude/`: the session, its tool-use coordinator, content-block processor, output events, text segment projector, token usage, turn tracker, background-task registry, the event converter, `claude-runtime-shared.ts`, the session config, and import lines elsewhere.
- `agent-tools/mcp/`: the wire-name helpers and the result projector's source type (SR-007).

## Important Assumptions

- `PermissionMode` allows `dontAsk` and `auto`, which ours did not. Nothing passes them: both session settings are built from `DEFAULT_CLAUDE_PERMISSION_MODE` (DEC-002, design "Key Tradeoffs").

## Known Risks

- The two live suites whose close step changed (`real-e2e-provider-capabilities`, `claude-sdk-client.integration`) are type-checked, not run: they spend the user's credits. The same holds for my `nextResult` edit in the second.
- `TESTING.md`, "Runtime offers and agent launches", asks for an agent start on the real CLI before merging a change to how agents run on a runtime. IMP-13 did that on `b202275d80` with CLI 2.1.358 and a scripted model on loopback. I did not repeat it for `b5ed60369e`, as SR-007 and SR-008 say: what left the Claude path since is branches that never ran and a write nobody read. No paid model was called.
- Four faults in the touched code have no test, on the base either (E8): a wrong SDK package name (covered here by IMP-11), a lost debug-log line, a lost warning about an unusable Claude path, a status event without its status.
- `handleFrame` compares the raw `type` with `stream_event`, the turn tracker trims it. With `stream_event` gone from the tracker's list, the two differ only for a padded type, which the SDK's literal type rules out. The designer's old-against-new comparison does not cover this item (E9 20).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Refactor (a dependency cycle between two folders)
- Reviewed root-cause classification: File Placement Or Responsibility Drift
- Reviewed refactor decision: `Refactor Needed Now`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None` (no re-export, no alias)
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`: E9 items 1-33 and nine test pieces (six in `2f7d10465c`, three defaults in `5a1997c52e`), except what DEC-007 keeps and DEC-008 defers.
- Dead code found elsewhere, added to `follow-ups.md`: none from me; FU-006 (code review), FU-007 and FU-008 (designer) are new since IR-003.
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None` (DEC-008's is the designer's)
- Changed source implementation files stayed within size guardrails: `Yes`. All under 500 non-empty lines; the three largest shrank: `claude-session.ts` 485 → 478, the tool-use coordinator 491 → 448, the event converter 468 → 429.

### Held against DEC-007 and left

- The compaction events' `params.result` and `params.reason` have no production reader; tests assert them (the FU-002 kind, out of scope).
- The converter drops some `params` the builders write, for example `sessionId` on segment events and `turnId` on the status event. That is event data, not a check or fallback; typing the events is FU-007.
- From the IR-005 read, pieces that can look dead and stay:
  - `buildQueryOptions` leaves out an empty `systemPrompt`. The one producer never writes an empty one; only tests pass `""`. The kind of C-18, added to FU-005.
  - The call-usage tracker's check for a `stream_event` frame, and `requestInterrupt`'s guard against a second request: a public method refusing a wrong or repeated call (DEC-007 c).
  - `finishTurn` forgetting the open segment: it completes it once only (DEC-007 c).
  - `messagePayload ?? {}` in the content-block processor and `?? null` on the two relay arguments in the session: the compiler needs them (DEC-007 b).
  - The frame-type check of `buildClaudeTokenUsageEvent`: its one caller passes `result` frames, and the check belongs to the nested `result` reading that E9 item 26 keeps.

### Leads of `unused-scan` (IMP-12)

`src`, 117 leads:

- `default` 1: `approval` of `handleToolPermissionCheck` (FU-005).
- `export-local` 21: names exported although only their own file uses them (FU-002).
- `key-all` 36: objects handed whole to the SDK, an event, a permission answer, the backend's status input, or (the four in the MCP projector) the application's tool result.
- `member` 39: SDK and wire shapes and members read through an interface. Three only tests use: `hasCompletedTurn`, `processState`, `setCachedModuleForTesting` (FU-005). Four are the fields of `McpEffectiveResultSource` (DEC-008, FU-008).
- `return` 5: two values E9 keeps, and three generic SDK-call wrappers whose result is used.
- `supplied` 15: SDK shapes and options tests set (FU-002, FU-005). `integrationRunAccess` and `providerRelayAccess` are false leads: the session manager supplies them in a literal without a declared type, which the script does not count.

Tests, 133 leads and no unused default or parameter: two export-only names of the fake SDK helper; one `key` discriminant handed whole to the SDK; `key-all` and `member` leads of frames, fixture rows and test doubles read whole or through loose records; `return` values of list-recording callbacks and generic wrappers; three optional properties of types that describe what arrives.

The scan does not see conditions that can never hold or values that change nothing. For those: the designer's scans and comparison of the converter's fields with the builders' (E9), the reviewer's branch coverage (CRR-003), and my read of all 23 files whole (4207 lines, on `c43ab8854a` with CR-004's diff in mind). My read looked for what coverage cannot show, a condition a test reaches but no caller in `src` can meet, and for writes nobody reads. It gave E9 item 33 and one line for FU-005. Unused locals and imports: IMP-09, IMP-20.

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: design-spec.md, "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`; no stored or exchanged shape changes.

## Environment Or Dependency Notes

- Linux aarch64 container, Node v22.23.5, checks under `env -i` with an empty HOME. `pnpm` is not on `PATH`; a corepack shim stood in. No dependency change. No provider call with a key; no user node or data touched.

## Test Impact Plan

Written before any code change, from `TEST-CATALOG.md`; grown in IR-003 and IR-004. S = `autobyteus-server-ts`.

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `claude-runtime` | Most source files are the Claude SDK client and the Claude backend | 3 (the interrupt outcome loses `stillQueued`; a streaming session loses `requestClose`; the coordinator loses `processToolLifecycleChunk`) |
| `work-journal` | Its stopped-call suite fakes the interrupt outcome and drives the Claude session | 3 |
| `secrets` | A live suite there closes its session with the removed method | 3 |
| `agent-tools` | SR-007 changes `agent-tools/mcp` and its projector test | — |
| `codex-runtime`, `grok-runtime`, `deepseek-runtime` | Their tool projections use the two `agent-tools/mcp` files | — |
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
| `CLAUDE_AGENT_SDK_MODULE_NAME`, `ClaudeSdkPermissionMode`, `toLowerTrimmed`, `resolveClaudeIncrementalDelta`, `createStatusEvent`, `normalizeToolNameForEvent`, `isClaudeTurnTerminalChunk`, `resolveFunction`, `processChunk`, `openGenericStreamSegmentId`, `nonEmpty`, `buildQueryOptions` | None |
| `debugFile` | `claude-sdk-session-opening.test.ts` (the SDK's own option) |
| `processToolLifecycleChunk` | `claude-session-tool-use-coordinator.test.ts` (6 calls), `claude-session-tool-gating.test.ts` (a stand-in) |
| `resolveClaudeTurnTerminalError`, `isClaudeNoCredential` | `claude-session-output-events.test.ts` |
| `buildClaudeTokenUsageEvent` (parameter type narrows) | `claude-session-token-usage.test.ts` and 7 token-usage tests |
| `stream_event` in the tracker's frame kinds | `claude-turn-tracker.test.ts` |
| `hasExplicitProviderMcpMarker`, `isMcpMarkerString`, `explicit_provider_mcp_marker` | `mcp-effective-tool-result-projector.test.ts` |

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
| The expectation that an `assistant` frame is no terminal error | `claude-runtime` | Stale / Remove | E9 item 27 | The function now takes `result` frames only |
| `stream_event` in the tracker test's content kinds; two helpers typed `unknown` | `claude-runtime` | Needs Update | E9 items 20, 25, 26 | The list and the parameter type changed |
| The explicit-marker case of the projector test | `agent-tools` | Stale / Remove | E9 item 30 | The function goes |
| Three unused defaults of test helpers | `claude-runtime`, `work-journal` | Needs Update | SR-007 | Every call passes the argument |
| All other tests of the picked groups and the search's hits | the groups above | Still Valid | UC-002, UC-003 | Behaviour is unchanged |

- IR-005 changes no test: every test of the picked groups is `Still Valid`.
- Selected to run: every server test with `claude` in its path, importing a touched file, reaching a session through the manager or backend, or driving the fake Claude SDK; `tests/unit` and `tests/integration` of `agent-tools/mcp` and the unit folders of the Codex, Grok and DeepSeek backends (SR-007); `tests/architecture`; `pnpm test:conversation-order` (IMP-04, IMP-05). Live suites that need a key or a login are not run: they spend the user's credits. What needs neither was run with the network cut off (IMP-13, IMP-15).

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `claude-runtime` | 62 → 63 | Still one feature | The new file reads the values the Claude SDK returns; the other changes are to Claude session and client cases |
| `work-journal` | 27 → 27 | Still one feature | One stand-in's interrupt outcome, one unread key, one default |
| `secrets` | 26 → 26 | Still one feature | One live case's close step |
| `agent-tools` | 21 → 21 | Still one feature | One case less in the projector test |

- No test file was moved or renamed; the one added is from IR-001.

## Checks Run

Build, typecheck, suites, comparisons and scans ran on `b5ed60369e`, the last source commit. The cycle check and the unused names in test files ran on `5a1997c52e`, the real-CLI checks and the conversation order on `b202275d80`; what changed since does not reach them. Under `env -i`, empty HOME, Linux aarch64, Node v22.23.5, uid 0, one heavy job at a time. S = `autobyteus-server-ts`. Evidence in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `pnpm -C autobyteus-server-ts build` | `b5ed60369e` | server source | AC-002 | Pass | `IMP-01-server-build.log` | `# exit 0` |
| IMP-02 | server typecheck (`node ./scripts/typecheck.mjs` in S) | `b5ed60369e` | server source and tests | AC-004 | Pass | `IMP-02-server-typecheck.log` | `production errors: 0; test-file errors: 711 in 242 files` (baseline) |
| IMP-04 | S vitest, `--maxWorkers=2`: 140 selected files and `tests/architecture` | `b5ed60369e` | the Claude client and backend, their callers, `agent-tools/mcp`, the Codex, Grok and DeepSeek backends, architecture rules | AC-003 | Pass | `IMP-04-server-suites.log` | `Test Files  137 passed \| 21 skipped (158)`, `Tests  1390 passed \| 115 skipped (1505)`; the skips are gates, the same 21 files as on `b202275d80` (three of them run in IMP-13, two in IMP-15) |
| IMP-05 | `pnpm test:conversation-order --maxWorkers=2` | `b202275d80` | Claude event converter and compaction tracker into the web's order | UC-002 | Pass | `IMP-05-conversation-order.log` | `Tests  85 passed (85)`, `[guard:web-boundary] Passed.` |
| IMP-06 | `pnpm check:module-cycles --ticket` | `5a1997c52e` | the committed tree | AC-004 | Pass | `IMP-06-module-cycles.log` | `depth 1 75 -> 74; depth 2 217 -> 216; depth 3 248 -> 247`, `new reciprocal folder pairs: 0`, `review: no finding` |
| IMP-08 | searches of AC-001, with E9 items 10-33. Each check of items 17-29 finds its case on `c122799f28`, item 30 on `cb72194798`, items 31-33 on `c43ab8854a` | `b5ed60369e` | the repository | AC-001 | Pass | `IMP-08-ac001-search.log` | `fail=0`; `count: 1` for the package name |
| IMP-09 | `tsc -p tsconfig.build.json --noEmit --noUnusedLocals --noUnusedParameters` | `b5ed60369e` | server source | AC-001 | Pass | `IMP-09-unused-names.log` | none of the 25 touched source files among the 39 pre-existing lines (the command exits 2 on those) |
| IMP-10 | emitted JavaScript per touched source file, base against head; head against the built `dist`; changed lines against SD-03, which I renewed for 25 files (see below) | `b5ed60369e` | 25 source files | AC-002 | Pass | `IMP-10-emitted-js.log`, `SD-03-emitted-js.diff` | `equals the transpiled HEAD source in 25 of 25`; `differs in 23` (two files are types only); the same 433 changed lines as SD-03 (427 in IR-004, and the 6 lines removed since) |
| IMP-11 | the built client loads the real SDK; a copy with another package name as control | `b202275d80` | `loadModuleSafe` | AC-003, UC-003 | Pass | `IMP-11-real-sdk-load.log` | `typeof query = function`; control `no SDK` |
| IMP-12 | `unused-scan` over the 25 changed source files and the 15 changed test files | `b5ed60369e` | changed files | REQ-001 | Pass | `IMP-12-unused-scan-*.log` | `leads: 117` in `src`, `leads: 133` in tests; rulings above |
| IMP-13 | `RUN_CLAUDE_BUSY_MESSAGE_LOOPBACK`, `RUN_CLAUDE_RESTORE_LOOPBACK`, `RUN_CLAUDE_CLI_INTEGRATION`: real `claude` 2.1.358 through the real SDK, scripted model on loopback, in a network namespace with loopback only | `b202275d80` | built server, CLI, SDK: tools, Stop, move to background, restore, ending a run | UC-002, UC-003 | Pass | `IMP-13-real-cli-scripted-model.log` | `private network: loopback only`, `2.1.358 (Claude Code)`, `Test Files  3 passed (3)`, `Tests  12 passed (12)` |
| IMP-15 | `RUN_CLAUDE_E2E=1`, `-t 'without credentials\|preserves live descriptions'`: the not-signed-in cases of `claude-agent-auth-marker-reply` on both CLIs, and `claude-model-catalog.integration`; loopback only, no key, no login | `b202275d80` | session error path; model list through the SDK client | UC-002, AC-003 | Auth: Pass (2 cases). Catalog: not run under the conditions it needs (signed in); signed out it fails, as base code does (IMP-16) | `IMP-15-real-cli-no-credentials.log` | `Tests  1 failed \| 2 passed \| 2 skipped (5)`, `missing live Claude alias 'default'` |
| IMP-16 | `ClaudeModelCatalog.listModels()` with the same CLI, on head source and on base source (`751733192f`, then restored) | `b202275d80` | model catalog, SDK client, normalizer, readers | AC-002, AC-003 | Pass | `IMP-16-model-list-base-vs-head.log` | `cmp: identical` (`opus fable sonnet haiku`) |
| IMP-17 | licensing, artifact hygiene, Secret Gate, test catalog, on the documents commit | `7947d4ffb7` | the branch | — | `Pass` | `IMP-17-gate-*.log` | each `# exit 0`; `secret gate: PASS` |
| IMP-20 | `tsc -p tsconfig.tests.json --noEmit --noUnusedLocals --noUnusedParameters`, filtered to the ticket's test files | `5a1997c52e` | 15 test files | REQ-001 | Pass | `IMP-20-unused-names-tests.log` | `unused-name lines in them: 0` (166 such lines elsewhere under `tests/`) |

- **SD-03 is now mine.** I renewed it again for IR-005. Against IR-004's copy, three entries change, the three files touched: the event converter, the output events and the coordinator. IMP-10's match with it compares two scripts of mine.
- Superseded, kept as history: IMP-07 (by IMP-17), IMP-14 (the trial SR-004 then applied), IMP-18 and IMP-19 (their files are in IMP-04).
- Reused, not rerun: IMP-05, IMP-11, IMP-13, IMP-15, IMP-16 from `b202275d80`; IMP-06 and IMP-20 from `5a1997c52e`. Since then no import, no event content, no test file and nothing under `runtime-management` changed; what left is a removed function, a type member, branches that never ran and a write nobody read. SR-007 and SR-008 say the same for the cycle check, the real-CLI suites and the conversation order. The web typecheck of SD-05 (production 0, tests 84 in 34 files, baseline): no web or `test-support` file changed since. The designer's old-against-new comparison (SD-09) holds for what it covers.
- Base merged this round: `No`. `origin/personal` is still at `6db0e7a26c`, two document commits of autobyteus-836 past the base, none of their files changed by this branch.
- Not run, and why: 16 skipped suites, and the two signed-in cases of `claude-agent-auth-marker-reply`. The skipped set is the same as in IR-002.
  - Need the test vault's provider key: `application-agent-conversation-claude-background-task`, `autobyteus-claude-5-5-live`, `claude-agent-effort-only-live`, `claude-delegated-background-task`, `claude-agent-streaming-session-lifecycle`, `claude-prompt-cache-ttl-live`, `claude-agent-run-backend-factory.integration`, `claude-sdk-client.integration`, `real-e2e-provider-capabilities`. Their "test-owned loopback provider" is a relay to the real provider (TESTING.md, "Claude Code").
  - Need a signed-in CLI: `claude-monitor-tool`, `claude-self-turn-input`, `claude-team-member-background-task`.
  - Send real model turns: `claude-self-started-turn-lifecycle`, `claude-agent-compaction-rotation`, `claude-agent-background-task`, `claude-team-inter-agent-roundtrip`.
  - `claude-model-catalog.integration`, under the conditions it needs (signed in). Also macOS and Windows.

## Frontend Rendered-Result Check

Not Applicable: server only; no rendered surface changes.

## Downstream Coverage Hints / Suggested Scenarios

- IMP-13's three suites need no credits and are the cheapest real-CLI proof of this change. `claude-model-catalog.integration` needs a signed-in CLI: it expects a `default` row, which a signed-out one does not list (IMP-15, IMP-16).
- With the user's yes only: a run on a real Claude model that streams text, uses a tool (an MCP tool among them), is interrupted and then stopped.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of it: independent group pick, coverage and pass/fail. Nothing above is API/E2E sign-off.
