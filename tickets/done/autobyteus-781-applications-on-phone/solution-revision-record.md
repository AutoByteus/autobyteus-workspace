# Solution Revision Record — autobyteus-781

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (Evidence + Requirements) | Project Task autobyteus-781 ("investigate first, no build") | B1–B4, FU-781-01 | N/A | Ready for Approval | UC-001..UC-009, REQ-001..REQ-007, AC-001..AC-007, DEC-001..DEC-009 | Feasibility answered (yes, with conditions); first version proposed; four founder decisions asked |
| SR-002 | Requirements + Product Design Requested | Founder: build after 774; Product Team designs now | — | Ready for Approval | Ready for Approval (DEC-001, DEC-004 decided) | DEC-001..DEC-004, UC-001..UC-006 | Product Team delegated |

## Revision Entries

### SR-001 — Feasibility investigation and proposed first phone version

- Phase and classification: Initial Baseline (evidence and a requirements proposal)
- Trigger: the founder's words relayed in the Task (2026-12-11); the PM's follow-up asking for a wider Q4 answer (2026-12-11)
- Finding IDs: B1 (no credential reaches the app frame on a phone), B2 (page WebSockets closed to phones), B3 (phone cannot Enter), B4 (running feed closed to phones); FU-781-01 (phone reads the vault; now autobyteus-782)
- Prior status: N/A
- Current status: requirements `Ready for Approval` (a proposal); design not started (Task: no build before the founder decides)
- IDs affected: all of the requirements doc
- Scenario basis: founder's request; rejected: install/configure/computers on the phone
- Why recorded: the first coherent baseline put to the founder
- Sections: investigation-notes.md (all), requirements-doc.md (all), follow-ups.md, founder-answer.md
- Supplements: evidence/probes (PROBE-01..03)
- Product design evidence: none; DEC-004 proposes the Product Team for the phone screens
- Intended behavior changed: N/A (first baseline)
- Approval impact: not approved; DEC-001..DEC-004 `Needs user`
- Design/review basis: N/A
- Classification: N/A before design (estimate in requirements-doc Architecture Phase Input: Medium / High risk)
- Handoff: result to `/project_task_manager` with `founder-answer.md` (route recorded there after `get_handoff_rules`)
- Remaining gaps: U-01 (lazy start of a stopped app), U-02 (result screens at phone width), U-03 (App Review reading of 4.7)
- Next action: the founder's decisions

### SR-002 — Founder: build it after 774; Product Team designs the phone screens now

- Phase and classification: Requirements (decisions recorded) + `Product Design Requested` (New Request)
- Trigger: the founder in this conversation, 2026-12-11: "if it's possible then we definitely need to do it … ask a project product team … you will communicate with the product team for the design"; "let's build it after 774 but we can work on the UI design"
- Decisions: DEC-001 decided (build, after 774 merges); DEC-004 decided (Product Team). Still asked: DEC-002 (phone-bound page pass), DEC-003 (phone may start a stopped app; the Product Team designs both options)
- Intended behavior changed: No (the proposal stands)
- Product Design: brief `product-design-request.md`; delegated to `/product_team` 2026-12-11, team run `product_team_ec5177412cd84c959e92138a90a98c98`, coordinator `product_ui_ux_designer_fe94f4cbcf104086b2026f8ad18923fe` (no separate task_id: the work is part of autobyteus-781)
- Approval impact: requirements stay `Ready for Approval` until DEC-002/DEC-003 and the approved phone screens are integrated
- Next action: integrate the Product Team's approved result; design the build after 774 merges

### SR-003 — Product round 1 answers and the desktop/phone consistency check

