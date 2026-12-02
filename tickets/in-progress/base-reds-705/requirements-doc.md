# Requirements Document

## Document Status

- Status: `Approved`.
- Current solution revision ID: SR-001.
- Requested by: `/project_task_manager`, Task autobyteus-705.
- Approved by: the Solution Designer within the Task's direction (each case green with its cause and commit named, or brought to current behavior with the reason).

## Scope Guardrail

- **In scope:** SIR-002, DLP-006, G5-001.
- **Out of scope:** autobyteus-703, autobyteus-704, any release, project rule files.
- **Preserved:** what each case proves about the product. A user's `.env` bytes are never changed by the app beyond the settings it sets or removes.

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-001 | Each case is green on the ticket's head (alone **and** in the whole probe), with the **commit that turned it red** and a **plain decision**: product defect (fixed, red test first; reported as urgent at once), page changed on purpose (the case updated, citing the change), or probe defect (fixed, with the reason). No product assertion is dropped |
| REQ-002 | **Settings file:** removing a setting the app added restores the user's `.env` exactly. In particular, removing the file's last line removes the line ending that adding it introduced, so add-then-remove is byte-identical. Other lines and their endings are untouched |

## Acceptance Criteria

| AC | REQ | Expected | Verification |
| --- | --- | --- | --- |
| AC-001 | 001 | For each case: the red commit (bisect logs), the decision with its reason, and green runs alone and in the whole probe on the head | Trace notes; probe logs |
| AC-002 | 002 | Specs of `environment-assignment-lines`: add then remove gives the original bytes, for a file with and without a final newline, `\n` and `\r\n`, and a removal of a middle line. Red on the base if the lead holds | Specs |
| AC-004 | 002 | A spec: around a set or a removal, every line of another key, a comment, a blank line, an `export` line and a quoted value is byte-identical, as are their line endings. Only the key's own line changes | Spec |
| AC-003 | all | `env -i` with an allowlist; test data only; no Docker against the real daemon; the load rule (one heavy run at a time, no wait loops, timed parts under 40) | Logs |
