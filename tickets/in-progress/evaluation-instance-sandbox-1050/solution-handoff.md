# Solution handoff: autobyteus-1050, evaluation instances in a light sandbox

- Result: `Architecture Design Complete`. Package `evaluation-instance-sandbox-1050`, `SR-005`, 2026-12-31
- `task_size`: `Medium`; `architectural_risk`: `High` (what an instance's programs may see and reach, process start on three systems, a tool's answer)
- Route: `get_handoff_rules`, rule "Architecture Design Complete with … architectural_risk=High" -> `/architecture_reviewer`
- Requirements: approved by the Solution Designer within the direction, the user informed 2026-12-31. No decision waits for the user; FU-002 is a later question for him.
- Requested by: `/project_task_manager`, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`; Task autobyteus-1050 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`

## Request

Run each whole evaluation instance (server, agents, all their commands) in a light sandbox on Mac, Linux and Windows, so a tested agent works as if alone on the computer. Host sign-ins, network and tools stay open; usual commands must not break; one call to start and one to stop. Not protection against a hostile agent. Merged, verified, cleaned up; a release is a separate decision.

## Workspace

- Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/evaluation-instance-sandbox-1050`, branch `codex/autobyteus-1050-evaluation-instance-sandbox`, base and target `origin/personal` (`7ef7b6757b`). The ticket folder is not committed yet; no production code is changed.
- Ticket folder: `tickets/in-progress/evaluation-instance-sandbox-1050/` in the worktree.

## The solution in five lines

1. The instance's server starts through a launch file in its folder that puts it into `sandbox-exec` (Mac) or `bwrap` (Linux, Docker, WSL).
2. Closed: visible entries of the home folder, AutoByteus data, registered workspaces elsewhere, other instances. Opened again, by name and with their links: what this instance needs (packages, tools, programs and files named by settings, linked settings, our own program).
3. On the Mac three small programs stand in for `ps`, `pgrep`/`pkill` and `top`; on Linux the sandbox has its own list.
4. The start's answer adds `workFolder` and, only when the computer can't make the sandbox, `withoutSandbox` with the reason.
5. Own temporary folder; one removal deletes all.

## Evidence

Proven with a prototype: two whole instances at once on the Mac with real Claude, Codex, Grok and Antigravity agents; the Linux form in our Docker image, in WSL on a runner and with our installed Ubuntu app's permission. See the investigation notes, P-1 to P-16.

## Open risks

- R-1: the real Linux app image was not run in the sandbox (AC-010).
- R-2: an added runtime account with the closed data folder was not tried (AC-006).
- DEC-005: Docker nodes on hosts with AppArmor run without the sandbox and say so.
- DEC-007: real vendor programs run in WSL only if the user releases his Windows PC.

## Constraints for the next roles

- The user's Windows PC is off limits; windows-2025 runners instead. Linux: an Ubuntu virtual machine on this Mac. Keys only through the test vault. One heavy job at a time.
- Overlap with autobyteus-927 in three texts (design, Change Scope).

## Expected next action

Implementation of the SR-005 design, which passed the architecture review (ARCH-REV-003). SR-006 only adds evidence: an instance started inside an instance is a real case and stays in scope as AC-006 says.
