# Implementation Revision Record — autobyteus-771

## Revision Index

| Revision ID | Trigger | Findings | Classification | Related revisions | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture review round 8 | N/A | Initial Baseline | SR-014/015/016, ARCH-REV-006/007/008 | Ready for independent code review |
| IR-002 | Code review CRR-001 | CR-001–005 | Local Fix | SR-014–017, ARCH-REV-008, CRR-001 | Ready for targeted delta review |
| IR-003 | CRR-003 after API-REV-001 | CR-006 / F-771-01 | Local Fix | SR-017, ARCH-REV-008, CRR-003, API-REV-001 | Ready for targeted source review |
| IR-004 | CRR-005 after API-REV-002 | CR-007 / F-771-02 | Local Fix | SR-017, ARCH-REV-008, CRR-005, API-REV-002 | Ready for targeted source review |
| IR-005 | CRR-007 after API-REV-003 | CR-008 / F-771-03 | Local Fix | SR-016/017, ARCH-REV-008, CRR-007, API-REV-003 | Passed CRR-008 |
| IR-006 | Integration with 844 and founder decisions | AR-025, AR-026 | Design delta | SR-018–020, ARCH-REV-009–011, DEC-022–024 | Passed CRR-009 |
| IR-007 | Automatic switch visibility | AR-027, AR-028 | Design delta | SR-021–023, ARCH-REV-012/013, DEC-025 | Failed CRR-010 on CR-009 |
| IR-008 | Code review CRR-010 | CR-009 | Local Fix | SR-021–023, ARCH-REV-013, CRR-010 | CRR-012 closed CR-009; CR-010 still open |
| IR-009 | CRR-011/012 after API-REV-004 | CR-010 / F-771-04 | Local Fix on revised basis | SR-024, DEC-026, CRR-011/012, API-REV-004 | Passed CRR-013 |
| IR-010 | CRR-014 after API-REV-005 | CR-011 / F-771-05 | Local Fix | SR-024, DEC-026, CRR-014, API-REV-005 | Pass CRR-015 |
| IR-011 | ARCH-REV-017 | AR-031–034; AR-026/028 previously resolved | Approved solution revision | SR-025 A/B, SR-027 structure, SR-028 DEC-030, CRR-015, API-REV-006 | Passed CRR-016 |
| IR-012 | ARCH-REV-018 | CRR-016 caveats (no open finding) | Approved solution revision | SR-029 DEC-031, CRR-016, API-REV-007 in progress | Pass CRR-017 |
| IR-013 | ARCH-REV-019–021 | AR-035/036 resolved, AR-037 | Approved solution revision | SR-030/031/032 DEC-032, CRR-017 | Pass CRR-018 |
| IR-014 | CRR-019 after API-REV-007 | CR-012/013, F-771-06 | Local Fix | DEC-026/027/032, SR-030/031/032, ARCH-REV-021 | Pass CRR-020 |
| IR-015 | CRR-021 after API-REV-008 | CR-012 reopened, F-771-07 | Local Fix | DEC-027/032/033, ARCH-REV-021 | Pass CRR-022 |
| IR-016 | CRR-023 after API-REV-009 | CR-014, F-771-08 | Local Fix | MR-09, W18, SR-028 | [Pass](code-review-report.md) [CRR-024](code-review-revision-record.md), CR-014 resolved |
| IR-017 | Solution Designer SR-033 after CRR-025 / API-REV-010 | CR-012 reopened, F-771-09 | Design Impact → instruction revision | DEC-026/027/032/033, ARCH-REV-021 | [Pass](code-review-report.md) [CRR-026](code-review-revision-record.md), CR-012 resolved in source |
| IR-018 | Solution Designer SR-034 and ARCH-REV-022 | DEC-034, FU-003 folded into 771 | Approved solution revision | DEC-033/034, CRR-026 | [Pass](code-review-report.md) [CRR-027](code-review-revision-record.md) |
| IR-019 | Solution Designer SR-034a after CRR-027 | Wording caveat, no finding | Approved instruction revision | DEC-033/034, ARCH-REV-022 | [Pass](code-review-report.md) [CRR-028](code-review-revision-record.md) |

## Revision Entries

### IR-001 — Model Router proposals and remote delegation cards

