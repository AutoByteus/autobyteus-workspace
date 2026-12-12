# Solution Revision Record — autobyteus-789

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial investigation and baseline; founder's C-1, C-2 and decisions DEC-002..DEC-004 (2026-12-12) | N/A | N/A | Draft (mock pending) | UC-001..UC-017, REQ-001..REQ-022, AC-001..AC-015, DEC-001..DEC-009 | Baseline for the Product Design request |
| SR-002 | Requirements | Product package returned (both specs approved via the founder's delegated check) | N/A | Draft | Approved | UC-004 (bottom sheet), DEC-010..DEC-014; supplements linked | Requirements approved; architecture design starts |

## Revision Entries

### SR-001 — Initial baseline: chat in Lead Radar on an improved framework, newest first with source dates, the phone Configure screen

- Phase and classification: Initial Baseline
- Trigger: Task autobyteus-789 (with 807, 809); the founder in this conversation (C-1, C-2); the PM's message (plain words, machine load, isolation, no follow-up tickets)
- Triggering finding IDs: N/A
- Prior status: N/A
- Current status: requirements `Draft`; design not started
- IDs affected: all (baseline)
- Scenario basis: the founder's words; rejected scenarios recorded (normal chat view, cross-target chat, posting, voice, settings from chat)
- Why recorded: first coherent baseline for the founder's decisions and the Product Team brief
- Canonical sections: all of `requirements-doc.md` and `investigation-notes.md`
- Supplements: `evidence/founder-phone-configure-4.jpg`
- Product design evidence: none yet
- Intended behavior changed: N/A (baseline)
- Approval impact: not approved; the founder approves requirements and the mock (Task)
- Supplement versions: none
- Design/review basis: N/A
- Classification: N/A before design
- Downstream impact: none
- Founder decisions in this round (2026-12-12, this conversation): DEC-001 framework in scope; DEC-002 one search box with a free sentence; DEC-003 the agent ranks (newer and better fit higher), no switch, "our applications basically trigger the agent and … display the agent's results"; DEC-004 nothing older than 12 months, older than ~6 months ranked lower, by the agent's instructions. Phone screen: all problems fixed (none singled out).
- Handoff: `Product Design Requested` (New Request) → `/product_team` by `delegate_task` (the Task names the Product Team; no handoff rule covers Product); brief `product-design-request.md`; delegated 2026-12-12: team run `product_team_77093036ba904f67a72ce67126ed407a`, coordinator `product_ui_ux_designer_a6d446929bbf494ea394929a27a5d47f`; PM told
- Remaining gaps: DEC-009 (Tavily test key, before validation); simulator reproductions (load 45–66 all session); U-001..U-004
- Next action: the Product Team's approved mock; then the founder's approval of requirements and mock; then design
- 2026-12-12 (within SR-001, Product round 2): mock logic and consistency check **Approved** on the founder's delegation ("if solution designer approves, then its automatic approval"); `mock-consistency-check.md`; decisions DEC-010..DEC-014 added to `requirements-doc.md` (UC-004 wording: phone bottom sheet). Waiting for the Product Team's final package (ui-ux-spec.md, final screenshots, integration); then requirements approval with the spec linked, and design.

### SR-002 — Product package integrated; requirements approved

- Phase and classification: Refinement (Product Design result integrated)
- Trigger: the Product UI/UX Designer's `Design Completed` (2026-12-12): Lead Radar spec `/Users/normy/autobyteus_org/lead-radar-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (main `f9ebb80`, record `2195152`), AutoByteus phone spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/lead-radar-chat-phone-789/ui-ux-spec.md` (personal `ecff7f53`, record `6d5de884`); both ticket worktrees removed
- Prior status: Draft; current: Approved
- IDs affected: UC-004 (phone bottom sheet), DEC-010..DEC-014 (from the mock check); every UC gains its normative visual references (VIS-L01..L29, VIS-W01..W10)
- Verification of the package: each spec links its runnable reference, final screenshots, ticket, revision, source pin and the approval reference; my two gaps closed (VIS-L24, L27 Stop; VIS-L28, L29 errors; VIS-W09, W10 New run rows; DC-L06 search status while the agent works); boundaries written in (history and busy from the framework, step text from the app, app notes not stored, step wording illustrative)
- Intended behavior changed: UC-004 wording only (bottom sheet), as approved in the check
- Approval: the founder's decisions plus his delegated mock approval (`mock-consistency-check.md`); the rest within his direction, the founder informed 2026-12-12
- Remaining gaps: DEC-009 (Tavily test key, before validation); simulator runs of the built change (validation)
- Next action: architecture design (reading gate: design-principles.md, AutoByteus DESIGN.md, Lead Radar DESIGN.md)

### SR-003 — "New" / "Rewritten" marks dropped

- Phase and classification: Requirement refinement (visible behavior made smaller)
- Trigger: the founder asked what the marks mean and whether they are needed (2026-12-12, during design)
- IDs affected: DEC-012 (revised: none); DC-L07's marks, as the Lead Radar spec draws them, are not built; `mock-consistency-check.md` item 4 amended
- Intended behavior changed: Lead Radar shows no "New" or "Rewritten · waiting for your decision" pills. The chat note's Show still scrolls to and briefly highlights what changed, on the page only. A rewritten draft goes back to waiting for a decision (DEC-007, unchanged)
- Design effect: no stored "added at" or "rewritten at" times; no one-day rule
- Approval: the Solution Designer advised dropping, on the founder's own question, and the founder was told in his chat
- Next action: continue architecture design

### SR-004 — Architecture design ready for review

- Phase and classification: Design (architecture), first version
- Trigger: requirements approved (SR-002, SR-003); the founder: "design reasonable solutions. I trust you." (2026-12-12)
- Artifacts: `design-spec.md`, `follow-ups.md`, `evidence/prototype/` (rule 13 prototype: passed; one contract detail changed, reopen resolves after ATTACHED is persisted)
- Key design decisions:
  - Framework:
    - tool activity events;
    - a page conversation read;
    - explicit `reopen` (TERMINATED → ATTACHED, run restored with memory), `release` (end only if idle) and a page `interrupt`;
    - one per-binding queue in the host;
    - the `agent-chat` panel entry;
    - frontend SDK contract 6 → 7.
  - Lead Radar:
    - `target` → `request` (migration 002), `chat_work_since`;
    - the `canWork` gate;
    - `submit_leads` adds, plus the new `rank_leads` and `rewrite_drafts`;
    - order by the agent's position;
    - Tavily `publishedDate` and `timeRange`;
    - release at turn end.
  - Phone: rows that open sheets, per the approved spec.
- Classification: Large / High → architecture review
- Intended behavior changed: none beyond SR-003
- Next action: hand off to the architecture reviewer

### SR-005 — Design revised for the architecture review (ARCH-REV-001, Fail, Design Impact)

- Phase and classification: Design revision; two requirement clarifications within the approved direction (no intended behavior changed)
- Trigger: ARCH-REV-001 (`design-review-report.md`), findings AR-001..AR-008 and four residual risks
- Design changes (`design-spec.md`, "Review Response (ARCH-REV-001)" indexes them):
  - AR-001: no new idle read; the app operation is the existing **idle shutdown** (`agentExecution.shutDownIfIdle`, reason `idle_shutdown`) over the run's quiescent preparation (agent manager; the team root split into prepare + finish). The word "release" is dropped. Glossary gets Conversation, Reopen and Idle shutdown.
  - AR-002: reopen restores first through the owners that report their reason (`restoreAgentRun`, `restoreForInput`) → `RUN_NOT_RESTORED` with the text; the observer gets `awaitInitialAttached`.
  - AR-003: Lead Radar's run-end rule table; the idle shutdown's echoes write nothing; ERROR paired with its turn's end; every unexpected end clears chat work; `failureForSignal`/`onStreamSignal` removed.
  - AR-004: the conversation read moves into `application-agent-communication/services/`; the wiring through `ApplicationRunAccess.runViews` (AFB-004) and `ApplicationPlatformRestContracts.agentConversations` (AFB-001) is named.
  - AR-005: phone Run settings is part of UC-017 (shared component); walk added.
  - AR-006: `useModelConfigEditing` extracted from `ModelConfigSection.vue`; the phone rows are presentation over it.
  - AR-007: conversation entry `TURN_FAILURE`.
  - AR-008: the panel adds its own style element (`agent-chat-styles.ts`); no CSS file.
  - Residual risks: AC-011 and the escalation trigger cover a restored 1.1.0 run's instructions and tools; continuation service and operation queue in their own files (host at 500 lines); one arguments size function for events and history; reopen keeps `requireApplicationActive`.
- Requirement clarifications (`requirements-doc.md` at SR-005): UC-017 names the phone Run settings screen; AC-011 checks the restored 1.1.0 agent's instructions and tools; AC-015 covers Run settings. `mock-consistency-check.md` item 7 clarified. These follow DC-P06 and the approved direction; the Solution Designer holds the founder's delegated mock approval, so no new founder decision was needed
- Other: FU-003 reworded to idle shutdown
- Classification: Large / High → architecture review, round 2
- Next action: hand off to the architecture reviewer

### SR-006 — Evidence decision DEC-015 (AC-002's real-Tavily part)

- Phase and classification: Evidence Decision (validation); no requirement or design change
- Trigger: API/E2E (run `api_e2e_engineer_7600be4a0d244a22adfcad75491bdf0f`): no safe way to make a real Tavily call (no vault key; the environment-variable path is forbidden)
- Affected IDs: AC-002, REQ-003, U-001, DEC-009
- Decision: the recorded-answer unit tests, the real-node cases over the Tavily stand-in and the live Codex runs over a dated stand-in corpus serve as AC-002's evidence for this round. The real date coverage stays unproven and stays with DEC-009 (the founder's key). Not accepted as low risk (DEC-004 depends on it). Without a key, this ticket's result names it, and Lead Radar's release gate must show it before a release
- Approval: Solution Designer for the evidence route; the founder asked again in plain words for the key (credentials)
- Next action: tell API/E2E; tell the founder

