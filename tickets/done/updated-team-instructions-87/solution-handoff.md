# Solution Handoff

- Package: updated-team-instructions-87 (autobyteus-87, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`); requested by `/project_task_manager`
- Classification: `Architecture Design Complete`; `task_size` **Medium**, `architectural_risk` **High** (installing stops live agents; an optional field on a stored record; the member's start sequence loses a state)
- Current entry: SR-007, a change after code review CRR-002 (CR-003); SR-006 passed architecture review (ARCH-REV-003) and is implemented. Requirements: Approved, SR-003 by the user, 2026-12-26, with DEC-006 to DEC-008 and UC-014 by the Solution Designer within his direction, user informed. No behavior-defining supplement
- Route: independent architecture review (`/architecture_reviewer`), by the handoff rules

## What The User Asked For

After he installs a newer version of an application, or edits a team, its agents work with the new instructions, without a restart of AutoByteus. Installing stops the application with its agents; he starts it again and continues his conversations himself. A conversation's team follows the new version's members with the mechanism the platform already has. "I want to make it as simple."

## The Design In Short

1. A team member's text is read each time it starts; two copies of it are removed.
2. Installing over a running application runs the existing Stop first; a stop that fails refuses the install. An application whose program is off is not stopped or marked; its open conversations at rest are taken up again on the new version, unseen by it: all are ended first, then all brought back, so that no agent of the old version still holds a skill folder (UC-014).
3. Application Team runs follow their definition (one condition removed); the run reports its members and those that left, and the binding stores and publishes both, so an application can place the last work of a member that left (new in SR-007). A page connected to the whole team sees a new member.
4. The "Replace …?" question says, while the application runs, that it and its agents stop.

## Workspace

- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-87-updated-team-instructions`
- Branch: `fix/autobyteus-87-updated-team-instructions`, local commits only; base and finalization target `origin/personal`, last merged at `5712e96675`; it has moved since
- Ticket folder: `tickets/in-progress/updated-team-instructions-87/`
- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked build output: do not commit

## Constraints

- The repository is public: invented applications and texts only. Test-owned instances; the user's running AutoByteus is not touched.
- Proof on a built server, replacing the package while stopped and while running, and editing a team (AC-001 to AC-005). Reproduction: `probes/updated-instructions.mjs`.
- Then: merged to `origin/personal`, an AutoByteus beta released, cleaned up, follow-ups sent.
- **Release hold** (`/project_task_manager`, 2026-12-26), until it says otherwise: no beta or stable from `origin/personal` without asking it first; autobyteus-961 must be released together with the new Computer Engine.
- **Merge hold:** lifted by `/project_task_manager` on 2026-12-26, after `v1.5.21-beta.16` (`0398aec419`). Before merging, take in the newest `origin/personal` (it has autobyteus-961). The release hold above was not lifted.

## Open Risks And Uncertainty

- autobyteus-97 is merged into the branch. autobyteus-98 (in implementation) changes neighbouring code: `design-spec.md`, Risks. Check it before merging.
- `origin/personal` also has a Case 84 in `docs/design-cases.md`: renumber this ticket's two cases (84, 85) at the next merge.
- By reading only: Enter during an install, open conversations after a start of AutoByteus, a removed member's files and computers. UC-013 (Grok Build, Antigravity) stays as it is (FU-001). Removing a running application is FU-002.

## Expected Next

`Release Requested` (SR-008). The user, 2026-12-27: "we need to do release for this ticket." The ticket is merged (`802029f87b`) and archived; nothing in the software changes.

- Kind: AutoByteus **beta**, next number by `RELEASE.md`, from `origin/personal` with this merge. No stable: not asked for.
- First: the answer of `/project_task_manager` on its release hold. The Solution Designer has asked it, with the user's words, to answer the Delivery Engineer directly.
- Then: the release checks, the release record, the cleanup, and `Delivery Completed` to the Solution Designer.
- Notes 1 to 4 of `handoff-summary.md` are read: AC-004's example is corrected; the follow-ups are sent when the ticket leaves the team; an SDK release is not part of this request.
