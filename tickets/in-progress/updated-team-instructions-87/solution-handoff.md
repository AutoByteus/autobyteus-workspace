# Solution Handoff

- Package: updated-team-instructions-87 (autobyteus-87, Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`); requested by `/project_task_manager`
- Classification: `Architecture Design Complete`; `task_size` **Medium**, `architectural_risk` **High** (installing stops live agents; an optional field on a stored record; the member's start sequence loses a state)
- Current entry: SR-006, a small change after the Pass of SR-005 (ARCH-REV-002). Requirements: Approved, SR-003 by the user, 2026-12-26, with DEC-006, DEC-007 and UC-014 by the Solution Designer within his direction, user informed. No behavior-defining supplement
- Route: independent architecture review (`/architecture_reviewer`), by the handoff rules

## What The User Asked For

After he installs a newer version of an application, or edits a team, its agents work with the new instructions, without a restart of AutoByteus. Installing stops the application with its agents; he starts it again and continues his conversations himself. A conversation's team follows the new version's members with the mechanism the platform already has. "I want to make it as simple."

## The Design In Short

1. A team member's text is read each time it starts; two copies of it are removed.
2. Installing over a running application runs the existing Stop first; a stop that fails refuses the install. An application whose program is off is not stopped or marked; its open conversations at rest are taken up again on the new version, unseen by it: all are ended first, then all brought back, so that no agent of the old version still holds a skill folder (UC-014, new in SR-006).
3. Application Team runs follow their definition (one condition removed); the run reports its members and the binding stores them. A page connected to the whole team sees a new member.
4. The "Replace …?" question says, while the application runs, that it and its agents stop.

## Workspace

- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-87-updated-team-instructions`
- Branch: `fix/autobyteus-87-updated-team-instructions`, local commits only; base and finalization target `origin/personal`, merged at `402992cdf6`
- Ticket folder: `tickets/in-progress/updated-team-instructions-87/`
- `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are untracked build output: do not commit

## Constraints

- The repository is public: invented applications and texts only. Test-owned instances; the user's running AutoByteus is not touched.
- Proof on a built server, replacing the package while stopped and while running, and editing a team (AC-001 to AC-005). Reproduction: `probes/updated-instructions.mjs`.
- Then: merged to `origin/personal`, an AutoByteus beta released, cleaned up, follow-ups sent.
- **Release hold** (`/project_task_manager`, 2026-12-26), until it says otherwise: no beta or stable from `origin/personal` without asking it first; autobyteus-961 must be released together with the new Computer Engine.
- **Merge hold:** lifted by `/project_task_manager` on 2026-12-26, after `v1.5.21-beta.16` (`0398aec419`). Before merging, take in the newest `origin/personal` (it has autobyteus-961). The release hold above was not lifted.

## Open Risks And Uncertainty

- autobyteus-97 (in review) and autobyteus-98 (in implementation) change neighbouring code: `design-spec.md`, Risks. Check both before merging.
- By reading only: Enter during an install, open conversations after a start of AutoByteus, a removed member's files and computers. UC-013 (Grok Build, Antigravity) stays as it is (FU-001). Removing a running application is FU-002.

## Expected Next

Architecture review of the SR-006 delta only: DS-004's two passes and UC-014. Implementation of SR-005 is nearly done in this worktree; on pass it changes `takeUpOpenConversationsAgain` and adds the tests of AC-002 before its own handoff.
