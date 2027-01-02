# Handoff: the App Builder page (autobyteus-1083), SR-007

- Result: `Architecture Design Complete`. task_size `Large`, architectural_risk `High`. Evidence: `design-spec.md`, "Task Size And Architectural Risk".
- Request: a page like Agent Builder for the App Builder agent, with a button in the chat that opens the finished app. Requested by
  `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03` for the user; Task autobyteus-1083.
- Approval: the user, 2027-01-02 (quote in `requirements-doc.md`): the page, apps opening directly, beta first. Nothing waits for him.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1083-app-builder-page`, branch `codex/autobyteus-1083-app-builder-page`, base and
  finalization target `personal`, base revision `6db0e7a26c`. No source changed, nothing committed.

## SR-007, 2027-01-02: answer to ARCH-REV-003

DR-006: `design-spec.md`, "Folding And The Row's Click", row "No motion" and "Folding told from finishing"; the case stands in the test guidance. DR-003 and
DR-005 are worded in the spec. Nothing else changed since SR-006.

## SR-006, 2027-01-02: what was new, and all that needs review now

The user tried the design and asked for two changes in the rows below App Builder: rows must not jump in when unfolded, and a click on the row
unfolds it. The Product Team corrected the design (integrated in `personal` of `autobyteus-web-design`, `ecf61079`), and the Solution Designer
checked it. The implementation (IR-002, after the first code review) is paused at the user's request and waits for this package.

- Requirements: REQ-018, REQ-019, AC-021 to AC-024, DEC-015, DEC-016. Approved by the user's own words.
- Design: `design-spec.md`, "Folding And The Row's Click (SR-006)", one line in the Design Walk, the file mapping and the guidance for tests. Unchanged:
  data contract, server, dependencies, everything reviewed in ARCH-REV-002.
- Look at: the state in `builderRunListStore`, `open-run` apart from the row's click, and the CSS rule that hides folded rows but lets a finished part fade.
- Evidence: `design-review-3.md`; measurements in the design ticket `app-builder-rows-1083`.
- Source state: branch head `ad24a755b4`; BuilderWorkRows.vue today uses `v-if` for the rows and keeps the unfolded state in the component.
- After a Pass: `/implementation_engineer` resumes with this package and finishes IR-002 and SR-006 together.

## Round 2

ARCH-REV-001 (`design-review-report.md`) is answered in SR-005, finding by finding, in `solution-revision-record.md`. New or changed in
`design-spec.md`: "Who Reads And Holds The Data", DS-001b, 002, 003, 005, 006, Dependency Rules, the rule for an app's open conversation.

## What to look at first (round 1)

1. The data contract: three GraphQL changes, one feed field, one new file, the app note and the app link.
2. DS-006, deleting while a team works: the order of the stops, and that no server rule changes. Only read, not run.
3. DS-001b, sending into an existing conversation with `draft: null` and attachments.
4. Step 1 of the sequence: Agent Builder's rule becomes a rule for two pages without a visible change.

## Open risks

- Not run yet: the event, the deletion order, sending into an existing conversation, the agent keeping to the link's form.
- A home folder behind a symbolic link; conversations older than the newest six. Both accepted, see "Risks".
- Codex has little of its weekly allowance left until 8 January.

## After the review

- The Solution Designer gives the App Builder's text and avatar (`autobyteus-agents`) to the Agent Package Creator team. Done and merged on 2027-01-02, `e2f6860536`.
- Then implementation in the order of the design. Merge to `personal`, then a beta release. A stable release needs the user's word.

## Documents

In this folder: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md`, `contract-check.mjs`,
`design-review-1.md`, `design-review-2.md`, `follow-ups.md` (FU-001, not urgent).
Approved design: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/app-builder-page-1083/ui-ux-spec.md`.

## Route

`get_handoff_rules`, rule for `task_size=Large or architectural_risk=High`: `/architecture_reviewer`, 2027-01-02, and again for round 2.
SR-006, 2027-01-02: the same rule, `/architecture_reviewer`.
SR-007, 2027-01-02: again `/architecture_reviewer`.
