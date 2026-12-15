# 844 PRQ-001 API/E2E — Tavily test-vault path
API-REV-001, SR-T1 / IR-001. Small / Low, direct. Scope is the pre-merge tooling, not parent AC-016 or the actual release.
## Cases
A: macOS arm64, Node 22.23.1. AutoByteus 34c905e7af (code f90118258a), Lead Radar e395d8e. New evidence under evidence/api-e2e; reused IMP logs under evidence/implementation. No prior PRQ round.
| ID | Coverage | Steps and environment | Result | Evidence and observations |
|---|---|---|---|---|
| API-01 | AC-T1/T2/T4, UC-T1/T4 and preflight T2/T3 | Reuse IMP-01…06 on A; exact commands in headers. Vitest, CLI, Vite Node, type/build/catalog and policy checks. No executable delta since runs. | Pass | IMP-01-units.log: 29 + 60 after red baseline, IMP-06-vault-regression.log 143, IMP-02-build.log bootstrap passed, IMP-03-lead.log 279 passed / 42 skipped, IMP-05-gates.log 0 production errors; IMP-04-local-cli.log: CONFIGURED test.tavily.api-key; IMPORT_MAPPING_INVALID on dry-run; four script refusals, wrapper match, zero placeholder matches. |
| API-01 | Lead Radar gated regressions | Reuse complete parent candidate 8296d1d: see investigation for delta. No gates silently counted from npm test. | Pass (reused only) | tickets/done/autobyteus-844-app-runtime-switch/evidence/delivery/lead-radar-rc.log: rc-upgrade 1, UI 9, phone 1, deletion 7, real-node 24. No claim these ran on this new commit. |
| API-02 | REQ-T4, packaging and clean cut | git grep & diff see log; git archive e395d8e in scratch with its npm ci dependencies, COPYFILE_DISABLE=1 npm run build then npm run package:release and shasum -a 256 -c | Pass | API-02-scope.log: Former key input: 0 tracked hits, docs name ID. API-02-package.log: lead-radar-1.3.0.tar.gz: OK. Test input only, not the held archive. |

## Post-repository and broader-validation decision
**Required**: synthetic units and pre-start checks cannot show the throwaway node and worker received the selected value, actually authenticated to the stand-in and returned usable results. API-03 exercises the exact live script with its own local model host; all actual provider traffic excluded.

## Cases (continued)
| ID | Coverage | Steps and environment | Result | Evidence and observations |
|---|---|---|---|---|
| API-03 | AC-T3, UC-T3, shared UC-T2, REQ-T2/T3 | A, actual server build with rebuilt shared library, API-02 package. From scratch current Lead Radar source, run node_modules/.bin/vite-node proof.ts with clean HOME/TMPDIR, PATH, LANG, AUTOBYTEUS_SERVER_DIR. Invokes built test-vault CLI setup and status and unmodified vite-node tests/e2e/live/live-full-run.ts <local host> lr-fixture cal.com 120 vault-stub. | Pass | API-03-proof.ts.txt (remove first header line to reproduce) and API-03-full.log: “set key 200”, “startSearch 200”, working false, 1 lead with verified quote and 1 draft, 3 calls (/extract and two /search) all authorizationIsKey:true. “the key found in node output or responses: false”. Raw stdout/stderr, six model requests, saved server log clean, no redaction needed. |
| API-04 | AC-T5, UC-T2 real service | Not attempted. This validation is before either merge. | Not Tested | Per SR-T1 Proof Plan and Order: only after both merges, Solution Designer handles approved founder setup/status; Delivery runs the single approved real check. Repeat requires fresh approval. |

## Acceptance-Criteria Proof
| Criterion | Critical now | Cases | Result |
|---|---|---|---|
| AC-T1 | Yes | API-01 | Proven: catalog, setup-only alias, denied consumers, synthetic reader close and skip/strict policy. |
| AC-T2 | Yes | API-01,03 | Proven: built setup/status and dry-run application import refusal at alias validation, not a production import. |
| AC-T3 | Yes | API-03 | Proven: fresh vault, unmodified live script in vault-stub mode, node-owned configuration, completed search, both routes authorized and leak checks above. No real search ran. |
| AC-T4 | Yes | API-01 | Proven: missing selection, missing entry with alias and setup command, old build and unusable vault all stop before extraction. Fake-reader suite plus actual script preflights. |
| AC-T5 | No — post-merge release gate | API-04 | Not Proven. Required for release, explicitly not allowed in this pre-merge round. Not waived or counted in the score. |

## Validation confidence scorecard
Arithmetic mean for six applicable pre-merge categories.
| Category | Repository | Final | Evidence, residual uncertainty and potential improvement |
|---|---:|---:|---|
| Requirements and acceptance proof | 75% | 95% | Missing full-run proof closed by API-03. Post-merge service check remains separate. |
| Changed-boundary directness | 75% | 100% | Actual CLI, selected built reader, script, Studio node, application worker, outgoing authorization and terminal result for AC-T3 all directly exercised. |
| Integration realism and mock gap | 75% | 95% | Doubles at external model and Tavily boundaries; actual HTTP and tool processing. Hosted service behavior not inferred. |
| Environment, identity and fixtures | 90% | 95% | Explicit isolated root, owner node, synthetic login readiness and unique private placeholder. Different release host/build should verify reader availability. |
| Failure, lifecycle and recovery | 95% | 95% | Four preflights, import denial, close on error/success, strict policy and observed successful cleanup. No forced-interruption proof claimed. |
| User surface/browser/desktop | N/A | N/A | Test-script and CLI only, no visible product change. |
| Durable regressions | 95% | 95% | Current unit coverage and executable live mode; scratch assertions guard against false success. A maintained two-repo runner could automate those assertions. |

Repository **84.17%**; after required broader validation **95.83%**, minimum 95%. Neither a real-provider claim nor a release decision.

## Boundaries and cleanup
- Real processes and native runtime. The application worker's existing preload directs Tavily traffic to its local fictional corpus. Local scripted LM Studio protocol drives the actual tool sequence; no paid or external inference. A dummy login file supports package readiness only. No test vault selector passed to the node by studio-node.ts. The script compares the value against captured responses and server process output **before** its console redaction. Probe also checks both output streams, model request list and nonempty optional saved log. No production transport, unobserved files or arbitrary future errors claimed.
- Random synthetic value generated in memory, provisioned from a 0600 scratch file deleted before launch. The script removed its test data; the model stopped, throwaway vault and server log were deleted. Remaining scratch (test build/archive) was moved to Trash after unlinking dependency symlink. Original worktrees and existing dependency/build artifacts preserved. No founder vault, private source, real key, installed app or running user node touched. No release or merge.
- No new storage format, migration, compatibility path or environment-key fallback. No durable changes by API/E2E: IR-001 supplies durable reader, policy, refusal and live-mode coverage. Temporary probe only, in evidence.

## Latest authoritative result
**Pass for PRQ-001 pre-merge validation, API-REV-001, 95.83%.** No open findings. Test review **Not Required — direct low-risk route**. Delivery must respect the two-merge order, AC-T5 ownership, and separate held-artifact decision before parent AC-016 continues.
