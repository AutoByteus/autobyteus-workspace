# Docs Sync Report — small-reds-725-round-c (autobyteus-725, Round C: the test-only tree)

## Scope

- Ticket: `small-reds-725-round-c` (Project Task `autobyteus-725`, Round C). This delivery covers **only the test-only tree**: D1, D3, D5, the four gate headers, the C1 rule tests and the RC-12 record. **C1's product change (phase C-2, `Medium` / `High`, DEC-C4) is not in the tree and not delivered**; it waits for the architecture review and the founder's word (DEC-C5). Rounds A and B are `tickets/done/small-reds-725/` and `tickets/done/small-reds-725-round-b/`.
- Classification of this tree: `Small` / `Low`, direct route; the review gates are `Not Applicable`.
- Trigger: API/E2E `Pass` (API-REV-001, 93.7%), sent to delivery on 2026-12-03.
- Bootstrap base reference: `origin/personal` @ `464bda0e9b`; the implementation refreshed onto `76049d5fe1` (autobyteus-688 Part B).
- Integrated base reference used for docs sync: `origin/personal` @ `76049d5fe1`: it had not moved since the implementation's refresh, so the branch was already current and no merge was made.
- Post-integration verification reference: not needed (already current). Delivery's own checks on the committed tree are in `evidence/delivery/`.

## Why Docs Were Updated

- Summary: no long-lived document was changed. The tree changes test code only (9 files: two new unit files, D1's expectations, D5's guard list, D3's probe and four comment-only header edits) and no product source, behavior, command, component or convention a document describes.
- Why this should live in long-lived project docs: nothing new does. One more `TESTING.md` rule came out of D5; it is a proposal, drafted as exact wording (below).

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; C1 would change two lifecycle owners | No change | C1 is not built. DEC-D5 also names "a lesson for design case 37" (`docs/design-cases.md`), which the Solution Designer owns and adds; delivery did not touch it |
| `TESTING.md` | Project document; D5's red was an architecture guard that a merge did not run | Needs follow-up (FU-001; proposal) | Lines 119-124 name only moving, renaming or splitting a source file as marking `tests/architecture` **Rerun**, and the cheap-gates paragraph (171-175) does not list the folder, so an added importer can merge red (autobyteus-688 Part B did). Delivery drafted the exact wording as `evidence/proposals/architecture-folder-wording.md`; **no rule file was changed** (DEC-B1; Round C's scope). It joins three earlier proposals that wait for the same founder question: Round B's temp-folder wording, Round A's `CONNECTED` rule and 706's live-AGY-model rule |
| `RELEASE.md` | Project document; no release in this ticket | No change | |
| `autobyteus-server-ts/docs/modules/agent_team_execution.md` (lines 385 and 593-594), `standalone_agent_run_root.md` (line 79), `remote_collaboration.md` (lines 320 and 325) and `docs/design/collaboration_model.md` | They name `DelegatedRunIdleShutdown` and `DelegatedTeamIdleShutdown` and describe the idle schedule that C1 would change | No change | C1 is not built; the documents describe today's code, which the 12 plain rule cases pin. They change with C-2 |
| Documents naming `skill-update-notice-live`, the four gate suites or `agy-actual-solution-designer-skill-org-probe` | Searched with `git grep` outside `tickets/` | No change | None describes anything this tree changed. D1's wording equals the product builder's (`skill-update-notice-builder.ts`, `inlineCode`), which no document restates |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| None | — | — | — |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The proposed idle rules for a delegated agent and Team | Four rules (a status arms only on a change into quiet; a background task's end arms; a fire that finds the copy not quiet arms once more; a failed shutdown does not arm), pinned by 16 unit cases of which 4 are `it.fails` until C1 is built | `design-spec.md`, `design-for-founder-c1.md` (a plain-words draft for the founder), the two rule test files | Stays in the ticket until C1 is decided; it becomes `DESIGN.md` / module documentation only with C-2 |
| What a missing `origin` on `TURN_STARTED` would do | A design note: a typed constructor and a dispatch boundary that cannot stall the input queue | `evidence/design-note-turn-started-origin.md` (DEC-C3; the choice between "provider with a warning" and "fail the turn visibly" is the founder's) | Stays a note |
| Why an architecture guard merged red | Guards that scan source text by path are not reached by any import-based rerun | `evidence/proposals/architecture-folder-wording.md` | `TESTING.md`, proposed (above) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `skill-update-notice-live` expectations without inline code | Expectations with the path and file names as inline code, as the product writes them since autobyteus-320 | The test; `skill-update-notice-builder.ts` |
| The AGY Solution Designer probe's copied-skill assertions and its `design-*.md` precondition at the skill folder's top | Assertions for the link design (the capsule's `skills/solution-designer` is a directory link to the source skill, before and after the restore) and the precondition at `references/` | `evidence/proposals/D3-capsule-assertions.md` (DEC-C6) |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: `No impact`
- Rationale: test code only. No behavior, command, component or convention that `DESIGN.md`, `TESTING.md`, `RELEASE.md` or a module document describes changed, and every document that names a touched file stays true. The `TESTING.md` rule found missing is a proposal for its owner and the founder, not a wrong document.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize this tree on `origin/personal`, bring the user's checkout up to date, save the record copy, clean up. The ticket stays under `tickets/in-progress/` because phase C-2 is still ahead (see `release-deployment-report.md`).
- Notes: no release (see `release-deployment-report.md`).
