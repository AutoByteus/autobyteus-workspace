# API/E2E Execution Coverage Report — autobyteus-162

The plan is [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md); the history is [api-e2e-revision-record.md](api-e2e-revision-record.md).

**Result: Pass** on the merged tree `2c1b144566`, final confidence 95%. `origin/personal` has since moved 20 commits; that tree was not built (see "Merge State").

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`, "Round 2: The Merged Tree"
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 2; code review Pass `CRR-003` on the merged tree, after delivery `DR-001` and implementation `IR-003`
- Prior round reviewed: `API-REV-001` (Pass on `df63240059`)
- Base merged since the prior round: `Yes`, `origin/personal` `02fd3a1d79` (merge `2a28f4c8a8`). Last code commit `a3a70e7606`
- Deviations from the investigation's plan, and why:
  - API-03 was added while running: `IMP-41` ran as root, and the merge changed the command service, so AC-007 had no direct proof as a user who is not root.
  - REPO-01 and REPO-04 each had one file that none of the three planned shards held; both ran as a fourth shard before the counts below.
  - The reviewer's second point (a rebuilt folder with no `applications/` through the terminal install) is `API-12`, dropped at the reality check: `install` and `dev` pack into a staging folder and rename it into place, and `pack` and `release` never contact a node. Reload of such a folder on the page (`ALL-162-02`) and the refusal of that folder on the node's socket (`IMP-41`) were run.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/evidence/`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architectural risk (`Low`/`High`): `Low`
