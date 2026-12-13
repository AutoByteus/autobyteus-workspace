# API/E2E Execution Coverage Report: autobyteus-823

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md` (not kept while running; see that file)
- Round and trigger: 1; code review CRR-002 passed
- Prior round reviewed: none
- Base merged since the prior round: `No`. `origin/personal` is 959831e764 (release version and notes only; fetched today), not merged.
- Deviations from the investigation's plan, and why: the investigation document and the progress log were not written before the cases ran, which the process requires. The group pick was recorded before the implementation's plan was read.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/evidence/api-e2e/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` (the result is `Fail`; no durable test changed)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `ebd6b9df3a` (code `b9c54ce83d`); base `0c5c22e231` | macOS (Darwin 25.5.0, arm64) | Node 22.21.1, pnpm 10.28.2, Python 3.9.6, system Google Chrome | own shallow clone; `env -i`, temporary HOME; Docker CLI off `PATH` for script tests |
| ENV-2 | `ebd6b9df3a` + four unmerged branches | same, git only | — | scratch `--shared` clone; nothing written to the repository |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-00 | — | group pick | diff-driven pick before reading the plan | ENV-1 | Pass | `API-00-independent-pick.txt` | `TOUCHED 55` | union with the implementation's pick is all 65 groups |
| API-01 | UC-004–006; AC-001, 002, 004, 005 | catalog, tools | own resolver; `test-catalog:files` for 65 groups; check timed 3 times | ENV-1 | Pass | `API-01-independent-catalog-and-tool.txt` | `groups=65 lines=715 tests=3573 resolved=3573 problems=0`; `different group 0`; `real 0.74` | every file has one group and one key |
| API-02 | UC-007; AC-007 | fresh start, desktop build | hygiene, licensing, frozen install, `build:electron:mac -- --arm64`, Prisma and terminal checks | ENV-1 | Pass | `API-02-fresh-start-desktop-build.txt` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `STEP build-mac-arm64: exit 0` | Linux, Windows and x64 builds not run here |
| API-03 | UC-007; AC-012 | paths in 1,173 changed or moved code files | evaluate every location-derived path and module specifier at base and head | ENV-1 | Pass | `API-03-moved-path-equivalence.txt` | `files with any other difference: 2`; `new at head: 0` | the 2 are the rewritten phone case-ID guard and its spec |
| API-04 | UC-007; AC-007 | references to old paths | search 2,311 old-path forms; every package script path | ENV-1 | Pass | `API-04-old-path-references.txt` | `anywhere else: 0` | 4 script paths missing: 2 are relative to `autobyteus-web`, 1 is FU-005, 1 is FU-010. Observation O-2 |
| API-05 | UC-006; REQ-005, AC-004 | layer key to command | each runner's own file list against the key's files; package `test` scripts; template test run | ENV-1 | **Fail** | `API-05-layer-key-command-selection.txt` | `NOT run by ... test: ...application-config-command.test.mjs` (4 such lines); `sh: vitest: command not found` | finding F-1; AC-004 itself passes |
| API-06 | UC-006; REQ-005 | phone probe, live | `test:e2e:mobile-shell --cases=MSP-01,SIR-001`, then `--cases=SIR-001` | ENV-1 | **Fail** | `API-06-phone-case-key-silent-pass.txt` | `result='Pass'  cases run=['MSP-01']`; `SIR-001 Pass` under the desktop probe | finding F-1 |
| API-07 | UC-004–006; AC-002, 003 | real commands | add, move, delete tests; new group; bad lines; missing catalog; unknown id | ENV-1 | Pass | `API-07-librarian-journeys.txt` | `3574 test files in 66 groups, 716 folder lines; OK`; `=> exit 2` | observation O-1 (journey J6, plain `rm`) |
| API-08 | UC-001, 002; REQ-001 | catalog content | every `Code:` location exists | ENV-1 | **Fail** | `API-08-catalog-code-locations.txt` | the 7 `autobyteus-server-ts/src/...` lines | finding F-2; reach-list group ids all exist |
| API-09 | UC-007; AC-012 | phone duplicate-ID guard | duplicate ID in case modules under `orgs/` and `conversation-view/`; start the probe | ENV-1 | Pass | `API-09-phone-duplicate-id-guard.txt` | `duplicate case IDs MSP-01 (...)`, `exit 1`, `server logs written: 0` | guard reads all 38 reached modules |
| API-10 | UC-007; AC-003, 006 | node, Python, starter tests | each key's command from the clone | ENV-1 | Pass | `API-10-non-vitest-keys.txt` | 13, 15, 23 files passed; starter `# pass 49` | catalog tool tests 14 + 7 |
| API-11 | UC-007; AC-006 | suites that compute paths from their folder | server `tests/architecture`; web `scripts/__tests__`, `tests/e2e/__tests__`, `tests/integration` | ENV-1 | Pass | `API-11-location-sensitive-suites.txt` | `17 passed`, `86 passed`; `168 passed \| 1 skipped` | |
| API-12 | UC-007; AC-007 | release smoke script's scripted steps | AGY transport suite and native suite with the script's environment | ENV-1 | Pass | `API-12-release-smoke-scripted-suites.txt` | `Tests  10 passed (10)`, `Tests  4 passed (4)` | live step not run (needs signed-in CLIs) |
| API-13 | UC-007 | Nuxt `ignore` | `nuxi prepare` with new and old list | ENV-1 | Pass | `API-13-nuxt-ignore-effect.txt` | only `tokenUsageAnalyticsTestFixtures` leaves `components.d.ts` | |
| API-14 | UC-008 | later merges | four unmerged branches into head and into base | ENV-2 | Pass | `API-14-trial-merges.txt` | `M follows ...`; `check:test-catalog: 8 problem(s)` (792) | observation O-3 |
| API-15 | UC-001–003; AC-009, 010 | documents | diff of TESTING.md and of the skills commit | ENV-1 | Pass | `API-15-testing-md-and-skill-documents.txt` | only added blocks and updated paths; `naming a project-specific path or command ...: 0` | |
| API-16 | UC-007; AC-006 | every suite, before and after | Reused: IMP-08 | | Pass | | | since its commits only the catalog, its tool and test, TESTING.md, one unit-test line and one comment changed outside tickets; its 2 differences are explained in the file |
| API-17 | AC-008 | services owner | Reused: IMP-07 | | Pass | | | `tests/helpers/studio-services.ts` and `src/` unchanged since; `runViewChildren` has 0 hits; the E2E helper builds through `studioServicesWith` |
| API-18 | UC-001, 002; AC-011 | replay | Reused: IMP-12 | | Pass | | | catalog changes since only add groups and lines |
| API-19 | AC-012 | moved probes of three groups | Reused: IMP-16 | | Pass | | | probes unchanged since; 3 fail on base too (FU-006) |
| API-20 | AC-007 | server typecheck | Reused: IMP-17 | | Pass | | | fails identically on base (FU-007) |
| API-21 | AC-007 | live preflight | Reused: IMP-18 | | Pass | | | means "same as base": 16 of 16 fail on both (FU-008) |
| API-22 | UC-007 | live provider suites in new folders | — | | Not Tested | | | preflight not repaired anywhere (FU-008); collection and paths covered by API-03 |
| API-23 | UC-007 | iOS, Android, Linux Go tests | — | | Not Tested | | | files unchanged by this ticket, or only placed; Go needs Linux |

