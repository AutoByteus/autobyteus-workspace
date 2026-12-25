# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; `/code_reviewer` CRR-001 Pass
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-12: the node's data root was under `/var/tmp/ar72/` (SSD), not `hdd_drive/ab72/`: the disk was saturated.
  - API-10 gained case `API-10g` (needs a newer AutoByteus, both windows) and API-11 gained the same state on the phone,
    because AC-004 (c) had only a rule test there.
  - API-17 (documentation read) was added so that AC-011 has a case of its own.
  - API-09: the out-of-date expectations of three existing probes were left out or pinned to an older SDK tag, in
    temporary copies or by their own option (FU-006). The repository's probes are unchanged.
  - API-13 ran in an `ubuntu:22.04` container, because the host has no compiler.
- Evidence folder: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-72-app-requires-extension/tickets/in-progress/autobyteus-72-app-requires-extension/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

The product source is `fa83edf982` in every environment. Later commits change only the ticket folder and test files.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | source `fa83edf982` | Linux x64 (kernel 7.0), 8 cores | Node 22.23.2, worktree build of the server and web, Chrome 151 | `env -i`, temp `HOME`, `umask 022` |
| ENV-2 | `cfe7cfb2cc` | disposable `ubuntu:22.04` container | Node 22.23.2, Go 1.27.4 | fresh clones, frozen install, the workflows' job variables |
| ENV-3 | AppImage built from `cfe7cfb2cc` (ENV-2) | Linux x64, private Xvnc display | packaged desktop 1.5.21-beta.8, sha256 `ded27aac…fbfb8` | isolated instance; second node (worktree build) and older node (released `v1.5.21-beta.8` server) added by access code; signed stand-in catalog; English |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, UC-006; AC-001, AC-002, AC-009 | SDK packages | `Reused` `IMP-01` | | `Pass` | | | ran at `3351f1485b`; only the notice component and its spec changed after |
| API-02 | UC-001 to UC-007; AC-004, AC-008 to AC-010, QR-001, QR-002 | server unit, architecture, integration, phone list | `Reused` `IMP-04`, `IMP-05` | | `Pass` | | | same |
| API-03 | UC-002, 004, 005, 007, 008; AC-003 to AC-006, AC-010 | web specs | `Reused` `IMP-06` | | `Pass` | | | ran at `fa83edf982` |
| API-04 | AC-001, gates | repository, sample | `Reused` `IMP-03`, `IMP-07` to `IMP-10` | | `Pass` | | | server and web code unchanged since |
| API-05 | UC-006; AC-009 | standalone host | `Reused` `IMP-14` | | `Pass` | | | the standalone host does not render the changed component |
| API-06 | UC-005, UC-007 | existing phone application cases | `Reused` `IMP-12` | | `Pass` | | | ran at `fa83edf982` |
| API-07 | UC-001, UC-007; AC-001, AC-009, AC-010 | built server: extensions, applications, node access, remote access | `pnpm -C autobyteus-server-ts exec vitest run tests/e2e/extensions tests/e2e/applications/{app-catalog,app-config,app-pages} tests/e2e/node-access tests/e2e/remote-access tests/e2e/startup tests/unit/remote-access --no-watch` | ENV-1 | `Pass` | `API-07-server-e2e.txt` | `Total: 43 files`; only gated live suites skipped | `API-28` was red once at `240073ms` (the suite's node-start limit, saturated disk) and passed alone in 128.8 s |
| API-08 | UC-001, UC-002, UC-005, UC-006; AC-001, AC-002, AC-004, AC-008 to AC-010, QR-001, QR-002 | built node: manifest refusal, three REST routes, paired phone, restart | `pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts --no-watch` | ENV-1 | `Pass` | `API-08-required-extensions-e2e.txt` | `Tests  8 passed (8)` | first run 7/8: my expectation after a restart was wrong (the start sweep removes a failed install, so it reads `notInstalled`), corrected |
| API-09 | UC-007 | seven existing application browser probes on a built node | `pnpm -C autobyteus-web test:e2e:<name> -- --output-dir=<new>` for configuration, setup-without-default-runtime, full-mode, header-and-links, voice-input, page-isolation, listing | ENV-1 + Chrome path; scripted AGY CLI for configuration and page-isolation | `Pass` | `API-09-existing-browser-probes.txt` | configuration, page-isolation, setup-without-default-runtime, listing `result: Pass`; full-mode and voice-input `Pass` without the out-of-date expectation; header-and-links: only the sandbox-message count, `2` here and `2` on base `1ef51a4a18` | three probes are red as shipped for reasons older than this change (FU-006); unstated host inputs (FU-007) |
| API-10 | UC-002, 003, 004, 007, 008; AC-003 to AC-007, AC-010 | desktop renderer in Chrome, built node, stand-in catalog and desktop shell | `pnpm -C autobyteus-web test:e2e:application-required-extensions -- --output-dir=<new>` | ENV-1 | `Pass` | `API-10-result.json`, `API-10-{a..g}-*.png` | `"result": "Pass"`, cases `API-10a` to `API-10g`; `"browserErrors": []` | the two `ERR_FAILED` entries under `expectedBrowserErrors` are the requests cases d and f abort on purpose |
| API-11 | UC-005, UC-006, UC-007; AC-004 (c), AC-008, AC-009 | production phone bundle, paired phone at 390×844 and 360 px | `pnpm -C autobyteus-web build:mobile-web`; `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-72-1,MSP-781-1,…,MSP-781-8 --output-dir=<new>`; run 3 `--cases=MSP-72-1` at `101533ba23` | ENV-1 | `Pass` | `API-11-phone-cases.txt`, `API-11-MSP-72-1-*.png` | `MSP-72-1 Pass`, all `MSP-781-*` `Pass`; `Update AutoByteus there first.` with `"links": 0` | the 781 cases were rerun because their import helper gained `requiredExtensions`; the run's only browser errors are the known favicon 401s |
| API-12 | UC-002, 006, 008; AC-004 (a, b), AC-005, AC-006, AC-009 | published extension catalog, real Computer Engine 1.0.0 (virtual machine), sample `computer-desk`, built node, Chrome with stand-in shell | temporary journey `API-12-real-computer-engine.mjs` | ENV-1 | `Pass` | `API-12-observations.json`, `API-12-01..10-*.png` | `"result": "completed"`; states `notInstalled`, `notReady`, `ready` (after 280 s), `off`, `ready`, `notInstalled`; Send answers name each state, then `Sent.`; `browserErrors` `[]` | the two red update toasts in the screenshots come from the script's stand-in desktop shell, which answers no updater call |
| API-13 | UC-001, 006; build inputs changed (contract and SDK packages) | fresh clones, `ubuntu:22.04` container | `release-application-sdk.yml` job `verify` and `release-desktop.yml` job `Build Linux x64`, their steps in order | ENV-2 | `Pass` | `API-13-fresh-start.txt` | every `### EXIT 0`; `Packaged server startup validation passed`; `clean ubuntu:24.04 image` | the startup step first failed in my bare container for a missing system library (`libglib`) and passed on the same build with the runner's libraries |
| API-14 | UC-002, 004, 008; AC-003, AC-004 (a, b, c, d, e), AC-005, AC-006, AC-007 | packaged desktop app, its own window and a second node's window | driven over the app's control port: install two applications from folders, read the notice, follow the link, install, Check again, Configure panel, turn off, turn on, too-new extension, add a second node and open its window | ENV-3 | `Pass` | `API-14-packaged-desktop.txt`, `API-14-{03..13,17..19}-*.png` | `"top":288,"bottom":396,"viewport":772`; `greeting kept typed before Check again`; `isn't installed on Second Node`; `links ["#/nodes"]`; `errors so far []` | the "1 update" sidebar badge is the scripted AGY CLI's runtime update; the handshake line behind the panel is the fixture's static page |
| API-15 | UC-002; AC-010, AC-002 | released older node `v1.5.21-beta.8`: its import, its route, and its window in the new app | import with and without the key; `GET …/required-extensions`; open its window, the page and the Configure panel | ENV-1 (node), ENV-3 (window) | `Pass` | `API-15-older-node.txt`, `API-14-21-older-node-page.png`, `API-14-22-older-node-panel.png` | `Application manifest contains unsupported key 'requiredExtensions'.`; route `404`; `notices 0 alerts 0 enter enabled true` | the two 404 console lines are the browser's log of the expected answers |
| API-16 | repository gates | catalog, module cycles, server typecheck | `pnpm check:test-catalog`; `pnpm check:module-cycles --ticket`; `pnpm -C autobyteus-server-ts typecheck`; `./scripts/check_secrets.sh` | ENV-1 | `Pass` | `API-16-gates.txt` | `production errors: 0`; test errors `760` in `261` files (baseline); catalog `OK`; module cycles `exit 0` | the three module-cycle review findings are dispositioned in `code-review-report.md` (CAND-005); the secret gate runs again after the last commit |
| API-17 | UC-001, UC-006; AC-011 | developer documentation | read `docs/custom-application-development.md`, "Required extensions" | ENV-1 | `Pass` | `API-17-doc-read.txt` | declaration, `**What the user sees.**`, `**What your page can ask.**`, state table | the statements match what API-08, API-10 and API-15 observed |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 valid declaration passes `validate`, `pack`, import | Yes | API-01, API-04, API-08, API-14 | `Proven` | |
| AC-002 invalid list refused by name everywhere; absent = none | Yes | API-01, API-08 | `Proven` | |
| AC-003 not installed: title and line, English and Chinese | Yes | API-10a, API-12, API-14 | `Proven` | |
| AC-004 (a) off, (b) not ready, (c) newer, (d) not available, (e) another node | Yes | (a) API-10d, API-12, API-14; (b) API-08, API-10c, API-12, API-14; (c) API-10g, API-11, API-14; (d) no build here API-08, API-14, container API-02; (e) API-10g, API-14 | `Proven` | |
| AC-005 ready shows nothing; Check again keeps unsaved changes | Yes | API-10, API-12, API-14 | `Proven` | |
| AC-006 link opens Settings with the card in view; installed as before | Yes | API-10b, API-10e, API-12, API-14 | `Proven` | |
| AC-007 Enter stays enabled and opens the application | Yes | API-10, API-12, API-14 | `Proven` | |
| AC-008 phone: names the computer, no link | Yes | API-08, API-11 | `Proven` | |
| AC-009 `requiredExtensions.list()`, order, `[]`, standalone, rejects | Yes | API-01, API-05, API-08, API-11, API-12 | `Proven` | |
| AC-010 failed or missing route harms nothing; failed Check again | Yes | API-03, API-10d, API-10f, API-15 | `Proven` | |
| AC-011 developer documentation | No | API-17 | `Proven` | |
| QR-001 the page never waits; at most one catalog read | No | API-02, API-08 | `Proven` | |
| QR-002 a page reads only its own extensions, three facts | Yes | API-02, API-08 | `Proven` | |

## Validation Confidence Scorecard

"Post-repository" counts the reused checks and my repository-resident cases (API-01 to API-11, API-16, API-17).
"Final" adds the real engine, the fresh-start build, the packaged app and the older node (API-12 to API-15).

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 95% | 97% | AC table above | (c) and (d) proven with stand-ins: a published extension cannot be made too new or unbuildable | nothing material |
| Changed-boundary execution directness | 90% | 97% | built node, browser, phone bundle, packaged renderer, real engine | none material | — |
| Cross-boundary integration realism and mock gap | 75% | 95% | API-12 real catalog and engine; API-14 real shell and second window | real phone hardware is emulated | a real phone |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | AppImage from a fresh clone, isolated instance, released older node | fixture applications and a scripted agent CLI; no model run (agents unchanged) | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | offline node, failed install, restart, route failure, older node, off, removed | a live catalog outage in mid-session was not forced on the real engine | — |
| User-surface, browser, and desktop-shell confidence | 80% | 95% | API-10, API-11, API-14 | macOS, Windows and arm64 packages not run; phone emulated | release CI, a real device |
| Durable regression coverage quality and relevance | 95% | 95% | server E2E (8), desktop probe (7), phone case | the real-engine and packaged-app journeys stay temporary: they need a live catalog, a virtual machine and a display | — |

- Overall post-repository confidence: 87%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories (610/7 and 669/7)
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: no real phone or iPad; macOS, Windows and Linux arm64 packages were not run; the
  publish steps of the release workflows were not run. No file of the change is specific to a platform.

## Broader Validation Decision

- Decision: `Required` (executed)
- Execution mode: `Project Desktop Validation`, `Lifecycle` (fresh-start build, older node), `Other` (real Computer Engine)
- Confidence gap or residual risk it addresses, and the expected gain: at 87% the extension, the desktop shell and the
  second window were stand-ins, the build had not been proven from a fresh clone, and no older node had been tried.
- Browser validation needed, and why or why not: yes, done in API-10 to API-12: the change is a screen and a journey
  across two screens.

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: as planned: the AppImage of API-13 as an isolated
  instance on a private Xvnc display under `env -i`, with a second node and an older node.
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent API-10,
  API-12; packaged renderer, node names and per-window link targets API-14; older node's window API-15.
- Effect on any already-running desktop application: `None`
- Behavior not directly proven and its confidence consequence: macOS and Windows windows; low, same renderer.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

An older AutoByteus refusing the new key is its existing manifest rule (API-15), not a path this change keeps.

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`
- Commits: `2d57535075`, `101533ba23`

| Path / Test | Change | Case IDs | Removal Rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-required-extensions.e2e.test.ts` | `Added` | API-08 | |
| `autobyteus-web/tests/e2e/app-config/application-required-extensions-probe.mjs` | `Added` | API-10 | |
| `autobyteus-web/package.json` (script `test:e2e:application-required-extensions`) | `Updated` | API-10 | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-72-cases.mjs` (`MSP-72-1`) | `Added` | API-11 | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-781-cases.mjs` (import helper passes `requiredExtensions`) | `Updated` | API-11 | |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` (runs `MSP-72-1`) | `Updated` | API-11 | |

- Added or updated paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: `N/A`, nothing removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Extension catalog | signed stand-in on loopback (API-08, 10, 11, 14) | a test must produce too-new, unbuildable and offline cases | the published catalog was used in API-12 |
| Extensions | stand-in server parts that write one file and can hold an install | deterministic states in seconds | real Computer Engine in API-12 |
| Desktop shell (`window.electronAPI`) | stand-in in the browser probes (API-10, 12) | the probes run in Chrome | real shell in API-14 |
| Agent runtime | the repository's scripted AGY CLI fixture | only to make the fixture team configurable; no agent runs | agents are unchanged |
| Phone | headless Chrome at 390×844 and 360 px, paired through Phone Access | no device here | no real touch hardware or Safari |
| Release runner | `ubuntu:22.04` container | no hosted runner here | publish, macOS, Windows, arm64 steps `Not Tested` |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Nodes, dev servers, Chrome of the suites and probes | Yes | stopped by each suite | no process left |
| Temporary probe copies `zz-tmp-ar72-*.mjs` (API-09) | Yes | deleted | not in the worktree |
| Base control clone for API-09 | Yes | deleted | removed |
| API-12 Computer Engine, its virtual machine and node root | Yes | Removed through the app, root deleted | removed; the script's cleanup matched processes by the node root's path and also ended my own monitoring shell, nothing else |
| API-13 containers and images, root-owned mount folder | Yes | removed | Docker images back to the three that were there; the two running user containers untouched |
| API-14 isolated instance `iso-42701-7a85`, window driver, second and older nodes, catalog server, Xvnc `:74` | Yes | stopped | ports released, no process left |
| `/var/tmp/ar72`, `/tmp/ar72-api-e2e`, the instance log | Yes | deleted | removed; an older instance log dated 2026-12-24 is not mine and stays |
| Scratch folder `scratch-72-api-e2e` (probe scripts, logs, released server package) | Yes | deleted after the evidence commit | removed |
| Build output in the worktree (`dist*`, untracked `applications` build folders) | Yes / implementer | left uncommitted in the ticket worktree | goes with the worktree |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner (on `Fail`): `N/A`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes: no defect of the change was found. Follow-ups added by this round: FU-006 (urgent) and FU-007 in
  `follow-ups.md`, for the Solution Designer to send.
