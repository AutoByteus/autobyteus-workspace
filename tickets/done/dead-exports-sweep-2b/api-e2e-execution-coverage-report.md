# API/E2E execution · autobyteus-145 · Task 98 Round 33
2026-12-21 · API-REV-001 · codex/dead-exports-sweep-2b · Small / Low. Base 7003bfef84, product ff1d4e7a52, I=aedc8e0f0e. No integration. S=autobyteus-server-ts. Linux arm64, Node 22.23.5, pnpm 10.28.2 offline, private loopback. Evidence paths relative to evidence/. API-01.log includes harness. Commands per case, one heavy job at a time. See api-e2e-coverage-investigation.md.
## Cases
| ID | Trace | Steps on I unless noted | Result | Evidence / notes |
| --- | --- | --- | --- | --- |
| API-01 Reused | AC-001–003 | Reconcile IMP-00–13 by implementation-handoff IDs with SD-02; compare I | Pass in scope | API-01.log: product unchanged, all 36 files matched, compiled callers present. IMP-03/04/07 scope, emit and declarations; IMP-05/11 typechecks pass, IMP-08 264 passed, 61 gated skips; IMP-10/12 rebuilt server and 85/85 conversation-order; IMP-13 guards pass. |
| API-01 exceptions | AC-003 | IMP-06 strict optional probe and IMP-09 architecture | Fail outside scope | Zero touched diagnostics, 58 elsewhere in 45 files (FU-002); 85 architecture passes, only NAS-80 missing on base and I (827 B). No migration-order selection. |
| API-02 | AC-002/003 | Built server, owned Org, HTTP GraphQL before and after Stop and restart | Pass | API-02.log probe and output: both callers, active status true/false/false, AVAILABLE and one shared candidate for two placements, full candidate identities equal. Unknown root refused. |
| API-03 | AC-003 | tests/e2e/agent-org-runs/org-follows-definition.e2e.test.ts (scripted AGY) | 6 passed | API-03.log: GraphQL definitions, live Org WS, messages and delegation across units, membership changes and address refusals. |
| API-04 | AC-003 | tests/e2e/restart-resume/configured-mcp-tools-after-restart.e2e.test.ts (scripted AGY) | 5 passed | API-04.log: Configured MCP on real stdio, calls across restart, held or failed startup, discovery, enable/disable and deletion. Claude and Codex live gates off. |
| API-05 | AC-001 | corepack pnpm check:module-cycles --ticket | Pass | API-05.log: 76/220/254 pairs, none new or removed. No review finding. |

## Round and routing
Initial validation after code-review-report.md CRR-001 (standing independent reviews; no prior API round, integration or plan change). See api-e2e-revision-record.md and api-e2e-test-progress.md. Reviewed input; Small / Low → Delivery. Additional test review: Not Required — direct low-risk route. Evidence: /home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-2b/tickets/in-progress/dead-exports-sweep-2b/evidence/

## Acceptance-Criteria Proof
| Criterion (all critical) | Result | Cases and evidence |
| --- | --- | --- |
| AC-001 · UC-001 · REQ-001/003 | Proven | API-01: no non-ticket drift since product, exactly 25 server sources +31 −84. IMP-03-scope.log: 31 declarations still present once, no longer exported; RelayReplyMarker, AgentOrgRunCollaborators (and its six imports) and ConfiguredMcpRegistryToolAdapterDeps removed. Only parseRelayedNodeSettings and createProviderRelayTable flagged TEST-ONLY, both intentionally retained. API-05 confirms totals and no new pairs or review finding. |
| AC-002 · UC-002 · REQ-002 | Proven | API-01: IMP-04-emit.log compares ESNext/ES2022 without comments. 19 identical including provider-relays.ts; five lose only six export keywords; agent-org-run-collaborators.js loses only unused class and collaborator-definition-catalog.js import. IMP-07-declarations.log clean. API-02 directly verifies the remaining port on the built live and run-history paths, including after process restart. |
| AC-003 · UC-001/002 · REQ-002/003 | Proven | API-01: IMP-05-server.excerpt.log production 0, tests 840 in 272, no test or baseline edit. IMP-06-unused.excerpt.log clean for all touched files. IMP-08-suite.excerpt.log matches SD-02-test-files.txt at two workers, including both relay integrations and MCP adapter tests. Only DeepSeek live/scripted-provider and Grok real versions gated off as specified. IMP-09-suite.excerpt.log only the allowed NAS-80 exception. API-02–04 supplement these results: see API-03.log for shared message ID, 2→1→2 handoffs and refused addresses, API-04.log for successful restored and new calls with only the new run notified. |

## Validation confidence scorecard
| Category | Repository | Final | Evidence, uncertainty and possible improvement |
| --- | --- | --- | --- |
| Requirements | 100% | 100% | API-01/05 exact inventory, emit and all specified gates. No open criterion. |
| Changed boundary | 100% | 100% | API-01/02 verify interfaces and both callers directly. No additional reader identified. |
| Integration realism | 100% | 100% | API-01–04 exercise relay listeners, built server, SQLite, HTTP, WS and stdio. No mock of the changed boundary. |
| Environment and identity | 95% | 95% | API-01–04 disposable identities and dummy upstream; a live account could check external provider availability, not this cleanup. |
| Failure and recovery | 100% | 100% | API-01–04 cover refusal, membership removal, stopped data, startup failures, rediscovery and restart. No changed failure path left. |
| Browser/desktop | N/A | N/A | No user interface or shell change. |
| Durable regressions | 95% | 95% | API-01/03/04 retained. Exact live/stored equality is a temporary probe (API-02); could be made permanent if the no-test-edit constraint changes. |

Repository and final mean: **98.33%** (590/6, N/A excluded). Target 95% met; none below 90%. Every critical criterion directly proven.

## Broader validation decision
Not Required (none beyond repository cases). API-02–04 already exercise actual isolated server processes and recovery. Scripted AGY substitutes for inference, not the Org or MCP services. The relay fixture supplies a controlled upstream for success and refusal. No live CLI/provider claim: Claude and Codex variants in API-04 stayed off, as did the three required runtime gates in API-01. Their external dependencies, a desktop run or a wider suite would not further verify internal export removal. No build input, runtime offering or Rule 12 trigger.

## Scope and cleanup
No compatibility or legacy allowance, implementation or coverage. No persisted-format transition; API-02/04 read current data through normal restart. No durable test paths added, changed or removed; no additional review attachments applicable. No new follow-up. FU-001/002 remain separate; 827 B predates, 827 C not selected.
Owned server processes exited; no scratch processes remaining. Private mounts and network namespaces ended. Removed API scratch root including disposable data, temporary probe, fixtures and raw receipts after retaining the probe and sanitized evidence. No user nodes, data or credentials. Existing build outputs left unstaged.

## Latest authoritative result
**Pass** · API-REV-001 · 98.33%. No blocked, user-only, accepted-risk or unproven criteria, no evidence decision requested. Next: /delivery_engineer.
