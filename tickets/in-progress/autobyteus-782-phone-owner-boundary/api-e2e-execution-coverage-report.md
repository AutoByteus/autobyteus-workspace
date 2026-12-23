# API/E2E Execution Coverage Report — autobyteus-782

Do not push this folder before the fix is on `personal`: the repository is public.

The run record and the result. The plan is `api-e2e-coverage-investigation.md`; the history is `api-e2e-revision-record.md`.

## Round

- Coverage investigation: `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: 1; code review pass `CRR-002` (basis SR-004, ARCH-REV-004, IR-002)
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan:
  - API-05 to API-07 ran as one journey script on one Docker node.
  - API-08's phone case is in `application-agent-conversation-switch.e2e.test.ts`, not in `application-agent-conversation.e2e.test.ts` as planned: the failed turn that a model change and a Continue need exists only in the switch suite.
  - API-13 was added during the round (a case of AC-006's own words), and API-14 (the demo phone build).
  - API-09: MSP-106 and MSP-107 could not pass as committed (FU-782-06); they ran again with a temporary fix of the test helper in the scratch clone.
- Evidence folder: `tickets/in-progress/autobyteus-782-phone-owner-boundary/evidence/` (worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-782-phone-owner-boundary`); the handoff message gives the commit.

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Successful-output route: `Code Review`
- Proportional test-code review decision: `Not Applicable` on a `Fail` (failure-origin review is requested); the changed test files are listed below.

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `40e3d50efb` (code at `4c7de0e943`), clean clone | Linux arm64 (Docker Desktop on macOS) | `builder` stage image of `Dockerfile.monorepo`; vitest inside it | user `node` (uid 1000); test-owned folders |
| ENV-2 | `40e3d50efb` server package (API-01) | Linux arm64 Docker node | image `autobyteus/autobyteus-server:beta` with the package mounted over `/opt/autobyteus/server-package` | test-owned containers and volumes, `127.0.0.1` only; owner by setup code, phone by pairing |
| ENV-3 | as ENV-2 | as ENV-2 | phone page served by the node, headless Chromium, 390×844, http on a private address | default workspace in the data folder; scripted AGY agent; stand-in catalog and transcription server |
| ENV-4 | `40e3d50efb`, clean clone | macOS arm64 | desktop build as `release-desktop.yml`, unsigned; demo and `/mobile` web builds | signing discovery off |
| ENV-5 | `40e3d50efb`, clean clone | macOS arm64 | the phone probe's own nodes (`dist/app.js`), headless Google Chrome, phone emulation | test vault (`https://127.0.0.1:29780`), `env -i`, node homes throwaway, no keychain (a `security` shim answers "not found") |

## Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | release build; REQ-006 | fresh-start Linux server build | `docker buildx build --target builder`, then `--target server-package`, from a clean clone | ENV-1 | `Pass` | `API-01-linux-fresh-build.txt` | `reused 0, downloaded 1683`; `server-package done` | Only base-image layers were cached |
| API-02 | UC-002 to UC-006; AC-001, AC-002, AC-003, AC-006, AC-008, AC-009 | server on Linux | 15 files and folders of phone-rule tests, `vitest run` | ENV-1 | `Pass` | `API-02-linux-server-tests.log` | `236 passed (237)` and the rerun `5 passed (5)` | The one failure was the harness: the image has no `scripts/tests` (ENOENT) |
| API-03 | UC-004 to UC-006; AC-006, AC-007 | Docker node, data folder | new case `NAS-96 the data folder is closed …` in the gated Docker suite | ENV-2 | `Pass` | `API-03-docker-suite.log`, `API-03-docker-suite-without-the-rule.log` | `✓ … NAS-96 the data folder is closed outside its content folders`; `the node's own files asked for by a phone: 104`; without the rule `"leaked": true` | Direct, link to folder and file, `..`, a second mount of the folder; workspaces at, in and above it; live view; content folders open. Letter case names nothing on Linux (proven on macOS, IMP-11) |
| API-04 | UC-009; AC-011, AC-012 | Docker node, `/proc` and server packages | the four NAS-98 cases, same run | ENV-2 | `Pass` | `API-03-docker-suite.log` | four `✓ … NAS-98` lines | |
| API-13 | UC-004; AC-006, QR-001 | node's request log | new case `QR-001 a refused request leaves neither the path nor the content …` | ENV-2 | `Fail` | `API-03-docker-suite.log` | `× … QR-001`; three `"level":40 … "url":"/rest/…closed-logged-782.txt" … "statusCode":403` lines | See Preliminary Classification |
| API-05 | UC-001, UC-005, UC-006, UC-008; AC-005, AC-007 | phone page on a Docker node | pair; new run from the phone; chat; Artifacts; Files tree; search; agent-named file; the settings file the agent named; attach two files, view draft and sent | ENV-3 | `Pass` | `API-05-07-docker-phone-journey.json`, `API-05-docker-phone-journey.mjs.txt`, `API-05-own-file-refused.png`, `API-05-sent-attachment.png` | `"answers": 258`; `refusals`: the one `.env` line; `graphqlErrors: []`; screenshot "The file preview could not be opened." | A folder tapped while the list reloads showed a message once; the base does the same (FU-782-05, `API-05-folder-tap-branch-and-base.log`) |
| API-06 | UC-001; AC-005 | node desktop on the phone | open Computers from the run menu | ENV-3 | `Pass` | `API-06-node-desktop.png`, `API-05-07-docker-phone-journey.json` | `Connected · View only`; picture 1920×1080; `/ws/node-desktop` not closed while shown | View only; Control was not exercised (unchanged, the same route) |
| API-07 | UC-001; AC-005 | dictation reaching the node | record and stop in the app shell (bridge scripted) | ENV-3 | `Pass` | `API-07-dictated.png`, `API-05-07-docker-phone-journey.json`, `API-07-stand-ins.mjs.txt` | `POST /v1/audio/transcriptions 32318`; composer "DICTATED-782 from the phone" | Voice Input 2.0.2 installed from a test catalog |
| API-08 | UC-001; AC-005 | application conversation routes, phone pass | new case `PH-01` in the switch suite | ENV-1 | `Pass` | `API-02-linux-server-tests.log`, `API-08-without-the-model-route.log` | `✓ … PH-01`; with the route off the list `NODE_ROUTE_NOT_PERMITTED` at `/model` | switch options, model, reopen, continue |
| API-09 | UC-001; AC-005 | phone probe live cases with the refusal tap | MSP-98, MSP-106, MSP-107 (`RUN_MOBILE_SHELL_LIVE_TOOL_LOGS=1`, `RUN_MOBILE_SHELL_LIVE_ORDER=1`) | ENV-5 | `Pass` | `API-09-live-cases.txt`, `API-09-run1-probe.json`, `API-09-run2-probe.json`, `API-09-temporary-helper-fix.diff.txt`, `API-09-MSP-98-logs.png`, `API-09-MSP-106-reopened.png` | `"refusalsByCode":0` in both runs (1423 and 1348 answers); `MSP-98 Pass`; run 2 `MSP-106 Pass`, `MSP-107 Pass` | As committed MSP-106/107 fail only their node-time checks (test helper, FU-782-06). Every Claude reply in MSP-106 was the provider's usage-limit error |
| API-10 | release build; REQ-006 | fresh-start desktop build | install, hygiene, licensing, `build:electron:mac -- --arm64`, Prisma and terminal-runtime checks | ENV-4 | `Pass` | `API-10-desktop-build-excerpt.txt` | `script exit=0`; `node-pty spawn probe`; `/mobile build holds no demo code` | Unsigned; the signing-policy step needs Apple secrets and did not run |
| API-14 | release build; REQ-006 | demo phone build | `node scripts/build-mobile-web.mjs --demo` | ENV-4 | `Pass` | `API-14-demo-phone-build.txt` | `The demo answers all 284 compiled operations` | The branch changed the demo's operation list |
| API-12 | gates | repository | `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:test-catalog`; `git diff --check`; `scripts/check_secrets.sh` | ENV-4 | `Pass` | `API-12-gates.txt` | `[typecheck] PASS` (test-file errors at the baseline 773); `check:test-catalog: … OK`; `secret gate: PASS` | |
| R-01 | AC-001 to AC-012 | macOS suites, phone probe, Docker suite, gates | IMP-10, IMP-11, IMP-13, IMP-14, IMP-16, IMP-19 | | `Pass` (reused) | the implementation handoff's rows | | They ran at `4c7de0e943` on the reviewed code; IMP-16 (173 phone cases, no refusal) ran at `397e94a79a`, and the later change only stops looking again for a missing folder |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-02 (`phone-list-surface`), R-01 | Proven | |
| AC-002 | Yes | API-02 (`phone-owner-boundary`), R-01 | Proven | |
| AC-003 | Yes | API-02, R-01 | Proven | |
| AC-004 | Yes | API-02 (`phone-permissions-match-phone-page`) | Proven | |
| AC-005 | Yes | API-05, API-06, API-07, API-08, API-09, R-01 | Proven | |
| AC-006 | Yes | API-02, API-03, R-01, API-13 | **Not met**: "no path in the … log" (API-13). Every refusal, reply and open content folder passes | |
| AC-007 | Yes | API-03, API-05, API-13 | **Not met through AC-006** ("As AC-006"; API-13 ran on a Docker node). Refusals and content folders pass | |
| AC-008 | Yes | API-02, API-03, API-05 | Proven | |
| AC-009 | Yes | API-02, R-01 | Proven | |
| AC-010 | No | API-02 (`node-access-boundaries`), R-01 | Proven | |
| AC-011 | Yes | API-04, R-01 | Proven on Linux Docker nodes | WSL node: `Accepted Unverified Risk` (DEC-008) |
| AC-012 | Yes | API-04, R-01 | Proven on a Docker node | WSL node: `Accepted Unverified Risk` (DEC-008) |

