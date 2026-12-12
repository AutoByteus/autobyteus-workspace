# Delivery / Release / Deployment Report — autobyteus-810 Applications in TypeScript

Status of this file: **DR-002, delivery resumed** after the block of DR-001 (section "Escalation / Reroute" keeps the record
of the block and its resolution). Sections after the finalization are what the delivery will do next; they are marked
`Not started` until done.

## Release / Publication / Deployment Scope

- Ticket `autobyteus-810-applications-typescript`; `task_size` Large, `architectural_risk` High, route `Reviewed` (Code Review).
- In scope by the founder's words (requirements SR-006, REQ-014, AC-012, DEC-010): (1) an AutoByteus `v*` release that carries
  the host and SDK changes, then (2) the npm publication of `@autobyteus/application-sdk-contracts`, `-frontend-sdk`,
  `-backend-sdk` and `-devkit` at the next SDK version (0.3.0; npm `latest` is 0.2.0 for all four), with the devkit's
  minimum AutoByteus version set to that release and the compatibility-table row added.
- **Test-only change outside the product requirements (the PM's request, SR-008):** D-10 / REQ-015 / AC-013, commit
  `e0dd1a4823`, one file, `autobyteus-application-devkit/tests/application-config-terminal.test.mjs` (its PTY driver writes a
  step's input only when it has some). It fixes FU-006 (a test that also failed on the base commit). No product code changed
  for it; the beta and the npm packages do not contain test files.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, as of `ba6c96048c` on the ticket branch (base
  `a8d348cd22` plus this delivery's correction to lines 634-636 and 645-651).
- Deviations from the guide and why: `None` so far.
- Proposed guide fixes, and whether the user agreed: `None` so far (the one correction made, to `RELEASE.md`, fixes a statement
  this ticket made false: `docs-sync-report.md`).

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md` (written when the delivery resumes).
- Handoff summary status: `Not started` (blocked).
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-002` (DR-001 was the blocked baseline)
- Notes: the ticket folder stays in `tickets/in-progress/` while the fix round runs; it is archived at the final delivery.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `a8d348cd22`.
- Latest tracked remote base reference checked: `a8d348cd22` (`git fetch origin` 2026-12-12 17:20 and again before routing; at the resume of DR-002, 17:43: still `a8d348cd22`).
- Base advanced since bootstrap or previous refresh: `No`.
- New base commits integrated into the ticket branch: `No`.
- Local checkpoint commit result: `Not needed` (the Solution Designer's and architecture reviewer's finished documents were
  committed as `c965ccf2b0`; nothing of the reviewed state was at risk).
- Integration method: `Already current`.
- Integration result: `Completed`.
- Rerun plan for the integrated base commits: `Not needed — already current`. The implementation handoff's Step 0 plan (API-09)
  belongs to the merge of autobyteus-789, which is not on `origin/personal`; it stays `Not Tested` and travels with
  whichever of 789 and 810 merges second.
- Post-integration verification result: `Passed` (nothing integrated).
- Delivery edits started only after integrated state was current: `Yes`.
- Handoff state current with latest tracked remote base: `Yes`.
- Blocker (if applicable): none at this step.

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-001 `Pass` 96%, API-REV-002 `Pass` 96%, every final category at
  or above 95%), the implementation handoff's Checks Run (IMP-01..IMP-18), `code-review-report.md` (CRR-002 and CRR-004 `Pass`
  10/10), `api-e2e-test-review-report.md` (CRR-003 and CRR-005 `Not Applicable`: no durable test file changed by API/E2E).
  Evidence folder: `evidence/` and `evidence/api-e2e/`. I opened the files named below and read the lines the report names.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-01 part 2, API-05 (`API-05-starter-test-and-type-errors.log`) | verify-packed lines `npm:`, `pnpm 10.28.2:`, `11.29.1:`, `12.29.0:` each `typecheck and test`, `a type error fails build`; API-05: `src/backend/index.ts(45,14): error TS2322`, `src/backend/index.ts(45,22): error TS2584: Cannot find name 'document'`, `src/shared/greeting.ts(2,40): error TS2322`, each with `-> exit 1 (expected nonzero)`; after the fix `-> exit 0` | Proven |
| AC-002 | API-01 part 1 (`API-01-sdk-verify-job-part1.log`), API-R01 | frontend SDK `# pass 34 / # fail 0` (typo, wrong field, missing input, `Date` as text); backend SDK `Test Files 3 passed (3)`; contracts `# pass 15` | Proven |
| AC-003 | API-06 (`API-06-dev-terminal.txt`, `API-06-result.json`) | `[typecheck] src/frontend/app.ts(56,7): error TS2322`, `Found 1 error`, then `Standalone application ready` again and `"pageAfterTypeErrorReload": "page rendered…"`, then `Found 0 errors`; `"devExit": {"code": 0}` | Proven |
| AC-004 | API-06, API-06a, API-07, API-04 | terminal and worker log: `Error: Price service refused 11 x widget for key <redacted-secret>` and `at priceFor (…/src/backend/pricing.ts:6:11)`; `"pageAnswer": "error: Price service refused 11 x widget for key <redacted-secret>"` (message only); secret scan all `False`, redaction marker present; `build`: `.map files: 0`, `files with sourceMappingURL: 0`; `--source-maps`: 2; Studio: stack only in the worker log, `server.log` one 500 line and no stack; the worker ran as AutoByteus.app's Electron binary in Node mode | Proven (macOS arm64 only: residual, below) |
| AC-005 | API-R07, API-08 (`API-08-build.log.txt`, install and open JSON files, screenshots) | `Generated importable package` ×3; each installed through the UI (`"outcome": "dialog closed"`); Brief Studio's screenshot shows the page and the created brief `API-08 TypeScript brief … Not_started`; the three apps' `worker.stderr.log` are empty | Proven |
| AC-006 | `docs-sync-report.md` | guide sections TypeScript and "Release it, share it, list it" exist and name the scripts the starter has (`typecheck`, `build`, `test`, `validate`, `dev`, `dev:studio`, `start`, `release`) | Proven (delivery's own) |
| AC-007 | API-R02, API-01 (devkit `# pass 116`), API-03 | the `.ts`-config cases through the real engine pass; both-present refusal covered by the devkit tests | Proven |
| AC-008 | API-R02, API-01 | the `starter-0.2.0` fixture builds with the new devkit; devkit 116/116 | Proven |
| AC-009 | API-R01, API-R05, API-01 | backend SDK type programs (untyped and declared) pass, including the `\| null` guards of CR-001 | Proven |
| AC-010 | API-01, API-05 | verify-packed `test` passes with npm and pnpm 10/11/12; the broken assertion gives `AssertionError: expected { message: 'hello', length: 5 } to deeply equal { message: 'hello', length: 6 }` and `-> exit 1` | Proven |
| AC-011 | API-06a, API-07 | `printed: sha256 2f96fe8e…` then `SHA256 MATCH`; version `0.1` gives `release needs package.json "version" as x.y.z; found "0.1".` and `files: 0`; the file installed through the desktop's own file install, opened and used | Proven |
| AC-013 | API-R08 / IMP-16..18, API-03L (`API-03L-linux-engine-config.log`); `git diff 3ce80867d4 e0dd1a4823` | macOS arm64 `# tests 33 / # pass 33 / # fail 0`; Linux arm64 (container) `# tests 33 / # pass 33 / # fail 0` and the case alone 3/3; the old write put back fails with `OSError: [Errno 5]` (IMP-18); the diff is that one test file, +7/−3 lines | Proven |
| AC-012 | — | the release itself | Pending (delivery, below) |

- More evidence requested (from whom, what, result): `None`.
- User check needed: `No`.
- Accepted unverified risk (`DEC-*`): `None` (no DEC row accepts an unverified criterion). Residual, recorded by API/E2E: Electron
  source maps proven on macOS arm64 only; the Windows and Linux desktop engines use the same Electron/Node feature and were not
  run; API-09 (Step 0 after the 789 rebase) not run because 789 is not merged.
- Re-verification after later re-integration: `Not needed` so far.

## Release Decision

- Decision: `Beta` (`v1.5.16-beta.6`, `python3 scripts/release_versions.py next-beta`), then Application SDK `0.3.0`.
- Decided by: the founder put both releases in this ticket (requirements SR-006, 2026-12-12: "Of course this tickets were need to do
  releases"); the kind was left to the founder at verification (DEC-010, which recommends a beta); the founder's standing rule
  (2026-12-09, "You decide release you are solution designer") leaves release questions to the Solution Designer. No stable
  release was asked for. I proceed with a beta and say so in the routing message so the Solution Designer can correct it.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `RELEASE.md` (`ba6c96048c`); the implementation's and API/E2E's updates were reviewed (see the report).
- No-impact rationale: not applicable.

## Ticket State Transition

- Ticket moved to `tickets/done/<ticket-name>`: `No` (blocked; moved at the final delivery).
- Archived ticket path: `tickets/done/autobyteus-810-applications-typescript` (planned).

## Version / Tag / Release Commit

Not started.

## Repository Finalization

- Bootstrap context source: the bootstrap's branch and base (`handoff-result.md`), and RELEASE.md's Finalization Target.
- Ticket branch: `codex/autobyteus-810-applications-typescript`
- Ticket branch commit result: local commits only (`c965ccf2b0` the owners' documents, `ba6c96048c` RELEASE.md, then this delivery's
  documents).
- Ticket branch push result: `Not started` (nothing pushed: the Secret Gate passed on `origin/personal..HEAD`, 27 commits, but the
  licensing check fails, below).
- Finalization target remote / branch: `origin` / `personal`.
- Target advanced after verification / acceptance: `No` (`a8d348cd22`).
- Repository finalization status: `Blocked`.

## Release / Publication / Deployment

- Applicable: `Yes`.
- Method: `Project Release Guide` (`scripts/desktop-release.sh beta`, then `application-sdk-v0.3.0` per RELEASE.md § Application SDK packages).
- Pipelines triggered and their results: none (nothing tagged).
- Release/publication/deployment result: `Not started`.

## Pre-Tag Checks Run So Far (on the ticket branch tree of this delivery, base `a8d348cd22` unchanged)

| Check | Command | Result |
| --- | --- | --- |
| Desktop signing readiness | `node scripts/desktop-package/check-release-trust.mjs` (HTTPS insteadOf for the SSH alias; `ryan-zheng-teki`, admin) | Pass: signing code to tag `7ad305aeb0`, witness `v1.5.16-beta.5` run `48892893038` attempt 1 |
| Repository artifact hygiene | `python3 scripts/check_repository_artifact_hygiene.py` | Pass (exit 0, 117698 tracked files) |
| Secret Gate | `scripts/check_secrets.sh origin/personal..HEAD` | Pass (27 commits) |
| Licensing consistency | `python3 scripts/check_licensing.py` | DR-001: **FAIL (exit 1)** on `autobyteus-application-devkit/tests/fixtures/starter-0.2.0/package.json`. DR-002, after the fix `df3d9a19ff`: `Licensing is consistent.` exit 0 (my own run, 17:45, and API-10's fresh-clone run) |
| Release smoke, Extensions catalog, Applications listing | — | Not run: they run on the merged state that will be tagged, after the licensing defect is fixed |

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

**Resolved (DR-002).** API/E2E reproduced it (API-REV-003 `Fail`, API-10), the code reviewer classified it `Local Fix` (CRR-006, CR-003),
implementation fixed it (IR-004, `df3d9a19ff`: `MANIFEST_EXCLUDES` also holds
`autobyteus-application-devkit/tests/fixtures/starter-0.2.0/`, plus two script tests: that fixture is skipped, another devkit fixture
is still checked), the code reviewer passed it (CRR-007, 10/10), and API/E2E reran the pre-tag checks on a fresh clone of
`f5827dd1cb` under `env -i` (API-REV-004 `Pass`, 96%, `API-10-round4-fixed-commit.log`: hygiene exit 0, `Licensing is consistent.` exit 0,
licensing tests 14 OK). API/E2E also added the gate to `TESTING.md` (`32a63439ac`), so the next ticket that adds a tracked
`package.json` runs it before delivery. The text below is the DR-001 record, kept as written.

- Classification: `Local Fix` (packaging; code owner: implementation). Routed to API/E2E first, because it is a check before tagging
  that failed on this ticket's own change (RELEASE.md § Recovery; the delivery skill's Release Failures).
- Failed check and cause, from the log:
  ```
  Licensing consistency check failed.
  package.json files with the wrong license field: 1
    autobyteus-application-devkit/tests/fixtures/starter-0.2.0/package.json (license missing; expected Apache-2.0)
  ```
  The file is the `starter-0.2.0` fixture added by commit `d14dccaa02` (AC-008: a 0.2.0 starter built with the new devkit). The
  check (`scripts/check_licensing.py`, `check_manifests`) requires a `license` field in every tracked `package.json`
  except those under `MANIFEST_EXCLUDES = ["autobyteus-application-devkit/templates/"]` (the starter template's own
  `package.json` has none, because it is the developer's application).
- Why it matters: `release-desktop.yml`, `release-android.yml`, `release-ios.yml` and `release-server-docker.yml` each run
  `python3 scripts/check_licensing.py` as a step on a tag push, so all four release workflows would fail on a tag made from this
  tree. The SDK workflow's `verify` job does not run it, so the SDK dry-run on the branch would not show it.
- Fix options for the owner (the choice is the code owner's, not delivery's): add `"license": "Apache-2.0"` to the fixture (it is a
  devkit path, so Apache-2.0), or add the fixture folder to `MANIFEST_EXCLUDES` as the template is, since it is the same kind of
  file (a developer's application, not a published package).
- The check that prevents it again belongs to the earliest stage that can run it: `TESTING.md` does not mention
  `check_licensing.py` or the hygiene check at all, so a change that adds a tracked `package.json` is not told to run them. API/E2E
  owns that document.
- Recommended recipient: `/api_e2e_engineer`, then the defect follows its failure route to `/implementation_engineer`.
- Why final handoff could not complete: the release gate that all four tag workflows repeat fails on this branch.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `release-notes.md` (ticket folder).
- Archived release notes artifact used for release/publication: `Not started`.
- Release notes status: `Updated`. The beta's body also needs the `## What you need to do` section of autobyteus-770 (its notes
  ask users who used computers in Docker Desktop to install Computer Engine) because 770 is in the same release range; the
  generated body's `Full Changelog` line appears twice and is de-duplicated before `gh release edit`.

## Deployment Steps

Not started. Order when the delivery resumes: ticket-branch push (starts the SDK `verify` run on the branch: wait for green;
design step 8.5) → `finalize` merge of the pinned commit, tree equal → push `personal` → the user's checkout fast-forward →
pre-tag checks on the merged state (licensing, hygiene, Secret Gate `v1.5.16-beta.5..HEAD`, release smoke, Extensions catalog,
Applications listing) → `desktop-release.sh beta --no-push` → push `personal`, then the tag → four runs → checks of the
published assets → `release/application-sdk-0.3.0` from the beta's release commit → `pnpm application-sdk:version 0.3.0`
(minimum = the beta) + compatibility row + the guide sentence at `docs/custom-application-development.md:227` → merge →
tag `application-sdk-v0.3.0` → publish run → `npm view` and `verify-packed --registry` → AC-004 once on the released build →
records, the user's checkout, cleanup.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (design). Delivery action required: `None`.

## Rollback Criteria

Not started (written with the release).

## Final Status

- Verification complete (from the evidence): `Yes`.
- Repository finalization complete: `No` (blocked).
- Applicable release/deployment/rollout complete or not required: `No` (not started).
- Applicable safe cleanup complete or not required: `No`.
- Unresolved blocker: the licensing check (above).
- Successful terminal package eligible for return: `No`.
- Terminal package sent to the Solution Designer: `No`.
