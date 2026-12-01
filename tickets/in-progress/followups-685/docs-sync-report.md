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
