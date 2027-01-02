# Investigation Notes · Round 38 · claude-shared-owner

## Initial Request And Clarifications

- Task **autobyteus-163** (Round 38, part of autobyteus-98) from /project_task_manager, IN_PROGRESS. Re-read before this hand-off: unchanged, no comment.
- WHY NOW (Task text): the code reviewer suggested giving the two-way folder dependencies priority. The user: "Yeah, yeah, I think your suggestion is good. Give it more sweeps. It's not like we have to do it step by step."
- WHAT (Task text): "`agent-execution` imports `runtime-management` in 119 places; 4 files under `runtime-management/claude/client` import back, all from `agent-execution/backends/claude/claude-runtime-shared.ts` (small value helpers, a logger, the SDK module name). Give what they need its right owner, so that only one direction remains. Counted on 952947ea34 by reading imports; not trialled. Measure again at the start."
- CONSTRAINTS (Task text): "No behaviour change. Architecture review and code review. No release or tag. Do not touch the user's running agents or real data; do not restart or update a running node. Rule files: correct a statement this round makes wrong; a new rule comes to me with exact wording."
- DONE WHEN (Task text): "This pair is gone at depth 1, no new pair at any depth, typecheck at baseline, touched tests green, merged on `personal`, worktree and branch cleaned up, follow-ups recorded. Expected Small / Low."
- User, 2026-12-31, after a power cut: "Continue, that was the power off." The worktree had been half made; it was removed (no changes, no commits) and made again.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/claude-shared-owner`, branch `codex/claude-shared-owner`, from origin/personal `751733192f`. `personal` had not moved when this was written.

## Evidence

C = `autobyteus-server-ts/src/runtime-management/claude/client`; A = `autobyteus-server-ts/src/agent-execution/backends/claude`. Line numbers are of the base.

| ID | Finding | Source |
| --- | --- | --- |
| E1 | 120 imports `agent-execution` → `runtime-management`. Back: 4 files, all from `A/claude-runtime-shared.ts`: `C/claude-sdk-client.ts:9–14`, `claude-sdk-control-query.ts:2`, `claude-sdk-model-normalizer.ts:6`, `claude-sdk-streaming-session.ts:1`. | `grep` |
| E2 | The file holds four value readers (`asObject`, `asString`, `asNonEmptyRawString`, `asArray`), the SDK's package name, the permission type, a `logger`, the type `ClaudeSessionEvent` and `toLowerTrimmed`. The client uses `asObject`, `asString`, the name, the type and `logger`. 13 files of the backend use the readers. | Read; `git grep` |
| E3 | `toLowerTrimmed` has no user in source, tests, web or scripts. The package name has one: `claude-sdk-client.ts`. | `git grep` |
| E4 | `C/claude-sdk-executable-path.ts:17` has its own, identical `asString`. | Read |
| E5 | The SDK exports `PermissionMode` (`sdk.d.ts:2411`): our four values plus `dontAsk` and `auto`. The product uses only `"default"`. With our type placed in `claude-sdk-client.ts`, the cycle check reported `claude-session-config.ts` as new in the 454-file import cycle; with the SDK's type there is no finding. | Read; cycle check on both trial versions |
| E6 | `A/claude-workspace-resolver.ts` and `A/session/claude-session-event-debug.ts` have private readers too; the second one's answer differently. About 60 such private helpers exist in the server. Not needed for this pair. | `grep` |
| E7 | The trial (SR-003): pair gone at depths 1, 2 and 3; 75/217/248 → 74/216/247; 0 new; no finding. Both typechecks at baseline. Build passes. 99 test files: 78 passed, 21 skipped by their live gates; 582 tests passed, 115 skipped. Two tests were added to one file after that run; it passes (24). Emitted JavaScript differs as AC-002 says. | SD-02, SD-03 |
| E8 | 18 faults in the touched code; 14 are caught. Not caught, as on the base: a wrong SDK package name, a lost debug-log line, a lost warning about an unusable Claude path, and a status event without its status. This change moves or keeps these four as they were; SD-03 shows it. For the first, a probe loaded the real SDK with the built client. New tests cover what nothing checked before: an array read as an object, and two cases of the result's remaining text. The old and the new function for that text gave the same answer in 264,992 cases. | SD-02 |
| E9 | Dead in the touched files, each traced in `src` and `tests`. Found by the Architecture Reviewer (ARCH-REV-001, AR-001), 1–7, by my scans, 8–9, and by the Implementation Engineer (DI-01), 10: | `git grep`; `scan-dead-members.cjs`, `scan-options.cjs`, `scan-one-value-args.cjs`, `scan-unread-literals.cjs`, `scan-impossible-conditions.cjs`, `scan-exports.cjs` |
|  | 1. `logger.error` in `A/claude-runtime-shared.ts`: nobody calls it. | |
|  | 2. `resolveClaudePermissionMode` in `A/session/claude-session-config.ts`: only its own test. Production reads `DEFAULT_CLAUDE_PERMISSION_MODE`. | |
|  | 3. `requestToolApprovalDecision` in `A/session/claude-session-tool-use-coordinator.ts`: nobody calls it. | |
|  | 4. The session option `debugFile` in `C/claude-sdk-client.ts`: nobody sets it. The log of `DEBUG_CLAUDE_AGENT_SDK` stays. | |
|  | 5. `stillQueued` in `C/claude-sdk-streaming-session.ts`: filled, never read. | |
|  | 6. The branches of `resolveClaudeIncrementalDelta` for every `source` but `"result"` in `A/session/claude-session-output-events.ts`: its one caller passes `"result"`. | |
|  | 7. `origin` of the active turn in `A/session/claude-turn-tracker.ts`: written, never read. | |
|  | 8. `requestClose` of the streaming session in `C/claude-sdk-streaming-session.ts`: only tests call it. The opening's `release()` closes the query itself (`C/claude-sdk-session-opening.ts:39,85`). | |
|  | 9. The `payload` parameter of `createStatusEvent` in `A/events/claude-session-event-converter.ts`: its one caller leaves it out. | |
|  | 10. The values that `upsertObservedToolInvocation` and `consumeObservedToolInvocation` return in `A/session/claude-session-tool-use-coordinator.ts`: none of their five calls reads them. My scans do not look at returned values. | |
|  | Two returned values nobody reads stay. `moveCommandToBackground` passes on the SDK's own answer, whether a command was moved; dropping it would hide what the SDK said, and it runs through `claude-session-process.ts`, which this ticket does not touch. `runInClaudeSdkSessionSpawnCriticalSection` is a general queue around any operation and returns that operation's result. | |
|  | Items 11–13 are the Code Reviewer's (CRR-001, CR-001); 14–16 are from the scans repeated on all 23 files for SR-005, one of them new (`scan-noop-nullish.cjs`). | |
|  | 11. `processToolLifecycleChunk` of the tool-use coordinator, and its call in `A/session/claude-session.ts`: called only for a frame without content blocks, and it only loops over content blocks. | |
|  | 12. `null` as the tool name of an observed call in the coordinator: nothing stores it, so four checks, one condition and one fallback never apply. | |
|  | 13. Defaults every caller overrides: `autoApproveReason` of `resolveToolApprovalDecision`, `reason` of `approveTool` (coordinator and `ClaudeSession`), `seriesRestart` of `emitClaudeTokenUsageEvent`. | |
|  | 14. In `A/session/claude-session.ts`, which item 11 touches: the getters `permissionMode` and `workingDirectory`, which nobody reads, and the option `listeners` (also in `claude-session-state-input.ts`), which nobody passes. | |
|  | 15. Six fallbacks `?? null` after a value that is never undefined (`claude-runtime-message-normalizers.ts`, `claude-session-event-converter.ts`, four in `claude-text-segment-projector.ts`), and a `.trim()` after `asString`, which trims (`claude-sdk-client.ts`). | |
|  | 16. `normalizeToolNameForEvent` in `A/events/claude-session-event-converter.ts`: it repeats the empty check and the trim of the function it calls, and its last condition returns the same value either way. | |
|  | Items 17–24 are the Code Reviewer's (CRR-002, CR-003), each checked again against its callers; 25–29 are from my reading of all 23 files for SR-006. | |
|  | 17. `processChunk` of `claude-text-segment-projector.ts`: a text instead of a frame, or no frame. The session passes an object only. | |
|  | 18. There also: the option `aggregate` of `emitTextDelta` with its two cases, and the check for an empty delta. A full block is written once, into a new segment, and is never empty. | |
|  | 19. `nonEmpty` in `claude-background-task-registry.ts`: `asString` never returns an empty text. | |
|  | 20. `stream_event` among the content frames of `claude-turn-tracker.ts`: the session gives those frames to the usage tracker and returns. | |
|  | 21. The second `"Tool execution denied by user."` in the coordinator, and the `reason` of an approval: the method it calls always gives a denial its reason, and nobody reads an approval's. | |
|  | 22. `interrupted`, `reason`, `failed` and `error` of a segment's end in `claude-session-event-converter.ts`: the two events that end a segment never have them at that level; a denied tool has its reason in `metadata`. | |
|  | 23. `event.method.trim()`, twice, there: every event is built with a constant of `ClaudeSessionEventName`. | |
|  | 24. `stderr` and `canUseTool` in `buildQueryOptions` of `claude-sdk-client.ts`: the one caller replaces both. Its `resolveFunction` has one possible name, `"query"`. | |
|  | 25. `processOrderedClaudeContentBlocks`: the answer for no frame. Its caller passes an object. | |
|  | 26. `buildClaudeTokenUsageEvent`: the answer for no frame, same reason. Its reading of a nested `result` stays (DEC-007). | |
|  | 27. `resolveClaudeTurnTerminalError` in `claude-session-output-events.ts`: the answers for a frame that is no `result` and for no frame. The turn tracker calls it for `result` frames only. `isClaudeTurnTerminalChunk` then has one use and goes into it. | |
|  | 28. `isClaudeNoCredential` there: the answer for no frame. | |
|  | 29. In the projector: `completeSegment`'s checks for a completed or empty segment, and `openGenericStreamSegmentId`, which checks that the open segment is not completed. Only `finishTurn` completes that segment, and it forgets it at once. | |
|  | 30. The MCP marker in `claude-session-event-converter.ts`, found by the Implementation Engineer (SR-006, question A): `hasExplicitProviderMcpMarker` reads fields no Claude event has. This is its only use in `src`, so it goes with its helpers and the evidence value `explicit_provider_mcp_marker`. I then compared every field the converter and the compaction payload read with every field the 26 places that build an event write: no other field is read that no event has. | Read; `git grep` |
|  | Items 31 and 32 are the Code Reviewer's (CRR-003, CR-004), found by measuring which branches the tests reach, and checked again against their callers. | |
|  | 31. The answer `"ERROR"` of `deriveClaudeAgentRunStatusHint` in `claude-session-event-converter.ts`: its one caller does not ask it about an error event. What an error says about the run is decided by `resolveAgentRunErrorEvidence`, right after. | |
|  | 32. The condition on `failure.details` in `buildClaudeTurnTerminalErrorEvent` of `claude-session-output-events.ts`: the one place that builds a not-signed-in failure always fills it. | |
|  | Item 33 is the Implementation Engineer's (IR-005, removed under DEC-009), from reading the 23 files whole after CR-004. | |
|  | 33. `timeoutHandle = null` in `finalize` of `claude-session-tool-use-coordinator.ts`: written, never read. Only `finalize` reads the handle, and after its first call it returns at once. | |
|  | The other hits stay: SDK types, calls through an interface, members read by destructuring, and the pieces of FU-002 and FU-005. | |
| E10 | Inline copies of the readers in the touched files, 14 places. Found by the Code Reviewer (CRR-001, CR-002), seven: `asObject` in `claude-session-output-events.ts` (`isClaudeTurnTerminalChunk`) and three times in the coordinator; `asArray` in the coordinator (goes with E9, 11), `claude-session-content-block-processor.ts` and `claude-sdk-streaming-session.ts`. Found by my search for SR-005, seven more: `asObject` in `claude-session.ts` (`isFrameOfType`; it let an array through, whose `type` is never set, so the answer is the same); `asArray` twice in `claude-session-output-events.ts` and twice in `claude-sdk-model-normalizer.ts`; `asString` in `toModelInfo` there, on a value that `asString` already read; `asNonEmptyRawString` in `claude-text-segment-projector.ts`. | `grep` for `typeof`, `Array.isArray` and `.trim()` in the 23 files |
|  | Left, because their rule differs: `toolUseCommand` (keeps the spaces of a command), `asBoolean`, the checks that choose between kinds of value, and the paths and names that do not come from the SDK. | Read |
| E11 | SR-005 on the trial: old and new give the same answer in all comparisons (isolated functions on 60,000 random frames, whole turns on 20,000 random sequences, 3,367 permission checks); the comparison catches all 11 faults put in. Gates as in E7; 584 tests passed, 115 skipped. | SD-05, SD-06 |
| E12 | SR-006 on the trial. Old (`5400abcf7e`) and new give the same answer on random input of the kind a session gives: 60,000 frames for each of three functions, 20,000 whole sessions through tracker, registry, projector, coordinator and converter, 20,000 permission questions with every kind of answer. All 13 faults put in are caught. Not in that comparison: items 20 and 24, which the unit suites and the types hold. Gates as in E7; 111 test files: 90 passed, 21 skipped by their live gates, 0 failed (780 tests passed, 119 skipped). | SD-08, SD-09 |

## Documents

- No doc, rule file or catalog entry names `claude-runtime-shared` or the moved pieces.

## Supplement Inventory

| File | What it is |
| --- | --- |
| `evidence/SD-01-trial.diff` | The whole change against the base |
| `evidence/SD-02-checks.log` | Results of every check |
| `evidence/SD-03-emitted-js.diff` | Emitted JavaScript, base against trial, per source file |
| `evidence/SD-04-sr005.diff` | The code of SR-005, on top of `b39aa52f3c` |
| `evidence/SD-05-checks.log` | Results of every check of SR-005 |
| `evidence/SD-06-compare.test.ts.txt` | The old-against-new comparison of SR-005, with how to run it |
| `evidence/SD-07-sr006.diff` | The code of SR-006, on top of `5400abcf7e` |
| `evidence/SD-08-compare.test.ts.txt` | The old-against-new comparison of SR-006, with how to run it |
| `evidence/SD-09-checks.log` | Results of every check of SR-006 |
| `evidence/SD-10-mcp-marker.diff` | The code of SR-007 (E9 item 30), on top of `b202275d80` |
