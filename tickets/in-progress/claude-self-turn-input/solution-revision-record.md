# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Requirements + Design) | Task autobyteus-695; the founder's screenshot of 2026-12-02 | N/A | N/A | Requirements Approved; Design Ready | BEH-001..006, REQ-001..005, AC-001..007, DEC-001..003 | `Architecture Design Complete`, Medium / High |

## Revision Entries

### SR-001 — Turn starts say who started them; a self-started turn is never a message's turn

- Classification: `Initial Baseline`.
- Trigger: Task autobyteus-695, plus the PM's notes:
  - do not loosen the check;
  - the founder's trace only through the PM;
  - same-day tickets for base failures;
  - 688's background-task wake shape.
- Evidence: the cause traced in code and reproduced with the real Claude turn tracker and input admission (2 of 3 cases red on base `45d6be03be`). Grok (ACP) has the same shape. Codex, Antigravity and native AutoByteus are not affected.
- Intended behavior changed: `Yes` (baseline).
- Approval: Solution Designer within the direction; founder informed on 2026-12-02.
- Classification: `Medium` / `High`. It changes the shared `TURN_STARTED` contract on five producers and input-admission concurrency.
- Handoff: Large or High → `/architecture_reviewer` (`handoff-sd-to-architecture-review.md`).
- No founder data read (DEC-003). No follow-up so far. No test failing on the base was found apart from the ticket's own reproduction.
- Next action: architecture review.