- Trigger: [design-review-report.md](design-review-report.md), ARCH-REV-008 Pass. Prior implementation and finding IDs: N/A. CRR, API-REV, DR: N/A.
- Initial Baseline for UC-001–008. Current authority: [implementation-handoff.md](implementation-handoff.md) and source 940936fd26..1f13cee44d. SR-016 owns peer step 3; SR-015 card, peer terms and records plus SR-014 remain.
- Unified router request and validated settings, usage-limit mode/proposal and switch records, peer listing, held remote start and notice, GraphQL and localized web UI with peer-only desktop and phone settings. Updated scoped server and web tests and module docs.
- IMP-03 pre-migration failures superseded for affected files by IMP-04 (536 pass). IMP-05 (90 pass), IMP-06–09 gates and observed rendering in handoff. No broad repeat of server suite or API/E2E claim.
- Large / High, next Code Review. Remaining: real multi-node, restart and cross-screen behavior, live and integrated validation. A peer start interrupted by restart is not idempotent.

### IR-002 — Delegated execution roots and one proposal policy

- Trigger: Code Reviewer [CRR-001](code-review-report.md), IR-001 failed. Classification Local Fix. Related SR-014/015/016, SR-017 contract clarification, ARCH-REV-008, CRR-001; API-REV/DR N/A.
- Current authority: [implementation-handoff.md](implementation-handoff.md), `bf47aa6014..88ee610ef6`. UC-001/002/003/005/006/007. Large / High confirmed; no changed behavior requirement.
- CR-001/005: activeContextStore uses the interaction binding's browse subject, not the enclosing workspace. Task agents own standalone roots and task Team members use their Team. Reject mismatched standalone roots. Added store target matrix and composition tests of Agent metadata, Team/Org locators, nonmembers and active vs stored ownership.
- CR-002: usageLimitAction in model-routing-settings, injected through the listener port and read by SwitchProposals. Composition projects the same active ownership to the listener and RunFailureFacts; inactive reads use stored metadata/tree.
- CR-003/004: runtime-switch-types owns PROPOSED_BY, ProposedBy and the guard used by the proposal/switch logs and peer refusal reader; collaborator suggestion imports the type. Moved the misplaced chooser comment.
- IMP-10–14 passed (151 server and 67 web; typechecks, targeted rendered binding and repo gates). No live transport verified. Next: targeted source review of CR-001–005, then independent executable validation.

### IR-003 — Explain incomplete explicit remote choices to the delegator

- Trigger: [CRR-003](code-review-report.md) failure-origin review, CR-006 High from [API-REV-001](api-e2e-execution-coverage-report.md) F-771-01. IR-002 passed CRR-002 on CR-001–005, but the omitted members were lost when serializing the peer refusal. Local Fix, UC-008/DEC-021 (SR-017 correction; ARCH-REV-008, DR N/A).
- Current result: `96872e5107..cddaee5128`, [handoff](implementation-handoff.md). RemoteDelegation.delegate uses the peer's needsLaunch list for an explicit-choice refusal, names each member and address, attributes the routing bypass to this choice and gives discovery and retry guidance. No pending record. Remote collaboration doc and tool-boundary regression including UC-007 no-choice control added.
- IMP-15 reproduced before and passed after. IMP-16 red/green, 45 passed; IMP-17 gates pass. No paired-node assertion claimed. Large / High confirmed; return to Code Reviewer for CR-006 then API/E2E.

### IR-004 — Enforce the router deadline during cold startup

- Trigger: [CRR-005](code-review-report.md) failure-origin review, CR-007 High from [API-REV-002](api-e2e-execution-coverage-report.md) F-771-02. CRR-004 passed IR-003; the subsequent cold-start test found a proposal arriving after the card stopped asking. Local Fix, UC-001/002/004/006/007, AR-002 V2/V22, SR-017 § 6, ARCH-REV-008, DR N/A.
- Current authority: [handoff](implementation-handoff.md), `4e6d6fa6aa..cb7ab28b17`. ModelRouter.carry arms the timer before ensureRun and races both startup waits and text preparation against settlement. It checks the absolute deadline and open session before enqueue or post. No late send; startup, busy, preparation and unanswered requests have distinct reasons. Queue ownership unchanged.
- Added delegation cold-start, pre-post restore, preparation and rejection cases. IMP-18 red/green (111 passed), IMP-19 wall-clock unit reproduced correct attribution with simulated tap, IMP-20 typecheck and repository gates pass. No live or paired-node validation claimed. Large / High, next targeted review CR-007 then API/E2E.

