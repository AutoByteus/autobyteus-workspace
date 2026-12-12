# API/E2E execution coverage report — autobyteus-98

## Round

- API-REV-002, round 2 after failure-origin review CRR-003 (646978f38d). Prior API-REV-001 Fail at 5d6048ca90 reviewed. No merge; only two ticket review documents changed. Cases below preserve original execution statuses; reuse all unchanged evidence per TESTING.md. API-08 and IMP-08 are now classified out of scope, not re-executed or re-labelled green. See api-e2e-coverage-investigation.md (plan and upstream references), api-e2e-test-progress.md and api-e2e-revision-record.md.
- Evidence: /home/autobyteus/workspace/.codex/worktrees/module-dependency-analysis/tickets/in-progress/module-dependency-analysis/evidence
- Deviations: resumed from progress after API-03, reconstructed first three rows from saved logs. Run E2E before additional CLI probes, no heavy concurrency. Repetition in API-02d focused on ticket mode; strict replay also measured in API-04g.

## Routing Classification

Medium / High, Reviewed → Code Review. Proportional review requested for the cumulative package on the High route. No new durable test delta after CRR-002; the implementation tests were already reviewed.

## Tested Builds And Environments

| ID | Commit | Platform | Runtime | Settings |
| --- | --- | --- | --- | --- |
| W | 972ad19e5c, origin/personal a8d348cd22 | Linux ARM64 | Node 22.23.5, pnpm 10.28.2 | ticket worktree root unless noted; root, NODE_ENV unset, tool 44a3c7001612a0df (unchanged from CR-001 fix) |
| S | derived from W; IDs in logs | same | W tool from absolute path | scratch Git only, local origin/personal set per scenario |
| F | clean 866d1a5c07 clone (W + TESTING.md only) | Linux ARM64 | same Node and pnpm, Go 1.27.4 | uid 65534, isolated home with dependency and tool caches only, CI, build-only trust, no production keys; target copied explicitly, not authoritative for delivery |

## Cases

