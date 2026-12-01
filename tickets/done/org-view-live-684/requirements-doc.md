# Requirements Document — autobyteus-684 An Org started from its own view keeps a usable composer

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-001`
- Package `org-view-live-684`. Task autobyteus-684 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), requested by `/project_task_manager` at the founder's word.
- Approved by: Solution Designer within the direction ("fix it so a fresh Org started from its own view shows its agents' live output and statuses at once … MSP-82 and MSP-87 are the acceptance"). The corrected premise (§ Problem) narrows the defect but does not change the acceptance. The founder is informed in the result.
- Evidence: [investigation-notes.md](investigation-notes.md)

## Problem And Desired Outcome

- **Problem (corrected):** after a person sends a message from an Org's own view and the Org's member starts, the view shows the member's live output, but the composer for that member stays **read-only**.
  - Stop is disabled while the member works (MSP-82).
  - Send does not come back after a lost message (MSP-87).
  - Introduced by the merge `dc9df13941` (2026-11-22). It is in v1.5.14 stable and every beta since v1.5.14-beta.8.
- **Outcome:** once the send is acknowledged, the composer reflects the member's real state: Stop enabled while it runs, Send enabled when idle. This holds on the phone and the desktop.

## Requirements

| ID | Requirement | Priority | Feasibility | Source |
| --- | --- | --- | --- | --- |
| REQ-001 | The composer's access for an Org member is recomputed when its pending send ends (acknowledged, refused or failed), also when the Org's view took a new snapshot while the send was pending | Must | Cause measured (notes §3) | Task |
| REQ-002 | MSP-82 and MSP-87 pass. The whole phone probe is green, or each remaining red is named with its cause | Must | — | Task |
| REQ-003 | The same holds on the desktop | Must | Same store (notes §4) | Task |
| REQ-004 | A test that fails on the base and passes with the fix, at the level that caught it late: a store spec (send pending, in-band context publish, then ack → `live`) | Must | — | Task ("a test that would have caught it") |

## Acceptance Criteria

| ID | Req | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-004 | Spec: an Org member's target is `read_only` while its send is pending; a new Org context is published during the send; after the ack the target is `live` with no other change | Web unit spec (fails on the base) |
| AC-002 | REQ-002 | MSP-82 and MSP-87 Pass; whole phone probe green or reds named | Phone probe |
| AC-003 | REQ-003 | Desktop: an Org member started from its view gets Stop enabled while running and Send after | Desktop browser check or probe case |

## Scope Guardrail

- **In:** the Org member composer access (web).
- **Out:**
  - the server's in-band snapshot on composition changes (correct behavior, kept);
  - Team and standalone paths (not affected, preserved);
  - the probe frame capture's `KEEP` filter (a test aid; follow-up if wanted);
  - no data or contract change.
- **Preserved:** every send, refusal and lost-message behavior of 540 and 533; the read-only rule while a send is really pending.

## Decisions

| ID | Question | Reasoning and decision | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Fix on the server (no snapshot mid-send) or on the web (reactive pending state)? | The in-band snapshot on a unit's liveness change is correct and needed: the view must learn the new unit. The defect is the web deriving `access` from untracked state; any tracked change mid-send would expose it. **Fix the web** | Solution Designer | Decided |
