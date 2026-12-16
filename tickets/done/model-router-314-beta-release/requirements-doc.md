# Requirements: autobyteus-314 beta release round

- **Status:** Approved (beta release round).
- **Task:** autobyteus-314 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- **Requested by:** the founder, through `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`).
- **Baseline:** this extends the finalized 314 requirements. They are archived on `personal` at `tickets/done/model-router-outcome-feedback/requirements-doc.md`: REQ-008…023, AC-008…030, D-1…D-27. That file is finalized and is not edited. This file adds only the release round. The software does not change.
- **Authorities read:** RELEASE.md (owned by the delivery engineer), the Task description and comments (read again 2026-12-16), and the archived requirements and follow-ups.

## Why

The founder asked the original team to release 314 if it has not shipped yet. The Task's "Release acceptance criterion" says: "Publish and verify a beta containing 410d04bc53 under RELEASE.md. Avoid duplicate tags if included by another publisher. Release notes must disclose startup removal of legacy usage-event, decision, switch and proposal logs. Report release URL, tag, inclusion and workflow results. Merge alone does not close this ticket. No stable release." Its constraints say: "Beta release explicitly required by founder."

## Use case

| ID | Use case | Status | Basis |
| --- | --- | --- | --- |
| UC-R1 | A beta user installs the next beta and gets the 314 Model Router changes. The release notes tell them, before they upgrade, that the legacy logs are removed at startup. | In scope | The founder's request (Task description, comment of 2026-12-16) |

## Requirements

| ID | Requirement |
| --- | --- |
| REQ-024 | Publish the next **beta** of AutoByteus under RELEASE.md, containing the 314 merge `410d04bc53`. If another release already contains `410d04bc53`, or is publishing it, do not cut a second tag for it: report that release instead. Do not cut a stable release, submit to the App Store, deploy anywhere or pause. |
| REQ-025 | The release notes disclose two things: (1) at startup the update removes the legacy Model Routing logs (usage events in `run-events/`; decisions, switches and proposals in `model-routing/decisions_*`, `switches_*`, `proposals_*`). Users who need them should save them before upgrading. There is no supported rollback. Run conversations and router request history are kept. (2) The AC-021 limitation: a live usage-limit switch on a really blocked model was not tested (D-25; follow-up in autobyteus-873). |

## Acceptance criteria

| ID | Criterion | Verified by |
| --- | --- | --- |
| AC-031 | A published beta release exists whose tag contains `410d04bc53` (`git merge-base --is-ancestor 410d04bc53 <tag>`), with a version after `v1.5.19-beta.2` that meets RELEASE.md's iOS version floor (1.5.18 is skipped). No second tag was cut for 314 by this round if another release already shipped it. | The delivery engineer's release report, checked by the Solution Designer |
| AC-032 | Every release workflow RELEASE.md runs for a beta finished, with its result reported: desktop, server Docker, Android, and iOS build/TestFlight only. No App Store submission, stable release or deployment happened. | The run URLs and results in the release report |
| AC-033 | The published GitHub release's notes contain both REQ-025 disclosures. | The release URL's notes, read by the Solution Designer |
| AC-034 | **Completion:** this ticket is done only when AC-031…033 are verified on the published release. The merge alone, a tag without its workflows, or unpublished notes do not complete it. A failed workflow is reported as a blocker, not as completion. | The Solution Designer's receipt verification |

## Scope Guardrail

- **Out of scope:** any code change; a stable release; an App Store submission; a deployment; changes to the finalized 314 ticket folder.
- **Preserved:** RELEASE.md's own beta procedure and checks, which the delivery engineer owns.

## Decisions

| ID | Decision | Owner | Reference |
| --- | --- | --- | --- |
| D-28 | Release 314 in the next beta, and add the release to 314's requirements, with verified publication required for completion. Beta only. | The founder | The Task's "Release acceptance criterion" and constraint "Beta release explicitly required by founder". The PM's message of 2026-12-16: "Founder explicitly requests the beta release be in 314's requirements … record it in the formal requirements and acceptance criteria for this release round, with verified publication required for completion." |
| D-29 | Record the round here, as an addendum, rather than reopening the finalized archived requirements. | Solution Designer | Finalized documents are not edited in place. This file names its baseline. |

## Approval

Approved by the founder's explicit request (D-28), relayed in the PM's words above and recorded in the Task. Nothing here needs another decision of the user. Recorded in SR-018.
