# Handoff Summary — application-sdk-npm-publishing (autobyteus-45)

Delivery round `DR-003` (tag pushed, publish failed, see "Where the publication stands"). Read with `release-deployment-report.md` (the integration, verification and release decision) and `docs-sync-report.md`.

## What this ticket delivers

An application can now be built outside the AutoByteus repository. The four packages `@autobyteus/application-sdk-contracts`, `-frontend-sdk`, `-backend-sdk` and `-devkit` are packed for npm at version `0.1.0` (Apache-2.0, no `workspace:` range, no server dependency). The devkit no longer imports the AutoByteus server: `validate` (standalone check), `dev` and `start` run the engine of the developer's installed AutoByteus in a separate process; `pack` and `validate --target package` need no installation. The devkit finds the installation from `--autobyteus`, `AUTOBYTEUS_INSTALLATION`, then the desktop app's standard location; refuses one older than its recorded minimum; and stops the engine on Ctrl-C, SIGTERM, a lost parent and a closed terminal. A GitHub workflow publishes the four on an `application-sdk-v*` tag from a protected environment, with provenance; branch pushes run only the dry run. The starter works on npm and on pnpm 10, 11 and later. `RELEASE.md`, `DESIGN.md` (rule 9's third exception: the engine entry stays stable), `TESTING.md`, `GLOSSARY.md`, the application guide and the READMEs describe the whole path.

## Classification and route

- `task_size` `Large`, `architectural_risk` `High`, route `Reviewed`: architecture review (`ARCH-REV-001` to `-004`, Pass), implementation (`IR-001` to `IR-003`), code review (`CRR-001` to `CRR-005`; `CRR-004` Pass, every score at least 9.4), API/E2E (`API-REV-001` Fail, `API-REV-002` Pass 93%), test-code review `CRR-005` Not Applicable.

## Verified

- Every acceptance criterion `AC-001` to `AC-010` is proven by the evidence (judged in the report's Verification table); the user did not need to check anything.
- Accepted risk `DEC-006`: default discovery on macOS and Windows is proven by unit tests only; `--autobyteus <path>` works everywhere.
- Not tested, no acceptance criterion: `API-23` (a live Codex run when the terminal closes; the test vault has no OpenAI key).
- After merging the latest `origin/personal` (58 commits, no conflict), delivery ran the merge's rerun plan on the merged state: both typechecks at their baselines, `check:contract-dist`, the devkit's 72 tests, the release-script and workflow tests, the server's standalone portable-defaults integration test (10 of 10) and the architecture boundary test (20 of 20), the devkit against the merged server folder (validate, host, GET 200, IPC stop, a closed terminal leaving 0 processes), both sample applications (build, validate, start, dev), licensing, repository hygiene and the Secret Gate. All pass (`evidence/DEL-01` to `DEL-14`).

## Docs updated by delivery

`TESTING.md` (the ticket's new rule renumbered `13`: the base's rule `12` was merged first), `README.md` (the npm path), `autobyteus-server-ts/docs/modules/applications.md` (the devkit runs this server's two exports as its engine; they are a frozen contract).

## Where the publication stands (`DR-003`, 2026-12-03)

The ticket is merged into `personal` (`c7810e742c`) and the tag `application-sdk-v0.1.0` is pushed, but **nothing is on npm**. The round ended `Blocked`.

- Done: the devkit test race (`DR-002`'s blocker) is fixed and reviewed (`CR-007`, `CRR-007`); delivery's rerun after merging the latest base passes; the `verify` run on `personal` passed; the tag run's `verify` job passed (all four packages built and tested, installed with npm and pnpm 10, 11 and 12, dry-run published).
- Failed: the tag run's `publish` job, at its first `npm publish`. Our workflow passes the tarball as `tarballs/<name>.tgz`; npm reads that as a GitHub repository and tries to clone it over ssh. The dry run (absolute path) and the workflow test (a fake npm) could not see it. Run `47093203881`; log lines and the check with npm's own parser: `evidence/DEL-22-tag-run-publish-failed.log`.
- What it means: the tag cannot be moved (release guide), so the fix goes out as the next version, `0.1.1`, tag `application-sdk-v0.1.1`. `0.1.0` was never on npm. The compatibility row will say `0.1.1`. Ryan's token and organization were not reached yet: the failure came before npm asked for them, so the first real publish may still show another defect.
- Next: `api_e2e_engineer` reproduces it and makes the durable local check; after the fix, delivery cuts `0.1.1`, merges, tags, publishes, checks the registry and AC-011 from an empty folder, archives and cleans up.

## Open items and follow-ups

- The compatibility row (`0.1.0`) and the devkit's minimum (`1.5.15-beta.8`) are on `personal` since `c7810e742c`; the row is replaced by `0.1.1` when the fix is released.
- Follow-ups in `follow-ups.md`, none urgent: `FU-001` (the in-repository `autobyteus-app` bin needs a second install), `FU-002` (managed Linux desktop discovery), `FU-003` (`dev` shutdown handler registered after the watcher starts, as at the base), `FU-004` (`dev --host studio` cannot give the node's credential, as at the base), `FU-005` (the devkit's tests leave an unignored `.tmp-tests/` folder, as at the base), `FU-006` (`RELEASE.md` says a complete AutoByteus release has 23 assets; its table adds up to 27).
- Residual risks: the real npm registry's metadata and provenance are first seen at AC-011; a future pnpm may break the starter (the workflow's `latest` leg fails early, which is its purpose); `autobyteus-39` Round B's `config` command may import the server in process (RSK-002: whichever lands second routes it through the engine).

## Where things are

- Ticket folder: `tickets/in-progress/application-sdk-npm-publishing/` (not archived on purpose: the publication and AC-011 belong to this ticket).
- Branch `codex/application-sdk-npm-publishing`; finalization target `origin/personal`; the commits are in `release-deployment-report.md` and `delivery-revision-record.md`.
