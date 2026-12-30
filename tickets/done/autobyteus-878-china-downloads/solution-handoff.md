# Handoff: autobyteus-878, architecture design complete

- Outcome: `Architecture Design Complete`; `task_size=Medium`, `architectural_risk=High`; solution revision SR-007, round 5: another web address, after ARCH-REV-004 (`Pass`)
- Goal: people in mainland China get the installers and the Windows app's Linux system from our Alibaba Cloud server; everybody else stays on GitHub, and outside China nothing ever contacts that server
- Read: `requirements-doc.md`, `design-spec.md`, `investigation-notes.md`, `solution-revision-record.md`, `evidence/` (four prototypes), all in this folder
- Worktrees: workspace `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-878-china-downloads` (branch `codex/autobyteus-878-china-downloads`, base `origin/personal` c11a400ab9); website `/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/china-downloads` (branch `codex/china-downloads`, base `origin/main` 4767b28). The ticket's documents are only in the workspace repository
- Approval: requirements by the Solution Designer within the user's direction, user informed. Changes on the server are approved by the user. Approved after passed checks and merge (DEC-009): a normal website release, then an app beta. Not approved: spending money, a stable app release
- The address is `www.niuzhirui.tech` (DEC-008). Nothing is waiting on the user
- Never: write the server's address, login or keys into a repository (they are public); touch the server's other sites or services, or name them in a document; request `/rest/download/…` on autobyteus.com
- Answers to AR-001 to AR-008: `solution-revision-record.md`, SR-002 to SR-007
- autobyteus-843 stays paused. Its documents say what changes for it (its SR-008)
- For the installation: the services to compare for AC-012 are known to the Solution Designer and the architecture reviewer and are passed on by message, never in a file here
