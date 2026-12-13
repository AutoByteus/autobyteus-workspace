# API/E2E execution coverage — autobyteus-816
## Round
API-REV-002, final disposition of API-REV-001 following CRR-004 (8599ea64ea); no new execution. History: api-e2e-revision-record.md. Plan: api-e2e-coverage-investigation.md. Implementation review CRR-003, SR-009a/IR-005 (649016a6f1); prior UI results are historical, not the current gate. Log: api-e2e-test-progress.md.
- First round triggered by CRR-001. No merge or previous API round. See amendments in the plan: DEC-007 evidence decision; SR-005/DEC-008 visuals; DEC-009 execution order.
- Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-816-installed-apps-contract-cut/tickets/in-progress/autobyteus-816-installed-apps-contract-cut/evidence/api-e2e. Evidence commit e3522fb65945d10f34a8f6b10fe475a792073d1d. Screenshots from 2026-12-13. Replaced prior visuals with SR-009a evidence.
## Routing Classification
Reviewed Medium / High. CRR-004 completed failure-origin review. In-scope validation passes; proportional test-code review is required.
## Tested Builds And Environments
macOS arm64. AB 1946b92890 on reviewed source through f3252b7a22; Proofline bc136f4 (only listing draft since 546bdc0). Earlier AB 1d1d02fef0 only for unchanged beta.9 owner proof, source identity and eligibility. No base merge (fea66302fa); origin/personal had advanced to 631ac539d6 at API-09. DEC-009: load before runs, one heavy job at a time, capped workers. User-requested pause and SR-009a resume recorded in progress.
- Environments: latest listing browser Chrome 158.0.8127.108. Renderer on dev host with real built server, signed TLS loopback publisher, production mobile bundle. No native desktop lifecycle change; remote owner window emulated via renderer preload getWindowContext, registry and health, not a live remote node.
- Node 22.23.1 macOS arm64, isolated HOME, TMPDIR, throwaway data, development owner proxy for renderer, headless Chrome desktop (en-US, API-08 final outer window 1420 × 910); phone at 390 × 844. Shipped engines = dist/app.js from verified macOS personal arm64 releases with APP_ENV=test. No live owner data.
- API-05..08/10/11 replay: set A to this worktree, P to Proofline bc136f4, L to Lead Radar 245a813, E to this evidence folder, R to a fresh private physical scratch folder with files, home and tmp subdirectories. Export P,R and run bash "$E/scripts/api-05-assets.sh" with authorized release read access; supply the test-only archive under P/dist/ir002. In an empty environment with PATH, LANG, HOME=$R/home, TMPDIR=$R/tmp, Corepack cache and A,P,L,E,R set, run bash "$E/scripts/api-05-run.sh" once each with argument seed, beta9, ticket, button, offline, paired, phone, file-remedy, repair, replace, folder, minimum, older, file. Phone requires build:mobile-web. Never point R at an existing node. Do not copy any scratch contents into a release.
- The private snapshot contains real registry absolute paths. Each restore moves the previous stopped test root aside, copies the stopped seed back at its original path and replaces only test-launch inputs. No registry edit, reconfiguration, reinstallation or SQL write to recover data. Damage probes corrupt a copied manifest; direction probe changes an isolated copied manifest to frontend 8.

