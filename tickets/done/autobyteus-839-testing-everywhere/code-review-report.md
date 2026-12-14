# Code Review Report: autobyteus-839

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Route: `Direct API/E2E` (Medium / Low; no implementation source review was selected, so this is the first code-review result)
- Trigger: API-REV-001 `Fail` (`api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`, committed in `d94e0a56ed`). Validated heads: Lead Radar `bba0c63`, Proofline `8197053`, website `5705a4f`. No durable test changed, so no test-code review.
- Requirements Doc Reviewed As Context: `requirements-doc.md` (REQ-002, REQ-005, AC-001, AC-004, AC-007, Scope Guardrail)
- Design Spec Reviewed As Context: `design-spec.md` (SR-002), Appendix B "What Runs, Lead Radar"
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (repository table, bases and heads)
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- Failing Case IDs: E-07 (REQ-002, AC-001, AC-007), E-14 (UC-005, REQ-005)
- Failure Evidence Paths: `evidence/api-e2e/E-07-trial-merge-website.txt`, `E-09-real-node.txt`, `E-13-upgrade.txt`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Task size / architectural risk: `Medium` / `Low`, confirmed (both findings are bounded; neither changes the route)

## Scenario Basis

- S-1 (F-1): the ticket's change is merged into each repository's `main` (AC-007), and there every test file sits under exactly one folder line (AC-001). Supported normal scenario: the requirements' own acceptance criteria.
- S-2 (F-2): an engineer picks the Lead Radar groups `database` or `page` and runs that group's real-node folder with the command TESTING.md "What Runs" gives (UC-005, REQ-005). Supported normal scenario.

## What The Reviewer Verified

### F-1: the website's base moved during implementation

- The website's `origin/main` moved from the branch base `5827380` to `19b5f83` (Apps page merge, reflog `10:32:47 +0100`) and then to `6346051` (`10:41:26`). The ticket's website commits run from `2406532` (`10:35:38`) to `5705a4f` (`10:45:55`), so main moved while the ticket was being implemented. The implementation handoff records no base check for the website at handoff time.
- `git diff --name-status 5827380 origin/main` adds `tests/browser/apps-page.test.ts`, `tests/built/applications.test.ts` and three tests under `tests/server/applications/`. It also adds the helpers `tests/built/shift-clock.mjs` and `tests/fixtures/application-listing.ts`, and modifies `tests/browser/homepage-apps.test.ts`, `tests/built/blog-publishing.test.ts` and `tests/built/load-built-app.ts`. The modified files auto-merge into their moved paths (E-07).
- The ticket's `TEST-CATALOG.md` has no group or line for the Apps page, so the merged tree fails the catalog check with exactly the 5 new tests. That is the check doing its job (AC-002), not a defect in it. `DESIGN.md`, `README.md` and `TESTING.md` conflict because both sides edited the same lines: the ticket's layer paths, and main's Apps-page rules and test paths.
- Lead Radar's and Proofline's mains equal their bases (API/E2E, E-07).
- Origin: base drift, not an error in the ticket's code. It still belongs to this ticket: AC-007 needs the merge, and AC-001 must hold on the merged `main`.

### F-2: Lead Radar's "What Runs" command skips two suites and still exits 0

- `TESTING.md:127-129` (Lead Radar `bba0c63`) gives one command per group folder: `RUN_LEAD_RADAR_E2E=1 AUTOBYTEUS_SERVER_DIR=<built autobyteus-server-ts> npx vitest run tests/e2e/<group>/ --no-watch`, plus `AUTOBYTEUS_WEB_DIR` for `page`. This is `design-spec.md` Appendix B, word for word.
- Under that environment:
  - `tests/e2e/database/upgrade-from-1.1.0.e2e.test.ts` needs `AUTOBYTEUS_BASE_SERVER_DIR` and `LEAD_RADAR_110_RELEASE_FILE` (its header, `:15-16`; read at `:29`, `:31`). The folder therefore exits 0 with `1 skipped (1)`.
  - `tests/e2e/page/lead-radar.phone.e2e.test.ts` skips without the phone bundle: `describe.skipIf(!e2eEnabled || !webDir || !fs.existsSync(phoneBundle))` (`:67`), built by `pnpm -C autobyteus-web build:mobile-web` (header `:5-7`). The folder exits 0 with `9 passed | 1 skipped`.
  - E-09 shows both. With the missing inputs, both suites run and pass (E-09, E-13).
