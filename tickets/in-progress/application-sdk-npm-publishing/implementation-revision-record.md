# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative. This record holds the initial baseline and each later implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (Pass) | N/A | `Initial Baseline` | `SR-005`, `ARCH-REV-003` | Implemented; implementation-scoped checks pass (IMP-01..IMP-12); handed to code review; CRR-001 Fail |
| IR-002 | Code Reviewer, `code-review-report.md`, CRR-001 (Fail); design delta SR-006 / ARCH-REV-004 | CR-001, CR-002, CR-003, CR-004 | `Local Fix` (CR-001, CR-002, CR-004) and the implementation of `Design Impact` CR-003 as designed in SR-006 | `SR-006`, `ARCH-REV-004`, `CRR-001` | Implemented; checks reached by the fixes rerun (IMP-13..IMP-25), the rest stand; back to code review (delta) |
| IR-003 | Code Reviewer, `code-review-report.md`, CRR-003 (failure-origin review of API-REV-001) | CR-005, CR-006 | `Local Fix` (both, implementation-owned) | `CRR-003`, `API-REV-001` (API-10/AC-001, API-20/AC-010), `CRR-002` | Implemented; checks reached by the fixes rerun (IMP-26..IMP-31), the rest stand; to code review (targeted source review), then API/E2E reruns API-10, API-10b, API-20 |
| IR-004 | Code Reviewer, `code-review-report.md`, CRR-008 (failure-origin review of API-REV-005, the first real publish, DR-003) | CR-008 | `Local Fix` (implementation-owned) | `CRR-008`, `API-REV-005`, `DR-003`, `CRR-007` | Implemented; the checks the workflow change reached rerun (IMP-32..IMP-35), the rest stand; to code review (targeted source review of the workflow delta), then API/E2E reruns API-36 and API-37 and reads the branch's `verify` run |

## Revision Entries

### IR-001 — Devkit engine process, package publish metadata, release workflow and docs

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (Pass on SR-005), round 3
- Triggering finding IDs: `N/A`
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: the implementation at code commit `70ff73b05e176dde9f626a83ee386b514194fd97` on branch `codex/application-sdk-npm-publishing`, described in `implementation-handoff.md`
- Related solution revision IDs: `SR-005`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`, `ARCH-REV-003`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: first implementation of the reviewed design; the baseline for later review, validation and delivery rounds
- Approved behavior or requirement IDs affected: REQ-001..REQ-013; BEH-001..BEH-011; AC-001..AC-011 (AC-009 partly, AC-011 and the released-installation runs of AC-003/AC-005/AC-007 are left to later roles)
- Implementation delta:
  - New `autobyteus-application-devkit/src/engine/`: installation locator (R1), protocol types (R3/R4), runner, engine controller, minimum-version constant.
  - `validate`, `start`, `dev` use the controller; `pack` and `validate --target package` need no engine; the devkit no longer depends on or imports `autobyteus-server-ts`.
  - The four `@autobyteus/application-*` packages: public publish metadata; devkit adds `semver`.
  - New `release-application-sdk.yml` workflow, release script (`version`, `verify`, minimum AutoByteus version), packed-packages check, root `application-sdk:*` scripts.
  - In-repo sample apps' scripts pass `--autobyteus ../../autobyteus-server-ts`.
  - Docs, starter README, `RELEASE.md`, `GLOSSARY.md`.
  - Tests: 41 new devkit tests (13 installation, 17 engine, 11 CLI), one rewritten (Team-scope default), 13 release-script tests, 7 workflow tests.
  - Design deviation recorded: `workflow_dispatch` has no `dry_run` input.
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`
- Local validation and result: IMP-01..IMP-12 pass (devkit 65/65, SDK package tests, release and workflow tests, real-history release script refusals, packed packages install with npm and pnpm, licensing, artifact hygiene, Secret Gate, in-repo samples against the workspace server, real-engine IPC stop probe, server and web typechecks at baseline, architecture boundary test, mutation checks)
- Next recipient or routing: code review (`Large` / `High`), then API/E2E
- Remaining limitations or risks: DEC-006 (macOS/Windows by unit tests only); RSK-002 (autobyteus-39 `config`); nothing yet run against a released installation, a pushed branch or the registry; the 0.1.0 compatibility-table minimum cell and `MINIMUM_AUTOBYTEUS_VERSION` are replaced when an AutoByteus release carries the SDK sources