- Input route (`Reviewed`/`Direct Low-Risk`): `Direct Low-Risk`
- Successful-output route (`Code Review`/`Delivery`): `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

The old-code control ("base") of round 1 is the built server with the 10 changed server files compiled from `9e355bd872`. Round 2 ran no old-code control: nothing it proves needs one.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 (round 1) | `df63240059` | Linux aarch64 container | Node v22.23.5, server `dist` built from the worktree | uid 0; scratch data roots and `HOME`; no provider, no user data |
| ENV-2 (round 1) | `df63240059`, base | as ENV-1 | as ENV-1 | built server run as uid 65534 |
| ENV-3 (round 1) | `df63240059` | as ENV-1 | ENV-1 server, Nuxt dev server, headless `/usr/bin/chromium` | throwaway data root; en-US and zh-CN |
| ENV-4 (round 1) | `df63240059` | Linux aarch64 container, no Docker | fresh clone, Node v22.23.5, pnpm 10.28.2, Go 1.27.4 | empty `HOME` and pnpm store |
| ENV-5 | `2c1b144566` | Linux aarch64 container | Node v22.23.5, server `dist` equal to the merged source (all 10 changed server files reproduced from `HEAD`), devkit rebuilt | uid 0; throwaway `HOME`; four vitest processes, each with its own `tests/.tmp` and so its own test database |
| ENV-6 | `2c1b144566` | as ENV-5 | built node (`dist/app.js`) and the real devkit CLI, local control socket | uid 65534 (`setpriv`) except API-02 (uid 0, stand-in model) |
| ENV-7 | `2c1b144566` | as ENV-5 | built server, Nuxt dev server, headless `/usr/bin/chromium` | throwaway data root; en-US and zh-CN |

## Cases

Rows without "round 2" in Notes are from round 1 and still hold; each says why.

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-04 | AC-001–009 "fails before" | the old source | `SD-03` | | `Pass` | | | About `9e355bd872`, which did not change: 10 new or changed tests fail on it, the container suite skips all 4 |
| REU-05 | AC-010 | gates, codegen, typechecks | `IMP-35` to `IMP-40`, `IMP-46` | | `Pass` | | `IMP-38`: `production errors: 0; test-file errors: 711 in 242 files (baseline 711 in 242 files)`; `IMP-40` cycles: `new reciprocal folder pairs: 0` | Reused, round 2. On `a3a70e7606` or later; only documents since. Replaces REU-03 |
| REU-06 | AC-001–006, AC-008, AC-009 | server suites, devkit, web specs, the merged page | `IMP-41` to `IMP-45` | | `Pass` | | `IMP-41`: `547 passed \| 3 skipped`; `IMP-42`: `# pass 3`; `IMP-43`: `288 passed`; `IMP-44`: `Pass:` | Reused, round 2, same reason. Holds `ALL-162-01`, `ALL-162-02`, `API-31`. Replaces REU-01, REU-02 |
| REPO-01 | UC-007, UC-008 · AC-009 | built server, standalone host | the container suite and five standalone-host suites, gates on | ENV-5 | `Pass` | `REPO-01-r2-container-and-standalone-suites.log` | `Files: 6 (6 passed, 0 skipped, 0 failed). Tests: 18 passed` | round 2 |
| REPO-02 | UC-007 · AC-003 | browser | `pnpm -C autobyteus-web test:e2e:application-listing` | ENV-7 | `Pass` | `REPO-02-r2-application-listing-probe.log` | `result: Pass`, P01–P14, `unexpectedBrowserErrors: []`, `productFindings: []` | round 2. The console errors are P14's node restart |
| REPO-03 | UC-001–UC-007 | server application E2E | `tests/e2e/applications` without the two files `IMP-41` ran | ENV-5 | `Pass` | `REPO-03-r2-application-e2e.log` | `Files: 28 (25 passed, 3 skipped, 0 failed). Tests: 123 passed, 15 skipped` | round 2. The 3 skipped files are live-provider or Docker suites |
| REPO-04 | UC-005–UC-007 | server unit, integration, architecture, memory-search E2E | the 20 files of round 1 | ENV-5 | `Pass` | `REPO-04-r2-tests-of-touched-modules.log` | `Files: 20 (20 passed, 0 skipped, 0 failed). Tests: 167 passed, 2 skipped` | round 2. The 2 skips are the files' own "not as root" guards |
| REPO-05 | UC-001 · AC-003 | browser | `pnpm -C autobyteus-web test:e2e:application-name-language` | ENV-7 | `Pass` | `REPO-05-r2-application-name-language.log`, `REPO-05-r2-NL-09-replace-question-zh.png` | `cases passed: 15, failed: 0`; the screenshot: the Chinese Replace question names `文件探针` | round 2 |
| API-01 | UC-001, UC-007 · AC-001, 002, 004, 005, 008 | built server, head against base | one packages journey: list, file, folder; install again; Replace; move; restart; remove | ENV-1 | `Pass` | `API-01-journey-head.log`, `API-01-journey-base.log`, `API-01-journey-head-vs-base.diff` | head `12a`: `APPLICATION_ALREADY_INSTALLED`; `18 removed the moved folder \| vault entries`: head 1, base 2 | Not rerun: the folder check and stored shapes are unchanged by the merge; the changed command service is exercised by `IMP-41`, API-02, API-03, API-10 |
| API-02 | UC-001, UC-003 · AC-002, AC-005 | built server, real application workers and agent runs, stand-in model | the autobyteus-87 suite with one folder rebuilt per version: ask, Replace while running and during a turn, move while running, remove and install again | ENV-6 | `Pass` | `API-02-r2-replace-while-running.log` | `Tests  9 passed (9)`; `P162 removed and installed again: choices and conversations are there` | round 2 |
| API-03 | UC-003–UC-005 · AC-005–AC-008 | built node as not root, page API and local socket | `chmod 000` on `applications/` and on the folder: Reload, `backend/reload`, install again, the terminal install request, restart, Remove | ENV-6 | `Pass` | `API-03-r2-nonroot-permissions.log`, `API-03-r2-probe-steps.mjs.txt` | `Checks: 26, failed: 0`; `2 Reload is refused by name`; `4 nothing removed`; `5 the folder is left alone` | round 2 |
| API-04 | UC-002 · AC-004 | real devkit `pack` output, built server | break a source file, then make bundling fail; install again, Replace, Reload; fix, Replace | ENV-1 | `Pass` | `API-04-devkit-failed-pack.log` | `"done"`: `failedChecks":0` | Not rerun: `install` and `dev` now pack atomically, and `pack` is unchanged for this path; the refusal is in `IMP-41` |
| API-05 | UC-001 · AC-002, data continuity | built server, base then head on one data root | base installs and saves a value, a key and a note; head asks, replaces | ENV-1 | `Pass` | `API-05-upgrade-same-data.log` | `4 one install, value, secret and note kept` | Not rerun: stored shapes and the package identity are unchanged by the merge |
| API-06 | all | repository gates | hygiene, licensing, `check_secrets.sh origin/personal..HEAD`, `check:test-catalog` | ENV-5 | `Pass` | `API-06-r2-repository-gates.log` | `secret gate: PASS (no secrets found)`, `Licensing is consistent.`, `3837 test files in 83 groups, 775 folder lines; OK` | round 2, on `59e3fd8aed`; the later commit adds this log and these lines |
| API-09 | UC-001, UC-003 · REQ-003 | built node as not root, two linked folders | the other folder becomes unreadable; Reload the first, terminal install the first; permission back | ENV-6 | `Pass` | `API-09-r2-other-folder-unreadable.log` | `9 both installs are still listed`; `9 FU-005: that Reload restores the quarantined application` with `"state":"ready"` | round 2. FU-004 still reproduces (old behaviour); FU-005 no longer does |
| API-10 | UC-001 · AC-001, AC-002, 1028 UC-014 | built node, real `autobyteus-app install`, the page's API | tool installs, page asks, page replaces; page installs, tool reloads; tool while it runs; restart | ENV-6 | `Pass` | `API-10-r2-terminal-and-page-install.log`, `API-10-r2-probe.mjs.txt` | `Checks: 22, failed: 0`; `Reloaded \"Page App\" in AutoByteus`; `4 still one install of the folder, two in all` | round 2 |
| API-11 | UC-001 · AC-002, 1028 UC-018 | same | a build the node cannot use arrives by the tool; corrected, packed, Replace on the page; again corrected by the tool | ENV-6 | `Pass` | `API-11-r2-blocked-build-then-replace.log` | `Checks: 11, failed: 0`; `7 Replace brings the blocked application back` | round 2 |
| BRW-01 | UC-001–UC-003 · AC-003 | browser on the built server | Replace question, running sentence, Cancel, Replaced, broken folder, Reload of a moved folder, zh-CN | ENV-3 | `Pass` | `BRW-01-browser-journey.log`, `BRW-01-s2…s8*.png` | `"result":"Pass","browserErrors":0` | Not rerun: `IMP-44` repeated the question, refusals, Reload and Replaced on the merged page |
| REL-01 | all (changed build input `generated/graphql.ts`) | fresh clone, release job "Build Linux ARM64" | frozen install, then the job's commands in order | ENV-4 | `Pass` | `REL-01-fresh-start-build.log` | `== ALL STEPS PASSED` | Not rerun: the ticket's only build input is still those seven generated lines, and `codegen:check`, the server build and both typechecks passed on the merged tree (`IMP-36`, `38`, `39`). The job's clean-image smoke step is `Not Tested` (needs Docker) |