## Cases
| Case ID | Use Case And Criteria | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | AC-008, ASM-002 | vault | pnpm test-vault status with prescribed AUTOBYTEUS_TEST_VAULT | isolated macOS | Live provider Not Tested | logs/API-01-vault.log | Ready, no Nebius ID | DEC-007 accepted only synthetic credential and stand-in; no live request. |
| API-02 listing | UC-001/003/007/012/014 | signed listing lifecycle | pnpm -C autobyteus-server-ts exec vitest run tests/e2e/applications/application-listing --maxWorkers=1 --no-watch --reporter=verbose | 3af94f4eb2 | Pass | logs/API-02-listing.log | 21 passed; API-816-1/2, API-46-10 | Reverified signed listing and package ID, note and encrypted vault through replacement. |
| API-02 whole | server gate | real isolated server suites | env -i PATH="$PATH" HOME=<test> TMPDIR=<test> pnpm test:e2e | 1946b92890 | Fail | logs/API-02-server.log | 9 failed, 709 passed, 985 skipped | CRR-004: **out of scope, pre-existing** — F-01 → FU-006 (seven stop timeouts, cause unknown); F-02 → FU-007 (fake timer triggers vendor bound; dependent codexRunId failure). Listing passed. Gated cases not enabled. Earlier partial run interrupted at user's request, Not Tested, replaced here in full. |
| API-05 | UC-001/002/007/008/010 | released inputs and production data writers | api-05-assets.sh, api-05-run.sh seed | beta.6 & real releases | Pass | logs/API-05-assets.log, logs/API-05-seed.log | 6 OK; 3 searches, 9 leads, 9 drafts, 3 encrypted secrets | Distinct searches via local LM Studio script, actual Tavily stub authorizations asserted. Two prior probe assumptions corrected: bindings exist only for Lead Radar, and _global is a shared root not an app. |
| API-06 button | UC-001/002/007/010 | owner UI, listing and vault | api-05-run.sh button, offline | 1946b92890 | Pass | logs/API-06-button.log, logs/API-06-offline.log; shots/API-06-{before,offline,after-1.2.0,history,offer,after-0.3.0}.png | No offer, both Update controls and restored history. “Matched all prior search, lead and draft fields” twice, “Proofline opened without configuration changes” | Code checked every old field in original order (target → request); exact settings and encrypted-entry digest equality. Grey desktop and white outlined buttons; shots/API-06-{update,no-new,hover}.png. Dots 4.344 and 4.759:1; slate-200 hover. |
| API-07 | UC-008 | production owner command | api-05-run.sh beta9 and ticket, same endpoint and variables | beta.9 shipped, then ticket | Pass | logs/API-07-{beta9,ticket}.log | VERIFIED twice; both actual older versions MADE_FOR_OLDER_AUTOBYTEUS on ticket | Manual call below; no read of new UI or refresh prior to mutation required. |
| API-08 | UC-009/010 | file install, encrypted configuration, worker & chat; listing continuity | file; button (API-06); git diff plus compare git show c61d41b files against checkout | beta.9 shipped, Proofline bc136f4 | Pass | logs/API-08-{source-identity,file}.log, shots/API-08-{setup,dossier,answer}.png; logs/API-06-button.log | IDENTICAL (9 paths); 1 encrypted entry, authorizationIsExpectedKey true on model calls, no plaintext in data root | Test-only .tar.gz from IR-002; entered fake key only through host setup. Six sections, verified synthetic claims and cited source, question answered in frame. API-06 preserved both secret states, ciphertext, app ID and non-default model through Update. |
| API-08 reused | UC-009 | Proofline package/security | IMP-10,16,17 | — | Reused | implementation-handoff.md | 123/123, Package is valid, scan clean | Same candidate source, no product changes. Retain FU-002. |
| API-09 reused | UC-001..006/012/013 | unit, integration, Nuxt, privacy, mixed removal, owner and built-in gating | IMP-01..09,12..15,18..20 by impact | — | Reused | implementation-handoff.md | IMP-12 97 server / 75 web; IMP-15 R02, R07 and R08; IMP-19 77 tests | Only unaffected paths; IR-005 supersedes interim card and listing decisions. IMP-07 interrupted at 862 passing files, remaining 27 pass and 1 gated skip; 890 paths reconciled, **not** a single clean exit. |
| API-09 focused | UC-003/012 | regression gates | ID spec single worker and server package typecheck | aa646d9f56 test sources | Pass | logs/API-09-focused.log | 4 passed; server production 0, tests 848 errors in 275 files at baseline | The web probe's new ID is unique. |
| API-09 IR-003 (historical) | UC-001/003/012 | grey state, desktop and preview | IMP-21..23 | — | Superseded by IR-005 | implementation-handoff.md | 24 + 8 component tests, R03/R07 contrast, 0 new pairs | CSS only. R03 name/version 4.548:1, button 5.169:1; phone preview 4.759:1. CRR-002 Pass. |
| API-04 | build | fresh start macOS ARM64 | git clone --no-local --depth 1 from this worktree; scripts/api-04-desktop.sh | 1946b92890 | Pass | logs/API-04-desktop.log | 401398637 and node-pty spawn probe | Frozen install, CI unsigned Electron personal build, Prisma engines/client and terminal check in both copies. Only the three tracked contracts dist folders at start. No signing or distribution. |
| API-02 diagnostic | Rule 9 | affected server tests | env -i, same test home and tmp; pnpm -C autobyteus-server-ts exec vitest run --maxWorkers=1 --no-watch --reporter=verbose followed by the four files in F-01/02 below; temporary process timing observer | 1946b92890 | Pass | logs/API-02-diagnostic.log | 12 passed; SIGTERM to clean close ms | 13 closes in 38–52 ms. Same time bounds and assertions. Observer attached to ChildProcess.spawn for dist/app.js and the four fakes, recorded SIGTERM, exit and close. Not a second whole suite. |
| API-03 focused | UC-003/004/005; AC-005/006/018 | production mobile shell | pnpm -C autobyteus-web build:mobile-web then test:e2e:mobile-shell --cases=MSP-816-1,MSP-816-2 | 1946b92890 | Pass | logs/API-03-{build,focused}.log, shots/API-03-{listing,files}.png | 2 Pass, forbidden: []; grey initials, three single causes | Chrome touch, 390×844, real pairing. No listing or launch request. |
| API-03 default | UC-003/012 | entire phone shell | pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=<isolated> | 1946b92890 | Fail | logs/API-03-default.log; shots/API-03-MSP-16-open.png | 150 passed, 4 failed; six unknown browser errors | All app cases incl. 816/781/789 pass. CRR-004: **out of scope, pre-existing** — F-03 → FU-008 (MSP-16/11/17, cached failed CDN load, product defect); F-04 → FU-009 (MSP-83-1 single sample before async reset). No live gates. |
| API-03 rerun | Rule 9 | new Chrome and isolated nodes | same mobile-shell command with --cases=MSP-16,MSP-11,MSP-17,MSP-83-1 | 1946b92890 | Pass | logs/API-03-rerun.log, shots/API-03-{MSP-16,MSP-83-1}-rerun.png | 4 Pass, unknownBrowserErrors 0 | All 154 default IDs accounted, not one green exit. |
| API-06 paired | UC-003/013 | new mobile and desktop non-owner contexts | scripts/api-05-run.sh phone, paired | 1946b92890 | Pass | logs/API-06-{phone,paired}.log, shots/API-06-{phone,paired}.png | No version/action, owner-only sentence on desktop, no diagnostic or menu; name and cause only on phone | Authenticated via real pairing exchange; owner verified signed offer before phone. |
| API-10 repair | UC-014 | same-version repair | scripts/api-05-run.sh repair | 1946b92890 | Pass | logs/API-10-repair.log, shots/API-10-repair-{before,history}.png | Reinstall, damaged cause, reopened with three searches | Stopped node; wrote broken JSON to installed LR 1.2.0 manifest in private copy. Before and after reads include all previous fields, app and package IDs, settings and vault. |
| API-10 replace/folder | UC-004/005; AC-006/018 | beta.6 file/folder → ticket | scripts/api-05-run.sh replace and folder | 1946b92890 | Pass | logs/API-10-{replace,folder}.log, shots/API-10-{replace,folder}-{before,history}.png and API-10-replace-confirm.png | Reinstall and focused Choose → Replace or reload after on-disk correction | 1/3/3 real search/lead/draft, settings and vault ciphertext matched after each; package and app IDs unchanged. |
| API-12 | UC-012/AC-012 | unchanged web listing probe | pnpm -C autobyteus-web test:e2e:application-listing -- --output-dir=<isolated> | 1946b92890 | Pass | logs/API-12-listing-browser.log | P01..P14 Pass; 0 unexpected browser errors or product findings | Existing listing/runnable, replacement, update refusal, removal, folder, permissions and lifecycle. |
| API-09 reviewed | UC-001..006/012..014 | decisions, authorization, words, mixed removal, rendered states, guards | IMP-27..30 | — | Reused | implementation-handoff.md | 109 server, 200 client, 11 visual journeys, codegen and boundary guards | IR-005 source unchanged; IMP-29 supersedes interim UI screenshots. Remote window navigation additionally checked here through the renderer. |
| API-09 gates | UC-012 | changed tests and graph | pnpm -C autobyteus-server-ts typecheck; pnpm -C autobyteus-web typecheck; pnpm check:module-cycles --ticket | 1946b92890 | Pass | logs/API-09-gates.log | Production 0 both; 848/275 server and 85/35 web match test baselines; 0 new pairs | Generated checks covered in IMP-30; strict integration belongs to delivery. |
| API-06 offline & file | UC-001/004/005; AC-001/006/018 | delisted, offline, damaged | scripts/api-05-run.sh offline and file-remedy | 1946b92890 | Pass | logs/API-06-{offline,file-remedy}.log, shots/API-06-{delisted,offline,files-INVALID,phone-files}.png | No longer listed; Can't reach the app list; Its files are damaged | Corrected probe: delisted installation stays in items with version null. Local manifest-path variable shadowed sentence; renamed it. |
| API-11 | UC-005; AC-017/018/020 | direction, minimum and navigation | scripts/api-05-run.sh minimum, older | ticket 1946b92890 and unchanged beta.9 | Pass | logs/API-11-{minimum,older}.log, shots/API-11-{available,embedded,remote,destination-embedded,destination-remote}.png | Old: true/false/null and install refused. Future: 9.9.9+ vs generic, no Install. Renderer routes /settings?section=updates and /nodes | Corrected probe: 5 signed entries plus one retained installation; move mouse off action before resting RGB check. Simulated only window binding, not store, router, node or response. No actual upgrade. |
| API-08 input | AC-008 | hosted frame | file journey with pointer tracing, keyboard control, then Chrome --window-size=1420,910 and viewport:null | beta.9, Chrome 158 | Pass on real-size window | logs/API-08-{stand-in,pointer,keyboard,file}.log, shots/API-08-answer{,-keyboard}.png | "Mouse trace" on host IFRAME vs "Question sent with Ask, visible answer" | Earlier emulation at 1320×700 and 1420×910: inner hit tests found both buttons, but no pointer event reached either. Enter worked. With no emulation (1420×823 content) both normal clicks worked. No keyboard fallback in final replay. Browser setup limitation, not evidence that these controls fail in a real window. |
| API-09 hygiene | repository | evidence paths | python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | staged evidence | Pass | logs/API-09-gates.log | Licensing is consistent; Repository artifact hygiene check passed | Before evidence commit. |

