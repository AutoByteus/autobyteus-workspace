# Implementation handoff · autobyteus-150 (Round 34) · dead-exports-sweep-3

## Test Impact Plan

Written at `582b2954f1` before changing code. S = `autobyteus-server-ts`. Base `origin/personal` `e19bc82c07` (fetched 2026-12-22; no newer commit).

**Change.** Design steps 1–5 (`evidence/SD-04-trial.diff`): 30 `export` keywords, two never-called functions and one re-export, `SkillService.getSkills`, the two parse errors' `filePath` fields. No behaviour change.

**Search.** All 33 removed or un-exported names, searched in every test, spec and `test-support/` file: only `getSkills` is named by a test (`tests/unit/skills/services/skill-service.test.ts`). No test reads a parse error's `filePath`; `md-centric-provider.integration.test.ts` checks `toBeInstanceOf`.

**Picked groups** (`TEST-CATALOG.md`): `agent-definitions`, `teams`, `skills` (changed code), `agent-packages` (reads definitions through the changed providers), `others` (every ticket).

| Decision | Tests | Reason |
| --- | --- | --- |
| Remove one case | `skill-service.test.ts` "returns resolved skills by configured names and skips unknown entries" | It proves only the deleted method. Configured-skill resolution stays covered by the file's `resolveConfigured…` cases. |
| Keep, rerun | The 78 suites of `evidence/SD-06-test-files.txt` (22 groups) | Every suite that imports a changed file directly, from `src` or `dist`. |
| Keep, rerun | `others`: server architecture, unit and integration files; web `others` specs; `autobyteus-ts` and `scripts/` files | Architecture checks read server source. |
| Keep, rerun | `pnpm test:conversation-order`, `pnpm test:native-input-history` | `test-support/conversation-order` imports all 21 changed source files transitively (TESTING.md "Choosing the path"). |
| Add, update | None | No new behaviour. |

Not picked: the other groups. Their code is unchanged, and the change removes no name, runtime value or input that they use. Tests that reach the changed modules only through another module stand on the emitted-JS comparison (nothing they can execute differs) and the typecheck.

**Other checks.** AC-001 greps and the flag tool; AC-002 emitted JS; server and web typecheck; unused-name check on the touched files; `check:module-cycles --ticket`; server build before the suites; test catalog, licensing, artifact hygiene, secrets, web guards.
