# Docs Sync Report — Round A

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`; requested by `/project_task_manager` for the founder, 2026-12-01: "Dispatch 685", one Task for the small follow-ups). This report covers **Round A** (test code only). Round B to D are later rounds of the same ticket and are not delivered here.
- Trigger: API/E2E's handoff, `API-REV-A1` `Pass` (95 %), Round A, on the direct route (`task_size` `Small`, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-A1` (`2d3a437925`, handoff `5b0a723b0d`), API/E2E's commit `f28a43f145`.
- Bootstrap base reference: `origin/personal` `b835c56f5c`.
- Integrated base reference used for docs sync: `origin/personal` `b835c56f5c` (the base had not moved: the ticket commit contains it, so there was nothing to merge).
- Post-integration verification reference: `evidence/delivery/` (the ticket commit `f28a43f145`, checked in a separate delivery worktree).

## Why Docs Were Updated

- Summary: Round A changes three test files and no product code, so no product doc describes anything it changes. The lessons it teaches are rules for how tests are written, and those belong in `TESTING.md`: a case asserts the order the product defines and not the send order (677 FU-004), waits for a record the product writes when a turn ends instead of reading it as the message arrives (677 FU-005), and gives a heavy `beforeAll` its own hook timeout (654 FU-008). Delivery added one rule, Rule 11, committed on its own.
- Why this should live in long-lived project docs: all three lessons surfaced on a loaded machine, after the tests that taught them were written. The checks that would have caught them belong in the guideline the test writers read (project-documents.md, "When a later stage catches a problem"), not only in this ticket's fixes.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `TESTING.md` | The guideline for how tests are written; the three lessons above | `Updated` | Rule 11 added after Rule 10. Rule 9 already says to find the cause before calling a failure flaky; Rule 11 states the two test-writing practices that cause these failures. The section on file-system event waits (`OS_FILE_EVENT_WAIT_MS`) is about another wait and stays |
| `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (repository root) | The skill's list of project documents | `No change` | Unchanged between the bootstrap base and the ticket commit; nothing Round A does is a design convention or a release step |
| `autobyteus-server-ts/docs/modules/run_events.md` (the PRS e2e entry), `autobyteus-server-ts/docs/modules/agent_definition.md` and `model_routing.md` (RC-38, RC-39 to RC-41 entries) | They name the two changed e2e files | `No change` | They name the files and what the cases cover; the cases cover the same behavior, with the same gates (`RUN_AGY_FAILURE_E2E=1`, `ANTIGRAVITY_CLI_COMMAND`) |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None: Round A found test faults, not a design fault |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Rule | Rule 11: assert what the product defines; wait for what the assertion reads; a heavy `beforeAll` gets its own hook timeout; a failure only a slow machine causes is the test's to fix | 677 FU-004 and FU-005, 654 FU-008 (commit `docs(testing)`, on its own) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Why a load-sensitive e2e case fails | A case that asserts the send order, or reads a record written when a turn ends the moment the message arrives, fails when the machine is slow and passes when it is quiet: the cause is the test | `evidence/implementation/IMP-A3-00-classification.md`, `design-spec.md` A-2 to A-4 | `TESTING.md` Rule 11 |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| RC-50's assertion of the first three rows as `PAGE-55`, `PAGE-54`, `PAGE-53` (the send order, 30 ms apart) | The whole order against the node's own log, by the product's rule (`participantMessageOrder`) | `TESTING.md` Rule 11; the case's own comment |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, the release/deployment report and finalization of Round A.
- Notes: Round B (and C, D) will extend this ticket; its delivery appends `DR-002` and updates these documents.

---

# Docs Sync Report — Round B

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`). This section covers **Round B** (test code and test infrastructure, plus one product fix, REQ-B3, the founder's confirmed addition). Rounds C and D are later rounds of the same ticket.
- Trigger: API/E2E's handoff, `API-REV-B1` `Pass` (95 %), Round B, direct route (`task_size` `Medium`, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-B1` (code `e470f42603`, handoff `5ea653f641`), API/E2E's commit `fc1295007e`.
- Bootstrap base reference: `origin/personal` `b835c56f5c` (the ticket's base; Round A was finalized on top of it).
- Integrated base reference used for docs sync: `origin/personal` `373d9e42cd` (40 commits past the ticket commit: Round A's own merge and delivery documents, autobyteus-684, autobyteus-43, and the v1.5.15-beta.6 release records and version bump, autobyteus-689); merged into the delivery branch as `f5806d302b`, no conflict, no file in common with Round B.
- Post-integration verification reference: `evidence/delivery/` (`DEL-B01` to `DEL-B04`).

## Why Docs Were Updated

- Summary: Round B changes product behavior in one place: an Org run's permanent delete now also removes the ad-hoc Tasks its **unit runs** delegated (REQ-B3). The long-lived docs described it either too narrowly or not at all, so delivery updated them. It also changes how three gated live Claude suites run (the test vault, a throwaway Claude home, api-key mode), which one doc named without the vault.
- Why this should live in long-lived project docs: a later change to run deletion must keep the one rule that every permanently deleted run removes the ad-hoc Tasks that name it as their delegating run, and under CM-3 an Org's delegating runs are its unit runs. A later reader of the live Claude suites must know they need the vault and never touch `~/.claude`.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/projects.md` (§ Tasks With No Project (Ad-Hoc), item 5 "Retention") | It states what the run delete owners remove, and names `AgentOrgRunService.deleteStoredRun` | `Updated` | The item said the delete calls `deleteAdHocTasksDelegatedFrom(run)` for the run; an Org's delete now does it for the Org run and each unit run, because a unit delegates as its own run (CM-3) |
| `autobyteus-server-ts/docs/modules/agent_orgs.md` (§ Stopped History Archive And Delete) | It describes `deleteStoredAgentOrgRun` and says it removes "only" the package and its index row | `Updated` | Now says its unit runs go with it and that, after the committed delete, the Org run's and each unit run's ad-hoc Tasks are removed as for every deleted run, best effort, never failing the delete |
| `autobyteus-server-ts/docs/modules/agent_execution.md` (the `cancelQueued` re-verification sentence) | It names the gated live check in `claude-sdk-client.integration.test.ts` as `RUN_CLAUDE_E2E=1`, PATH and bundled CLIs | `Updated` | The suite now also needs the test vault's Anthropic key and runs on a throwaway `HOME` and `CLAUDE_CONFIG_DIR` in api-key mode, never on `~/.claude` (REQ-B2) |
| `autobyteus-server-ts/docs/design/collaboration_model.md` | The authority the five Org-root journeys were judged against (CM-3, § 3) | `No change` | The model was right and the tests were written for the one-run Org that preceded it; the 461 model and its fixture are deliberately not revised (SR-005) |
| `autobyteus-server-ts/docs/modules/restart_resume.md`, `codex_integration.md`, `agent_runtimes.md`, `mcp_server_management.md` | They mention `RUN_CLAUDE_E2E=1` | `No change` | They describe other suites (restart, Codex, runtime availability, MCP), not the three that changed; `restart_resume.md` already says "the real Claude CLI with `RUN_CLAUDE_E2E=1` and the test vault" |
| `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` (PM rule: not changed without the founder, the ticket is not about them) | `RELEASE.md`, `DESIGN.md` and `AGENTS.md` are unchanged on the integrated base; `TESTING.md` changed only by Round A's Rule 11, which is with the founder. Delivery's proposals are in the release/deployment report, "Proposed guide fixes", and the terminal message |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None: Round B found stale tests and one product defect (an omission against a rule the docs already stated), not a design fault |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/projects.md` | Behavior | Retention: an Org run's delete removes the ad-hoc Tasks of the Org run and of each unit run (CM-3) | REQ-B3 |
| `autobyteus-server-ts/docs/modules/agent_orgs.md` | Behavior | `deleteStoredAgentOrgRun` removes its unit runs and, after the committed delete, their ad-hoc Tasks too | REQ-B3 |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | How a gated suite runs | The live Claude check needs the test vault, runs on a throwaway Claude home in api-key mode | REQ-B2 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| An Org's delegating run is a unit run | Under CM-3 an Org is a container of independent unit runs; a delegation's delegating run is the unit run, so run retention, file-change surfaces and Task assignment all key on the unit run, not the Org | `evidence/implementation/IMP-B1-00-trace-notes.md` | `autobyteus-server-ts/docs/design/collaboration_model.md` (already), `projects.md`, `agent_orgs.md` (updated) |
| How a live Claude suite is isolated | A throwaway `HOME` and `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, the in-process vault from the test vault; `~/.claude` is never read or written | `evidence/implementation/IMP-B2-03-user-claude-home-unchanged.log`, `evidence/api-e2e/API-B04-live-claude/` | `TESTING.md` § "Claude Code (`claude`)" (already prescribes it), `agent_execution.md` (updated) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The five Org-root journeys' expectations of a one-run Org (`delegatingRun: agent_org`, an empty file list for `/manager`, `rootOrg.members`, a state comparison against the 461 model's fixture) | Expectations by CM-3, each citing its Collaboration Model section; §5.3 O0 to O9 asserted directly with a coverage map | `evidence/implementation/IMP-B1-00-trace-notes.md` |
| The three live Claude suites running on the user's own Claude sign-in (`CLAUDE_AGENT_SDK_AUTH_MODE=cli`) | The test vault's key on a throwaway Claude home (`live-claude-home.ts`) | `agent_execution.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Round B sections of the handoff summary, the release/deployment report and the revision record, then finalization.
- Notes: Rounds C and D will extend this ticket; their delivery appends `DR-003` and later.

---

# Docs Sync Report — Round C

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`). This section covers **Round C** (web: a member tap on a live Team, the add-node form's width, the Projects Refresh error, and the stop probe's frame capture). Round D1 (earlier trace pages' notices) is a later round whose code is already on the ticket branch and is **not** in this delivery.
- Trigger: API/E2E's handoff, `API-REV-C1` `Pass` (95 %), Round C, direct route (`task_size` Small–Medium, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-C1` (code `1e65bd1989`, handoff `700ed967d8`), the Solution Designer's evidence decision DEC-C2 (`dcc2d33854`), API/E2E's report commit `3a90f79594`.
- Bootstrap base reference: `origin/personal` `373d9e42cd` (the ticket branch merged it before Round C's handoff, `f62076c4ad`).
- Integrated base reference used for docs sync: `origin/personal` `aa6427ed70` (Round B's merge and record, which the ticket branch had not seen); merged into the delivery branch, no conflict, no file in common with Round C.
- Post-integration verification reference: `evidence/delivery/` (`DEL-C01`, `DEL-C02`).

## Why Docs Were Updated

- Summary: Round C is web code and probes with no doc edit of its own. Delivery found two long-lived docs that its behavior makes incomplete and updated them: `projects.md` on the Refresh error and `settings.md` on the add-node band. No doc describes the Team-open error that C-1 types, so none needed one for it.
- Why this should live in long-lived project docs: a later change to the Projects store must keep the rule that a read in flight decides nothing about a loaded list's status and error, and a later change to the Nodes page must keep the add band wrapping by its own width, as the node rows wrap by the card's.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/projects.md` (the Refresh paragraph) | It states the Refresh failure behavior: "a persistent actionable error/Retry. A successful retry replaces the full snapshot" | `Updated` | Now says the error stays until a read of the Task list succeeds (Try again or a background re-read), nothing dismisses it by time, and a read in flight neither clears it nor hides it behind a loading state (C-3, SR-008) |
| `autobyteus-web/docs/settings.md` (§ Nodes, the **Add** item) | It describes `AddNodePanel.vue` and, just above, how the node rows wrap by the Nodes card's width | `Updated` | Added: the band wraps by its own width (a CSS size container, `.anp-form`): below 48 rem the address and name each take the whole width and the capsule and Add node share the line beneath, from 48 rem one line with address and name 2 : 1 (C-2) |
| `autobyteus-web/docs/agent_execution_architecture.md`, `agent_teams.md`, `projects.md` (the Team open paths) | C-1 changes how `openTeamRun` reports a Team that another caller mounted, and how the callers continue | `No change` | None describes the "already mounted" error or its two race points (searched for `already mounted`, `became mounted`, `mounted elsewhere`, `runOpen`); the doc lines on `onOpenTeamRun` and the history sync stay true |
| any doc under `autobyteus-web/docs/` that describes the stop and send probes' frame capture | C-4 makes the stop probe's wire log keep `ROOT_EXECUTION_EVENT` frames by type and event kind | `No change` | No doc describes the capture's contents; the probe's own header does, and it is test code |
| `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` (PM rule: not changed without the founder, the ticket is not about them) | Unchanged by Round C. `TESTING.md` carries Round A's Rule 11, which is with the founder; FU-C1's cause (a probe sampling a transient state once at a fixed 300 ms) is one more case of what Rule 11 says, and is recorded as a follow-up, not as a rule change |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None: Round C found a race and two small presentation defects, not a design fault |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/projects.md` | Behavior | The Refresh error clears only when a read of the Task list succeeds; a read in flight decides nothing | C-3 (REQ-C3, SR-008) |
| `autobyteus-web/docs/settings.md` | Layout | The add-node band wraps by its own width, one line from 48 rem | C-2 (REQ-C2) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A list's error survives reads that are still in flight | The Projects store keeps a loaded list's status and error until a read's own outcome; the Refresh button's pending state is the feedback while "Try again" reads | `design-spec.md` C-3 and DEC-C1, `solution-revision-record.md` SR-008 | `autobyteus-web/docs/projects.md` (updated) |
| A form wraps by its container | The add band is a CSS size container like the Nodes card; the 48 rem threshold keeps both inputs readable with the widest labels (Chinese at Extra Large), measured in `NP-C2-facts.json` | `evidence/api-e2e/API-C03-add-node-form/` | `autobyteus-web/docs/settings.md` (updated) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The add-node band's window-width grid (`md:grid-cols-[…]`) | A container-query grid in `AddNodePanel.vue` | `settings.md` |
| `openTeamRun`'s two plain `Error`s for a Team another caller mounted | `TeamMountedElsewhereError` (`at_start`, `while_loading`), which a selecting caller continues on and a non-selecting one ignores | the code and `evidence/implementation/IMP-C1-*` (no doc named the old errors) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Round C sections of the handoff summary, the release/deployment report and the revision record, then finalization.
- Notes: Round D1's delivery appends `DR-004`.

---

# Docs Sync Report — Round D1

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`). This section covers **Round D1** (the event monitor's earlier trace pages show a platform notice as its own row; 677 FU-001): server projection, GraphQL, the browse presentation and the feed. Round D2 (the Solution Designer's web label rule on the `admitsOwner` invariant) is a later round whose design is on the ticket branch and whose code is uncommitted in the shared worktree; it is **not** in this delivery.
- Trigger: API/E2E's handoff, `API-REV-D1` `Pass` (95 %), Round D1, direct route (`task_size` Small–Medium, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-D1` (code `da270178b0`, handoff `3fabaf9827`), API/E2E's commit `9703e726de` (a report, its evidence and one durable feed spec case).
- Bootstrap base reference: `origin/personal` `373d9e42cd` (the ticket branch merged it before Round C's handoff).
- Integrated base reference used for docs sync: `origin/personal` `fd23fe4326` (Round C's merge and record, then autobyteus-688 Part A: the conversation order test, the run list's clock, one inter-agent origin name, the hand-over reading); merged into the delivery branch in two steps, `037e097a44` and `4ae9a04b9f`, no conflict.
- Post-integration verification reference: `evidence/delivery/` (`DEL-D01` to `DEL-D05`).

## Why Docs Were Updated

- Summary: Round D1 changes what the earlier-pages projection transports: a platform notice becomes a central visual of its own (`EventMonitorNoticeVisual`), and the browse feed draws it as the latest feed's notice row. `agent_execution_architecture.md` describes that projection and said which payloads are not transported, so delivery added the notice to it. No other long-lived doc described the omission (`follow-ups.md` of autobyteus-677 held it as FU-001, which this round resolves).
- Why this should live in long-lived project docs: a later change to the browse projection or to a notice's label rule must keep the one rule that the earlier pages and the latest feed show a notice the same way, labelled by the same sender rule, and a later reader must know the browse projection carries a notice's sender and message ID.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` (§ Bounded Recent Event Monitor Window) | It describes the earlier-pages projection and what it transports ("raw tool results, logs, Activity detail, and generic payload objects are not transported") | `Updated` | Added: a platform notice (a delegation's "New task", a background-task notice) is a central visual of its own, its sender, content and message ID travel (`EventMonitorNoticeVisual`), and the browse feed draws it as the same notice row as the latest feed, so a delegated run whose first turn is on an earlier page still shows its "New task" there. The second base (autobyteus-688) rewrote the paragraph above it; the merge kept both and the text reads coherently |
| `autobyteus-web/docs/agent_management.md` (the "Only the person's own messages show the picture" item) | It mentions that a peer owner's mark survives "a reload and an earlier trace page" | `No change` | Still true; the notice rows of this round are not user messages |
| `autobyteus-web/docs/agent_execution_architecture.md` (§ `systemTaskNotificationHandler`, "A notice is its own conversation row (autobyteus-585)") | It describes the latest feed's notice row, which the browse feed now matches | `No change` | The rule it states is the one the browse feed now follows; the added sentence points the other way |
| `autobyteus-server-ts/docs/modules/run_history.md`, `agent_memory.md`, `agent_orgs.md` | They describe the conversation projection, stored notices and the Org member query names | `No change` | None describes the active-trace page's visual kinds; the GraphQL union member is documented by the generated types and the architecture paragraph above |
| `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` (PM rule: not changed without the founder, the ticket is not about them) | Round D1 changes none of them. The second base changed `TESTING.md` (autobyteus-688's own rule change, its ticket's, not this delivery's). API/E2E's Round D1 report corrects its own Round B check (see the release/deployment report); no rule proposal follows from it |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None in Round D1. The Solution Designer's case 36 belongs to Round D2's design (`0c2eef3293`) and is not in this delivery |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | Behavior | The earlier-pages projection carries a platform notice as a central visual; the browse feed draws it as the latest feed's notice row | REQ-D1 (677 FU-001) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Notices on the browse view | The browse view has a notice visual with the notice's sender, content and message ID; the browse presentation ends the agent's run of visuals at a notice, as the latest feed does, and a notice stored without a sender is labelled as the conversation replay labels it | `design-spec.md` § Round D1 (D1-1 to D1-3), `implementation-handoff.md` (IR-D1) | `autobyteus-web/docs/agent_execution_architecture.md` (updated) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "The active-trace page has no system-notice visual; the notice replays in the conversation" (a code comment and the projection's behavior: every `system_task_notification` trace was left out of the earlier pages) | `EventMonitorNoticeVisual` in the server projection and the GraphQL union, `kind: 'notice'` in the browse presentation | `agent_execution_architecture.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Round D1 sections of the handoff summary, the release/deployment report and the revision record, then finalization.
- Notes: Round D2's delivery appends `DR-005`.

---

# Docs Sync Report — Round D2

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`). This section covers **Round D2** (viewing a run that another node holds: who wrote each person message; 677 FU-002): a web-only label rule. Round E (the Solution Designer's design `0dbe78f161` and the implementer's uncommitted work in the shared worktree) is a later round and is **not** in this delivery.
- Trigger: API/E2E's handoff, `API-REV-D2` `Pass` (95 %), Round D2, direct route (`task_size` Small, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-D2` (code and handoff `863bc94abd`), API/E2E's commit `b35ca9c69b` (a report, its evidence and the probe case MSP-685-3).
- Bootstrap base reference: `origin/personal` `373d9e42cd` (the ticket branch merged it before Round C's handoff).
- Integrated base reference used for docs sync: `origin/personal` `ac389c4c3a` (Rounds B, C and D1's merges and records, and autobyteus-688 Part A); merged into the delivery branch as `0b2f72693e`, one conflict in the header comment of `mobile-shell-probe.mjs`, resolved by keeping every side's lines.
- Post-integration verification reference: `evidence/delivery/` (`DEL-E01`, `DEL-E02`).

## Why Docs Were Updated

- Summary: Round D2 changes a rule that `agent_management.md` stated the old way ("for a run another node runs … it gives null: the messages there are that node's person's, so they show the icon"; "in a run another node runs the marks are that node's, so its rows show as before (`peerRun`)"). The implementer rewrote both passages in the same commit as the code; delivery checked them against the code and kept them. It found no other long-lived doc that names the old behavior.
- Why this should live in long-lived project docs: a later change to who may post into or read a peer's run (the server's `admitsOwner`) must change the label rule with it. The doc states the rule and that dependence.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_management.md` (the person-picture and "Only the person's own messages show the picture and "You"" items) | The ticket's own rewrite; they describe the avatar and the label rule | `No change` (the ticket's own edit, kept) | Read against `UserMessage.vue` (`otherOwnerNode`: in a run another node runs, a message that node marks with a peer owner is this node's person's, "You" with the picture; an unmarked one is that node's owner's, "Owner of node <name>" with the icon), `AgentConversationFeed.vue`, `AgentEventMonitor.vue` and `EventMonitorLatestRow.vue` (`peerRunNode`, from `remoteRunFileNode`). It states the server invariant (`admitsOwner`, proven by RC-35) and that the rule must change with it |
| `autobyteus-web/docs/agent_execution_architecture.md`, `agent_artifacts.md`, the server's `agent_websocket_streaming_protocol.md`, `agent_team_execution.md`, `collaboration_model.md` (the remaining `peerRun` and `/ws/peer-run` mentions) | A search for the old `peerRun` prop and for peer-run behavior | `No change` | They use `peerRun` as the browse subject or `/ws/peer-run` as a route, not the removed boolean prop |
| `docs/design-cases.md` (case 36, the Solution Designer's) | Included in this delivery as part of Round D2's design commit `0c2eef3293` | `No change` by delivery | The Solution Designer wrote case 36 ("A stored field for a case the access rules make impossible": SR-009's stored field and cross-node marking for a case `admitsOwner` makes impossible, replaced by SR-010's web rule). I read it against the code and the requirements and did not edit it. Whether the PM's rule on project rule files covers a design case is not mine to decide: it is flagged in the release/deployment report and the terminal message, and the case is one hunk that can be reverted alone |
| `TESTING.md`, `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` (PM rule: not changed without the founder, the ticket is not about them) | Round D2 changes none of them |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| (the ticket's own edit, kept) `autobyteus-web/docs/agent_management.md` | Behavior | The label rule for a run another node holds, its server basis and its caveat | REQ-D2 (677 FU-002) |
| (delivery) none | | | |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Who wrote a message in a peer's run | Only the node whose delegation started a run can post an owner message into it or read it, so from that node a message the run's node marks with a peer owner was written by this node's person and an unmarked one by the run's node's owner; the label rule depends on `admitsOwner` | `design-spec.md` (Round D2), `solution-revision-record.md` (SR-009 withdrawn, SR-010), `evidence/implementation/IMP-D2-*` | `autobyteus-web/docs/agent_management.md` (kept); `docs/design-cases.md` case 36 (the lesson of the withdrawn design) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The boolean `peerRun` prop of `UserMessage`, the feed and the event monitor (a peer run's messages all showed the icon, and 677's marks were ignored there) | `peerRunNode` (the node that runs the run, from `remoteRunFileNode`) and the rule in `UserMessage.vue` | `agent_management.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Round D2 sections of the handoff summary, the release/deployment report and the revision record, then finalization.
- Notes: Round E's delivery appends `DR-006`.

---

# Docs Sync Report — Round E

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`). This section covers **Round E** (E-1 to E-9): load-sensitive tests without their races, and two product changes found by the follow-ups of Round A and B (a named process-table cause for the AGY Stop, and direct peer requests without keep-alive). Round E2 (the implementer's work from autobyteus-661's follow-ups, with its own design SR-013 and SR-015) is a later round and its code is **not** in this delivery.
- Trigger: API/E2E's handoff, `API-REV-E1` `Pass` (94 %), Round E, direct route (`task_size` Medium, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-E1` (`71851cea6e`), E-7/E-8 (`960a28f887`, SR-012), E-9 (`c4fbff6be3`, SR-014), API/E2E's commit `1ea93b1ac6`.
- Bootstrap base reference: `origin/personal` `fb362a7e57` at the start of Round E (my Round D2 record).
- Integrated base reference used for docs sync: `origin/personal` `fb5ee68322` (autobyteus-661, 688 and later; beta.7 and autobyteus-39), which the implementer had already merged into the ticket branch (`98530a1f99`) and API/E2E validated after; nothing newer had arrived at delivery.
- Post-integration verification reference: `evidence/delivery/` (`DEL-F01` to `DEL-F03`).

## Why Docs Were Updated

- Summary: Round E changes two behaviors that long-lived docs describe. `antigravity_cli_runtime.md` said the AGY Stop "lists the process table once", and did not say how a failed discovery reads; the Stop now reads once more on a timeout and its error names the cause. `remote_collaboration.md` describes how the `PeerClient` reaches a peer through the `PeerConnector` and did not say that a direct request opens its own connection. Delivery updated both. The strict-mode statement in `TESTING.md` is a project rule file and is recorded as a proposal.
- Why this should live in long-lived project docs: a later change to the AGY Stop's process-table read must keep the retry-on-timeout rule and the named cause, and a later change to the peer connector must keep direct peer requests off pooled keep-alive sockets (a pooled socket to a peer restarted at the same address fails the next request), or find another way to avoid the stale socket.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` (§ Stopping AGY also stops its background commands, step 1) | It describes the Stop's process-table read ("lists the process table once … 2 s timeout") | `Updated` | A read that timed out is read once more with the same limit (E-7); an exit or a spawn error is not retried; when the discovery still fails the Stop's error names the cause ("AGY exact background ownership discovery remains unconfirmed: ps did not answer within 2 s", or `ps exited with <code>`, `ps could not start (<code>)`; E-2). Checked against `process-tree.ts` (`readProcessTable`, `processTableTimedOut`) and `agy-stream-process.ts` (`readProcessTableOnceMoreOnTimeout`, `causeOf`) |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` (the `PeerClient` item) | It says the `PeerClient` reaches the peer "through `PeerConnector` (directly at `address`, or … only through the network relay)" | `Updated` | Added: a direct request opens its own connection (a dispatcher without keep-alive: `new Agent({ pipelining: 0 })` in `PeerConnector`), so none reuses a socket to a peer that restarted at the same address; a relayed request keeps the relay's dispatcher (E-9, FU-A4) |
| `autobyteus-server-ts/docs/modules/agent_execution.md` (the shutdown process-tree sweep), `autobyteus-web/docs/electron_packaging.md` (the 2 s process-table read) | They mention the same process-table helper | `No change` | The shutdown sweep and its 2 s limit are unchanged by Round E; only the AGY Stop reads once more on a timeout |
| `TESTING.md` (§ Test vault, line 428: "`AUTOBYTEUS_LIVE_STRICT=1` turns them into failures") | E-5 makes the live Claude suites skip with a named capability; API/E2E's OBS-E1 found the strict switch has no effect in the server's integration live tests | `No change` (PM rule: not changed without the founder, the ticket is not about it). **Proposal below** | `tests/setup/test-environment-isolation.ts` deletes every variable outside its allowlist in `tests/integration`, and `AUTOBYTEUS_LIVE_STRICT` is not on it, so the sentence does not hold for those suites |
| `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` | Round E changes none of them |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add; the Solution Designer's SR-014 (a "no product change" design reversed by API/E2E's reproduction) is theirs to record if they judge it a lesson |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/antigravity_cli_runtime.md` | Behavior | The Stop's process-table read repeats once on a timeout; a failed discovery's error names the cause | E-2, E-7 (FU-A2) |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | Behavior | A direct peer request opens its own connection; a relayed one keeps the relay's dispatcher | E-9 (FU-A4) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A stale pooled socket after a peer restarts | Node's pooled `fetch` socket can go stale when the client's event loop is busy across the peer's restart (reproduced: global `fetch` failed 11 of 24 worst-case trials, the pooled `http` client 24 of 24, a no-keep-alive dispatcher 0 of 24). A retry was rejected because not every peer request is deduplicated by its receiver (pieces, owner commands) | `evidence/implementation/IMP-E4-trace/`, `evidence/api-e2e/API-F03-peer-restart-trace/`, `API-F07-e9-connector/`, SR-014 | `remote_collaboration.md` (updated) and the comment on `PeerConnector.direct` |
| What a Stop's failure should say | The failure of the AGY Stop's group discovery is the process table's: timed out, exited, or could not start | `evidence/implementation/IMP-E2-01-red-green.log`, `IMP-E7-01-red-green.log`, `evidence/api-e2e/API-F01-ps-cause/` | `antigravity_cli_runtime.md` (updated) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Direct peer requests on `fetch`'s default pooled dispatcher (`dispatcher: null`) | A `PeerConnector` dispatcher without keep-alive (`PeerTarget` `direct` now carries it) | `remote_collaboration.md` |
| The Stop's generic "AGY exact background ownership discovery remains unconfirmed." | The same message followed by the process table's cause | `antigravity_cli_runtime.md` |
| The live Claude suites' gate on `RUN_CLAUDE_E2E=1` and a vault being given | `RUN_CLAUDE_E2E=1` alone, with a per-test capability check that skips with the missing secret id | the helper (`live-claude-home.ts`); `TESTING.md` § Test vault already says it |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Round E sections of the handoff summary, the release/deployment report and the revision record, then finalization.
- Notes: Round E2's delivery appends `DR-007`.

---

# Docs Sync Report — Round E2

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`). This section covers **Round E2** (E2-1 to E2-6: autobyteus-661's follow-ups, a base test failure and strict live mode). Round E3 (a Remove/Unpair outcome and a desktop node's version; design SR-017 and `3a185a81a3`, code `8754accb99` already on the ticket branch) is a later round and is **not** in this delivery.
- Trigger: API/E2E's handoff, `API-REV-E2` `Pass` (95 %), Round E2, direct low-risk route (`task_size` Small, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation `IR-E2-1` (`a6ce3141e1` with `c66b5f09a2`), E2-5 (`1d7b13c589`, refined `770cc00f6f`, SR-015 and SR-017), E2-6 (`fe3f7a5c1f`, SR-016), API/E2E's commit `4ed2fe446a`.
- Bootstrap base reference: `origin/personal` `9c8ed2856e` (my Round E record), which the implementer merged into the ticket branch (`fb2e509887`) before E2's handoff.
- Integrated base reference used for docs sync: `origin/personal` `9c8ed2856e`; nothing newer had arrived at delivery.
- Post-integration verification reference: `evidence/delivery/` (`DEL-G01` to `DEL-G03`).

## Why Docs Were Updated

- Summary: Round E2 writes one long-lived doc itself, the new subsection of `private_network.md` ("What the program opens, and why nothing is exposed to the public internet"), and adds a dated clarification to one archived record (autobyteus-661's REQ-014). Delivery checked both and made no edit of its own. E2-6 makes TESTING.md's existing strict-mode sentence true for the server's live suites, so no rule change is needed, and the Round E proposal about that sentence is withdrawn.
- Why this should live in long-lived project docs: a later reader of the Private Network design must be able to see which sockets the network program opens and why none is a public service, with each fact tied to the program's code or its pinned dependency, so a change to the program or an upgrade of `tailscale.com` can be rechecked against it.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/private_network.md` (the new subsection) | The ticket's own addition (E2-4), 34 lines with 18 citations | `No change` (the ticket's own edit, kept) | API/E2E fetched each of the 18 cited lines at `AutoByteus/autobyteus-network` `25f22aa` and `tailscale/tailscale` `v1.106.1` and all match (`API-G04-docs-citations/cited-lines.txt`); delivery re-fetched three itself and they match: `relay.go:104` (`net.Listen("tcp", "127.0.0.1:0")`), `tsnet.go:1349` ("Listen announces only on the Tailscale network."), `magicsock.go:2354` (`payload, ok := di.sharedKey.Open(sealedBox)`) |
| `tickets/done/autobyteus-661-private-network/requirements-doc.md` (REQ-014) | The ticket's own edit (E2-4): an archived record gains a dated clarification | `No change` (the ticket's own edit, kept) | One line added to the REQ-014 row, after its original text: "*Clarified 2026-12-02 (autobyteus-685): applies to listening services; WireGuard's UDP transport (magicsock) is inherent and accepts only authenticated peer packets.*" The original text is untouched; the design asked for exactly this ("a record clarification asked by the Task, not a project rule file"). Delivery read it as a ticket record, not a rule file, and flags it in the report |
| `TESTING.md` (§ Test vault, "`AUTOBYTEUS_LIVE_STRICT=1` turns them into failures") | Round E's OBS-E1 said it did not hold in the server's integration live suites | `No change` | It is now true: E2-6 adds the variable to `TEST_ENVIRONMENT_ALLOWLIST` (`tests/setup/test-environment-isolation.ts`), and `API-G06` shows strict mode failing the three live Claude suites with a key-less vault and skipping without it. The proposal in Round E's report about this sentence is withdrawn |
| `autobyteus-server-ts/docs/design/data_migration_guideline.md` and the migration docs | E2-5 changes the registry-order test's synthetic dates | `No change` | Test code only; no migration, no rule of the guideline changes; BASE-E1 (the test failing on `personal` since beta.7) is resolved |
| `DESIGN.md`, `RELEASE.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` | Round E2 changes none of them (`git diff --name-only origin/personal 770cc00f6f` lists none); no product source either |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| (the ticket's own edits, kept) `private_network.md`; 661's `requirements-doc.md` REQ-014 | What the program opens; a dated clarification | as above | E2-4 (661 / 692 docs) |
| (delivery) none | | | |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| What the network program opens | One loopback TCP listener, the tsnet-only port 8000 (not an OS socket), two magicsock UDP sockets on all interfaces (authenticated WireGuard, sealed disco, replies to its own STUN only), outbound HTTPS to the control server and DERP; so REQ-014 holds | `design-spec.md` (E2-4), `evidence/api-e2e/API-G04-docs-citations/` | `private_network.md` (the ticket's own subsection) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| A hard-coded `20261130_a` in the registry-order test's rule cases (overtaken by beta.7's released `20261201_…`) | A released list defined in the test (`["20200101_a" … "20200105_e"]`), so no release can make the cases stale | the test's comment; the case's own assertions |
| The sandbox expiry case's 200 `setImmediate` ticks | `vi.waitFor` on the record's final state with a named 5 s limit | the case's comment |
| The two-server file's `lsof`/`pgrep` lookup by PATH | `liveProcessCwds` (`tests/e2e/helpers/process-liveness.ts`), absolute paths, a missing tool fails naming it | the helper and its spec |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Round E2 sections of the handoff summary, the release/deployment report and the revision record, then finalization.
- Notes: Round E3's delivery appends `DR-008`.

# Docs Sync Report — Round E3 (the ticket's last round)

## Scope

- Ticket: `followups-685` (Project Task `autobyteus-685`). This section covers **Round E3** (E3-1: Remove/Unpair says what happened, and the desktop's credential revocation is a step with its real outcome; E3-2: a desktop app's node shows its server version), the **last round**: the ticket is archived to `tickets/done/followups-685` with this delivery.
- Trigger: API/E2E's handoff, `API-REV-E3` `Pass` (95 %), Round E3, direct route (`task_size` Medium, `architectural_risk` `Low`; the architecture-review, source-review and test-code-review documents for this round are `N/A — not applicable`). Design `3a185a81a3` (SR-018) and note `31dc73d22f`; implementation `8754accb99`; API/E2E's report `6c4092c4d5` (applied to the delivery branch as `f40297fd0f`).
- Bootstrap base reference: `origin/personal` `5dd41fbd33` (my Round E2 finalization record), which the ticket branch did not contain; delivery merged it into the delivery branch (`8d69321301`, ticket documents only).
- Integrated base reference used for docs sync: `origin/personal` `5dd41fbd33`.
- Post-integration verification reference: `evidence/delivery/` (`DEL-H01` to `DEL-H05`).

## Why Docs Were Updated

- Summary: E3 changes what the Nodes page shows (a removal step's outcome and a revocation step; a desktop app's node's version) and the registry IPC's answer (`upsert-node-registry` now answers `{ snapshot, revocation? }`). The implementer already updated `autobyteus-web/docs/settings.md` (two places). Delivery checked those against the code, found one description left incomplete (the connector's plan list did not name the new desktop-only step), and completed it.
- Why this should live in long-lived project docs: a reader of the Nodes page's Remove, or of the registry IPC, must learn that the removal's goal is "the record is absent", that the desktop revokes this app's access as its own step, and where a node's version comes from.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` (the server-update cell, ~lines 428–436) | E3-2 changes what the cell shows | `No change` (the ticket's own edit, kept) | Checked against `node-update-routes.ts` (`embeddedServerVersionFromEnvironment`, `AUTOBYTEUS_RELEASE_VERSION`, trimmed, null when absent) and `baseServerManager.ts` (the desktop passes `launchConfig.releaseVersion`): "Server `<version>`" for a desktop app's node, "Server version unknown" for a server given none |
| `autobyteus-web/docs/settings.md` (changes on both nodes, ~lines 500–525) | E3-1 changes the removal steps and the registry IPC | `Updated` by delivery (one clause) and the ticket's own paragraph kept | The implementer's paragraph (a removal step means "the record is absent"; `PEER_NOT_FOUND` is done; "refused the change: <reason>" versus the cause; "Revoke this app's access on <node>"; `upsert-node-registry` answers `NodeRegistryChangeResult.revocation`) matches the code (`absentAlready`, `revocationFailure`, `revokeRemoved`, `nodeConnectService.nodeRemoved`). The sentence listing the plan's steps ("Unpair and Remove: remove here, remove there, remove from the list") did not name the new step, so delivery added "and for Remove in the desktop app, revoke this app's access" |
| `autobyteus-web/docs/settings.md` ("lists its steps only when one fails") | OBS-E3-1 (API/E2E): a successful Remove closes without listing steps | `No change` | The sentence is true to the code (`NodeChangeDialog.vue:19`) and E3 did not change it; whether success should list steps is follow-up FU-E3-1, for the Solution Designer |
| `autobyteus-server-ts/docs/features/remote_access.md` (line 72) | It describes `/rest/node-update` as "a Docker node's server package version and in-place update" | `No change` | Still true; the route's embedded-server answer is a field of the same existing response, documented in `settings.md` and in the route's own comment |
| `autobyteus-server-ts/docs/modules/node_desktop.md`, `sandboxes.md` | They name embedded servers and `AUTOBYTEUS_RELEASE_VERSION` | `No change` | `node_desktop.md`: an embedded server has no node desktop, unchanged. `sandboxes.md`: the desktop gives the embedded server the variable (DESIGN rule 9), unchanged; E3-2 reads the same variable |
| `autobyteus-web/docs/electron_packaging.md` ("Automatic Node Updates") | It describes `GET /rest/node-update?target=V` as the auto-updater's query | `No change` | The auto-updater acts only on `inPlaceUpdate: "available"`; the embedded answer stays `unavailable`, so no pass changes |
| `DESIGN.md` (rule 9 exception, C1) | E3-2 fills a field of a frozen contract | `No change` | The answer's shape is unchanged (`version` already existed, `null` for this case); the design (SR-018) and the requirements' AC-E3-3 say so |
| `TESTING.md`, `RELEASE.md`, `AGENTS.md` (project rule files) | The skill's list of project documents | `No change` | Round E3 changes none of them (`git diff --name-only origin/personal HEAD -- . ':!tickets'` lists none); delivery changed none (PM rule) |
| `docs/design-cases.md` | Delivery checks it for a design miss found during the round | `No change` | None for delivery to add (case 36 is the Solution Designer's, from Round D2, and stays) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| (the ticket's own edits, kept) `autobyteus-web/docs/settings.md` | The server-version cell; the removal-step rule, the revocation step and the registry IPC's answer | as above (+16 −2 lines) | E3-1, E3-2 |
| (delivery) `autobyteus-web/docs/settings.md` | One clause in the plan's step list | "and for Remove in the desktop app, revoke this app's access" | the list was incomplete next to the ticket's own paragraph |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A removal step's goal is "the record is absent" | A node answering that it has no such peer already has the goal; this node's unpair tells the other node, which removes this node first, so "remove there" then finds nothing | `design-spec.md` (E3-1), `evidence/api-e2e/API-H01-specs/` | `settings.md` |
| The credential revocation is an outcome the caller waits for | The desktop's `upsert-node-registry` changes the list first, then awaits the revocation and answers it; the list change stands either way; the credential is forgotten here either way | `design-spec.md` (E3-1), `evidence/api-e2e/API-H03-desktop-remove/` | `settings.md` |
| Where an embedded server's version comes from | The app starts its server with its own release in `AUTOBYTEUS_RELEASE_VERSION`; the route answers it; a server given none answers `null` | `design-spec.md` (E3-2), `evidence/api-e2e/API-H03-desktop-remove/embedded-node-update.txt` | `settings.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| A fire-and-forget `nodeRemoved` (`void this.nodeAccess?.nodeRemoved(…)`) and `upsert-node-registry` answering the list alone | `revokeRemoved` awaits the revocation; the IPC answers `NodeRegistryChangeResult` (`{ snapshot, revocation? }`) | `settings.md`; `types/node.ts` (`NodeCredentialRevocation`) |
| The `removeLeftThere` flag deciding the failed-removal summary | `partialText`, which names a refusal by its reason and says "could not be reached" for `PEER_UNREACHABLE` only | `settings.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the Round E3 sections of the handoff summary, the release/deployment report and the revision record, the ticket-level release notes and summary, archiving, then finalization.
- Notes: this is the last round; `DR-008` is the ticket's last delivery revision.

# Docs Sync Report — Round H

## Scope

- Ticket: `followups-685` (autobyteus-685). This section covers **Round H** (H1: a tab picked while no run is shown stays; H2: one stale doc bullet).
- Trigger: code review's handoff after the test-code review `CRR-004` `Pass`; API/E2E `API-REV-H3`/`H3a` `Pass` 95 %. `task_size: Small`, `architectural_risk: Low`, direct.
- Bootstrap base reference: `f40cb87d18`.
- Integrated base reference used for docs sync: `origin/personal` `7a1ae3d340`, merged as `ffc81e87d8`.
- Post-integration verification reference: `evidence/delivery/DEL-I01` to `DEL-I05`.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/chat.md` | owns the contextual default tab (D-17) | `Updated` (implementation) | The added sentences match `useRightSideTabs.ts` and REQ-H1 as SR-020 words it |
| `autobyteus-web/docs/agent_execution_architecture.md` | REQ-H2 | `Updated` (implementation) | The bullet matches the header comment of `agentRunStreamReconnection.ts` and the section's table; no other copy of the old claim in the docs |
| `autobyteus-web/docs/workspace_layout.md` | "a scope change keeps Projects selected" | `No change` | Still true: the Projects rule is unchanged |
| `autobyteus-web/docs/file_explorer.md` | relies on an explicit pick surviving a fresh tabs host's default | `No change` | Still true: the no-host path is unchanged, apart from not holding the pick past the scope it was applied to |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | project rule files | `No change` | Round H changes none of them |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/chat.md` | Behavior | when a picked tab stays and when the next run gets its default | H1 |
| `autobyteus-web/docs/agent_execution_architecture.md` | Correction | the agent run's catch-up is the stream's first snapshot | H2 |

Delivery changed no long-lived doc in this round.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize.

