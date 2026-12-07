# API/E2E Execution Coverage Report

The run record and the result. The plan is `api-e2e-coverage-investigation.md`.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-002`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 2, `/implementation_engineer`'s IR-004 handoff (SR-010), after CRR-003 on `API-REV-001`
- Prior round reviewed: `API-REV-001` (`Fail`: F1, F2, F3) and `code-review-report.md` CRR-003 (CR-004..CR-006)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why: API-11's "try again → completes" ran as part of API-10. API-22 did not rerun the existing runtime suites: IMP-47 ran them on the same product code. Added a measurement for API-09 (`journey-r2-first-read.mjs`) after the page showed the command for a moment before the button.
- Evidence folder: `/home/autobyteus/workspace/autobyteus-55/tickets/in-progress/autobyteus-55-setup-without-default-runtime/evidence/` (round-2 files carry `-r2`, or are `API-22-*`)

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `40a09f814e` (round 1) | Linux aarch64 Docker container, root; no `sqlite3` program | Node v22.23.5, vitest, server built by `test:integration:prepare` | `env -i`, temp `HOME` |
| ENV-2 | `50228f3111` / `3322f07d68` (round 1) | same host | built node `dist/app.js` per journey; Nuxt dev server; headless Chromium; real codex-cli 0.172.0 and claude 2.1.335 | as ENV-4 |
| ENV-3 | `3322f07d68`, fresh `git clone --no-local` (round 1) | same host | pnpm 10.28.2 via corepack, Go 1.27.4 | workflow `run:` steps in order |
| ENV-4 | `50324ace70` (round 2; product code = `4ae48d0fcd`, server `dist` rebuilt from it; the commit adds one server test) | same host | built node `dist/app.js` per journey with its own data root, `HOME` and `CODEX_HOME`; Nuxt dev server; headless `/usr/bin/chromium`; real codex-cli 0.172.0 and claude 2.1.335; vitest for API-22 | owner credential on browser requests; window 1200×800 unless stated; EN and zh-CN; native model = loopback LM Studio stand-in |

## Cases

| Case ID | Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-008, AC-010, AC-011, AC-013 | server unit, typecheck, architecture, migrations | IMP-46, IMP-48, IMP-49; IMP-23/23e, IMP-24, IMP-33, IMP-34, IMP-42, IMP-43 | — | `Pass` | — | — | `Reused`: IMP-46/48/49 ran on `4ae48d0fcd`; the older ones exercise code IR-004 does not touch |
| API-02 | AC-004..AC-008, AC-012, AC-013, AC-023, AC-028..AC-030 | web specs, typecheck, guards, mutants, contracts | IMP-50..IMP-53; IMP-21, IMP-30, IMP-39..IMP-41, IMP-44, IMP-45 | — | `Pass` | — | — | `Reused`: IMP-50..53 ran on the changed web files |
| API-03 | AC-001, AC-002 | red on the base and under mutation | IMP-29, IMP-31 | — | `Pass` | — | — | `Reused`: readiness code unchanged |
| API-04 | AC-003, AC-005, AC-012, AC-021, AC-023, AC-028, AC-031 | browser probe at 1280×800 | IMP-55 | — | `Pass` | — | — | `Reused`: ran on `4ae48d0fcd`. It stages the signed-out and gone-choice states by rewriting one GET; API-09..API-18 and API-21 use real states |
| API-05 | AC-003, AC-028, REQ-001 | server E2E, real studio server over HTTP, scripted CLIs and a loopback model | `vitest run` on the two ticket e2e files (SU-04, SI-04) | ENV-1 | `Pass` | `API-05-new-server-e2e-cases.log`, `API-05-negative-control-saved-choice.log` | 8/8 passed; the control is red at "after a package reload" | Round-1 result; IR-004 touches no readiness or setup code |
| API-06 | AC-013, all server | whole server E2E suite | `env -i … pnpm test:e2e`; then each failing file again with one host condition removed | ENV-1 | `Pass` | `API-06-whole-server-e2e-excerpt.log`, `API-06-control-runs.log` | `Tests  4 failed \| 657 passed \| 913 skipped (1574)`; controls `23 passed`, `4 passed`, `3 passed` | Round-1 result (once per ticket; the delta reaches the runtime suites only, IMP-47 and API-22). The failures are host conditions: FU-012..FU-014 (sent) |
| API-07 | — (build) | desktop release job, linux arm64 | `gen-arm64-job.py` → the job's `run:` steps from a fresh clone | ENV-3 | `Pass` | `API-07-fresh-start-desktop-job.log` | `Verified signed desktop release 1.5.15-beta.12 arm64`, `FRESH_START_JOB_DONE`, `exit=0` | Round-1 result: no build input changed since `3322f07d68`. Native units 57/84 as root (84/84 as uid 65534); the clean-Ubuntu-image run is `Not Tested` (no `docker`) |
| API-08 | — (build) | application SDK `verify` job | the job's `run:` steps from a fresh clone | ENV-3 | `Pass` | `API-08-fresh-start-sdk-verify-job.log` | `SDK_VERIFY_JOB_DONE`, `exit=0` | Round-1 result: no build input changed. GitHub has not run `verify` (branch not pushed) |
| API-09 | AC-002, AC-003, AC-005, AC-009, AC-023 | Lead Radar 1.0.0 from the public list; real signed-out Codex | `journey-lead-radar.mjs`: Install → Open; notice; agent → Claude, Save; agent → native model, Save; Tavily key (dummy); Enter; "Find leads" | ENV-4 | `Pass` | `API-09-r2-lead-radar-1.0.0.log`, `API-09-r2-signed-out-page.png`, `API-09-r2-search-started.png` | `"listingStatus": "VERIFIED"`; both choices `"readiness": "RUNNABLE"`; `"requestCarriesTheTarget": true` | autobyteus-36 API-24 rerun. See Observation 1 |
| API-10 | AC-006 | the notice's sign-in with the real `codex login` | `journey-r2-signin.mjs`: button → Cancel; button → sign-in completes (an `auth.json` appears in the node's `CODEX_HOME`, the login ends) | ENV-4 | `Pass` | `API-10-11-12-r2-codex-sign-in.log`, `API-10-r2-signed-in.png` | `"setupReadsByThePage": 1`, `"readiness": "RUNNABLE"`; no `"ok": false` | |
| API-11 | AC-006 (alternate), SCN-004 | a sign-in that does not finish | button → decline in the browser; reload; zh-CN; try again | ENV-4 | `Pass` | `API-10-11-12-r2-codex-sign-in.log`, `API-11-r2-did-not-finish-en.png`, `API-11-r2-did-not-finish-zh.png` | `API-11: the notice says Studio's text, with the button again and no command` `"ok": true` | **F1 resolved** |
| API-12 | AC-006, SCN-004, SCN-A1 | the button on a node that has checked no runtime | a: node just started, press at 5 s; b: update checks off, press at 140 s; c: 4 s version read, second press | ENV-4 | `Pass` | `API-10-11-12-r2-codex-sign-in.log`, `API-12-r2-just-started-waiting.png`, `API-12-r2-checks-off-waiting.png`, `API-21-r2-refused-starts.log` (c) | `"signInPageHost": "auth.openai.com"`; `no other runtime row was touched`, `the page started no check`; `API-12 slow read: one request, one login` | **F2 resolved** |
| API-13 | AC-006 (alternate) | a node that cannot open a browser | `journey-codex-signin.mjs … nobrowser`: page, Copy, EN and zh-CN | ENV-4 | `Pass` | `API-13-r2-node-without-browser.log`, `API-13-r2-en-node-command.png` | `open a terminal on the computer that runs this node`, clipboard `codex login`, no button | |
| API-14 | AC-007, AC-029 | real Claude signed out → signed in; Check again | `journey-claude-and-causes.mjs`: agent → Claude, Save; Copy; unsaved model and setting; sign in; Check again; stop the node; Check again | ENV-4 | `Pass` | `API-14-r2-claude-command-and-check-again.log` | clipboard `claude auth login`; `unsaved note kept`; `Couldn't check again. Try once more in a moment.` | |
| API-15 | AC-008 | provider key missing, model not offered, runtime not available | page per cause, EN and zh-CN; follow the link; save a dummy key | ENV-4 | `Pass` | `API-15-r2-other-causes.log`, `API-15-r2-provider-key-missing.png` | `is set to use a model from Anthropic, and no Anthropic API key is saved`; links open `api-keys` / `agent-runtimes` | SR-010 wording confirmed. Runtime key missing (DeepSeek Harness) is unit and component coverage only (`dsh` not installed) |
| API-16 | AC-028, AC-008, SCN-007, SCN-A4 | a saved team deleted; a saved team that gained a member | `journey-r2-stale.mjs`: save an own team; delete it, restart; "Use the app's team" and "Reset to defaults"; add a member; "Replace with current team topology" → Save | ENV-4 | `Pass` | `API-16-r2-stale-choices.log`, `API-16-r2-deleted-en.png`, `API-16-r2-deleted-zh-CN.png`, `API-16-r2-gained-member-en.png`, `API-16-r2-gained-member-replaced.png` | 15 × `"ok": true`; the only fix is `Press Reset to defaults, or choose again and press Save.` | **F3 resolved**. See Observation 2 (FU-015) |
| API-17 | AC-030 | Configure of an entered application after a sign-out | `journey-stale-and-configure.mjs … configure`: enter → sign Codex out → Configure → sign in → Check again | ENV-4 | `Pass` | `API-17-r2-configure-panel.log`, `API-17-r2-configure-panel-notice.png` | `Brief Studio can't run yet`; `"notice": 0` after Check again, `"applicationStillOpen": 1` | |
| API-18 | REQ-004, REQ-023, AC-012, AC-031 | narrow widths | `journey-narrow.mjs`: command, button, did-not-finish and not-started notices and unsaved rows at 1200, 1024, 800, 640, 390 px, EN and zh-CN | ENV-4 | `Pass` | `API-18-r2-narrow-widths.log`, `API-18-r2-not-started-en-390.png`, `API-18-r2-not-started-zh-CN-390.png` | `"problems": []`, every `overflow` 0 (60 measurements) | |
| API-19 | AC-011 | standalone host, real signed-out Codex | `startStandaloneApplicationHost` signed out, then signed in | ENV-2 | `Pass` | `API-19-standalone-host.log` | `RESULT PASS: refused with ApplicationSetupRequiredError when signed out; starts when signed in` | Round-1 result: startup and readiness untouched |
| API-20 | — | phone bundle | `build:mobile-web`; gate and build-check specs | ENV-2 | `Pass` | `API-20-phone-bundle-and-gate.log` | `The /mobile build holds no demo code.`; `Tests  12 passed (12)` | Round-1 result: the phone offers no application page |
| API-21 | AC-006 (SR-010 refused), SCN-A3 | a start the node cannot take, real refusals | `journey-r2-refused.mjs`: Codex update started in Settings (held open) → press; after it ends press again; stop the node → press | ENV-4 | `Pass` | `API-21-r2-refused-starts.log`, `API-21-r2-busy-en.png`, `API-21-r2-busy-zh.png`, `API-21-r2-node-stopped-en.png` | `AGENT_RUNTIME_BUSY`; `the page says it could not start, shows the command, and keeps the button`; 10 × `"ok": true` | |
| API-22 | AC-006 | server E2E, real studio server over GraphQL, nothing checked first | `env -i … vitest run tests/e2e/runtime/agent-runtimes-sign-in-before-check.e2e.test.ts`; two controls; `pnpm typecheck` | ENV-4 | `Pass` | `API-22-sign-in-before-check-e2e.log` | `Tests  3 passed (3)`; controls `2 failed \| 1 passed`, `3 failed`; `[typecheck] PASS` | New, committed `50324ace70` |

