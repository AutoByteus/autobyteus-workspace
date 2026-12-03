# Handoff Summary — application-sdk-npm-publishing (autobyteus-45)

Delivery round `DR-004` (published; see "Where the publication stands"). Read with `release-deployment-report.md` (the integration, verification and release decision) and `docs-sync-report.md`.

## What this ticket delivers

An application can now be built outside the AutoByteus repository. The four packages `@autobyteus/application-sdk-contracts`, `-frontend-sdk`, `-backend-sdk` and `-devkit` are published on npm at version `0.1.1` (Apache-2.0, no `workspace:` range, no server dependency). The devkit no longer imports the AutoByteus server: `validate` (standalone check), `dev` and `start` run the engine of the developer's installed AutoByteus in a separate process; `pack` and `validate --target package` need no installation. The devkit finds the installation from `--autobyteus`, `AUTOBYTEUS_INSTALLATION`, then the desktop app's standard location; refuses one older than its recorded minimum; and stops the engine on Ctrl-C, SIGTERM, a lost parent and a closed terminal. A GitHub workflow publishes the four on an `application-sdk-v*` tag from a protected environment, with provenance; branch pushes run only the dry run. The starter works on npm and on pnpm 10, 11 and later. `RELEASE.md`, `DESIGN.md` (rule 9's third exception: the engine entry stays stable), `TESTING.md`, `GLOSSARY.md`, the application guide and the READMEs describe the whole path.

## Classification and route

- `task_size` `Large`, `architectural_risk` `High`, route `Reviewed`: architecture review (`ARCH-REV-001` to `-004`, Pass), implementation (`IR-001` to `IR-003`), code review (`CRR-001` to `CRR-005`; `CRR-004` Pass, every score at least 9.4), API/E2E (`API-REV-001` Fail, `API-REV-002` Pass 93%), test-code review `CRR-005` Not Applicable.

## Verified

- Every acceptance criterion `AC-001` to `AC-011` is proven by the evidence (judged in the report's Verification table); the user did not need to check anything.
- Accepted risk `DEC-006`: default discovery on macOS and Windows is proven by unit tests only; `--autobyteus <path>` works everywhere.
- `DR-004`: delivery merged the latest `origin/personal` again (19 commits, no conflict) and reran the merge's plan (typecheck baselines, `check:contract-dist`, the devkit's 72 tests, the release-script and workflow tests with two npm versions, verify-packed on npm and pnpm 10, 11 and 12, the portable-defaults and boundary tests, licensing, hygiene, Secret Gate); the tag run's `verify` job and `publish` job passed; the registry's tarballs equal the verified ones; AC-011 passed from an empty folder (`release-deployment-report.md`, `evidence/DEL-24` to `DEL-29`).
- Not tested, no acceptance criterion: `API-23` (a live Codex run when the terminal closes; the test vault has no OpenAI key).
- After merging the latest `origin/personal` (58 commits, no conflict), delivery ran the merge's rerun plan on the merged state: both typechecks at their baselines, `check:contract-dist`, the devkit's 72 tests, the release-script and workflow tests, the server's standalone portable-defaults integration test (10 of 10) and the architecture boundary test (20 of 20), the devkit against the merged server folder (validate, host, GET 200, IPC stop, a closed terminal leaving 0 processes), both sample applications (build, validate, start, dev), licensing, repository hygiene and the Secret Gate. All pass (`evidence/DEL-01` to `DEL-14`).

## Docs updated by delivery

`TESTING.md` (the ticket's new rule renumbered `13`: the base's rule `12` was merged first), `README.md` (the npm path), `autobyteus-server-ts/docs/modules/applications.md` (the devkit runs this server's two exports as its engine; they are a frozen contract).

## Where the publication stands (`DR-004`, 2026-12-03)

**The four packages are on npm at `0.1.1`** (`@autobyteus/application-sdk-contracts`, `-frontend-sdk`, `-backend-sdk`, `-devkit`), public, Apache-2.0, each with a provenance statement naming this repository, the release workflow and the tag `application-sdk-v0.1.1`. The ticket is complete and archived in `tickets/done/application-sdk-npm-publishing/`.

- Why `0.1.1` and not `0.1.0`: the first tag `application-sdk-v0.1.0` failed at its first `npm publish` (our workflow passed a path npm read as a GitHub repository, `DR-003`); a pushed tag is never moved, so the fix went out as the next patch. `0.1.0` was never on npm; its tag stays.
- Checked: the published tarballs equal the ones `verify` built; `pnpm application-sdk:verify-packed --registry` passes on npm and pnpm 10, 11 and 12; AC-011 (AC-001 to AC-005) from an empty folder with no checkout, a throwaway home, the public registry and the released AutoByteus `v1.5.15-beta.8` as the installation (`evidence/DEL-29`).
- What a developer sees: `npx --package @autobyteus/application-devkit autobyteus-app create …` (or `pnpm dlx`), install, `pack` (no installation needed), `validate`, `dev` and `start` (the installation's engine runs in a separate process). pnpm 11 and later add the four fresh versions to `minimumReleaseAgeExclude` in the starter's `pnpm-workspace.yaml` on the first install of a version younger than a day; it succeeds.
- Operational notes (now in `RELEASE.md`): the registry can lag several minutes behind a green `publish`; npm adds a `0.0.0-stage` placeholder version to each new package. The npm token expires about 2027-01-02, and npm ends 2FA-bypass tokens around January 2027: the switch to trusted publishing is the Solution Designer's separate revision.

## Open items and follow-ups

- The compatibility row is `0.1.1` (contract versions 5, 6, 7, 1; minimum AutoByteus `1.5.15-beta.8`) since `d05a365fff`.
- Follow-ups in `follow-ups.md`, none urgent: `FU-001` (the in-repository `autobyteus-app` bin needs a second install), `FU-002` (managed Linux desktop discovery), `FU-003` (`dev` shutdown handler registered after the watcher starts, as at the base), `FU-004` (`dev --host studio` cannot give the node's credential, as at the base), `FU-005` (the devkit's tests leave an unignored `.tmp-tests/` folder, as at the base), `FU-006` (`RELEASE.md` says a complete AutoByteus release has 23 assets; its table adds up to 27).
- Residual risks: the registry's metadata and provenance were checked at AC-011 and match the verified tarballs (the npm token's 30-day expiry and trusted publishing are the Solution Designer's next revision); a future pnpm may break the starter (the workflow's `latest` leg fails early, which is its purpose); `autobyteus-39` Round B's `config` command may import the server in process (RSK-002: whichever lands second routes it through the engine).

## Where things are

- Ticket folder: `tickets/done/application-sdk-npm-publishing/` (archived after the publication and AC-011).
- Branch `codex/application-sdk-npm-publishing`; finalization target `origin/personal`; the commits are in `release-deployment-report.md` and `delivery-revision-record.md`.
