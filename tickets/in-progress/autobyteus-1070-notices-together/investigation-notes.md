# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-1070-notices-together`; Task autobyteus-1070
- Workspace root / worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1070-notices-together`, branch `codex/autobyteus-1070-notices-together`
- Repository mode: `Git`; base `origin/personal` at `c73c82f468`; finalization target `origin/personal`
- Bootstrap result: done, no blocker. `pnpm install --frozen-lockfile` and `test:integration:prepare` ran
- Current solution revision ID: `SR-003`
- Authorities read (2027-01-01): `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `project-documents.md`, `handoff.md`, `design-principles.md`, project `DESIGN.md`, `TESTING.md` (layers)
- Status: complete

## Initial Request And Clarifications

- Original request: the Task, quoted in `requirements-doc.md`. Comment, 2027-01-01: much higher priority; he asked whether it is only a display problem. It is not.
- User-supplied facts: two screenshots of the late skill update.

## Source Log

Paths are under `autobyteus-server-ts/src/` unless they start with a package name.

| Source Type | Source | Finding |
| --- | --- | --- |
| Code | `agent-execution/domain/agent-run-platform-notices.ts` `takePreface` | Asks the sources in order and returns at the first notice. **Cause of UC-001** |
| Code | `agent-execution/domain/agent-run-input-preface-dispatch.ts` `canCarryPreface` | No notice on a tool result or on a message already tagged `platform_input_preface`. **Cause of UC-002 and UC-003**: a notice that is the input uses the same tag with `original_content: null` |
| Code | `restart-resume/restart-notice.ts`, `background-task-notices/services/background-task-notice-builder.ts`, `skill-update-notices/services/skill-update-notice-builder.ts`, `tool-list-updates/services/tool-list-update-notice-builder.ts`, `model-routing/services/model-router.ts` `send` | The five writers of that notice-only form. No other writer (grep `originalContent: null`) |
| Code | `restart-resume/account-change-notice.ts`, `agent-execution/turn-failures/continue-notice.ts`, `agent-execution/input/runtime-change-notice.ts`, `agent-collaboration/execution/task/task-execution-input.ts` | The other, existing form of "an input shown as a notice": `present_as_notice` plus `message_id`. It carries a notice in front today |
| Code | `agent-execution/domain/agent-run.ts` 395-475, `agent-execution/input/agent-run-input-row-ledger.ts`, `agent-execution/input/agent-run-input-rows.ts` | One preface per dispatch is held, settled and published after the input's row. `agent-run.ts` has 498 non-blank lines of 500 allowed |
| Code | The sources: tool list, skills, background tasks, team change, restart reminder, runtime hand-over | Each gives at most one notice, marks it in flight, and gives nothing while it is in flight. So a source whose own notice is the input adds nothing |
| Code | `compositions/build-studio-server.ts:286`, `standalone-application-host/start-standalone-application-host.ts:294`, `application-platform/execution/application-execution-profile-builder.ts:74` | Every composition uses the composite, in front of every runtime's backend. Nothing per runtime changes |
| Code | `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` 152, 168; `agent-collaboration/execution/events/collaboration-agent-presentation-event-adapter.ts` 57-61; `agent-org-execution/container/live-agent-org-container.ts` 178 | A member's input row is dropped in two ways: the handle for the notice-only tag, the adapter and the Org for `present_as_notice`. The adapter is the only reader of the handle's `member_input` event |
| Code | `agent-execution/input/agent-run-input-entry.ts` 40, `autobyteus-web/services/agentStreaming/handlers/userMessageProjection.ts` `pendingEntryMessage` | A waiting input that no person wrote never shows in the tray; giving such a notice a `message_id` changes nothing there |
| Code | `autobyteus-ts/src/agent/input-processor/memory-ingest-input-processor.ts` | Native stores the notice first, then the input |
| Code | `run-history/projection/transformers/raw-trace-to-historical-replay-events.ts` 140-169 | Replay swaps one stored notice with the `user` record right after it. Several notices, or a notice-shown input, are not covered. The swap also happens when the input's time is equal to or before the notice's, whoever wrote them (`input.ts <= notice.ts`) |
| Code | `agent-memory/services/runtime-memory-event-accumulator.ts` | External runtimes store the published order; nothing to change |
| Doc | `tickets/done/live-tool-list-updates/requirements-doc.md` DEC-006 | "One notice per message" was chosen because combining needs a several-sender tag, and "both pending at once is rare" |
| Data | Run records of the reported run (read-only) | 07:11:37.660 the delegation, .662 the tool list notice, same turn, no skill notice |
| Data | Scan of 831 runs since 2026-11 (read-only) | 29 times a tool notice, then a skill notice only with the next input (median 33 min, longest 20 days). 222 wakes, 16 with a tool or skill notice only at the next input (median 73 min). Some of these changes may have happened during the run |

SR-002, after ARCH-REV-001:

