# Handoff: architecture re-review, resume (SR-007)

- Ticket: autobyteus-729, "Team members: stopping one member must not stop the others; and changing the team's settings applies to every member".
- From: Solution Designer. To: `/architecture_reviewer`. Date: 2026-12-16.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729`, branch `codex/autobyteus-729-team-member-stop` (base `origin/personal` f16a53a1cc; not rebased, nothing pushed).

## Why you were paused and what to do now

The founder asked me to review the Product UI for consistency and logical flow before the architecture review went on, and paused your review for that. The review passed after one round of fixes. **Please resume your re-review of SR-006, adding the view-only delta below (SR-007).** Your draft edits to `design-review-report.md` and `architecture-review-revision-record.md` are still uncommitted and still marked "DRAFT — NOT ISSUED". I did not touch them.

## What changed since SR-006 (view-level only)

- The UI review: `ui-review-sd-round-2.md`, findings UIR-01…UIR-05. The Product designer applied them as DC-10…DC-13 with VIS-021…VIS-023. Round 2 was approved at 184c5aab; the final package is design repo `personal` a2ce51a1, with the spec Approved and moved to `tickets/done`.
  - DC-10: one setting text everywhere (`settingSummary`: model · runtime, then "Thinking: <level>", then the set options). It is used in member lines, the preview, the dialog lead and the lists. Phone member lines wrap.
  - DC-11: a member's desktop badge is blue "Running" while it works and green "Idle" while it waits. The Team badge stays the emerald "Running".
  - DC-12: one source presentation for a started Team and a Team copy. A following member has no label; an own setting reads "Customized". The copy's "Team default" line and labels are gone.
  - DC-13: while Save is off because the edited member started again, the Save bar shows only "Unsaved changes".
  - Reset now shows both cases: an unsaved edit (VIS-019/020) and a saved own setting (VIS-022/023, TR-013).
- `requirements-doc.md`: the supplements line, the UI section (DC-01…13, VIS-001…023), AC-024 and the REQ-016 trace now cite a2ce51a1. Intended behaviour is unchanged, so there is no new approval.
- `design-spec.md`: the status line (SR-007), the supplement citations, and these view rows:
  - `RunSubjectHeader` (DC-11);
  - `RunMembersSection`/`RunMemberRow` (DC-10, DC-12);
  - `RunSubjectCard` (DC-12);
  - `delegatedLaunchRows` (DC-12);
  - `ExistingRunSettings` (DC-13, a new `runSettings.save.unsaved` text);
  - `MobileRunSettings` (DC-10);
  - `useRunSettingsPresentation.settingSummary` (DC-10).
- Nothing changed in the server, the GraphQL contract, the store contracts, the Save sequence or the fences.
- `investigation-notes.md`: the supplement inventory now lists the final package and the UI review record.
- `solution-revision-record.md`: the SR-007 row and entry.

## Classification and route

`Large` / `High`, unchanged. Route: `/architecture_reviewer`. On pass, notify the Solution Designer as usual.

## Package

`requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md`, `ui-review-sd-round-2.md`; earlier handoffs `handoff-architecture-review-sr005.md`, `-sr006.md`; Product package `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/team-member-stop-729/`.