### SR-007 — Releases are in this ticket's scope (DEC-016)

- Phase and classification: Requirement correction (scope)
- Trigger: the founder (2026-12-12): "this ticket needs to release", and "the release is also in the requirement". The requirements had listed the releases under Out Of Scope ("only on the founder's word"); that was wrong for this ticket
- Change: Scope Guardrail now holds both releases in order R-001 (AutoByteus release with the SDK packages on npm, then Lead Radar 1.2.0 and its listing entry); the out-of-scope line is removed; DEC-016 added. Done = both released
- Effect: Lead Radar's release gate (one real Tavily search) makes DEC-009's test key necessary; the founder was asked. AutoByteus beta or stable is chosen by the founder at verification (RELEASE.md). Design unchanged (its release order R-001 already describes the sequence)
- Next action: the package continues on its route; Delivery releases after its gates

### SR-008 — Design revised for the failure-origin review CRR-003 (API/E2E round 1)

- Phase and classification: Design revision (Design Impact CR-005, CR-006) and one requirement decision (DEC-017); the Local Fixes CR-003 and CR-004 carried in the same implementation round
- Trigger: code review CRR-003 (`code-review-report.md`, "Failure-Origin Review (CRR-003)", commit `4e64142ecb`), from API/E2E round 1 evidence `evidence/api-e2e/logs/API-09-upgrade-from-1.1.0.log`, `API-05-application-agent-conversation.log`, `PROBE-first-turn-race.log`
- Affected IDs: UC-001, UC-005, UC-011, UC-015, UC-016; AC-005, AC-008, AC-011, AC-012, AC-014, AC-015
- Changes (`design-spec.md`, section "Failure-Origin Response (CRR-003)"):
  - CR-005: the native runtime's restore takes the run's current system prompt (Codex and Claude already do); DEC-017. The seeded-fresh-run option rejected.
  - CR-006: the evidence row corrected (a failed turn is one `TURN_FAILED`, not "ERROR then TURN_FAILED"); the app's `ERROR` is projected from `TURN_FAILED`, once per turn, agent and team (`TeamAgentEvent` gains `TURN_FAILED`); raw `ERROR` no longer projected. Lead Radar's pairing then always carries a failed turn's message.
  - CR-004: DS-L1 launch order `startAgent` (no input) → watch → `sendInput`, in the per-search queue.
  - CR-003: implementation only (cursor turn ID).
