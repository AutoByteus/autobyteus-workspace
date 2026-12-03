# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-697 (the founder's rule: a failure that appeared without a ticket is its own ticket, the same day).
- Approved by: the Solution Designer within the Task's direction. **I-6's TESTING.md wording change is approved by the PM inside this Task** (Task comment), as the only project-rule edit.

## Scope Guardrail

- **In scope:** I-1…I-7 (see `investigation-notes.md`).
- **Out of scope:**
  - FU-623-02 (fixed in 685 E2);
  - FU-623-01 (autobyteus-219);
  - autobyteus-703 (episodic catalog);
  - autobyteus-704 (696's FU-001 and FU-004);
  - any release.
- **Preserved:** what each probe proves; every other TESTING.md rule.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | Each probe item (I-1, I-2, I-3, I-5) is green on the ticket's head, **with its cause named**: the commit where it turned red, and whether the **page changed** (the probe is updated to the current page, citing the change that made it) or the **product broke** (fixed with a red test first). A probe never loses an assertion of product behavior to become green |
| REQ-002 | The message-sender upgrade E2E skips when `MESSAGE_SENDER_UPGRADE_BASE_APP` is unset or empty, and runs as autobyteus-677 recorded when it names a released build |
| REQ-003 | TESTING.md's Docker sentence reads: "Give every container, volume and image the run creates a name of its own, and remove each by that name when the run ends", wrapped like its neighbours, with no other TESTING.md change |
| REQ-004 | A launcher test fails when a public Docker launcher's `docker run` carries `DB_TYPE` or `DATABASE_URL`; the Windows smoke asserts the same |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | For BTR-01, ARP-11, MRP-01/02/04/05/06 and LRL-001: the red commit (a bisect or the change's own ticket), the decision (page or product) with its reason, and a green run on the head (LRL-001 green in the full run). A product fix has a red-then-green test | Trace notes; probe logs |
| AC-002 | 002 | Unset → the file is skipped; set to a released build → runs (or the reason it can't run here is recorded and the gate logic is spec-tested) | Run logs; spec |
| AC-003 | 003 | The diff of TESTING.md is only those lines | Diff |
| AC-004 | 004 | The new assertion fails with `-e DB_TYPE=sqlite` re-added (mutation) and passes on the head, against the fake Docker | Run logs |
| AC-005 | all | No Docker command against the real daemon; `env -i` with an allowlist for every server; the load rule (one heavy run at a time, no wait loops) | Logs |