### IR-005 — Account for the new operations in the iOS demo build

- Trigger: [CRR-007](code-review-report.md) failure-origin review, CR-008 High from [API-REV-003](api-e2e-execution-coverage-report.md) F-771-03. IR-004 passed [CRR-006](code-review-revision-record.md) on CR-007. The source guard still found five uncovered operations. Local Fix, REQ-001 / UC-001/002/007/008, SR-016/017, ARCH-REV-008, DR N/A; separate integration design not part of this fix.
- Current authority: [handoff](implementation-handoff.md), `cf6e9c582d..cd1ba29615`. In autobyteus-web/demo/graphql/unreachable-operations.json list SetModelRoutingAutoApprove under settings and the four pending-start operations under a new demo-specific reason: no peers to trigger a launch card. Phone support on a real node is unchanged.
- IMP-21 red/green (8 passed; 282 operations, no gaps), IMP-22 compiled demo and copy passed (282), IMP-23 repository gates passed. No operation text changes or new runtime validation claims. Large / High, return to Code Reviewer for CR-008 then API/E2E.

### IR-006 — Application picker and switch attribution after 844; router tools and knowledge

- Prior: [CRR-008](code-review-revision-record.md) passed IR-005, CR-008 resolved. Trigger: [ARCH-REV-010/011](architecture-review-revision-record.md) after 844 landed first, [SR-018…020](design-spec.md), DEC-022…024. ARCH-REV-009 AR-025 resolved by separate host bindings; AR-026 addressed by late-bound recorder. API-REV-003 pre-integration; no new API finding or delivery rework (DR N/A).
- Current authority: [handoff](implementation-handoff.md), merge `3e086fe96e` of `9498dbb4fc` into `f5f6300786`, then `6ef24ec75f`. UC-006, REQ-003/004/006: model-routing, application-orchestration, application-platform and compositions now share the Studio picker/record identity; standalone keeps immediate history, no recorder writes. REQ-005: router template includes run_bash and search_memory, one semantic knowledge file, journal learning by request and confirmation. No platform reader. Merged continuation and shared picker keep both products' behavior.
- IMP-24…30: resolved three conflicts, 465 server cases including targeted cleanup and type fixes, 57 web and 20 SDK tests, typechecks at baseline, integrated repository gates and 282-operation compiled demo passed. Chrome picker fixture confirmed preselection, settings retention and edits. No provider or user journal access. SDK progress and late refresh remain FU-002. Large / High confirmed; independent review then API/E2E, V26–32 and affected merge paths.

### IR-007 — Explain each automatic switch to the person

- Prior: [CRR-009](code-review-revision-record.md) passed IR-006, including AR-026's read-time binding. Trigger: [ARCH-REV-013](architecture-review-revision-record.md) after [SR-021/022](design-spec.md) DEC-025; ARCH-REV-012 AR-027 resolved, AR-028 strict payload schema addressed. API-REV-004 covers earlier source; no new API finding, DR N/A.
- Current authority: [handoff](implementation-handoff.md), `9be06f04c3..cf5b095013`. UC-002/REQ-001, V33–36. The listener tags only the automatic usage-limit continue input. Both trace writers and the live and replay projections preserve opaque data. The web shows the switch facts in the notice and offers the original input under “Show the full message”. The strict schema and tracked dist accept an optional record. [SR-023](design-spec.md) clarified copy for the two node fallback paths, `6aeaec33ad` (en/zh-CN, segment test), no data change. Older history requires no migration. No SDK change (FU-002).
- IMP-31–39: native 18, contracts 30/40/12, 162 server, 49 web (31 rechecked for SR-023), 85 conversation-order checks. Type gates at baseline, project guards and ticket cycles passed. Inspected en/zh-CN rendered notices at desktop and phone widths and the original-message toggle in isolated Chrome. No full stack or phone-device claim. Large / High confirmed; targeted code review then API/E2E V33–36 on rebuilt packages. No merge or release.

### IR-008 — Share thinking-setting ownership in switch notices

