# Solution Revision Record: autobyteus-830

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed | Task autobyteus-830 (the founder's voice note, two screenshots); the PM's go | N/A | N/A | Requirements Approved (Solution Designer, within the direction); Design Complete, Small / Low | UC-001..006, REQ-001..005, AC-001..005, DEC-001..004 | Direct implementation |
| SR-001a | Design | IR-001 DI-001 | DI-001 | Design Complete | Design Complete, Small / Low | REQ-005, DEC-004 | Direct implementation (correction) |
| SR-002 | Requirements | The founder: "This ticket should release thanks" (2026-12-14) | — | Approved | Approved (founder) | REQ-006, DEC-005, AC-006 | The releases are in scope; the route is unchanged |
| SR-003 | Mixed | The PM's check: stable v1.5.16 is out, and the listing holds one version per app | — | Approved | Approved (Solution Designer, within the direction) | REQ-006, AC-007 | Listing minimum stays 1.5.16-beta.9; proof on stable |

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

### SR-002: The releases are in scope

- The founder told the Solution Designer on 2026-12-14: "This ticket should release thanks". REQ-006, DEC-005 and AC-006 are added. The scope now holds the four releases, in the design's Release Plan order, plus the check of the update on an isolated node.
- The design is otherwise unchanged; Small / Low.

### SR-003: Stable 1.5.16 users keep Lead Radar

- The PM: stable v1.5.16 is out, and the signed listing holds one version per app. A 1.2.1 entry that named the new beta as its minimum would tell stable users they need a beta.
- Evidence: `v1.5.16` has frontend contract 7 and contains beta.10. 1.2.1 changes only page code bundled into the app, with the contract unchanged.
- Decision: the entry's `minimumAutoByteus` stays `1.5.16-beta.9`. AC-007 proves a fresh install and the update from 1.2.0, with data kept, on an isolated stable 1.5.16 node before the listing entry. If that fails, the listing step waits and the PM is told why.
- The beta is named by `RELEASE.md` (likely `v1.5.17-beta.1`).

### SR-004: DEC-006, the real-search release check

- Delivery asked about Lead Radar `RELEASE.md:20` (one real search with a real Tavily key; no agent holds one). Decision: reuse the founder's 1.2.0 confirmation and record it as a deviation from the guide. The backend, agent and manifest are unchanged, and the SDK diff is the frontend chat files only. Low risk, decided by the Solution Designer, with the founder informed. Requirements and design are unchanged.

### SR-005: Round 2, no own top row (reopened 2026-12-14)

- Trigger: the PM reopened the Task on the founder's word (autobyteus-837 merged in): "we don't even need the top row … for both application".
- Added: UC-007..009, REQ-007..009, AC-008..010, DEC-007..010.
- Approval: the Solution Designer, within the direction; the founder is informed. The release waits for his new word (DEC-007).
- Design: the "Round 2" section. Small / Low → implementation engineer.
- The ticket folder moved back from `tickets/done/` to `tickets/in-progress/` on branch `codex/autobyteus-830-top-row`.

### SR-006: Proofline keeps its row and moves up

- The founder, 2026-12-14, with a desktop screenshot of Proofline: "it seems like a proof line seems to be okay or we can move it a little bit up … not a big problem". So REQ-008, AC-009 and UC-008 are changed. DEC-011 supersedes DEC-009 and sets the amounts: the row's padding 18 → 10 px (phone 12 → 8); the headline's top space 56 → 24 px (phone 12).
- Found while reading: a later rule overrides the phone's 24 px, so phones show 56 px too.
- Lead Radar is unchanged: its row goes. Still Small / Low.

### SR-007: Proofline unchanged

- The founder, 2026-12-14, with a phone screenshot of Proofline 0.3.0: "To be honest I don't really see much problem for proofline". DEC-012 withdraws REQ-008, AC-009 and UC-008 from scope. Round 2 is Lead Radar 1.2.2 only, with its listing entry. Small / Low.

### SR-008: The Proofline move-up is back

- The founder, 2026-12-14, after hearing the move-up was already built and kept aside: "That's fine we can keep it keep the changes for proofline no worry". DEC-013: REQ-008, AC-009 and UC-008 are in scope again, as SR-006 designed them. The Proofline worktree is restored at `bed662f` (`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-830-proofline`, branch `codex/autobyteus-830-top-row`). Small / Low.