- An engineer who follows the documented command records a Pass for a picked group whose suite did not run. That is the silent pass REQ-005's "slow layers chosen by group" is meant to prevent.
- Secondary: `npx vitest run tests/e2e/page/` starts the browser and phone suites together, because Vitest runs files in parallel and `vitest.config.ts` sets no file parallelism. `TESTING.md:194` (Rules) says "One heavy run at a time… run the two suites one after the other, not together". The folder command contradicts that rule. They passed together here (10/10), so this is a consistency problem, not a failure seen.
- Origin: the text the design prescribes. The base TESTING.md never documented the phone and upgrade suites' gates (FU-002, recorded by the Solution Designer as outside this ticket). The new by-folder command, however, is this ticket's, and it is what turns the missing gates into a silent pass.

## Origin And Classification

| ID | API/E2E | Origin | Classification | Owner |
| --- | --- | --- | --- | --- |
| CR-001 | F-1 | Base drift during implementation; the merged tree needs the incoming Apps-page tests placed in the catalog | `Local Fix` | Implementation |
| CR-002 | F-2 | `design-spec.md` Appendix B "What Runs, Lead Radar", copied into Lead Radar `TESTING.md:127-129` | `Design Impact` | Solution Designer |

- I agree with API/E2E's preliminary classification of both.
- Review gap: none. On the direct route no source review ran. CR-001 could have been caught by a base check at implementation handoff (main had moved about four minutes before the last commit). CR-002 needed someone to run the documented command against the suites' own gates.

## Findings

- **CR-001 (Medium, category 1), Local Fix (implementation), protects AC-001, AC-007.** Merge the website's `origin/main` (`6346051` or later) into `codex/autobyteus-839-testing`, then:
  - give the Apps page a group in `TEST-CATALOG.md` by the catalog's own procedure;
  - move `tests/browser/apps-page.test.ts`, `tests/built/applications.test.ts` and the `tests/server/applications/` tests into that group's layer folders, and fix their relative imports (`tests/fixtures/application-listing.ts`, `tests/built/load-built-app.ts`, `shift-clock.mjs`);
  - resolve `DESIGN.md`, `README.md` and `TESTING.md` so that both sides' content stays and every test path named is a moved path. Main's DESIGN.md Apps-page bullet names `tests/built/applications.test.ts` and `tests/browser/apps-page.test.ts`.

  Rerun for the merge, where the two sides meet: the website's every-change layers, plus the browser folders of the Apps-page and `homepage-apps` groups. Record a base check of all three repositories at handoff.
- **CR-002 (Medium, category 1), Design Impact (Solution Designer), protects UC-005, REQ-005, AC-004.** Appendix B's Lead Radar by-group command must run every suite in the picked group's folder, or say what else a suite needs. For example, say that each suite's gate is in its file header, name the inputs `database` (`AUTOBYTEUS_BASE_SERVER_DIR`, `LEAD_RADAR_110_RELEASE_FILE`) and `page` (`AUTOBYTEUS_WEB_DIR`, the phone bundle from `build:mobile-web`) need, and state that a skipped suite has not run. Also make the `page` command keep Rules' one-heavy-run-at-a-time, for example by running its files one after the other. The Solution Designer decides the wording, and whether FU-002 is absorbed here. Then implementation updates Lead Radar `TESTING.md` to match.

## Follow-ups

- Follow-ups this review added: None. FU-002 (Lead Radar "Test Layers" lists two of five real-node suites) is related to CR-002; the Solution Designer decides whether CR-002's revision covers it.

## Recommended Recipient

`/solution_designer` (Design Impact rule). CR-001 is an implementation Local Fix and can go in the same implementation round as CR-002's text change.

## Latest Authoritative Result

- Review Decision: `Fail` (API/E2E failure-origin review, CRR-001)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` (S-1, S-2)
- Score: no scorecard for a failure-origin round
- Failure Origin: CR-001 `Local Fix` (implementation; base drift); CR-002 `Design Impact` (design Appendix B)
- Recommended Recipient: `/solution_designer`
