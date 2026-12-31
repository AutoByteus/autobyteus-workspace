# Handoff Summary: autobyteus-1050, evaluation instances in a light sandbox

`task_size` Medium, `architectural_risk` High, reviewed route (architecture review `ARCH-REV-004`, source review `CRR-004`,
test-code review `CRR-005`, API/E2E `API-REV-001` Pass, 95%).

## What was delivered

An evaluation instance (the temporary copy of AutoByteus an agent starts to test agents) now runs in a light sandbox on
Mac, Linux, Docker and the Windows app's Linux environment.

- A tested agent sees only its own programs, and can't read or change other test instances, the visible folders of the
  home folder, registered workspaces or AutoByteus data. Sign-ins, tools and network stay the computer's.
- The start's answer adds `workFolder` for the project, and `withoutSandbox` with the reason when the computer can't make
  the sandbox. The instance then starts as before.
- Several evaluations can run at once. It is not protection against a hostile agent.
- On the Mac, inside a sandboxed instance, the Codex runtime runs with full access; the instance's sandbox is around it.

## Verification

Verified from the evidence, no user check needed: AC-001 to AC-010 proven, apart from the parts `DEC-007` accepts.
Table: `release-deployment-report.md`, "Verification".

## Accepted as unverified (`DEC-007`)

- macOS 12 to 14: no runner.
- A vendor's program inside the sandbox in WSL: Windows ran with a stand-in model; the user's Windows PC stayed untouched.

Also not tried, inside AC-006, which is proven with added Codex and Antigravity accounts: added Claude and Grok accounts.

## Release

**Not released.** The Task says a release is a separate decision. A release can be cut when the user asks.

For whoever cuts it:

- `release-notes.md` in this folder is the text for this change.
- autobyteus-927's `release-notes.md` says a test copy "is not a locked box: a tested agent works on your computer with
  your rights" and that the two tools are untried on Windows. With this change both lines are out of date.
- `FU-001` (the `agent-package-evaluation` skill in `autobyteus-agents`) belongs right after the release.

## For autobyteus-927

927's unmerged commits (local branch at `4d3e9e19fb`) conflict with this ticket in one file,
`autobyteus-server-ts/src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts` (tried with
`git merge-tree`). The module document and the glossary merge on their own. It merges second and keeps both sides.

## Follow-ups (`follow-ups.md` is the authority)

- To send, none urgent: `FU-001`, `FU-002` (a question for the user: a right for Docker nodes on AppArmor hosts),
  `FU-003`, `FU-004`, `FU-006`.
- **Not to send:** `FU-005` and `FU-007`, withdrawn as repeats of autobyteus-927's.
- Delivery adds none.

## For the user

From the execution report, "Temporary Methods And Cleanup":

- A runtime's sign-in page may have opened once in the browser on your Mac. It was ended within seconds; nothing was
  signed in.
- The test watcher briefly copied work and memory files of another test node's instances on this Mac. The copies were
  deleted without being read.
- The live runs used your signed-in Claude, Codex, Grok and Antigravity plans.