### Findings

None open. `API-REV-001`'s F1 (API-11), F2 (API-12) and F3 (API-16) are resolved on real nodes.

Observations, not failures:

1. Until the page's first reading of the runtimes returns, the notice offers the terminal command, then the button takes its place: 33–63 ms over six loads on this host (`first-read.json` in `API-09-r2-lead-radar-1.0.0.log`). The logic is the same as in round 1; on a slow connection the command shows for as long as that reading takes.
2. A saved team that still exists but gained a member keeps an older technical box ("This saved team topology is stale. Select a replacement resource …") under the new plain notice. Box and condition are unchanged from the merge base, the notice and the line under Enter are plain, and every way back works: follow-up FU-015.
   - Judged outside this ticket: REQ-022 speaks of an agent or team that cannot be used, and this team can be used after one press and a Save; the design keeps the old condition for the TXT-CHOICE-* texts, which this state does not meet.
   - The other reading, for the Solution Designer to overrule with: AC-028's "still exists but cannot be used: TXT-CHOICE-UNAVAILABLE" and § UI/UX's "A stale or refused choice shows TXT-CHOICE-*" could be taken to cover it. No upstream document names this state.
3. After a refused start the notice has two lines beginning "Or sign in to Codex App Server …" (the button's and the command's), as TXT-SIGNIN-NOT-STARTED specifies ("followed by the TXT-FIX-COMMAND line").
4. CRR-003 asked for a source review of CR-004..CR-006. None was requested: the package's Medium / Low route goes straight to API/E2E (stated in the IR-004 handoff). This report is executable evidence, not that review.

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-03, API-05, API-06 | `Proven` | |
| AC-002 | Yes | API-05, API-06, API-09 | `Proven` | |
| AC-003 | Yes | API-05 (launch after the switch), API-09 | `Proven` | |
| AC-004 | Yes | API-05, API-02 | `Proven` | |
| AC-005 | Yes | API-02, API-04, API-09 | `Proven` | |
| AC-006 | Yes | API-10, API-11, API-12, API-13, API-21, API-22 | `Proven` | the vendor's consent page is stood in for (see Dependencies) |
| AC-007 | Yes | API-14 | `Proven` | real Claude CLI |
| AC-008 | Yes | API-15, API-16, API-02 | `Proven` | |
| AC-009 | Yes | API-09 | `Proven` | |
| AC-010 | Yes | API-01, API-06 | `Proven` | |
| AC-011 | Yes | API-19, API-01 | `Proven` | |
| AC-012 | Yes | API-02, API-04, API-11, API-13, API-15, API-16, API-18, API-21 | `Proven` | |
| AC-013 | Yes | API-01, API-02, API-06 | `Proven` | |
| AC-014 | Yes | API-09..API-18, API-21 screenshots and texts | `Proven` | texts read on screen match § UI texts; no identifier seen |
| AC-015 | No | — | `Not Proven` | documentation sync is the delivery stage's (`autobyteus-web/docs/applications.md`) |
| AC-021 | Yes | API-04 | `Proven` | |
| AC-023 | Yes | API-04, API-09, API-14 | `Proven` | |
| AC-028 | Yes | API-05, API-16, API-02 | `Proven` | deleted and unprojectable choices; see Observation 2 for the member-changed team |
| AC-029 | Yes | API-14, API-02 | `Proven` | |
| AC-030 | Yes | API-17 | `Proven` | |
| AC-031 | Yes | API-04, API-18 | `Proven` | |

