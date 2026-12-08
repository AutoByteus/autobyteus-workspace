# API/E2E Execution Coverage Report — autobyteus-101

## Round

- Coverage investigation: `tickets/in-progress/context-files-any-type-101/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `api-e2e-test-progress.md`
- Round and trigger: round 1, the implementation engineer's handoff of IR-001 (code `a633ebc826`, handoff `1cdbe5c386`).
- Prior round reviewed: none.
- Base merged since the prior round: No.
- Deviations from the investigation's plan, and why: the founder's decision for this ticket (FDR-101-1, recorded in the investigation): no whole-suite runs; API-01 (whole server E2E, started 11:10) was stopped and API-05 (whole phone probe) not run; whole `test:nuxt` and server `test:unit`/`test:integration` replaced by the import-selected sets API-06 and API-07.
- Evidence folder: `/Users/normy/autobyteus_org/autobyteus-worktrees/context-files-any-type-101/tickets/in-progress/context-files-any-type-101/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `Low`
- Input route: `Direct Low-Risk`
- Successful-output route: `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `1cdbe5c386` (code `a633ebc826`), own `git clone --no-local` at `/private/tmp/api101/clone` | macOS 26.5.2, arm64 | Node v22.23.1; repository suites; `env -i` with PATH, HOME under `/private/tmp/api101/homes`, TMPDIR, USER | Server specs with `RUN_AGY_FAILURE_E2E=1` and the scripted AGY CLI; web specs with `NUXT_TEST=true`, `--maxWorkers=2` |
| ENV-2 | as ENV-1 | as ENV-1 | built server (`autobyteus-server-ts/dist/app.js`), Google Chrome 158.0.8127.108 headless | `env -i` server environment (keys in `boundary-probe/api101-probe.json` `serverEnvironmentKeys`; no `DATABASE_URL`, `ENABLE_*`, `*_API_KEY`), synthetic root `/private/tmp/api101/p1` (created and removed), owner credential generated per run and redacted, scripted AGY CLI `runtime_error` case; the browser context attaches the owner credential to every request (the worst case) |
| ENV-3 | as ENV-1 | as ENV-1 | phone probe: production phone bundle (`build:mobile-web`) served by node `anytype101` at `/mobile`; desktop window `nuxt dev` against node alpha; Google Chrome 158 headless | phone 390×844, en-US, paired through Phone Access (host 192.168.77.40 mapped to 127.0.0.1); desktop 1440×1000, en; scripted AGY CLI `context_files` (anytype101) and `linked_skills` (alpha); probe temp root removed (`cleanup.rootRemoved: true`) |

## Cases

| Case ID | Criteria (AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-03/04 | AC-001, AC-002 | server specs (red first) | Reused: IMP-03, IMP-04 | — | Pass | (implementation evidence) | — | same code (`1cdbe5c386` adds documents only) |
| IMP-05 | AC-003, REQ-004 | five runtime input builders | Reused: IMP-05 | — | Pass | — | — | runtimes unchanged |
| IMP-06, IMP-11 | AC-001..005 | touched web and server specs | Reused: IMP-06 (417), IMP-11 (655) | — | Pass | — | — | same code |
| IMP-07, IMP-10 | all | server build/typecheck, web typecheck | Reused: IMP-07, IMP-10 | — | Pass | — | — | same code |
| IMP-08, IMP-09 | AC-006, AC-001 | built server | Reused: IMP-08, IMP-09 | — | Pass | — | — | same code |
| API-01 | — | whole server E2E | `pnpm test:e2e` (started 11:10) | ENV-1 | Not Tested | — | — | stopped at the founder's decision FDR-101-1 (this ticket only) |
| API-02 | every change | web guards, localization audit | `pnpm -C autobyteus-web guard:web-boundary && pnpm -C autobyteus-web guard:localization-boundary && pnpm -C autobyteus-web audit:localization-literals` | ENV-1 | Pass | `API-02-guards.log` | `[guard:web-boundary] Passed.`, `[guard:localization-boundary] Passed.`, `[audit:localization-literals] Passed with zero unresolved findings.` | |
| API-03 | AC-001, AC-002, AC-003, AC-006, REQ-002, REQ-003, REQ-007 | chat + Task upload/serve routes, GraphQL, app WebSocket, agent tools through the scripted CLI, Chrome | `env -i … node /private/tmp/api101/probe/api101-boundary-probe.mjs /private/tmp/api101/clone /private/tmp/api101/probe1-ev "<Google Chrome>"` (copy: `boundary-probe/api101-boundary-probe.mjs`) | ENV-2 | Pass | `API-03-boundary-probe.log`, `boundary-probe/api101-probe.json`, `boundary-probe/server.log` | `API101 probe Pass; checks 113/113; failed: []; root removed: true`; in the JSON `browser_evil.html`/`browser_evil.svg`/`browser_noext-declared-html`: `"title": "RAN|null|blocked|blocked"`; `browser_taskHtml`: `"download": "evil.html"`; `agentRefused_*` messages naming the path | Three earlier runs fixed the probe itself (no product change): the multipart parser keeps only the type before `;` (a junk declared type arrives as `text/html`, stored `.html` and served sandboxed); a saved Task's files get new stored names (matched by display name); the tool nests `attachedContextFiles` under `task`; the first "no script runs" check was stricter than the design: `user-file-reply.ts` (autobyteus-416) runs a user file's scripts in an opaque origin, so the check now proves the wall (origin `null`, storage blocked, a credentialed GraphQL read blocked). Stored names seen: `__app.log` (text/plain, declared octet-stream), `__x.patch`, `__x.diff`, `__x.zip`, `__x.tar.gz`, `__Makefile.bin`, `__noext-declared-html.html`, `__bashrc.bin`, `__file.log` (for `名前.log`), `__passwd.bin` (for `../../etc/passwd`), `__x.averylongextensi`, `__empty.log`, `__big.bin` (5 MiB), `__photo.png` |
| API-04 MSP-101-1 | AC-001, AC-003, AC-006, REQ-002 | phone composer → upload → send → agent input | `pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=/private/tmp/api101/msp101-ev --browser-executable=<Google Chrome> --cases=MSP-101-1,MSP-101-2,MSP-101-3,MSP-101-4` | ENV-3 | Pass | `API-04-msp-101-cases.log`, `msp-101/mobile-shell-probe.json`, `msp-101/MSP-101-1-composer-items.png`, `msp-101/MSP-101-1-sent.png` | `[mobile-shell] MSP-101-1 Pass`; JSON `uploadStatuses: [200,200,200,200,200]`, `errorLines: []`, `finalNames` with `__app.log`, `__x.zip`, `__x.patch`, `__NOTES.bin`, `__spec-101.pdf`; five absolute `listed` paths; `agentOpenedWholeFile` all `true` | |
| API-04 MSP-101-2 | AC-004, REQ-005, SR-003 | phone viewer and Download (phone browser) | as above | ENV-3 | Pass | `msp-101/MSP-101-2-app-log-viewer.png`, `msp-101/MSP-101-2-zip-viewer.png` | `zip.unsupported: "This file can’t be shown on the phone."`, `zip.download: true`, `downloaded: {"suggestedFilename": "x.zip", "equal": true}`; log and patch texts shown | |
| API-04 MSP-101-3 | SR-003, FU-001 | phone viewer with the apps' bridge (`window.AutoByteusShell` stub) | as above | ENV-3 | Pass | `msp-101/MSP-101-3-zip-in-app.png`, `msp-101/MSP-101-3-pdf-in-app.png` | `zip.download: false` with the unsupported line; `pdf.download: true`; `saveFilePosts: [{"type": "saveFile", "fileName": "spec-101.pdf", "mimeType": "application/pdf", "hasBytes": true}]` | bridge stubbed; the native apps themselves not run |
| API-04 MSP-101-4 | AC-001, AC-004, SR-002 | desktop window (`nuxt dev` against alpha, owner credential attached): composer, sent chips, Files panel, download | as above | ENV-3 | Pass | `msp-101/MSP-101-4-sent.png`, `msp-101/MSP-101-4-app.log.png`, `msp-101/MSP-101-4-x.patch.png` | `log.shown: true`, `patch.shown: true`, `editControls: 0`; `downloaded: {"suggestedFilename": "x.zip", "equal": true}`; `viewerTabs` unchanged | The first run passed every case, but the probe failed on four cold `nuxt dev` lines ("504 (Outdated Optimize Dep)", "Failed to fetch dynamically imported module") while MSP-101-4 warmed the dev server as the run's first desktop page (`msp-101/run1-cold-dev-server-mobile-shell-probe.json`). The case now knows those lines only while warming (as other probes and TESTING.md § Browser probes do). Rerun: `mobile-shell probe: Pass`, no unknown browser errors (14 known, all favicon). The Files panel's tab shows the stored name `ctx_…__app.log` (FU-002, already recorded) |
| API-05 | — | whole phone probe | — | — | Not Tested | — | — | founder's decision FDR-101-1 |
| API-06 | AC-004, AC-005, REQ-005, REQ-006, SR-002, SR-003 | web specs importing a changed web file (directly or through one importer) + localization specs | `NUXT_TEST=true npx vitest run --maxWorkers=2 <87 files>` in `autobyteus-web` (`vitest related` could not build its graph: `Failed to load url …/autobyteus-web/graphql`) | ENV-1 | Pass | `API-06-web-related-specs.log`, `API-06-web-related-spec-list.txt` | `Test Files  87 passed (87)`, `Tests  802 passed (802)` | |
| API-07 | AC-001..003, AC-005, REQ-001..007 | server specs importing a changed server file (directly or through one importer) | `pnpm exec vitest run --maxWorkers=2 <79 files>` in `autobyteus-server-ts`, with `RUN_AGY_FAILURE_E2E=1` and the scripted AGY CLI | ENV-1 | Pass | `API-07-server-related-specs.log`, `API-07-server-related-spec-list.txt` | `Test Files  77 passed \| 2 skipped (79)`, `Tests  804 passed \| 11 skipped (815)` | skipped by their own gates: `codex-agent-tools-empty-list.e2e.test.ts` (live Codex) and `project-task-index-status-load.integration.test.ts` (load) |
| API-08 | REQ-001 (removed refusal) | test search, every layer incl. gated | repository search for `415`, `CONTEXT_FILE_TYPE_UNSUPPORTED`, `unsupported_type`, `Unsupported file type`, refused extensions | ENV-1 | Pass | (investigation, Existing coverage) | no test asserts the old context-file refusal | remaining matches are other contracts (MCP content type; `/upload-file` avatars/media route) |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | Note |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | IMP-03/04, API-03 (A, B, C), MSP-101-1, MSP-101-4, API-07, API-08 | Proven | |
| AC-002 | Yes | IMP-03/04, API-03 (A, B, E), API-07 | Proven | |
| AC-003 | Yes | IMP-05, API-03 (D), MSP-101-1 | Proven | live providers not run (runtime code unchanged) |
| AC-004 | Yes | IMP-06, IMP-12, MSP-101-2, MSP-101-3, MSP-101-4, API-06 | Proven | |
| AC-005 | No | IMP-06, IMP-11, API-02, API-06, API-07 | Proven | |
| AC-006 | Yes | IMP-08, API-03 (D), MSP-101-1 | Proven | |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | every AC directly proven: API-03, MSP-101-1..4, IMP-* | none material | — |
| Changed-boundary execution directness | 90% | 95% | real routes on the built server, real Chrome, production phone bundle, real desktop composer | — | — |
| Cross-boundary integration realism and mock gap | 85% | 90% | scripted AGY CLI opens the real paths (SHA equal); IMP-05 pins all five runtimes | no live provider; the phone apps' bridge is a stub (native apps not run, FU-001) | one cheap live run; a native app build |
| Environment, configuration, identity, and fixture fidelity | 90% | 95% | `env -i` servers, synthetic roots, owner credential attached, Phone Access pairing | desktop via `nuxt dev`, not the packaged app | — |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | API-03 matrix (traversal, dot file, non-ASCII, long extension, empty, 5 MiB, junk type, active content), agent refusals | — | — |
| User-surface, browser, and desktop-shell confidence | 75% | 90% | MSP-101-2..4, API-03 E | the Electron window's handling of the download (its save dialog) not run; shell code unchanged | an isolated packaged desktop instance |
| Durable regression coverage quality and relevance | 90% | 95% | MSP-101-1..4 added; changed specs state the new rule; API-08 found no stale test | whole suites not run (FDR-101-1) | — |

- Overall post-repository confidence: 87%
- Overall final confidence: 94%
- Calculation method: simple average of the seven categories.
- Every critical acceptance criterion directly proven: Yes
- Any final applicable category below `90%`: No
- Default final confidence target of `95%` met: No (94%); the gap is the two 90% categories, both outside what this ticket's code changed: a live provider (runtime inputs unchanged) and the packaged Electron window's download handling (shell code unchanged). Closing it means a packaged desktop build and a live run, which the founder's scope decision for this ticket (FDR-101-1) leaves out; delivery may take them to the user.
- Confidence-limiting residual risks: (1) in the packaged Electron window, a click on a non-viewable chip relies on the window's default download handling (no `will-download` handler in `autobyteus-web/electron/`); (2) the native phone apps' `saveFile` path for PDFs/images (unchanged; FU-001 tracks other types); (3) the whole suites were not run (FDR-101-1).

## Broader Validation Decision (Mandatory)

- Decision: `Required` (executed)
- Execution mode: `Browser` (built server + Chrome; phone probe on the production phone bundle; desktop window on `nuxt dev`)
- Confidence gap it addresses: the phone viewer/Download and the desktop open/download had no rendered proof through the real stack; the served active content needed a real browser.
- Browser validation needed: yes, the change is in the renderer and in what a browser does with a served file.

## Desktop Application Validation

- Approach executed: web-equivalent desktop window (`nuxt dev` against alpha, owner credential attached as the desktop app does) in MSP-101-4.
- Cases proving web-equivalent behavior: MSP-101-4, IMP-12. Shell-specific: none (no shell code changed).
- Effect on any already-running desktop application: None.
- Behavior not directly proven: the packaged window's download (save dialog); confidence 90% in that category.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: No
- Compatibility-only or legacy-retention behavior observed in implementation: No (an older node's 415 maps to the generic failure, pinned by `contextFileUploadStore.spec.ts`; that is the web's normal failure mapping, not a retained refusal)
- Durable coverage added or retained only for compatibility-only behavior: No

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: Yes

| Path / Test | Change | Case IDs | Note |
| --- | --- | --- | --- |
| `autobyteus-web/tests/e2e/mobile-any-type-context-files-cases.mjs` | Added | MSP-101-1, MSP-101-2, MSP-101-3, MSP-101-4 | phone cases on their own node `anytype101`; desktop case on alpha |
| `autobyteus-web/tests/e2e/mobile-shell-probe.mjs` | Updated | as above | header entry, import, two calls |

- Added or updated paths attached for proportional test-code review: Not Applicable (direct low-risk route)

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Agent runtime / model provider | scripted AGY CLI (`runtime_error`, `context_files`, `linked_skills` cases) | no provider needed: the ticket changes what reaches the runtime, not inference | paid inference not exercised (runtime code unchanged; IMP-05 pins all five runtimes) |
| Phone apps' native bridge | `window.AutoByteusShell` stub recording posts | the native apps are not built in this environment | native `saveFile` handling not exercised |
| A phone on the LAN | headless Chrome mapping 192.168.77.40 to 127.0.0.1 | no device needed for the web route | — |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Boundary probe roots `/private/tmp/api101/p1` | Yes | removed by the probe; one interrupted run removed by exact name | removed (`root removed: true`) |
| Phone probe temp roots, nodes alpha/beta/anytype101, `nuxt dev` | Yes | removed by the probe | `{"frontendExited": true, "serversLeft": 0, "rootRemoved": true}` |
| Whole server E2E (stopped) | Yes | task stopped; no vitest or server process left | checked with `ps` |
| `/private/tmp/api101` (clone, logs, homes, probe) | Yes | to remove by exact name on Terminal | kept until Terminal |

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: None. For delivery, the residual risks above: the packaged Electron window's download of a non-viewable file, and the native apps' PDF/image `saveFile`, were not run.
- Evidence decisions requested: None
- Next recipient from `get_handoff_rules`: `/delivery_engineer` (direct Medium/Low Pass)
- Notes: final confidence 94% against the 95% default target; all categories ≥90% and every critical AC directly proven; the remaining point is the packaged desktop window and live providers, left out by the founder's scope decision for this ticket (FDR-101-1).