## Findings

### F-1 — A layer key names a command that does not run the file (API-05, API-06)

Affects REQ-005 and UC-006 ("one command gives the exact set and how to run each file"). 18 files:

| Files | Key | Documented command | What happens | Command that runs them |
| --- | --- | --- | --- | --- |
| 13 `*-cases.mjs` modules of desktop probes, in 8 groups (`settings`, `collaboration`, `mcp-and-tool-lists`, `run-history`, `run-settings`, `skills`, `workspaces`, `projects`) | `web-phone-case` | `test:e2e:mobile-shell --cases=<ids>` | the phone probe never imports them. Their IDs alone: `Fail`, 0 cases. Mixed with a phone ID: **exit 0, `Pass`, they never run** | the desktop probe that imports each (list in the API-06 evidence) |
| 4 `application-config-{command,export,lock-wait,terminal}.test.mjs` | `package:autobyteus-application-devkit` | `pnpm -C <dir> test` | `test` lists 9 other files | `pnpm -C autobyteus-application-devkit test:engine-config` (the main test table names it; the key row does not) |
| `templates/basic/src/backend/index.test.ts` | `package:autobyteus-application-devkit/templates/basic` | `pnpm -C <dir> test` | `vitest: command not found`, exit 1 (a starter template, not a workspace package) | `pnpm application-sdk:verify-packed` creates a starter and runs its test (per TESTING.md; not run here) |

