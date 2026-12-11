# Solution Revision Record — autobyteus-774

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline; the founder's instruction to have the UI team design the page | N/A | N/A | Draft | UC-001..UC-013, REQ-001..REQ-009, DEC-001..DEC-008 | Product Design requested from `/product_team` |
| SR-002 | Requirements | Product Design Completed (Product UI/UX Designer, 2026-12-11) | DEC-011 | Draft | Ready for Approval | UC-001..UC-014, REQ-001..REQ-012, DEC-009..DEC-011 | UI/UX spec integrated; DEC-011 open |
| SR-003 | Requirements | Founder 2026-12-11: remove `supportedLaunchConfig` (confirmed after its history), remove the optional-team switch, simplify past unneeded app-slot design | DEC-011, DEC-012, DEC-013 | Ready for Approval | Ready for Approval (Product correction pending) | REQ-010, REQ-011, REQ-013, REQ-014, AC-013, AC-014, AC-016, Data Continuity | Product result correction requested |
| SR-004 | Requirements | Product Design Completed, Result Correction rounds 9–11 (design `personal` 6e65ef26, final commit 4196021b), confirmed by the founder | none | Ready for Approval | Approved (Solution Designer within the founder's direction, all user decisions answered by him) | UC-014, REQ-010..REQ-016, AC-013..AC-018, DEC-001, DEC-011..DEC-015, Scope, External Contracts | Architecture design starts |
| SR-005 | Design | Requirements approved (SR-004); architecture investigation AF-01..AF-19 | none | N/A (no design) | Design Ready; Large / High | UC-001..UC-014; REQ-001..REQ-016 (no requirement change) | Handed off per the handoff rules |
| SR-006 | Design | Architecture review ARCH-REV-001 Fail (Design Impact) | AR-001, AR-002, AR-003, AR-004 | Design Ready (reviewed: Fail) | Design Ready (revised); Large / High | UC-014; REQ-010, REQ-013, REQ-014, REQ-015 (no requirement change) | Returned to the architecture reviewer |
| SR-007 | Requirements | Founder 2026-12-11: "this ticket includes a release step by step okay it's very important" | DEC-016 | Approved (SR-004) | Approved (REQ-017 added) | REQ-017, AC-019, DEC-016, Non-Goals | Design unaffected; delivery gains the release |
| SR-008 | Design | Code review failure origin CRR-002 (CR-005, High) of API/E2E API-REV-001 (API-06) | CR-005 | Design Ready (implemented) | Design Ready (revised); Large / High | UC-014; REQ-013, REQ-014 (no requirement change) | Returned to the architecture reviewer |
| SR-009 | Design | Architecture review ARCH-REV-003 Fail (Design Impact) | AR-006, AR-007 | Design Ready (revised, SR-008) | Design Ready (revised); Large / High | UC-014; REQ-013 (no requirement change) | Returned to the architecture reviewer |

## Revision Entries

### SR-001 — Requirements baseline and UI design request

- Phase and classification: Initial Baseline
- Trigger: Project Task autobyteus-774 (PM, 2026-12-11); the founder, 2026-12-11: "Could you actually delegate to UI team to work on UI please".
- Prior status: N/A. Current: requirements Draft; design N/A.
- Affected IDs: all listed in the index.
- Why recorded: first coherent baseline, used for the Product Design request.
- Canonical sections: all of `requirements-doc.md`, `investigation-notes.md`.
- Supplements: `mock/` (non-normative sketch), `product-design-request.md` (brief).
- Intended behavior changed: N/A (baseline).
- Approval: none yet. DEC-001 (the page) needs the founder, through the Product Team's result; DEC-002..DEC-007 decided by the Solution Designer within the direction, to be shown to the founder with the result.
- Design/review basis: N/A.
- Applied route: `delegate_task` to `/product_team` (the founder named the team; no handoff rule for Product Design), 2026-12-11: delegated, team run `product_team_f504c392fb524f3098fee73f1e3162c2`, coordinator run `product_ui_ux_designer_314c3ee95c534a2d894b466a1f157c51`. No separate Task id (this work is part of autobyteus-774, which was delegated to me).
- Remaining gaps: the UI/UX result and the founder's confirmation.
- Next action: integrate the Product Team's confirmed result, approve the requirements, design the build.

### SR-001 addendum (2026-12-11, still Draft) — founder scope additions in review

- The founder, in my conversation: Info shows Version and Publisher from the signed list, no "Installed from" (DEC-009, DEC-010).
- The founder added UC-014 / REQ-010 / AC-013: the app Configure panel offers the model's settings (thinking). Evidence: Read only (editors render no `llmConfig` fields; server passes `llmConfig`). Sent to the Product UI/UX Designer for the review screens.
- Note for design: `ApplicationTeamLaunchProfileEditor.vue` is already 515 lines; adding fields there needs a split (lesson L12).
- 2026-12-11: Product consistency check of design commit 68042d99: Consistent, which by the founder's rule is his approval of the design (DEC-001). REQ-012 added from the design (Configure slot heading). Waiting for the Design Completed package.

### SR-002 — Product UI/UX result integrated

- Classification: Refinement (Product result).
- Trigger: Design Completed from the Product UI/UX Designer, 2026-12-11. Spec `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/applications-page-774/ui-ux-spec.md`, VIS-001..VIS-031, design repository `personal` 24d0703b, source pin f527ea0a18. Integration and cleanup completed by the Product Team.
- Verified: the spec links the runnable reference and the final screens; the spec, ticket record and handoff name the same repository, ticket, revision and source pin; the approval reference is the founder's rule plus my "Consistent" answer.
- Changes: requirements UI section filled; status Ready for Approval; supplement recorded; DEC-011 (optional-slot switch, the founder's question) Needs user.
- Product Task: none to close (the delegation was part of autobyteus-774 and returned no task_id).
- Next: the founder's answer on DEC-011, then approval and architecture design.

### SR-003 (2026-12-11) — Founder simplifications of the app Configure panel

- Trigger: the founder's questions on why `supportedLaunchConfig` exists and why a team has a green switch; his direction: "there's some design in the past which are not really needed and they should be simplified".
- Evidence: investigation-notes "History of `supportedLaunchConfig`"; every shipped/installed app lists one agent or team, of one kind, `required: true`, naming its own bundled one (Lead Radar, Brief Studio, Socratic Math Teacher, Computer Desk; Proofline lists none); no chooser since 732; design preview checked: the Review team's Model menu opens with all runtimes (no lock); the switch shows only for the design fixture's optional team.
- Changes: DEC-011 decided (remove the switch); DEC-012 confirmed; DEC-013 decided within the founder's direction (no "choose an agent", no other/shared team in place of the app's own, no either-kind entry); REQ-014 and AC-016 added; REQ-010, REQ-011, AC-013, AC-014 aligned; the stale locked-team-model text state removed; Data Continuity: an old saved other-team choice goes back to the app's own.
- Next: Product result correction (round 9 + REQ-014 + stale spec text); then requirements Approved and the architecture phase.
- Addendum (2026-12-11, review of design round 10): the founder asked the Solution Designer to review the designer's update until it passes (product-design-review-record.md). Round 10 removed the stale-team box assuming the node realigns; the node refuses today. DEC-014 / REQ-015 / AC-017 added: the node realigns saved member settings by member. Round 10 review: Fail (F-001 spec/VIS stale, F-002 REQ-015 line in the spec); sent to the Product UI/UX Designer.
- Addendum (2026-12-11, founder on the Configure panel): "just list the agent name, and that's it … it's redundant". DEC-015 / REQ-016 / AC-018: one name per agent or team, its own; the job-name (slot `name`) heading is gone (REQ-012 heading part superseded), also from readiness notices; old packages' slot name/description accepted and ignored. Sent to the Product UI/UX Designer as a further correction before the founder's confirmation.

### SR-004 (2026-12-11) — Requirements Approved

- Trigger: the Product UI/UX Designer's Design Completed (Result Correction), rounds 9–11; Solution Designer reviews: round 10 Fail then Pass (96f0edcf), round 11 Pass (6648a57b) (product-design-review-record.md); the founder's confirmation: "I think we're finally back to the one we're familiar with. You know, that's how we configure."
- Integrated: UI section points at the done ticket (VIS-001..VIS-032, design `personal` 6e65ef26, final 4196021b); mocked boundaries and the non-normative prototype job-name uses recorded; UC-014 rewritten to the approved behavior; Scope In adds the package-format entry and REQ-015 node behavior; Out of Scope adds FU-001 and published listing packages; External Contracts adds the frozen `application.json` entry.
- Approval: Solution Designer within the founder's direction; every Needs-user decision answered by the founder; Project Task re-read (no new comment). Baseline: UC-001..UC-014, REQ-001..REQ-016, AC-001..AC-018, DEC-001..DEC-015.
- Product delegation: description-only delegation returned no Task of its own; nothing to close.
- Next: architecture investigation and design-spec.md.

### SR-005 (2026-12-11) — Architecture design

- Trigger: approved requirements SR-004; the architecture reading gate passed (design-principles.md, DESIGN.md, design-examples Example 4, the design-spec template, data_migration_guideline.md).
- Evidence: investigation-notes, Architecture Investigation Findings AF-01..AF-19.
- Result: `design-spec.md` is Ready, task size `Large`, architectural risk `High`. Main decisions:
  - Entry contract cut to `{slotKey, defaultExecutionResourceRef (bundle)}`; the node ignores other entry keys, so installed packages such as Lead Radar keep working.
  - View gains `resourceName`; `selectedResourceBaseline`, the override's `executionResourceRef`, five issue codes and two REST routes are removed; PUT takes `{launchOverride}`.
  - `resource_ref_json` is ignored on read and written NULL (no migration).
  - Saved members are realigned on read and on save.
  - The web saves model settings together with their model, which settles the Product spec's open point about an app update changing the app's own model.
  - Page store `applicationsPageStore`.
  - `ENABLE_APPLICATIONS` is retired.
- Requirements: unchanged. No use case was added: UC-001..UC-014 cover every path walked.
- Follow-ups: FU-002 added (the app-backend resource listing and `shared` refs).
- Next: the handoff rules choose the route (Large / High).

### SR-006 (2026-12-11) — Design revision after ARCH-REV-001

- Trigger: architecture review ARCH-REV-001, Fail, Design Impact. Report: `design-review-report.md`.
- AR-001 (Medium):
  - The REST contract `ApplicationExecutionResourceRestContract` and the `executionResources` binding lose the two removed routes' entries.
  - The host-service `previewSelectedApplicationResource` is removed.
  - `application-execution-resource-ref.ts` is now a Remove.
  - AF-09's citation is corrected; AF-20 is added.
- AR-002 (Medium):
  - Web saving rules W1–W6 now cover the agent, team and member scopes. Model settings are saved with their model, values equal to the parent's read as following, and members follow team model changes.
  - Walks (a)–(c) are added.
  - The "normal runs pin" basis is corrected (AF-23).
  - `emptyModelLabel` is dropped: the node cannot produce the state (AF-21).
  - Visible behavior is unchanged from the approved spec.
- AR-003 (Low): `slotLetsUserChoose` is removed (AF-24), and the page → `nodeStore` edge is listed.
- AR-004 (Low): the reviewer's stored-row check is recorded (AF-22), with the note that member agent IDs stay stable across listing updates.
- Also adopted: the reviewer's suggestion to resolve each entry's resource once. The service resolves it and passes it to the builder, which no longer depends on the resolver.
- Project design cases: `docs/design-cases.md` Cases 46 and 47.
- Requirements: unchanged. Approval stays at SR-004.
- Addendum (2026-12-11): architecture re-review ARCH-REV-002 passed (9.95/10), and the reviewer handed off to `/implementation_engineer`. Low finding AR-005 is answered in the design spec with editorial corrections that make no design change: the standalone validator is the builder's second caller and resolves the resource itself; the service owns the `PACKAGE_RESOURCE_UNAVAILABLE` mapping; "two run-settings additions".
- Addendum (2026-12-11, PM notice about autobyteus-781, the phone): the design spec gains a documentation-only section, "Applications List Model" (the catalog, list and install records, their joins and the derived card states, and which reads are owner-only), so 781 can reuse it. No design or requirement change.
- Addendum (2026-12-11, FU-003): the implementation engineer reported an urgent follow-up, which was sent to the PM at once; the PM created autobyteus-783. QR-003 was added to the requirements: a verification constraint the PM set (probe nodes strip the inherited environment and use their own HOME; no probe against the founder's live nodes). It changes no product behavior, so the approval basis is unchanged.

### SR-007 (2026-12-11) — Release added to the ticket

- Trigger: the founder in conversation, 2026-12-11: "By the way this ticket includes a release step by step okay it's very important".
- Changes:
  - REQ-017, AC-019 and DEC-016 added.
  - The Non-Goals line "No release" becomes "No stable release". Release kind: an AutoByteus beta, then the application SDK packages at `0.2.0` on npm (this ticket changes the SDK contracts), each RELEASE.md step in order with its checks recorded.
- Approval: the release itself is the founder's own word. Its kind was decided by the Solution Designer under his standing delegation (global memory, 2026-12-09), and he was told in the conversation. A stable release stays his.
- Design impact: none; the release is a delivery step. Delivery reads REQ-017 from the requirements.

### SR-008 (2026-12-11) — Credential readiness for Antigravity and Grok (CRR-002 CR-005)

- Trigger: the code reviewer's failure-origin review CRR-002 (`code-review-report.md`) of API/E2E API-06. The whole server E2E (6 files, 12 tests) was refused with "Credential readiness is unsupported for model runtime 'antigravity_cli'".
- Cause (AF-25):
  - App launch readiness answers `unsupported` for Antigravity and Grok.
  - At base it reached only `required: true` entries. REQ-014 makes every entry count, and REQ-013 lets the owner choose any runtime, so every app on these runtimes would be refused even when signed in.
  - This is a design miss: SR-005 widened the set that the readiness check reaches without walking the check for each runtime newly reached.
- Decisions:
  - Option (a): read their sign-in through the one owner, `AgentRuntimeSignInReader`, which Settings › Agent Runtimes already uses. The authority `claude_process` generalizes to `runtime_sign_in` for Claude, Antigravity and Grok.
  - Option (b), "cannot tell does not block", is rejected: it would weaken a refusal the node can make correctly.
  - Scope: this ticket. The defect is in the readiness path this ticket changed, and REQ-013 relies on it (ticket-scope.md: not a prerequisite, since the fix is one adapter mapping in code this ticket already touches).
- Requirements: unchanged. The revision makes REQ-013 and AC-015 hold for every runtime, so there is no renewed approval.
- Fixture note for API/E2E: the scripted Antigravity must answer `agy models` as signed in under QR-003's clean HOME (the fake runtime's own behavior), not through a relaxed node check.
- Design case 48 is added to `docs/design-cases.md`.

### SR-009 (2026-12-11) — A signed-out runtime is reported as signed out (ARCH-REV-003)

- AR-006 (Medium): the validator checks availability first. For Antigravity, availability runs `agy models`, and a signed-out answer stops there as "unavailable": the notice says "install", and the SR-008 sign-in read is never reached (AF-26).
  - Fix: the validator maps `availability.signedOut` to `RUNTIME_AUTHENTICATION_UNAVAILABLE` with `SIGN_IN_REQUIRED`. This is the existing launch rule (`launch-usability-check.ts:222-228`) applied to apps.
  - The validator gets a file-mapping row and a unit test.
  - The walk rows are corrected to the validator's whole sequence.
  - Case 48's "Notice it by" is widened.
- AR-007 (Low): R-006 now counts the existing two `agy models` runs per check, plus startup prepare. Wording only.
- The relayed-node residual is recorded as R-007.
- Requirements: unchanged.
- Addendum (2026-12-11): architecture re-review ARCH-REV-004 of SR-009 passed (10/10, no open findings). The reviewer handed off to `/implementation_engineer`.
- Addendum (2026-12-11, DEC-017): the founder questioned the pre-start sign-in check. Told that the fix is two small mappings, he decided: "if it's a small changes then that's fine then we keep it". FU-004 records the separate question of dropping the pre-start check. No design change.