## Acceptance-Criteria Proof

`ALL-162-01`, `ALL-162-02` and `API-31` ran on the merged tree in `IMP-41` (REU-06).

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-only or accepted-risk part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REU-06 (`ALL-162-01`), API-02, API-10; old code: REU-04, API-01 base | `Proven` | — |
| AC-002 | Yes | REU-06, API-02, API-10, API-11, API-05 | `Proven` | — |
| AC-003 | Yes | REU-06 (`IMP-43`, `IMP-44`), REPO-02, REPO-05, BRW-01 | `Proven` | — |
| AC-004 | Yes | REU-06 (`ALL-162-01`), API-11, API-04 | `Proven` | — |
| AC-005 | Yes | REU-06 (`ALL-162-02`), API-02, API-03 | `Proven` | — |
| AC-006 | Yes | REU-06 (`ALL-162-02`), API-02, API-03 | `Proven` | — |
| AC-007 | Yes | API-03, REU-06 (`ALL-162-02`) | `Proven` | — |
| AC-008 | Yes | REU-06 (`ALL-162-02`, `API-31`), API-03 | `Proven` | — |
| AC-009 | Yes | REPO-01; before: REU-04 | `Proven` | — |
| AC-010 | No | REU-05 | `Proven` | — |

## Validation Confidence Scorecard (Mandatory)

