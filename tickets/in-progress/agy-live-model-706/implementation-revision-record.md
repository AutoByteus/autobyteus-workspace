# Implementation Revision Record — agy-live-model-706

The current code and `implementation-handoff.md` are the authority. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-architecture-design-complete.md` SR-001 (direct route), with SR-002 (FU-002) and SR-003 (FU-004) placed during the round | N/A | `Initial Baseline` | SR-001, SR-002, SR-003; ARCH-REV N/A; CRR N/A; API-REV N/A; DR N/A | The code commit named in the handoff message. One shared live AGY model and checks; every live path moved; the red run fails at the preflight; the three samples are green on `gemini-4-hydrogen-medium`; the step-4 answer is recorded with evidence |

## Revision Entries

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
