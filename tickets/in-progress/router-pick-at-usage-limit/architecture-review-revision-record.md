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
