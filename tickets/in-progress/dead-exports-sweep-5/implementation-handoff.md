# Implementation Handoff · autobyteus-159 (Round 36) · dead-exports-sweep-5

**State:** in progress. Test Impact Plan written first, on `9c138f2bd7`, before changing source.

## Test Impact Plan

S = `autobyteus-server-ts`. Base `origin/personal` `f32d3d37a1` (now `6d2bf0d5a1`: 3 commits, nothing in S or in a rule file).

**Change.** Unused exports, unread fields, branches that cannot run and test-only options go from four modules and their readers; tests drive the same behaviour through what production runs. Nothing the node does changes.

Picked groups (`TEST-CATALOG.md`):

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `agent-packages` | `src/agent-packages`, the folder reader, their tests | 3 |
| `team-org-definitions` | admission types, `commit`, two definition services | 3, 5 (`definition-problems.ts`; no schema change) |
| `agent-definitions` | `src/personal-settings`; avatar e2e uses the edited GitHub stub | 7 |
| `running-agent-updates` | `src/skill-update-notices`; new helper `tracked-skill-run.ts` | 3, 7 |
| `skills` | skill-name catalog e2e injects the removed extraction option | 7 |
| `github-connection` | private-repository e2e, the installer that reads it | 7 |
| `updates` | two update suites built on the edited GitHub stub | 7 |
| `others` | every ticket | — |
| `agent-runs`, `run-history`, `token-usage`, `collaboration`, `user-files`, `app-runtime`, `app-catalog`, `app-pages`, `orgs`, `teams` | their tests are built on the edited `studio-application-api-services.ts` (those files only) | 7 |

Unaffected (every other group): runtimes, streaming, conversation and composer pages, nodes, phone and desktop, the `ts-*` packages, build and release. No source, stored shape, schema, contract or helper of theirs changes, and the name search finds nothing of theirs.

Search (every removed or de-exported name, all tracked files outside `tickets/` and S/src):

| Removed / renamed / changed owner | Search pattern | Tests found (files or count) |
| --- | --- | --- |
| Extraction options and exports | `extractArchiveImpl`, `buildTarExtractionCommandSpecs`, `extractTarGzArchive` | 3 server files, all edited by SD-01 |
| `AgentPackageService.getInstance(deps)` / `resetInstance` | the two calls | 4 server e2e, all edited |
| `AgentTeamDefinitionService.getInstance(options)` | the call with an argument | 3 e2e and the Studio services helper, all edited |
| Watcher and tracker options | `settleQuietMs`, `settleCapMs`, `seenVersionsRetryDelaysMs`, `watchedFolders`, `DEFAULT_SKILL_SETTLE` | 2 skill-notice suites, both edited |
| Admission fields | `expectedFamily`, `ownerAction`, `mutationOwner` | 2 unit suites, edited. The web `ownerAction` hit is an unrelated probe case name |
| Metadata label | `skill_update_notice` | 1 unit assertion, edited |
| `packageFolderWatchStatus`, `findPackageByRootPath`, removed types and constants | by name | none (web's `AgentPackageSourceKind` and `AgentPackageUpdateStatus` are its own GraphQL types; `records()` hits are other classes) |

Coverage decisions:

| Test File | Behaviour / Requirement / Acceptance Criteria IDs | Decision | Reason |
| --- | --- | --- | --- |
| The 27 test and helper files of SD-01 | UC-002 to UC-005; AC-004 | `Needs Update` | they use a removed option, method or field; SD-01 moves them to a real archive, a fake clock, real watches or a spy |
| `github-agent-package-installer.test.ts`, failing `tar.exe` case | UC-002 | `Add` | the fallback's refusal had only a command-list check |
| Watcher "uses 1000/3000 by default"; the transaction-only link case | UC-003, UC-004 | `Stale / Remove` | every clock case proves the times; the link case is checked through the registered Team save |
| Other server suites of SD-03 and the other users of the two helpers | REQ-002, AC-003 | `Still Valid` | unchanged |
| Remaining non-gated server files of the picked groups, `others` (server, web, `autobyteus-ts`, scripts) | REQ-002 | `Still Valid` | unchanged; cheap, run with the rest |
| Web specs and probes of the picked groups | REQ-002 | `Still Valid`, not run | no web file, GraphQL document or schema changes |

- Selected to run: SD-03 (168), the other users of the two helpers, the remaining non-gated server files of the design's eight groups, both harnesses, `others` outside S, the live GitHub import, the faults of SD-05 named in AC-004, and the cheap gates.

### Group Evaluation

To fill when the tests are in place.
