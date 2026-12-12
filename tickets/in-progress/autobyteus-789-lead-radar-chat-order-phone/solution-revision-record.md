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