| Case | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | 006–008 | CLI suite | node --test scripts/module-cycles/*.test.mjs | W | Pass | API-01-checker-tests.log | # pass 89; # fail 0 | TAP counts, not pipeline status |
| API-02 | 001,006,009 | real graph | pnpm check:module-cycles with --ticket, no args, then --base 10898b3806^; node scripts/module-cycles/check.mjs --ticket ×3 and diff | W | Pass | API-02a-gate-ticket.log, API-02b-gate-strict.log, API-02c-gate-round1-delta.log, API-02d-gate-repeat-determinism.log | 97 -> 95; depth 2 232; depth 3 266; hash f47cd37b | first two vs a8d348cd22; explicit vs 1498f18f65. No additions or review findings. Only server D1 collaboration/orchestration and orchestration/services gone. |
| API-03 | 001,002,005 | pinned analysis | node tickets/in-progress/module-dependency-analysis/evidence/reconcile-pin.mjs a8d348cd22 | W | Pass | API-03-pin-reconcile.log | 595 identities and witnesses, 8164 edges, 51 summary rows, 85 groups | full agreement with pin; not an independent parser |
| API-05 | 009 | isolated product diff | git show 10898b3806 --stat -p; git diff --name-only 10898b3806^ 10898b3806; git grep declared dependency and imports; compare server and SDK vs W | W | Pass | API-05-consumers.log | 3 files changed, 3 insertions(+), 3 deletions(-) | type only; no further product change |
| API-10 | 009–012 | compiler | node tickets/in-progress/module-dependency-analysis/evidence/emit-parity.mjs 10898b3806^ 10898b3806 | W | Pass | API-10-parity.log | 3 of 3 emits identical | TS 5.9.3 NodeNext ES2022; matches IMP-05 |
| IMP-05,06a/b,07,09,10 | 004,009–012 | parity, both typechecks, guards, integration, SDK | Reused: implementation-handoff.md Checks Run, corresponding IDs | — | Pass | — | — | No change to product, tsconfigs, test or build inputs after recorded checks except isolated checker files outside these paths. Production zero errors; test baselines not zero. Integration 599 pass, 73 skipped. |
| IMP-08 | 004,010–012 | unit + architecture | Reused: implementation-handoff.md IMP-08, no product delta | — | Pass (affected tests); Fail (full suite) | — | — | 44 handle, 14 session, 18 publication, 2 relay and architecture passed. Out of scope per CRR-003 / FU-009: 11 unrelated failures in 6 files, not a green whole suite. See IMP-08-server-unit.log: 7 reproduced also without product change; 3 ETag timestamp collisions; default hook timeout failed with explicit override, passed without override. No causal route through identical JS or uninvoked CLI. |
| API-03b | 001–005 | analysis audit | python3 /tmp/api98/audit.py (below log): intersect edges.tsv with reverse, dedupe, compare pairs/summary T,L,C,M,P; git show pin each size path; trace example + consent | W | Pass | API-03b-analysis.log | 595/595; distinct size rows matched: 14/14; History liveness | 40 vs 25 imports; see analysis.md ranks 1–10, structure-register.md ownership crosswalk and FU-004. Human hypotheses, not execution claims. |
| API-04a | 006 | full-tree scratch CLI | python3 /tmp/api98/scenarios.py a; exact mutations, commands and SHAs in log | S | Pass | API-04a-scratch.log | depth 1: agent-definition <-> config | real server edge, both witnesses. All warnings induced; reject synthetic changes, discard clone. |
| API-04b | 006 | full-tree scratch CLI | python3 /tmp/api98/scenarios.py b; exact mutations, commands and SHAs in log | S | Pass | API-04b-scratch.log | new reciprocal folder pairs: 3 | D3-only T, 17-member group, equal exchange, removal/return and rename. All warnings induced; reject synthetic changes, discard clone. |
| API-04c | 006 | full-tree scratch CLI | python3 /tmp/api98/scenarios.py c; exact mutations, commands and SHAs in log | S | Pass | API-04c-scratch.log | depth 1: components <-> display | web @/ alias. All warnings induced; reject synthetic changes, discard clone. |
| API-04d | 008 | full-tree scratch CLI | python3 /tmp/api98/scenarios.py d; exact mutations, commands and SHAs in log | S | Pass | API-04d-scratch.log | enlarged or merged, 3 members; prior groups [3] | triangle, package, swap, internal edges, T→V, assets and computed sites warn only; line movement clean. All warnings induced; reject synthetic changes, discard clone. |
| API-04e | 006,007 | full-tree scratch CLI | python3 /tmp/api98/scenarios.py e; exact mutations, commands and SHAs in log | S | Pass | API-04e-scratch.log | not contained | both sides green alone; combined fails; strict green after repair, repeat target movement. All warnings induced; reject synthetic changes, discard clone. |
| API-04f | 007 | full-tree scratch CLI | python3 /tmp/api98/scenarios.py f; exact mutations, commands and SHAs in log | S | Pass | API-04f-scratch.log | clean status, refs and checkout file list identical | dirty, missing/unrelated/shallow, broken import/alias/syntax/layout, fake allowance, recovery. All warnings induced; reject synthetic changes, discard clone. |
| API-04g | 006 | CLI resource sample | python3 /tmp/api98/measure.py: node scripts/module-cycles/check.mjs --ticket (7 more; 10 with API-02d), strict and --base 10898b3806^; compare stdout with API-02 | W | Pass | API-04g-measure.log | all matched API-02 bodies; no stderr | child high-water RSS (not total process tree), not a performance threshold |
| API-12 | 006 | cheap gates | TESTING.md only commit 866d1a5c07; pnpm check:module-cycles --ticket and pnpm check:module-cycles | W + TESTING doc | Pass | API-12-stages.log, API-12b-current.log (ticket after FU-009 at 963152f65d) | scope: ticket, integrated (strict); review: no finding twice | a8d348cd22 already ancestor; not acceptance of a later integrated commit |
| API-13 | 004,006,009,010 | hosted build-only desktop jobs | pnpm release:test --ref codex/module-dependency-analysis **not invoked** | hosted | Not Tested | ../evidence-decision-010.md | DEC-010 Option 3 | No authorization for a push or dispatch here. Required at Delivery before merge on integrated ticket SHA; hold on missing authorization or proof. No waiver. |
| API-11 | 004,006 | prepare-release | python3 scripts/check_repository_artifact_hygiene.py and python3 scripts/check_licensing.py (F); git grep -n module-cycles HEAD -- .github/workflows and scripts/check_secrets.sh origin/personal..HEAD in ticket checkout | F + W at 866d1a5c07 | Pass | API-11-hygiene.log | 117545 and 9653 files; grep exit=1; secret gate: PASS | no workflow reference; no release action |
| API-06 | 006,009 | clean clone | git clone --no-local --single-branch from W; checkout 866d1a5c07; set target explicitly a8d348cd22; API-11; pnpm install --frozen-lockfile; pnpm check:module-cycles --ticket, strict, --base HEAD | F | Pass | API-06-fresh.log | still no SDK or server dist; 3 × review: no finding | no development setup; local target copied, not proof of currency at delivery |
| API-09 | 006 | integration walk | in F git merge --no-ff origin/personal; git merge-base --is-ancestor origin/personal HEAD; compare SHAs to API-06/12 | F | Pass | API-09-integrated.log | Already up to date. | Reuse strict proof for identical target a8d348cd22, HEAD 866d1a5c07, digest 44a3c7001612a0df (DS-6b); target from earlier fetch, no new remote action under DEC-010. Repeat on actual integrated commit with current target at delivery. |
| API-08 | 004,010–012 | whole server E2E | env -i PATH="$PATH" HOME=<temp> TMPDIR=/tmp USER=root pnpm test:e2e at repo root | W | Fail | API-08-server.log, API-08-environment.log | 4 failed, 698 passed, 980 skipped; 353 files | W when launched; only doc edits during suite. All four failures out of scope per CRR-003 / FU-009 (autobyteus-16); controls below. No providers enabled. |
| API-08b | 004,010 | failure isolation | from autobyteus-server-ts under API-08 isolation: pnpm exec vitest run tests/e2e/node-access/node-access-model.e2e.test.ts --no-watch, repeat in disposable sibling with only runsInContainer false; setpriv --bounding-set=-dac_override,-dac_read_search pnpm exec vitest run tests/e2e/app-data-migrations/remove-built-in-project-task-manager-startup.e2e.test.ts -t 'E-002&#124;E-004' --no-watch | W + docs 963152f65d | Pass (controls) | API-08b-controls.log | 2 failed then 23 passed; 2 passed with process permissions reduced | FU-009: NA-4 instead of NA-3, not credential leakage; E-002/004 root ignores chmod 0555 so removal succeeds instead of retry. No change to source, host or original outcome. |
| API-10b | 010–012 | configured activation, MCP and publication | autobyteus-server-ts; env -i temp HOME python3 /tmp/api98/contexts.py (source in evidence); pnpm exec vitest run <3 temporary siblings> --no-watch --reporter=verbose | W + docs 963152f65d | Pass | API-10b-contexts.log | 5 passed (5) | producer and binding reach run preparation; absent defaults to null; deep snapshot after input mutation; unbound has no app routes; live event over fallback; absent context does not relay. IMP-08/09 add actual route, relay and rejection cases. |
| API-07 | 004,006,009,010 | Linux ARM64 desktop job | actual release-desktop.yml run blocks via python3 /tmp/api98/package.py all after API-11 and API-06; see driver, environment and exact commands in evidence | F | Pass (local steps) | API-07-linux.log | # pass 84; [typecheck] PASS; Verified signed desktop release 1.5.16-beta.5 arm64; Packaged server startup validation passed | Go units, personal build, build-only signature, layout, architecture, metadata, Prisma, startup, all three post-build gate modes passed. No prebuild. |
| API-07 Docker | 004 | clean Ubuntu launch | verify-clean-image-runtime.mjs | F | Not Tested | API-07-linux.log | Not Tested - needs Docker | No Docker executable here; required hosted at Delivery per DEC-010. |

## Validation confidence and broader-validation decision

Post-repository scores, before API-07: requirements 95% (all material in-scope criteria; API-01–06,08–12, assembly unverified); directness 100% (real CLI and actual compiler); cross-boundary 95% (real Git, server and focused controls, not packaging); environment 90% (Linux only with four whole-suite host failures isolated by API-08b); failure/recovery 95% (API-04b,e,f and IMP-08); user surface 95% (actual CLI, no UI change); durable coverage 95% (89 tests at repository layer, not a full-scale durable Git fixture). Arithmetic mean 95%.
**Required**: project desktop build and packaged startup on Linux ARM64 via the actual workflow commands, because these build inputs require clean-start proof, not because of a renderer change. Verify the already frozen-installed clone without a developer build, then recheck the CLI. No browser journey: no renderer or web API changed. No user desktop interaction.

## Acceptance-Criteria Proof

| AC | Critical | Cases | Result | Scope and limitations |
| --- | --- | --- | --- | --- |
| 001 | Yes | API-01,02,03,03b,04g | Proven | 17 scopes even when zero, repeat hashes, 51 summary rows; see analysis.md exclusions and comparison to 83. |
| 002 | Yes | API-03,03b | Proven | Every key matched both witnesses and directional counts; T 225 / L 121 / C 40 / M 169 / P 40. Non-T judgments are hypotheses. |
| 003 | Yes | API-03b | Proven | Read six hub pair directions in analysis.md; history/execution registration and dynamic lookup point to required liveness lookup (rank 6, FU-004). Separate type re-export from orchestration-owned facts. |
| 004 | Yes | API-01,04a–f,11,12 | Proven | Prevention proposal and DEC-005 adoption; see stage checks, warnings, no packaging hook. Exact standing wording awaits approval. |
| 005 | Yes | API-03,03b | Proven | structure-register.md maps older ownership, duplication and cycle concerns to ranks or retirement, separate from 14 distinct sizes; six 495–500, none higher. |
| 006 | Yes | API-01,02,04a–g,06,09,12 | Proven | Git CLI on actual committed trees including D3-only, alias, identity exchange, return, rename, and independent branches producing a cycle only when combined. Neither local checkout nor ticket evidence substitutes for Delivery. |
| 007 | Yes | API-01,04e,f | Proven | Empty stdout and exit 2 including CR-001; clean recovery unchanged refs/status/files; suite adds ambiguous histories, bad manifests/objects and unmerged paths. Shallow check used only a tiny subtree because refusal precedes scan. |
| 008 | Yes | API-01,04a,b,d | Proven | Real fixture: 18 findings including package loop, file changes and equal-size swap, zero blocking keys; moving lines alone adds none. Blockers retain warnings. |
| 009 | Yes | API-02c,05,06,10, IMP-10 | Proven | Only three import-type specifiers, declared SDK export, no dependency change. Server D1 79→77, D2 114, D3 134. |
| 010 | Yes | API-05,08,08b,10,10b, IMP-06–10 | Proven for in-scope behavior | Identical JavaScript. Named units in IMP-08, integration in IMP-09 plus direct activation/snapshot/absence and publication in API-10b. CRR-003 confirms whole unit and E2E failures outside scope (FU-009); not a claim that the suites passed. |

## Compatibility / Legacy Scope Check

No compatibility policy, fallback code, dead fork or retained obsolete test added. Existing internal orchestration re-export remains used. Persisted data not affected: no schema, storage, lifecycle or reader change. The gate writes no baseline; emit parity and limited diff corroborate IR-002.

## Durable Coverage Changed In The Codebase

None in this round. Existing 89 tool tests reviewed in CRR-002; cumulative review only, no API/E2E test-code additions, updates or removals. TESTING.md alone changed at 866d1a5c07 (API-12); temporary fixture sources in logs are evidence, not suites. No removals.

## Dependencies Mocked Or Emulated

- Real local Git objects and processes; controlled target advancement, no remote access. The disposable clone is not the eventual integrated ref.
- API-10b: real configuration, registry, route selection and publication; run manager, tool capability, event/relay collaborators from unit fixtures. No actual provider. Real MCP routing exercised in IMP-09. API-08b overrides only container detection in the test copy. Original environment left unchanged.
- Disposable workflow build-only trust, not production signing. No GUI or installed app interaction; unchanged UI. No external node, user account, vault or customer data.

## Validation Confidence Scorecard

| Category | Repository | Final | Evidence, residual uncertainty and improvement |
| --- | --- | --- | --- |
| Requirements and AC | 95% | 95% | API-01–06,08–12,07; temporal graph properties and behavior directly checked; further independent review of ownership assessments could narrow interpretation. |
| Changed-boundary directness | 100% | 100% | Real CLI at each stage and full scope, actual emit; no substitute tool or mocked Git. |
| Integration realism | 95% | 95% | API-04e,06,07,08,10b and IMP-09: actual branch integration and packaged startup; application collaborators partially stubbed. Not a real provider run. |
| Environment and fixtures | 90% | 95% | Four failures attributable to runner conditions (08b). Workflow commands, nonroot real Linux app startup and build verification in API-07 close local packaging risk; hosted runner check remains mandatory separately. |
| Failure, edge, lifecycle, recovery | 95% | 95% | API-01,04b/e/f,08b; refusal, repair, repeated refresh, verified startup. Unusual Git layouts beyond supported scenarios not claimed. |
| User surface | 95% | 95% | API-02,04,12 actual contributor output and exit semantics. No renderer impact. Hosted platform differences outside local scope. |
| Durable regression coverage | 95% | 95% | 89 tests with fixture Git plus existing product cases. Full-scale and context-field probes temporary per design. Future new syntax and package layouts need reviewed tests. |

Unweighted means 95.0% → 95.7% (670/7). No category below 90%; default score threshold met. Scores concern in-scope proof, not suite greenness. CRR-003 resolved failure origin without changing in-scope evidence or scores. Nothing user-only or accepted as unverified risk. Broader validation required and run locally; Docker-only clean Ubuntu step and hosted jobs not tested here (DEC-010), not waived.

## Temporary Methods And Cleanup

- Removed run-owned scratch repositories, build and E2E homes, isolated dependency/tool caches, test AppImage and disposable trust directory. No daemon left by this run. Vitest throwaway copies removed by cleanup in their drivers; test-owned workspace data remains under the existing suite sandbox only. Existing untracked SDK and Brief Studio dist directories excluded, not staged or removed.
- Evidence excerpts include commands and checked outputs. Local full logs in /tmp/api98 (private, outside git); portable evidence in this ticket. No new durable probes. The supplemental independent script idea before resumption was not run and is not evidence; API-03b uses the committed directed edges.
- W was unchanged except documents throughout. Two full status reads during heavy I/O transiently reported existing symlinks modified (web Docker Compose and archived build-log pointers); scoped status clean, link text hashes exactly HEAD for all three. No symlink touched. API-12b passed. API-04g measurements are samples; later current ticket run 75.6 s under slower filesystem conditions.

## Failure-Origin Disposition

CRR-003 at 646978f38d confirmed pre-existing environment issues, out of scope under FU-009 (autobyteus-16). No fix belongs in this ticket. The Docker and file-permission controls in API-08b distinguish all four failures from the changed behavior. IMP-08's seven baseline reproductions, three same-timestamp ETag failures and one overridden timeout assertion are likewise unrelated. No changed server JavaScript (API-10), no changed product tests, test config or lockfile, and the CLI is not run by the suites. CRR-002 stands. No remaining in-scope failure.

## Latest Authoritative Result

- **Pass — API-REV-002**, 95.7% in-scope confidence. All critical AC directly proven; no user-only evidence or accepted unverified risk. Broader validation required and performed. Full-suite failures remain visible as out-of-scope observations. Next: /code_reviewer for proportional review on the reviewed High route.
- DEC-010 evidence request 2026-12-12, decision received: local proof complete; API-13 Not Tested here — required at Delivery. No deployment, branch push, shared CI dispatch or merge. Require user authorization, Secret Gate and the successful five-target build-only workflow on the verified integrated ticket SHA **before merge**, plus strict gate against current fetched origin/personal. Hold if missing.
- User saw TESTING.md wording at 866d1a5c07; **wording approval requested, not received** at report time. Carry as a pre-merge constraint; DEC-005 approves adoption, not verbatim wording. No other refactor authorized.
