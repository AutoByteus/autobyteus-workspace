# Implementation handoff — autobyteus-874 round 2
## Upstream artifact package and classification
2026-12-18, IR-001. SR-007 with SR-008 baseline fix and SR-009 scope confirmation, amended by SR-010 for delivery (solution-handoff.md, requirements-doc.md approved by founder, design-spec.md, investigation-notes.md P-2, solution-revision-record.md and follow-ups.md). Initial round; ARCH-REV, CRR, API-REV and DR N/A. Base cb2d159339, design/autobyteus-874-remove-routing-switch targeting personal. Small / Low: reuse re_edit and current metadata, no new API, storage or UI. Do not remove the routing switch; no work from not-built-switch-removal/.

## Required delivery — SR-010 / REQ-6 / AC-8 / D-5
The founder requires a release. This supersedes the earlier no-release instruction. Carry this through API/E2E to /delivery_engineer. After merging into personal, Delivery follows RELEASE.md to publish the next beta from a commit containing the fix. Beta is the Solution Designer's recommendation; the founder did not specify the channel. Do not tag stable unless the founder changes the decision before tagging. No deployment to the founder's nodes.
AC-8 remains open for Delivery: verify all release gates, green release workflows and every expected file on the GitHub release. This is a delivery-only amendment, not a change to the implementation or test results.

## Test impact plan
Before changing code: picked llm-providers (router and settings), runtime-switch (shared refusal result, root and R-12), agent-runs (service wiring, lifecycle and restore), run-history (real metadata and commit), others (composition boundaries). Searched tests and gated fixtures for ModelRouterAgent, switchStoredRun, switchRuntimeInPlaceAsOwner, StandaloneInPlaceRuntimeSwitch, InPlaceRuntimeSwitchResult, PendingSwitchRule and model-routing-composition. Catalog cross-feature rules: check all constructors for the new dependency and consumers of refusal results.
- Replace tests that expect a fresh run after a changed model/settings and bogus unchanged result. Add P-2 real switch, commit, selection, metadata, handover/undo, drift and same-launch coverage (AC-1…3); add retry and replacement/logging tests (AC-5…7).
- Needs Update: standalone switch reasons now include codes; standalone root archived fixture; required metadata lookup on router/deadline doubles. API/E2E owns updating the last scenario of tests/e2e/model-routing/stored-router-launch.e2e.test.ts (currently expects fresh ID after returning to Codex).
- Still Valid: setting validation/cancellation, stop/idle/queue, selection, R-12, history and lifecycle guards. No changed stop semantics, stream, hydration, app, Team/Org policy, tooling or UI. Remaining catalog groups unaffected: no changes to their inputs, production paths or outputs. No retired keys or migrations. API/E2E owns isolated product checks and gated consumers; no paid calls, founder app or live data.
- SR-008: FU-003 now in scope, baseline fix in separate commit per TESTING.md rule 9. Update the stale autobyteus-80 Stop guard, prove an unexpected caller still fails. Needs Update downstream: MR-07/09 comments in model-routing-delegation; UL-23's fresh reader setup assumes a settings-only edit creates a new run (do not make paid calls).
- Trace extension: conversation-order/history-frames-writers reaches the shared switch via the Team member runtime switch. Still Valid, rebuild server then run conversation-order. Add teams group for shared refusal-text consumer; no Team lifecycle change.

## Current implementation summary and route
IR-001 (implementation-revision-record.md), initial. 8a7df47ce4 corrects the owner-Stop test only. 7f8b41480b implements the router fix and the two contract documents. Classification confirmed per design § Size and risk: Small / Low, direct API/E2E after lightweight self-review. No changes to the runtime selection algorithm, persisted model or activation. No escalation trigger.

## Reviewed behavior implementation trace
| Use cases | Path and outcome | Evidence |
|---|---|---|
| UC-1,2 / REQ-1,2 | ModelRoutingSettings → ModelRouterAgent.switchStoredRun → changeLaunch: unwatch, owner Stop, current metadata, re_edit. The shared validator and commit preserve the original handover session or undo the switch if returning. Only the last launch goes forward. | AC-1,2: real switch, validation, history and metadata; synthetic activation and offers. IMP-02 vs IMP-07. |
| UC-3 / REQ-2 | model-routing-composition wires getRunMetadata; switch against the run's actual launch, not its settings record. A same_launch refusal counts as success and refreshes the record. | AC-3: independent edits to medium and xhigh, including the actual unchanged commit. |
| UC-4 / REQ-1 | setEnabled still cancels when disabled and never replaces the run. | AC-4 settings + same ID at ensureRun. |
| UC-5 / REQ-3,5 | Missing record or run_missing, run_archived, not_started → replace with old ID and reason in warning. | AC-5: missing, real archive, switch-time missing and never started. |
| UC-6 / REQ-4 | launch_invalid, run_active, save_failed or already_switched → throw without writing state. Settings logs a retry; carry retains its START_FAILED path. | AC-6: unchanged state bytes, same ID and successful retry; switch codes including failed and indeterminate commits. |
| UC-7,8 / REQ-3…5 | ensureOnce restores; rethrows PreviousRuntimeReleasePendingError, otherwise warns and replaces an unrestorable run. | AC-7: both failures, same-run retry after closing and one replacement otherwise. |