The logs are redacted excerpts. API-02-server includes the file list and full failing sections; API-03-default includes per-case results, failed facts and browser errors; API-04-desktop retains build and package checks. Original verbose runner output in private scratch was not copied into git. The reused IMP-27..30 logs are under evidence/implementation here; IMP-10c, 16, 17 are under the Proofline ticket's evidence/implementation. The candidate in Proofline dist/ir002 is for isolated checks only; **never publish its digest**.

### PM reproduction — AC-003
On the isolated node with the existing listing installation and an available signed 1.2.0 entry, authenticated as owner, POST this JSON to the node's `/graphql` (API-07):

```json
{"query":"mutation RestoreLeadRadar($listingId: String!) { updateListedApplication(listingId: $listingId) { status items { listingId installedVersion updateAvailable } } }","variables":{"listingId":"autobyteus/lead-radar"}}
```

On both unchanged beta.9 and the ticket build, status was VERIFIED, installedVersion 1.2.0 and updateAvailable false for Lead Radar. Read the history using the updated app. Neither Remove nor a fresh install is involved.

## Acceptance-Criteria Proof

Critical here means required for API/E2E acceptance. The three release-only rows remain mandatory for delivery, not validation of a published release here. AC-015 was withdrawn in SR-008.

| ID | Critical | Cases | Result | Observation or boundary |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-05/06/09 | Proven | Owner sees old version, reason and only Update 1.2.0; offline leaves a card with no action. |
| AC-002 | Yes | API-05/06 | Proven | One click; same records, settings, key and history; no duplicate data root. |
| AC-003 | Yes | API-05/07 | Proven | Independent stopped snapshots, owner POST above; both engines. |
| AC-004 | Yes | API-06/09 | Proven | 0.2.2 alone gives no button; owner popover explains no new version. |
| AC-005 | Yes | API-03/06 | Proven | Phone after owner listing verification: both names and causes, no version or launch. |
| AC-006 | Yes | API-03/06/10 | Proven | File dialog, damaged-file detail and cause; paired phone only sees the cause. |
| AC-007 | Yes | API-02/06/09/12 | Proven | Mixed package named and removed via existing dialog in component/preview evidence; built-in and non-owner restrictions; paired view no action/menu/diagnostic. |
| AC-008 | Yes | API-01/08/09 | Proven | DEC-007 agreed scope. Nine backend files identical to c61d41b. Candidate validates, tests and scan pass. Real file install and configuration on beta.9, encrypted vault, selected model, six sections and cited answer; planner, writer and answer verify dummy authorization, not in URL, body or other headers. |
| AC-008 live only | — | API-01/08 | Accepted Unverified Risk (DEC-007) | No test-vault provider ID; no real key held or requested. Real availability, credentials and answer quality remain unverified. First actual use after Update, fix forward if needed. |
| AC-009 | Yes | API-05/06 | Proven | 0.2.2 → 0.3.0 by listing; both key states and selected model retained. |
| AC-010 | Delivery | API-08 reused | Not Proven | Archive preflight only. Delivery builds and verifies the publication asset, listing PR and release gates. |
| AC-011 | Delivery | — | Not Proven | Beta release notes not issued here. |
| AC-012 | Yes | API-02/03/09/12 | Proven | Unchanged runnable listing and app journeys pass. CRR-004 confirms FU-006..009 are outside AC-012. The whole-suite failures are not counted as passes. |
| AC-013 | Delivery | — | Not Proven | Requires both releases, asset verification and checks against the live signed list on the released beta. |
| AC-014 | Yes | API-03/06 | Proven | One desktop action, no extra line; paired phone never offers a version. |
| AC-016 | Yes | API-02/09/10 | Proven | Same-version in-place recovery; mismatched, missing and non-owner requests refused. |
| AC-017 | Yes | API-09/11 | Proven | Available shows 9.9.9+ only for a valid newer minimum; absent/malformed generic. Beta.9 accepts all entries. |
| AC-018 | Yes | API-02/03/06/09/10/11 | Proven | Checklist and all decision rows via final components and isolated owner/paired probes; Reinstall on listing, file and folder; embedded Updates and remote Nodes destinations. |
| AC-019 | Yes | API-06/09 | Proven | Dots at rest 4.344:1 refused, 4.759:1 working, refused hover slate-200. |
| AC-020 | Yes | API-09/11 | Proven | Older entry: true/false/null for older/newer/minimum, no Install, direct install rejected. |

