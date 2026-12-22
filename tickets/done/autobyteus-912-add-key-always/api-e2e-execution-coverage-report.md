# API/E2E Execution Coverage Report — autobyteus-912: "Add key" is always there

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1, `/implementation_engineer` (IR-001, SR-004), direct route
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`. `origin/personal` is `c0dde70420`, one documents-only commit past the base
  `29e970cd9c`; nothing to rerun.
- Deviations from the investigation's plan: two new component cases instead of three (the connect/disconnect gap is
  proven by E2E-06: going to the Sharing tab unmounts the list, so a component case would only prove a first mount);
  E2E-07 added after E2E-03 observed rows dropped on a window resize; E2E-01 run twice (my own measurement was wrong
  at phone width, see Cases).
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-912-add-key-always/tickets/in-progress/autobyteus-912-add-key-always/evidence/api-e2e/`

## Routing Classification

- Task size: `Small`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter |
| --- | --- | --- | --- | --- |
| ENV-1 | `6e405c901c` + the two new spec cases (now `3898306a3e`) | macOS Darwin 25.5.0, arm64 | Node v22.23.1, vitest, `env -i` | scratch `HOME`; load 22 to 49 |
| ENV-2 | `6e405c901c` (component code of `d59a3a0e22`) | same | two built servers with their own data roots, `nuxt dev`, headless Chrome 159 (mock keychain) | made-up keys; en and zh-CN; 1512×859, 900×800, 390×844; a local OpenAI-compatible endpoint for Qwen and the custom provider |
| ENV-3 | `6e405c901c` (fresh clone) | same | packaged desktop app 1.5.20-beta.9, isolated instance | own data root and ports; en; default window |
| ENV-4 | `352462510d` (clean) | same | repository gates | — |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001 to UC-006; AC-001 to AC-006 | component | `pnpm -C autobyteus-web test:nuxt components/settings/__tests__/settings/KeyVault.spec.ts --run --maxWorkers=2`; then two temporary product mutations | ENV-1 | `Pass` | `API-01-keyvault-spec.log`, `API-01-mutation-check.log` | `Tests  22 passed (22)`; `GEMINI: expected [] to deeply equal [ [ 'Default', 'default-typed' ] ]`; `Tests  2 failed \| 20 passed (22)` | each new case fails under its mutation; product files restored |
| API-02 | AC-001 to AC-005 | component | `Reused` IMP-02 | — | `Pass` | — | — | the new cases were red against the base component; that component and those cases are unchanged |
| API-03 | preserved | web test files of `settings`, `llm-providers`, `others` | `Reused` IMP-04, IMP-05 | — | `Pass` (306 of 309; 3 fail on the base: FU-912-01, FU-912-03) | — | — | same web tree as HEAD outside `tickets/`; since then only `KeyVault.spec.ts` changed (API-01) |
| API-04 | preserved | server `others` | `Reused` IMP-06 | — | `Pass` (160 of 162; 2 fail on the base: FU-912-04, FU-912-05) | — | — | no server file differs |
| API-05 | preserved | scripts, core, cross-package tests; server typecheck | `Reused` IMP-07, IMP-08 (server) | — | `Pass` (`test:native-input-history` fails to load on the base: FU-912-06) | — | — | inputs unchanged |
| API-06 | — | web typecheck | `pnpm -C autobyteus-web typecheck` | ENV-1 | `Pass` | `API-06-web-typecheck.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)` | rerun because I changed a test file |
| API-07 | AC-001 to AC-005 | real server + browser, one provider | `Reused` IMP-09 (`provider-api-key-save-probe.mjs`) | — | `Pass` | — | — | the probe and the component are unchanged |
| E2E-01 | UC-001, UC-002; AC-001, AC-002 | browser, 3 widths × 2 languages × MiniMax, Gemini mode, web search | `addkey-probe.mjs --cases=E2E-01,E2E-07`: the button's place against the same page of a provider with a key; two clicks; focus; typed text; overflow | ENV-2 | `Pass` (96/96) | `E2E-run2-result.json`, `E2E-run-summary.log`, `E2E-01-*.png` | `E2E-01 Pass 96/96` | The first run failed 6 of 96 at phone width because my probe measured a saved row's list item against a new row's inner box (12 px padding); `E2E-run1-result.json` keeps that run |
| E2E-02 | UC-003; AC-003 | browser + real server: MiniMax, Gemini AI Studio, Gemini Vertex Express, Serper, Qwen | two rows typed; save the second first with the node's choice re-read (or the Qwen key tried) 2.5 s late; check rows, DOM identity and the server's keys; then save "Default" | ENV-2 | `Pass` (19/19) | `E2E-run1-result.json`, `E2E-02-*.png` | `E2E-02 Pass 19/19`; for each list `"labels": ["Work","Default"]`, `"inUse": "Work"` | observed: during the re-read the saved key "Work" and the row just saved show together, Save disabled in both rows (the handoff's known risk) |
| E2E-03 | UC-003, UC-004; AC-004 | browser + real server | Cancel middle and first; same name saved then refused; per-row messages; keyboard; leave provider, tab, mode, page | ENV-2 | `Pass` (15/15) | `E2E-run1-result.json`, `E2E-03-*.png` | `E2E-03 Pass 15/15`; `“Same” already exists. Enter another label.` | resize observation led to E2E-07 |
| E2E-04 | UC-005; AC-005 | browser + real server | Remove with open rows; cancel the question; remove the last key with two rows open and with none | ENV-2 | `Pass` (8/8) | `E2E-run1-result.json`, `E2E-04-*.png` | `E2E-04 Pass 8/8` | |
| E2E-05 | UC-006; AC-006 | browser + real server | Ollama; Vertex project; New Provider form; a custom provider created in the UI | ENV-2 | `Pass` (6/6) | `E2E-run1-result.json`, `E2E-05-*.png` | `E2E-05 Pass 6/6` | |
| E2E-06 | UC-006; AC-006 | browser, two real nodes | node A connects to node B's vault from Sharing (rows open before); every provider, mode and service view; stacked and phone; node B stopped; disconnect | ENV-2 | `Pass` (11/11) | `E2E-run1-result.json`, `E2E-06-*.png` | `E2E-06 Pass 11/11`; `"problemAfterStop": "UNREACHABLE"`; 19 views connected and the same 19 with node B stopped, each with `"add": 0, "newRows": 0` | connected: the other node's keys only to use; after disconnect the button and an empty "Default" row |
| E2E-07 | preserved | browser | a typed row, then the window resized across 768 and 1024 px; the same steps on the base components | ENV-2 | `Pass` (same as base in all 6 journeys) | `E2E-run2-result.json`, `E2E-07-base-result.json` | `"MINIMAX loaded wide"`: `"keptText": false` after `"to": "stacked"`, in both files; the two `observed` blocks are identical | crossing 1024 px from wide drops typed rows, on the base too: FU-912-08 |
| DESK-01 | UC-001 to UC-004; AC-001 to AC-004 | packaged desktop app | fresh clone, desktop build, isolated instance; Settings → Key Vault → MiniMax: button, two clicks, cancel, save second then "Default"; Gemini AI Studio: save second first | ENV-3 | `Pass` (6/6) | `DESK-01-result.json`, `DESK-01-build-excerpt.log`, `DESK-01-*.png` | `"result": "Pass"`; `build exit=0`; `DESK-01-minimax-no-key.png` shows "Add key" beside "MiniMax" with the "Default" row | `browserErrors` empty |
| API-08 | — | repository gates | web boundary and localization guards, localization audit, `check:test-catalog`, licensing, hygiene, `check:module-cycles --ticket` (target `origin/personal` `c0dde70420`, base `29e970cd9c`, HEAD `352462510d`) | ENV-4 | `Pass` | `API-08-gates.log` | seven `rc=0`; `result: no new reciprocal folder pair (exit 0)`; `review: no finding` | |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | E2E-01, DESK-01, API-01 | `Proven` | — |
| AC-002 | Yes | E2E-01, DESK-01, API-01 | `Proven` | — |
| AC-003 | Yes | E2E-02, DESK-01, API-01, API-07 | `Proven` | — |
| AC-004 | Yes | E2E-03, API-01 | `Proven` | — |
| AC-005 | Yes | E2E-04, API-01 | `Proven` | — |
| AC-006 | Yes | E2E-05, E2E-06, API-01 | `Proven` | — |

## Validation Confidence Scorecard

| Confidence Category | Post-Repository Score | Final Score | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 98% | E2E-01 to E2E-06, DESK-01, API-01 | none material | — |
| Changed-boundary execution directness | 85% | 100% | the real component with its teleport, in browser and app | — | — |
| Cross-boundary integration realism and mock gap | 80% | 98% | real node(s) and vaults; real re-read; two nodes | Qwen and the custom provider answered by a local endpoint | real provider endpoints (not reached by this change) |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | built server, dev server, packaged app, fresh data roots | desktop run on macOS arm64 only | Windows/Linux builds (renderer-only change) |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | refusals, unreachable node, disconnect, leaving, resize | a failed re-read right after a save not provoked (contrived) | — |
| User-surface, browser, and desktop-shell confidence | 75% | 98% | three widths, two languages, keyboard, the app itself | no physical keyboard or pointer in the app (automation input) | — |
| Durable regression coverage quality and relevance | 95% | 95% | 22 component cases, mutation-checked; the save probe with several rows | button place and the connected page have no durable browser case | — |

- Overall post-repository confidence: 86%
- Overall final confidence: 97%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: none material. Known and accepted in the handoff: the saved key and the just-saved
  row show together while a Gemini or search choice is re-read.

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Browser` with real nodes, then `Project Desktop Validation`
- Gap addressed: the button's place in a real layout, other rows across a real re-read, a connected vault in a browser,
  the packaged app (the founder found the problem there and the ticket is done when it is seen in the app).
- Browser validation needed: yes; the component tests stub the teleport and the transport.

## Desktop Application Validation

- Approach executed: as planned (isolated instance of a desktop build of this commit).
- Web-equivalent behavior: all of the change (DESK-01). Shell-specific behavior: none in this change.
- Effect on any already-running desktop application: `None` (own data root and ports; only my instance was stopped).
- Not directly proven: Windows and Linux builds; no confidence consequence for a renderer-only change.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: keys saved through the unchanged REST routes, then shown by the changed page
- Approved transition followed without an unnecessary migration: `Yes`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes` (commit `3898306a3e`)

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-web/components/settings/__tests__/settings/KeyVault.spec.ts`: "keeps the other open row when a first Gemini or search key is saved and the node’s choice is read again" | `Added` | API-01 | — |
| same file: "shows a refusal under its own row only, also for a name another row has just saved" | `Added` | API-01 | — |

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: none removed

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Qwen address, custom provider endpoint | local `/v1/models` server | no real keys are needed for this change | none for the changed page |
| Slow re-read and slow key check | 2.5 s delay added to the request | to hold the moment open | none |
| Node's API | mocked transport in `KeyVault.spec.ts` | component layer | covered by E2E and DESK cases |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Probe nodes, dev server, fake endpoint, browsers | Yes | stopped by the probe | temp roots removed; node logs had no error lines (the dev server logged 5 `#app-manifest` pre-transform lines from Nuxt's own file in run 1) |
| Two product mutations (API-01) and base components (E2E-07) | Yes | `git checkout` of the changed files | `git status` clean for them |
| Desktop clone, build and isolated instance `iso-58529-c336` | Yes | instance stopped (the stop was forced), clone deleted | `list` shows no instance; data root removed |
| Scratch folders under `/private/tmp` | Yes | deleted | gone |

Probe scripts are kept as evidence: `addkey-probe.mjs`, `desk-drive.mjs`, `progress-row.sh`.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: see the handoff message
- Notes: follow-up added this round: FU-912-08 (non-urgent).
