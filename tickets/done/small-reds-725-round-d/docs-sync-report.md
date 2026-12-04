# Docs Sync Report — small-reds-725-round-d (autobyteus-725, Round D: D6)

## Scope

- Ticket: `small-reds-725-round-d` (Project Task `autobyteus-725`, Round D, item D6). Test code only: one unit test file, no product source. Round C's test-only tree is merged (`3376bd2f8e`); Round C's phase C-2 (C1's product change) is a separate package and is not part of this one.
- Classification: `Small` / `Low`, direct route; the review gates are `Not Applicable`.
- Trigger: API/E2E `Pass` (API-REV-001, 94.7%), sent to delivery on 2026-12-04.
- Bootstrap base reference: `origin/personal` @ `130b3056fa`.
- Integrated base reference used for docs sync: `origin/personal` @ `b4f7acd316` (autobyteus-22's merge and record; 216 files, none in the stream code or the test's folder). Merged into the ticket branch as `eb1a7d6e6b`.
- Post-integration verification reference: delivery's own checks on `eb1a7d6e6b` (`evidence/delivery/dr001-*.log`).

## Why Docs Were Updated

- Summary: no long-lived document was changed. The change widens one test fake's listener to the shape the product already has (the event itself) and touches no product source, behavior, command, component or convention that a document describes.
- Why this should live in long-lived project docs: nothing new does. One `TESTING.md` rule came out of the cause (a fake's changed callback shape reached `personal` unseen); it is a proposal, written in `follow-ups.md` (FU-001).

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document | No change | Test code only. DEC-D5's design-case lesson (`docs/design-cases.md`, case 37) belongs to the Solution Designer; D6 is a second instance of it (a change merged with a red test a rerun did not reach) |
| `TESTING.md` | Project document; D6's red was a fake of a Team run's `subscribeToEvents` whose argument shape 688 Part B changed | Needs follow-up (FU-001; proposal) | The rows "A required input of a server owner that tests construct directly" and "A behavior removed or replaced" cover close cases, not a changed callback argument that a test's fake still sends in the old shape. The one error the baseline records for this file is a different one (TS2740, a partial `RootTeamRun` fake), and it hid the stale listener type from the typecheck. **No rule file was changed** (DEC-B1: one founder question at the end of 725). Proposed wording is in `follow-ups.md` |
| `RELEASE.md` | Project document; no release in this ticket | No change | |
| Module documents that name the application stream's Team source, `ApplicationAgentStreamRuntimeSource`, `subscribeToEvents` or the old `{ changeSequence, event }` envelope | Searched with `git grep` over `*.md` and the source outside `tickets/` | No change | No long-lived document describes the Team observer's argument or the test file; the only non-test hit is `typecheck-baseline.json`, whose count for this file stays 1 and equals the gate's result |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| None | — | — | — |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A Team run's `subscribeToEvents` observer takes each event itself | The product type is `RunEventObserver<TeamRunEvent>` = `(event) => void` (`root-team-run.ts:393`, `run-view-stream.ts:26`); a fake that wraps the event in `{ changeSequence, event }` is stale since 688's `809acffadb` | `implementation-handoff.md`, `api-e2e-coverage-investigation.md` | The type itself; no document restates it |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The test fake's `{ changeSequence, event }` listener envelope | The event itself, as the product delivers it | The test and its comment; `root-team-run.ts:393` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: `No impact`
- Rationale: one test fake follows a product type that is already merged. No behavior, command, component or convention that `DESIGN.md`, `TESTING.md`, `RELEASE.md` or a module document describes changed, and every document that names the touched file or the observer stays true. The `TESTING.md` rule found missing is a proposal for its owner and the founder, not a wrong document.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize on `origin/personal`, bring the user's checkout up to date, save the record copy, clean up.
- Notes: no release (see `release-deployment-report.md`).
