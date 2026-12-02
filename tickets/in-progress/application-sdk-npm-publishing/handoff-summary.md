# Handoff Summary — application-sdk-npm-publishing (autobyteus-45)

Delivery round `DR-001`. Read with `release-deployment-report.md` (the integration, verification and release decision) and `docs-sync-report.md`.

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

## Not done: the publication (`DR-002`), and why

Nothing is published. Three prerequisites are outside this ticket's code, measured today:

1. **An AutoByteus release must carry the SDK sources first.** `pnpm application-sdk:version 0.1.0` refuses: the sources last changed in `8bc8a19c1f` (autobyteus-39, 2026-12-01), which no `v*` tag contains (the newest, `v1.5.15-beta.7`, predates it). The minimum AutoByteus version the devkit enforces must be an existing release. This needs the user's decision to cut the next beta (`RELEASE.md` "Release Decision").
2. **The owner's setup.** The GitHub environment `npm-publish` does not exist (only `desktop-release-signing` does); create it with the deployment tag rule `application-sdk-v*` and store the npm token as the secret `NPM_TOKEN` in it, yourself. The token must never be printed, committed or sent to anyone, and no agent holds it.
3. **The npm organization `autobyteus`** does not exist (`npm view @autobyteus/application-devkit version` returns `E404`). Create it (the scope was unclaimed when the ticket began).

Then Ryan's go for the first publication. Delivery follows the guide's five steps (version, compatibility row, merge, tag `application-sdk-v0.1.0`, watch the run) and checks the registry from an empty folder (`pnpm application-sdk:verify-packed --registry`, `npm view`; AC-011).

## Open items and follow-ups

- The Minimum-AutoByteus cell of the `0.1.0` row in `docs/custom-application-development.md` is a placeholder; the committed value `1.5.15-beta.7` in the devkit is a development value. The first release replaces both.
- Follow-ups in `follow-ups.md`, none urgent: `FU-001` (the in-repository `autobyteus-app` bin needs a second install), `FU-002` (managed Linux desktop discovery), `FU-003` (`dev` shutdown handler registered after the watcher starts, as at the base), `FU-004` (`dev --host studio` cannot give the node's credential, as at the base), `FU-005` (the devkit's tests leave an unignored `.tmp-tests/` folder, as at the base).
- Residual risks: the real npm registry's metadata and provenance are first seen at AC-011; a future pnpm may break the starter (the workflow's `latest` leg fails early, which is its purpose); `autobyteus-39` Round B's `config` command may import the server in process (RSK-002: whichever lands second routes it through the engine).

## Where things are

- Ticket folder: `tickets/in-progress/application-sdk-npm-publishing/` (not archived on purpose: the publication and AC-011 belong to this ticket).
- Branch `codex/application-sdk-npm-publishing`; finalization target `origin/personal`; the final commits are in `release-deployment-report.md` and `delivery-revision-record.md`.