## Validation Confidence Scorecard

Post-repository: after R-01, API-01, API-02, API-04, API-10, API-14 (existing tests, builds and reused results). Final: after API-03, API-05 to API-09 and API-13.

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 70% | 85% | every criterion has direct evidence; API-02 to API-09, API-13, R-01 | AC-006's "no path in the … log" is shown not met (AC-007 with it) | the fix, then API-13 again |
| Changed-boundary execution directness | 90% | 97% | API-02 to API-04, API-13: real routes, a paired phone's credential, a real Docker node | none of weight | — |
| Cross-boundary integration realism and mock gap | 80% | 95% | API-05 to API-07 (phone page on a Docker node), API-09 (real models) | scripted agent in the journey; no successful Claude reply (test key limit) | a Claude turn after 2027-01-01 |
| Environment, configuration, identity, and fixture fidelity | 90% | 94% | a fresh Linux build, both node kinds, a non-root user, macOS | Linux arm64 only | a Linux x64 run |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | links, `..`, a second mount, workspaces at, in and above the folder; the checks fail without the rule (API-03, API-08) | — | — |
| User-surface, browser, and desktop-shell confidence | 80% | 93% | API-05 to API-09; R-01 (IMP-16, 173 phone cases) | headless Chrome, not the Android app's WebView | a run on the Android app |
| Durable regression coverage quality and relevance | 88% | 95% | two Docker cases and PH-01, each shown to fail for its reason | the Docker suite is gated | — |

- Overall post-repository confidence: 84%
- Overall final confidence: 93%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `No` (AC-006 and AC-007 are shown not met in their log clause)
- Any final applicable category below `90%`: `Yes` — requirement and acceptance-criteria proof (85%)
- Default final confidence target of `95%` met: `No`
- Confidence-limiting residual risks: the node's request log (API-13). Not scored as gaps: the running WSL node (DEC-008)

## Broader Validation Decision