- The implementation follows the design's rows 8 and 18 exactly, so the rows are what is wrong about the code base.
- AC-004 passes as written: it checks the listed key against the rule, not the command against the file. That is why earlier checks did not see this.
- The phone probe's silent skip of an unknown `--cases` ID is older than this ticket (same lines on the base). The new part is a key that sends these files to it.
- Possible repairs, for the owner to choose: give the `web-phone-case` key only to files the phone probe imports and give desktop-probe modules a key whose row says "run the probe that imports it"; write the two devkit exceptions into the `package:<dir>` row. Making the phone probe refuse an unknown ID would also close the silent pass.

### F-2 — Seven `Code:` locations in TEST-CATALOG.md do not exist (API-08)

REQ-001 ("where its code lives"). Groups `user-files`, `terminal`, `app-runtime`, `app-config`, `settings`. They were already in the design-phase catalog drafts (`catalog/test-catalog.md`). Severity low; the check does not read `Code:`.

## Observations (not counted as failures)

- **O-1** `check:test-catalog` still counts a test removed with plain `rm` until the removal is staged (`git ls-files --cached`), so an emptied folder line passes locally and fails after the commit (API-07 J6).
- **O-2** 29 relative paths in comments of 25 moved files now point to nothing, for example `../helpers/agy-live-model.ts` (API-04). Cosmetic, made by this ticket.
- **O-3** For whoever merges second (API-14): the check names incoming tests in uncovered folders and git follows the moves, but a textually clean change can leave a broken relative import in a moved suite (`context-file-cases-708`), which the check does not see. `autobyteus-792-windows-computer-engine` gets 4 conflicts that it would not have on the base, 8 uncovered test files, and one rename/delete on `npm-before.spec.ts`.
- **O-4** `tests/e2e/others/native-video-node.mjs` has the `web-probe` key, but it is a long-running harness for the phone apps; `node <file>` alone proves nothing.

