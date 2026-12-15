# Execution coverage · autobyteus-121 / Round 22
2026-12-15 · API-REV-001 initial validation, no merge. Reviewed Small / Low. See api-e2e-coverage-investigation.md and api-e2e-test-progress.md. Evidence: /home/autobyteus/workspace/.codex/worktrees/collaboration-org-definition-type/tickets/in-progress/collaboration-org-definition-type/evidence. Review tip 7e97338e45 vs f291892fae. I = Linux arm64, Node 22.23.5, pnpm 10.28.2 (web 10.28.1) offline Corepack, env -i scratch HOME/TMPDIR and private loopback. Commands from ticket worktree root; S = autobyteus-server-ts. V = pnpm -C autobyteus-server-ts exec vitest run PATH --no-watch --maxWorkers=1 --reporter=verbose.

## Cases
| ID | Criteria | Steps and environment | Result | Evidence / observations |
|---|---|---|---|---|
| API-01 | AC-001–004 | Reused I, IMP-02/04–11 except IMP-03 superseded by API-05; exact commands in implementation-handoff.md. Diff outside ticket empty since 43747887be. | Pass | IMP-02 direct 2/2 on base file at 0845c925f4; IMP-04 prepared build; IMP-05 71/71 incl. both on final across nine files. IMP-06 tracked imports 2/2. IMP-07/08 production errors 0, test errors/files 848/275 and 85/35 at baseline. IMP-09a–c catalog 3655, licensing and hygiene pass. IMP-10 no back import, six source and two test importers confirmed; emitted 11 bytes unchanged. IMP-11 clean through 8a22b5f847. |
| API-02 | AC-002 | I, S: iso node --input-type=module < probe. Temporary lookup map, real built classes and methods. | Pass | API-02-identity.log: strict equality twice, same array, exact endpoint pairs, reviewer → owner rule and Studio-specific error code/message. |
| API-03 | AC-002/004 | I, scripted AGY V org-follows-definition.e2e, full invocation API-03-gated.log. | Pass | 6/6 on built server. OF-01/05 persisted container handoffs match initial and edited Org. OF-04 writer rule present → absent → present; removed member refused. |
| API-04 | AC-002/004 | I, scripted AGY V collaboration-contract-stories.e2e -t §5[.]3, invocation API-04-gated.log. | Pass | 1/1 selected, two unrelated stories excluded. O0–O9 completed with direct assertions, not model comparison. O6 inherited rule targeting /ceo_agent, delivered and seen. |
| API-05 | AC-001/004 | I, pnpm check:module-cycles --ticket, V projects-boundaries, three pnpm web checks per API-05-gates.log. | Pass | origin/personal = base f291892fae; candidate 7e97338e45. 86→85/224/258, 0 new, only agent-collaboration ↔ agent-org-definition removed; review: no finding. Projects 4/4, web guards pass, audit zero unresolved. Node module-type warning performance only. |

## Acceptance-Criteria Proof
| Critical criterion | Result | Cases, evidence and interpretation |
|---|---|---|
| AC-001 | Proven | API-01 IMP-10-proof.log: only back import on base, empty recursive grep on candidate, declaration uses the collaboration type. API-05-gates.log: named pair gone, 85/224/258, 0 new and no group finding. Remaining indirect paths are unchanged. |
| AC-002 | Proven | API-01 IMP-10-proof.log: one production file and one new test only. Base, candidate and actual built JavaScript are the same 11 bytes. Two private variants remain in their exported union. API-02-identity.log verifies reference identity and endpoint projections, API-03/04-gated logs show membership and handoff behavior in built processes. |
| AC-003 | Proven | API-01 IMP-02-before.excerpt.log on 0845c925f4 (base blob 1152a478ed) and IMP-05-affected.excerpt.log on 43747887be (7a5b779f8a): both named tests passed on each. Real class, exact designer → engineer rule and Delivery diagnostic. API-02 changes the owner to Studio and observes the corresponding label. |
| AC-004 | Proven | API-01 IMP-07-server.excerpt.log: frozen clean install and typecheck, 0 production errors; existing 848 test errors in 275 files, baseline PASS. IMP-05-affected.excerpt.log lists all eight E7 files plus the new test: 71/71 (including the two cases, not additional). API-03/04: seven further built-server cases pass. |

## Confidence and broader validation
| Category | Repository | Final | Basis and remaining risk |
|---|---:|---:|---|
| Requirements and criteria | 100% | 100% | All four directly proved against the approved scope. |
| Changed boundary | 100% | 100% | Exact import, declarations, graph, emit, assignment and reference identity. |
| Integration and mock gap | 95% | 95% | Real GraphQL saves, container launch, WebSocket messages, tools and disk. Scripted AGY controls input, not provider inference. |
| Environment, identity and fixtures | 95% | 95% | Real isolated server and test launch credentials. Probe uses a two-entry agent lookup instead of file storage; API-03 exercises actual definitions. |
| Failure, lifecycle and recovery | 100% | 100% | Invalid rule code and label, removed-member refusal, notifications, rule omission and return verified. |
| Browser / shell | N/A | N/A | No client or shell change. |
| Durable regressions | 95% | 95% | Direct tests plus mounted Team coverage. Strict object identity is an additional temporary probe, not a new permanent assertion. |
| Mean of six | 97.50% | 97.50% | No material gap in this type-only change. |

**Broader validation: Not Required** beyond the repository's built-server journeys. The genuine resolver, compiler and callers ran. Provider inference or a browser would not improve proof of an erased type, runtime object identity or the dependency graph. No outstanding checks. Scope excludes standalone/Team-only delegation stories; the two filtered tests in API-04 are not counted. No deviation in execution. The investigation records a planning-order exception and the separate catalog and impact check.

## Durable coverage, data and cleanup
Implementation added autobyteus-server-ts/tests/unit/agent-collaboration/collaboration/org-handoff-compilation.test.ts at 0845c925f4 (API-01), independently reviewed in CRR-001. No other durable test added, changed or removed; no additional proportional review required. No legacy or compatibility path; in-memory type only, no storage transition, migration, dual read or frozen change.

One heavy job at a time. Both harnesses exited and removed test roots; no remaining sandbox process. Removed /tmp/api121-GOW9xXDc with caches, fixture receipts, probe and raw logs after saving the relevant excerpts. No user node, user data or real model access. Worktree build artifacts not staged.

## Latest authoritative result
**Pass · 97.50% · API-REV-001.** No unproven criteria, accepted risks, user-only checks, open findings or follow-ups. Ready for Delivery. Recheck for incoming readers on integration; finalize without release under DEC-005.