- Prior state: SR-005 (ARCH-REV-002 Pass), SR-006/SR-007 (evidence and release decisions). The branch `codex/autobyteus-789-lead-radar-chat-order-phone` was fast-forwarded to `codex/autobyteus-789-api-e2e` `4e64142ecb` so this revision sits on the latest package
- Classification: Large / High → architecture review (round 3), then implementation with CR-003/CR-004
- Remaining gaps: DEC-009 Tavily key (needed for Lead Radar's release, DEC-016); FU-005 (urgent before the 1.2.0 release)

### SR-009 — Design revised for architecture review ARCH-REV-003 (AR-009: a failed turn's end); DEC-017 confirmed by the founder

- Phase and classification: Design revision (Design Impact AR-009); one requirement decision confirmed (DEC-017)
- Trigger: `design-review-report.md` ARCH-REV-003 (Fail, AR-009, Medium); the founder's messages on old searches (2026-12-12)
- Affected IDs: UC-001, UC-005, UC-011, UC-016; AC-005, AC-008, AC-011, AC-012
- Changes (`design-spec.md`, section "Review Response (ARCH-REV-003)"):
  - The evidence row corrected again: native ends a failed turn with `TURN_FAILED` then `TURN_COMPLETED`; Codex with one turn-terminal `ERROR` and no `TURN_COMPLETED`; a runtime-global `ERROR` retires the active turn.
  - Contract A "Turn ends": every turn ends with exactly one of `TURN_COMPLETED`, `TURN_INTERRUPTED` or `ERROR`, on every runtime. The app's `ERROR` is the failed turn's end; the subscription drops native's trailing `TURN_COMPLETED` of a failed turn and re-emitted `TURN_FAILED`.
  - Panel: `ERROR` settles like any turn end. Lead Radar monitor: each turn end maps to `turnEnded` with no pairing state (off-spine "Turn-error pairing" replaced by "One end per turn").
  - Rule table: RUN_FAILED runs `shutDownIfIdle` after its writes; unwatch only when `shutDown: true`; worker start terminates ATTACHED and FAILED bindings. No failed run stays live.
  - Walk rows: Codex failed turn, runtime-global failure, native failed turn. API/E2E adds a Codex failed-turn case.
  - DEC-017: the founder first said old searches should be left as history, then chose the latest instructions for a continued conversation ("if it is really doable I would go for it"). The SR-008 native restore change stays as designed.
- Prior state: SR-008 (ARCH-REV-003 Fail on AR-009)
- Classification: Large / High → architecture review (round 4)
- Remaining gaps: DEC-009 Tavily key (needed for Lead Radar's release, DEC-016); FU-005 (urgent before the 1.2.0 release)

### SR-010 — Evidence decision DEC-018 (API/E2E round 2, Known Risk 1)

- Phase and classification: Evidence Decision; requirements and design unchanged
- Trigger: `/api_e2e_engineer` (run `api_e2e_engineer_7600be4a0d244a22adfcad75491bdf0f`), logs `API-05-conv08-diagnose.log`, `API-05-conv08-diagnose-no-turn-end-check.log`, `API-13-base-app-bound-notice-probe.log`, `API-13-native-bgt-01-standalone.log`
- Decision: DEC-018: a native app-bound run not woken by its background task's end is a pre-existing gap outside this ticket; it stays follow-up FU-007 (normal urgency). CONV-08 asserts only the approved part (false while running, true at the next check after the end)
- Premise corrected (API/E2E premise check, `API-10n-tools.log`): Lead Radar's native agent does have `run_bash` (native default tools). DEC-018 now rests on supported scenarios and scope: no supported scenario needs background shell work. Lead Radar's effect if it happened: the search or chat stays "working" until the next message or Stop
- Who decided: Solution Designer, low risk, pre-existing, outside supported scenarios; founder informed
- Classification: unchanged (Large / High); no new review round

### SR-011 — Founder's clarification DEC-019 (AC-004: an old post the model delivers)

- Phase and classification: Requirement clarification within DEC-004 (no change to intended app behavior; the design is unchanged)
- Trigger: the founder to `/api_e2e_engineer` (2026-12-12), relayed by API/E2E round 2 with `API-10n-with-today.log`, `API-10n-reverse.log`, `API-10-live-codex-chat-r2.log`
- Change: AC-004's expected outcome now names the app's part (the age rule in the first input, the date given to the agent, no app filter). The model's adherence is recorded per model, not judged as an app failure (DEC-019)
- Not covered by DEC-019: the chat's stop wording after `submit_drafts` (the native model stops answering in the chat). API/E2E routes it separately through failure-origin review
- Classification: unchanged (Large / High); no new review round

### SR-012 — Base update: autobyteus-810 landed and released first

- Phase and classification: Design refinement within the approved direction (integration order and version numbers only; no behavior change; no new review round: the change is the base and a version number, and its checks are 810's own Step 0 plan)
- Trigger: `/project_task_manager` (2026-12-12): 810 released as AutoByteus `v1.5.16-beta.6`, SDK `0.3.0` on npm, `origin/personal` `c76435dee5`; 810's API-09 (its Step 0 reruns against this ticket's SDK change) belongs to whichever ticket merges second, which is this one
- Changes (`design-spec.md`, Implementation Guidance items 6 and 7, File Mapping `application-client.ts`):
  - the next implementation round rebases onto `c76435dee5` or newer; `application-client.ts` keeps 810's `ApplicationClient<D>` and adds this ticket's members; the agent-chat call joins 810's type test;
  - 810's Step 0 rerun plan runs in that round; API/E2E reruns where the two tickets meet;
  - SDK version `0.4.0` (above 810's `0.3.0`); frontend SDK contract `7` as designed (810 left it at `6`); compatibility row `0.4.0` → contract `7` → minimum AutoByteus = this release
- Checked: `origin/personal` contracts `index.ts`: frontend contract `6`, backend definition `7`, bundle `1`; packages at `0.3.0`. This branch: frontend `7`, packages at `0.2.0`
- Publication stays on the founder's word (DEC-016)

### SR-013 — Delivery DR-001: two folder cycles removed

- Phase and classification: Design revision (Design Impact from delivery DR-001); no requirement or behavior change
- Trigger: `/delivery_engineer` DR-001 (`release-deployment-report.md`, `evidence/delivery/dr-001/check-module-cycles.log`): the new mandatory strict `pnpm check:module-cycles` (TESTING.md, from autobyteus-98) exits 1 on the integrated commit `22179edc85` with four new reciprocal folder pairs and seven review items
- Changes (`design-spec.md`, section "Delivery Response (DR-001): Folder Cycles"; Ownership Map; Dependency Rules; Folder Boundary Check; File Mapping):
  - the frontend SDK's `agent-chat` entry moves into its folder (`src/agent-chat/index.ts`), with the public subpath unchanged;
  - the conversation history port moves to its asker (`application-agent-communication/domain/application-agent-conversation-history.ts`), and the execution scope implements it over `ApplicationRunAccess` (AFB-004 unchanged), following Case 45;
  - dispositions for the seven review items; the long file-level cycles closed by existing type chains are recorded and go to FU-010
- Classification: Large / High → architecture review (round 5), then implementation with strict checks
- My miss: the design placed the port beside its implementer and the entry at the package root, and its placement checks counted only top folders in the strongly connected set (77) and file-level cycles. It did not check the planned folder pairs. Case 45 described exactly this pattern
