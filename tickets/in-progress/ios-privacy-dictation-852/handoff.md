# Handoff — autobyteus-852 → implementation

- Result: Architecture Design Complete, **Small / Low**, direct implementation route (handoff rule: Small/Medium and Low → `/implementation_engineer`).
- Task: autobyteus-852 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), prerequisite for autobyteus-851.
- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852`, branch `codex/ios-privacy-dictation-852`, base `origin/personal` `a7ebaa88b0`. Finalization target `personal`. No release.
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852/tickets/in-progress/ios-privacy-dictation-852/`.

## What to do

Rewrite `docs/privacy/ios-mobile-privacy-policy.md` to the text in `design-spec.md` § "The Policy Text (target)". Set "Last updated" to the merge date. Every statement must keep its row in the statement → evidence map; do not add or strengthen facts. Documentation only: no code, Info.plist, App Store Connect, tag or release.

## Checks that matter

- AC-001/AC-002: text ↔ evidence map (design spec).
- AC-003: camera/QR, node and contact sections unchanged in meaning; same path.
- AC-004 (after the merge, delivery): the GitHub blob URL and the raw URL on `personal` serve the "Microphone and dictation" heading and the new date.
- AC-005: the Solution Designer sends `app-privacy-assessment.md` to the PM for 851.

## Documents

requirements-doc.md, investigation-notes.md, design-spec.md, solution-revision-record.md, app-privacy-assessment.md, follow-ups.md (FU-852-001..003, not to fix here; the SD sends them when the ticket leaves the team).

## Constraints carried

Keep user data private; no pairing links, codes or keys in anything. No pauses or quiet windows without the founder's permission. Project rule files are unchanged.

## SR-003 round (reopened 2026-12-15)

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852`, branch **`codex/ios-privacy-dictation-852-r2`**, base `origin/personal` `ce9c8dbcb1`. The ticket folder is back in `tickets/in-progress/`.
- Change in `docs/privacy/ios-mobile-privacy-policy.md`, to design-spec.md § "The Policy Text (target)":
  - "Where it goes": after "…then deletes it." add the interruption sentences (left-behind file in `extensions/voice-input/data/temp` until deleted or Voice Input removed);
  - "Your choices → Data on a node": add how to delete such a file, or remove Voice Input.
- Nothing else in the text changes. Keep "Last updated" on the merge date. No mention of a future fix.
- Checks: the two new statements against the map rows (S-12, S-18, S-19); after the merge, blob and raw URLs show them (raw can be cached for a few minutes).
