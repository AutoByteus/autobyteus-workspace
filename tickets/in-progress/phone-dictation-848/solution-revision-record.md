# Solution Revision Record — autobyteus-848

## Revision Index

| SR | Date | Kind | Summary |
| --- | --- | --- | --- |
| SR-001 | 2026-12-15 | Requirements | Baseline: UC-001 to UC-008; native recording in the apps (DEC-001); a narrow phone permission for Voice Input (DEC-002). Approved within the direction. |

## Revision Entries

### SR-001 — Requirements baseline

- Trigger: Task autobyteus-848, with the founder's words and Android screenshot (2026-12-15).
- Prior status: N/A. Current status: Approved (Solution Designer, within the direction; the founder informed).
- Affected: UC-001 to UC-008, REQ-001 to REQ-007, AC-001 to AC-008, DEC-001 to DEC-006.
- Evidence: investigation-notes.md.
  - The phone skips availability.
  - `/rest/extensions/*` and the `extensions` query are owner-only.
  - Phones commonly use `http` (no secure context).
  - The shells have no microphone permission but do have an origin-scoped bridge.
- Next: architecture design.