- Trigger: [CRR-010](code-review-report.md), [revision](code-review-revision-record.md) failed IR-007 on CR-009 (Medium). CR-001–008 remain resolved. UC-002, DEC-025 V33, SR-021–023, ARCH-REV-013 unchanged. API-REV-004 F-771-04 (V32 consent) separate from this delta; no API trigger, DR N/A.
- Current authority: [handoff](implementation-handoff.md), `73fe9cd0d6..bfcb8c311a`. llmThinkingConfigAdapter exports a schema-free predicate from its provider keys. runtimeSwitchNotice uses it instead of a divergent list. The segment test exercises Claude's toggle plus effort and an unrelated service tier in en and zh-CN. No runtime or schema inquiry, no persistence change.
- IMP-40–42: reproduced the old string, then 63 tests passed; type gates at baseline, project guards and ticket cycles passed. Offline desktop/phone-width inspection of Nuxt-mounted rows confirmed grouped values, separate service tier and disclosure. Large / High confirmed. Ready for targeted re-review of CR-009, then API/E2E V33–36 on rebuilt hosts. No live journey claimed.

### IR-009 — Record and report journal-derived knowledge on request

- Prior: [CRR-012](code-review-revision-record.md) resolved CR-009, still Fail because CRR-011 CR-010 remained open. Trigger: [API-REV-004](api-e2e-execution-coverage-report.md) F-771-04 and [review basis change](code-review-report.md) after [SR-024](design-spec.md) DEC-026. The new decision replaces, rather than adds to, the original consent-precedence instruction. REQ-005 / V32. No new ARCH-REV (SR-020 / ARCH-REV-011 memory design retained); DR N/A.
- Current authority: [handoff](implementation-handoff.md), `d2b356e41d..f301806af8`. The built-in Model Router agent.md now instructs recording and explaining what was saved, with changes/removals by request. No ask-first step and no application reader. The shipped template test checks this and retains read-before-answer and tool expectations.
- IMP-43/44: previous template failed the revised expectation; 41 unit tests passed after. Prepared type gates and repository checks passed. No UI change. Large / High confirmed; targeted review then API/E2E's three guarded live V32 runs (UL-23 revised separately in 71cde03130), UL-16 and V33–36. Live compliance not inferred from template text.

### IR-010 — Read saved routing knowledge before choosing

- Prior: [CRR-013](code-review-revision-record.md) passed IR-009, CR-010 resolved. Trigger: [CRR-014](code-review-report.md) classified [API-REV-005 F-771-05](api-e2e-execution-coverage-report.md) as CR-011 High. Three guarded fresh readers proposed without reading. REQ-005 / V32, SR-024 DEC-026, original architecture ARCH-REV-011 / SR-020, no new architecture review or DR (N/A).
- Current authority: [handoff](implementation-handoff.md), `2387e93919..7f129d6645`. agent.md procedure now starts with the read, when to reuse and how to continue if absent. The generic runtime request reminds the router to read before choosing. No file named or read by the application. Template, delegation and switch notice guards updated.
- IMP-45/46: all three new assertions failed on the prior source, then 43 passed. Both type gates at baseline, project checks passed. Large / High confirmed. Targeted review then three new UL-23 V32 runs plus UL-16 on rebuilt hosts. No new live result claimed.

### IR-011 — Router-owned learning and configurable windows

- Prior: [CRR-015](code-review-revision-record.md) passed IR-010 and [API-REV-006](api-e2e-execution-coverage-report.md) confirmed its scoped live reader. Trigger: [ARCH-REV-014 through 017](architecture-review-revision-record.md), pass at 017; [SR-025 A/B, SR-027 timed structure and SR-028](design-spec.md) with the designer's corrections to ACP classification, caller margins and removal of historical counts. [DEC-027 and DEC-030](requirements-doc.md) supersede earlier history and fixed deadline decisions. AR-026/028 already in IR-006/007. No new code finding; DR N/A.
- [Current handoff](implementation-handoff.md), 2456b7a540..ec1471f43c. UC-001/002/004/006/007, REQ-005, V32, V37/39/42/43/45–49. In 3d50404ebb: built-in instructions learn on demand before answering; ModelRouter and runtime-request-text no longer read the agent's past. ModelRoutingSettings → server persistence, GraphQL and desktop selector. Failure-relative limit with stored opening record; skip a closed turn at dispatch. Caller budgets reach local admission and signed peer starts with transport/start margins and floor. In ec1471f43c, composition injects the caller bound into TaskDelegation, resolving the new execution/backends reciprocal pair found during self-check.
- IMP-47…50: unit, fake clock and peer boundaries, rendered Settings, operation generation and compiled demo, type gates and repository checks. Large / High confirmed. Independent source review next. Live autonomous learning, long wall-clock waits, paired versions and post-merge integration still require API/E2E or delivery checks. Not a release.

