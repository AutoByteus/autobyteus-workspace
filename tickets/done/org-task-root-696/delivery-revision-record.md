# Delivery Revision Record

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | API/E2E: ready for delivery after `API-REV-001` `Pass` (95 %), on implementation `IR-001` (2026-12-02), direct route, `Small` / `Low`; the founder's working rules of 2026-12-02 and the merged TESTING.md / RELEASE.md rules applied | N/A | **Delivered**: `origin/personal` had moved by 24 commits (autobyteus-623), so the base was merged into a delivery branch and the merge's rerun plan run in delivery's own checkout on the committed merge tree (both typechecks, the ticket's unit specs and change-feed e2e, SDV-06 on a fresh server build); the rest stands; docs synced; ticket archived; release notes written; no release | `handoff-summary.md`, `docs-sync-report.md`, `release-deployment-report.md`, `release-notes.md`, `follow-ups.md` (FU-004), `evidence/delivery/` (`DEL-J01` to `DEL-J06`) |

## Revision Entries

### DR-001 — autobyteus-696: a Task an Org delegated opens its worker from its card

- Delivery round and trigger: first and only delivery round; API/E2E's handoff after `API-REV-001` `Pass` (branch `codex/org-task-root-696`: design `86e773a2ba`, the PM's audit `acdacfedcc` (FU-001), implementation `e17fe407b7` (9 non-ticket files: 5 product, 4 test), API/E2E's `ac1ba2ef13`, the Solution Designer's `16b0cf472f` (FU-002 and FU-003 marked sent, documents only); `task_size` `Small`, `architectural_risk` `Low`, direct route, so the architecture-review, source-review and test-code-review documents are `N/A — not applicable`).
- Triggering upstream report, verification, or evidence: `api-e2e-execution-coverage-report.md` (API-001 to API-005), `api-e2e-revision-record.md` (`API-REV-001`), `implementation-handoff.md` (`IR-001`, IMP-01 to IMP-03), `requirements-doc.md` (REQ-001, REQ-002, AC-001 to AC-004), `solution-revision-record.md` (SR-001). No evidence decision accepted an unverified risk.
- Prior authoritative result (`N/A` for `DR-001`): N/A
- Current authoritative result: `Delivered`
- Docs sync report: `Updated` (`autobyteus-server-ts/docs/modules/projects.md` and `autobyteus-web/docs/projects.md`: what `topRun` is and the Org case; no project rule file)
- Handoff summary: `Updated`
- Release/publication/deployment report: `Updated`
- Release notes: `release-notes.md` written (a user-visible fix; no release asked for).
- Integration and post-integration verification: `origin/personal` was `81e5c8139f` against the ticket branch's base `b624aea78f`: 24 commits, all autobyteus-623's delivery (test and launcher data isolation: 211 non-ticket files, three server source files under `src/config` and `standalone-application-host`, the server test setup, 86 server e2e files, 51 web probe files, the Docker launcher scripts). The merge was clean and shares no file with the ticket's 9. Rerun plan (TESTING.md "Rerun by impact", base refresh; `evidence/delivery/`): cheap gates (both typechecks at baseline; `codegen:check` and `check:contract-dist` not triggered, no GraphQL, generated or contract file changed on either side); no file resolved by hand; the ticket's own tests the base changed or reaches (the server layer's test setup and `src/config` changed, so all of the ticket's server tests: the new unit spec and the projects folder 32 files / 308 tests, the change-feed e2e 8 of 8 under `env -i`; and SDV-06, whose probe the base edited, rerun on a fresh server build: `Pass`, 12 of 12 openings, `failures: []`), and the Projects panel's web specs (35 files / 284 tests); no incoming test exercises the ticket's code (a search found none). Everything else stands with API/E2E's results (whole server E2E, unit and integration suites; the red runs; AC-003's two earlier commits).
- Build inputs and the fresh-start build: `git diff --name-only origin/personal HEAD -- . ':!tickets'` lists the 9 ticket files plus two docs; none a build input; no fresh-start build.
- Verification (evidence judgement or user check) and finalization state: evidence judged `Sufficient` (see the release/deployment report's table). Finalization: see its Finalization Record.
- Terminal return to the Solution Designer: `Eligible` after the finalization record's push, the user's checkout and the cleanup.
- Why this baseline was recorded: the first delivery round of this ticket.
- Next recipient/action: `/solution_designer` (`Delivery Completed`, by `get_handoff_rules`).
- Remaining blockers, rollback concerns, or untested scope: none blocking. Rollback: revert the finalization merge (one resolver and its awaits; nothing stored). Untested: the desktop app's own window; a restart case for an Org top (the unit's stored `containedIn` makes it hold, by code reading and the directory's own tests); the web's other lookups of an Org member's run (FU-001, open, the Solution Designer's); FU-002 and FU-003 on the merged tree (their files were touched by 623 only in how they pass the database location; the cases they fail on are unchanged).