## Validation Confidence Scorecard

Scores concern the supported installed-app scenarios in the API/E2E stage, not release readiness or a suite pass percentage. Post-repository scores reflect the evidence available without the additional release-package journeys.

| Category | Post-repository | Final | Evidence | Residual uncertainty | Improvement |
| --- | ---: | ---: | --- | --- | --- |
| Requirements and criteria | 84% | 98% | API-02/03/05..12: direct proof of both apps, all actions and denied actions | Real production listing awaits release | AC-013 on shipped assets |
| Changed-boundary directness | 92% | 99% | API-02/06/07/10/11: actual signed read, GraphQL, registry, vault, dialog and router | Remote window identity supplied by probe | Real second desktop window |
| Integration realism and mock gap | 81% | 97% | API-05..08/10: released engines and apps, node workers, model authorization | Signed loopback and scripted replies | Released-list verification and optional live use |
| Environment, identity and fixture fidelity | 80% | 96% | API-03..08: owner, real pairing, old installs, two current readers | One OS and test identity, not personal data | Additional clean platform |
| Failure, lifecycle and recovery | 89% | 96% | API-02/06/09..12: damaged, stale offer, offline, replaced and reloaded; no destructive path | No exhaustive corruption testing beyond realistic supported repairs | Extend app fixtures when additional repair scenarios are supported |
| Browser and desktop shell | 82% | 95% | API-03/04/06/08/11/12: production phone bundle, desktop renderer and package smoke | No physical phone, native navigation or multi-OS run | Hardware/packaged-window smoke when justified |
| Durable regressions | 96% | 96% | API-02/03/09/12: protected actions and visibility; real release binaries supplement fixtures | Whole runs are not independently green; release data fixture is not a CI dependency | Address FU-006..009 separately and review changed test code |

