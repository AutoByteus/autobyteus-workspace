# Implementation Handoff · autobyteus-159 (Round 36) · dead-exports-sweep-5

T = `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-5/tickets/in-progress/dead-exports-sweep-5`, S = `autobyteus-server-ts`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review by the user's standing rule, ARCH-REV-002 **Pass, 10/10**, no open finding.
- Requirements doc: `T/requirements-doc.md` (Approved, SR-001 revised by SR-003)
- Investigation notes: `T/investigation-notes.md` (E1–E13)
- Solution revision record: `T/solution-revision-record.md`
- Design spec: `T/design-spec.md`
- Supplemental task artifacts: `T/solution-handoff.md`, `T/follow-ups.md`, `T/evidence/SD-01` to `SD-05`
- Design review report: `T/design-review-report.md`
- Architecture review revision record: `T/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `N/A`

## Current Implementation Summary

- `376637b09b`: `evidence/SD-01-trial.diff` as one commit, unchanged (54 files, +409/−618). Its `autobyteus-server-ts` tree equals the designer's trial. Unused exports, unread fields, branches that cannot run and test-only options go from `agent-packages`, `collaboration-definition-admission`, `personal-settings` and `skill-update-notices`; one folder-name rule instead of two; tests drive the same behaviour through real archives, a fake clock and real watches.
- `160b65fe4e`: **added by me, not in SD-01.** Eight of the touched test files had older leftovers: seven parameters nobody passes (`png` size, two `until` timeouts, `publish` kind, `teamConfig` in two files, `writeAgent` id), six returned keys nobody reads and one needless `export` of a helper type. No source file and no assertion changes (+19/−20).

- Implementation cycle: `Initial`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001` to `SR-003`; architecture review: `ARCH-REV-002`; code review / API/E2E / delivery: `N/A`
- Triggering finding IDs: `N/A`
- Branch `codex/dead-exports-sweep-5`, not pushed. Base `origin/personal` `f32d3d37a1`; now `6d2bf0d5a1` (3 commits, nothing in S, `git merge-tree` clean, not merged).
- The local branch `trial-r36-local` (`d51dd19830`) is deleted, as the design asks.

## Routing Classification (Mandatory)

- Task size: `Small`
- Architecture risk: `Low`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: every source edit is a removal in place; emitted JavaScript differs only as the reviewed list says (IMP-06); no stored data, contract, build input or folder pair changes. The design's escalation trigger did not occur.
- Selected route: `Code Review`. The Small/Low rule alone would be direct API/E2E; the user's standing rule requires an independent code review after implementation.
- Lightweight implementation self-review completed: `Yes` (read the whole source and test diff; traced the scan leads)
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Interfaces show only what is used | the 24 source files | 1609 flags (1636 before); only the five kept test-only names in the four folders (IMP-03, IMP-05) |
| UC-002 | Import, check, update, remove: unchanged | `AgentPackageService` → `GitHubAgentPackageInstaller` (`tar.exe`, then `tar` only on `ENOENT`, on Windows) → capture → stores | Preserved; live import passes |
| UC-003 | Save and list definitions: unchanged | `commit` now requires `expectedRevision`; every caller passed it. `requireAvailable` lost `?.`; every caller passes a checked string (read) | Preserved |
| UC-004 | Skill notices: unchanged | watcher 1000/3000 ms, retries 1, 5, 15, 60 s as private constants. The unread metadata label `skill_update_notice` goes (DEC-005) | Preserved |
| UC-005 | Agent folders listed as before | `AgentFolderReader` → `listDefinitionFolderNames` | Preserved |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- `S/src/agent-packages/installers/github-agent-package-installer.ts` (the one place with real logic in the edit)
- `S/src/agent-packages/{services,stores,types.ts}`, `S/src/agent-package-definitions/providers/agent-folder-reader.ts`
- `S/src/collaboration-definition-admission`, the two definition services, `S/src/api/graphql/types/definition-problems.ts`
- `S/src/personal-settings`, `S/src/skill-update-notices`
- Tests: `S/tests/e2e/helpers/{github-head-read-stub,studio-application-api-services}.ts`, `S/tests/helpers/tracked-skill-run.ts` (new)

## Important Assumptions

None beyond the design's.

## Known Risks

