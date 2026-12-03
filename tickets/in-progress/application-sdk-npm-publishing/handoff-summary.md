# Handoff Summary — application-sdk-npm-publishing (autobyteus-45)

Delivery round `DR-002` (publication held, see "Where the publication stands"). Read with `release-deployment-report.md` (the integration, verification and release decision) and `docs-sync-report.md`.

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

## Where the publication stands (`DR-002`, 2026-12-03)

Nothing is published and nothing is tagged. The round ended `Blocked`.

- Done: the three earlier blockers are confirmed resolved (`v1.5.15-beta.8` released with the SDK sources; the npm organization `autobyteus`; the GitHub environment `npm-publish` limited to `application-sdk-v*`, holding a secret named `NPM_TOKEN`, never read). Ryan's go is given. The release is prepared on the ticket branch (`15afd6528f`): version `0.1.0`, minimum AutoByteus `1.5.15-beta.8`, the compatibility row. The packed tarballs were inspected, and the CI dry run `47060902738` passes.
- Held on: one devkit test the ticket added failed locally in a check before tagging (71 of 72). It edits a source file as soon as `dev` prints "ready", but `dev` starts its file watcher after that line, so the edit can be lost. Reproduced on demand by delaying the watcher. The publish workflow's `verify` job runs the same test, and a published tag cannot be moved. Details and log lines: `release-deployment-report.md`, "Release / Publication / Deployment".
- Next: `api_e2e_engineer` reproduces it and makes the durable local check; after the fix, delivery merges, tags `application-sdk-v0.1.0`, watches the publish, checks the registry and AC-011 from an empty folder, archives and cleans up.

## Open items and follow-ups

- The compatibility row and the devkit's minimum (`1.5.15-beta.8`) are filled in on the ticket branch only (`15afd6528f`); `personal` still has the placeholder until the merge.
- Follow-ups in `follow-ups.md`, none urgent: `FU-001` (the in-repository `autobyteus-app` bin needs a second install), `FU-002` (managed Linux desktop discovery), `FU-003` (`dev` shutdown handler registered after the watcher starts, as at the base), `FU-004` (`dev --host studio` cannot give the node's credential, as at the base), `FU-005` (the devkit's tests leave an unignored `.tmp-tests/` folder, as at the base), `FU-006` (`RELEASE.md` says a complete AutoByteus release has 23 assets; its table adds up to 27).
- Residual risks: the real npm registry's metadata and provenance are first seen at AC-011; a future pnpm may break the starter (the workflow's `latest` leg fails early, which is its purpose); `autobyteus-39` Round B's `config` command may import the server in process (RSK-002: whichever lands second routes it through the engine).

## Where things are

- Ticket folder: `tickets/in-progress/application-sdk-npm-publishing/` (not archived on purpose: the publication and AC-011 belong to this ticket).
- Branch `codex/application-sdk-npm-publishing`; finalization target `origin/personal`; the commits are in `release-deployment-report.md` and `delivery-revision-record.md`.
