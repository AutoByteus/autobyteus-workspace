# Handoff: AC-021 decision (autobyteus-314, SR-014, D-25)

- **Trigger:** CRR-002, the code reviewer's failure-origin review of API-REV-001 F-314-01, classified as a Requirement Gap.
- **What happened:** the only model the live read reported blocked was kimi-k3 on AutoByteus's native runtime. Its 429 came back unclassified, with `error_kind` null and no `ERROR_CLASSIFIED`, so it never reached 314's code. The cause is pre-existing: 646 put native provider rate limits out of scope, and 314 leaves classification alone.

## Decision (D-25)

- **Option (a), decided by the Solution Designer within the direction.** The founder is informed in the conversation.
- **AC-021 now requires** a model that the live read reports blocked **on a runtime whose usage-limit failures are classified**: Codex, Claude, Antigravity or ACP.
- **When no such model is blocked at test time,** AC-021 is `Not Tested` and the simulated checks stand.
- **A model blocked only on the native runtime** does not meet the precondition, so it is also `Not Tested`.
- **Option (b) is not taken.** Native usage-limit classification would reverse 646's scope. It belongs with the founder's next step, native usage and cost management (FU-001), and is recorded as FU-004.

## Changes

- **Requirements:** `requirements-doc.md`: AC-021, the definition of success, and D-25.
- **Follow-ups:** `follow-ups.md`: FU-004.
- **Revision record:** `solution-revision-record.md`: SR-014.
- **Design and source:** no change.

## For API/E2E

- **The red case:** classify the kimi-only run as `Not Tested` under D-25. Keep its log, `evidence/API-01-live.log`, as the evidence for FU-004.
- **Rerun AC-021 only if** a model on a classified runtime is blocked when you read the limits. Read the limits only (read-only); never spend tokens to make a block happen.
- **The rest:** continue with API-03…06 and the coverage the code reviewer asked for (Team and Org members, a second screen, reload).
