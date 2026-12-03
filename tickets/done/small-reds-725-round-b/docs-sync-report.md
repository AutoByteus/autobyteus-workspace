# Docs Sync Report — small-reds-725-round-b (autobyteus-725, Round B)

## Scope

- Ticket: `small-reds-725-round-b` (Project Task `autobyteus-725`, Round B: autobyteus-722, 724, 723; Round A is archived as `tickets/done/small-reds-725/`, merged `7e3dbba994`). `task_size` `Medium`, `architectural_risk` `Low`, direct route; the review gates are `Not Applicable`.
- Trigger: API/E2E `Pass` (API-REV-001, 92.8%), sent to delivery on 2026-12-03.
- Bootstrap base reference: `origin/personal` @ `bade199959` (Round A's record); the implementation rebased onto `5838dae16b` before handing off.
- Integrated base reference used for docs sync: `origin/personal` @ `5838dae16b`: it had not moved since the implementation's rebase, so the branch was already current and no merge was made.
- Post-integration verification reference: not needed (already current). Delivery added checks on the committed tree (`evidence/delivery/dr001-*.log`), listed in the release/deployment report.

## Why Docs Were Updated

- Summary: no long-lived document was changed. Round B changes test code and test support only (24 files; no product source): 16 server e2e files read a content batch as its items, two release-script tests resolve their own temp folders, a shared module holds the live AGY model for the server helper and three web probes, and the probes' start was repaired. No behavior, command, component or convention a document describes changed.
- Why this should live in long-lived project docs: nothing new does. Three rules for `TESTING.md` came out of the work; they are proposals, not edits (below).

## Long-Lived Docs Reviewed

Include the project's `DESIGN.md`, testing guideline and release guide.

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project document; no component, owner or convention changed | No change | |
| `TESTING.md` | Project document; Round B applies its Rule 12 and its file-watching and temp-`HOME` passages, and it names `test-support/live-e2e/` (line 350) | Needs follow-up (proposals; DEC-B1) | Line 350 still holds: the new module sits beside the folder's other live-test support. **Three rules are proposed and none is written** (a rule file changes only with its owner, API/E2E, and the founder's yes): (1) the temp-folder wording, as exact text in `evidence/proposals/tmpdir-command-wording.md` (its cited lines 45 and 337 still exist on the current base); (2) a test sending on an agent or Team stream waits for `CONNECTED` (Round A, FU-003); (3) a live AGY test takes its model from the shared module and its preflight (autobyteus-706, FU-010; the module's location is now `test-support/live-e2e/agy-live-model.mjs`, re-exported by the server helper). They can go to the founder as one question at the end of 725 |
| `RELEASE.md` | Project document; B2b asks what a release runs | No change | Its "Checks Before Tagging" list and the Workflow Reference (line 707, which says the Python clean-image test is the workflow's test) are accurate: the answer confirms them. The gap that the Python test runs in no pipeline is FU-003 |
| `autobyteus-server-ts/docs/modules/secret_management.md` (lines 404-405) | It names `test-support/live-e2e/` files that "no longer exist" | No change | It lists two removed files by name; the new module is not one of them |
| Documents naming the touched suites, probes, `AGY_E2E_TOOL_MODEL` or `desktop-trust-provision` | Searched with `git grep` outside `tickets/` | No change | Only `RELEASE.md:707` and the two passages above match; none describes anything Round B changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| None | — | — | — |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Content leaves the agent and Team streams only as `SEGMENT_CONTENT_BATCH` | A test that reads the wire for `SEGMENT_CONTENT` must unpack a batch as its items (`agentStreamFramesOf`); the Org stream sends `agent_presentation_batch`. 16 files did not | `implementation-handoff.md` ("B1: same-cause readers", the full list) | The shared helper's own comment (code); a `TESTING.md` rule is not proposed because a test that forgets the unpacking fails loudly and the helper is the convention |
| A macOS temp folder is a symlink | A test whose temp folder reaches a check that compares real paths resolves it when it creates it | `evidence/proposals/tmpdir-command-wording.md` | `TESTING.md`, proposed (above) |
| What a release runs of the release-script tests | The Node tests run in CI on the Linux jobs only; the Python clean-image test runs in no pipeline and in no pre-tag check | `evidence/B2/IMP-B2b-beta8-pretag-answer.md` (verified by delivery against the workflows) | `RELEASE.md` already says it; FU-003 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The three web AGY probes' own model pick (`AGY_E2E_TOOL_MODEL`, the retired `gemini-3.8-flash-low`, `models[0]`) | `test-support/live-e2e/agy-live-model.mjs`: one default, `AGY_E2E_MODEL` as the only override, a preflight that fails when the model is not offered | The module's header; the server helper re-exports it |
| The server AGY helper's own copy of the model constant and the catalog query | The same module, re-exported with an unchanged API | `agy-live-model.ts` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: `No impact`
- Rationale: test code and test support only. No behavior, command, component or convention that `DESIGN.md`, `TESTING.md`, `RELEASE.md` or a module document describes changed, and every document that names a touched file stays true. The three `TESTING.md` rules are proposals for their owner and the founder; they are not caused by a wrong document.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize on `origin/personal`, bring the user's checkout up to date, save the record copy, clean up.
- Notes: no release (see `release-deployment-report.md`).
