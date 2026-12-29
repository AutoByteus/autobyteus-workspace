# API/E2E Execution Coverage Report

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 1; implementation review passed (CRR-001 of IR-001)
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-68-07 also ran the switch-gated suites that use only scripted command lines, and API-68-22 also ran the desktop Linux job's steps up to packaging in a second clone (both written into the plan before they ran).
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-68-application-open-runtime-status/tickets/in-progress/application-open-runtime-status-68/evidence/api-e2e/`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): Medium
- Architectural risk (`Low`/`High`): High
- Input route (`Reviewed`/`Direct Low-Risk`): Reviewed
- Successful-output route (`Code Review`/`Delivery`): `Code Review`
- Proportional test-code review decision: `Required`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `3d3afbd332` (last code commit `e1d5853cd0`) plus this round's test files, committed with this report | Linux x64, 8 cores | Node v22.23.2; server built from the branch; scripted Codex CLI (`tests/fixtures/agent-runtimes-fake-cli.mjs`) where a case names it | `env -i`, temporary `HOME`; own data roots and loopback ports; no provider keys |
| ENV-BASE | `aae0b37b50` (the base), this round's new test files copied in | same | separate clone, installed and built from scratch | same |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-68-01 | all | repository gates | `check_licensing.py`, `check_repository_artifact_hygiene.py`, `pnpm check:test-catalog`, `pnpm check:module-cycles --ticket`, server and web `typecheck` | ENV-1 | `Pass` | `API-68-01-light-gates.log`, `API-68-01-typechecks.log`, `API-68-01-typechecks-with-new-tests.log`, `API-68-01-light-gates-with-new-tests.log` | `result: no new reciprocal folder pair`; `[typecheck] PASS` for server and web, again with the new test files; `production errors: 0`; `3763 test files in 80 groups … OK` | test-file type errors equal the baselines (server 712 in 242 files, web 84 in 34). Licensing, hygiene and catalog ran again on the staged tree |
| API-68-02 | AC-004, AC-006, AC-008, AC-010 | unit, integration | Reused: IMP-01, IMP-02, IMP-03, IMP-06, IMP-13, IMP-18, IMP-19 | | `Pass` | | | Since those commits the only code changes are one expression in `codex-app-server-process-failure.ts` (made in `1c83ab3471`, covered by IMP-02, IMP-18, IMP-19 and again by API-68-03) and one comment in an e2e file; IMP-03 and IMP-13 do not reach that expression |
| API-68-03 | picked groups | server unit | `vitest run` on the 234 server-unit files of the seven runtime groups, `server-lifecycle`, `runtime-accounts`, `agent-runtimes-page`, `others`; the one failing file again on the base | ENV-1, ENV-BASE | `Pass` | `API-68-03-server-unit.log`, `API-68-03-stream-wait-rule-base.log` | `2405 passed`, `1 failed`, `8 skipped`; the base fails the same rule on the same file | The one failure is red on the base and outside this ticket: FU-002 (already with the Project Task Manager) |
| API-68-04 | picked groups; AC-010 | web unit | `pnpm test:nuxt` on the 176 web-nuxt files of `phone`, `web-shell`, `app-pages`, `app-config`, `agent-runtimes-page`, `runtime-availability`, `codex-runtime`, `runtime-accounts` | ENV-1 | `Pass` | `API-68-04-web-unit.log` | `176 passed (176)`, `1468 passed (1468)` | |
| API-68-06 | UC-001–UC-009, AC-003–AC-008 | built server | server e2e folders of `app-config`, `app-runtime`, `app-pages` (30 files) | ENV-1 | `Pass` | `API-68-06-application-e2e.log`, `API-68-06-rerun-two-files.log` | first run `140 passed`, `3 failed` (`TEST_SERVER_START_FAILED`), 2 gated files skipped; rerun of the two files `3 passed (3)` | The 3 failures were mine: at 11:01 I started the server typecheck, whose prepare step deletes and rebuilds `autobyteus-ts/dist` while those two files were starting servers. Alone they pass. Skipped: the two live agent-conversation files (Claude, Codex) |
| API-68-07 | picked groups; shared fixture reach | built server | the other server e2e folders and every other e2e file that imports the scripted CLI (33 files), then the switch-gated scripted suites | ENV-1 | `Pass` | `API-68-07-other-server-e2e.log`, `-rerun-account-switch-branch.log`, `-gated-scripted.log`, `-gated-agy.log`, `-model-routing-branch-with-claude.log`, `-model-routing-base.log` | `130 passed`, `1 failed`; that file alone `24 passed (24)`; `busy-run-stop-now` and `native-standalone-host-shutdown` `✓`; delegated-copy `20` and `3 tests` `✓`; model routing `11 passed (11)` | The one failure (Claude account switch after an ignored interrupt, a timing case in code this ticket does not touch) did not repeat. MR-06 first failed on branch and base because my clean `PATH` lacked the real `claude`, which the suite needs; with it, signed out, all 11 pass. `gated-scripted.log` also holds the first, mis-configured attempt of the three AGY files (no `ANTIGRAVITY_CLI_COMMAND`). Skipped: live-runtime, GitHub-token and DeepSeek suites (no `dsh` here) |
| API-68-08 | UC-005 | real Codex CLI 0.180.0 | `codex-not-signed-in.e2e.test.ts`, `application-agent-conversation-codex-failure.e2e.test.ts` with `RUN_CODEX_E2E=1` | ENV-1 + real `codex`, throwaway `CODEX_HOME` | `Pass` | `API-68-08-real-codex-cli.log` | `codex-cli 0.180.0`, `2 passed (2)` | No account and no spend: the provider refuses the requests |
| API-68-10 | AC-005; UC-001, UC-006, UC-007 | built server, scripted Codex | `application-setup-asks-no-runtime-built-server.e2e.test.ts`; same file on the base | ENV-1, ENV-BASE | `Pass` | `API-68-10-asks-no-runtime-branch.log`, `-base.log` | branch `1 passed`; base fails: after server start alone it had started Codex programs and asked for model lists | 2 applications, each a team of 3; start, import, reload, two setup reads, Save, Reset: 0 programs, 0 model lists; the control (a real start) does start `codex app-server` |
| API-68-11 | AC-006; REQ-005, REQ-006; UC-004 | built server, real child process | `application-codex-not-installed-built-server.e2e.test.ts`; same file on the base | ENV-1, ENV-BASE | `Pass` | `API-68-11-codex-not-installed-branch.log`, `-base.log` | branch `3 passed (3)`; base `2 failed` with `Codex App Server command '/tmp/…/bin/codex' is not available.` | no program, then 20 starts of a `codex` ending with 127; server answers after; after "install" the agent and the team member answer |
| API-68-12 | AC-003; UC-004, UC-005 | built server, scripted Codex | `application-sign-in-and-send-again-built-server.e2e.test.ts`; same file on the base | ENV-1, ENV-BASE | `Pass` | `API-68-12-sign-in-send-again-branch.log`, `-base.log` | branch `2 passed (2)`; base `2 failed`: `Codex App Server authentication is unavailable: no logged-in account.` | agent and team member: sentence in the conversation and `RUNTIME_NOT_SIGNED_IN` in the run record; Sign in; same run and thread answer |
| API-68-13 | AC-008; UC-008 | standalone host process | `standalone-application-configuration.e2e.test.ts` | ENV-1 | `Pass` | `API-68-13-standalone-signed-out-branch.log` | `3 passed (3)`; signed out exits with `configuration-probe/slot:probeTeam` and the sign-in sentence | |
| API-68-14 | AC-001, AC-011; UC-001, UC-003 | phone view, built server, Chrome 390×844 | `test:e2e:mobile-shell --cases=MSP-68-1,MSP-68-2`; same cases on the base | ENV-1, ENV-BASE, fresh `build:mobile-web` on each | `Pass` | `API-68-14-phone-68.log`, `-phone-68-results.json`, `-MSP-68-*.png`, `-base-*`, `-first-run-test-navigation-fault.log`, `-mobile-web-build.log` | branch: both `Pass`, `openedAfterMs` about 350, `codexStarts: 0`, `signedOut: 0`; base: `settled: not_set_up` … `Codex App Server isn't available`, and `signedOut: 1` | The first branch run failed in my own case's navigation (fixed); one base run was cut off by an application restart and rerun |
| API-68-15 | AC-002, AC-004, AC-010; UC-002 | browser (Nuxt dev server, Chrome), built server | `test:e2e:application-setup-without-default-runtime` with the new S07 | ENV-1 | `Pass` | `API-68-15-application-setup-without-default-runtime.log`, `-result.json`, `-S07-*.png`, `-first-run-*` | `S01`–`S07` `Pass`; `enterOnAfterSetupMs: 6` | The first S07 run failed on an assertion of mine that claimed more than AC-002 ("no codex started at all"): the page's run-settings pickers read the runtime's model list, which the Scope Guardrail leaves out. Enter's gate takes no picker state (`applicationSetupGate.ts`) |
| API-68-16 | AC-004, AC-010; UC-009 | browser, built server | `test:e2e:application-configuration`, `:application-required-extensions`, `:application-page-isolation`, `:application-full-mode`, `:application-header-and-links` (the last two with `--browser-executable=/usr/bin/google-chrome`) | ENV-1 | `Pass` | `API-68-16-application-*.log` | each ends `exit: 0`; four print `Pass: …/result.json`, page isolation's result file says `Pass` | Full-mode and header-and-links first stopped because the bundled browser is not found under the temporary `HOME` (`*-first-run-no-browser.log`). The `Failed to fetch` lines in page isolation are the blocks the probe expects |
| API-68-17 | AC-001, AC-004; UC-001, UC-003 | phone view, built server | `test:e2e:mobile-shell --cases=` the 27 cases of every other `mobile-applications-*` module | ENV-1 | `Pass` | `API-68-17-phone-application-cases.log`, `-phone-computer-cases.log`, `-phone-986-9-rerun-branch.log`, `-*results.json` | 16 cases `Pass`, then 10 of 11 `Pass`; `MSP-986-9` alone `Pass` | The 11 computer cases first did not start: the sample app's build command was not linked in this worktree (dependencies installed before the devkit was built); relinked from the lockfile. `MSP-986-9` (a tap on an older app's computer picture) missed once; this ticket changes no viewer code |
| API-68-20 | AC-009; UC-001, UC-002 | phone and desktop view, built server, base and branch, scripted Codex answering at once, after 3 s, never | `probes/api-e2e/open-timing-before-after.mjs <checkout> <worktree> <out.json> now,slow,never`, branch then base, nothing else of mine running | ENV-1, ENV-BASE | `Pass` | `API-68-20-timing.log`, `-timing-branch.json`, `-timing-base.json`, `-timing-*-logs/*.png` | the table under Acceptance-Criteria Proof; branch `tapToPageOpenMs` 231 / 247 / 243; base `"> 150000 (the application page not reached)"` for 3 s and never | A measurement. Load average about 3–4 (other agents' work on this host) |
| API-68-21 | AC-003; UC-004, UC-005; `TESTING.md` "Runtime offers and agent launches" | real Codex CLI 0.180.0, built server, web app in Chrome, the SDK's chat panel; stand-in model provider | `probes/api-e2e/signed-out-sign-in-journey.mjs <worktree> <work folder> <evidence folder>`: signed out → send to the agent, then the team member → **Agent activity** and both run views → **Sign in** under Settings → Agent Runtimes → back, Enter, send again | ENV-1 + real `codex`, throwaway `HOME` and `CODEX_HOME` | `Pass` | `API-68-21-journal.jsonl`, `-journey.log`, `-provider-requests.jsonl`, `-codex-calls.log`, `-1-…png` to `-12-…png`, `-first-run-*` | chat: `Codex App Server isn't signed in on the node this agent runs on. Sign in …`; both activity rows `FAILED`, then `DONE`; run views `Codex App Server is signed out`; after sign-in `"same":true`, both answer, the member with `The application tool ran (a68).`; provider log: `signedRequest` false then true, instructions and tool present; `"userCodexAuthUnchanged":true` | Two earlier runs stopped on faults of my script: the dev server reloaded the page on the run screen's first visit (`-first-run-*`), then I expected the chat's sentence in the run view, which words the same failure itself. Finding outside this ticket: FU-003 (that card has no button on an application's run) |
| API-68-22 | release inputs (contracts package changed) | fresh clone: SDK release workflow and repository gates | `probes/api-e2e/runners/run-fresh.sh <worktree> <clone dir>`, first clone: hygiene, licensing, `pnpm install --frozen-lockfile`, the SDK workflow's `verify` job (publish-step test, build and test of the four packages, release test, `application-sdk:verify`, `verify-packed`, four `npm publish --dry-run`), server build, both typechecks, web guards, `check:contract-dist`; then the publish-step test with the publish job's npm | ENV-1, fresh clone of `3d3afbd332` | `Pass` | `API-68-22-fresh-start.log`, `API-68-22-publish-step-publish-job-npm.log` | every `status 0` up to the line `second clone at 3d3afbd332`; `the publish job's npm: 11.21.3`, `Ran 11 tests`, `OK` | |
| API-68-22 (desktop job) | release inputs | second fresh clone: desktop `Build Linux x64` job up to packaging | same script, second clone: hygiene, licensing, frozen install, web guards, typecheck, `prepare-server`, `generate:electron`, `transpile-electron`, `tsc -p build/tsconfig.json` | ENV-1 | `Not Tested` (the native compile and packaging; every other step passed) | `API-68-22-fresh-start.log`, `API-68-22-native-rebuild-not-possible.txt` | `status 1` on `prepare-server` with `node-gyp failed to rebuild … node-pty`; the four other build steps and checks `status 0`; `make: not found` | This host has no C/C++ compiler or `make`. `prepare-server` had built the server and the phone bundle and laid out `resources/server` before it stopped; the ticket changes no dependency file. Packaging, signing and the clean-image checks also need Go and Docker. The release pipeline runs all of them |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical (`Yes`/`No`) | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part: What You Tried And Why It Could Not Be Proven Here |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-68-14 (`MSP-68-1`), API-68-20 | `Proven` | |
| AC-002 | Yes | API-68-15 (`S07`), API-68-20 | `Proven` | |
| AC-003 | Yes | API-68-21 (screenshots of the chat and the agents area), API-68-12 | `Proven` | |
| AC-004 | No | API-68-04, API-68-06, API-68-14 (`MSP-68-2`), API-68-15, API-68-17 | `Proven` | |
| AC-005 | Yes | API-68-10 | `Proven` | |
| AC-006 | Yes | API-68-11, API-68-02 (IMP-01, IMP-02) | `Proven` | |
| AC-007 | Yes | API-68-06 (`application-model-no-longer-offered-built-server`, 2 tests) | `Proven` | |
| AC-008 | No | API-68-13, API-68-02 (IMP-03) | `Proven` | |
| AC-009 | Yes | API-68-20 | `Proven` | |
| AC-010 | No | API-68-04, API-68-15 | `Proven` | |
| AC-011 | Yes | API-68-14 (`MSP-68-2`) | `Proven` | |

**AC-009 before and after** (API-68-20; same test application, scripted Codex; milliseconds; load average about 3–4). "Never reached" means not within 150 s.

| Measure | Base, at once | Base, after 3 s | Base, never | Branch, at once | Branch, after 3 s | Branch, never |
| --- | --- | --- | --- | --- | --- | --- |
| Phone: tap → application page | 1052 | never reached | never reached | 231 | 247 | 243 |
| … of which the setup reading | 802 | 17999 | 18006 | 16 | 9 | 14 |
| … of which the application's own program start (`ensure-ready`) | 131 | not started | not started | 100 | 102 | 98 |
| Desktop: page → setup shown (includes the dev server's page load) | 2669 | 8273 | 8448 | 2366 | 2376 | 2238 |
| Desktop: setup shown → Enter on | 16 | never reached | never reached | 8 | 10 | 10 |
| Desktop: Enter → application | 202 | not reached | not reached | 179 | 202 | 172 |
| `ensure-ready` on desktop | 112 | — | — | 99 | 104 | 97 |
| Codex programs started during the run | 30 | 13 | 13 | 1 | 1 | 1 |

The one Codex program left on the branch is the desktop page's run-settings pickers reading the model list; the Scope Guardrail leaves the pickers out, and Enter does not wait for it (API-68-15, S07). At base, with 3 s or never, the phone says "Can't run yet: Codex App Server isn't available." and the desktop's Enter stays off.

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 98% | 06, 10–15, 20, 21 | AC-007's refusal text comes from the scripted Codex | a real account asked for a model its provider no longer offers |
| Changed-boundary execution directness | 95% | 98% | built server, real child processes, phone and desktop screens (06, 10–15, 21) | how Windows reports a missing or ending `codex` | a Windows run |
| Cross-boundary integration realism and mock gap | 88% | 95% | real Codex 0.180.0 (08, 21): account state, sign-in, instructions, an application tool, a reply | the model provider is a stand-in; sign-in by API key, not the ChatGPT browser flow (Settings code this ticket does not change) | a paid run on a signed-in account |
| Environment, configuration, identity, and fixture fidelity | 92% | 95% | clean environment, own data roots, fresh clones (22) | web app from the Nuxt dev server (phone: built bundle), not the packaged desktop app; the desktop job's native compile and packaging not run | the release pipeline's desktop build |
| Failure, edge-case, lifecycle, and recovery evidence | 96% | 96% | 11 (no program; 20 starts of a 127), 12, 13, 14, 15, 20, 21 | a node without free file descriptors (FU-001, outside this ticket); Windows | — |
| User-surface, browser, and desktop-shell confidence | 92% | 95% | 14, 15, 16, 17, 20, 21 | no packaged Electron app was opened; no shell file changed | — |
| Durable regression coverage quality and relevance | 96% | 96% | the new tests of 10, 11, 12 and 14 fail on the base for the changed behaviour | S07 and the standalone case were not run on the base (S07's behaviour is what API-68-20 shows at base; 13 holds preserved behaviour) | — |

- Overall post-repository confidence: 93%
- Overall final confidence: 96%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: Windows not run; no model on a real account; the packaged desktop app not built.

## Broader Validation Decision (Mandatory)

- Decision: `Required`
- Execution mode: `Browser`, `CLI` (the real Codex command line), `Lifecycle` (fresh-start build)
- Confidence gap or residual risk it addresses, and the expected gain: after the repository cases the real command line had only been seen signed out (no recovery), AC-003's screenshot of both places and AC-009's table did not exist, and a build input had changed. API-68-20, 21 and 22 closed those.
- Browser validation needed, and why or why not: yes; AC-001 to AC-003, AC-009 and AC-011 are about what a person sees on the phone and the desktop.

## Desktop Application Validation

- Approach executed, and any deviation from the investigation's plan: the web app in Chrome against a built server, and the phone client served by the server, as planned; the desktop Linux x64 job's compile and bundle steps in a fresh clone (API-68-22), where the native compile of `node-pty` could not run (no compiler).
- Cases proving web-equivalent behavior, and cases proving shell-specific or lifecycle behavior: web-equivalent: 14, 15, 16, 17, 20, 21. Shell-specific: none, no file under `autobyteus-web/electron` changed.
- Effect on any already-running desktop application: `None` (own data roots, loopback ports, temporary `HOME`; the user's `~/.codex` sign-in file has the same time and size afterwards, API-68-21).
- Behavior not directly proven and its confidence consequence: the native compile of `node-pty`, packaging, signing, the clean-image start and the packaged server start of the desktop app were not run (no compiler or Go toolchain on this host; the Docker daemon is the user's). The ticket changes no dependency, native module or Electron file; the release pipeline runs these steps.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (design spec; implementation handoff: nothing stored is read or written differently).
- Representative existing data used: none needed.
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use, discard/rebuild, or migration outcome: `N/A`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No` (the removed names are gone from source and tests)
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/applications/app-config/application-setup-asks-no-runtime-built-server.e2e.test.ts` | `Added` (1 test) | API-68-10 | |
| `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-codex-not-installed-built-server.e2e.test.ts` | `Added` (3 tests) | API-68-11 | |
| `autobyteus-server-ts/tests/e2e/applications/app-runtime/application-sign-in-and-send-again-built-server.e2e.test.ts` | `Added` (2 tests) | API-68-12 | |
| `autobyteus-server-ts/tests/e2e/applications/app-config/standalone-application-configuration.e2e.test.ts` | `Updated` (signed-out standalone host) | API-68-13 | |
| `autobyteus-server-ts/tests/fixtures/agent-runtimes-fake-cli.mjs` | `Updated` (new state `codex-reply`, off unless a test sets it) | API-68-12 | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-68-cases.mjs` | `Added` (`MSP-68-1`, `MSP-68-2`) | API-68-14 | |
| `autobyteus-web/tests/e2e/phone/mobile-applications-781-cases.mjs` | `Updated` (one helper exported, `runtimeKind` passed through) | API-68-14 | |
| `autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs` | `Updated` (registers `MSP-68`) | API-68-14 | |
| `autobyteus-web/tests/e2e/app-config/application-setup-without-default-runtime-probe.mjs` | `Updated` (`S07`, a Codex that never answers) | API-68-15 | |

- Added, updated or moved paths attached for proportional test-code review: `Yes`
- Diff or repository evidence supplied for removed paths: `N/A`, none removed by API/E2E.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Codex command line | scripted `codex` (`tests/fixtures/agent-runtimes-fake-cli.mjs`, or a shell script) in 06, 07, 10, 11, 12, 13, 14, 15, 17, 20 | to count, delay and fail it on demand, with no account | the real program is covered by 08 and 21 |
| Model provider | scripted, or a local stand-in Responses API (21) | no paid call; the change is before any inference | no real model behaviour |
| `codex login` (21) | a wrapper runs the real CLI as `codex login --with-api-key` with a fake key on stdin | no browser and no account | the ChatGPT browser sign-in was not exercised |
| "Codex not installed" (11) | no file, and a program that ends with 127 (what a node's own shim does) | the criterion's own two shapes | Windows not run |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probes `probes/api-e2e/open-timing-before-after.mjs` and `signed-out-sign-in-journey.mjs`; runner scripts in `probes/api-e2e/runners/` | Yes | kept with the ticket | committed |
| Scratch folder (base clone, two fresh clones, journey data, probe outputs) | Yes | removed | gone |
| Build folders my test preparation left in the worktree (`applications/brief-studio/dist`, devkit and frontend-SDK `dist/`) | Yes | removed | gone |
| `autobyteus-application-backend-sdk/dist/`, `…-sdk-contracts/dist/` (there before this round) | No | left | untracked, not committed |
| Offline frozen install in the worktree (to link the sample app's build command) | Yes | kept (ignored files only) | no tracked change |
| Servers, browsers, stand-in providers, silent `codex` processes | Yes | stopped by each test or probe | no process of this run left |
| Temporary `HOME` folders `/tmp/a68-home-*` | Yes | removed by the runner | none left |
| The user's `~/.codex`, `~/.claude` and running AutoByteus | No | not touched | the Codex sign-in file has the same time and size (API-68-21) |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: `/code_reviewer` (proportional test-code review)
- Notes:
  - Not tested: Windows; the desktop app's native compile, packaging, signing and clean-image start (API-68-22); a model on a real account and the ChatGPT browser sign-in.
  - **The base has moved since the handoff.** `origin/personal` is at `a76b79f826`, 75 commits past `aae0b37b50`. Both sides changed `TEST-CATALOG.md`, the SDK contracts' `src/index.ts`, two module documents, `docs/design-cases.md` and, with this round's tests, `mobile-shell-probe.mjs`. A trial merge of the committed branch (`d0d6312166`) has one conflict, in `docs/design-cases.md`; the other shared files merge automatically. Nothing in this report ran on a merged tree.
  - Follow-ups (`follow-ups.md`): FU-001 (code reviewer); FU-002 (a rule in `others` is red on the base; already with the Project Task Manager); FU-003 (new, not urgent: the signed-out card on an application's run page has no button).
  - CR-001 (Low, documents and one comment) is left for delivery's documentation sync.
  - The desktop application page still reads the runtime's model list for its run-settings pickers (outside this ticket by its Scope Guardrail); Enter does not wait for it.
