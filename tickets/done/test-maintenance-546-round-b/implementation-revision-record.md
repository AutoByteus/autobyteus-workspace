# Implementation Revision Record — test-maintenance-546, Round B

The current code and `implementation-handoff.md` are the authority. This record locates each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `design-spec.md` SR-004 (Round B, direct route) | N/A | `Initial Baseline` | SR-004 | REQ-009 done (fields, service and wiring removed; ~55 callers on product paths or one shared helper; docs; codegen). REQ-015 done (N-001..N-009 pass). No Design Impact. FU-B01..B06 are pre-existing → API/E2E |

## Revision Entries

### IR-001 — Round B: test-only GraphQL fields removed; file-preview journey rebuilt

- Triggering role, report path, and round: Solution Designer, `tickets/in-progress/test-maintenance-546-round-b/design-spec.md`, implementation round 1.
- Classification: `Initial Baseline`.
- Current authoritative result: the Round B commit on `codex/test-maintenance-546-round-b`, and `implementation-handoff.md`.
- Approved behavior or requirement IDs affected: REQ-009, REQ-015.
- Implementation delta:
  - server: two resolvers, two GraphQL types, one service and its wiring;
  - web: the generated client;
  - two docs;
  - tests: the new helper `tests/e2e/helpers/restore-agent-run.ts`, the callers in the handoff's table, and the file-preview probe.
- Local validation and result: IMP-B1..B8 in the handoff.
- Next recipient or routing: `get_handoff_rules`, Medium/Low direct route → `/api_e2e_engineer`.
- Remaining limitations or risks:
  - the live-provider suites were not run (listed in the handoff; claude-effort's restore moved into its turn);
  - FU-B01..B06 are pre-existing.