- The Windows extraction is not run on Windows (scripted `tar.exe` and a changed platform name here).
- On macOS, "notices a SKILL.md edit end to end" edits as soon as the watch is ready; look there first if it fails.
- The Studio test helper no longer passes an overriding agent definition service into the Team service singleton. Only `general-agent-identity` overrides that service alone; it passes (IMP-10).
- Old test gaps the base has too: FU-005.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: cleanup (dead-code removal), no behaviour change
- Reviewed root-cause classification: code production does not use
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`. No unused name in the 51 touched `.ts` files (IMP-20). Scan leads left (IMP-21): in source, fields read by GraphQL, by spread (admission entries), by computed key or from stored files, the five kept exports and DEC-004's options; in tests, members of doubles that production calls, response types, and `get()`/`fetch` doubles with the real signatures.
- Dead code found elsewhere, added to `follow-ups.md`: FU-006 (41 unused names in untouched source, carried from earlier rounds)
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Source size guardrails: `Yes` (no source file grows past 378 non-empty lines; +126/−337 in all)

## Persisted Data Transition Check

- Approved decision: `Not Affected` (design spec, "Data Contract").

## Environment Or Dependency Notes

- `TESTING.md` and `TEST-CATALOG.md` worked as written; no discrepancy.
- The flag, scan and emitted-JS tools are in the Solution Designer's memory folder (investigation-notes.md, "Supplement Inventory"); they worked unchanged.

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

- Selected to run: SD-03 (168), the other users of the two helpers, the remaining server files of the design's eight groups, both harnesses, `others` outside S, the live GitHub import and the cheap gates. AC-004's faults: SD-05 is reused (same tree), not rerun.
- Grown while implementing: the unused-name scan found leftovers in eight touched test files (second commit), rerun by IMP-18 to IMP-23; six suites gated only on the scripted AGY CLI were run too (IMP-24 to IMP-26).

### Group Evaluation

No test file is added, removed or moved; only cases and setup change. The new file is a helper.

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `agent-packages` | 29 → 29 | Still one feature | importing, reloading and listing packages |
| `agent-definitions` | 55 → 55 | Still one feature | its description joins personal settings with an "and"; autobyteus-987, -1001 and Round 35 judged it one feature (agents and the user's own changes to them), and only two setups change here |
| `team-org-definitions` | 45 → 45 | Still one feature | what a team or org is made of, and its checks and saves |
| `running-agent-updates` | 15 → 15 | Still one feature | what a running agent is told and gets when skills or tools change |
| `skills` | 43 → 43 | Still one feature | skills and their sources |
| `github-connection` | 11 → 11 | Still one feature | the node's GitHub reads |
| `updates` | 42 → 42 | Still one feature | update notices, the updater, the About page |

## Checks Run

2026-12-29, Linux aarch64, Node v22.23.5, uid 0, `env -i`, empty `HOME`; one compiling or testing step at a time, `--maxWorkers=2`. No source file changed after `376637b09b`, so IMP-01 to IMP-17 hold on the head; what the test commit reaches was rerun. Evidence in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | test catalog, licensing, artifact hygiene, secret scan, web-boundary and localization guards | `376637b09b` | repository | — | Pass | `IMP-01-*.log` | `secret gate: PASS`; `3783 test files in 80 groups` |
| IMP-02 | `pnpm check:module-cycles --ticket` | `376637b09b` | module graph | REQ-004, AC-003 | Pass | [IMP-02](evidence/IMP-02-cycles.log) | `depth 1 75; depth 2 217; depth 3 248`, 0 new, `review: no finding` |
| IMP-03 | flag tool | `376637b09b` | `S/src` exports | AC-001 | Pass | [IMP-03](evidence/IMP-03-flags.log) | `flags in src: 1609`, five TEST-ONLY |
| IMP-04 | `tsc --noUnusedLocals --noUnusedParameters`, both configs | `376637b09b` | touched files | AC-001 | Pass | [IMP-04](evidence/IMP-04-unused-names.log) | nothing before `(end)` |
| IMP-05 | the five scans | `376637b09b` | touched files and the four folders | AC-001 | Pass | [IMP-05](evidence/IMP-05-scans.log) | hits equal SD-02 section 6 (ruled on in E8), one neighbour outside my list aside |
| IMP-06 | emitted JavaScript, before against after | `376637b09b` | the 24 source files | AC-002 | Pass | [IMP-06](evidence/IMP-06-emitted-js.log) | `emitted-JS diff equals SD-02 section 7` |
| IMP-07 | `pnpm -C S typecheck` | `376637b09b` | S src and tests | AC-003 | Pass | [IMP-07](evidence/IMP-07-server-typecheck.log) | production 0; `711 in 242 files (baseline 711 in 242 files)` |
| IMP-08 | `pnpm -C S build` | `376637b09b` | server build | — | Pass | [IMP-08](evidence/IMP-08-server-build.log) | `# exit 0` |
| IMP-09 | `pnpm -C autobyteus-web typecheck` | `376637b09b` | web, which compiles server source | — | Pass | [IMP-09](evidence/IMP-09-web-typecheck.log) | `84 in 34 files (baseline)` |
| IMP-10 | the 168 suites of SD-03 | `376637b09b` | the four modules and their users | REQ-002, AC-003 | Pass | [IMP-10](evidence/IMP-10-suites-sd03.log) | `162 passed \| 6 skipped (168)`; `1149 passed \| 38 skipped` |
| IMP-11 | 77 more server files: other users of the two helpers, rest of the picked groups | `376637b09b` | helpers, picked groups | REQ-002 | Pass | [IMP-11](evidence/IMP-11-suites-rest-of-picked.log) | `69 passed \| 8 skipped (77)`; `513 passed \| 24 skipped` |
| IMP-12 | `pnpm test:conversation-order` | `376637b09b` | run stream | — | Pass | [IMP-12](evidence/IMP-12-conversation-order.log) | `85 passed` |
| IMP-13 | `pnpm test:native-input-history` | `376637b09b` | every ticket | — | Pass | [IMP-13](evidence/IMP-13-native-input-history.log) | `2 passed` |
| IMP-14 | the 6 web specs of `others` | `376637b09b` | web guards | — | Pass | [IMP-14](evidence/IMP-14-web-others.log) | `18 passed` |
| IMP-15 | `node --test` on the `scripts/` files of `others` | `376637b09b` | repository scripts | — | Pass | [IMP-15](evidence/IMP-15-scripts.log) | `# pass 116`, `# fail 0` |
| IMP-16 | the `autobyteus-ts` files of `others` | `376637b09b` | core setup | — | Pass | [IMP-16](evidence/IMP-16-ts-others.log) | `4 passed` |
| IMP-17 | `RUN_GITHUB_AGENT_PACKAGE_E2E=1`, the live import | `376637b09b` | download and real `tar` from public GitHub | AC-005 | Pass | [IMP-17](evidence/IMP-17-live-github-import.log) | `Tests 1 passed (1)` |
| IMP-18 | the 7 suites the second commit edits | `160b65fe4e` | those suites | AC-003 | Pass | [IMP-18](evidence/IMP-18-cleanup-suites.log) | `7 passed (7)`; `92 passed \| 1 skipped` |
| IMP-19 | `pnpm -C S typecheck` | `160b65fe4e` | S tests | AC-003 | Pass | [IMP-19](evidence/IMP-19-cleanup-typecheck.log) | `711 in 242 files`, PASS |
| IMP-20 | IMP-04 again, with the whole build list | `160b65fe4e` | touched files | AC-001 | Pass | [IMP-20](evidence/IMP-20-cleanup-unused-names.log), [elsewhere](evidence/IMP-20-unused-names-elsewhere.txt) | nothing before `(end)`; 41 elsewhere (FU-006) |
| IMP-21 | my unread-member and unpassed-parameter scan | `160b65fe4e` | the changed TS files | AC-001 | Pass | [src](evidence/IMP-21-unused-scan-src.log), [tests](evidence/IMP-21-unused-scan-tests.log) | no `key` or `param` lead left |
| IMP-22 | test catalog, cycles, secret scan again | `160b65fe4e` | repository | AC-003 | Pass | `IMP-22-*.log` | `secret gate: PASS`; `75`/`217`/`248` |
| IMP-23 | the registered-package writes suite, permissions enforced | `160b65fe4e` | its read-only case, skipped as root | REQ-003 | Pass | [IMP-23](evidence/IMP-23-readonly-as-root.log) | `Tests 7 passed (7)` |
| IMP-24 | the 5 suites of SD-03 gated on the scripted AGY CLI (`RUN_AGY_FAILURE_E2E=1`) | `160b65fe4e` | team and definition editing in runs, skill notices | REQ-002 | Pass | [IMP-24](evidence/IMP-24-agy-scripted-suites.log) | `5 passed (5)`; `31 passed \| 1 skipped` |
| IMP-25 | the definition-edit suite of IMP-24, permissions enforced | `160b65fe4e` | its read-only case | REQ-003 | Pass | [IMP-25](evidence/IMP-25-definition-edit-as-nonroot.log) | `Tests 8 passed (8)` |
| IMP-26 | `internal-agents.e2e.test.ts` with the scripted AGY CLI (it skipped in IMP-11) | `160b65fe4e` | internal agent definitions in runs | REQ-002 | Pass | [IMP-26](evidence/IMP-26-internal-agents-agy.log) | `Tests 5 passed (5)` |

- Reused, not rerun: SD-05 (AC-004: M01–M16 and N01–N03 each caught; no fault the base catches survives). It ran on the trial, whose server tree equals `376637b09b`; the second commit changes no assertion or value.
- Base merged this round: `No`.
- Not run, and why:
  - Live-provider suites of the picked groups (live skill-definition changes, live tool-list updates, the live skill-update notice, live workspace skill links) and the private-repository live, Docker-node and built-server suites: they need real providers, a token, Docker or a release build.
  - Web specs and browser probes of the picked groups: no web file, GraphQL document or schema changes.
  - Windows and macOS.

## Frontend Rendered-Result Check

`Not Applicable`: no web file changes and no changed server text.

## Downstream Coverage Hints / Suggested Scenarios

- The installer's extraction: command order and arguments against the base; on a Windows machine if one is available.
- The second commit is outside SD-01; check it as test cleanup only.

## API / E2E / Executable Coverage Investigation And Execution Still Required

API/E2E's own pass, after code review.
