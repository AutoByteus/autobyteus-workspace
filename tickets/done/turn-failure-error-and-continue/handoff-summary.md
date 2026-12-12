# Handoff Summary

## Ticket

- Ticket: `turn-failure-error-and-continue` (Project Task `autobyteus-83`)
- Route: `Large` / `High`, reviewed route (architecture review `ARCH-REV-013`, code review `CRR-008` Pass 10/10, API/E2E `API-REV-003` Pass 95% (post-repository 91%), test-code review `CRR-009` Pass)
- Solution revisions: through `SR-015`; implementation `IR-006` (product source `84c86ccc0f`); delivery `DR-001`

## What Changed (final integrated state)

- **A failed turn is a stored record and one card.** A turn that ends with an error and no answer writes one `turn_failure` record into the run's raw traces (`TURN_FAILED` live; the same frame replayed from history), so the conversation shows one card at that turn live, after a reload, on the phone and after a restart. A usage-limit card names the runtime, shows the reset time in the viewer's zone and keeps the runtime's message behind a toggle; other failures show the message and what to do.
- **Error status.** `last_turn_failed` travels beside `status`; a run (a standalone agent, a Team member and its Team, an Org unit and its Org) whose latest turn failed reads Error instead of Offline, live or stopped, until a newer turn starts. `status` itself is unchanged: offline still means not live, so Stop, input and restore are as before. A closed Task's worker stays offline.
- **Continue.** The latest failed turn's card offers Continue (`CONTINUE_TURN` / `CONTINUE_TURN_RESULT` on the agent, Team and Org streams). One claim per failure decides between two clients and Model Routing; the continue turn carries "Continue the task where it was left off." and replays nothing and runs no tool. The native runtime keeps a failed call's input (media dropped from the working copy, kept in the conversation).
- **Switch model.** The same card opens the product's model menu with only the models that can run now, a suggestion first (`fallbackLaunchSuggestion`), and "Switch and continue" for a standalone run, a Team member or an Org unit, live or stopped. An Org's unit has no catalog row of its own: `standingOf` answers from its Org's row, so Model Routing's automatic switch and the person's switch work for it, and an archived Org's unit is refused.
- **Shown preface.** A row whose input carried platform text the agent read (the runtime hand-over) offers a collapsed "Show the full message".
- Scope: 730 changed files against the base it started from (source and tests in `autobyteus-ts`, `autobyteus-server-ts`, the three stream-contract packages and `autobyteus-web`, the docs, and the ticket's own records); no Prisma migration.

## Integration And Checks

- Base: `origin/personal` moved from `5fb7eccc55` to `c1c29f4283` during the ticket. Delivery merged it: merge commit `ea9c52e35a` (parents `dc9401a83d` and `c1c29f4283`); one conflict, `docs/design-cases.md`, resolved by renumbering this ticket's three cases to 50-52 (the base's 46-49 kept). The merged state was verified by the rerun plan in `release-deployment-report.md` (cheap gates, rebuild, all 172 own test files, the built-server suites incl. the real-Claude cases and the live Model Router case, the incoming tests that reach ticket files, the phone probe `MSP-83-1..6` with the base's `MSP-781-1..8`, the desktop probe `TF-D-01..07`, four web probes). Everything is green except one incoming probe that is red on the base itself (FU-020).
- Validated state before the merge: API/E2E round 3 `Pass`, overall confidence 95.3%, no category below 90%, every critical criterion directly proven (the delivery's verification table is in the report).
- Delivery gates: `scripts/check_secrets.sh` on the ticket range (115 commits) and on the merged state (116): `PASS`; `check_repository_artifact_hygiene.py` passed; `check_licensing.py` consistent.
- Finalization: merged into `origin/personal` as `cacda6f4ae` (`git merge --no-ff`, tree identical to the verified ticket head), pushed `c1c29f4283..cacda6f4ae`; the user's checkout `/home/autobyteus/workspace/autobyteus-workspace` fast-forwarded to it; worktree and local branches removed.

## Docs Synced

Web: `agent_execution_architecture.md` (new section: the card, Continue and Switch model, the Error status rule; handler entry; error nuance), `agent_teams.md`, `agent_orgs.md`, `projects.md`, `workspace_layout.md`, `remote_access.md`. Server: `run_history.md` (`standingOf`), `agent_runtimes.md` (`fallbackLaunchSuggestion`); the implementation's `run_events.md`, `agent_websocket_streaming_protocol.md`, `agent_execution.md`, `agent_memory.md`, `model_routing.md`, `autobyteus-ts/docs/agent_memory_design.md`, `GLOSSARY.md`, `TESTING.md`, `docs/design-cases.md` kept. `DESIGN.md` and `RELEASE.md`: no change. Details: `docs-sync-report.md`.

## Release

No release: the user did not ask for one and `RELEASE.md` makes none the default; the requirements doc says this ticket ships in a beta only when the founder says so (it would be `v1.5.16-beta.6`, after the Mac-side manager's "go"). `release-notes.md` is written for it. A release is available.

## Residual Risks And What Was Not Tested

- User-only, not testable here: a real phone; a real Codex taking the continue request (the vault holds an Anthropic key only; Codex is driven by a scripted app server); macOS, Windows, signing, and the clean-image Docker step.
- Red in this container and not this ticket's (all recorded in `follow-ups.md`): `FU-007` (14 AGY transport Team/Org cases), `FU-016` (eight gated scripted tests, red on the base `5fb7eccc55` too), `FU-017` (five server E2E tests and five phone-probe media cases: root user, no `ffmpeg`, `sqlite3`, network), `FU-019` (a flaky web unit test), and the new **`FU-020`** (the codex-command-failure-detail browser probe, red on the base `c1c29f4283`, urgent).
- A downgrade was not tested: whether the previous version tolerates a `turn_failure` record in a raw trace (the report's Rollback Criteria).
- Test-code review observation: `TFC-18` reads the feed once per state and depends on a wide timing window; whoever edits it next should poll with `until(orgEntry …)`.
- No accepted unverified risk (`DEC-*`): none of the approved criteria was accepted as unverified.

## Where Things Are

- Ticket folder (archived): `tickets/done/turn-failure-error-and-continue/`
- Execution report: `api-e2e-execution-coverage-report.md`; evidence: `evidence/` (IMP-*, API-*, and this delivery's `DEL-*`: the rerun logs `DEL-rerun-logs.tar.gz`, `DEL-rerun-status.txt`, the TFC / usage-limit / phone / desktop result files, FU-020's base and merged-state files)
- Follow-ups: `follow-ups.md`, `FU-001..FU-020` (the Solution Designer sends them; FU-020 is urgent and was sent to it by message during delivery)
- Delivery documents: `docs-sync-report.md`, `release-deployment-report.md`, `delivery-revision-record.md`, `release-notes.md`