### IR-002 — Code review CRR-001 fixes: force-kill order, terminal close, Team-scope rejection test, one EngineKind

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-001 round 1 (Fail); the Design Impact CR-003 was recorded by the Solution Designer as SR-006 and passed by the Architecture Reviewer as ARCH-REV-004 before this round implemented it
- Triggering finding IDs: `CR-001`, `CR-002`, `CR-003`, `CR-004`
- Classification: `Local Fix` for CR-001, CR-002 and CR-004; CR-003 was a `Design Impact`, resolved upstream (SR-006) and implemented here
- Prior authoritative result: IR-001, code `70ff73b05e`; code review Fail
- Current authoritative result: the implementation at code commit `f14b24d1da3dc671fd9094a5a97dae4b6c76a80b`, plus a CLI test change in `9214f64a94`, on branch `codex/application-sdk-npm-publishing`, described in `implementation-handoff.md`
- Related solution revision IDs: `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: code review found that `dev` Ctrl-C and SIGTERM never reach the controller's force-kill, that the engine's Team-scope rejection lost its only test, that terminal close skips the host's `close()`, and that the R1 `kind` union is declared twice
- Approved behavior or requirement IDs affected: BEH-004, BEH-005, BEH-007; REQ-006, QR-003; AC-003 (alternate outcome), AC-005; the design's stop rule (SR-006)
- Implementation delta:
  - CR-001: `waitForDevelopmentShutdown(close, timeoutMs)` in `development-process-lifetime.ts`; `ENGINE_STOP_TIMEOUT_MS` (15 s) and `ENGINE_COMMAND_SHUTDOWN_BUDGET_MS` (30 s) exported by the controller; `start.ts` and `standalone-development-session.ts` pass the command budget. A CLI test runs `dev` and `start` against an engine whose `close()` blocks its event loop, sends Ctrl-C to the process group, and expects the force-kill message, exit code 0 and no process left.
  - CR-003 (SR-006): runner: SIGHUP as a fifth `closeOnce()` trigger (`on`, kept until exit) and an `error` listener on its own stdout and stderr from its start; `waitForDevelopmentShutdown`: SIGHUP like SIGINT/SIGTERM (`on`, kept until exit) and ignored stdout/stderr write errors once the shutdown starts. Tests: a pseudo-terminal harness (`tests/helpers/pty-terminal.py`, `terminal-window.mjs`) closes the terminal under the stand-in `start` (healthy and wedged engine) and under the real `dev` and `start` against the fake installation; a runner-level test destroys the stdout pipe during `close()`; a real-server probe closes the terminal under `start`.
  - CR-002: a server integration test (rejects incomplete Team-scope defaults with `slot 'draftingTeam' has unknown package runtime 'null'`, accepts the complete ones), test only.
  - CR-004: `AutoByteusInstallation.kind` is `EngineKind`.
  - Test robustness: the CLI test file kills commands a failed assertion left running; the `dev` wedge test now restarts `dev` into the wedged engine first, because `dev` registers its Ctrl-C handler only after its watcher starts (the base's ordering, recorded as `FU-003`).
- Changed files or areas: `autobyteus-application-devkit/src/{engine/autobyteus-engine-controller.ts, engine/autobyteus-engine-runner.ts, engine/autobyteus-installation.ts, development/development-process-lifetime.ts, development/standalone-development-session.ts, commands/start.ts}`; `autobyteus-application-devkit/tests/{autobyteus-engine.test.mjs, autobyteus-cli-engine.test.mjs, application-devkit.test.mjs (comment), helpers/fake-autobyteus.mjs, helpers/terminal-window.mjs, helpers/pty-terminal.py}`; `autobyteus-server-ts/tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts`; `follow-ups.md` (FU-003). `git diff 70ff73b05e 9214f64a94` shows the code.
- Local validation and result: IMP-13..IMP-25 pass (devkit 70/70 twice; server integration 10/10; packed packages; licensing, hygiene, Secret Gate; in-repo samples; real-engine IPC stop; real-server terminal close; server and web typechecks at baseline; architecture test 20/20; mutation checks for each new rule). IMP-02, IMP-03 and IMP-04 stand from IR-001.
- Next recipient or routing: code review (targeted delta review of CR-001..CR-004), then API/E2E
- Remaining limitations or risks: DEC-006 (macOS/Windows, including Windows console close, by unit tests only); RSK-002; a devkit write failure before SIGHUP arrives ends the devkit early while the runner still closes (accepted by ARCH-REV-004); the pseudo-terminal tests need python3 and bash; `FU-003` open; nothing yet run against a released installation, a pushed branch or the registry

### IR-003 — Starter installs on pnpm 11 and later; the starter keeps its `.gitignore` when packed

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-003 (failure-origin review of the API/E2E result API-REV-001: API-10/AC-001 and API-20/AC-010 failed)
- Triggering finding IDs: `CR-005`, `CR-006`
- Classification: `Local Fix` for both (implementation defect; CR-006 also an earlier review gap)
- Prior authoritative result: IR-002, code `f14b24d1da` and `9214f64a94`; code review Pass (CRR-002); API/E2E Fail (API-REV-001)
- Current authoritative result: the implementation at code commit `469f029b11bca25616ce4a094391d65816beacf0` on branch `codex/application-sdk-npm-publishing`, described in `implementation-handoff.md`
- Related solution revision IDs: `SR-005`, `SR-006` (unchanged)
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004` (unchanged)
- Related code-review revision IDs: `CRR-003` (triggering), `CRR-002`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Why this baseline or implementation revision is recorded: a starter created outside the repository did not install with pnpm 11 and 12 (`ERR_PNPM_IGNORED_BUILDS` for esbuild; pnpm 10.28.2 only warns, so IMP-05/IMP-15 and the workflow's `verify` job passed), the packed-package check could not see it because it ran the repository's pnpm only, and the published devkit's starter had no `.gitignore` because npm and pnpm never pack a file with that name
- Approved behavior or requirement IDs affected: BEH-001, BEH-002; REQ-001, REQ-010; AC-001, AC-002, AC-010
- Implementation delta:
  - CR-005: `templates/basic/pnpm-workspace.yaml` (new: `packages: ["."]`, `allowBuilds: esbuild: true`, a comment); `scripts/application-sdk/verify-packed-packages.mjs` runs the starter's install, `pack` and `validate --target package` with the pnpm that runs the script and with pnpm 11 and the latest through corepack (resolved versions deduplicated; `--installed-pnpm-only` skips the corepack runs; `COREPACK_ENABLE_DOWNLOAD_PROMPT=0` and `COREPACK_ENABLE_AUTO_PIN=0` for children), moves the tarball override for pnpm from the `pnpm` field of `package.json` (ignored by pnpm 11 and later) into `pnpm-workspace.yaml`, gives its `tools` folder (a stand-in for `pnpm dlx`) its own build approval, and checks the starter's `.gitignore` and `pnpm-workspace.yaml`. Docs: `dev --no-open` (when there is no Chrome or Edge to drive; a literal `pnpm dev` exits 1 after ready) and the starter's `pnpm-workspace.yaml` in `docs/custom-application-development.md`, the devkit README and the starter README; `GH_TOKEN` for `gh release download` in GitHub Actions in the CI recipe and the devkit README; `RELEASE.md`'s check list.
  - CR-006: `templates/basic/.gitignore` renamed to `templates/basic/gitignore`; `template-materializer.ts` writes `.gitignore` for it (`TEMPLATE_FILE_NAMES`, applied to files only) and loses the dead `.gitignore` cases in `isTextTemplateFile`; `verify-packed-packages.mjs` requires `package/templates/basic/gitignore` and `pnpm-workspace.yaml` in the devkit tarball and asserts the starter made from it has `.gitignore` with `node_modules/`, `dist/`, `.autobyteus/` and no `gitignore`. Two devkit tests (`create` writes `.gitignore`; `create` writes the build approval).
  - No server, web, engine, command or release-script change; the workflow file is unchanged.
- Changed files or areas: `autobyteus-application-devkit/{README.md, src/template/template-materializer.ts, templates/basic/{gitignore, pnpm-workspace.yaml, README.md}, tests/application-devkit.test.mjs}`, `scripts/application-sdk/verify-packed-packages.mjs`, `docs/custom-application-development.md`, `RELEASE.md`. `git show --stat 469f029b11` shows them.
- Local validation and result: IMP-26..IMP-31 pass: devkit 72/72; packed packages install with npm and with pnpm 10.28.2, 11.29.0 and 12.25.1 and the starter has `.gitignore` and the build approval (IMP-27); mutation checks (each made its check fail; the IR-002 script passes the starter without the approval, which is the gap) (IMP-28); architecture boundary test 20/20 (IMP-29); licensing, hygiene, release and workflow tests, Secret Gate (IMP-30); the starter's workspace file on the three pnpm lines (IMP-31). IMP-02..IMP-04, IMP-14, IMP-17..IMP-21, IMP-23..IMP-25 stand from IR-001/IR-002 (the handoff's Checks Run says why).
- Next recipient or routing: code review (targeted source review of the delta), then API/E2E reruns API-10, API-10b and API-20 and adds its durable check (`FU-004` stays a follow-up as API/E2E recorded)
- Remaining limitations or risks: the `latest` pnpm line moves, so a future pnpm release can fail the `verify` job; corepack and registry access are needed for the pnpm 11 and latest runs; nothing run on GitHub yet; DEC-006; RSK-002; `FU-003` open; nothing yet run against the registry (AC-011)

