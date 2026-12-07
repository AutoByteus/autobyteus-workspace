# API/E2E Execution Coverage Report

The run record and the result. The plan is `api-e2e-coverage-investigation.md`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, `/implementation_engineer`'s IR-003 handoff
- Prior round reviewed: none
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: added controls for the three host-caused suite failures (API-06) and a controls check of the deleted-team card (API-16, after a screenshot showed disabled fields). The whole phone probe was not run (see API-20).
- Evidence folder: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/evidence/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `40a09f814e` (product code identical to `8ab9d66025`; the commit adds server tests only) | Linux aarch64 Docker container, root; no `sqlite3` program | Node v22.23.5, vitest, server built by `test:integration:prepare` | `env -i`, temp `HOME` |
| ENV-2 | `50228f3111` / `3322f07d68` (documents only since ENV-1) | same host | built node `dist/app.js` per journey with its own data root, `HOME` and `CODEX_HOME`; Nuxt dev server; headless `/usr/bin/chromium`; real codex-cli 0.172.0 and claude 2.1.335 | owner credential on browser requests; window 1200×800 unless stated; EN and zh-CN; native model = loopback LM Studio stand-in |
| ENV-3 | `3322f07d68`, fresh `git clone --no-local` | same host | pnpm 10.28.2 via corepack, Go 1.27.4 | workflow `run:` steps in order |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-008, AC-010, AC-011, AC-013 | server unit, integration, typecheck, architecture, migrations | IMP-23/23e, IMP-24, IMP-33, IMP-34, IMP-42, IMP-43 | — | `Pass` | — | — | `Reused`: no server product file changed after these ran |
| API-02 | AC-004..AC-008, AC-012, AC-013, AC-023, AC-028..AC-030 | web suite, typecheck, guards, mutants, contracts | IMP-21, IMP-30, IMP-39, IMP-40, IMP-41, IMP-44, IMP-45 | — | `Pass` | — | — | `Reused`: no web or contract file changed after `8ab9d66025` |
| API-03 | AC-001, AC-002 | red on the base and under mutation | IMP-29, IMP-31 | — | `Pass` | — | — | `Reused`: readiness code unchanged since |
| API-04 | AC-003, AC-005, AC-012, AC-021, AC-023, AC-028, AC-031 | browser probe at 1280×800 | IMP-32 | — | `Pass` | — | — | `Reused`: same source. It stages the signed-out and gone-choice states by rewriting one GET; API-09..API-18 use the real states |
| API-05 | AC-003, AC-028, REQ-001 | server E2E, real studio server over HTTP, scripted CLIs and a loopback model | `vitest run` on the two ticket e2e files (SU-04, SI-04 added) | ENV-1 | `Pass` | `API-05-new-server-e2e-cases.log`, `API-05-negative-control-saved-choice.log` | 8/8 passed; the control is red at "after a package reload" | Committed `40a09f814e` |
| API-06 | AC-013, all server | whole server E2E suite | `env -i … pnpm test:e2e`; then each failing file again with one host condition removed | ENV-1 | `Pass` | `API-06-whole-server-e2e-excerpt.log`, `API-06-control-runs.log` | `Tests  4 failed \| 657 passed \| 913 skipped (1574)`; controls `23 passed`, `4 passed`, `3 passed`; every application suite `✓` | The 4 failures and 1 setup failure are host conditions (Docker container, root, no `sqlite3`) in files identical to `origin/personal`: FU-012..FU-014 (sent). Skipped suites are the opt-in live ones |
| API-07 | — (build) | desktop release job, linux arm64 | `gen-arm64-job.py` → the job's `run:` steps from a fresh clone | ENV-3 | `Pass` | `API-07-fresh-start-desktop-job.log` | `[typecheck] PASS`, `Verified signed desktop release 1.5.15-beta.12 arm64`, `Packaged server startup validation passed`, `FRESH_START_JOB_DONE`, `exit=0` | Two steps are limited by this host, neither reached by the change: native units 57/84 as root (27 require uid ≠ 0; 84/84 on the same commit as uid 65534) and the clean-Ubuntu-image run (`Not Tested`: no `docker`). macOS, Windows and x64 jobs need their runners |
| API-08 | — (build) | application SDK `verify` job | the job's `run:` steps from a fresh clone (`gen-sdk-verify-job.py`) | ENV-3 | `Pass` | `API-08-fresh-start-sdk-verify-job.log` | `SDK_VERIFY_JOB_DONE`, `exit=0`, four `+ @autobyteus/…@0.1.1` dry-run publishes | The branch is not pushed, so GitHub has not run `verify`; the publish job needs a tag and the npm credential (`Not Tested`, unchanged by this ticket) |
| API-09 | AC-002, AC-003, AC-005, AC-009, AC-023 | Lead Radar 1.0.0 from the public list; real signed-out Codex | Settings → Applications → Install → Open; notice; agent → Claude, Save; agent → native model, Save; Tavily key (dummy); Enter; "Find leads" | ENV-2 | `Pass` | `API-09-lead-radar-1.0.0.log`, `API-09-signed-out-page.png`, `API-09-claude-saved.png`, `API-09-search-started.png` | `"listingStatus": "VERIFIED"`; both choices `"readiness": "RUNNABLE"`; `"requestCarriesTheTarget": true`; history `Running` | autobyteus-36 API-24 rerun. With a missing required setting the line under Enter is the setting's ("Tavily API key is not set."), 732's order; the notice still names the runtime |
| API-10 | AC-006 | the notice's sign-in with the real `codex login` | button → waiting → Cancel; button → sign-in completes (an `auth.json` appears in the node's `CODEX_HOME`, the login process ends) | ENV-2 | `Pass` | `API-10-11-codex-sign-in.log`, `API-10-waiting.png`, `API-10-signed-in-notice-gone.png` | `"host": "auth.openai.com"`; after Cancel `"codexLoginProcesses": 0`; `"setupReadsByThePageAfterSignIn": 1`, `"readiness": "RUNNABLE"` | on a node that has checked its runtimes (Settings → Agent Runtimes opened first); see API-12 |
| **API-11** | AC-006 (alternate), SCN-004 | a sign-in that does not finish | button → decline in the browser (`error=access_denied` to the login's callback) | ENV-2 | **`Fail`** | `API-10-11-codex-sign-in.log`, `API-11-notice-after-declined-sign-in.png`, `API-11-control-settings-shows-failure.png` | node `"state": "DID_NOT_FINISH"`, page `"failureTextShown": false`; control row text ends `Sign-in didn't finish. Try again.` | **F1** |
| **API-12** | AC-006, SCN-004, SCN-A1 | the button on a node that has not checked its runtimes | node just started → open the page → press "Sign in to Codex App Server" (a: 6 s after start; b: update checks off, 141 s after start) | ENV-2 | **`Fail`** | `API-12-sign-in-before-any-runtime-check.log`, `API-12-just-started-after-click.png` | both: `"code": "AGENT_RUNTIME_NOT_INSTALLED"`, `"codexLoginProcesses": 0`, `"waiting": 0` | **F2** |
| API-13 | AC-006 (alternate) | a node that cannot open a browser | node without `BROWSER`/`DISPLAY` → page, Copy | ENV-2 | `Pass` | `API-13-node-without-browser.log`, `API-13-en-node-command.png` | `open a terminal on the computer that runs this node`, clipboard `codex login`, no button; EN and zh-CN | |
| API-14 | AC-007, AC-029 | real Claude signed out → signed in; Check again | agent → Claude, Save; Copy; unsaved model and setting; sign in; Check again; stop the node; Check again | ENV-2 | `Pass` | `API-14-claude-command-and-check-again.log`, `API-14-claude-signed-out.png`, `API-14-after-check-again-unsaved-kept.png`, `API-14-check-failed.png` | clipboard `claude auth login`; after Check again `claude-haiku-5-5` and `unsaved note kept`; `Couldn't check again. Try once more in a moment.` | |
| API-15 | AC-008 | provider key missing, model not offered, runtime not available | page per cause; follow the link; save a dummy key | ENV-2 | `Pass` | `API-15-other-causes.log`, `API-15-provider-key-missing.png`, `API-15-model-not-offered.png`, `API-15-runtime-not-available.png` | causes `API_KEY_REQUIRED`, `MODEL_NOT_OFFERED`, `RUNTIME_NOT_AVAILABLE`; links open `api-keys` / `agent-runtimes` | Runtime key missing (DeepSeek Harness) is covered by API-01/02 only (`dsh` not installed). The approved text TXT-KEY-PROVIDER reads "a Anthropic model" with this provider: wording, for the Solution Designer |
| **API-16** | AC-028, AC-008, REQ-001, REQ-005 | a really deleted saved team, node restart | save an own shared team, delete it, restart the node, open the page; inspect the card's controls; "Use the app's team"; "Reset to defaults" | ENV-2 | **`Fail`** | `API-16-deleted-saved-team.log`, `API-16-deleted-team-notice-en.png`, `API-16-agent-card-fields-disabled.png` | notice fix `Choose another runtime or model below …, then press Save.` while the runtime `select` and model button are `"disabled": true` | **F3**. Everything else holds: 200 after delete and restart, plain texts in EN and zh-CN, no identifier, both ways back work |
| API-17 | AC-030 | Configure of an entered application after a sign-out | enter → sign Codex out → ⋯ → Configure → sign in → Check again | ENV-2 | `Pass` | `API-17-configure-panel-after-sign-out.log`, `API-17-configure-panel-notice.png` | the panel's notice title `Brief Studio can't run yet`; gone after Check again | |
| API-18 | REQ-004, REQ-023, AC-012, AC-031 | narrow widths | notice (command and button variants) and unsaved rows at 1200, 1024, 800, 640, 390 px, EN and zh-CN | ENV-2 | `Pass` | `API-18-narrow-widths.log`, `API-18-command-en-390.png`, `API-18-button-zh-CN-640.png`, `API-18-pinned-row-en-800.png` | `"problems":[]`, every `overflow` 0 | |
| API-19 | AC-011 | standalone host, real signed-out Codex | `startStandaloneApplicationHost` signed out, then signed in | ENV-2 | `Pass` | `API-19-standalone-host.log` | `RESULT PASS: refused with ApplicationSetupRequiredError when signed out; starts when signed in` | |
| API-20 | — | phone bundle | `build:mobile-web`; gate and build-check specs | ENV-2 | `Pass` | `API-20-phone-bundle-and-gate.log` | `The /mobile build holds no demo code.`; `Tests  12 passed (12)` | The phone does not offer application pages (`applicationIframe`), so the changed behavior is not on the phone |

### Findings

**F1 — a sign-in that does not finish says nothing** (API-11; AC-006 alternate, SCN-004, requirements § UI states "sign-in failed (Studio's text)").
Press "Sign in to Codex App Server", decline or abandon it in the browser: the notice goes back to the same button with no message. The node reports `SIGN_IN / DID_NOT_FINISH`, and Settings → Agent Runtimes shows "Sign-in didn't finish. Try again." for that state.
Code: `autobyteus-web/components/applications/setup/ApplicationRuntimeSignInFix.vue` `mode` has a branch for `RUNNING` only. Its spec has no case for this state (the implementation handoff says it is component-tested).

**F2 — the sign-in button does nothing on a node that has not checked its runtimes** (API-12; AC-006).
Such a node is: any node until its first background runtime check, 60–120 s after start by the code (measured at 6 s; the desktop app starts its server at launch), and a node with update checks off until Settings → Agent Runtimes has been opened (measured at 141 s). The click is answered `AGENT_RUNTIME_NOT_INSTALLED` ("This runtime is not installed.") although Codex is installed, and the page shows nothing: no message, no change.
Code: `ApplicationRuntimeSignInFix.vue` `startSignIn` and `onMounted` only read (`useAgentRuntimes.refresh()`); `agent-runtime-status-service.ts` `requireIdleInstalledRow` accepts a sign-in only for a checked runtime (`check()`, which Settings → Agent Runtimes runs). The design (line "takes a first reading before starting sign-in") names only the reading. The component spec fakes `useAgentRuntimes`, so it cannot show the refusal.

**F3 — the notice offers a fix the page does not allow** (API-16; REQ-005 (a) "shown only when the agent lets the user choose").
A saved team that was deleted: the notice's first fix is "Choose another runtime or model below (…), then press Save.", while the card's Runtime and Model fields are disabled. "Reset to defaults" and "Use the app's team" work.
Code: `autobyteus-web/utils/application/applicationLaunchReadinessNotice.ts` `slotLetsUserChoose` looks only at the manifest's `supportedLaunchConfig`; the spec for a stale choice asserts only the last fix.

Observations, not failures: TXT-KEY-PROVIDER's approved English reads "a Anthropic model"; TXT-SIGNIN-WAITING says "in your browser" for a node elsewhere too, as the approved text does.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-03, API-05, API-06 | `Proven` | |
| AC-002 | Yes | API-05, API-06, API-09 | `Proven` | |
| AC-003 | Yes | API-05 (launch after the switch), API-09 | `Proven` | |
| AC-004 | Yes | API-05, API-02 | `Proven` | |
| AC-005 | Yes | API-02, API-04, API-09 | `Proven` | |
| AC-006 | Yes | API-10, API-13; against: API-11, API-12 | **`Not Proven`** | F1, F2 |
| AC-007 | Yes | API-14 | `Proven` | real Claude CLI |
| AC-008 | Yes | API-15, API-02; against: API-16 | **`Not Proven`** | every cause has its line and fix; a gone saved choice also gets an impossible one (F3) |
| AC-009 | Yes | API-09 | `Proven` | |
| AC-010 | Yes | API-01, API-06 | `Proven` | |
| AC-011 | Yes | API-19, API-01 | `Proven` | |
| AC-012 | Yes | API-02, API-04, API-13, API-15, API-16, API-18 | `Proven` | |
| AC-013 | Yes | API-01, API-02, API-06 | `Proven` | |
| AC-014 | Yes | API-09..API-18 screenshots and texts | `Proven` | texts read on screen match § UI texts; no identifier seen. F1 is a missing text |
| AC-015 | No | — | `Not Proven` | documentation sync is the delivery stage's |
| AC-021 | Yes | API-04 (IMP-32 with the real Lead Radar 1.0.0 package) | `Proven` | |
| AC-023 | Yes | API-04, API-09, API-14 | `Proven` | |
| AC-028 | Yes | API-05, API-16, API-02 | `Proven` | its own outcomes (names, tags, reason, no identifier) hold; F3 is under REQ-005 |
| AC-029 | Yes | API-14, API-02 | `Proven` | |
| AC-030 | Yes | API-17 | `Proven` | |
| AC-031 | Yes | API-04, API-18 | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

Post-repository: after API-01..API-06. Final: after the real-node journeys and fresh-start builds.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 75% | 80% | all but AC-006, AC-008 proven | two criteria fail | fix F1..F3 |
| Changed-boundary execution directness | 70% | 96% | real node, real CLIs, real browser (API-09..API-19) | — | — |
| Cross-boundary integration realism and mock gap | 65% | 95% | real list install, real `codex login`, real `claude auth status` | native model is a stand-in; the vendor's consent page is not completed | a live model run (credits) |
| Environment, configuration, identity, and fixture fidelity | 70% | 95% | own built node per journey; real signed-out and signed-in CLI states | Linux only; desktop shell unchanged | — |
| Failure, edge-case, lifecycle, and recovery evidence | 75% | 95% | API-11, 12, 14 (node stopped), 16 (restart), 19 | — | — |
| User-surface, browser, and desktop-shell confidence | 70% | 95% | EN and zh-CN, five widths, Configure panel | packaged window not driven (no shell change) | — |
| Durable regression coverage quality and relevance | 85% | 85% | SU-04, SI-04 added; ticket specs and e2e | no durable test for the states of F1..F3 | tests with the fixes |

- Overall post-repository confidence: 73%
- Overall final confidence: 92%
- Calculation method: unweighted mean of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No`
- Any final applicable category below `90%`: `Yes` — requirement proof (80%), durable coverage (85%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: F1..F3

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed: API-07..API-20)
- Execution mode: `Browser`, `Live API`, `Lifecycle`, `CLI`
- Confidence gap addressed: the repository evidence staged the signed-out and gone-choice states and faked the sign-in.
- Browser validation needed: yes; the change is mostly what the user sees and presses.

## Desktop Application Validation

- Approach executed: the changed behavior is renderer and server behavior with no `electron/` change; validated in Chromium against built nodes (API-09..API-18), as planned.
- Web-equivalent cases: API-09..API-18. Shell-specific behavior: none changed; the packaged build and packaged server start are in API-07.
- Effect on any already-running desktop application: `None`
- Behavior not directly proven: the packaged window itself; no confidence consequence for this change.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used / recipient: not applicable

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes` (commit `40a09f814e`)

| Path / Test | Change | Case IDs | Removal rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/helpers/application-setup-without-default-runtime-checks.ts` | `Updated` (`putChoice`, `launchDraft`) | API-05 | — |
| `autobyteus-server-ts/tests/e2e/runtime/application-setup-without-default-runtime-startup.e2e.test.ts` | `Updated` (SU-04) | API-05 | — |
| `autobyteus-server-ts/tests/e2e/runtime/application-setup-without-default-runtime-import.e2e.test.ts` | `Updated` (SI-04) | API-05 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route)
- Diff or repository evidence supplied for removed paths: none removed