## Validation Confidence Scorecard (Mandatory)

Post-repository: after the repository cases (API-01..API-08 reused, API-22). Final: after the real-node journeys.

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 80% | 95% | every critical criterion proven (table above) | Observation 2's reading of AC-028 | the Solution Designer's word on FU-015 |
| Changed-boundary execution directness | 75% | 97% | real node, real CLIs, real browser: API-09..API-18, API-21 | — | — |
| Cross-boundary integration realism and mock gap | 70% | 95% | real list install, real `codex login`, real refusals, real `claude auth status` | native model is a stand-in; the vendor's consent page is not completed | a live model run (credits); the user signing in once |
| Environment, configuration, identity, and fixture fidelity | 75% | 95% | own built node per journey; real signed-out and signed-in CLI states; update checks on and off | Linux only; desktop shell unchanged | — |
| Failure, edge-case, lifecycle, and recovery evidence | 80% | 96% | declined, cancelled, busy, node stopped, double press, restart, never-checked node | — | — |
| User-surface, browser, and desktop-shell confidence | 70% | 96% | EN and zh-CN, five widths, Configure panel, node without a browser | packaged window not driven (no shell change) | — |
| Durable regression coverage quality and relevance | 93% | 93% | new GraphQL E2E, red under both controls; SU-04, SI-04; specs red under 17 mutants (IMP-53) | the web sign-in specs fake `useAgentRuntimes` | a durable browser journey of the sign-in |

