# Architecture Design Complete · server-typecheck-frontend-sdk (urgent FU-001)

2026-12-14 UTC · SR-002 · task_size **Small**, architectural_risk **Low**.

## Request and approval
- User, directly, 2026-12-14: "for urgent you should work on the urgent first … put the urgent in the tickets … and afterwards we continue to work … always make sure that your worktree based on the latest". This is autobyteus-98's urgent FU-001 (Rounds 2, 3 and 4), worked as its own ticket before the next Task 98 round.
- Requirements SR-001 approved by the Solution Designer within the user's direction. No supplements, no Product work.
- **Standing user rule (DEC-004):** "in the future all the designs should go through architecture reviewer and the code reviewer … no matter how small". Architecture review before implementation; independent code review before merge.
- **Standing user rule (DEC-005):** once reviews and validation pass, finalize without asking: archive, `--no-ff` merge and push to `personal`, checkout update, cleanup. No release.

## Workspace
- Worktree /home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk, branch codex/server-typecheck-frontend-sdk, base origin/personal b8485fcf1bd67ed3160addd48419ec5e629d9bc2 (fetched right before the worktree was made).
- Ticket folder /home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/tickets/in-progress/server-typecheck-frontend-sdk.

## Scope
- Problem: on a fresh clone, `pnpm -C autobyteus-server-ts typecheck` fails with one production TS2307 at applications/brief-studio/frontend-src/generated/graphql-client.ts:1, because the frontend SDK `dist` is missing (E1). The server tests project reaches that client through brief-studio-imported-package.integration.test.ts:131, which already compiles the SDK from source (E2).
- Change: `autobyteus-server-ts/tsconfig.tests.json` maps the SDK's three public entries (`.`, `./computer-screen`, `./agent-chat`) to their `src` files, and its comment says why. TESTING.md:41 says the same. Nothing else changes: no prepare script, baseline, build config, vitest, web, Docker or workflow.
- Measured in a clean clone (E8–E10): this change passes (0 production errors, baseline 848/275 unchanged) with no SDK `dist`. A deliberate misuse of `ApplicationClient` still fails as a production error, so coverage is kept.
- DESIGN.md rule 12 is handled in the design spec's "DESIGN.md Rule 12 Obligations". **Please judge** the stated non-applicability of the build-only release run (E5, E6).

## Expected output
- Architecture Reviewer: independent review of design-spec.md against the approved requirements. In particular, the option choice (DEC-002/003) and the rule 12 reading.
- Then, on pass: implementation with the recorded proofs AC-001–004 (fresh clone with frozen install only; built-SDK run; negative probe, reverted; diff/grep), plus a web typecheck run. Then independent code review (user rule), API/E2E validation and delivery. Finalize per DEC-005. No release.
- No user nodes or real data (especially 8001).

## Package
- /home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/tickets/in-progress/server-typecheck-frontend-sdk/solution-handoff.md
- /home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/tickets/in-progress/server-typecheck-frontend-sdk/requirements-doc.md
- /home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/tickets/in-progress/server-typecheck-frontend-sdk/investigation-notes.md
- /home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/tickets/in-progress/server-typecheck-frontend-sdk/design-spec.md
- /home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/tickets/in-progress/server-typecheck-frontend-sdk/solution-revision-record.md

## Route
get_handoff_rules: Architecture Design Complete. Small / Low matches the direct rule (→ /implementation_engineer). The user explicitly requires the Architecture Reviewer before implementation, so the package goes to /architecture_reviewer now, and implementation starts from the reviewer's pass handoff. Nothing goes to implementation in parallel.