No failing test was committed for F1..F3; the reproductions are the evidence files and the probe scripts in `probes/`.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| A model for the native runtime | loopback OpenAI-compatible server announced as LM Studio | no provider spend | the model's answers are not judged |
| The user's browser for sign-in | `BROWSER` points at a recorder; the login's own callback is called | headless host | the vendor's consent page is not completed |
| A finished Codex sign-in | link to the host account's `auth.json` placed in the node's own `CODEX_HOME`, then the login process ended | needs a person at the consent page | the CLI writing that file itself |
| Claude sign-in state | a wrapper runs the real CLI with an empty config folder or the host's own | the host's account must not be signed out | none material |
| Tavily key, Anthropic API key | dummy values | no spend | no search or model call with them |
| Codex and Claude CLIs in the server E2E suite | the project's scripted fake CLI | deterministic suite | covered by API-09..API-19 |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe scripts (`/root/.autobyteus-e2e/a55/scripts/`) | `Yes` | the journey scripts are copied to the ticket's `probes/` | kept |
| Journey nodes, data roots, `CODEX_HOME` folders and links (`world-*`) | `Yes` | removed by each script | Done: no `world-*` folder left; no process left with its working folder in the worktree or in my scratch folder |
| E2E, control and shim folders, downloaded Lead Radar, fresh clones | `Yes` | removed at the end of the round | Done: only `logs/` and `scripts/` remain in `/root/.autobyteus-e2e/a55/`; the host's Codex `auth.json` is unchanged. Left as found, because they predate this round: the untracked SDK and Brief Studio `dist/` folders, `tests/.tmp/server-data`, two `/tmp/a55-*` items. Another ticket's running probe (autobyteus-60) was not touched |
| `autobyteus-web/dist-mobile` | `Yes` | removed | done |
| `autobyteus-server-ts/plugins/` and `sessions/`, written by `claude` when my first wrapper passed an empty `CLAUDE_CONFIG_DIR` | `Yes` | removed; wrapper fixed | done |
| The user's `~/.codex/auth.json` | `No` | only linked and unlinked; never read or copied by the probe | same size and modification time after the sign-in journeys |

## Preliminary Classification (On `Fail`)

- `Local Fix`, owner: implementation engineer. F1, F2 and F3 are bounded corrections inside the notice's sign-in fix and notice builder, each against an approved requirement. For F2 the design's wording ("a first reading") may need the same correction; the failure-origin review decides.

## Latest Authoritative Result

- Result: **`Fail`**
- Criteria not proven: AC-006 (F1, F2), AC-008 (F3); AC-015 is delivery's
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `Local Fix`, implementation engineer
- Next recipient from `get_handoff_rules`: `/code_reviewer` (failure-origin review)
- Notes: AC-009, the real Codex and Claude sign-ins, the whole server E2E suite, the narrow widths and the fresh-start builds, which implementation could not run, are done.
