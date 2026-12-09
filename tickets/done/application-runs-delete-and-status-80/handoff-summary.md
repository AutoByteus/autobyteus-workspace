# Handoff Summary — autobyteus-80 (application runs: delete and live status)

## What Changed For The User

- **Lead Radar:** every search (done, failed, stopped, running) has **Delete**, with a confirmation; the search, its leads, drafts, companies and Tavily rows, and its agent run go. A running search is stopped first. If AutoByteus cannot delete the run, the search stays and the page says why; deleting again completes it.
- **Every application:** the SDK's `context.agentExecution.delete(bindingId)` deletes a run the application started (agent, or team with its members): run folder, memory, history row, memory-search entry, delegated ad-hoc Tasks, binding and its events. Idempotent; another application's or the user's run is never touched. Documented in `docs/custom-application-development.md`.
- **Run view and Runs list:** an application's agent or team run shows its real status live (no more "Offline" while it works), for the team and each member too, and stays read-only. The Runs list still refuses to delete an installed application's run, now with a message naming the app.
- **Under the hood:** application runs no longer run on a separate copy of the run machinery; every run is on one machinery and keeps its starter's rules (an application run: the app's tools, no integrations, outside the user's collaboration, also after a restart and after its app is removed).

## Classification And Route

- `task_size`: `Large`; `architectural_risk`: `High`; route: `Reviewed` (architecture review through ARCH-REV-009, code review CRR-005, API/E2E API-REV-002, test-code review CRR-007).

## State Delivered In This Round (DR-001)

- Ticket branch `autobyteus-80-application-run-lifecycle`: code `db89ac26d3`, tests `5d4ed954e3`, review record `fc7ef334b6`; latest base `4c02f94631` merged as `9fe7feff81` (merge, no conflicts; incoming: `README.md` and one image only).
- Post-integration checks: see `release-deployment-report.md` (both typechecks at baseline, `tests/architecture`, `scripts/tests`, Dockerfile checks, licensing, hygiene, Secret Gate, SDK `verify` run on the pushed branch).
- Verification: from the evidence, every acceptance criterion proven (table in `release-deployment-report.md`); no user check needed.
- Finalization: the platform change is merged into `personal` as `fda5669b25` (`--no-ff`, Secret Gate passed, SDK `verify` passed on it); the user's checkout is fast-forwarded.
- Lead Radar branch `autobyteus-80-delete-searches` (`961567b`, 3 commits ahead of `main`): not merged in this round, by DEC-004's order.

## Released In DR-002 (DEC-004, DEC-009, DEC-010)

1. **AutoByteus beta `v1.5.16-beta.2`**: https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.16-beta.2. Desktop, Android and Docker are out. The iOS TestFlight upload is deferred by the user (FU-015: `gh run rerun 48352663161 --failed`). Codex was waived in the release smoke check.
2. **SDK 0.1.3 on npm** (`application-sdk-v0.1.3`): minimum AutoByteus 1.5.16-beta.2, compatibility row added, registry install verified.
3. **Lead Radar 1.1.0**: https://github.com/AutoByteus/autobyteus-lead-radar/releases/tag/v1.1.0 (SDK `^0.1.3`, needs AutoByteus v1.5.16-beta.2). It is in the signed listing (https://github.com/AutoByteus/autobyteus-applications/pull/5), so users can update from Settings → Applications. The real-Tavily search was waived (DEC-010).

## Known Risks And Follow-ups

- Web parser now requires `agentActivityRevision`: running applications of an older remote node are dropped from the list (implementation handoff, Known Risks).
- Lead Radar's Delete on an older AutoByteus fails with the node's error; FU-001 would let the listing gate it.
- Follow-ups FU-001…FU-014 in `follow-ups.md`; FU-003, FU-010, FU-012 and FU-013 are sent, FU-007 was done in this ticket.
- Live-model turns were not run (Codex quota, FU-014's rejected Anthropic key); AC-012 rests on the evidence its verification intent names.

## Documents

- `docs-sync-report.md`, `release-deployment-report.md`, `delivery-revision-record.md`, `release-notes.md` (this folder).
