# Handoff: extensions bring their own tools and skills

- Package: extension-tools-and-skills. Revision SR-001. Result: `Architecture Design Complete`.
- Requested by the user directly on 2026-12-25; no Project Task. His request: tools that work only with one extension do
  not belong in AutoByteus; extensions should bring their own tools and skills, and an agent is configured with an extension.
- Goal: contract 8 with agent tools and skills, ticks per agent, Desktop Control's six tools moved into the extension,
  all desktop code removed from AutoByteus.
- Task size `Large`, architectural risk `High` (reasons in design-spec.md). Route: independent architecture review.
- Approval: the user, requirements-doc.md, Document Status. Decisions of the Solution Designer: DEC-004, DEC-005, kind of
  release in DEC-007. **Open: the user's go for merge and releases (DEC-007); needed before delivery publishes, not earlier.**
- Worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/extension-tools-and-skills`, branch `codex/extension-tools-and-skills`, base and target `origin/personal` at `5e77d09f71`.
  Further repositories: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-extensions` (main, `3fead52`) and
  `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-agents` (main, `48ab026`); no worktrees made there yet.
- Evidence: `evidence/trial/` (dummy extension on a built server, passed). Not tested: the real Claude and Codex
  programs, skills (U-01, U-02; AC-002, AC-003).
- Constraints: nothing prompts, clicks or types on the user's real desktop; screenshots of it stay out of repositories;
  tests with test-owned data and the GNOME test container; real provider keys only through the test vault; user data and
  test machines on the hard disk; the repository is public.
- Follow-ups: none.
- Next: architecture review of design-spec.md against requirements-doc.md.

Documents, all in `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/extension-tools-and-skills/tickets/in-progress/extension-tools-and-skills/`: requirements-doc.md, investigation-notes.md, design-spec.md,
solution-revision-record.md, follow-ups.md, screens/, evidence/trial/. Also docs/design-cases.md, Case 70.