| Source Type | Source | Finding |
| --- | --- | --- |
| Review | `evidence/arch-rev-001/results.txt` (reviewer, real native loop, scripted LLM) | A message with a notice, then a second message during one tool call: reopened order right 40 of 40 today, wrong 30 of 40 with SR-001. The loop takes all waiting inputs at the next request and stores them back to back. External, fake backend: wrong today and with SR-001 |
| User | Solution Designer's conversation, 2027-01-01 | "I usually ... can send two user messages at the same time": ordinary use |
| Code | Git history of `RuntimeMemoryEventAccumulator`: `e3e0533a67` (2026-04-30, first version), `8cd193e814`, `f35b649a9a` (2026-12-01, autobyteus-688) | The external recorder wrote user records only with `AgentRun.postUserMessage` until autobyteus-688, and with the row's event name since. No other value ever |
| Data | All 12,177 raw trace files of this node (read-only) | User records: `AgentRun.postUserMessage` 57,935, `INTER_AGENT_MESSAGE` 8,787, `USER_MESSAGE` 5,542, `LLMUserMessageReadyEvent` 2,918; nothing else. Notice directly before a user record of its turn: 845 times with `AgentRun.postUserMessage` and the input not later (the rule's case), 16 native pairs, 7 with `INTER_AGENT_MESSAGE` and the input later (correctly left in place) |
| Probe | Native, clock fixed, skill notice to the busy run, then a message, on the current code | Wrong order in 3 of 3 runs: a fixed clock shows the defect every time |

## Existing Use Cases And Supported Product Paths

See the Use Cases table in `requirements-doc.md`; its current behavior column cites the sources above.

## Structural And Payload Surface Inventory

- Payload surfaces: none.
- Structural surfaces: the in-memory message tag `platform_input_preface` (autobyteus-ts, read by the server), the port between `AgentRun` and the notices, the native record order.
- Potential impacts: internal shared contract: present. Stored schema, API, security, deployment: absent. Concurrency: unchanged (one dispatch, sources asked one after another).

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| `probes/all-notices-first-input.probe.integration.test.ts`, real tool list and skill services, real `AgentRun`, fake backend | Restored run, tool added and skill changed while stopped | First message: tools only; second: skills | Reproduced | `evidence/reproduction-before.txt` |
| same | The same run, woken after an update | The wake carries neither | Reproduced | same |
| The target contract as a prototype through both packages | Both cases | Both notices, in one turn; next message clean | Measured | `evidence/prototype-after.txt` |
| `probes/native-several-notices.probe.integration.test.ts` on the prototype | Native: a message with two notices; a wake with two, then an added message | Reopened order equals live order | Measured | 2 passed |
| `pnpm -C autobyteus-server-ts typecheck` on the prototype | – | 0 errors in production code | Measured | – |
| The related unit and integration suites on the prototype | 1464 tests | 95 failed, all reading the old shape or passing a service directly as the port; no failure of behavior | Measured | – |

### Which Runtimes Take A Message Into A Running Turn (SR-003)

AC-005 said every ACP runtime does. That was not checked, and it is wrong for DeepSeek.

| Runtime | Takes it | Source |
| --- | --- | --- |
| Claude, native, Codex | Yes | `docs/modules/agent_execution.md`, "When A Busy Agent Reads A Message"; real runs in `evidence/API-04.txt` |
| Grok Build 2 or later | Yes | `grok-build-session-profile.ts` `runningTurnMessages`; `evidence/API-04.txt` (2.0.31) |
| Grok Build 1 | Only in a turn it started itself | `acp-agent-session.ts` `acceptsJoin`; the same page. No real run |
| DeepSeek | No: its profile has no `runningTurnMessages` | `acp-agent-session.ts` `acceptsJoin`; `evidence/API-04.txt`, `API-07.txt` |
| Antigravity | No | The same page; `evidence/API-04.txt`, `API-07.txt` |

- Temporary diagnostics: the prototype; removed from `src`.
- Reproduction to start from: `probes/all-notices-first-input.probe.integration.test.ts`. It runs from `autobyteus-server-ts/tests/integration/tool-list-updates/` (relative imports): `env -i PATH="$PATH" HOME="$HOME" TMPDIR="$TMPDIR" pnpm exec vitest run <path> --no-watch --maxWorkers=2`.

## Persisted Data And State Facts

- Raw traces (JSONL per run). The tag is never stored (`AgentInputUserMessage` metadata lives in memory; only its content, sender and ids reach a trace). `source_event` is a free string with no list of allowed values; its readers are the replay rule (from SR-002 on the only thing that tells the two stored orders apart), `isStoredNativeHandoverPreface`, the interruption rule (tool results) and a fallback identity.
- The links from the model's context to traces are sets of ids, so the order in which native writes the traces does not matter to them.

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Related | Status | Approval |
| --- | --- | --- | --- | --- | --- |
| `probes/` (2 files), `evidence/` (2 files) | Solution Designer | Reproduction, prototype results | AC-001, AC-003, AC-007 | Current | `N/A` |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| R-1 | Risk | The prototype ran with a fake backend, not a real runtime | `evidence/API-05.txt`, `API-06`: a real server and the real app | Closed |

## Notes For Architecture Design

- Product Design: not requested, `N/A — not applicable`.
