# Architecture Review Revision Record — autobyteus-789

Canonical report: `design-review-report.md` (this folder).

## ARCH-REV-001

- Date: 2026-12-12
- Round: 1
- Trigger: Solution Designer handoff (Architecture Design Complete, Large / High; design at SR-004, requirements approved at SR-003).
- Prior decision: N/A
- Base: AutoByteus `a8d348cd22` (0 commits behind `origin/personal`); Lead Radar `bbf2ced` (v1.1.0).
- Module graph: madge 8 over `autobyteus-server-ts/src`, collapsed to top folders. One strongly connected set of 77 top folders already exists. Later rounds reuse it while the base is unchanged.
- Decision: `Fail`. Classification: `Design Impact`.
- Score: overall 8.8. Categories below 10:
  - 1 = 8 (AR-005)
  - 2 = 8 (AR-007)
  - 3 = 7 (AR-003)
  - 5 = 8 (AR-001, AR-006)
  - 6 = 8 (AR-004)
  - 11 = 8 (AR-002, AR-008)
- New findings:

| ID | Severity | Category | Summary |
| --- | --- | --- | --- |
| AR-001 | Medium | 5 | `isIdle` / team idle re-create the run's existing quiescent-termination owner (`tryPrepareAgentRunTerminationIfQuiescent`); release should reuse it; glossary words |
| AR-002 | Medium | 11 | Reopen: the observer must change to wait without RUN_STARTED (not in the mapping); the restore error is swallowed by `resolveAgentRun`, so "rejects with the reason" cannot hold |
| AR-003 | High | 3 | The release's own RUN_TERMINATED and stream `closed` race Lead Radar's first-search failure rule; the chat-work signal rules are undefined |
| AR-004 | Medium | 6 | The new top folder grows the 77-module strongly connected set; the projection access (AFB-004) and the route wiring (AFB-001) are unnamed |
| AR-005 | Medium | 1 | Phone Run settings (`MobileRunSettings.vue`) shares the changed rows; it is a missing passing-through use case |
| AR-006 | Medium | 5 | `MobileModelSettingRows` replaces `ModelConfigSection`'s rules (thinking coupling, defaults, validation, read-only) without reuse |
| AR-007 | Medium | 2 | Contract B has no turn-failure entry; the settle step and reloads lose the UC-005 reason |
| AR-008 | Medium | 11 | `agent-chat.css` has no delivery path (the SDK builds with tsc only; the devkit's esbuild emits a CSS file that nothing links) |

- Prior-finding resolution: None (first round).
- Residual risks recorded: a restored 1.1.0 run's instructions and tools (UC-011); the host file is at 500 lines; the history argument size rule; `requireApplicationActive` on reopen.

## ARCH-REV-002

- Date: 2026-12-12
- Round: 2
- Trigger: Solution Designer round-2 handoff (`handoff-architecture-review-round-2.md`). Design at SR-005; requirements at SR-005 (two clarifications, no intended behavior changed).
- Prior decision: `Fail` (ARCH-REV-001, Design Impact)
- Base: unchanged (`a8d348cd22`, 0 behind `origin/personal`), so round 1's module graph is reused. Load was about 75, so no heavy command ran.
- Decision: **`Pass`**. Overall 10 / 10, no category below 10.
- Prior-finding resolution:

| ID | Status | Verified by |
| --- | --- | --- |
| AR-001 | Resolved | `shutDownIfIdle` over `tryPrepareAgentRunTerminationIfQuiescent` (`agent-run-termination.ts:65-79`); team root split with `PreparedLocalExecutionTermination.cancel`; order and cancel/Stop paths named; GLOSSARY.md in the mapping |
| AR-002 | Resolved | Observer `awaitInitialAttached` in the mapping; `restoreAgentRun` → `activate` propagates (`agent-run-service.ts:390-398`); `restoreForInput` refusal (`team-run-service.ts:259-271`) → `RUN_NOT_RESTORED` |
| AR-003 | Resolved | Rule table with one writer per cause; echoes of `idle_shutdown` write nothing; ERROR paired with its turn's end; DS-L6; removals listed |
| AR-004 | Resolved | Read in `application-agent-communication/services/` (existing edges only; set stays 77); `runViews` through `ApplicationRunAccess`; AFB-001/004 wiring named; AFB-004 list extended |
| AR-005 | Resolved | UC-017 / AC-015 name Run settings (SR-005); DS-P1 walk |
| AR-006 | Resolved | `useModelConfigEditing` extracted; the phone rows are presentation only; keep/drop list checked against `MobileRuntimeModelRows.vue:32-41` |
| AR-007 | Resolved | `TURN_FAILURE {message}` from `turn_failure`; panel settle and reload |
| AR-008 | Resolved | `agent-chat-styles.ts` adds the panel's own style element; no CSS file; `exports["./agent-chat"]` only |

- New findings: none.
- Residual risks recorded:
  - (1) `shutDown:false` with no queued input: a background task still running on Claude, AGY or native, with no retry trigger. Validation should run one Claude-runtime turn that leaves a background task running.
  - (2) The team restore refusal text from `unrestorableRoot` (a follow-up candidate).
  - (3) A cited line number has drifted.
  - (4) The team root split's effect on the delegated idle path.
