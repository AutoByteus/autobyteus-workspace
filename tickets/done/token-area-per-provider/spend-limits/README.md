# Spend Limits Per Key: Prepared For autobyteus-937

The founder split autobyteus-687 on 2026-12-23: "let's only work on this" (the token meter and Token Statistics first).

- `requirements-doc.md`, `data-contract.md`: both tickets as they stood at SR-016. The second ticket owns UC-010 to UC-019, REQ-018 to REQ-028 and REQ-032, AC-017 to AC-026, AC-030 to AC-033, QR-003, DEC-009 to DEC-015 and DEC-019 to DEC-026, and contract C-7 to C-12 (one new table, `key_spend_limits`).
- It needs the first ticket: that one records which key paid for each call (C-1, C-3), so a key's spend can be read from the day the first ticket is installed.
- From autobyteus-668 (limits) and autobyteus-873 (a provider's refusal on AutoByteus's own runtime; a failed turn reported as completed, REQ-028, which can also be done alone).
- UI design: branch `design/spend-limits`, commit `873a8e1b`, reviewed; branch `design/token-area-687`, commit `d6ade045`, is the same with the later words of the token figures. Both are local branches of `/Users/normy/autobyteus_org/autobyteus-web-design`. The founder confirmed the Spending tab before the limit became a total and the reset was added.
- Before it starts: check everything against the code of that day.