Round 2, on the merged tree. "Post-Repository" is after the reused checks and REPO-01 to REPO-05.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | REU-05, REU-06, REPO-01–05; then API-02, 03, 10, 11 | Linux only | a macOS or Windows run |
| Changed-boundary execution directness | 90% | 95% | REPO-01, REPO-03; API-03, API-10 | not driven inside the packaged app (the shell is unchanged) | — |
| Cross-boundary integration realism and mock gap | 85% | 95% | API-10, API-11: the real tool, socket, node and page API together; API-02 | stand-in model; no changed path is specific to a provider | live providers |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | API-03, API-09 as not root; API-05, REL-01 from round 1 | `chmod 000` stands for a changed owner | a macOS or Windows run |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-02, 03, 09, 11 | an unreadable other folder still fails a change (FU-004, old behaviour) | fix FU-004 |
| User-surface, browser, and desktop-shell confidence | 95% | 95% | REPO-02, REPO-05, `IMP-44`, BRW-01 | no packaged desktop run | — |
| Durable regression coverage quality and relevance | 95% | 95% | `ALL-162-01`, `ALL-162-02`, `API-31`, unit cases, dialog spec, container suite, the `IR-003` meeting-point cases | Replace while running, and the terminal and page installs on one folder, are proven by temporary probes | durable cases for them |

- Overall post-repository confidence: 91%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: Linux only; not run on the merged tree: real Claude and Codex, computers on Docker, the released-build upgrade suites; the tree with today's `origin/personal` is not built.

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run
- Execution mode: `CLI` (real `autobyteus-app install` and `pack`), `Live API` (built node and local socket), `Lifecycle` (restart, non-root), `Browser`
- Gap it addressed: the merged tree's new meeting point (the terminal tool and the page on one folder), Replace of a blocked application, Replace while it runs after the agent-runtime changes, AC-007 as a user who is not root
- Browser validation needed: yes; AC-003 asks for the page

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: round 1, a folder application installed by the base build with a saved value, a secret and a note (API-05)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-05
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: the released-build upgrade suites were not run on the merged tree; this ticket changes no stored data

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`. The tests the implementer added or changed are listed in the implementation handoff.
- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Language model | stand-in model server (API-02, REPO suites) | no key needed for the changed paths | none for install, replace or reload |
| Application list publisher | local HTTPS publisher with its own signing key (REPO-02, REPO-05) | the probe must not depend on the public list | none for folders |
| Antigravity CLI | scripted fake (REPO suites) | the suites' documented gate | none |
| A folder whose owner changed | `chmod 000` | same effect on reading | small |
| A host that is no container | `tests/fixtures/outside-container-node.mjs`, part of the ticket (DEC-007) | the suite checks behaviour outside a container | accepted by the requirements |

## Merge State

- Validated: the branch with `origin/personal` `02fd3a1d79` merged (`2a28f4c8a8`), at `2c1b144566`.
- `origin/personal` was at `1f362658e1` after a fetch on 2027-01-01, 20 commits further (the phone composer fold, autobyteus-836, and release `1.5.24-beta.6`). A trial merge (`git merge-tree`) is clean and no file changed on both sides. That tree was not built or run.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Round 1: data roots, fixtures, fresh clone, old-code control, probe copies | Yes | removed | done |
| Round 2: devkit probe projects (`autobyteus-application-devkit/.a162-*`), probe copy in `tests/.tmp/a162-probe` | Yes | removed | done |
| Round 2: scratch `/var/tmp/a162`, old-code control `tests/.tmp/base-control` | Yes | removed; the two probes are kept as text in `evidence/` | done |
| Servers, dev servers, headless browsers | Yes | stopped by each probe | none left running |
| Untracked `dist/` folders in the worktree | build output | left, not committed | — |

## Preliminary Classification (On `Fail`)

`N/A`

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: the delivery engineer (direct low-risk route)
- Notes: FU-005 needs no Task any more (fixed on the merged tree); FU-004 still stands ([follow-ups.md](follow-ups.md)).