Equal-weight arithmetic mean: **604/7 = 86.29%** after repository evidence; **677/7 = 96.71%** final. All critical API-stage criteria directly proven under DEC-007; no final category below 90%. The numeric target is met. CRR-004 closed the origin gate independently. No score was increased because of the review.

## Broader Validation Decision

**Required — browser, live isolated API, CLI, worker and lifecycle.** Test fixtures alone do not prove that actual older archives classify correctly, that the existing keys and history are readable after Update or Reinstall, or that the old engine already supports the direct command. Browser evidence is necessary for focus, visible reasons, reachable owner buttons, paired restrictions, navigation and contrast. API-05..08 and API-10..12 provide those checks.

## Desktop Application Validation

Web-equivalent UI on real isolated servers (API-06/08/10..12); API-11 modeled the remote window binding, not a second machine. API-04 verified a clean unsigned macOS ARM64 build and packaged terminal spawn. No native Electron UI automation, signing, Windows/Linux build or physical handset claim. API-03/06 used the production paired phone shell in touch Chrome at phone size per DEC-009. No effect on any running user app.

## Persisted-Data Transition Checks

**Not Affected.** Existing package replacement and normal readers, no migration. API-05..07/10: real beta.6 installs, three searches, nine leads and nine drafts for the listing, one search and three each on file/folder paths. Compared original fields and order through app reads (normalizing the target/request field name in the test only), settings, app/package IDs, folder counts and encrypted vault entries. API-06 also verified Proofline's non-default model and both configured secrets. No duplicate package, reconfiguration, Remove, schema upgrade or version fallback. These are representative histories, not every possible user's data.