- Phase and classification: Requirements (solution details decided; one founder decision added) + Product Design correction (Result Correction within the existing request)
- Trigger: the Product UI/UX designer's round 1 questions Q1–Q3 (2026-12-11); the founder after trying round 1, 2026-12-11: "can you check the consistencies? … on the desktop … you can enter the application. You can stop the application, but … how does it behave on the phone?"
- Evidence: desktop read: `ApplicationCard.vue` (Running → Stop + Enter), `RunningApplicationRows.vue` (one click re-enters as left; ⋯ on the shown app), `useApplicationControls.ts` (⋯ items: Full screen, Agent activity, Configure, Reload page, Stop), `applicationHostStore.ts` (`reloadPage` = `newPage`, client only; `enter` uses `ensure-ready`, which also clears "stopped by the user"; Stop closes the kept page)
- Decisions: DEC-010..DEC-012 (round 1 answers: hide in the iOS demo; no capability check; Back leaves at once, one kept page); DEC-013 Reload page on the phone (client only); DEC-014 stopped on the desktop while open on the phone = same as a node restart; DEC-015 Stop on the phone `Needs user` (recommended: desktop only in v1)
- Affected IDs: UC-006 (widened), UC-010 (new), REQ-008, AC-008, AC-009; Out Of Scope reworded (reloading the page is now in scope; restarting the backend stays out)
- Intended behavior changed: Yes, within the founder's direction (consistency with the desktop), except DEC-015, which is his
- Product Design: DEC-013 and DEC-014 sent to the Product UI/UX designer for round 2
- Approval impact: still `Ready for Approval`; open: DEC-002, DEC-003, DEC-015, the approved phone screens
- Next action: the founder's answers; integrate the Product Team's approved result; design after 774 merges

### SR-004 — Configuration stays on the computer; the phone shows "not set up yet"

- Phase and classification: Requirements (solution detail decided, founder informed) + Product Design correction
- Trigger: the founder, 2026-12-11: "On the phone … need to also enable configuration for the application or the user can only configure on the laptop … what is your idea here"
- Evidence: desktop `ApplicationShell.vue` (`canEnter`, `entryReason`), `applicationSetupGate.ts`; phone reads configuration states only (PROBE-02); 749 REQ-008
- Decisions: DEC-016 (configure on the computer; the phone shows not-set-up apps as such)
- Affected IDs: UC-011 (new), REQ-008, AC-010
- Product Design: the "not set up yet" row note and screen sent to the Product UI/UX designer for round 3
- Approval impact: still `Ready for Approval`; open: DEC-002, DEC-003, DEC-015, the approved phone screens

### SR-005 — Founder: Configure on the phone (supersedes the configure part of SR-004)

- Phase and classification: Requirements (founder decision) + Product Design correction
- Trigger: the founder, 2026-12-11: "when I'm outside I want to show people okay you can run this vertical application and you can use your own runtime and subscription"; "set up happens once but I can still have the configure right is it possible to configure"
- Evidence: config and execution-resource reads are open to phones; writes are owner-only (`node-route-permissions.ts:99-106`); the phone's existing Runtime/Model pickers (`MobileRuntimeModelRows.vue`)
- Decisions: DEC-016 now (b) Configure on the phone (founder); DEC-005's configure part superseded; DEC-017 keys and folder show-only `Needs user` (recommended)
- Affected IDs: UC-011 (offers Configure when only phone-settable parts are missing), UC-012 (new), REQ-009, AC-011; Rejected Scenarios and Out Of Scope narrowed to keys and folder
- Architecture impact (for later): two more owner-only writes opened to phones; still Medium size, High risk
- Product Design: Configure screen sent to the Product UI/UX designer
- Approval impact: still `Ready for Approval`; open: DEC-002, DEC-003, DEC-015, DEC-017, the approved phone screens

### SR-006 — Round 3 consistency check; Stop decided

