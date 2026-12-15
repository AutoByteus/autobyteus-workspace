# Architecture Review Revision Record — router-pick-at-usage-limit (autobyteus-771)

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: first review (Large/High) | SR-004, SR-005 | N/A | Fail (Design Impact) | 8.5; 8 | AR-001 … AR-013 |
| ARCH-REV-002 | Round 2: SR-007 answers ARCH-REV-001 (+ SR-006, the contract file; SR-008 names, within the round) | SR-006, SR-007, SR-008 | Fail | Fail (Design Impact) | 9.4; 8 | AR-002, AR-007 open; AR-015 new (Medium); AR-010 reduced to Low; AR-014 new (Low); others resolved |
| ARCH-REV-003 | Round 3: SR-009 answers ARCH-REV-002; SR-010 (UC-007, DEC-016) and SR-011 (DEC-017) added | SR-009, SR-010, SR-011 | Fail | Fail (Design Impact) | 9.6; 8 | AR-002, AR-007, AR-010, AR-014, AR-015 resolved; AR-016, AR-017 new (Medium); AR-018 new (Low) |
| ARCH-REV-004 | Round 4: SR-012 answers ARCH-REV-003 (+ consistency check, DEC-018, UC-008) | SR-012 | Fail | Fail (Design Impact) | 9.8; 8 | AR-016, AR-017, AR-018 resolved; AR-019 new (Medium); AR-020 new (Low) |
| ARCH-REV-005 | Round 5: SR-013 answers ARCH-REV-004 | SR-013 | Fail | Fail (Design Impact) | 9.8; 8 | AR-019, AR-020 resolved; AR-021 new (Medium); AR-022 new (Low) |
| ARCH-REV-006 | Round 6: SR-014 answers ARCH-REV-005 | SR-014 | Fail | **Pass** | 10; 10 | AR-021, AR-022 resolved; none open |
| ARCH-REV-007 | Round 7: delta, SR-015 (DEC-019) | SR-015 | Pass | Fail (Design Impact), delta only | 9.3; 8 | AR-023 new (Medium); AR-024 new (Low) |
| ARCH-REV-008 | Round 8: delta, SR-016 answers ARCH-REV-007 | SR-016 | Fail | **Pass** | 10; 10 | AR-023, AR-024 resolved; none open |
| ARCH-REV-009 | Round 9: delta, SR-018 (844 merged first) | SR-018 | Pass | Fail (Design Impact), delta only | 9.6; 8 | AR-025 new (Medium) |
| ARCH-REV-010 | Round 10: delta, SR-019 answers ARCH-REV-009 (+ DEC-023) | SR-019 | Fail | **Pass** | 9.95; 9.5 | AR-025 resolved; AR-026 new (Low) |
| ARCH-REV-011 | Round 11: delta, SR-020 (DEC-024) | SR-020 | Pass | **Pass** | 9.95; 9.5 | none new; AR-026 (Low) still open |
| ARCH-REV-012 | Round 12: delta, SR-021 (DEC-025) | SR-021 | Pass | Fail (Design Impact), delta only | 9.45; 8 | AR-027 new (Medium); AR-026 (Low) open |
| ARCH-REV-013 | Round 13: delta, SR-022 answers ARCH-REV-012 | SR-022 | Fail | **Pass** | 9.91; 9.5 | AR-027 resolved; AR-028 new (Low); AR-026 (Low) open |
| ARCH-REV-014 | Round 14: delta, SR-025 (DEC-027, DEC-028, + step-1 wording) | SR-025 | Pass | Fail (Design Impact), delta only | 9.64; 8 | AR-029 new (Medium); AR-030 new (Low); AR-026, AR-028 (Low) open |
| ARCH-REV-015 | Round 15: delta, SR-026 answers ARCH-REV-014; the user's time-limit decision (superseded by SR-027 before sending) | SR-026 | Fail | Fail (Requirement Gap + Design Impact), not sent | 9.45; 8 | AR-029, AR-030 resolved; AR-031 new (Requirement Gap); AR-032 new (Medium) |
| ARCH-REV-016 | Round 16: delta, SR-027 (DEC-029, 3 minutes), replacing SR-026 | SR-027 | Fail | Fail (Requirement Gap + Design Impact) | 9.45; 8 | AR-031 open (the user's later "longer, configurable"); AR-033 new (Medium); AR-030, AR-032 moot |
| ARCH-REV-017 | Round 17: delta, SR-028 (DEC-030) | SR-028 | Fail | **Pass** | 9.91; 9.5 | AR-031, AR-033 resolved; AR-034 new (Low); AR-026, AR-028 (Low) open |
| ARCH-REV-018 | Round 18: delta, SR-029 (CRR-016 caveats, DEC-031) | SR-029 | Pass | **Pass** | 9.91; 9.5 | none new; AR-026, AR-028, AR-034 (Low) open |
| ARCH-REV-019 | Round 19: delta, SR-030 (DEC-032) | SR-030 | Pass | Fail (Design Impact), delta only | 9.64; 9 | AR-035 new (Medium) |
| ARCH-REV-020 | Round 20: delta, SR-031 answers ARCH-REV-019 | SR-031 | Fail | Fail (Design Impact) | 9.68; 9 | AR-035 resolved in intent; AR-036 new (Medium) |
| ARCH-REV-021 | Round 21: delta, SR-032 answers ARCH-REV-020 | SR-032 | Fail | **Pass** | 9.91; 9.5 | AR-035, AR-036 resolved; AR-037 new (Low); AR-026, AR-028, AR-034 (Low) open |
| ARCH-REV-022 | Round 22: delta, SR-034 (DEC-034, the router's skills) | SR-034 | Pass | **Pass** | 9.91; 9.5 | none new; AR-026, AR-028, AR-034, AR-037 (Low) open |

## Revision Entries

### ARCH-REV-001 — First review of the router's pick at a usage limit

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 1. The Solution Designer's "Architecture Design Complete, SR-004, Large/High"; revised during the review to SR-005 (844 coordination).
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-architecture-review.md`; no prior findings.
- Relevant solution revision IDs: `SR-004`, `SR-005`
- Prior authoritative decision: `N/A`
- Current authoritative decision: `Fail` (Design Impact)
- What changed in the review result or what baseline was established:
  - Baseline established. The behaviour basis is confirmed (requirements approved 2026-12-15).
  - Data Contract walks V1…V20 read.
  - Server module graph built at `a3492e07f0`, type-only imports included. Direct pairs today: `agent-collaboration↔agent-execution`, `agent-execution↔model-routing`, `agent-execution↔llm-management`, `agent-execution↔services`, `api↔compositions`. `model-routing → run-events` exists; `run-events → model-routing` is none.
  - Two premises recorded as Reachable: MP-001 (card opened before asking) and MP-002 (the router's own run at a usage limit).

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - Medium: AR-001 … AR-011.
  - Low: AR-012, AR-013.
- Material classification changes: none (`Large` / `High` confirmed).
- Score change and the resolved or new findings behind it: baseline. Overall 8.5. Categories 1, 2, 5, 6, 7, 9, 10 and 11 = 8; categories 3, 4 and 8 = 10.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - autobyteus-314 should follow 771.
  - 844 depends on the revised shapes of `SwitchProposals` and `recordPersonSwitch` (AR-001, AR-007, AR-009).

### ARCH-REV-002 — Round 2: most findings resolved; the asking clock and identity sources remain

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 2. The Solution Designer's SR-007, answering ARCH-REV-001, with SR-006 and the new `docs/model-routing-contract.md`.
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-architecture-review.md`, AR-001…AR-013.
- Relevant solution revision IDs: `SR-006`, `SR-007`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (Design Impact)
- What changed in the review result:
  - The contract file was reviewed against the requirements.
  - The new claims were checked at their lines.
  - Two premises were added: MP-003 (the router answers after the window) and MP-004 (late classification).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (Medium) | Resolved | SR-007 | `openFailureOf` = read half of `claimOpen` (`turn-failure-claims.ts:57-65`); V21 |
| AR-002 | Open (Medium) | Open (Medium), partly resolved | SR-007 | `ASKING` from `ts` covers the pre-publish window. Remaining: the router's deadline is not anchored to `ts` (`model-router.ts:145`); late classification (`agent-turn-failures.ts:46-64`); contract 40 s versus design 45 s |
| AR-003 | Open (Medium) | Resolved | SR-007 | `readModelRoutingMode`; every `readModelRoutingEnabled` call site (search) is in the consumer list |
| AR-004 | Open (Medium) | Resolved | SR-007 | Gate: `placeOf` or `config.applicationExecutionContext` (`agent-run-config.ts:15`); system-owned skipped (V17) |
| AR-005 | Open (Medium) | Resolved | SR-007 | `SwitchProposals` calls `choose`; history pick via `fallbackLaunch` |
| AR-006 | Open (Medium) | Resolved | SR-007 | Dependency table; ports; no new direct pair against the ARCH-REV-001 graph |
| AR-007 | Open (Medium) | Open (Medium), partly resolved | SR-007 | Interfaces written. Remaining: memory folder, agent and application-owned test for a run that is not active (`turn-failure-claims.ts:13-18`); `propose(event)` lacks name and description; the recorder's `agentDefinitionId` without a proposal |
| AR-008 | Open (Medium) | Resolved | SR-007 | Types gain `llmConfig`; validation input per case (H-06) |
| AR-009 | Open (Medium) | Resolved | SR-007 | One writer; `accepted` deep-equal; null without a proposal; allow-list (H-07) |
| AR-010 | Open (Medium) | Open (Low) | SR-007 | The file table is present; `server-settings-service.ts` and `serverSettingDescriptions.ts` (en, zh-CN) are missing |
| AR-011 | Open (Medium) | Resolved | SR-007 | Web and knowledge removals listed; `configureFallbackLaunch` kept with reason |
| AR-012 | Open (Low) | Resolved | SR-007 | Health assessment present |
| AR-013 | Open (Low) | Resolved | SR-007 | V19–V21 placed; examples added |

- New or remaining finding IDs:
  - Medium: AR-002, AR-007.
  - Low: AR-010, AR-014 (new: no port row for the listener's run-kind test).
- Material classification changes: none.
- Score change and the resolved or new findings behind it:
  - Overall 8.5 → 9.5.
  - Categories 1, 2, 5 and 10: 8 → 10.
  - Category 6: 8 → 9.5 (AR-014).
  - Category 9: 8 → 9.5 (AR-010 Low).
  - Categories 7 and 11 stay at 8 (AR-007, AR-002).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - The GraphQL process binding should throw when it is missing (code review).
  - autobyteus-314 should follow 771.
  - 844 depends on the AR-007 changes.

- Addendum, same round (SR-008, names only, DEC-015):
  - No old names remain in the contract, design or requirements.
  - The renames reach `agent-tools/agent-runtimes/register-agent-runtimes-tools.ts` (added to AR-010, Low) and `agent-work-journal/rendering/platform/discovery-tool-converters.ts` (new AR-015, Medium, category 10). Neither is in the file table.
  - Score 9.5 → 9.4; category 10: 10 → 8.

### ARCH-REV-003 — Round 3: round-2 findings resolved; the delegation card's agent contract remains

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 3. SR-009 answers ARCH-REV-002. SR-010 (the delegation card, DEC-016) and SR-011 (`availableAgentRuntimes`, DEC-017) were added during the round. The round was paused once at the Solution Designer's request; my early notes were folded into SR-010.
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-architecture-review.md`, AR-002, AR-007, AR-010, AR-014, AR-015.
- Relevant solution revision IDs: `SR-009`, `SR-010`, `SR-011`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (Design Impact)
- What changed in the review result:
  - All round-2 findings are resolved.
  - UC-007 and DEC-017 were reviewed; the peer contract and the held delegation are sound.
  - New module edges were checked: no new direct pair.
  - Two Medium gaps were found in what the delegating agent receives.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-002 | Open (Medium) | Resolved | SR-009, SR-010 | `deadlineAt = ts + 35 s` passed through `choose`; `ASKING` until `ts + 40 s`; both from the same latest failure record; picker re-reads on `errorKind`; contract figures match |
| AR-007 | Open (Medium) | Resolved | SR-009, SR-010 | `RunFailureFacts` with the continuation's folder rule (`failed-turn-continuation-composition.ts:28-32`); app Team member passes its Team root (`application-run-binding-continuation-service.ts:52`); `propose(event, agent)` |
| AR-010 | Open (Low) | Resolved | SR-009 | Settings service, descriptions and register file in the table |
| AR-014 | Open (Low) | Resolved | SR-009 | `describeRun.runKind` port row |
| AR-015 | Open (Medium) | Resolved | SR-009 | New converter; old ones kept as trace readers (rule 7) |

- New or remaining finding IDs:
  - AR-016 (Medium, category 11): the notice into a delegating run that is not active.
  - AR-017 (Medium, category 2): the `delegate_task` waiting result's shape.
  - AR-018 (Low, category 11): writing.
- Material classification changes: none.
- Score change and the resolved or new findings behind it:
  - Overall 9.4 → 9.6.
  - Categories 6, 7, 9 and 10 → 10.
  - Category 2: 10 → 8 (AR-017).
  - Category 11 stays at 8 (AR-016 replaces AR-002).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - W4 needs an in-process claim (code review).
  - W7's non-idempotent start is stated, not hidden.

### ARCH-REV-004 — Round 4: the agent contract fixed; the notice's delivery port remains

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 4. SR-012 answers ARCH-REV-003, and adds the founder-requested consistency check.
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-016, AR-017, AR-018.
- Relevant solution revision IDs: `SR-012`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (Design Impact)
- What changed in the review result: AR-016, AR-017 and AR-018 were verified. A new dependency check was made on `DelegationNotices`' delivery path.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-016 | Open (Medium) | Resolved (rule decided) | SR-012 | Delivered as a message wakes a run (restorability, restore, `postNotice`); "undelivered" kept on the card; W1 walked with the run stopped. Its dependency path is AR-019 |
| AR-017 | Open (Medium) | Resolved | SR-012 | Third `TaskDelegationOutcome` variant; serialized `{delegated:false, pending_start_id, node, message}` with an example; serializer, description and journal converter in the file table |
| AR-018 | Open (Low) | Resolved | SR-012 | Header SR-012; `AvailableAgentRuntimesRequest/Answer`; W11/W12 placed; UC-008; FU-001 marked folded |

- New or remaining finding IDs:
  - AR-019 (Medium, category 6): `agentInputTargetOf` is in `compositions/`, so the import would add a new `agent-collaboration ↔ compositions` pair; `receiverRoot` and `agentInputTargetOf` take different root types; there is no dependency row.
  - AR-020 (Low, category 11): stale lines.
- Material classification changes: none.
- Score change and the resolved or new findings behind it:
  - Overall 9.6 → 9.8.
  - Category 2: 8 → 10.
  - Category 11: 8 → 9.5.
  - Category 6: 10 → 8 (AR-019).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: W7's non-idempotent start (stated).

### ARCH-REV-005 — Round 5: the notice ports fixed; the Org root kind remains

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 5. SR-013 answers ARCH-REV-004.
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-019, AR-020.
- Relevant solution revision IDs: `SR-013`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (Design Impact)
- What changed in the review result: AR-019 and AR-020 were verified. The composed `noticeTargetOf` was checked per root kind.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-019 | Open (Medium) | Resolved | SR-013 | Ports `restorability`, `noticeTargetOf` declared in agent-collaboration; composed in `compositions/`; `agent-collaboration → compositions` forbidden (0 edges) |
| AR-020 | Open (Low) | Resolved | SR-013 | § Lifecycle "Created" describes the pending variant; the J-06 dependency row is removed |

- New or remaining finding IDs:
  - AR-021 (Medium, category 11): the Org root kind in `noticeTargetOf` (`ResolvedRoot` `agent_org` versus `agentInputTargetOf`; `unitRootOf`). It stems from my AR-019 wording.
  - AR-022 (Low, category 1): the J-06 evidence row misstates the code.
- Material classification changes: none.
- Score change and the resolved or new findings behind it:
  - Overall 9.8 → 9.8.
  - Category 6: 8 → 10.
  - Category 11: 9.5 → 8 (AR-021).
  - Category 1: 10 → 9.5 (AR-022).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: W7 (stated).

### ARCH-REV-006 — Round 6: Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 6. SR-014 answers ARCH-REV-005.
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-021, AR-022.
- Relevant solution revision IDs: `SR-014`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result: AR-021 and AR-022 were verified against the code. All categories are at 10.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-021 | Open (Medium) | Resolved | SR-014 | `noticeTargetOf` per root kind; Org via `unitRootOf(agentRunId, {restore: true})` (`live-agent-org-container.ts:106`) → `agentInputTargetOf`; W1-Org; dependency row names both paths |
| AR-022 | Open (Low) | Resolved | SR-014 | J-06 now says the files send notices to the peer node, and nothing relies on them |

- New or remaining finding IDs: none.
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it: overall 9.8 → 10. Category 11: 8 → 10. Category 1: 9.5 → 10.
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty: see the report's Residual Risks (planned-graph checks, W4 claim, W7, timing tests, 314 and 844).

### ARCH-REV-007 — Round 7 (delta): SR-015, the other node's auto-approve

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 7. The Solution Designer asked for a re-check of SR-015 (DEC-019) as a delta: design-spec § SR-015, contract § 2 and § 5.
- Triggering role, report path, and finding IDs: `/solution_designer`, `design-spec.md` § SR-015; no open findings before this round.
- Relevant solution revision IDs: `SR-015`
- Prior authoritative decision: `Pass` (ARCH-REV-006, at SR-014)
- Current authoritative decision: `Fail` (Design Impact), for the SR-015 delta only. SR-014's Pass stands.
- What changed in the review result:
  - DEC-019 was read, and contract § 2, rule 3 of § 5 and the § 5 table were checked.
  - The start's router path was traced in the code: `collaborator-launch-resolver.ts:151-180`, then `model-router.ts:152-168`. So was the usage-limit chooser (`fallback-chooser.ts:33-38,110-175`) and how the receiver maps the resolver's errors (`remote-delegation-receiver.ts:62-74`).
  - W13 was walked with a Team.

#### Prior Finding Resolution

None open before this round.

- New or remaining finding IDs:
  - AR-023 (Medium; categories 5, 6, 7, 11): the proposal at a start on B belongs to `CollaboratorLaunchResolver` step 3 (`DelegationRouting.route`), not to `FallbackChooser.choose` in the receiver. `DelegationRouting` gains `autoApprove`. With the `defaults_only` base and auto-approve off, the resolver routes once, does not apply, and throws an error carrying the suggestions. The receiver maps that error to `AGENT_NEEDS_LAUNCH`.
  - AR-024 (Low; category 2): the contract § 5 "Start" row should say "this node".
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 10 → 9.3.
  - Category 5: 10 → 8. Category 6: 10 → 9. Category 7: 10 → 8. Category 11: 10 → 8. Category 2: 10 → 9.5.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: the implementation engineer has started (`fallback-chooser.ts` already takes `deadlineAt`). Work outside DEC-019 is unaffected.

### ARCH-REV-008 — Round 8 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 8. SR-016 answers ARCH-REV-007 (`handoff-architecture-review.md`, "Round SR-016").
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-023, AR-024.
- Relevant solution revision IDs: `SR-016`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result:
  - § SR-016 was checked against the code. The team starter maps no resolver error (`remote-team-run-starter.ts:8-50`; the receiver resolves first). `PROCESS_FALLBACK_LAUNCH` is wired into the resolver (`collaborator-definition-catalog.ts:45-50`). `RouterChoice` has `llmConfig` and `reason`.
  - W13…W18 were walked.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-023 | Open (Medium) | Resolved | SR-016 | The resolver's step 3 is the one owner. `DelegationRouting.autoApprove` comes from `openDelegation`'s single mode read. One request, not applied. `CollaboratorNeedsLaunchError` → the receiver → `AGENT_NEEDS_LAUNCH`. `inherited` ignores it. Dependency rows: no new edge; receiver → `choose`/mode: none |
| AR-024 | Open (Low) | Resolved | SR-016 | Contract § 5 line 77: "on this node … on another node see 'Not configured'" |

- New or remaining finding IDs: none.
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 9.3 → 10.
  - Categories 5, 7 and 11: 8 → 10. Category 6: 9 → 10. Category 2: 9.5 → 10.
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty:
  - The receiver's branch order.
  - Removing any SR-015 receiver code already written.
  - W18 is open with the founder.

### ARCH-REV-009 — Round 9 (delta): SR-018, integration with 844

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 9. SR-018 (`handoff-architecture-review.md`, "Round SR-018"): 844 merged into `origin/personal` (`9498dbb4fc`) first.
- Triggering role, report path, and finding IDs: `/solution_designer`, `design-spec.md` § SR-018; no open findings before.
- Relevant solution revision IDs: `SR-018` (SR-017 noted: contract text and requirements only)
- Prior authoritative decision: `Pass` (ARCH-REV-008)
- Current authoritative decision: `Fail` (Design Impact), for the SR-018 delta only.
- What changed in the review result:
  - `origin/personal` was fetched and 844's code read at the cited lines.
  - The roots (`authorizeConversation`), the switch paths, app-owned detection and the SDK picker were confirmed.
  - The standalone application host was found unaddressed.

#### Prior Finding Resolution

None open before this round.

- New or remaining finding IDs: AR-025 (Medium; categories 1, 9, 11). The standalone host's picker suggestion, recorder binding, `FallbackChooser` construction and files are not designed (`conversation-switch-sources-composition.ts:37-58`, `start-standalone-application-host.ts:315`).
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 10 → 9.6.
  - Category 1: 10 → 9. Category 9: 10 → 9. Category 11: 10 → 8.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty:
  - Under DEC-022, the app picker's whole list waits.
  - A late classification after the app picker opened is not refreshed (FU-002).

### ARCH-REV-010 — Round 10 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 10. SR-019 answers ARCH-REV-009 AR-025 and adds the founder's DEC-023 (the router's tools).
- Triggering role, report path, and finding IDs: `/solution_designer`, `handoff-architecture-review.md` "Round SR-019", AR-025.
- Relevant solution revision IDs: `SR-019`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result:
  - The two host bindings were checked against `FallbackChooser`'s dependencies (`fallback-chooser.ts:99-107`) and the Studio build order (`build-studio-server.ts:315,361`).
  - DEC-023 was checked against the bootstrapper's sync (`built-in-agent-bootstrapper.ts:94-113`), `autoExecuteTools` (`model-router-agent.ts:121`) and the existing `run_bash` tool name.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-025 | Open (Medium) | Resolved | SR-019 | `ConversationSwitchSources = {runtimes, proposals, switchRecorder}`. Studio binds the process `SwitchProposals.settledProposalFor` and `PersonSwitchRecorder`. Standalone binds a history pick at once, a no-op recorder, and a `FallbackChooser` with 771's dependencies. Both files are in the table. V31 |

- New or remaining finding IDs: AR-026 (Low; category 9): the recorder's read-time binding is not named in the file table (`switch-proposals-binding.ts` binds only `SwitchProposals`).
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 9.6 → 9.95.
  - Categories 1 and 11 → 10. Category 9: 9 → 9.5 (AR-026, Low).
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty: DEC-022's picker wait and late classification (FU-002); `run_bash` with auto-execute (the founder's decision).

### ARCH-REV-011 — Round 11 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 11. SR-020 (`handoff-architecture-review.md`, "Round SR-020"), the founder's DEC-024.
- Triggering role, report path, and finding IDs: `/solution_designer`; AR-026 open (Low).
- Relevant solution revision IDs: `SR-020`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result:
  - Checked `search_memory` (`memory-tool-contract.ts:4`), the semantic folder every run is told (`agent-semantic-memory.ts:6-8`), the router's agent.md (lines 26-32), and REQ-005/DEC-011 against naming the file in agent text.
  - No new code path, edge or stored data.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-026 | Open (Low) | Open (Low), for implementation | SR-020 does not touch it | Passed to implementation in ARCH-REV-010 |

- New or remaining finding IDs: AR-026 (Low).
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it: none (9.95; category 9 at 9.5).
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty: `search_memory` needs the node's memory index; V32 uses synthesized journals only.

### ARCH-REV-012 — Round 12 (delta): SR-021, the automatic switch's notice

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 12. SR-021 (`handoff-architecture-review.md`, "Round SR-021"), DEC-025.
- Triggering role, report path, and finding IDs: `/solution_designer`; AR-026 open (Low).
- Relevant solution revision IDs: `SR-021`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Fail` (Design Impact), for the SR-021 delta only.
- What changed in the review result:
  - The notice's path was traced from the listener: `inputRowEvents` (live) → autobyteus-ts `MemoryIngestInputProcessor.appendRawTrace` (native trace) and the external-runtime memory writer → the replay transformer → the web protocol, handler and segment.
  - The metadata is dropped at the live event and at both trace writers.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-026 | Open (Low) | Open (Low), for implementation | SR-021 does not touch it | — |

- New or remaining finding IDs: AR-027 (Medium; categories 2, 3, 8, 9, 11). The notice facts' path, the stored trace field (in two writers), and the choice between a generic tag and a runtime-switch-specific shape are left to implementation.
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 9.95 → 9.45.
  - Category 2: 10 → 9. Category 3: 10 → 8. Category 8: 10 → 9. Category 9: 9.5 → 9. Category 11: 10 → 9.
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: none beyond the open findings.

### ARCH-REV-013 — Round 13 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 13. SR-022 (`handoff-architecture-review.md`, "Round SR-022") answers ARCH-REV-012.
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-027; AR-026 open (Low).
- Relevant solution revision IDs: `SR-022`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`
- What changed in the review result:
  - Every hop of § SR-022's spine was checked at its cited line; each sits beside `preface`.
  - Replay re-emits the live payload (`history-run-events.ts:88`).
  - The frame's strict contract schema was found (AR-028).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-027 | Open (Medium) | Resolved | SR-022 | Opaque `details` on the generic tag (autobyteus-ts stays generic). The spine runs writer → live → native trace → external trace → replay → web, with file and line for each hop. Persisted transition: an optional trace field, older traces show as today, no migration. V33 and V35 are walked for native and Codex |
| AR-026 | Open (Low) | Open (Low), for implementation | — | — |

- New or remaining finding IDs: AR-028 (Low; category 2): the `.strict()` `SYSTEM_TASK_NOTIFICATION` schema in `autobyteus-agent-presentation-contracts` needs `details`, and is missing from the table. AR-026 (Low).
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 9.45 → 9.91.
  - Categories 3, 8 and 11 → 10. Category 2: 9 → 9.5 (AR-028). Category 9: 9 → 9.5 (AR-026).
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty: none beyond the two Lows.

### ARCH-REV-014 — Round 14 (delta): SR-025, the router learns by itself and has no time limit

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 14. SR-025 (`handoff-architecture-review.md`, "Round SR-025"), DEC-027 and DEC-028, with the founder's step-1 wording addition sent during the review.
- Triggering role, report path, and finding IDs: `/solution_designer`; AR-026 and AR-028 open (Low).
- Relevant solution revision IDs: `SR-025` (SR-023, SR-024: wording and requirements only)
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Fail` (Design Impact), for the SR-025 delta only.
- What changed in the review result:
  - `carry` and `send` (`model-router.ts:225-301`) were read. The turn-end failure already exists, and only the timers go.
  - The Codex tool-call bound (`codex-agent-tools-mcp-materializer.ts:18,44`) is client-side; no cancel reaches the server.
  - The peer start bound's documented nesting (`peer-client.ts:66-72`) was checked.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-026 | Open (Low) | Open (Low), for implementation | — | — |
| AR-028 | Open (Low) | Open (Low), for implementation | — | — |

- New or remaining finding IDs:
  - AR-029 (Medium; categories 3, 11): the start's server-side wait has no end tied to its caller. Same node: the copy starts after the tool call timed out. Other node: A's bound equals the tool-call bound, and B can start after A gave up.
  - AR-030 (Low; category 2): a dropped queued request settles its `asking` line.
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 9.91 → 9.64.
  - Category 3: 10 → 9. Category 11: 10 → 8. Category 2 stays at 9.5 (AR-028, AR-030).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a router turn that never ends holds the queue until the person stops it (the founder's DEC-028).

### ARCH-REV-015 — Round 15 (delta): SR-026; the user's configurable time limit

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 15. SR-026 answers ARCH-REV-014. During the review the user said in my session: "Let's make the router still have time limit like 3 minutes" (sent to the Solution Designer before this round's result), then "Just make it longer because earlier but needs time to learn, and make the time able to be configured".
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-029, AR-030.
- Relevant solution revision IDs: `SR-026`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (Requirement Gap + Design Impact)

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-029 | Open (Medium) | Resolved (mechanism) | SR-026 | Option (a): `agentToolsCallBoundOf` (materializers read it), `routingEndsAt` then rule 4, `answerWithinMs` nested, older peers as today. Its unknown row is AR-032 |
| AR-030 | Open (Low) | Resolved | SR-026 | A dropped request settles failed, so the `ready` line is written |
| AR-026, AR-028 | Open (Low) | Open (Low), for implementation | — | — |

- New or remaining finding IDs:
  - AR-031 (Requirement Gap; categories 1, 11): the user's time limit (longer than 3 minutes, configurable) replaces DEC-028 and is not recorded.
  - AR-032 (Medium; categories 3, 11): `START_MARGIN_MS` (120 s) exceeds the unknown bound (50 s), so the derived bounds go negative; B subtracts the margin twice.
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 9.64 → 9.45.
  - Category 1: 10 → 8. Category 3 stays at 9 (AR-032 replaces AR-029). Category 11 stays at 8. Category 2 stays at 9.5 (AR-030 resolved, AR-028 open).
- Recommended recipient: `/solution_designer`

### ARCH-REV-016 — Round 16 (delta): SR-027, the 3-minute limit

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 16. SR-027 (DEC-029) replaced SR-026 while ARCH-REV-015 was being written, so ARCH-REV-015 was recorded and not sent. The user's later decision in my session: "Just make it longer because earlier but needs time to learn, and make the time able to be configured".
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-029, AR-030; AR-031, AR-032 from ARCH-REV-015.
- Relevant solution revision IDs: `SR-027` (SR-026 withdrawn)
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (Requirement Gap + Design Impact)

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-029 | Open (Medium) | Resolved | SR-027 | 180 < 200 < 3600 (`peer-client.ts:72`, Codex `:18`, Claude `:13`); the layers apply after the time |
| AR-030 | Open (Low) | Moot | SR-027 | No stored `asking` line |
| AR-031 | Open (Requirement Gap) | Open | SR-027 records "like 3 minutes" | The user's later decision: longer and configurable |
| AR-032 | Open (Medium) | Moot (returns under AR-031 if the start bound becomes derived) | SR-026 withdrawn | — |
| AR-026, AR-028 | Open (Low) | Open (Low), for implementation | — | — |

- New or remaining finding IDs: AR-031 (Requirement Gap); AR-033 (Medium; categories 3, 11): studying after answering holds the queue (`model-router.ts:255-257`), so close requests lose their window.
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it: 9.45 (unchanged). Category 3: 9 (AR-033). Category 11: 8 (AR-031, AR-033). Category 1: 8 (AR-031).
- Recommended recipient: `/solution_designer`

### ARCH-REV-017 — Round 17 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 17. SR-028 (`handoff-architecture-review.md`, "Round SR-028"), DEC-030.
- Triggering role, report path, and finding IDs: `/solution_designer`, AR-031, AR-033.
- Relevant solution revision IDs: `SR-028`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-031 | Open (Requirement Gap) | Resolved | SR-028, DEC-030 | The user's words are verbatim. The setting has a default of 10 and a range of 1–30, covers every request, and applies to new requests only (`askUntil`). `callBoundOf` with the margins subtracted once and the floor. The maximum is under 3600 s − start |
| AR-033 | Open (Medium) | Resolved | SR-028 | The line is dropped; "Answer within N minutes"; V37'' and V37''' walked |
| AR-026, AR-028 | Open (Low) | Open (Low), for implementation | — | — |

- New or remaining finding IDs: AR-034 (Low; category 2): the opened proposal line's shape (`askUntil`) is not stated.
- Material classification changes: none (`Large` / `High`).
- Score change and the resolved or new findings behind it:
  - Overall 9.45 → 9.91.
  - Categories 1, 3 and 11 → 10. Category 2 stays at 9.5 (AR-028, AR-034). Category 9 at 9.5 (AR-026).
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty: A's HTTP bound equals the tool-call bound (a suggestion); the queue under long limits (V37''').

### ARCH-REV-018 — Round 18 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 18. SR-029 (`handoff-architecture-review.md`, "Round SR-029"), from code review CRR-016's caveats.
- Relevant solution revision IDs: `SR-029`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result:
  - The 60 s cap on `settledProposalFor` (DEC-031) and the startup repair (one result per open line, never twice, before the listener) were checked.
  - V50 and V51 were walked.
- New or remaining finding IDs: none new. AR-026, AR-028 and AR-034 (Low) are with implementation.
- Material classification changes: none (`Large` / `High`).
- Score change: none (9.91).
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty:
  - The repair reads the node's runtimes at startup. A suggestion: compute the history pick at read time instead.
  - DEC-031's interim pick in the app (FU-002).

### ARCH-REV-019 — Round 19 (delta): SR-030, the router finds what can run itself

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 19. SR-030 (`handoff-architecture-review.md`, "Round SR-030"), DEC-032.
- Relevant solution revision IDs: `SR-030`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Fail` (Design Impact), for the SR-030 delta only.
- What changed in the review result: the tool's report (`available-agent-runtimes-service.ts:118-133`) and the check's rule (`fallback-chooser.ts:49-57`, `PROCESS_RUNTIME_EXHAUSTION`) were compared.
- New or remaining finding IDs: AR-035 (Medium; categories 5, 7, 11): the tool's report omits the exhaustion memory the check applies. AR-026, AR-028 and AR-034 (Low) are with implementation.
- Material classification changes: none (`Large` / `High`).
- Score change: 9.91 → 9.64. Categories 5, 7 and 11: 10 → 9.
- Recommended recipient: `/solution_designer`

### ARCH-REV-020 — Round 20 (delta): SR-031, the report shows the exhaustion memory

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 20. SR-031 (`handoff-architecture-review.md`, "Round SR-031") answers AR-035.
- Relevant solution revision IDs: `SR-031`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail` (Design Impact)

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-035 | Open (Medium) | Resolved in intent; its carrier is AR-036 | SR-031 | The router sees the memory; a structural port, no cycle (`launch-usability-check.ts:7`) |

- New or remaining finding IDs: AR-036 (Medium; categories 2, 5, 11). The memory goes into the shared `blocked` field, which changes R-16's usage-limit classification (`run-events-composition.ts:73-77`) and the explicit-choice check (`runtime-choice-check.ts:66-68`; autobyteus-675 W5). AR-026, AR-028 and AR-034 (Low) are with implementation.
- Material classification changes: none (`Large` / `High`).
- Score change: 9.64 → 9.68. Category 7: 9 → 10. Category 2: 9.5 → 9. Categories 5 and 11 stay at 9.
- Recommended recipient: `/solution_designer`

### ARCH-REV-021 — Round 21 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 21. SR-032 (`handoff-architecture-review.md`, "Round SR-032") answers AR-036.
- Relevant solution revision IDs: `SR-032`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Pass`

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-035 | Resolved in intent | Resolved | SR-031, SR-032 | The router sees `exhausted` through the structural port; no cycle |
| AR-036 | Open (Medium) | Resolved | SR-032 | `blocked` stays the reader's. `exhausted?: {until}` is new. R-16, the explicit-choice check and the web read `blocked` only, by stated decision. `usableRuntimesNow` applies both. Older peers ignore the field (no strict shape). V52'', V54 and V55 |

- New or remaining finding IDs: AR-037 (Low; category 9): the tool's description (`list-available-agent-runtimes-contract.ts:13`) needs `exhausted`. AR-026, AR-028 and AR-034 (Low) are with implementation.
- Material classification changes: none (`Large` / `High`).
- Score change: 9.68 → 9.91. Categories 5 and 11 → 10. Category 2 → 9.5.
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.

### ARCH-REV-022 — Round 22 (delta): Pass

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/router-pick-at-usage-limit/tickets/in-progress/router-pick-at-usage-limit/design-review-report.md`
- Review round and trigger: round 22. SR-034 (`handoff-architecture-review.md`, "Round SR-034"), the founder's DEC-034.
- Relevant solution revision IDs: `SR-034`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result: the skill delivery path was verified with no code change, through the template `skills/`, the bootstrapper mirror, `copy-build-assets`, the catalog's `agents/*/skills/*`, and `CONFIGURED` with `skillNames`.
- New or remaining finding IDs: none new. AR-026, AR-028, AR-034 and AR-037 (Low) are with implementation.
- Material classification changes: none (`Large` / `High`).
- Score change: none (9.91).
- Recommended recipient: `/implementation_engineer`; informational to `/solution_designer`.
- Remaining risks or uncertainty:
  - The router's skills are visible to `ALL_INSTALLED` agents (stated).
  - The bootstrapper test needs the contracts package built.