- Decision: `Required`
- Execution mode: `Browser` (the phone page on a Linux Docker node) and `Live API` (a paired phone's real requests; real models)
- Gap it addresses: the data folder rule had never run on a Docker node (AC-007); the phone screens had not been used on a node where the rule runs on Linux folders; three routes had no phone caller in any test; the node desktop screen had no case.
- Browser validation needed: yes. A refusal on a screen shows only in what the phone receives, because a closed file is not logged as such.
- If `Not Required`: `N/A`
- If `Blocked`: `N/A` (the WSL node is accepted by DEC-008)

## Desktop Application Validation

- Approach executed: the desktop build only (API-10). No Electron or desktop-window behavior changed: against the base, the web package differs in the demo's operation list, a document and the phone build's checks.
- Web-equivalent cases: API-05 to API-09 (the phone page in a browser). Shell-specific or lifecycle cases: none.
- Effect on any already-running desktop application: `None`
- Not directly proven: the Android app's own shell and recorder; node desktop `Control` mode (only view was opened; the same socket). No confidence consequence for the changed boundary, which is in the node.

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected` (design spec; requirements: persisted data affected `No`)
- Representative existing data used: `N/A` (fresh test data folders)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the outcome: `N/A`
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `Yes`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts` | `Updated`: two cases for a Docker node's data folder and log | API-03, API-13 | |
| `autobyteus-server-ts/tests/e2e/applications/app-pages/application-agent-conversation-switch.e2e.test.ts` | `Updated`: case PH-01, a paired phone's application page | API-08 | |

- Added or updated paths attached for proportional test-code review: `Not Applicable` (the result is `Fail`)
- Removed paths: none
- The `QR-001` case fails against the reviewed code on purpose: it is the reproduction. Its suite is gated (`RUN_PHONE_SYSTEM_FILES_DOCKER_E2E=1`), so the normal suites stay green.

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime in API-05 to API-07 | the probe's scripted AGY CLI | files and attachments need no model; its work is deterministic | a real agent's own file paths are covered by AC-008's per-folder tests, not by this journey |
| Extension catalog and transcription server (API-07) | test catalog and a stand-in HTTP server | no model download on a test node | speech recognition itself not exercised (unchanged) |
| Android app shell (API-07) | scripted recording bridge in the browser | no Android device | the app's recorder not exercised (unchanged) |
| Codex and the AutoByteus model (API-08) | the switch suite's app-server fake and scripted endpoint | a failed turn must be produced on demand | none for the routes under test |
| Claude's provider address (API-09, MSP-106) | a loopback forwarder in the test process (`test-support/test-vault`) | the key must stay in the test process | the provider answered its usage-limit error (until 2027-01-01): a successful Claude reply was not exercised |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Containers `autobyteus-782e-*`, `autobyteus-782-test-*` and their volumes | Yes | removed by exact name | none left |
| Image `autobyteus-782e-builder:local` | Yes | removed by tag | removed |
| Scratch `/private/tmp/782e`, `/private/tmp/782e-base`, `/private/tmp/782e-mine` (clones, builds, node homes, stand-in certificate) | Yes | removed | removed |
| Test sharing node on `127.0.0.1:29780`, started for API-09 | Yes (the process) | stopped by its own PID | port free; its data folder is the test setup's, not touched by cleanup |
| `security` shim, so the test CLI got no keychain | Yes | removed with the scratch | removed |
| Temporary helper fix (API-09 run 2) | Yes | only in the scratch clone; removed with it | the worktree's helper is unchanged |
| Docker build cache of the default builder | Yes (partly) | left: pruning would drop the user's cache too | left |
| The user's containers `autobyteus-server-0` to `-2`, `buildx_buildkit_multi-platform-builder0` | No | never touched | as found |

## Preliminary Classification (On `Fail`)

- What the failing case (API-13) held, delayed or scripted: `None`. A Docker node started by the image with its default logging, a paired phone's own credential, real requests; the log read with `docker logs`. It matches its plan row (UC-004, as written).
- Expected (AC-006, QR-001): a refusal leaves no path and no content in the reply or the log.
- Observed: three `"level":40` `"http request completed"` lines with `"statusCode":403` and the refused path in `"url"`: `/rest/node-files/content?path=…closed-logged-782.txt`, `/rest/workspaces/<id>/content?path=db%2F…` and `/rest/workspaces/<id>/static/db/…`. The file's content is not logged. A refused `fileContent` logs nothing (the path is in the POST body).
- Where it comes from: the access log, `autobyteus-server-ts/src/logging/http-access-log-policy.ts` (default mode `errors`: every answer of 400 or more, with its URL; `redact-sensitive-url.ts` does not redact `path`). This branch does not change it. Before the change the same reads answered 200, which this mode does not log; the new 403 is what puts these lines in the log.
- Practical risk: very low. The path is the one the phone itself sent; the log is in the data folder, which a phone cannot open (API-03); other refused or failed requests already log their paths.
- Preliminary classification: `Local Fix`, owner `implementation_engineer`. The approved words are clear ("no path in the reply or log"), and the fix is bounded (the access log leaves the path out of a closed-file refusal). If instead the requirement meant only what the refusal itself answers and writes, it is a wording correction for the Solution Designer (`Requirement Gap`) and the code stays.

## Latest Authoritative Result

- Result: `Fail`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: AC-006 and AC-007 not met (the log clause, API-13); AC-011 and AC-012 on a running WSL node accepted as unverified risk (DEC-008)
- Evidence decisions requested: AC-011, AC-012 on WSL, requested 2026-12-23, decided DEC-008
- Preliminary classification and recommended owner: `Local Fix`, `implementation_engineer` (failure origin to be confirmed by the review)
- Next recipient from `get_handoff_rules`: `/code_reviewer`
- Notes: not run on any machine: a running WSL node (DEC-008), Linux x64, a Windows desktop node, an Intel Mac, the Android app, node desktop `Control` mode. New follow-up: FU-782-06 (urgent: MSP-106/107 cannot pass as committed). The test vault's Anthropic key is at its usage limit until 2027-01-01.
