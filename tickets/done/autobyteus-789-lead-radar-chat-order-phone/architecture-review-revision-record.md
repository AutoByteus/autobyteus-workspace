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

## ARCH-REV-003

- Date: 2026-12-12
- Round: 3
- Trigger: Solution Designer round-3 handoff (SR-008), answering code review CRR-003.
  - Design Impact: CR-005, CR-006.
  - Local Fixes carried: CR-003, CR-004.
- Prior decision: `Pass` (ARCH-REV-002)
- Base: `4e64142ecb` (0 behind `origin/personal`); Lead Radar `7f027b8`. Load 28–35; no heavy command ran.
- Decision: **`Fail`**, `Design Impact`.
- Score: overall 9.8. Category 2 = 8 (AR-009); every other category is 10.
- Answers verified:
  - CR-005 / DEC-017 holds. Restore uses the current definition (`autobyteus-agent-run-backend-factory.ts:235-300`). `SystemPromptProcessingStep` runs before the snapshot restore and already traces the current prompt. The bootstrapper ignores `_systemPrompt`. Compacted memory is not in the system message.
  - CR-004 holds (`initialInput` is optional).
  - CR-003 needs no design change.
  - CR-006 holds in part (`TURN_FAILED` → `ERROR`; team variant; de-duplication).
- New finding:

| ID | Severity | Category | Summary |
| --- | --- | --- | --- |
| AR-009 | Medium | 2 | Contract A says a failed turn's `ERROR` comes before `TURN_COMPLETED`. On Codex (`codex-turn-event-converter.ts:72-80`) and for runtime-global errors, the turn-terminal raw `ERROR` is the turn's end and no `TURN_COMPLETED` follows. With raw `ERROR` no longer projected, apps get no turn end, Lead Radar never asks for the idle shutdown, and the run stays live (FAILED). Decide one app turn end per turn for every runtime, and update the readers |

- Note: the same gap was present in the SR-005 design that ARCH-REV-002 passed; my round-2 walk did not trace a Codex failure to its turn end.
- Prior-finding resolution: AR-001..AR-008 remain resolved.

## ARCH-REV-004

- Date: 2026-12-12
- Round: 4
- Trigger: Solution Designer round-4 handoff (SR-009), answering ARCH-REV-003 AR-009 with option (b). DEC-017 is now confirmed by the founder.
- Prior decision: `Fail` (ARCH-REV-003)
- Base: `4e64142ecb` (0 behind `origin/personal`); Lead Radar `7f027b8`. Load about 100; reads only.
- Decision: **`Pass`**. Overall 10 / 10.
- Prior-finding resolution:
  - AR-009: Resolved.
    - Contract A "Turn ends": exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR` per turn, on every runtime.
    - Per runtime: Codex and runtime-global failures give one `ERROR` from `TURN_FAILED`; native's trailing `TURN_COMPLETED` is dropped by the subscription.
    - DS-F4 settles on `ERROR`. The monitor maps the three ends with no pairing state.
    - RUN_FAILED runs `shutDownIfIdle`, and worker start ends FAILED bindings (U-003).
    - Walk rows and a Codex failed-turn API/E2E case are added.
  - AR-001..AR-008 remain resolved.
- New findings: none.
- Residual suggestions:
  - (1) The settle re-read has no persistence barrier: suggest awaiting the recorder's `whenPersisted` on the newest-page read, or have API/E2E check the native failed-turn panel after the settle.
  - (2) Key the trailing-end drop by member and turn ID on team subscriptions.
  - (3) Earlier residuals carried.

## ARCH-REV-005

- Date: 2026-12-12
- Round: 5
- Trigger: Solution Designer round-5 handoff (SR-013, commit `2722b4718c`), answering delivery DR-001: strict `pnpm check:module-cycles` exited 1 with four new reciprocal folder pairs.
- Prior decision: `Pass` (ARCH-REV-004)
- Base: worktree `autobyteus-789-api-e2e` at `1fca4e1566` (integrated `22179edc85` + design commits), 0 behind `origin/personal`. Load about 55–65; reads only.
- Decision: **`Pass`**. Overall 10 / 10.
- Verified:
  - Repair 1: the SDK entry moves into `src/agent-chat/index.ts`. The root's only `agent-chat/` importer is the old entry; exports and the type test follow; the public subpath is unchanged.
  - Repair 2: Case 45, the port moves to `application-agent-communication/domain`. `application-agent-conversation-service.ts:9` is communication's only platform import; AFB-004 is unchanged.
  - The `run-history/projection` edges are kept (no reverse).
  - The file group 397→400 goes to FU-010. Closing path (b) was checked through files this ticket does not change.
- New findings: none.
- Note: rounds 1–2 graphed only the server at the top-folder level and treated an edge between two members of one strongly connected set as harmless. They did not check the direct reciprocal pair (the server) or the SDK package. The strict check found both.
- Prior-finding resolution: AR-001..AR-009 remain resolved.