### IR-004 — The publish step hands npm an absolute tarball path (the first real publish failed)

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, CRR-008 (failure-origin review of the API/E2E result API-REV-005, which took over the release failure Delivery handed over in DR-003: tag run `47093203881`, job `publish`, step "Publish the four packages in dependency order", exit 128)
- Triggering finding IDs: `CR-008`
- Classification: `Local Fix` (implementation defect; the code reviewer's own CRR-001 review also missed it, as CRR-008 records)
- Prior authoritative result: IR-003, code `469f029b11`; code review Pass (CRR-004); the workflow's publish step is unchanged since IR-001
- Current authoritative result: the implementation at code commit `c88d328edc9a6548b2786f6674a307db74cc3dad` on branch `codex/application-sdk-npm-publishing`, described in `implementation-handoff.md`
- Related solution revision IDs: `SR-005`, `SR-006` (unchanged)
- Related architecture-review revision IDs: `ARCH-REV-003`, `ARCH-REV-004` (unchanged)
- Related code-review revision IDs: `CRR-008` (triggering), `CRR-007`
- Related API/E2E revision IDs: `API-REV-005`
- Related delivery revision IDs: `DR-003`
- Why this baseline or implementation revision is recorded: `npm publish tarballs/<file>.tgz` reads a path with a slash and no leading `./` or `/` as GitHub `user/repo` shorthand and ran `git ls-remote ssh://git@github.com/tarballs/…`, which failed with `Permission denied (publickey)`; nothing was published. The `verify` job's dry run did not see it because it passed an absolute `${RUNNER_TEMP}` path, and my IR-001 workflow test used a fake `npm` that expected the relative path
- Approved behavior or requirement IDs affected: BEH-009, BEH-010; REQ-009 (publishing); AC-009, AC-011
- Implementation delta:
  - `.github/workflows/release-application-sdk.yml`, job `publish`: `download-artifact` path `${{ runner.temp }}/application-sdk-tarballs` (was `tarballs`); the publish step builds `directory="${RUNNER_TEMP}/application-sdk-tarballs"` and `tarball="$(ls "${directory}/${base}"-*.tgz)"`, so `npm publish` gets an absolute path. Order, `set -euo pipefail`, the `npm view` skip, `--access public --provenance`, the credential scope: unchanged.
  - `verify` job: the dry-run step is unchanged (it already passed an absolute path in the same folder); a comment says the two jobs hand npm the same form, and why.
  - Not adopted, with reasons in the handoff: `--provenance` in the dry run; `npm whoami` before the publish loop.
  - No test was edited: the durable check `scripts/tests/test_application_sdk_release_workflow.py` is API/E2E's (`70ba0ec139`) and unchanged.
- Changed files or areas: `.github/workflows/release-application-sdk.yml`. `git show --stat c88d328edc`.
- Local validation and result: IMP-32..IMP-35 pass: the durable check, 10 tests, `OK` with npm 10.9.9 and with npm 11.21.3; three mutations (the defect restored, the artifact folder and the step disagreeing, the relative path made again) each fail it 3/10 on both npm versions; the dry-run step and the publish step, extracted verbatim, hand the real npm absolute paths in the same folder (`step exit 0`, no `git` or `ssh` call); licensing, hygiene, the YAML parse and the Secret Gate. Every earlier row stands from its commit; IMP-32 replaces the workflow half of IMP-03.
- Next recipient or routing: code review (targeted source review of the workflow delta; then the replaced test file and the `verify` job's wiring step), then API/E2E reruns API-36 and API-37 and reads the branch's `verify` run; Delivery handles the version and the tag
- Remaining limitations or risks: GitHub's OIDC token, Sigstore's signing and npmjs.org accepting the token and the scope are shown only by the next real publish (TESTING.md rule 14); `verify` and `publish` use different npm versions (10.9.9 and 11.5.1 or later), both pass the check; `application-sdk-v0.1.0` is tagged with nothing published (Delivery decides the version and tag); DEC-006, RSK-002, `FU-003` as before