- Trigger: Product round 3 (commit d644eda4); the founder: "no stop on the phone … keep the phone version simpler" and "check the consistency … you understand the logic" (2026-12-11)
- Evidence: desktop `ApplicationLaunchSetupPanel.vue` (per-part Save/Cancel/Reset, readiness notice, links), `ApplicationConfigurationFieldInput.vue` + messages ("Saved. Type to change it." / "Not set"), `useApplicationControls.ts` (Configure in starting/failed), 774 DS-007/UC-014 (app setup reuses the platform's run settings card; each agent/team once by name), phone `MobileRunSetup.vue` (Folder choosable; no member rows), `MobileRunSettings.vue` (one Save)
- Decisions: DEC-015 decided by the founder (no Stop on the phone); DEC-016 reopened (recommended view-only, awaiting the founder); DEC-017 folder part corrected (editable as New run's Folder when Configure is editable); DEC-018 consistency rules
- Product Design: findings sent to the Product UI/UX designer, to apply with the founder's view-only/editable answer
- Approval impact: still `Ready for Approval`; open: DEC-002, DEC-003, DEC-016, DEC-017 (keys)

### SR-007 — Configure on the phone confirmed (editable)

- Trigger: the founder, 2026-12-11: "for a one application didn't configure so we also need to enable configure on the phone right"
- Decisions: DEC-016 (b) confirmed: editable Configure (runtime, model and its settings, folder, plain settings); keys per DEC-017 (recommended show only, Needs user); DEC-018 applies in full
- Product Design: round 4 released to the Product UI/UX designer (editable variant with DEC-017/DEC-018 changes)
- Approval impact: still `Ready for Approval`; open: DEC-002, DEC-003, DEC-017 (keys), the approved phone screens

### SR-008 — Founder accepts the phone design

- Trigger: the founder, 2026-12-11: "as long as you check the logic which is consistent … if you find this is consistent than UI is accepted and we will plan for the implementation afterwards after the application ticket was done"
- Basis: Product round 4 + fixes (commit 3d7d2bf6 on design/applications-on-phone-781), checked by the Solution Designer against the desktop code (732/749 controls, setup panel, 774 DS-007) and the phone's run screens (SR-003, SR-006)
- Decisions: DEC-003 (a) and DEC-017 (keys show only), both drawn in the accepted design; DEC-001 confirmed (build after 774)
- Product Design: the Product UI/UX designer is asked to finalize the approved UI/UX spec, screenshots and runnable reference
- Approval impact: requirements still `Ready for Approval` only for DEC-002 (the phone-bound page pass, a security rule change not visible in the UI), asked again; then Approved and integrated with the final spec
- Next action: DEC-002; integrate the final spec; architecture design after 774 merges

### SR-009 — Access rule changes named (PM review)

- Trigger: `/project_task_manager`, 2026-12-11: name the NA-7/749 REQ-008 reversal beside NA-8; 782 order; FU-749-03
- Change: Scope Guardrail lists the access rule changes: NA-8 exception (DEC-002); NA-7 partial reversal for phones (ensure-ready; configuration PUT and execution-resource PUT/DELETE, with secret fields refused server-side); stop, backend reload and link-settings stay owner-only; FU-749-03 unchanged and outside; 782 before the build, not a dependency
- Intended behavior changed: No (makes the decided behavior's access consequences explicit; adds the server-side refusal of secret writes from phones that DEC-017 implies)
- Approval impact: unchanged; DEC-002 still open

### SR-010 — Product design completed and integrated

- Trigger: the Product UI/UX designer, 2026-12-11: Design Completed; integrated into the design repository's personal (55340628); worktree, branch, dev server and Tailscale entry 8449 removed
- Verified: ui-ux-spec.md Status Approved; 29 visual references; ticket in tickets/done; no design worktree left
- Changes: Document Status links the spec, screenshots and runnable reference as the approved behavior-defining supplement; AC-010 split by what is missing (Product finding 2); AC-011 key wording "Saved"/"Not set"/"Can't be saved right now" plus server refusal of secret writes (Product finding 1); UI section points to the spec's build notes
- Task: the Product delegation was part of autobyteus-781 (no separate task_id), so there is nothing to close
- Approval impact: requirements still wait only for DEC-002

### SR-011 — Requirements approved; DEC-002 decided by the Solution Designer

- Trigger: the founder, 2026-12-11: "why do you need yes or no from me? You're the solution designer. You decide"; 774 merged (origin/personal 0444abdec0)
- Decision: DEC-002 O1, the phone-bound page path (only option that worked on both engines, PROBE-01), with REQ-003 bounds
- Status: Ready for Approval → Approved (baseline: UC-001..012, REQ-001..009, AC-001..011, DEC-001..018, approved UI/UX spec)
- Next action: architecture investigation and design on origin/personal 0444abdec0

### SR-012 — Architecture design complete

- Trigger: requirements approved (SR-011); 774 merged (base 0444abdec0); the founder: "start your work now"
- Artifacts: `design-spec.md` (Ready); investigation notes PROBE-04 and architecture reads
- Design: phone page pass as a fourth credential form in the resolver, minted by the page descriptor for phones, parsed only by `ApplicationPageTokens`, device checked by `PhoneCredentialVerifier.verifyDevice`; page WebSockets and the running feed open to phones; ensure-ready and configuration writes open to phones, secrets refused by `saveNonSecretChanges`; `no-referrer` on page assets; web reuses the application host owners with authorized fetch; new phone UI per the approved UI/UX spec
- Classification: task_size Large, architectural_risk High
- Next: architecture review per handoff rules

### SR-013 — ARCH-REV-001 (Fail, Design Impact) resolved

- Trigger: `/architecture_reviewer` ARCH-REV-001, `design-review-report.md` (AR-001..AR-013; MP-001, MP-002)
- Design changes: `ApplicationSurface` is the phone page host (presentation, launch-state, retry); links through the 749 opener (phone never trusted, no link-settings read); `useApplicationLaunchSetup` extracted from `ApplicationLaunchSetupPanel.vue`; `applicationSetupFixPlace`; row readiness read policy; DS-009 sequence; explicit `nodeInstanceId` in the running feed for the restart fact; `useAvatarObjectUrl` for icons; phone host mounted at shell level with a single kept page; DS-007 as UC-005's primary spine; every `applicationIframe` reader decided; two files added; one edge form fixed
- Requirements: AC-004 expected refusal revised to 401 `NODE_CREDENTIAL_REQUIRED` from the gate (no handler runs), under the Solution Designer's DEC-002 authority, no product behavior change; stale text fixed (DEC-002/DEC-003 rows, Readiness Check, Data Continuity); a Solution Designer slip repaired: an earlier scripted edit had written the DEC-002/DEC-003 decisions into REQ-003/REQ-005's last cells, now restored
- Follow-ups: FU-781-02 (desktop after node restart), FU-781-03, FU-781-04 (kept cycles)
- Classification: unchanged, Large / High
- Next: architecture review round 2

### SR-014 — ARCH-REV-002 (Fail, Design Impact, 9.8) resolved

- Trigger: `/architecture_reviewer` ARCH-REV-002: AR-014 (feed retainer while the list is unmounted, MP-003), AR-015 (fix-place input; one readiness function)
- Design changes: `MobileApplicationHost` retains the running feed while Applications or an app is shown or a page is kept; `runningApplicationsStore` keeps its last `nodeInstanceId` across a release; `readApplicationLaunchReadiness(appId)` (plain function, `requiredSecretMissing`) used by rows, DS-009 and `useApplicationLaunchSetup`; `applicationSetupFixPlace(readiness)`; suggestion taken: the phone host wraps `ApplicationKeptPage` (presentation passed through)
- Validation note carried: AC-007 must run in the real iOS app (user activation from a tap inside the cross-origin frame in WKWebView)
- Requirements: unchanged. Classification: Large / High
- Next: architecture review round 3

### SR-015 — Founder: release this ticket

- Trigger: the founder, 2026-12-11: "for this ticket, make sure we do releases"
- Decision: DEC-019: delivery includes a release per RELEASE.md, beta unless the founder asks for stable at verification; no phone app release unless validation finds a native change
- Intended behavior changed: No (delivery scope). Design unchanged

### SR-016 — Release conditions from the PM

- Trigger: `/project_task_manager`, 2026-12-11 (release conditions for DEC-019)
- Change: `release-instructions.md` added and linked from DEC-019; no behavior or design change