### IR-012 — Bound the application picker wait and close interrupted requests

- Prior: [CRR-016](code-review-revision-record.md) passed IR-011. [API-REV-007](api-e2e-execution-coverage-report.md) started on that revision. Trigger: [ARCH-REV-018](architecture-review-revision-record.md) pass on [SR-029](design-spec.md), [DEC-031](requirements-doc.md) and adopted read-time fallback. AR-026/028/034 handled by IR-006/007/011. No new code finding. DR N/A.
- [Current handoff](implementation-handoff.md), 7f01918057..cf52d36df1, UC-001/006. V50: SwitchProposals.settledProposalFor caps polling at read +60 s without changing the router deadline or the card. V51: buildStudioServer awaits startSwitching, which runs repairAfterRestart before subscription. ProposalLog identifies unanswered turns across rotations; a ready restart line omits proposal, so proposalFor computes history at read time. Explicit null remains definitive. No runtime read during repair.
- IMP-51/52: focused Vitest (41 passed), prepared typechecks and repository checks. Large / High retained. Review this delta, then verify V50/V51 on rebuilt Studio. FU-002: no refresh in an already-open SDK picker. No release or merge in this round.

### IR-013 — Router discovers availability and settings itself

- Prior: [CRR-017](code-review-revision-record.md) passed IR-012. Trigger: [ARCH-REV-019–021](architecture-review-revision-record.md) pass at 021 on [SR-030/031/032](design-spec.md), [DEC-032](requirements-doc.md). AR-035/036 addressed in design, AR-037 in tool text, AR-026/028/034 handled previously. No new code finding. DR N/A.
- [Current handoff](implementation-handoff.md), d9bebed3d7..3792f515e5. V52: ModelRouter sends only the need; no settings factory, no list in the notice. Template and tools instruct discovery. Optional report port and composition mark memory on each model, independently of reader blocks. V53: the proposal tool's session checks still enforce actual eligibility and settings; the refusal names a blocked launch and reset. V54/V55: keep provider evidence separate for late classification and explicit choices.
- IMP-53/54: 226 focused server tests, prepared type gates and repository checks. Large / High retained. Review the delta, then repeat request-dependent built-host checks, live tool use and paired reports. API-REV-007 began on IR-011, not this delta. No merge or release.

### IR-014 — Cold learning and focused settings discovery before proposing

- [CRR-018](code-review-revision-record.md) passed IR-013. [API-REV-007](api-e2e-execution-coverage-report.md) F-771-06 ([l81 and k83](evidence/API-04K7-discovery.log)) → [CRR-019](code-review-report.md) CR-012 High, CR-013 Medium. Local instruction fix under existing [DEC-026/027/032](requirements-doc.md) and [SR-030/031/032](design-spec.md), ARCH-REV-021. DR N/A.
- [Current handoff](implementation-handoff.md), ba527330e5..031f78f898, V37', V32/V52. The request lead and template now tell the same ordered procedure for both starts and switches. Missing or incomplete knowledge requires search, journal reading and recording before listing. The list omits settings; each chosen runtime must be read with its ID before giving settings. Tool instructions agree. No validation, data, API or UI contract change.
- IMP-55/56: three new checks red on prior production, then 73 focused tests green, both package type gates and repository checks. Large / High retained. Targeted review then UL-16 and three fresh guarded V32/V52 trials with synthesized journals on rebuilt hosts. No merge or release.

### IR-015 — Require search_memory next on a knowledge miss

- [CRR-020](code-review-revision-record.md) passed IR-014; [API-REV-008](api-e2e-execution-coverage-report.md) F-771-07 ([ls1/qs1](evidence/API-04S8-sonnet.log)) → [CRR-021](code-review-report.md) reopened CR-012 High, not CR-013. Local instruction fix; [DEC-027/032/033](requirements-doc.md), ARCH-REV-021, DR N/A.
- [Current handoff](implementation-handoff.md), 3bf583cf1d..6f565ebc55. Template and runtime-request-text require journal search, reading and recording before runtime discovery on missing/empty/incomplete knowledge. Step 1 and closing instructions agree. No code gate, newly supplied facts or changes to time and settings rules.
- IMP-57/58: three regression failures before the fix, then 39 passed; both type gates and repository checks. Large / High retained. Targeted review then UL-16, UL-23 × 3 and UL-31 on Sonnet 5.5. No merge or release.