Also not run: `release:test --ref <branch>` (delivery's gate, design step 9) and the moved browser probes beyond the
sample in API-06 and API-19 (proven by path equivalence, DEC-012).

## Acceptance-Criteria Proof

The requirements doc marks no criterion as critical; the `Critical` column is my own judgment.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-only or accepted-risk notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01 | Proven | structure only; content defect F-2 is against REQ-001 |
| AC-002 | Yes | API-01, API-07 | Proven | |
| AC-003 | Yes | API-10, API-07 | Proven | |
| AC-004 | Yes | API-01, API-05 | Proven | as written; F-1 is against REQ-005 and UC-006 |
| AC-005 | No | API-01; CRR-001 (folder names, renames), CRR-002 naming quality | Proven | that no folder mixes groups is proven; "names read as features" and the rename record rest on review |
| AC-006 | Yes | API-16, API-10, API-11 | Proven | |
| AC-007 | Yes | API-02, API-04, API-12, API-20, API-21 | Proven | server typecheck and live preflight equal the base (FU-007, FU-008) |
| AC-008 | No | API-17 | Proven | |
| AC-009 | Yes | API-15 | Proven | |
| AC-010 | No | API-15 | Proven | |
| AC-011 | Yes | API-18 | Proven | |
| AC-012 | Yes | API-03, API-06, API-09, API-19 | Proven | |

Requirement not met beyond the criteria: **REQ-005 / UC-006** (F-1), **REQ-001** in part (F-2).

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 70% | all 12 ACs proven; F-1 contradicts UC-006 for 18 files, one path a false pass (between the 75% and 50% anchors) | the requirement fails | repair F-1, F-2 |
| Changed-boundary execution directness | 92% | 95% | API-01, 05, 07; live probe runs API-06 | small | — |
| Cross-boundary integration realism and mock gap | 80% | 90% | API-02, 06, 12, 14 | live, iOS, Android, Linux not run | autobyteus-829, then one live case |
| Environment, configuration, identity, and fixture fidelity | 92% | 95% | fresh clone, clean environment, documented commands | macOS arm64 only | release pipeline |
| Failure, edge-case, lifecycle, and recovery evidence | 92% | 95% | API-07, 09, 14 | small | — |
| User-surface, browser, and desktop-shell confidence | 75% | 95% | phone and desktop probe runs, desktop build | app not launched (no product change) | — |
| Durable regression coverage quality and relevance | 75% | 75% | catalog tool tests are good for their rules | nothing pins a key to a command that runs the file, which let F-1 through | the case planned under API-05 |

- Overall post-repository confidence: 82%
- Overall final confidence: **88%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `Yes` — requirement proof (70%), durable coverage (75%)
- Default target of 95% met: `No`
- Confidence-limiting residual risks: F-1; unguarded key-to-command mapping

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `CLI`, `Browser` (probes), `Project Desktop Validation` (build only)
- Gap addressed: repository checks do not show a fresh-start build, what the documented commands really run, or how a later merge behaves.
- Browser validation needed: yes, to show what the phone probe does with the listed cases (API-06).

## Desktop Application Validation

- Approach: fresh-start mac arm64 build (API-02); app not launched.
- Web-equivalent behavior: probes (API-06). Shell behavior: not changed; Electron tests reused (API-16).
- Effect on a running desktop application: `None`.
- Not directly proven: packaged launch; no product behavior changed.

## Persisted-Data Transition Checks

`N/A` — `Not Affected`.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `No`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model runtimes in probes and scripted suites | the repository's scripted CLIs | no inference needed | says nothing about live providers |
| Docker | not used; CLI off `PATH`, fake Docker inside the script tests | standing rule | none for this ticket |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| scratch folder `/private/tmp/api823.vk9A3Q` (three clones, scripts, temporary HOMEs, build output) | Yes | deleted after the evidence was copied | see the revision record |
| probe servers and browsers | Yes | stopped by the probes; no process left with a working folder in scratch | done |
| temporary edits to two case modules and `nuxt.config.ts` in my clone | Yes | restored with `git checkout` | `tracked changes: 0` |

The ticket worktree holds untracked `dist/` folders that were there from earlier builds; I did not create or remove them.

## Preliminary Classification

- F-1: `Design Impact` — the design's layer rule and key commands (rows 8 and 18) do not match the code base. Recommended owner: Solution Designer. The repair itself looks small.
- F-2: `Local Fix` — implementation engineer (catalog text).
- O-2: `Local Fix`, optional, same owner.

## Latest Authoritative Result

- Result: **`Fail`**
- Criteria not proven / user-only / accepted risk: all acceptance criteria proven as written; `REQ-005`/`UC-006` not met (F-1), `REQ-001` partly (F-2)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Design Impact` (F-1), Solution Designer; `Local Fix` (F-2), implementation engineer
- Next recipient: `/code_reviewer` (failure-origin review)
- Notes: follow-up FU-010 added (not urgent).
