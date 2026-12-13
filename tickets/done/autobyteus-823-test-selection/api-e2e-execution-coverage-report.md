# API/E2E Execution Coverage Report: autobyteus-823

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2; code review CRR-004 passed IR-003
- Prior round reviewed: 1 (`Fail`, 88%; F-1, F-2)
- Base merged since the prior round: `No`. `origin/personal` is fba99dbaf6 (no test file changed), not merged.
- Deviations from the investigation's plan, and why: API-06 ran one case from each of the 38 phone modules, not every
  id. No phone module changed, AC-004 needs a run or a read gate per module, and the machine load was 400 to 600
  (from a booting iOS Simulator and system indexing). The run started under that load as the narrower check TESTING.md
  allows.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection/tickets/in-progress/autobyteus-823-test-selection/evidence/api-e2e/`

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: API/E2E added or changed no durable test code this round or round 1.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 (round 1) | `ebd6b9df3a`; base `0c5c22e231` | macOS (Darwin 25.5.0, arm64) | Node 22.21.1, pnpm 10.28.2, Python 3.9.6, system Google Chrome | own shallow clone; `env -i`, temporary HOME |
| ENV-2 (round 1) | `ebd6b9df3a` + four branches | same, git only | — | scratch clone |
| ENV-3 | `240a5b098d` (code `292600ae1f`) | macOS (Darwin 25.5.0, arm64) | Node 22.21.1, pnpm 10.28.2, system Google Chrome; server built, `build:mobile-web` | own `--shared` clone under `/private/tmp`; `env -i`, temporary HOME; Docker CLI off `PATH`; the four application SDK packages built for the phone probe's 781 stack |
| ENV-4 | base `0c5c22e231` | same | same, built the same way | own clone; for the failing cases of API-25 and API-06 |
| ENV-5 | `240a5b098d` + `origin/personal` and four branches | same, git only | — | scratch clone; nothing written to the repository |

## Cases

`R2` marks a case that ran this round. `Reused` results are round 1's and still hold: since `ebd6b9df3a` the changes
are `scripts/test-catalog/` (read only by the two root package scripts; no workflow or build), `TEST-CATALOG.md`,
`TESTING.md`, comment lines in 25 server tests and 13 desktop case modules (API-24), and nothing in the phone probe,
its helpers or `autobyteus-web/scripts`.

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-00 | — | group pick | round 2 pick from `git diff` before the revised plan | ENV-3 | Pass (R2) | investigation, `Round 2 pick` | union with the plan | only `phone` is in my pick alone |
| API-01 | UC-004–006; AC-001, 002, 004, 005 | catalog, tools | own import-graph reader and folder resolver against `test-catalog:files` for 65 groups; check timed 3 times | ENV-3 | Pass (R2) | `API-01-r2-catalog-and-tool.txt` | `files listed 3573`; `case modules 51 ... by none 0`; `key mismatches 0` | 0.55–0.63 s |
| API-02 | UC-007; AC-007 | fresh start, desktop build | release workflow order on a fresh clone | ENV-1 | Pass (Reused) | `API-02-fresh-start-desktop-build.txt` | `STEP build-mac-arm64: exit 0` | no build input a job reads changed; `scripts/test-catalog/` matches the `scripts/**` pattern but no job runs it |
| API-03 | UC-007; AC-012 | moved files | location-derived paths and specifiers, base and head | ENV-1 | Pass (Reused) | `API-03-moved-path-equivalence.txt` | `new at head: 0` | API-24: later edits are comments |
| API-04 | UC-007; AC-007; CR-007 | references | round 1: old-path search. R2: every relative path in moved files' comments | ENV-1, ENV-3 | Pass (R2) | `API-04-old-path-references.txt`, `API-04-r2-comment-paths.txt` | `stale because of the move: 0` | prior O-2 resolved (29 stale on round 1's commit) |
| API-05 | UC-006; REQ-005, AC-004 | every layer key to its command | `vitest list --filesOnly` per Vitest key; package files per script; `test:engine-config`; `migrations:record-released`; `application-sdk:verify-packed --installed-pnpm-only` | ENV-3 | Pass (R2) | `API-05-r2-key-command.txt`, `../IMP-21-ac004-per-key-proof.txt` | `files listed under them: 3288; not run: 0`; `# pass 33`; `[verify-packed] pnpm 10.28.2: typecheck and test`, `exit=0` | prior failure F-1. 46 keys. Reused: round 1's API-10 ran the starter and Python commands; IMP-21 (same code, `292600ae1f`) covers iOS (`project.yml`), Android (Gradle source sets) and Go (`go list`), none run, and the keys whose command takes the file itself |
| API-06 | UC-006; REQ-005, AC-004 | phone key, live and gate read | `test:e2e:mobile-shell --cases=<one id per module, 38> --output-dir=<fresh>`, then reruns of the unproven ids; read every call of the 38 runners | ENV-3, ENV-4 | Pass (R2) | `API-06-r2-phone-cases.txt` | the 38-row module table; `phone-rerun`, `phone-789`, `phone-only-789` blocks | prior failure F-1. 37 of 38 modules ran a case; the live-order module prints its own gate (O-8). MSP-121 timed out at load 556, passed at load 14. MSP-789-1 fails right after MSP-781-1 only, on head and base alike: out of this ticket, FU-016 |
| API-07 | UC-004–006; AC-002, 003 | real commands | plain `rm`/`mv`; orphan, undeclared, twice-declared and moved case modules; missing catalog; unknown id | ENV-3 | Pass (R2) | `API-07-r2-librarian-journeys.txt` | J6 `=> exit 1`; J8, J9a, J9c `=> exit 1`; J9b `=> exit 0` | prior O-1 resolved. J11a, J14a: FU-015 |
| API-08 | UC-001, 002; REQ-001 | catalog content | every `Code:` location exists | ENV-3 | Pass (R2) | `API-08-r2-code-paths.txt` | `checked: 294; missing: 0` | prior failure F-2 resolved; same script finds 7 on `ebd6b9df3a` |
| API-09 | UC-007; AC-012 | phone duplicate-ID guard | duplicate ID outside `phone/` | ENV-1 | Pass (Reused) | `API-09-phone-duplicate-id-guard.txt` | `exit 1` | probe and helper unchanged |
| API-10 | UC-007; AC-003, 006 | node, Python, starter, tool tests | round 1: each key's command. R2: `node --test scripts/test-catalog/*.test.mjs` | ENV-1, ENV-3 | Pass (R2) | `API-10-non-vitest-keys.txt`, `API-10-r2-catalog-tool-tests.txt` | 27 of 27 | |
| API-11 | UC-007; AC-006 | suites that compute paths from their folder | server architecture; web guard specs | ENV-1 | Pass (Reused) | `API-11-location-sensitive-suites.txt` | `17 passed`, `86 passed` | |
| API-12 | UC-007; AC-007 | release smoke scripted steps | the script's two suites | ENV-1 | Pass (Reused) | `API-12-release-smoke-scripted-suites.txt` | `10 passed`, `4 passed` | live step not run |
| API-13 | UC-007 | Nuxt `ignore` | `nuxi prepare`, old and new list | ENV-1 | Pass (Reused) | `API-13-nuxt-ignore-effect.txt` | | |
| API-14 | UC-008 | later merges | `origin/personal` and four branches into head and into base; check; specifier scan | ENV-5 | Pass (R2) | `API-14-r2-trial-merges.txt` | personal: 0 conflicts, `OK`; 792: `8 problem(s)`; 708: 1 broken specifier | O-3 |
| API-15 | UC-001–003; AC-009, 010 | documents | hunks of `TESTING.md` since round 1; every printed key has a row | ENV-3 | Pass (R2) | `API-15-testing-md-and-skill-documents.txt`, `API-15-r2-testing-md.txt` | hunks only inside `Layer keys` | 46 keys |
| API-16 | UC-007; AC-006 | every suite, before and after | IMP-08 | | Pass (Reused) | `../IMP-08-compare.txt` | | API-24 |
| API-17 | AC-008 | services owner | IMP-07 | | Pass (Reused) | `../IMP-07-services-name-list-typecheck.txt` | | |
| API-18 | UC-001, 002; AC-011 | replay | IMP-12 | | Pass (Reused) | `../IMP-12-final-replay` | | catalog lines unchanged this round |
| API-19 | AC-012 | moved probes of three groups | IMP-16 | | Pass (Reused) | `../IMP-16-moved-probes` | | 3 fail on base too (FU-006) |
| API-20 | AC-007 | server typecheck | IMP-17, IMP-23 | | Pass (Reused) | `../IMP-17-fresh-clone-typecheck.txt` | | fails identically on base (FU-007) |
| API-21 | AC-007 | live preflight | IMP-18 | | Pass (Reused) | `../IMP-18-live-preflight.txt` | | means "same as base": fails on both (FU-008) |
| API-22 | UC-007 | live provider suites in new folders | — | | Not Tested | | | preflight fails on base (FU-008); paid phone live-order cases not run (O-8); paths proven by API-03 |
| API-23 | UC-007 | iOS, Android, Linux Go test runs | — | | Not Tested | | | this ticket places them and changes nothing in them; Go needs Linux |
| API-24 | UC-007; AC-006 | the 38 test files edited since round 1 | compare token streams without comments at `ebd6b9df3a` and head | ENV-3 | Pass (R2) | `API-24-comment-only.txt` | `files whose tokens differ: 0`; control `differs = true` | |
| API-25 | UC-006; AC-004 | 13 desktop-probe case modules, live | each module's key command, exactly, from the repository root, one at a time | ENV-3, ENV-4 | Pass (R2): all 13 modules run | `API-25-desktop-modules.txt`, `API-25-r2-base-comparison.txt` | 13 module lines; `missing []` | 46 of 48 inner cases pass. SSR-002 and SW-dirty fail identically on the base from the old paths: out of this ticket, FU-012, FU-013 |

## Findings

No in-scope failure this round.

Prior failures:

- **F-1 (a key's command did not run 18 files): resolved.** The 13 desktop modules now carry their probe's key and ran
  under it (API-25). The phone key covers only the modules the phone probe imports (API-01, API-06). The 4 devkit
  files have `package-script:...#test:engine-config`, which ran 33 of 33. The starter template has `devkit-template`,
  whose command installs a starter and runs its test, with npm and with pnpm 10 (API-05).
- **F-2 (7 `Code:` paths did not exist): resolved** (API-08).

## Observations (not counted as failures)

- **O-1, O-2 from round 1: resolved** (API-07 J6, API-04).
- **O-3** For whoever merges second (API-14): `context-file-cases-708` merges with one broken relative import that the
  check cannot see; `autobyteus-792-windows-computer-engine` gets 4 conflicts it would not have on the base and 8 test
  files the check refuses.
- **O-4** `tests/e2e/others/native-video-node.mjs` keeps the `web-probe` key, but it is a harness for the phone apps;
  `node <file>` alone proves nothing.
- **O-5** Two states the check accepts although the printed command does not run the file (API-07 J11a, J14a): FU-015.
- **O-6** A key row says to run the probe command "exactly". A second run without `--output-dir` is refused because the
  first run's evidence exists, and the stopped-delegator probe then overwrites that evidence with an empty `Fail`
  record (FU-014; same lines on the base). `TESTING.md`'s browser-probe section already says to pass a fresh
  `--output-dir`.
- **O-7** `switch-settings-cases.mjs` needs `pnpm -C autobyteus-web build:mobile-web` first. Its header says so; the key
  row and the probe's header do not. Without it 0 of 7 cases run and the command fails (not silent).
- **O-8** One `web-phone-case` module, `mobile-conversation-order-live-cases.mjs` (MSP-106, 107), runs only with
  `RUN_MOBILE_SHELL_LIVE_ORDER=1` and the test vault; part of `mobile-activity-details-cases.mjs` needs
  `RUN_MOBILE_SHELL_LIVE_TOOL_LOGS`. The command reaches the module, which prints what to set; its IDs alone give
  `Fail`, exit 1, not a silent pass. IMP-21 reads this as the `RUN_*` convention (gate in the test file), and so do I.
  The key row does not mention it.
- **O-9** Older phone probe behavior (FU-016): MSP-789-1 fails when only MSP-781-1 ran before it, and the probe's
  prerequisites leave out the application SDK build, whose absence ends the probe and leaves later modules unrun.

## Acceptance-Criteria Proof

The requirements doc marks no criterion as critical; the `Critical` column is my own judgment.

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-only or accepted-risk notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, API-08 | Proven | |
| AC-002 | Yes | API-01, API-07 | Proven | |
| AC-003 | Yes | API-10, API-07 | Proven | |
| AC-004 | Yes | API-01, API-05, API-06, API-25 | Proven | iOS, Android, Go: IMP-21's source-set proof, not run. MSP-106/107: the command reaches the module, whose live gate is its own (O-8); their case IDs have not run |
| AC-005 | No | API-01; CRR-001, CRR-002 | Proven | that no folder mixes groups is proven; "names read as features" rests on review |
| AC-006 | Yes | API-16, API-10, API-11, API-24 | Proven | |
| AC-007 | Yes | API-02, API-04, API-12, API-20, API-21 | Proven | server typecheck and live preflight equal the base (FU-007, FU-008) |
| AC-008 | No | API-17 | Proven | |
| AC-009 | Yes | API-15 | Proven | |
| AC-010 | No | API-15 | Proven | |
| AC-011 | Yes | API-18 | Proven | |
| AC-012 | Yes | API-03, API-06, API-09, API-19, API-25 | Proven | |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | every criterion has direct proof; round 1's REQ-005 and REQ-001 gaps are closed | AC-005's naming quality rests on review | — |
| Changed-boundary execution directness | 92% | 95% | tool over all 3,573 files; desktop and phone modules run under their keys | iOS, Android, Go keys proven by source set (IMP-21), not run | run those suites |
| Cross-boundary integration realism and mock gap | 85% | 90% | real probes, real server, real merges | live provider suites not run (FU-008); model runtimes are scripted | autobyteus-829, then one live case |
| Environment, configuration, identity, and fixture fidelity | 92% | 95% | own clones, clean environment, documented commands | macOS arm64 only | release pipeline |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | refusals, librarian journeys, five trial merges, base comparisons | two check gaps known (FU-015) | — |
| User-surface, browser, and desktop-shell confidence | 80% | 95% | 50 of 51 case modules ran a case live; the live-order module was reached up to its gate | app not launched (no product change) | — |
| Durable regression coverage quality and relevance | 90% | 90% | 27 tool tests cover the key derivation and both refusals | no test for FU-015's two states; a run line's values are not checked by the tool | with FU-015 |

- Overall post-repository confidence: 89%
- Overall final confidence: **94%**
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default target of 95% met: `No`. The gap is the live provider suites (server ones blocked on the base, FU-008; the
  phone live-order cases not run) and no durable test for FU-015's two states. No run within this ticket closes it:
  these files changed by location or a comment line only.
- Confidence-limiting residual risks: live suites in their new places not run (API-22)

## Broader Validation Decision

- Decision: `Required` (done)
- Execution mode: `CLI`, `Browser` (probes)
- Gap addressed: nobody had run the 13 desktop modules under their declared arguments; the phone key's derivation
  changed.
- Browser validation needed: yes (API-25, API-06).

## Desktop Application Validation

- Approach: round 1's fresh-start mac arm64 build (API-02); app not launched.
- Web-equivalent behavior: probes (API-25, API-06). Shell behavior: not changed.
- Effect on a running desktop application: `None`.
- Not directly proven: packaged launch; no product behavior changed.

## Persisted-Data Transition Checks

`N/A` — `Not Affected`.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce or tolerate backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed: `No`
- Durable coverage added or retained only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Added, updated, or removed this round: `No`. The case planned in round 1 (pin each key to a command that runs the
  file) is now covered: the tool derives the key from the imports and scripts, and `catalog.test.mjs` tests that.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Model runtimes in probes and scripted suites | the repository's scripted CLIs | no inference needed | says nothing about live providers |
| Docker | not used; CLI off `PATH` | standing rule | none for this ticket |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| round 1 scratch `/private/tmp/api823.vk9A3Q` | Yes | deleted in round 1 | done |
| round 2 scratch `/private/tmp/api823r2.ZBaUUM` (clones, scripts, temporary HOMEs, build output, probe results) | Yes | deleted after the evidence was written | done |
| probe servers and browsers; `/private/tmp/mobile-shell-probe-vx6GlC`, left by the first phone run that I stopped | Yes | probes stopped their own; leftover folder deleted; no process of mine left | done |

The ticket worktree holds untracked `dist/` folders from earlier builds; I did not create or remove them.

## Preliminary Classification

`N/A` — no failure to classify.

## Latest Authoritative Result

- Result: **`Pass`**
- Criteria not proven / user-only / accepted risk: none
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient: `/code_reviewer`
- Notes: follow-ups FU-011 (renumbered from round 1's FU-010), FU-012 and FU-013 (urgent, sent to the Solution
  Designer), FU-014, FU-015, FU-016.
