# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1, Architecture Design Complete (2026-12-07) | SR-002, SR-003 | N/A | Fail (Design Impact) | 9.2; 7 (category 4) | AR-001 (High), AR-002 (Medium) |
| ARCH-REV-002 | Round 2, revised design SR-004 (2026-12-07) | SR-004 | Fail | Fail (Design Impact) | 8.9; 7 (category 1) | AR-001 open (new mechanism, premise MP-003); AR-002 resolved; new AR-003 (Medium), AR-004 (Low), AR-005 (Low) |
| ARCH-REV-003 | Round 3, SR-007 (the founder's link box, DEC-003 b') (2026-12-07) | SR-005…SR-007 | Fail | Fail (Design Impact) | 9.8; 8 (category 4) | AR-001, AR-003, AR-004, AR-005 resolved; new AR-006 (Low), AR-007 (Medium) |
| ARCH-REV-004 | Round 4, SR-008 (2026-12-07) | SR-008 | Fail | Pass | 10; 10 | AR-006, AR-007 resolved; no new finding |
| ARCH-REV-005 | Round 5 (narrow), SR-009: owner-only application actions (2026-12-07) | SR-009 | Pass | Pass | 10; 10 | No new finding |
| ARCH-REV-006 | Round 6 (narrow), SR-010: link trust forgotten by the catalog transition owner (CRR-005 CR-004) (2026-12-07) | SR-010 | Pass | Pass | 9.8; 9 (categories 9, 10) | New AR-008 (Low, non-blocking: file map omits the SR-010 removals) |

## Revision Entries

### ARCH-REV-001: First review of the application header and links design

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/design-review-report.md`
- Review round and trigger: round 1. Solution Designer's "Architecture Design Complete", `task_size=Medium`, `architectural_risk=High`.
- Triggering role, report path, and finding IDs: Solution Designer, `solution-designer-handoff.md`; N/A
- Relevant solution revision IDs: SR-002, SR-003
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, Design Impact
- What changed: baseline.
  - The behavior basis is confirmed, the classification is justified, and the header half passes.
  - The links half is sound in shape, but its click check is not tied to the asking page (AR-001). On desktop it allows several opens per click (AR-002).
  - A correction to the claimed reuse: the extension bridge allows one link every 3 s and has no click check.

#### Prior Finding Resolution

None.

- New or remaining finding IDs: AR-001 (High), AR-002 (Medium)
- Material classification changes: none
- Score: baseline 9.2. Category 4 is at 7 (AR-001), category 2 at 8 (AR-002).
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: browser-path activation semantics (HTML-standard, to be confirmed in the browser probe); the Full screen store reacting only to its own full screen.

### ARCH-REV-002: Round 2 of the revised design (SR-004)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/design-review-report.md`
- Review round and trigger: round 2. Solution Designer's SR-004, "The Click Proof" (A-10…A-12, `evidence/premise3/`).
- Relevant solution revision IDs: SR-004
- Prior authoritative decision: Fail (ARCH-REV-001, 9.2)
- Current authoritative decision: `Fail`, Design Impact (8.9)
- What changed:
  - A-10 disproved my round-1 focus suggestion (a page can focus itself, even inert). The design rightly moved to native input on desktop, with an honest, bounded residual in the browser.
  - A-11's own logs show the new premise is not established. A host CDP click reached `input-event`; a CDP click inside the frame did not; only `sendInputEvent` (injected at the observed widget) was seen. So real clicks in the out-of-process frame may never reach the gate, and the `sendInputEvent` probes are a circular witness.
  - A click on AutoByteus overlays over the frame (toasts, the notification center) counts as a click in the frame.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Still open (High), new mechanism | SR-004 "The Click Proof" | MP-003 is unestablished: `premise3/drive-input.log`, `electron-input2-events.log` (no `input-event` for the routed click in the frame) |
| AR-002 | Open (Medium) | Resolved (as a rule) | SR-004 | One open per input on desktop; `window.open` consumption in the browser; new decisions stated |