### IR-016 — Isolate a stopped router from its successor

- [CRR-022](code-review-revision-record.md) passed IR-015. [API-REV-009](api-e2e-execution-coverage-report.md) F-771-08 ([MR-09 crash](evidence/API-01R9-recovery.log)) → [CRR-023](code-review-report.md) CR-014 High, Local Fix. SR-028, ARCH-REV-021, DR N/A. No change to W18 or C-05.
- [Current handoff](implementation-handoff.md), 1aa6a80e9f..69e2f9795e. ModelRouterAgent retires the old activation watcher before restore. ModelRouter, ModelRoutingSessions and model-routing-composition separate offline from disable/replacement so the posted turn keeps its reason without late cancellation of its successor.
- [IMP-59](evidence/IMP-59-router-recovery.log): both recovery cases failed on previous production then 198 passed. [IMP-60](evidence/IMP-60-gates.log): both type gates and repository checks. Large / High retained. Targeted review then built MR-09 alone and with MR-02, plus SR-028 cancellation checks. No live run, merge or release.

### IR-017 — Separate journal learning and recording

- [CRR-024](code-review-revision-record.md) passed IR-016. [API-REV-010](api-e2e-execution-coverage-report.md) confirmed crash recovery but found F-771-09 ([ls16](evidence/API-04R10-sonnet.log)). [CRR-025](code-review-report.md) reopened CR-012 High as Design Impact: the lesson was used, not saved. Solution Designer [SR-033](solution-revision-record.md) retained agent-owned learning and the existing acceptance. ARCH-REV-021 retained; no new architecture round, DR N/A.
- [Current handoff](implementation-handoff.md), 5fba9907eb..aec677fac3, UC-001/002, REQ-005, V32. Template agent.md and runtime-request-text now require a distinct file write after learning and before listing, including when no useful lesson was found. No platform enforcement or change to checkCold.
- [IMP-61](evidence/IMP-61-record-lessons.log): three wording guards failed on old production then 140 passed. [IMP-62](evidence/IMP-62-gates.log): both type gates and repository checks. Large / High retained. Targeted review then cold UL-16/31 on Sonnet 5.5; a further qualifying miss is a founder question. No live run, merge or release.

### IR-018 — Give each Model Router job a skill

- [CRR-026](code-review-revision-record.md) passed IR-017; [API-REV-011](api-e2e-execution-coverage-report.md) covers SR-033. Solution Designer [SR-034](solution-revision-record.md), DEC-034, [ARCH-REV-022](architecture-review-revision-record.md) passed, no new finding, DR N/A. Large / High retained.
- [Current handoff](implementation-handoff.md), fb78d01af3..e56006fa49. d5cf43c736 commits the designer's short template, two configured skills, runtime-request-text, template tests and UL-03/23 checks unchanged. e56006fa49 verifies both notice paths and an exact startup mirror through a second bootstrap. UC-001/002, V32, REQ-005. Catalog visibility to ALL_INSTALLED agents and Skills page as designed.
- [IMP-63](evidence/IMP-63-router-skills.log): contracts built, exact asset copy, 203 tests passed. [IMP-64](evidence/IMP-64-gates.log): both type gates and repository checks. Targeted review then built UL-03, cold UL-16/31 and UL-23 on Sonnet 5.5. No live run, merge or release.

### IR-019 — Allow skill loading before the knowledge read

- [CRR-027](code-review-revision-record.md) passed IR-018 with a step 1 caveat. [SR-034a](solution-revision-record.md) clarified it at the founder's direction. ARCH-REV-022 retained; triggering API-REV and DR N/A. Large / High retained.
- [Implementation handoff](implementation-handoff.md), 1a101029f7..2e8720396e. The answer-runtime-request skill still requires the knowledge read but no longer calls it the first tool call. Updated model-router-tools guard. V32 and REQ-005 unchanged.
- [IMP-65](evidence/IMP-65-skill-read.log): exact asset copy and 15 tests passed. [IMP-66](evidence/IMP-66-gates.log): both type gates and repository checks. Targeted review; API/E2E owns UL-16/31 and UL-23 on this wording. No live run, merge or release.