## Compatibility / Legacy Scope Check

No compatibility-only requirement, implementation or test. Old contracts remain refused until fixed; no legacy execution or dual read/write path. No related reroute. FU-001 (no root diagnostic), FU-002 (dependency advisory, previously raised) and FU-003 (canonical escaped folder path in IDs, not opaque) remain as recorded. Owner-only diagnostic detail is not an assertion that IDs are anonymized. FU-004/005 handled per design.

## Durable Coverage Changed In The Codebase

| Path | Change | Case | Purpose |
| --- | --- | --- | --- |
| autobyteus-server-ts/tests/e2e/applications/application-listing-contract-cut.e2e.test.ts | Added | API-02 | API-816-1 paired visibility and recovery; API-816-2 signed offer changes, rejected writes and same-version repair |
| autobyteus-server-ts/tests/e2e/applications/application-listing-lifecycle.e2e.test.ts | Updated | API-02 | API-46-10 owner gate for Reinstall |
| autobyteus-web/tests/e2e/mobile-applications-816-cases.mjs | Added | API-03 | MSP-816-1/2 cause-only rows, styling and lack of launch/listing access |
| autobyteus-web/tests/e2e/mobile-shell-probe.mjs | Updated | API-03 | Register both default cases |

No removals. Diff fea66302fa..1946b92890 for these paths. All four paths are attached for required proportional test-code review. No production source changed after CRR-003. Ticket-local replay scripts support the evidence, not product runtime.

## Dependencies Mocked Or Emulated

| Dependency | Method and purpose | Limitation |
| --- | --- | --- |
| Public listing | Local HTTPS test publisher, signed with isolated trust, serving real releases and controlled offers | No production signing or public list assertions |
| Lead Radar providers | Scripted model and search service, synthetic data and fake authorization | Exercises saved app data, not search quality |
| Proofline services | Stand-in model and synthetic source responses; only the DEC-007 dummy credential entered into setup | No provider health, real credential or answer-quality claim |
| Phone / remote window | Real pairing and production bundle in touch viewport; injected remote renderer window binding | Not physical devices or remote IPC |

## Temporary Methods And Cleanup

| Item | Owned | Result |
| --- | --- | --- |
| Private nodes, TLS publisher, model/search doubles, browsers, dev host | Yes | Stopped via harness cleanup; no process using the scratch path before removal. |
| Temporary process timing observer, input tracing, stopped test roots, snapshots, throwaway vault, certs, downloads, isolated homes and clean desktop clone | Yes | Removed private /private/tmp/a816e after committing redacted excerpts and screenshots. No diagnostic instrumentation shipped. |
| Existing worktrees, shared build outputs and Proofline IR-002 candidate | No | Left intact. No personal node, keys or checkout used for testing. |

## API-REV-001 observations and CRR-004 disposition

Initially **Unclear**. CRR-004 classified F-01..04 as pre-existing and outside this ticket; the initial observations below retain the original exits. DEC-009 required the full runs. AC-012 protects the adjacent runnable-app scenarios, **not** the update-notification suite's own AC-019/020 labels. The installed-app controls and listing scenarios passed. No failure below directly asserts a changed application feature. Scope follows the independent review of changed paths, logs and code, not the rerun outcome.

