# Implementation Handoff — autobyteus-688 Part A (the invariant test, the run list's clock, the doc, one inter-agent origin)

Part A only. Part B (design-spec.md Part B, ARCH-REV-003 Pass) starts after this, as the Solution Designer decided (SR-011).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Part A is Medium / Low, direct implementation ([handoff-part-a.md](handoff-part-a.md)); no architecture review of Part A.
- Requirements doc: [requirements-doc.md](requirements-doc.md) (REQ-A1…REQ-A5; DEC-005, DEC-007, DEC-008, DEC-010)
- Investigation notes: [investigation-notes.md](investigation-notes.md) (F-1…F-4)
- Solution revision record: [solution-revision-record.md](solution-revision-record.md) (SR-002…SR-011)
- Design spec: [design-spec.md](design-spec.md) Part A (A-1…A-4)
- Supplemental task artifacts: [assessment.md](assessment.md), [follow-ups.md](follow-ups.md)
- Design review report: `N/A — not applicable` for Part A (the review in this folder is Part B's)
- Architecture review revision record: `N/A — not applicable` for Part A
- Triggering rework report, revision record, or evidence: N/A

## Current Implementation Summary

- **A-1 (REQ-A1):** `test-support/conversation-order/` (`pnpm test:conversation-order`), the TESTING.md layer row, and the phone case MSP-688-1. One synthetic history is played through every way a conversation is opened:
  - the node is real: recorder, memory files, runtime switch, stored window, stream sequence and snapshot, and the Team and Org presentation adapters;
  - the view is real: parsers, handlers, snapshot application, member loader and feed builder.
  - Findings F-2, F-3 and F-4 are `it.fails` cases (DEC-008).
- **A-2 (REQ-A2, DEC-005):** `conversationMutationEffects(eventMonitor, occurredAt: string | null)`. Every caller passes the frame's node time, or null when the frame has none. With null the run list's time stays.
- **A-3 (REQ-A3):** one sentence in `autobyteus-web/docs/agent_execution_architecture.md`: the stored window reads the runtime-switch segments, then the active file.
- **A-4 / F-1 (REQ-A5):** the direct inter-agent delivery writes `input_origin: "inter_agent_delivery"`, the one name, so the recorder keeps its sender.
- Implementation cycle: `Initial`
- Implementation revision record: [implementation-revision-record.md](implementation-revision-record.md)
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: SR-002, SR-004, SR-005, SR-011
- Related architecture-review revision IDs: N/A (Part A)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Triggering finding IDs: N/A

## Routing Classification (Mandatory)

- Task size: `Medium` (Part A)
- Architecture risk: `Low` (Part A)
- Design classification section / evidence reference: design-spec.md, Part A, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale:
  - A new test harness, one product change in the web (A-2), one in the server (F-1, a metadata value), and one doc sentence.
  - No contract, persistence or ownership change.
  - Old traces are unchanged (REQ-A5).
  - No production hook was needed to drive any entry point (DESIGN.md rule 11).
- Selected route: by `get_handoff_rules` for Medium / Low.
- Lightweight implementation self-review completed for the direct route: `Yes` (below).
- New design impact or escalation trigger: `None`. The four findings were routed to the Solution Designer and decided (REQ-A5, DEC-008, F-4 in SR-005).

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| REQ-A1 / AC-A1 | One synthetic history through every entry point; same rows, same order; synthesized data; fails on beta.5 for the founder's shape | `test-support/conversation-order/` (`syntheticRunHistory.ts`, `conversationEntryPoints.ts`, `conversation-order.integration.test.ts`, `vitest.config.mts`, `README.md`); root `package.json` `test:conversation-order`; TESTING.md row; `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs` (MSP-688-1) | 33/33 as expected on the branch (IMP-03). The founder's case fails on v1.5.15-beta.5 on its symptom: the last row is a read's tool card (IMP-03). MSP-688-1 passes (IMP-04) |
| REQ-A2 / AC-A2 | The run list's live activity time is the node's time of the frame | `services/agentStreaming/agentStreamMutationEffects.ts` (`conversationMutationEffects(eventMonitor, occurredAt: string \| null)`: ACTIVITY only with a node time); `agentStreamMessageProjector.ts` (each caller passes `occurred_at`, `received_at`, the newest `accepted_at`, or null; DEC-005) | `agentStreamMessageProjector.spec.ts`: a timed frame sets exactly its `occurred_at` while the viewer's clock is a day and a half ahead; SEGMENT_END moves nothing; an input state takes its newest `accepted_at`. Fails on the base, passes here (IMP-01) |
| REQ-A3 / AC-A3 | The doc names what the stored window reads | `autobyteus-web/docs/agent_execution_architecture.md` "Bounded Recent Event Monitor Window" | Matches `memory-file-store.ts` `readChatRawTraces` |
| REQ-A4 / AC-A4 | The regression spec merges after beta.6 | `e67eb1a274` (was `f998bd9af0`) on this branch | beta.6 is out (SR-011); merged with the ticket by delivery |
| REQ-A5 / AC-A5 | One name for an inter-agent input; a reload keeps the sender | `autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders.ts:79` | `message-sender-recording.test.ts`: the direct message carries `inter_agent_delivery`, its trace stores `sender_id`, and it reads back as the sender's delivery. Fails on the base writer (IMP-02); H-mixed E1 passes in A-1 |
| Preserved | Stored data unchanged; rows and their order as a correct view shows them; member commands' route | no stored-data change; old traces untouched | the A-1 ordinary cases pass |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. F-1 was added to the scope by the Solution Designer (REQ-A5).

## Key Files Or Areas

- `test-support/conversation-order/`, the new harness.
  - `syntheticRunHistory.ts`: the four histories, built with production builders where the product builds the same value (`buildDirectAgentRunInputMessage`, `buildDirectAgentRunInterAgentEvent`, `runtimeSwitchMarkerTraceId`).
  - `conversationEntryPoints.ts`: E1–E6 over the real node and view paths.
- `autobyteus-web/services/agentStreaming/agentStreamMutationEffects.ts` and `agentStreamMessageProjector.ts` (A-2), with their spec.
- `autobyteus-server-ts/src/agent-communication/services/global-agent-run-message-runtime-builders.ts` (F-1), the router test and `message-sender-recording.test.ts`.
- `autobyteus-web/tests/e2e/mobile-conversation-order-688-cases.mjs`, registered in `mobile-shell-probe.mjs`.
- `autobyteus-web/docs/agent_execution_architecture.md`, `TESTING.md`, root `package.json`.

## Important Assumptions

- **Two GraphQL layers are restated in the harness**, because it has no GraphQL server:
  - the earlier page visuals' `__typename`, the union's `resolveType` map;
  - the member projection, which is the provider's projection passed through as the resolver returns it.
- **Rows** are normalized to kind, sender, text, tool call with status, and turn:
  - the tool card kind is not compared, since live `terminal_command` and stored `tool_call` are row content and content is out of scope;
  - the turn is not compared on earlier pages, which carry a turn group.
- **Today's windows are cut differently.** E1–E5 are compared from the first row both views show, and the only difference allowed is rows missing at the oldest edge. E6 is checked against E2's window, with the history itself as the oracle: every input, tool call and notice, once, in order.
- **The founder's case opens the member after the summary**, as he did. Opened at the last turn's start, beta.5 drew the reads before that turn's rows instead (IMP-03 notes).
- **The scripted runtime's `CALL_TOOLS` makes no tool calls the run sees** (IMP-04). MSP-688-1 therefore uses `AGENT_TOOL_STEPS` (DEC-010).
- **The stored window counts a call and its result as one event:** about 6 events per `AGENT_TOOL_STEPS` turn, so 18 later turns push the reading turn out.

## Known Risks

- **Findings recorded as `it.fails`, Part B evidence (DEC-008):**
  - F-2: a member opened while its text streams loses that text. Fixed by B step 3.
  - F-3: earlier pages show no notices. Fixed by B step 4.
  - F-4: an inter-agent message in a turn opened mid-turn splits the turn into two blocks. Fixed by B steps 1 and 2.
- **Untested on the phone (DEC-010):** an eleven-call reading turn and a runtime switch. Both are proven at the integration layer (IMP-03, H-handover).
- **Old traces** stored with `direct_inter_agent_delivery` keep showing their message as the person's own. REQ-A5 leaves them unchanged.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: a new workspace harness plus two small product fixes in their owners.
- Reviewed root-cause classification:
  - A-2: a viewer-clock default.
  - F-1: two names for one input origin, with one writer and no reader of the second name.
- Reviewed refactor decision: `No Refactor Needed` (Part B is the refactor).
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`. The findings were routed and decided.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`. The autobyteus-ts resolver was not widened to read both names (REQ-A5).
- Legacy old-behavior retained in scope: `No`. The `conversationMutationEffects` default `new Date()` is removed.
- Dead code in the touched files and modules removed: `Yes`. The harness's unused whole-history path was removed before commit.
- Dead code found elsewhere, added to `follow-ups.md`: the native `Agent.postInterAgentMessage` has no caller (architecture review N-1); the Solution Designer recorded it there.
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Changed source files within size guardrails: `Yes`. `agentStreamMessageProjector.ts` grew by 4 lines. The harness files are test code.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`. Stored traces are unchanged; new traces carry the canonical origin.
- Implementation follows the approved decision: `Yes`

## Environment Or Dependency Notes

- Every run used `env -i` with HOME, PATH, TMPDIR and USER only, and synthetic data in temp folders.
- The load rule applied throughout: one heavy run at a time, `--maxWorkers=2`, and `uptime` checked below 40 before each run.
- The beta.5 worktree (`tmp-688-beta5`) was temporary and has been removed.
- The base was rebased onto `origin/personal` `373d9e42cd` (beta.6 records). That changed only release documents, so nothing needed re-running.

## Checks Run

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | the A-2 spec on the base source and with the change; `vitest run services/agentStreaming services/runHydration stores components/conversation` | `d3de59a341` (pre-rebase `804b9a4fe4`) | macOS, node 22, jsdom, fake timers | `agentStreamMutationEffects.ts`, `agentStreamMessageProjector.ts` | REQ-A2 | Pass (base: Fail as intended) | IMP-01-a2-run-list-clock.log | base `"occurredAt": "2026-12-02T08:00:00.000Z"` (the viewer's); `181 passed`, `1760 passed`; one Apollo timer error after teardown, explained |
| IMP-02 | `vitest run tests/unit/agent-memory/message-sender-recording.test.ts tests/unit/agent-communication`; the new case on the base writer | `6890c65051` | env -i | the direct delivery builder, the recorder, the projection | REQ-A5 | Pass (base: Fail) | IMP-02-f1-inter-agent-origin.log | `26 passed`; base `expected 'direct_inter_agent_delivery' to be 'inter_agent_delivery'` |
| IMP-03 | `pnpm test:conversation-order -- --maxWorkers=2`; the founder's case in a temporary v1.5.15-beta.5 worktree | `7541dbbe36` + harness (committed `d43e78a523`) | env -i, jsdom | the node and view paths listed above | REQ-A1, AC-A1 | Pass on the branch; beta.5 Fail on its symptom | IMP-03-a1-conversation-order-invariant.log | `33 passed`; beta.5 `expected [ 'tool', null, 'run_bash', …(1) ] to deeply equal [ 'text', null, …(2) ]` |
| IMP-04 | server `prepare:shared`, `build`, `build:mobile-web`; phone probe `--cases=MSP-688-1` | `2486e69e5a` / `05b293333f` + the case (committed `ede51d31d4`) | Chrome headless, the probe's nodes, env -i | the phone's Team member load | REQ-A1, DEC-010 | Pass | IMP-04-msp-688-1-phone.log (+ JSON, screenshot) | `storedHasEarlier true, storedHoldsReading false`; last row `agent 'OK', 0 tool cards` |
| IMP-05 | `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts typecheck` | `05b293333f` | env -i | the app, Electron, cross-package tests; server src and tests (with `../test-support/`) | all | Pass | IMP-05-typechecks.log | `85 in 35 files (baseline 85 in 35 files)` PASS; `971 in 298 files (baseline 971 in 298 files)` PASS |
| IMP-06 | fresh clone `--no-local`, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64`, the job's two verify steps | `ede51d31d4` | macOS arm64, env -i | the release build with the new root script and harness | all | Pass | IMP-06-fresh-start-build.log | install, `build:electron:mac -- --arm64` (guards, typecheck `85 in 35 files` PASS, DMG and zip), Prisma ARM64 engine and packaged terminal runtime: each `exit 0` |
| — | `vitest run tests/e2e/__tests__/mobile-shell-case-ids.spec.ts` | `ede51d31d4` | env -i | the probe's case-ID guard with MSP-688-1 | — | Pass | (this table) | `Tests 4 passed` |

- **Not run:**
  - the whole phone probe (about 80 minutes). MSP-688-1 is the only phone change; the load rule and the scope keep it to the one case;
  - server `test:unit` as a whole: F-1 touches one builder, and its tests ran;
  - the x64, Windows and Linux builds, signing and notarization (they need the runner);
  - Android: it reads no changed input.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces / journeys:
  - A-2 changes no rendered surface, only the run list's time source.
  - F-1 changes how a reloaded direct delivery reads: "From <Sender>" instead of "You".
  - MSP-688-1 is a probe case.
- Rendered surface used: the phone bundle through the probe (IMP-04). The screenshot shows the later turns' cards and then the summary "OK" as the last row.
- Visual or interaction issues found and corrected: none.
- Remaining unverified: the run list's order on a live desktop, which follows from the unit cases (IMP-01).

## Downstream Coverage Hints / Suggested Scenarios

- `pnpm test:conversation-order` is Part B's acceptance test for every step (AR-002: with the run-list store real). Each B step turns its `it.fails` cases red, and they then become ordinary cases.
- REQ-A5 on a real node: two standalone runs, one `send_message_to` the other, then a reload of the receiver should show "From <Sender>".

## API / E2E / Executable Coverage Investigation And Execution Still Required

- Per the route: Part A's executable validation, and the run list's order by the node's time on a real stack (REQ-A2).
