# Architecture Design Complete · autobyteus-110 (Task 98 Round 15) · app-config-and-update-schema-tests

2026-12-15 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- **Trigger:** under the standing user rule "urgent first", two server unit cases are red on the base (Round 12 FU-001).
- **Task:** the Project Task Manager created **autobyteus-110** (part of 98, IN_PROGRESS). Its done-when and constraints are adopted verbatim (investigation-notes "Initial Request"). The user was told and may say no.
- **Schema cause first, as the Task asks:** this is designed behaviour, **not a code defect**.
  - This container is an AutoByteus image (`/opt/autobyteus/system-level` exists).
  - On an image node, autobyteus-344's node policy turns agent-runtime automatic updates and checks on.
  - The case assumes an ordinary node.
  - It fails here as root and as non-root (E1, E2).
  - The image-node defaults have their own tests (E3).
- **App-config:** the read-only case fails because root writes a `0o400` file (E4).
- **Approval:** the Solution Designer approved requirements SR-001 under that rule.
- **Standing user rules:**
  - architecture review before implementation, and an independent code review before the merge (DEC-004);
  - finalize without asking once reviews and validation pass; no release (DEC-005).
  - Task 110 adds: re-fetch before the merge, and tell the Project Task Manager the merge commit so autobyteus-16 can be updated.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests, branch codex/app-config-and-update-schema-tests, base origin/personal 243af4955bfd6ecacb851cd9fc8f9c1908653323.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests.
- Already run in the worktree: install, `prisma generate` and `prepare:shared`. The `dist/` folders are untracked and must never be committed.

## Scope
- `tests/unit/api/graphql/updates/update-notifications-schema.test.ts`:
  - a partial `vi.mock` of the node-policy module, keeping its other exports;
  - `installsAgentRuntimesByDefault` and `checksAgentRuntimes` return `false` (an ordinary node);
  - always active.
- `tests/unit/config/app-config.test.ts`:
  - a module-level probe asks "does this process write a `0o400` file?";
  - only if it does, a `vi.spyOn(fs, "writeFileSync")` throws `EACCES` for that case's `.env` alone, and is lifted after `initialize`;
  - elsewhere the real chmod decides.
- No src change; no existing assertion changes.
- Feasibility (evidence/SD-01):
  - 5/5 and 47/47 as root, and as an unprivileged uid with no capabilities;
  - base: schema 1 failed (root and non-root), app-config 1 failed (root only).

## Expected output
- **Architecture Reviewer:** an independent review of design-spec.md, in particular DEC-002 (an always-on ordinary-node policy mock) and DEC-003 (a probe-gated `writeFileSync` `EACCES` spy).
- **Then, on a pass:**
  - implementation, with proofs AC-001–004: root run, non-root run with the probe off, base, mutations;
  - independent code review, API/E2E validation and delivery;
  - finalization per DEC-005.
- No release, publish, version or tag; no user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests/follow-ups.md
- /home/autobyteus/workspace/.codex/worktrees/app-config-and-update-schema-tests/tickets/in-progress/app-config-and-update-schema-tests/evidence/SD-01-feasibility.log

## Route
- `get_handoff_rules`: "Architecture Design Complete, Small / Low" matches the direct rule (→ /implementation_engineer).
- The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now. Implementation starts from its pass handoff.
