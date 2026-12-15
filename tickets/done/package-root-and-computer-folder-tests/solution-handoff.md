# Architecture Design Complete · autobyteus-109 (Task 98 Round 14) · package-root-and-computer-folder-tests

2026-12-15 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- Standing user rule "urgent first": three server unit cases red on the base (Round 12 FU-001). Project Task Manager: **autobyteus-109** (part of 98, IN_PROGRESS); done-when and constraints adopted verbatim (investigation-notes "Initial Request"), including "do NOT make the product refuse or allow differently". The user was told and may say no.
- Requirements SR-001 approved by the Solution Designer within that rule.
- **Standing user rules:** architecture review before implementation and an independent code review before merge (DEC-004); finalize without asking once reviews and validation pass, no release (DEC-005). Task 109 adds: re-fetch before the merge; tell the Project Task Manager the merge commit (autobyteus-16 is updated).

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests, branch codex/package-root-and-computer-folder-tests, base origin/personal 6e9276780090f14f56fc22bf1ef44ed386c526fc.
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests.

## Scope
- `tests/unit/agent-package-definitions/unreadable-package-root.test.ts` (2 cases; root ignores `chmod 0o000`): a probe ("does this process read a 0o000 folder?") and, only then, `EACCES` from `fs.promises` readdir/opendir/readFile/open for the folder and below and stat/lstat/access/realpath below it, restored when the folder is readable again. Elsewhere the real chmod decides.
- `tests/unit/computers/computer-folder-refusals.test.ts` (1 case; `/System` exists only on macOS, so this fails on any Linux machine): `vi.mock("node:fs/promises")` mapping `/System` to a test-owned folder for `realpath`/`stat`, only where the machine has none. On macOS the real `/System` decides; `/dev` stays real everywhere.
- No src change; no existing assertion changes.
- Feasibility (evidence/SD-01): 2/2 and 7/7 here (root, Linux); base 2 failed and 1 failed.

## Expected output
- Architecture Reviewer: independent review of design-spec.md, in particular DEC-002 (probe-gated EACCES spies on the shared `fs.promises` object) and DEC-003 (module mock for `/System`).
- Then, on pass: implementation with proofs AC-001–004 (root run, non-root run with the stand-in inactive, base, mutations, probes), independent code review, API/E2E validation, delivery. Finalize per DEC-005. No release, publish, version or tag; no user nodes or real data.

## Package
- /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/solution-revision-record.md
- /home/autobyteus/workspace/.codex/worktrees/package-root-and-computer-folder-tests/tickets/in-progress/package-root-and-computer-folder-tests/evidence/SD-01-stand-in-feasibility.log

## Route
get_handoff_rules: Architecture Design Complete, Small / Low matches the direct rule (→ /implementation_engineer). The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now, and implementation starts from its pass handoff.