- New finding IDs: AR-003 (Medium, overlays inside the frame's rectangle), AR-004 (Low, the desktop key residual not recorded), AR-005 (Low, SR-003 text stale in DS-003, its narrative, a validation row, the L-IPC example, the preload facade)
- Material classification changes: none
- Score change: 9.2 → 8.9. Category 1 fell to 7 (MP-003). Category 2 rose (AR-002 resolved). Category 4 is at 8 (AR-003). Category 10 is at 8 (the probe protocol cannot detect MP-003 failing).
- Recommended recipient: `/solution_designer`
- Remaining risks: if no main-side signal of a real click in the frame exists, AR-001 becomes a Requirement Gap (the founder accepts the browser-style bound on desktop). AR-001 is now at its first revision; if it is still open after the next one, it becomes recurring.

### ARCH-REV-003: Round 3 (SR-007)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/design-review-report.md`
- Review round and trigger: round 3. Solution Designer's SR-007, after the founder's DEC-003 (b') and Product part 2 (`application-link-confirmation-749`, `ff58c087`).
- Relevant solution revision IDs: SR-005, SR-006, SR-007
- Prior authoritative decision: Fail (ARCH-REV-002, 8.9)
- Current authoritative decision: `Fail`, Design Impact (9.8)
- What changed:
  - AR-001 went to the founder as a Requirement Gap (A-13…A-15), who chose the industry-practice box.
  - The click gate is withdrawn. Link trust T has an owner route that pages cannot reach (NA-8) and is forgotten on the single removal path.
  - One open per click for trusted apps, by consumption (A-14).
  - Two box weaknesses found: a page can re-show the box after every Cancel, and the full-window scrim blocks every way out (AR-007); Open accepts the first input instantly, at a fixed place (AR-006).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (High) | Resolved (Requirement Gap decided by the founder) | SR-005, SR-006, SR-007; DEC-003 | requirements-doc DEC-003, REQ-004, REQ-006, REQ-007; design "Link Opening Rules" |
| AR-003 | Open (Medium) | Resolved | SR-007 | A toast click shows a box for an asking app; for a trusted app, it is the accepted residual |
| AR-004 | Open (Low) | Resolved | SR-007 | Same |
| AR-005 | Open (Low) | Resolved | SR-007 | No stale gate text (search) |

- New finding IDs: AR-006 (Low), AR-007 (Medium)
- Material classification changes: none
- Score change: 8.9 → 9.8. Categories 1, 2, 3 and 10 are at 10. Category 4 is at 8 (AR-007).
- Recommended recipient: `/solution_designer`
- Remaining risks: the trusted-app residual (founder-accepted); the browser probe's confirmation of activation semantics.

### ARCH-REV-004: Round 4 (SR-008)

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/design-review-report.md`
- Review round and trigger: round 4. Solution Designer's SR-008, which answers ARCH-REV-003.
- Relevant solution revision IDs: SR-008
- Prior authoritative decision: Fail (ARCH-REV-003, 9.8)
- Current authoritative decision: `Pass` (10)
- What changed:
  - A quiet period after Cancel (3 s; none for the visit after two Cancels) closes the box trap.
  - The Open input guard (500 ms; a key held from before the box ignored) closes the lured Open.
  - Notes taken: one component name; consumption before L-IPC; `link-settings` owner-only.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-007 | Open (Medium) | Resolved | SR-008; REQ-004 | `design-spec.md:152-156`, tests at `:422` |
| AR-006 | Open (Low) | Resolved | SR-008; REQ-006 | `design-spec.md:158` |

- New finding IDs: none
- Observation outside this ticket: unlisted routes are open to owners and phones (`node-route-permissions.ts:4-6`), so 732's application REST routes reach phone credentials. This is a follow-up candidate for 732, not a 749 finding.
- Material classification changes: none (`Medium` / `High`)
- Score change: 9.8 → 10.
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational
- Remaining risks: the founder-accepted residual for trusted apps; the browser probe's confirmation of activation semantics.

### ARCH-REV-005: Narrow re-review of SR-009

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/design-review-report.md`
- Review round and trigger: round 5, narrow. Solution Designer's SR-009 (FU-749-02 moved in, DEC-004; REQ-008, AC-007).
- Relevant solution revision IDs: SR-009
- Prior authoritative decision: Pass (ARCH-REV-004, 10)
- Current authoritative decision: `Pass` (10)
- What changed:
  - The owner rule's route list is complete against every registered application REST route (availability, configuration, execution resources, page). Reads and the no-write preview stay open.
  - The rule matches the registered pattern (`routeOptions.url`).
  - WebSockets are owner-only by default; the GraphQL application mutations are package actions (already owner-only) or `setApplicationsEnabled` (excluded).
  - A note: a phone's GraphQL terminate of an app run reaches the host (732 SR-007). That stops a run, not the application, so it is outside REQ-008.
- New finding IDs: none
- Material classification changes: none (`Medium` / `High`)
- Score change: none (10).
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational

### ARCH-REV-006: Narrow re-review of SR-010

- Canonical design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749/tickets/in-progress/application-header-and-links-749/design-review-report.md`
- Review round and trigger: round 6, narrow. Solution Designer's SR-010, answering code review CRR-005 CR-004: SR-007's import from `application-packages` into the trust service broke the architecture test AFB-003.
- Relevant solution revision IDs: SR-010
- Prior authoritative decision: Pass (ARCH-REV-005, 10)
- Current authoritative decision: `Pass` (9.8)
- What changed:
  - Forgetting moves to `ApplicationCatalogTransitionService`, which already removes gone applications' secrets in both committed paths: package transitions of every kind, and the single-application reload. It uses a narrow `Pick<…, "forgetApplications">` and logs instead of throwing. Verified in code, including `goneApplicationIds` (removal and dropped-by-update both land there; newly invalid applications do not).
  - AFB-003 is unchanged and satisfied: packages reach orchestration only through `runPackageTransition`.
  - REQ-007's widening to "an update that drops it" stays within DEC-003.
  - Design case 42 is accurate. ARCH-REV-003 to ARCH-REV-005 also passed the SR-007 import without checking the repository's boundary tests; the lesson is recorded in the reviewer's memory.
- New finding IDs: AR-008 (Low, Design Impact, non-blocking).
  - The file map lacks rows for removing `linkTrust` from the package command service and the packages composition.
  - `:387` says the composition and `build-studio-server.ts` stay as they are, but both change against the branch.
  - The runtime's `hostManagement.linkTrust` should go too.
- Material classification changes: none (`Medium` / `High`)
- Score change: 10 → 9.8. Categories 9 (Cleanup Completeness) and 10 (Design Actionability) are 9, for AR-008.
- Recommended recipient: `/implementation_engineer` (primary); `/solution_designer` informational

#### Prior Finding Resolution

| Finding | Prior state | Current state | Evidence |
| --- | --- | --- | --- |
| AR-001…AR-007 | Resolved | Resolved | Unchanged by SR-010 |
