# Architecture Design Complete · autobyteus-112 (Task 98 Round 17) · web-generated-graphql-offline

2026-12-15 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- **Trigger:** under the standing user rule "urgent first", the web-generated-graphql-current check is red offline (Round 12 FU-001). This is the last of Tasks 107–112.
- **Task:** the Project Task Manager set **autobyteus-112** (part of 98) to IN_PROGRESS. Its direction, constraints and done-when are adopted verbatim (investigation-notes "Initial Request"). The user was told and may say no.
- **Answer: a test fix, not an environment limit.**
  - The check runs with a scratch `HOME`, which hides the caller's corepack cache.
  - Corepack therefore re-downloads the web's pinned pnpm 10.28.1, even where the machine has it cached.
  - The base fails offline this way as root and as uid 65534 (E2, E3).
- **Approval:** the Solution Designer approved requirements SR-001 under that rule.
- **Standing user rules:**
  - architecture review before implementation, and an independent code review before the merge (DEC-004);
  - finalize without asking once reviews and validation pass; no release (DEC-005).
  - Task 112 adds: re-fetch before the merge, and tell the Project Task Manager the merge commit so autobyteus-16 can be updated.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline, branch codex/web-generated-graphql-offline, base origin/personal a4048795bb0918e2ee8175bef11d4922cf043357.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline.
- Already run in the worktree: install, `prisma generate` and `prepare:shared`. The `dist/` folders are untracked and must never be committed.

## Scope
- One file: `autobyteus-server-ts/tests/architecture/others/web-generated-graphql-current.test.ts`.
  - `corepackEnv()` computes the caller's corepack cache by corepack's own rule.
  - The check's env gets `COREPACK_HOME` from it, and `COREPACK_ENABLE_NETWORK` when the caller set it.
  - The scratch `HOME`/`TMPDIR` stay. No skip (DEC-003).
- No src, script, pin or lock change; no assertion change.
- Feasibility (evidence/SD-01):
  - online pass;
  - offline pass, as root 3/3 and as uid 65534 with the cache under `HOME` or under `XDG_CACHE_HOME`;
  - a stale generated file fails offline ("out of date");
  - with an empty cache offline, it fails with corepack's message naming the cause;
  - the typecheck stays at its baseline.

## Expected output
- **Architecture Reviewer:** an independent review of design-spec.md, in particular DEC-002 (pass only corepack's cache folder and network switch, keeping the scratch `HOME`) and DEC-003 (no offline skip; an honest red where the pinned pnpm is truly absent).
- **Then, on a pass:**
  - implementation, with proofs AC-001–004;
  - independent code review, then API/E2E validation, whose isolated runner primes its `COREPACK_HOME` with pnpm 10.28.1;
  - delivery and finalization per DEC-005.
- No release, publish, version or tag; no user nodes or real data.
- Follow-up FU-001 (web pin 10.28.1 vs root 10.28.2) is recorded, not done here.

## Package
- /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline/follow-ups.md
- /home/autobyteus/workspace/.codex/worktrees/web-generated-graphql-offline/tickets/in-progress/web-generated-graphql-offline/evidence/SD-01-cause-and-feasibility.log

## Route
- `get_handoff_rules`: "Architecture Design Complete, Small / Low" matches the direct rule (→ /implementation_engineer).
- The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now. Implementation starts from its pass handoff.
