# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative. This record holds the initial baseline and each later implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, ARCH-REV-003 (Pass) | N/A | `Initial Baseline` | `SR-005`, `ARCH-REV-003` | Implemented; implementation-scoped checks pass (IMP-01..IMP-12); handed to code review |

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