## Self-review, design health and scope
- Reviewed diff against the design walk and the shared callers. StandaloneInPlaceRuntimeSwitch classifies its own refusals without changing messages or default pending-switch policy. No string matching by consumers. Router alone opts into re_edit here. Application and automatic switch policies intact; PendingSwitchRule comment only. No queue, launch validation, status UI, on/off control, older runs or cleanup change. Updated docs/model-routing-contract.md §6 and autobyteus-server-ts/docs/modules/model_routing.md.
- Confirmed local root cause, no refactor needed. Removed the blanket replacement and fake unchanged success path. No new compatibility path, unused code, broad shared shape or exception to design rules. Directly usable, no migration (design § Data and stored state): settings record still holds ID and last applied launch; current binding and first pending session stay in run metadata. A temporary refusal leaves prior values until retry; the failure is surfaced, not silently turned into a second run.
- Handwritten production files ≤205 nonblank lines, max delta 48 lines. Expanded model-router-agent.test.ts exceeds the 220-line delta signal in tests only: one fixture exercises real validation/metadata/commit and all lifecycle outcomes together, replacing impossible mocks. Minimal changed fixtures in model-router, usage-limit-router-deadline and standalone-root-runtime-switch cover the required port and refusal code.
- FU-003, SR-008: autobyteus-80's architecture assertion allowed owner Stop in application-platform/execution only, missing two existing router callers. Base failure reproduced, named files added (not folders); a temporary third caller in the same services folder correctly failed. Negative control removed. No product behavior change. FU-002 remains out of scope.
- Frontend rendered check: N/A, server-only change. No status or visibility UI. Unit history evidence is one catalog row retaining the earlier summary and original session binding, not a connected chat transcript.

## Checks run
2026-12-18, macOS arm64, Node 22.23.1 / pnpm 10.28.2, one heavy check at a time, allowlisted env -i and temporary HOME, synthetic data only. See evidence/IMP-*.log for exact commands. Precommit checks identify the commit containing the tested code; intermediate differences noted. No live app, keys, paid calls or release.
| ID | Snapshot | Outcome |
|---|---|---|
| IMP-01 prep | cb2d159339 | Shared builds + Prisma prepared. |
| IMP-02 red | cb2d159339 + regressions | Expected failure, 6/7 failing, router_2 instead of router_1; settings only already worked. |
| IMP-03 first | Initial fix | 35 passed, router and switch slices before extending failure tests. |
| IMP-04 cases | Fix before baseline guard and final fixture typing | 278 passed; 1 failed, FU-003. All 22 unit files green. |
| IMP-05 base | cb2d159339 archive | Same autobyteus-80 assertion and caller. |
| IMP-06 negative | 8a7df47ce4 + temporary unauthorized caller | Rejected unauthorized-owner-stop-874.ts, as required. |
| IMP-07 fixed | 7f8b41480b | Reran both changed suites: all 26 boundary checks + 27 router tests passed. Other IMP-04 files unchanged. |
| IMP-08 server | Before fixture typing fix | One new test diagnostic, incomplete ModelInfo in synthetic catalog. |
| IMP-09 serverFinal | 7f8b41480b | Server typecheck passed after filling all fields: production 0, tests 848/848 baseline. |
| IMP-10 trace | 7f8b41480b | Conversation-order reaches standalone-in-place-runtime-switch via Team member switch, so rebuild and run it. |
| IMP-11 build | 7f8b41480b | Fresh full server build and sanitized built-in bootstrap smoke passed. |
| IMP-12 webType | 7f8b41480b | Web typecheck passed: production 0, tests 85/85 baseline. |
| IMP-13 team | 7f8b41480b | Team member runtime switch 8 passed. |
| IMP-14 guards | 7f8b41480b | Web boundary, localization guards and audit, test catalog (3659 files), licensing and artifact hygiene passed. |
| IMP-15 convo | 7f8b41480b | test:conversation-order, 1 worker: 85 passed in 3 files after build. |
| IMP-16 cycles | 7f8b41480b | check:module-cycles --ticket, target origin/personal and base cb2d159339: no new reciprocal pair. |

Both cycle review entries (depths 2 and 3) identify the same new import from model-routing/services to agent-execution/errors.ts. Accepted: check the owning error class instead of matching localized text or duplicating a code. The error file has only a type import of RuntimeKind and no runtime dependencies. No group grew. No GraphQL, generated web, shared contract or package setup changes to trigger their extra gates. No base refresh.

## Downstream coverage still required
Direct to API/E2E, not a validation verdict. Synthetic isolated instances only, env -i, no paid calls, never the running app or ~/.autobyteus. Pass REQ-6 to Delivery after validation.
- Exercise AC-1 and AC-4 in the isolated worktree app through Settings → Model Routing and Talk; confirm run ID, actual earlier conversation, last settings and run list. Cover a return and restart between save and message per TESTING.md rule 10 (only the router's standalone owner changed). Use the real switch, commit and validation; no fake switch result for AC-1…3. Reuse scoped evidence above.
- Update the obsolete last portion of stored-router-launch.e2e.test.ts and check MR-07/09 in model-routing-delegation.e2e.test.ts for the old assumption. UL-23 in usage-limit-switch-built-server expects a separate reader after changing only effort; use a genuinely separate synthetic conversation if updating the fixture. Do not execute paid paths. Preserve the existing switch and auto-approve, and no UI work.
