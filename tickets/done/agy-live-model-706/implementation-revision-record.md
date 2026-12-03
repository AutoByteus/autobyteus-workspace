# Implementation Revision Record — agy-live-model-706

The current code and `implementation-handoff.md` are the authority. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-architecture-design-complete.md` SR-001 (direct route), with SR-002 (FU-002) and SR-003 (FU-004) placed during the round | N/A | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV N/A; CRR N/A; API-REV N/A; DR N/A | The code commit named in the handoff message. One shared live AGY model and checks; every live path moved; the red run fails at the preflight; the three samples are green on `gemini-4-hydrogen-medium`; the step-4 answer is recorded with evidence |
| IR-002 | Code reviewer, `code-review-report.md` CRR-001 (failure-origin review of API-REV-001, API-04); with autobyteus-716 (SR-004, DEC-007) and autobyteus-717 (SR-005, DEC-008) placed in this branch | CR-001; FU-005, FU-006 | `Local Fix` | CRR-001; API-REV-001; SR-004, SR-005 | Commits `d6cfc028fa` (CR-001), `541993d75e` + `f3300473c8` (716), `c2e01a1a5b` + `a683b7be84` + `5d93e52c86` (717), `8f14c009f1` (the autobyteus-718 marker). Stopped once on a product finding, decided as autobyteus-718 (SR-006), then resumed: three `AGY_LIVE=1` tests green, `agy-restore-live` red only at 718's step → `/api_e2e_engineer` |

## Revision Entries

### IR-002 — the four `AGY_LIVE=1` unit tests (CR-001), autobyteus-716 and autobyteus-717

- Triggering role, report path, and round: code reviewer, `code-review-report.md` CRR-001 (from API-REV-001's API-04); then the Solution Designer's SR-004 (716) and SR-005 (717). Implementation round 2.
- Classification: `Local Fix` (test code).
- Current authoritative result: commits `d6cfc028fa`, `541993d75e`, `f3300473c8`, `c2e01a1a5b`, `a683b7be84`, `5d93e52c86`, `8f14c009f1`, and `implementation-handoff.md` (section "IR-002").
- Approved behavior or requirement IDs affected: REQ-001, REQ-002, REQ-003 (CR-001); REQ-009/AC-011 (716); REQ-010/AC-012 (717).
- Implementation delta:
  - the four tests on `AGY_LIVE_MODEL` with the preflight;
  - `agy-restore-live` releases the run's Agent Tools session after each stop and after the failed restore it expects (716);
  - `agy-image-input-live` accepts the `read_file` alias (717);
  - the handoff's classification lists the four as live and names the converter-only unit tests.
- Local validation and result: the handoff's Checks Run rows IMP-unit-live-red, IMP-unit-live-green-restore, IMP-unit-live-image-input-red, IMP-716-restore-unknown-conversation, IMP-agy-unknown-conversation-probe and IMP-ac002-grep (IR-002); the typecheck is at its 965 baseline after each commit.
- Stop and resume: 716 passes every step but the last. There, restoring an unknown conversation fails with `AGY_STREAM_BEFORE_INIT` where the test expects `AGY_CONVERSATION_ID_CONFLICT|AGY_STARTUP_TIMEOUT`, because agy 1.5.22 answers "conversation … not found" before `init`. I reported it and stopped. The Solution Designer decided it is a product defect, autobyteus-718 (SR-006, DEC-009): the expectation stays as 718's reproduction, and a comment marks the step (`8f14c009f1`). The round then resumed.
- More 717 drift found and fixed (the PM's standing rule; FU-008, FU-009): `agy-mcp-team-live`'s archived evidence path (`a683b7be84`) and its missing process `send_message_to` dispatcher (`5d93e52c86`).
- Result: `agy-production-live` 2/2, `agy-mcp-team-live` 2/2 and `agy-image-input-live` 1/1 green on Hydrogen; `agy-restore-live` red only at 718's step.
- Next recipient or routing: `get_handoff_rules` → `/api_e2e_engineer`.

### IR-001 — one live AGY model, its checks, the live suites moved, and what a person sees

- Triggering role, report path, and round: Solution Designer, `handoff-architecture-design-complete.md`, implementation round 1.
- Classification: `Initial Baseline`.
- Current authoritative result: the IR-001 commits on `codex/agy-live-model-706`, and `implementation-handoff.md`.
- Approved behavior or requirement IDs affected: REQ-001..REQ-008 (AC-001..AC-010).
- Implementation delta (test code only):
  - new `tests/e2e/helpers/agy-live-model.ts`: `AGY_LIVE_MODEL`, `requireOfferedAgyModel`, `pickOfferedAgyModel`, `expectAgyLaunch`, `agentRunLaunch`;
  - new unit test `tests/unit/e2e-helpers/agy-live-model.test.ts`;
  - new scripted `tests/e2e/runtime/agy-unoffered-model-user-view.e2e.test.ts` (UV-1, UV-2);
  - 701's `delegated-copy-live-gate.ts` checks an AGY copy with `expectAgyLaunch`;
  - 19 live suites moved to the helper (the handoff's classification table);
  - FU-002 (`agy-context-files-live`: the `read_file` alias, waiting for `CONNECTED`) and FU-004 (`agy-background-task-live`: batch unpacking) fixed with their assertions unchanged.
- Local validation and result: the handoff's Checks Run.
- Follow-ups: FU-003 (the web probes; not urgent). FU-002 and FU-004 were placed in this ticket.
- Next recipient or routing: `get_handoff_rules` → `/api_e2e_engineer` (Medium/Low, direct).
