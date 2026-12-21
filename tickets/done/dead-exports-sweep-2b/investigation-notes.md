# Investigation Notes · autobyteus-145 (Task 98 Round 33) · dead-exports-sweep-2b

## Investigation Meta

- Date: 2026-12-21 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-2b`, branch `codex/dead-exports-sweep-2b`. It was created right after `git fetch origin personal`, from origin/personal `7003bfef8415078d26f146ac282fd639ccb33e0e` (includes Round 32 and autobyteus-144, -146).
- Setup: `node_modules` installed (`--ignore-scripts`); server prepared (`prisma generate`, `prepare:shared`).
- S = `autobyteus-server-ts`.
- Authorities: solution-designer SKILL.md, ticket-scope.md, design-principles.md (17: no dead code), repository `DESIGN.md` (rule 11: production keeps nothing only tests use; rule 12), `TESTING.md`.
- Sources of the items:
  - Round 32 FU-001 (`tickets/done/dead-exports-sweep-2a/follow-ups.md`): 16 subfolder flags;
  - the recursive flag tool's `src/agent-org-execution` list: 19 flags;
  - Round 32 FU-002: unused locals; only the one in a touched file is taken here (E9).

## Initial Request And Clarifications

- **User:** standing direction for Task 98: "you decide … follow the same approach and do it slowly and steady".
- **Task autobyteus-145** (part of 98): IN_PROGRESS since 2026-12-21, set by /project_task_manager. Its text is the measured proposal I made on base `b7bcceb1e8`, copied as `evidence/SD-01-measure-b7bcceb1e8.log`.
- The Project Task Manager: "Base is now origin/personal 7003bfef84: re-check the flag lists on this base before the cut, since files may have moved."
- Constraints:
  - no test change; no behaviour change;
  - frozen migration files untouched;
  - one heavy job at a time;
  - NAS-80 and the seven migration-order tests predate: record them, do not fix.
- Done when:
  - merged on personal;
  - verified: typecheck at baseline, touched modules' tests green, cycle counts re-measured;
  - ticket, worktree and branch cleaned up;
  - follow-ups recorded.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | **Why this round.** The dead-exports sweep goes on folder by folder. Part 2b takes Round 32 FU-001's 16 subfolder flags (`credential-proxy/provider-relays`, `credential-proxy/provider-relay-peer`, `agent-tools/mcp/configured-mcp`) and `src/agent-org-execution`'s 19, which is 35 flags. | SD-01 ranking; Round 32 FU-001 |
| E2 | **Re-check on this base.** The recursive flag tool (`/tmp/rank-dead.py`: an export no other file names = UNUSED-EXPORT; named only by tests = TEST-ONLY) finds 1779 flags in S/src here. In the round's 4 folders it gives exactly SD-01's 35 flags (diff empty). None of the trial's 25 files changed between `b7bcceb1e8` and `7003bfef84`, and the trial diff applies cleanly. | SD-02 |
| E3 | **Repo-wide check.** No file outside S names any of the 35 (`git grep -lw`, excluding tickets/ and test-results/). Among S's non-.ts/.vue files, only `tests/e2e/computers/helpers/keyless-relay-seam.mjs` names one: `createProviderRelayTable`, which is TEST-ONLY and kept. | SD-02 |
| E4 | **31 exports used only in their own file.** They are listed with base lines in design-spec step 1: 25 types; 5 consts (`teamSpaceAddressOf`, `orgLevelRules`, `orgAgentNodeOf`, `followsOrgDefinition`, `resolveExecutionAgentId`); and 1 class (`ProviderRelaySettingsError`). Each is used in its own file. | SD-01, SD-02 |
| E5 | **2 fully dead declarations.** | SD-01 "Verification"; `git log -S` |
|  | `RelayReplyMarker` (`provider-relay-refusals.ts:5`) is a type nothing uses; its literals are used untyped. | |
|  | `AgentOrgRunCollaborators` (`agent-org-run-collaborators.ts:41–77`, with its doc comment) is a class nothing constructs. Its last construction was removed in `b324211623` ("slice 4: remove the Org hosting machinery"). Org runs get their port from `agentOrgCollaboratorPortFor` in the same file, which stays. | |
|  | The class takes with it the 9 imported names only it used, in 6 import statements. One of them is the runtime import of `collaborator-definition-catalog.js`, which 6 other production files import and which has no top-level side effect. | |
| E6 | **2 TEST-ONLY names stay**, because production uses them in their own file: `parseRelayedNodeSettings` (`provider-relay-settings.ts:106`) and `createProviderRelayTable` (`provider-relays.ts:163`). Tests assert against production values; the Task allows no test change. | SD-01 |
| E7 | **Cycle check** (trial committed as throwaway `23c8c69ee1`, `check.mjs --ticket`): pairs 76/220/254 unchanged; server folder edges 663→662 (depth 1), 1961→1959 (depth 2), 2511→2509 (depth 3); 0 new pairs; review: no finding. | SD-02 |
| E8 | **Emitted JS** (`ts.transpileModule`, ESNext/ES2022, comments removed), base against trial: 19 of the 25 files are identical. The other 6 differ only by the dropped `export` keywords of value declarations, plus, in `agent-org-run-collaborators.js`, the deleted class and its one runtime import. | SD-02 |
| E9 | **Whole-file check of the 25 touched files** (`tsc -p tsconfig.build.json --noUnusedLocals --noUnusedParameters`, plus a scan of private and `#` members for reads): | SD-02 |
|  | One unused declaration: the private type `ConfiguredMcpRegistryToolAdapterDeps` (`configured-mcp-registry-tool-adapter.ts:13–15`), on Round 32 FU-002's list. It is removed here. | |
|  | After that the touched files have 0 diagnostics; the 58 others are in untouched files and stay with Round 32 FU-002. | |
|  | No write-only member. | |
|  | The same file's touched line `const resolveExecutionAgentId =(session` gets its missing space. | |
| E10 | **Typecheck gate** (`pnpm typecheck`): production 0; tests 840 in 272, which equals the baseline. PASS. No test file changes, so `typecheck-baseline.json` does not change. | SD-02 |
| E11 | **Tests.** 38 test files import a touched module (2 helpers), so 36 suites run with `--maxWorkers=2`: 33 passed, 3 skipped; 264 tests passed, 0 failed. | SD-02 |
|  | The 3 skipped files are gated runtime e2e suites (deepseek-harness-live, deepseek-harness-scripted-provider, grok-build-real-versions). They reach the change only through `provider-relays.ts`, whose emitted JS loses only export keywords. | |
|  | The architecture suite: 85 of 86 pass; only NAS-80 (Mac autobyteus-827 B) fails. | |
| E12 | **No build input** changes (TESTING.md "Fresh-start build"): only `S/src/**/*.ts` files. DESIGN.md rule 12 is not triggered. | file list |
