# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative. This record locates the initial baseline and any later implementation delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer package SR-002; Architecture Reviewer Pass `ARCH-REV-001` (round 1, `design-review-report.md`) | N/A | `Initial Baseline` | SR-001, SR-002, ARCH-REV-001; CRR-\*, API-REV-\*, DR-\* N/A | The tests project of the server type gate reads the frontend SDK's three public entries from source; a fresh clone passes with no SDK build; TESTING.md says so |

## Revision Entries

### IR-001 — The server tests project reads the frontend SDK from source

- Triggering role, report path, and round: Architecture Reviewer, `tickets/in-progress/server-typecheck-frontend-sdk/design-review-report.md`, round 1 (Pass, 10/10, no findings). Design: `design-spec.md` (SR-002).
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: On a fresh clone with only `pnpm install --frozen-lockfile`, `pnpm -C autobyteus-server-ts typecheck` passes: `production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`, with `autobyteus-application-frontend-sdk/dist` absent before and after. With the SDK built, the same counts. A misuse of `ApplicationClient` in the Brief Studio client fails as a production error. Before the change the same clone failed with one production TS2307.
- Related solution revision IDs: SR-001 (approved requirements), SR-002 (design)
- Related architecture-review revision IDs: ARCH-REV-001
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: First implementation round of the ticket (urgent FU-001 of autobyteus-98 Rounds 2–4). Under the standing user rule DEC-004 it goes to an independent code review before merge as well as to API/E2E.
- Approved behavior or requirement IDs affected: UC-001, UC-002, UC-003; REQ-001, REQ-002, REQ-003, REQ-004; AC-001, AC-002, AC-003, AC-004
- Implementation delta: `autobyteus-server-ts/tsconfig.tests.json` gets `compilerOptions.paths` with exactly three entries (`@autobyteus/application-frontend-sdk`, `…/computer-screen`, `…/agent-chat`, each → the SDK's `src` file) and a two-line extension of its header comment. `TESTING.md` row "Server typecheck" (line 41) gets one sentence: the tests project reads `@autobyteus/application-frontend-sdk` from its source, so the gate needs no frontend SDK build. The sentence does not name `tsconfig.tests.json`, so `git grep tsconfig.tests -- ':!tickets'` still shows only `typecheck.mjs` (AC-004). Nothing else changed.
- Changed files or areas: `autobyteus-server-ts/tsconfig.tests.json` (commit `51ed07d940`), `TESTING.md` (`51ed07d940`, refined in `13bcadd85f`). Ticket documents and `evidence/IMP-*` are committed separately.
- Local validation and result: see `implementation-handoff.md` Checks Run (IMP-01 … IMP-13). Reproduction fails before (1 production TS2307), passes after (AC-001), passes with the SDK built (AC-002), a misuse is caught (AC-003), scope oracle passes (AC-004), web typecheck unchanged.
- Next recipient or routing: `/api_e2e_engineer` (Small / Low direct route) and, under DEC-004, `/code_reviewer`.
- Remaining limitations or risks: A server test that ever imports `@autobyteus/application-frontend-sdk/computer-screen` pulls `src/computer-screen.ts`, which needs the SDK's ambient `src/novnc.d.ts`; the gate would then fail loudly, and the fix is to add that `.d.ts` to the tests project (architecture reviewer's note, no action now). A new SDK public entry needs a new mapping line; it fails visibly (TS2307) on a tree without the SDK `dist`.
