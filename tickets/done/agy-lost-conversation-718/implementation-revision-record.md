# Implementation Revision Record — agy-lost-conversation-718

The current code and `implementation-handoff.md` are the authority. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-architecture-design-complete.md` SR-001 (direct route, Small/Low) | N/A | `Initial Baseline` | SR-001; ARCH-REV N/A; CRR N/A; API-REV N/A; DR N/A | Red first `849850edb1`, fix `9402a94e93`, docs commit. Unit and scripted red on the base and green on the fix; LS-01..03 kept; both live runs green; probes listed → `/api_e2e_engineer` |

## Revision Entries

### IR-001 — the agy 1.5.22 lost-conversation refusal

- Triggering role, report path, and round: Solution Designer, `handoff-architecture-design-complete.md` (SR-001). Implementation round 1.
- Classification: `Initial Baseline` (product fix, red first).
- Current authoritative result: commits `849850edb1`, `9402a94e93` and the docs commit; `implementation-handoff.md`.
- Approved behavior or requirement IDs affected: REQ-001..REQ-007 (AC-001..AC-009).
- Implementation delta:
  - `AgyStartupRefusedError` (new module);
  - `AgyStreamProcess` maps a pre-init `result` to it;
  - the factory maps a refusal of exactly the restored ID to `SavedRuntimeSessionMissingError`;
  - the fixture gains a `gone:<id>` mode;
  - unit tests, scripted LS-04/LS-05, the last step of `agy-restore-live`, and live LC-04;
  - `agent_execution.md`.
- Local validation and result: the handoff's Checks Run, IMP-01..IMP-11. Red as designed on the base; green on the fix; typecheck at the 965 baseline. One unrelated timing flake (`os-file-event-probe`) passed when run alone.
- Next recipient or routing: `get_handoff_rules` → `/api_e2e_engineer`.