- **F-01 / API-02 server:** seven server children failed the shared 15 s close deadline after SIGTERM (test-support/live-e2e/test-runtime-bootstrap.mjs:355). Under tests/e2e/: secret-management/test-vault-editing.e2e.test.ts TVE-01..04/06, secret-management/removed-remote-provider-leftover-startup.e2e.test.ts, tool-management/mcp-http-auth-remote-server.e2e.test.ts restart. Expect close, observed TEST_SERVER_STOP_TIMEOUT. logs/API-02-server.log lines 395–425. Full start load 13.73/10.46/19.57, end about 6.73/9.97/13.10. The same binary stopped cleanly in about 30 other files before and after the failures, including the app tests. CRR-004 excludes 816; the stall itself remains undiagnosed (FU-006).
- **F-02 / API-02 server:** tests/e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts:172/206. API-21 did not see Antigravity notified in 20 s; API-22 then read codexRunId from missing API-21 state. The scripted processes use real time alongside simulated clock jumps. CRR-004 measured the 30 s vendor probe timeout inside a 28.4 s file: the test advances the shared fake clock 60 s while the CLI is still running (FU-007). See logs/API-02-server.log:426 onward.
- **F-01/02 recheck:** from workspace root, env -i PATH="$PATH" HOME=<test> TMPDIR=<test> NODE_OPTIONS=--import=<temporary-process-observer> pnpm -C autobyteus-server-ts exec vitest run --maxWorkers=1 --no-watch --reporter=verbose followed by the four relative paths above. Only diagnostic difference beyond file selection: recorded child signal, exit and close times; no changed bound or assertion. Load 13.67/10.56/11.87. All 12 passed; 13 clean closes in 38–52 ms. Original 358 files: 153 pass, 4 fail, 201 skipped. 985 gated/skipped tests not counted as passes.
- **F-03 / API-03 default:** MSP-16 opened Files at the correct route with no file text; Chrome reported ERR_NAME_NOT_RESOLVED for cdn.jsdelivr.net/npm/monaco-editor@0.55.1/min/vs/loader.js. Load near failure 11.21/9.68/10.42. Same page MSP-11 timed out on Artifacts and MSP-17 lacked outside-file text. All six unexpected browser errors came from these three cases. CRR-004 traced the blank viewer to a rejected load promise cached for the tab, an existing product defect (FU-008) (@monaco-editor/loader lib/es/loader/index.js:43–69,108); later HTTP availability does not prove a downstream cause. See logs/API-03-default.log:167–181 and shots/API-03-MSP-16-open.png.
- **F-04 / API-03 default:** MSP-83-1 expected Europe/Berlin reset time, observed null. Load near observation 37.95/29.39/21.17. mobile-turn-failure-cases.mjs:273–279 samples after a fixed second; TurnFailureSegment.vue:111–117 starts null until asynchronous readNodeRuntimes completes. CRR-004 confirmed a single-sample test race (FU-009); load alone is not the diagnosis.
- **F-03/04 recheck:** same production bundle, fresh Chrome, only the four IDs per Cases. Load 32.02/33.61/25.68. All four passed, no unexpected browser errors. No changed assertions. The diff from fea66302fa does not change the child close helper, update-notification tests, turn-failure consumer, its probe, or Monaco loader. CRR-004 found no shared setup regression. No second full run under Rule 9.

## Latest Authoritative Result

- **Pass — API-REV-002**, closing API-REV-001 for the supported installed-app scenarios, **96.71%**. All critical API-stage criteria proven as agreed. No new test execution or blanket whole-suite pass. CRR-004 (8599ea64ea) assigns the original failures to urgent follow-ups FU-006..009 in follow-ups.md. These remain open outside this ticket; F-01 still lacks a root cause. No release authorization.
- Evidence decisions requested 2026-12-13: DEC-007 (AC-008 stand-in, accepted live risk) and DEC-009 (load, serial broad execution and phone surface). No pending decision or user-only test. AC-010/011/013 are unproven here and remain delivery-owned.
- Next: **/code_reviewer**, proportional review of the four durable test paths listed above (Medium / High). No in-scope rework or new runs requested by CRR-004.
