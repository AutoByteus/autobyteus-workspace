# API/E2E Execution Coverage Report — autobyteus-774

The run record and the result. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

## Round

- Coverage investigation: `tickets/in-progress/autobyteus-774-applications-page/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 2, `/code_reviewer` CRR-003 Pass (Targeted Delta Review, 10/10; range `b710b3f65c..bfa2dfe0d6`, code `a8db055ba1`, review docs `8702f3694a`). During the round, IR-003 (`2183723713`, F-1/F-2 found here) was added at the founder's request.
- Prior round reviewed: round 1 (`API-REV-001`, Fail on AF-API-01)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - The founder asked that a product failure not end the round (API-02's two findings): the probe records them and goes on, every planned case ran, and at his request the findings went straight to `implementation_engineer`; only API-02 was rerun on the fix (no duplicate runs).
  - API-05 failures were compared with the base commit `f527ea0a18` (same runner) to separate this ticket's from earlier ones.
  - The fresh-start builds use the local pnpm store (content-addressed, same lockfile) instead of a runner's empty cache, and `CI=true` as on the runner.
- Evidence folder: `tickets/in-progress/autobyteus-774-applications-page/evidence/api-e2e/` on branch `codex/autobyteus-774-api-e2e` (the handoff names the commit; clone `/private/tmp/api774/wt`)

## Routing Classification

- Task size: `Large`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Required` (requested in this round's handoff)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | round 1: `1c7177b39f` (code `19d767ec23`) | macOS darwin arm64 | Node v22.23.1 | as round 1 (kept for API-R01 and round-1 rows in the history) |
| ENV-2 | `11080024f2` (code `a8db055ba1`) + this branch's test edits, own clone `/private/tmp/api774/wt`; from API-02's rerun on: `cef56b449e` (code `2183723713`, IR-003) | macOS darwin arm64, load 9–60 (system indexing) | Node v22.23.1; server `dist` built from the clone (`build-r2.log`); headless system Chrome 158.0.8127.108; Nuxt dev per probe | QR-003: every command under `scripts/cleanenv.sh` = `env -i` with PATH (+ `/private/tmp/api774/bin`), HOME=<own resolved folder per case: `homes/ls-r2`, `api06-r2`, `api01-r2`, `api02-r2`, `api03-r2`, `api05-*`, `api07`, `api08`>, TMPDIR, USER, LOGNAME, LANG=en_US.UTF-8, PLAYWRIGHT_BROWSERS_PATH (+ PLAYWRIGHT_CHROME_EXECUTABLE_PATH for API-05). No `AUTOBYTEUS_*`, `DB_NAME`, `DATABASE_URL`, `ENABLE_*`, provider keys or npm tokens inherited. Suites' servers from `createSanitizedTestEnvironment`; probes' nodes from an allowlist + own HOME. Never the user's nodes, `~/.autobyteus` or the running AutoByteus. Scripted runtimes only (`agent-runtimes-fake-cli.mjs` as `codex`/`agy`/`grok`; `agy-failure-cli.mjs`) |
| ENV-3 | base `f527ea0a18`, clone `/private/tmp/api774/base774` | as ENV-2 | install from the local store, SDK contracts + frontend SDK built | API-05 base comparison only |
| ENV-4 | fresh clones of `codex/autobyteus-774-api-e2e` at `8909f41dac` (contains IR-003): `/private/tmp/api774/fresh774`, `/private/tmp/api774/freshsdk774` | as ENV-2 | `pnpm install --frozen-lockfile` only, then the release jobs' commands | `CI=true`; `npm_config_store_dir` = local store for every pnpm call; no signing identity (`CSC_IDENTITY_AUTO_DISCOVERY=false`), no Apple or npm secrets |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-R01 | all (unit, spec, integration, typecheck layers) | repository suites | Reused: IMP-01..09, IMP-11..13 (round 1), IMP-14..18 (IR-002, reused by CRR-003), IMP-19 (IR-003 specs) | — | Pass (Reused) | `evidence/IMP-*` (ticket evidence) | each log's summary line; IMP-19 `19 passed` | The code they exercise is unchanged since each ran; IR-003 touched only `applicationsPageStore.ts` and `ApplicationInstallDialog.vue`, covered by IMP-19 |
| API-04 | UC-014; AC-013, AC-015, AC-016, AC-017; walks (a)–(c); CR-005 | built server; the app's backend starts its team; the node's team run record and readiness | `cleanenv.sh homes/ls-r2 APPLICATION_LAUNCH_SETTINGS_EVIDENCE_DIR=… -- pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-launch-settings.e2e.test.ts --no-watch` | ENV-2 | Pass | `API-04/run-r2.log`, `API-04/application-launch-settings-receipt-r2.json`, `API-04/application-launch-settings-server-r2.log` | `Tests  6 passed (6)`; receipt `LS-06.antigravity_cli.signedOut`: every issue `RUNTIME_AUTHENTICATION_UNAVAILABLE`, cause `{kind:"SIGN_IN_REQUIRED",runtimeKind:"antigravity_cli"}`, message "Not signed in on this node. Run `agy` to sign in."; `LS-06.grok_build.signedOut` the same with "You are not authenticated."; both `signedIn`: `{status:"RUNNABLE",issues:[]}`; `launchSignedOut` status 500 | LS-01..LS-05 as round 1 (unchanged code). LS-06 new: team defaults on `antigravity_cli`/`grok_build`; the scripted CLI linked as `agy`/`grok` reads `agy-account`/`grok-account`. The node's Grok reason text reads "Grok Build authentication is unavailable: You are not authenticated."; the web never shows the server text (the notice is built from `cause`), see API-03 S05 |
| API-06 | all server behavior | whole server E2E | narrow: the six round-1 files; standalone fixture fix; then `cleanenv.sh homes/api06-r2 -- pnpm test:e2e` (clone root), alone | ENV-2 | Pass | `API-06/narrow-six-r2.log`, `API-06/standalone-fixed-r2.log`, `API-06/whole-server-e2e-r2.log` | narrow: 5 files pass; standalone `1 passed`; whole: `Test Files  153 passed | 195 skipped (348)`, `Tests  696 passed | 933 skipped (1629)`, exit 0, 1714 s | AF-API-01 resolved. `standalone-application-configuration.e2e.test.ts` (Needs Update): its host's team runs on Antigravity and the host read the real `agy` on PATH, signed out in the test's empty HOME; the host env now sets `ANTIGRAVITY_CLI_COMMAND` = `tests/fixtures/agy-failure-cli.mjs`. `FAILED` lines in the log are provoked-failure tests' own output |
| API-01 | removed capability (other ticket's probe) | browser probe on two real nodes | `cleanenv.sh homes/api01-r2 -- node tests/e2e/projects-feature-probe.mjs --skip-server-build --output-dir=… --browser-executable=<Chrome>` | ENV-2 | Pass | `API-01/run-r2.log`, `API-01/result-r2.json` | `"result":"Pass"`, PT-E2E-001..017 Pass, cleanup ports released, temp removed | the rewritten probe's first run |
| API-02 | UC-001..UC-010, UC-012; AC-001..AC-010; QR-001..QR-003 | browser on a real built node + signed loopback list | `cleanenv.sh homes/api02-r2 -- node tests/e2e/application-listing-probe.mjs --output-dir=… --browser-executable=<Chrome>` | ENV-2 | Pass (on IR-003); before the fix: product findings F-1, F-2 | `API-02/result-r2.json` (fix), `API-02/result-r2-before-fix.json`, `API-02/P08-after-replace-mark-before-fix.png`, `API-02/P08-file-refused-before-fix.png`, `API-02/P02-page-available.png`, `P04-updated.png`, `P06-unreachable.png`, `P07-removed.png`, `P08-file-replace.png`, `P08-file-refused.png`, `P10-section-applications.png`, `P11-phone-window.png`, `P12-needs-connecting.png`, `P13-zh-cn.png`, `P14-after-restart.png`, `API-02/probe-runs.txt` | fix: P01–P14 `Pass`, `productFindings: []`, `unexpectedBrowserErrors: []`, P08 `replacedMark: true`, `escClosed: true`, `focusAfterRefusal.tag: "SECTION"`; P01 `envAfterStart` without `ENABLE_APPLICATIONS`, `refusedWrite: SERVER_SETTING_UPDATE_REJECTED`, `listFetches: 0`; before fix: F-1 `observed: "Installed"`, F-2 `focusAfterRefusal.tag: "BODY"` | F-1: after a file Replace the card stayed "Installed" (web matched the package's `displayName`, a folder name, with the app's name). F-2: after a refused file, focus fell to `<body>` and Esc did not close the dialog. Low; sent to `implementation_engineer` at the founder's request, fixed in IR-003. First runs also fixed probe errors (`probe-runs.txt`). The replaced app is the new version (P08) |
| API-03 | UC-014; AC-013, AC-014, AC-015, AC-017, AC-018; CR-005 in the UI | browser on a real built node, scripted Codex/AGY/Grok | `cleanenv.sh homes/api03-r2 -- node tests/e2e/application-setup-without-default-runtime-probe.mjs --output-dir=… --browser-executable=<Chrome>` | ENV-2 | Pass | `API-03/result-r2.json`, `API-03/S01-signed-out.png`, `API-03/S05-antigravity-signed-out.png`, `API-03/S05-grok-signed-out.png`, `API-03/S05-grok-signed-in.png`, `API-03/probe-runs.txt` | S01–S05 `Pass`, `browserErrors: []`; S05 antigravity: `command: "agy"`, `entryReason: "Can't run yet: Antigravity CLI isn't signed in."`, `enterDisabled: true`, notice without "unavailable"; grok: `button: 1` ("Sign in to Grok Build", the node's browser route for `grok login --oauth`), entry "isn't signed in"; then signed in + Check again → Enter on | S05 new (the reviewer's "one real run"). A running app is entered as it is (REQ-006), so S05 stops it first. The Grok button was not pressed |
| API-05 | UC-011 (running-apps socket always on) | 12 probes the ticket edited (fixture routes, header/links, desktop links) | runner `/private/tmp/api774/scripts/api05.sh` (each probe under cleanenv, own HOME, fresh output dir, one at a time); failures again at base (`api05-base.sh`, ENV-3); `application-links-desktop-probe.mjs --app-web-root=<fresh774>/autobyteus-web` on API-07's packaged app | ENV-2/3/4 | Pass (in scope); FU-005, FU-006 out of scope | `API-05/head-summary.txt`, `API-05/base-summary.txt`, `API-05/base-comparison.txt`, `API-05/standalone-agent-error-stop-before-fix.json`, `API-05/standalone-agent-error-stop-after-fix.json`, `API-05/fullscreen-check.txt`, `API-05/application-links-desktop-result.json`, `API-05/DL-02-box.png` | Pass at head: agent-org-draft-retention, agent-org-task-team-disclosure, background-agent-renderer-contention; standalone-agent-error-stop after its stub answers `/ws/applications/running` (`exit 0`); application-links-desktop `"result":"Pass"` DL-01..06, `forced: false`. Six fail identically at base (`base-comparison.txt`) | Made untrue by this ticket and fixed here: standalone-agent-error-stop (the feed is open in every window; base passes), application-links-desktop (every listed team is readiness-checked; its fixture team runs on Antigravity: the scripted AGY goes first on the packaged app's PATH). Earlier failures: FU-005 (six probes, urgent, Task autobyteus-784). header-and-links: HL-01, HL-02 Pass; HL-03+ Not Tested — headless Chrome 158 refuses full screen (FU-006) |
| API-07 | packaging (build inputs changed) | fresh clone + frozen install + release-desktop.yml macOS ARM64 job | `/private/tmp/api774/scripts/api07.sh` under cleanenv: clone → `pnpm install --frozen-lockfile` → in `autobyteus-web`: `NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace pnpm build:electron:mac -- --arm64` → "Verify bundled Prisma ARM64 engine target" → "Verify packaged terminal runtime ARM64" (with `--spawn-probe`) | ENV-4 | Pass | `API-07/fresh-desktop-build.log`, `API-07/attempt1-no-CI-tail.log` | `AutoByteus_personal_macos-arm64-1.5.16-beta.3.dmg` and `.zip`; `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `prisma ARM64: OK`; `[terminal-runtime] ok: node-pty spawn probe`; `exit 0` | Attempt 1 stopped in `prepare-server.sh` (`ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`): no `CI` and the store given only on my command line (harness). Signing, notarization and the other OS builds: Not Tested (runner secrets / other OS) |
| API-08 | SDK/devkit contract | fresh clone + release-application-sdk.yml `verify` job | `/private/tmp/api774/scripts/api08.sh` under cleanenv (job steps in order: publish-step unittest with the runner's npm and with `npm@^11.5.1`, `pnpm install --frozen-lockfile`, build and test the four packages, `node --test scripts/application-sdk/application-sdk-release.test.mjs`, `pnpm application-sdk:verify`, `pnpm application-sdk:verify-packed --keep …`, `npm publish <tgz> --access public --dry-run`); for verify-packed the FU-752-04 substitute `api08b.sh`: `--installed-pnpm-only` with pnpm 10, 11 and latest each first on PATH | ENV-4 | Pass (with the FU-752-04 substitute) | `API-08/sdk-verify.log`, `API-08/verify-packed-substitute.log` | `Ran 11 tests … OK` ×2; package tests `# pass 15`, `# pass 34`, `Tests  10 passed`, `# pass 102`, release test `# pass 13`; `Application SDK versions are consistent.`; verify-packed: `Cannot find module '…/pnpm/12.29.0/bin/pnpm.cjs'` (corepack `pnpm@latest`); substitute: `pnpm 10.28.2 / 11.29.1 / 12.29.0: …` and `the packed packages at 0.1.4 install, create a starter, pack and validate` ×3; `+ @autobyteus/application-…@0.1.4` ×4 | FU-752-04 (752's follow-up, still open; latest pnpm is now 12.29.0): the launcher fails in an empty folder before testing anything, independent of these packages. Same substitute as 752 |
| API-09 | AC-011 | docs and localization | `rg -n -F` of the eight terms, excluding tickets, tests, build output | ENV-2 | Pass | `API-09/ac011-search-r2.log` | only retired/gone statements, comments, the retired-settings list and old evidence logs; `applications.md:299` "an existing `.env` line is removed at start" | CR-004 fixed |
| API-10 | — | my test edits | `cleanenv.sh homes/check-r2 -- pnpm -C autobyteus-server-ts typecheck`; `node --check` of the five edited probes | ENV-2 | Pass | `API-10/typecheck-r2.log` | `production errors: 0; test-file errors: 869 in 283 files (baseline 869 in 283 files)`, `[typecheck] PASS`; `node --check OK` ×5 | the web probes are `.mjs` (no typecheck); the build's own web typecheck in API-07: production 0, test baseline 85/35 |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-02 P02, P04–P06, P13; API-R01 | Proven | Applications in the navigation; Installed/Available; banners; zh-CN |
| AC-002, AC-003 | Yes | API-02 P03, P04, P05 | Proven | Install/Info/Open; Update and failed update; needs newer / not listed |
| AC-004 | Yes | API-02 P07 | Proven | Remove asks; data folder kept |
| AC-005 | Yes | API-02 P08 | Proven (on IR-003) | warning, Install, Replace → "Replaced"; refused file reason; Esc closes |
| AC-006 | Yes | API-02 P09 | Proven | folder bad path, Install, Reload, Remove |
| AC-007 | Yes | API-02 P10, P11, P12; API-01 | Proven | Settings without Applications (`?section=applications` → first section, Show application runs kept); phone-credential window; a window that needs connecting sends no owner request |
| AC-008 | Yes | API-02 P01, P14 | Proven | `.env` line removed at start (`false`, then `true`), write refused |
| AC-009, AC-010 | Yes | API-02 P01, P02 | Proven | no process and no list fetch at start; one fetch on owner open |
| AC-011 | No | API-09 | Proven | |
| AC-012 | No | API-R01 (IMP-03) | Proven (Reused) | |
| AC-013 | Yes | API-04 LS-01..03; API-03 S02, S03 | Proven | walks (a)–(c) in the UI and in the next run's record |
| AC-014, AC-018 | Yes | API-03 S01, S05; API-R01 | Proven | names only, no chooser, nothing locked, Folder row; readiness notice |
| AC-015, AC-016 | Yes | API-04 LS-01, LS-05; API-03 S01 | Proven | |
| AC-017 | Yes | API-04 LS-04; API-03 S04 | Proven | |
| CR-005 / SR-008, SR-009 (Antigravity/Grok readiness) | Yes | API-04 LS-06; API-03 S05; API-06 | Proven | signed in → runnable; signed out → sign-in notice (`agy`; Grok's sign-in), entry "isn't signed in", never unavailable; R-006, R-007 accepted risks stand |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 97% | every AC directly proven (API-02, API-03, API-04, API-09) | real Antigravity/Grok CLIs are scripted (their own sign-in answers are the reader's contract) | a real signed-in Antigravity/Grok, which needs the founder's accounts |
| Changed-boundary execution directness | 90% | 96% | the page, Settings, Configure, the node's launch and readiness, the packaged app | HL-03+ (full screen) not driven headless | FU-006 |
| Cross-boundary integration realism and mock gap | 90% | 95% | real built nodes, the app's own backend, real browser, the packaged desktop from a fresh clone | runtimes scripted | as above |
| Environment, configuration, identity, and fixture fidelity | 95% | 96% | QR-003 everywhere; own HOMEs; runner-like fresh builds | local pnpm store instead of an empty cache | a runner build (delivery) |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | signed in/out flips, refused file, failed update, unreachable/unverified list, restart, stop | — | — |
| User-surface, browser, and desktop-shell confidence | 85% | 95% | API-02, API-03, API-05 incl. the packaged desktop window | six older fixture probes red at base (FU-005) | Task autobyteus-784 |
| Durable regression coverage quality and relevance | 90% | 95% | LS-06; S05; probes now run green; base comparison | — | — |

- Overall post-repository confidence: 90%
- Overall final confidence: 96%
- Calculation method: simple average
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: scripted runtimes for Antigravity/Grok; FU-005/FU-006 (earlier failures that hide regressions in what those probes test)

## Broader Validation Decision (Mandatory)

- Decision: `Required` — executed
- Execution mode: `Browser` (API-01, API-02, API-03, API-05), `Desktop` (application-links-desktop on the packaged app), `Other` (fresh-start builds API-07, API-08)
- Confidence gap closed: the page, Settings, Configure and the readiness notices on real nodes; the packaged app from a fresh clone
- Remaining: HL-03+ headless (FU-006); signing/notarization (runner)

## Persisted-Data Transition Checks

- Approved decisions: `.env` `ENABLE_APPLICATIONS` removed at start and refused; saved rows' `resource_ref_json` ignored; member profiles realigned
- Representative existing data used: `.env` with `ENABLE_APPLICATIONS=false` then `true` (API-02 P01, P14); an old row naming a shared team (API-04 LS-05); a package entry with every retired key (LS-01, API-03)
- Approved transition followed without an unnecessary migration: `Yes`
- Version-specific runtime branch or fallback observed: `No`

## Compatibility / Legacy Scope Check

- Requirements/design introduce backward compatibility in scope: `No` (the old-key reader tolerance is the approved general reader policy)
- Compatibility-only behavior observed: `No`
- Durable coverage retained only for compatibility: `No`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage changed this round: `Yes`

| Path / Test | Change | Case IDs | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/application-launch-settings.e2e.test.ts` | Added (round 1), LS-06 added (round 2) | API-04 | scripted CLI linked as `codex`/`agy`/`grok`; header comment no longer says AGY is refused |
| `autobyteus-server-ts/tests/e2e/applications/standalone-application-configuration.e2e.test.ts` | Updated | API-06 | host env `ANTIGRAVITY_CLI_COMMAND` = scripted AGY |
| `autobyteus-web/tests/e2e/application-listing-probe.mjs` | Rewritten (round 1), fixed on first runs (round 2) | API-02 | refusal wording, warm-up, expanded-panel nav item, P06 waits for the app page, P14 restart sockets, product findings recorded |
| `autobyteus-web/tests/e2e/application-setup-without-default-runtime-probe.mjs` | Rewritten (round 1), S05 + first-run fixes (round 2) | API-03 | chooser check scope, packageId, Stop before S05, warm-up |
| `autobyteus-web/tests/e2e/projects-feature-probe.mjs` | Updated (round 1) | API-01 | |
| `autobyteus-web/tests/e2e/standalone-agent-error-stop-probe.mjs` | Updated | API-05 | answers `/ws/applications/running` as a node with no running apps |
| `autobyteus-web/tests/e2e/application-links-desktop-probe.mjs` | Updated | API-05 | scripted AGY first on the packaged app's PATH |

- Paths attached for test-code review: the seven above (`git diff 11080024f2..<handoff commit> -- autobyteus-server-ts/tests autobyteus-web/tests`)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why | Limitation |
| --- | --- | --- | --- |
| Codex CLI | `tests/fixtures/agent-runtimes-fake-cli.mjs` as `codex` | no account or model | one Thinking effort (`medium`) |
| Antigravity CLI | the same script as `agy` (API-04, API-03); `agy-failure-cli.mjs` (suites, standalone host, desktop probe) | no account | sign-in read is the scripted `agy models` answer |
| Grok CLI | the same script as `grok` | no account | `grok models` answer scripted; the Grok sign-in button not pressed |
| Application list | signed loopback list (API-02) | publisher stand-in | — |

## Temporary Methods And Cleanup

| Item | Owned | Cleanup Action | Result |
| --- | --- | --- | --- |
| probe nodes, Nuxt servers, browsers, Electron instance, fake app-servers | Yes | each probe's own cleanup | all `terminated`/`removed`; `fakeAppServers.leftRunning: []`; Electron `forced: false` |
| base clone `base774`, fresh clones `fresh774`, `freshsdk774`, HOMEs, raw evidence under `/private/tmp/api774` | Yes | removed by exact name after the handoff commit is fetched | see the revision record |
| suite runtime roots | Yes (the suites') | the suites remove them | — |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven: none
- Evidence decisions requested: `None`
- Follow-ups added: FU-005, FU-006 (urgent; sent by the Solution Designer → Task autobyteus-784)
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
