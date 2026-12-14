# Architecture review handoff — autobyteus-844 (round 1)

- Task: autobyteus-844 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`). The founder asked: "does the vertical app support runtime switch?" When an app's agent cannot finish (a usage limit or similar), the user should be able to switch runtime and model and continue the same conversation, on phone and desktop. It belongs to the application framework, and Lead Radar comes first.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-844-app-runtime-switch`, branch `codex/autobyteus-844-app-runtime-switch`, base `origin/personal` `9d476b17dd`, head `87a2e27ada` (documents only; no product code).
- Ticket folder: `tickets/in-progress/autobyteus-844-app-runtime-switch/`.
- Classification: Architecture Design Complete, task size `Large`, architectural risk `High` (design-spec, "Task Size And Architectural Risk").
- Requirements: approved at SR-002 by the Solution Designer within the founder's direction, founder informed. SR-003 adds three clarifications the design found (REQ-004 wording, UC-014, REQ-012 row timing); see the revision record.
- Behaviour-defining supplement still pending: the Product Team's drawing of the card, picker and header (`product-design-request.md`). The behaviour it draws is fixed by the approved requirements. The contract and owners under review do not depend on it. The panel's visual work waits for it and for my check against the requirements; if it changes the contract, the design comes back to you.
- Founder approval: the Task says "design first and show him before building". Your Pass counts as his design approval (his rule of 2026-12-08), and I show him the result before implementation starts.

## What to review first

1. The data contract (design-spec "Data Contract") and its prototype ("Data Contract Validation"; `prototype-844.patch`, 5/5 on the built server). The prototype changed two details: the turn id translation, and running the checks before the binding ends.
2. "Why two calls": switch, then continue, instead of the main product's one call. The reason is I-12 and I-20; the guarantees are listed there.
3. The small refactor: the `AgentNoticeTarget` split and `notice: null` on the switch request (Task Design Health Assessment).
4. Compatibility for installed apps (REQ-008): the version-1 read stays exactly as today; version 2 is served only on request.

## Known open points

- 771 (the pick service) is not merged. The switch-options service is its one caller here (I-19).
- `resetsAt` costs a runtime reading. It is limited to the newest open usage-limit failure (Risks).
- The Team member path is proved by the code read, not by the prototype (Data Contract Validation).

# Round 2 (SR-004, answers to ARCH-REV-001)

- AR-001: `ConversationSwitchOptions` now lives at `model-routing/services/conversation-switch-options.ts`. See the Dependency Rules (the back edge `available-agent-runtimes → model-routing` is listed as forbidden), DS-002, the Subsystem Allocation and the file map.
- AR-002: contract E has a new "When the panel offers switching" rule: version-2 page and (no custom `send` or `continueTurn` provided); otherwise today's display with "Try again". There is a new walk row with the SDK component tests.
- AR-003: a new "Reusable Owned Structures Check" with the rule's signature (`RuntimeModelsReading`, `SwitchableModel`, `exclude | null`), its owner, the mapping on each side and type tests; plus a "Shared Structure Tightness Check".
- Residual notes: the Team end state after a header switch is in the walk and the e2e. Measuring `resetsAt` is under Risks.
- No requirement changed. The Product Team's drawing is still pending, as in round 1.

# Round 3 (SR-006, DI-1 from implementation; review SR-006 only)

- Finding (implementation engineer, by code read): contract C refused a second switch while the first was pending (`ALREADY_SWITCHED`, "or a switch pending"). A header switch stays pending until the run is next activated, and the header path does not reopen the run. So UC-013 (switch at any time the agent is not working) failed on the second change before the next message.
- Revision: design-spec "Pending switch (SR-006, DI-1)", contract C rows `from` and `outcome`, walk row "UC-013 (SR-006, implementation tests)".
  - The app's switch re-edits a pending switch with the main product's Settings rule (`applyRuntimeSelection` / `applySelectionToConfiguredMember`; `selectionContextFor` against the pending `from`): going back is the `same_session` undo, a third model keeps the first `from`.
  - The guard is "current launch equals `from`", pending or not; `from` still protects two devices.
  - Scope: one explicit option on the switch input (`"refuse" | "re_edit"`, default `"refuse"`), set only by the application binding. The main product's failed-turn card and Model Routing keep R-12.
- Please check: that the option is the right owner of the difference (versus a separate entry point), that R-12 stays intact for the other callers, and the Team member path.
- Classification unchanged: Large / High. No requirement changed. Also since round 2: SR-005 (the Product Team's UI checked and approved with one change; AC-001 title wording), no design change.
- The implementation engineer continues the work that does not depend on SR-006.
