# Implementation Handoff

In progress: the test impact plan is written; the rest follows the implementation.

## Test Impact Plan

Written at `caa4f53225`, before changing code. S = `autobyteus-server-ts`. Base `origin/personal` `989c02b4ef` (fetched 2026-12-23, already merged, no newer commit).

**Change.** `evidence/SD-01-trial.diff`, unmodified: 22 `export` keywords dropped, one never-called function deleted, unread fields, unset and test-only options and one dead branch removed; 20 source files and 8 test files. No behaviour change.

Picked groups (`TEST-CATALOG.md`):

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `orgs` | changes in `agent-org-definition` | — |
| `agent-packages` | changes in `agent-package-definitions` and its feed composition | — |
| `others` | every ticket | — |

Also required by TESTING.md ("Choosing the path"): `pnpm test:conversation-order`. `test-support/conversation-order` imports 16 of the 20 changed source files.

Kind 9 ("the server composition") was considered and not picked: the one composition edit removes an input no caller passes, so the composed objects and the startup order are unchanged. The suites that compose the feed (`package-auto-refresh`, the live-refresh e2e, the startup upgrade-path test) are in the 45 and run.

Unaffected areas: the groups not picked.

- Their suites that import a changed file are among the 45 suites of `evidence/SD-03-test-files.txt`, which run; the rest import no changed file, and nothing they can execute differs: `agent-definitions`, `teams`, `collaboration`, `agent-runs`, `skills`, `memory`, `extensions`, `settings`, `migrations`.
- No changed file, name, value or input of theirs: every other group.

Search. Every name the change removes or renames, in test, spec and `test-support/` files of the whole repository:

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| the 23 un-exported or deleted names | `git grep -lw <name>` | none |
| `isFolderRoot`, `parseOrgMd` | `git grep -cE` | none |
| store `getDefinition` | `git grep -E 'store\??\.getDefinition\('` | the 5 files SD-01 updates |
| `orgDir` of a source-paths object | `git grep -E '(source\|sources\[n\]\|paths\|owned)\.orgDir'` | no property read; one whole-object `toEqual` (`agent-org-owned-definition-correlation.test.ts`, updated by SD-01) |
| `whenReady` | `git grep -cw` | the watcher unit test and `package-auto-refresh` (both updated); 4 web specs use Electron's or their own `whenReady` |
| `catchUpDelayMs`, `isRootPresent`, the reloader's `settle*Ms` | `git grep -cE` | the watcher and reloader unit tests (updated); the `skill-update-notices` tests name that owner's own options (FU-004) |
| Org service `reloadAgentPackageDefinitions` | `git grep -E` for an Org-service receiver | none; the other hits call the agent service or the GraphQL mutation |
| store entry `kind`, `folder` | `git grep -E` on the store's four read methods | none |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `S/tests/unit/agent-package-definitions/`: reloader, store, `definition-avatar-readers`, `definition-folder-readers`; `S/tests/unit/agent-definition/agent-definition-service-processors.test.ts` | `agent-packages`, `agent-definitions` | `Needs Update` (in SD-01) | AC-001, REQ-003 | `getDefinition` goes |
| `agent-package-definition-reloader.test.ts` (also) | `agent-packages` | `Needs Update` (in SD-01) | AC-004 | the three test-only options go: fake clock, real folder |
| `agent-package-folder-watcher.test.ts` | `agent-packages` | `Needs Update` (in SD-01) | AC-001, AC-004 | `whenReady`, `catchUpDelayMs` go |
| `S/tests/integration/agent-package-definitions/package-auto-refresh.integration.test.ts` | `agent-packages` | `Needs Update` (in SD-01) | AC-004 | `whenReady` goes; waits for the real chokidar watches |
| `agent-org-owned-definition-correlation.test.ts` | `orgs` | `Needs Update` (in SD-01) | AC-001 | `orgDir` goes |
| the other 37 of the 45 suites | several | `Still Valid`, run | AC-003 | they import a touched module or reach this code |
| the server files of the three picked groups that are not among the 45 (75) | `orgs`, `agent-packages`, `others` | `Still Valid`, run | REQ-002, every ticket | picked groups |
| `pnpm test:conversation-order` | `others` | `Still Valid`, run | UC-002 | imports 16 changed files |
| `pnpm test:native-input-history` | `others` | `Still Valid`, run once | every ticket | known not to load on `personal` (autobyteus-827, FU-912-06) |
| `others`: web specs, `scripts/` tests, `autobyteus-ts` files | `others` | `Still Valid`, run | every ticket | picked group |
| web specs, browser probes and the phone case of `orgs` and `agent-packages` | `orgs`, `agent-packages` | `Still Valid`, not run | — | no web file imports the two folders and no GraphQL or wire shape changes; the web typecheck runs |
| new tests | — | none to `Add` | — | no new behaviour |

- Selected to run: IMP-01 to IMP-15.
