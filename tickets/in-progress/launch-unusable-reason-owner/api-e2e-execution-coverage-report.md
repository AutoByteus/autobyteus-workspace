# Execution coverage · autobyteus-118 / Task 98 Round 21
2026-12-15 · Small / Low · 890ff292bb vs 95ab764bdb. S = autobyteus-server-ts. Commands from ticket worktree root unless noted. Evidence names are unique prefixes within evidence/. Linux aarch64 Node 22.23.5. I = env -i scratch HOME/TMPDIR, private loopback and offline Corepack. V = pnpm -C autobyteus-server-ts exec vitest run PATHS --no-watch --reporter=verbose; exact flags and file lists in logs.
## Cases
| ID | Coverage | Steps and environment | Result | Evidence / observations |
|---|---|---|---|---|
| API-01 | AC-001/003 | Reused I, IMP-10 history, IMP-13 scratch type comparison and IMP-18 base/type-only/final ESM diff | Pass | IMP-13 six/eight exact, seven missing blocked gets TS2322 only. IMP-18 usability stays 9065 bytes; domain 783→783→708 exactly less unused export. No active list, schema, frozen or test edits. |
| API-02 | AC-002/004 | Reused I, V per IMP-03/04 on b94d7beae3 with IMP-14 replacements at 4c3f8e80a1 | Pass | IMP-03 94 incl. §3.2 missing model, E8 router failure and signed out; IMP-04 3 readback/import checks. IMP-14 4/4 runtime export consumers rechecked, not additional; other 93 unaffected per IR-002. |
| API-03 | AC-003/004 | I, pnpm -C autobyteus-server-ts build at 890ff292bb | Pass | API-03-build.log exit 0 incl. sanitized bootstrap; final dist used below. |
| API-04 | AC-003 | I, iso node --input-type=module in S; exact probe API-04-reader.log | Pass | Eight READ lines. Real built parseLaunchConfigurationSource preserved each JSON fixture; active layer and reason lists exact, current CONFIGURED_LAUNCH_LAYERS absent. |
| API-05 | AC-002/004 | I, scripted AGY + fake Grok, V --maxWorkers=1, exact command API-05-gated.log | Pass | 3/3 executed. Real HTTP, WS, scoped MCP: Agent/Team/Org launch defaults, notes, inherited refusal and preservation through stop/restore. |
| API-06 | AC-004 | I, scripted AGY, V --maxWorkers=1, exact command API-06-gated.log | Fail | Built server §5.1 S1 and §5.2 U3: result[0].launches not in the contract. Both stopped at the first unexpected difference. §5.3 Org direct assertions pass (no model comparison). See API-09 control. |
| API-07 | AC-004 | Reused I, server/web pnpm typecheck, pnpm check:test-catalog and Python licensing/artifact checks | Pass | IMP-15/16 zero production errors; 848/275 and 85/35 test errors/files match baselines. IMP-17a–c 3637 test files cataloged, licensing and hygiene pass. |
| API-08 | AC-001 | I, pnpm check:module-cycles --ticket, web guards and localization audit per API-08.log | Pass | Target origin/personal = base 95ab764bdb; HEAD 890ff292bb. 87→86/224/258, 0 new. Both group warnings accepted per DEC-003: same type edge from domain to import-free leaf, existing direction, unchanged 243/276 members, no file group finding. Web exits 0; audit module-type warning performance only. |
| API-09 | AC-004 control | I, archive 95ab764bdb S in private mount, same deps, build:full then V -t §5[.][12], same gate and single worker | Fail | API-09-base.log: source hash matches, old export present, both selected stories fail, Org filtered. API-09-origin.log: same state and unexpected diff twice; schema vs expected keys. |

