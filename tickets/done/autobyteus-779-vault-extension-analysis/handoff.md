# Handoff / Result — autobyteus-779

- Package: `autobyteus-779-vault-extension-analysis`, SR-001
- Classification: `Blocked` — `User/External Prerequisite`: the founder's decision DEC-001 (a routine decision hold; investigation complete)
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), on the founder's word of 2026-12-11
- Original request: the Task text (should the vault be an extension, default or optional, so tests reach it with one URL; why the test vault keeps needing configuration). Investigation only, no code, no release.
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis`, branch `codex/autobyteus-779-vault-extension-analysis`, base `origin/personal` `f527ea0a18`. Documents are uncommitted (nothing to merge unless the founder wants the analysis kept).
- Ticket folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-779-vault-extension-analysis/tickets/in-progress/autobyteus-779-vault-extension-analysis/`

## Result

**No to a vault extension, not now to a vault service, yes to a smaller step.**

- Why the founder kept configuring the test vault (F-01): about six times in seven weeks the *keys* changed (credits
  ran out: Anthropic 10-25, OpenAI 10-30; key replaced: Vertex Express 11-09; new secrets: GitHub tokens 10-26/10-30,
  Claude login token asked 11-26, still missing). Not a new machine, worktree, isolated instance or Docker node: the
  root key is from 10-20, the vault DB last changed 11-09.
- Each change needed a plain-text file, an agent and `pnpm test-vault`, which builds the server first and fails in
  a stale checkout (reproduced today; also 11-09, 11-12).
- A vault URL would not remove one of those moments. A default extension breaks offline first start and the start
  order (vault opens before migrations; extensions start after listen), runs in the same process (no security
  gain), and its Remove would delete every secret. A service sends secrets over the network and moves, not removes,
  the 310 risk; cross-node key sharing already exists as the provider relay, which never hands out a secret.
- Smaller step (REQ-001…REQ-005): replace/add a test key with a hidden prompt (no file), run the test-vault commands
  without building a checkout, let an isolated test instance save keys from Settings (330), and name the key to
  replace when a provider refuses for credits or an invalid key. Small to medium, one ticket; nothing in the
  product's vault changes.

## Decisions for the founder

- DEC-001: (a) nothing, (b) default vault extension, (c) optional vault service, (d) only the smaller step.
  Recommendation: **(d)**.
- DEC-002: build (d) inside autobyteus-330 (recommended; this ticket closes as an analysis) or in this ticket.
- Q-1 (optional): are the test keys the same as the desktop node's keys?

## Files

- analysis-report.md (the plain-words answer), requirements-doc.md, investigation-notes.md, solution-revision-record.md
- Follow-ups: none

## Route

No handoff rule matches a decision hold (rules cover design-complete, evidence decision, release and delivery
receipt). Result returned to the delegating agent `/project_task_manager`, and the decision asked of the founder
in my conversation.
