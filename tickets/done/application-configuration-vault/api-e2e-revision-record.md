# API/E2E Revision Record — application-configuration-vault (autobyteus-37)

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer / `code-review-report.md` (CRR-002) / Round 1 | SR-001, SR-002, ARCH-REV-002, IR-001, IR-002, CRR-002 | N/A | Pass / 95% |

## Revision Entries

### API-REV-001 — Initial API/E2E baseline validation (Studio, standalone, browser, whole suites, fresh-start build)

- Triggering role, report path, and round: `/code_reviewer`, `tickets/in-progress/application-configuration-vault/code-review-report.md` (CRR-002 Pass), Round 1
- Triggering finding or case IDs: CRR-002 Pass; handoff items `API-01`…`API-07`, `API-20`…`API-28`, `API-30`, `API-40`
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, ARCH-REV-001, ARCH-REV-002, IR-001, IR-002, CRR-001, CRR-002
- Why this baseline or coverage/execution revision was recorded: Establishes executable validation proof across built Studio server, built standalone host, real browser (`Chromium` + Nuxt dev), whole repository suites for changed required constructor inputs, and a fresh-clone build.
- Coverage decisions or durable test paths changed:
  - Added `autobyteus-server-ts/tests/e2e/applications/application-configuration.e2e.test.ts` (`API-20a..e`, `API-21..26`, `API-28`)
  - Added `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` (`API-27`)
  - Added `autobyteus-server-ts/tests/fixtures/application-configuration/build-package.mjs` and `build-package.d.mts`
  - Added `autobyteus-web/tests/e2e/application-configuration-probe.mjs` and `autobyteus-web/package.json` script `test:e2e:application-configuration` (`API-30`)
- Cases added, changed, removed, or rechecked:
  - Added and executed: `API-20a..e`, `API-21`, `API-22`, `API-22m` (temporary mutation negative control), `API-23`, `API-24`, `API-25`, `API-26`, `API-27`, `API-28`, `API-30`, `API-40`
  - Executed / isolated repository suites: `API-01`, `API-02`, `API-03`, `API-04` / `API-04r`, `API-05`, `API-06`, `API-07`
- Commands, environment, fixture, or broader-validation delta: Initial baseline; `API-27` was elevated from an in-process integration test to a built-host child-process E2E test, and `API-28` was added for the locked-vault alternate outcome.

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-test-progress.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`, `evidence/*`
- Prior result and confidence: N/A (`API-REV-001`)
- Current result and confidence: `Pass` / `95%` (post-repository `91%`, final `95%`; every category `95%`; all critical AC-003, AC-005, AC-006, AC-007, AC-008 directly proven)
- New or remaining failure IDs: None in scope (the 5 failing files in `API-04r` and 5 failing files in `API-06` are verified pre-existing/container-environment causes unrelated to this change)
- Recommended owner: `/code_reviewer` (proportional test-code review)
- Remaining risks, blocked evidence, or untested scope:
  - `AC-010` (`API-41`) documentation sync is owned by `delivery_engineer`.
  - Paid real-provider inference reading the tool result is substituted by scripted AGY CLI `CALL_TOOL:` (`API-24`) per `QR-003`.
  - Runner-specific packaging/signing/OS steps in `API-40` (pinned Go `1.27.4` native installer, `bsdtar`, AppImage clean-image test, macOS/Windows builds) cannot run in this container and remain for release runners; fresh-clone install, guards, typechecks, package builds, `electron-builder` `linux-arm64-unpacked`, Prisma ARM64 engines, and `verify-packaged-server-startup.mjs` passed.