## Round and environment
API-REV-001, initial reviewed validation after CRR-001 (no prior round or merge). See api-e2e-coverage-investigation.md for UC/REQ mapping and api-e2e-test-progress.md for timing. Deviation: added the targeted base control after API-06. Evidence: /home/autobyteus/workspace/.codex/worktrees/launch-unusable-reason-owner/tickets/in-progress/launch-unusable-reason-owner/evidence. No durable changes, proportional test review N/A. Success route: Delivery.

## Acceptance-Criteria Proof
| Critical criterion | Result | Cases and evidence |
|---|---|---|
| AC-001 | Proven | API-01/08. IMP-18-final.log lines 23–24: empty reverse import grep, import-free leaf. API-08.log: gone pair, zero new, unchanged folder membership and accepted edge only. |
| AC-002 | Proven | API-02/05. IMP-03-affected.excerpt.log and IMP-14-records.excerpt.log: E10 reason cases including router and model-only variants. API-05-gated.log: four observed reasons across five receipt sections including restore. |
| AC-003 | Proven | API-01/03/04. IMP-13-union.log positive plus one negative diagnostic; IMP-18-final.log paths and emit hashes, frozen-only references. API-04-reader.log eight accepted values against current dist. |
| AC-004 | Not Proven | API-02/03/05/06/07/09. IMP-15-server.log at baseline; 97 affected checks and three scripted defaults pass. API-06-gated.log: two actual failures, not gate skips. API-09-base.log and API-09-origin.log compare identical unexpected fields on the base. Failure-origin review required. |

## Confidence and broader validation
Required: API-06 contradicted the broad suite criterion. API-09 tests attribution on the archived base with the same package dependencies, disposable data, scripted fixture, loopback and single worker. This differentiates a new serialization regression from existing fixture drift. No UI, shell or real provider behavior changed; live inference would not test a different result schema.

| Category | Repository | Final | Basis and remaining uncertainty |
|---|---:|---:|---|
| Requirements and criteria | 50% | 50% | Three proven, AC-004 failing pending origin decision. |
| Changed boundary | 100% | 100% | Type equality, negative control, emitted delta, graph and actual reader directly cover the change. |
| Integration and mock gap | 95% | 95% | Built server, HTTP, WS, MCP and restore; scripted CLI proves transport, not model quality. |
| Environment, identity and fixtures | 95% | 95% | Project gate, real isolated nodes and disposable homes, no user accounts or live credentials. |
| Failure, lifecycle and recovery | 95% | 95% | All reason paths at unit level; representative real fallbacks on stop and restore, not every combination. |
| UI / browser / shell | N/A | N/A | No user-surface change. |
| Durable regressions | 50% | 50% | Strong direct launch tests, but two delegation stories stop early. Resolve the fixture mismatch and rerun them for complete story coverage. |
| Mean of six | 80.83% | 80.83% | The control informs origin; it does not make the suite green. |

## Scope and cleanup
No persisted shape change or migration required; existing JSON remains directly usable (API-04/05). No compatibility requirement, runtime shim, dual read/write or legacy-only coverage. No durable tests added, removed or modified. The controlled comparison does not change expectations or ignore extra fields.

Harnesses exited. API-05 cleanup receipt shows zero remaining roots or processes. No processes referencing the scratch directory remained. Private mount and networks expired; removed /tmp/api118-xzqFT8bc (archive, wrappers, probes, logs after excerpting, homes, caches). Pre-existing SDK dist directories and normal ticket build outputs left uncommitted. No shared user node or data touched.

## Latest authoritative result
**Fail — API-REV-001, 80.83%.** No skipped candidate cases, accepted risks, user-only checks or outstanding evidence requests. AC-004 not proven: the scripted gate was available and ran; the skip allowance does not turn a failure into a pass. S2–S27 and U4–U11 were not reached. Preliminary Local Fix (likely pre-existing test fixture drift): the base intentionally returns launches on new delegations; S1 and U3 expected result keys omit it. No change to that contract, serializer or fixture here. Request focused failure-origin review by /code_reviewer to decide scope vs prerequisite; if unrelated, urgent follow-up for the contract test owner. No delivery yet.
