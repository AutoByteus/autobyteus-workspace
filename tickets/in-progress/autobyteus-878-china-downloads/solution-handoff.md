# Handoff: autobyteus-878, architecture design complete

- Outcome: `Architecture Design Complete`; `task_size=Medium`, `architectural_risk=High`; solution revision SR-004, round 4: the user's new requirement REQ-009 after ARCH-REV-003 (`Pass`)
- Goal: people in mainland China get the installers and the Windows app's Linux system from our Alibaba Cloud server; everybody else stays on GitHub, and outside China nothing ever contacts that server
- Read: `requirements-doc.md`, `design-spec.md`, `investigation-notes.md`, `solution-revision-record.md`, `evidence/` (four prototypes), all in this folder
- Worktrees: workspace `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-878-china-downloads` (branch `codex/autobyteus-878-china-downloads`, base `origin/personal` c11a400ab9); website `/Users/normy/autobyteus_org/autobyteus-com-workspace-worktrees/china-downloads` (branch `codex/china-downloads`, base `origin/main` 4767b28). The ticket's documents are only in the workspace repository
- Approval: requirements by the Solution Designer within the user's direction, user informed. Changes on the server are approved by the user. Not approved: spending money, any release of app or website
- Waiting on the user: one DNS record for `download.niuzhirui.tech`. Needed only for the installation on the server, not for review, implementation or local tests
- Never: write the server's address, login or keys into a repository (they are public); touch the server's other sites or services, or name them in a document; request `/rest/download/…` on autobyteus.com
- Answers to AR-001 to AR-008: `solution-revision-record.md`, SR-002 to SR-004
- autobyteus-843 stays paused. Its documents say what changes for it (its SR-008)
- For the installation: the services to compare for AC-012 are known to the Solution Designer and the architecture reviewer and are passed on by message, never in a file here
