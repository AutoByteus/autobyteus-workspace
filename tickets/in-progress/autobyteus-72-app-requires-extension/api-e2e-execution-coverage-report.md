# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `N/A` until the result
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/code_reviewer` CRR-001 Pass
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: (filled at the end)
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-72-app-requires-extension/tickets/in-progress/autobyteus-72-app-requires-extension/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | source `fa83edf982` | Linux x64 (kernel 7.0), 8 cores | Node 22.23.2, worktree build of the server and web | `env -i`, temp `HOME`, `umask 022` |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, UC-006; AC-001, AC-002, AC-009 | SDK packages | `Reused` `IMP-01` | | `Pass` | | | ran at `3351f1485b`; only the notice component and its spec changed after |
| API-02 | UC-001 to UC-007; AC-004, AC-008 to AC-010, QR-001, QR-002 | server unit, architecture, integration, phone list | `Reused` `IMP-04`, `IMP-05` | | `Pass` | | | same |
| API-03 | UC-002, 004, 005, 007, 008 | web specs | `Reused` `IMP-06` | | `Pass` | | | ran at `fa83edf982` |
| API-04 | AC-001, gates | repository, sample | `Reused` `IMP-03`, `IMP-07` to `IMP-10` | | `Pass` | | | server and web code unchanged since |
| API-05 | UC-006; AC-009 | standalone host | `Reused` `IMP-14` | | `Pass` | | | standalone host does not render the changed component |
| API-06 | UC-005, UC-007 | existing phone application cases | `Reused` `IMP-12` | | `Pass` | | | ran at `fa83edf982` |
| API-07 | UC-001, UC-007; AC-001, AC-009, AC-010 | built server: extensions, applications, node access, remote access | `pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions tests/e2e/applications/{app-catalog,app-config,app-pages} tests/e2e/node-access tests/e2e/remote-access tests/e2e/startup tests/unit/remote-access --no-watch` | ENV-1 | `Pass` | `API-07-server-e2e.txt` | `Total: 43 files`; only gated live suites skipped | `API-28` was red once at `240073ms` (the suite's node-start limit, saturated disk) and passed alone in 128.8 s |
| API-08 | UC-001, UC-002, UC-005, UC-007, UC-008; AC-001, AC-004, AC-006 to AC-010 | built node: manifest validation, three REST routes, paired phone, restart | `pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts --no-watch` | ENV-1 | `Pass` | `API-08-required-extensions-e2e.txt` | `Tests  8 passed (8)` | first run 7/8: my expectation after a restart was wrong (a failed install is removed by the start sweep, so it reads `notInstalled`), corrected |
| API-09 | UC-007 | existing application browser probes on a built node (7) | `pnpm -C autobyteus-web test:e2e:<name> -- --output-dir=<new>` for configuration, setup-without-default-runtime, full-mode, header-and-links, voice-input, page-isolation, listing | ENV-1 + Chrome path; scripted AGY CLI for configuration and page-isolation | `Pass` | `API-09-existing-browser-probes.txt` | configuration, page-isolation, setup-without-default-runtime, listing `result: Pass`; full-mode, voice-input `Pass` without the out-of-date expectation; header-and-links: only the sandbox-message count, `2` here and `2` on base `1ef51a4a18` | three probes are red as shipped for reasons older than this change (FU-006); unstated host inputs (FU-007) |
| API-10 | UC-002, UC-004, UC-007, UC-008; AC-003 to AC-007, AC-010 | desktop renderer in Chrome, built node, stand-in catalog and desktop shell (this computer's window and a second node's) | `pnpm -C autobyteus-web test:e2e:application-required-extensions -- --output-dir=<new>` | ENV-1 | `Pass` | `API-10-result.json`, `API-10-{a..g}-*.png` | `"result": "Pass"`, cases `API-10a` to `API-10g`, `browserErrors` empty | the two `ERR_FAILED` entries under `expectedBrowserErrors` are the requests cases d and f abort on purpose |
| API-11 | UC-005, UC-007; AC-008 | production phone bundle, paired phone at 390×844 and 360 px | `pnpm -C autobyteus-web build:mobile-web`; `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-72-1,MSP-781-1,…,MSP-781-8 --output-dir=<new>` | ENV-1 | `Pass` | `API-11-phone-cases.txt`, `API-11-MSP-72-1-*.png` | `MSP-72-1 Pass`, all `MSP-781-*` `Pass`, `unknownBrowserErrors=0` | 781 cases rerun because their import helper gained `requiredExtensions` |
