# Solution Revision Record: autobyteus-830

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-830 (the founder's voice note, two screenshots); the PM's go | N/A | N/A | Requirements Approved (Solution Designer, within the direction); Design Complete, Small / Low | UC-001..006, REQ-001..005, AC-001..005, DEC-001..004 | Direct implementation |
| SR-001a | Design | IR-001 DI-001 | DI-001 | Design Complete | Design Complete, Small / Low | REQ-005, DEC-004 | Direct implementation (correction) |

## Revision Entries

### SR-001: Icon-only chat button, no grey line, one-line hint

- Evidence:
  - the SDK launcher markup and styles;
  - Lead Radar's title bar;
  - the hint clip, reproduced in Chromium (`evidence/solution/`).
- Decisions DEC-001..004:
  - change the SDK launcher (Lead Radar is its only user);
  - the label becomes the button's name and tooltip;
  - shorter hint and a one-line rule;
  - patch versions.
- Approval: the Solution Designer, within the direction. The founder is informed in the Solution Designer's conversation (2026-12-13).
- Route: Small / Low → implementation engineer. Publishing waits for the founder's word (design-spec Release Plan).

### SR-001a: IR-001 DI-001 answered

- The engineer was right on both points, and the code confirms them.
  - `application.json` has no version (Lead Radar `RELEASE.md:19`), so it stays unchanged. `package.json` is 1.2.1, with the root versions in `package-lock.json` in sync; the SDK ranges wait for publication.
  - The phone's `scroll-margin-top: 116px` (`styles.css:183`) existed only for the wrapping note. It is removed with `.topbar .pill`, and the standard 72 px applies again.
- No behavior or requirement change.