- Overall post-repository confidence: 78%
- Overall final confidence: 95%
- Calculation method: unweighted mean of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: the vendor's sign-in consent page; a runtime-key-missing state on a real node (DeepSeek Harness); macOS, Windows and x64 builds and signing; the AppImage in a clean Ubuntu image; the branch's GitHub `verify` run

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed: API-09..API-18, API-21; round 1's API-19, API-20 and builds stand)
- Execution mode: `Browser`, `Live API`, `Lifecycle`, `CLI`
- Confidence gap addressed: the repository evidence fakes `useAgentRuntimes` on the web side and staged the refusal by rewriting the node's answer.
- Browser validation needed: yes; the change is what the user sees and presses.

## Desktop Application Validation

- Approach executed: the changed behavior is renderer and server behavior with no `electron/` change; validated in Chromium against built nodes, as planned.
- Web-equivalent cases: API-09..API-18, API-21. Shell-specific behavior: none changed; the packaged build and packaged server start are in API-07.
- Effect on any already-running desktop application: `None`
- Behavior not directly proven: the packaged window itself; no confidence consequence for this change.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used / recipient: not applicable

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes` (commit `50324ace70`)

| Path / Test | Change | Case IDs | Removal rationale |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/runtime/agent-runtimes-sign-in-before-check.e2e.test.ts` (SB-01..SB-03) | `Added` (round 2) | API-22 | — |
| `autobyteus-server-ts/tests/e2e/helpers/application-setup-without-default-runtime-checks.ts` | `Updated` (round 1, `40a09f814e`) | API-05 | — |
| `autobyteus-server-ts/tests/e2e/runtime/application-setup-without-default-runtime-startup.e2e.test.ts` (SU-04) | `Updated` (round 1) | API-05 | — |
| `autobyteus-server-ts/tests/e2e/runtime/application-setup-without-default-runtime-import.e2e.test.ts` (SI-04) | `Updated` (round 1) | API-05 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (direct low-risk route)
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| A model for the native runtime | loopback OpenAI-compatible server announced as LM Studio | no provider spend | the model's answers are not judged |
| The user's browser for sign-in | `BROWSER` points at a recorder; the login's own callback is called | headless host | the vendor's consent page is not completed |
| A finished Codex sign-in | link to the host account's `auth.json` placed in the node's own `CODEX_HOME`, then the login process ended | needs a person at the consent page | the CLI writing that file itself |
| Claude sign-in state | a wrapper runs the real CLI with an empty config folder or the host's own | the host's account must not be signed out | none material |
| A long Codex update and a slow version read (API-21, API-12) | a wrapper around the real CLI that holds the one command | they are too quick here to press into | none material: the node's own refusal and the real CLI answer |
| Tavily key, Anthropic API key | dummy values | no spend | no search or model call with them |
| Codex and Claude CLIs in the server E2E suite | the project's scripted fake CLI | deterministic suite | covered by the real-CLI journeys |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe scripts (`/root/.autobyteus-e2e/a55/scripts/`) | `Yes` | copied to the ticket's `probes/` | kept |
| Journey nodes, data roots, `CODEX_HOME` folders and links (`world-*`), `out/`, the API-22 temp `HOME` | `Yes` | removed | done: no `world-*` folder and no process of this run left; `logs/` and `scripts/` remain |
| Service file changed for API-22's two controls | `Yes` | restored | identical to `HEAD`; server `dist` rebuilt afterwards |
| The user's `~/.codex/auth.json` | `No` | only linked and unlinked; never read or copied by the probe | unchanged |
| Other work on this host (autobyteus-60 probes, the user's node) | `No` | not touched | — |
| Untracked SDK and Brief Studio `dist/` folders | `No` | left as found, not committed | — |

## Preliminary Classification (On `Fail`)

Not applicable.

## Latest Authoritative Result

- Result: **`Pass`**
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-015 (non-critical; delivery's documentation sync)
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: not applicable
- Next recipient from `get_handoff_rules`: `/delivery_engineer`
- Notes: `origin/personal` is five release-documentation commits past the merge base `e787c3a0dd`, with no file in common with this ticket.
