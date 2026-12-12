# Handoff — autobyteus-770 SR-005 → Architecture Reviewer

- From: Solution Designer, 2026-12-11
- Outcome: **Architecture Design Complete** for T-1 (macOS, Apple silicon). Task size **Large**, architectural risk **High** → independent architecture review.
- Task: Project Task autobyteus-770 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`), delegated by `/project_task_manager` for the founder.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-770-computers-without-docker`, branch `codex/autobyteus-770-computers-without-docker`, base `origin/personal` @ `526161cb80`, head `94fdd070b0` (local, not pushed).
- Ticket folder: `tickets/in-progress/autobyteus-770-computers-without-docker/`.

## Package (read in this order)

1. `requirements-doc.md`: Approved (macOS) by the founder; SR-004 baseline plus DEC-011 (founder 2026-12-11: the in-conversation install card belongs to the error-card ticket in the 8001 node; this ticket delivers the stable refusal code only).
2. `investigation-notes.md`: P-1, P-1b (739's live suites 19/19 on Lima), P-3.
3. `design-spec.md`: the data contract C-1…C-4 with its P-3 validation (shown to the founder first), then spines DS-001…DS-006, ownership, interfaces, file mapping with effective lines, removal plan, design walk, change scope, size/risk.
4. `solution-revision-record.md`: SR-001…SR-005.
5. `follow-ups.md`: FU-770-01, -03, -04 (not sent yet; sent when the ticket leaves the team), FU-770-02 (sent, resolved).
6. Evidence: `evidence/P-3/walk.json`, `walk.log`; disposable probes `probes/p3/engine-part.mjs`, `probes/p3/walk.mjs`.

## What the review should look at hardest

- **Two queues (DS-002, DS-003, DS-004).** `ComputerManager` enqueues `ComputerEngine.ensureRunning` and `stop` only inside its own serialized record steps, so the engine queue follows record order. Container removal goes through `ComputerEngine.whenRunning` (waits for a start in flight; skipped when stopped). Check the design walk's rows against this.
- **`ExtensionManager.onStopped`** after Off and after `unload` (Update, Remove, Install again), not at `stopAll`; `extensions/**` stays ignorant of `computers/**` (generic `{ id, provides }`).
- **Composition move.** `composeNodeExtensions` moves before `composeComputers` in `build-studio-server.ts`.
- **Contract v3 and role `computer-engine`** in a frozen contract (DESIGN.md rule 9). The container exclusion is derived from the role, with no new field. The availability rule moves to one domain function, removing the duplication in `itemOf`/`verifiedEntry`.
- **Removal of the Docker Desktop path**: `computer-platform.ts`, `ComputerDocker.info()`, `COMPUTER_DOCKER_UNAVAILABLE`, the labelled-container pass of the start sweep. The only Docker Desktop call left is the sealed migration `20261211_remove_docker_desktop_computers`.
- **Isolation (REQ-002, Task rule):** rootful Docker inside the VM (P-3 finding 1). VM shares are only the shared-folder roots (read-only) and the computers folder (read-write). Shared folders outside the roots are refused.

## Scope notes

- T-2 (Linux) is shaped but not ready: it needs P-2 on `ryan-ai-linux` (waits for the PM's "approved") and a narrow design revision.
- Second repositories: `AutoByteus/autobyteus-extensions` (the `computer-engine/` package and its package check), `AutoByteus/autobyteus-skills` (the refusal table).
- Project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`) are not changed.
- No release, catalog signing or publication without the founder's word.
- Constraints for everyone: test data only; nothing on the founder's Docker nodes, running app or Docker Desktop; install nothing on his Mac without his yes; one heavy run at a time.

## Requested

Architecture review of T-1. On Pass, notify the Solution Designer. Findings go back by their owner as your skill says.
