# API/E2E execution coverage report · autobyteus-98 Round 2

## Round and route

**API-REV-002 · Pass for Round 2, 96.9%** · 2026-12-12. IR-001, after failure-origin review CRR-002 (56e95861e6). api-e2e-coverage-investigation.md (plan and upstream references), api-e2e-test-progress.md (UTC), api-e2e-revision-record.md (result history). Previous result API-REV-001 Fail. No base merge. Only review documents changed; all original cases and controls reused without reruns. **Small / Low**, direct low-risk route with user-requested ARCH-REV-001 and CRR-001 (both Pass; latter received during API-04, records only). Successful output → Delivery. Proportional test-code review **Not Required — direct low-risk route**.
Evidence: /home/autobyteus/workspace/.codex/worktrees/module-dependency-r2-apollo/tickets/in-progress/module-dependency-r2-apollo/evidence
Commands from the assigned worktree root. Reused rows inherit commands, environments, files and look-for lines from implementation-handoff.md by IMP ID.

## Tested builds and environments

| Env | Commit | Platform and runtime | Setup |
| --- | --- | --- | --- |
| L | 5b6140ea87919b6484be28c891d0d5e8093b157a | Linux arm64, Node 22.23.5 | Product/test f625bc712c. Frozen dependency tree prepared in IMP-00. |

## Cases

| ID | UC / REQ / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | 001/001/001 | Reused structural checks | IMP-01–03/11; inspect diff origin/personal...HEAD | — | Pass | — | — | git diff --name-only f625bc712c HEAD outside tickets empty. Reader reaches only leaf (134 incl. types, 131 value → 1 each); 84 direct readers. Single literal and optional type; no auto-import, sideways access or plugin re-export. |
| API-02 | 002–004/002–003/002–003 | Reused repository checks | IMP-04,05c/d,06–10,16 | — | Pass | — | — | No change outside tickets since f625bc712c or isolated 5c8a14e97e. Both typechecks at baseline after local SDK build (FU-001). IMP-16 7028 pass, 3 skipped (packaging, isolated-launch marker, gated network pairing); includes real getter 6-test spec and Projects 13+11. FU-002: disallow IMP-13 or initial focus alone. |
| API-03 | 001/001/001 | Committed imports | pnpm check:module-cycles --ticket | L | Pass | API-03-ticket.log | new reciprocal folder pairs: 0; three gone plugins ↔ utils, review: no finding | Ticket mode. Target origin/personal = base ef4ec629c4, candidate 5b6140ea87. Web 12/73/82 → 11/72/81. No warnings. Strict integrated comparison still required at Delivery. |

## Post-repository confidence and broader decision

| Category | Repository | Risk and additional proof sought |
| --- | --- | --- |
| Requirements/acceptance | 82% | API-01–03 prove structure and app contract but not AC-003 startup. |
| Changed-boundary directness | 94% | Registration/getter real, not framework selection. Test both actual entry points. |
| Cross-boundary integration | 68% | Mock fetch/selector and store doubles. Need working data from a real node. |
| Environment and identity | 75% | Correct isolated suite but no pair or separate authenticated desktop. |
| Failure, lifecycle and recovery | 92% | Exact diagnostic and refusal controls; need startup and phone restore. |
| User surface | 56% | No real desktop or production phone DOM yet. |
| Durable coverage | 93% | Actual-reader controls and durable browser cases exist; confirm latter execute successfully. |

Post-repository mean 80.0% (560/7). **Required: Browser**. Run the entire mobile-shell probe on current test-owned stack after isolated server and production phone builds. MSP-01 equality across fresh desktop and reloaded paired phone tests app discovery, selection and real data. Inspect request windows, errors and cleanup. No shell changes; browser cannot prove Electron.

### Broader environments and cases

ISO: L at 5f9e412de4 (only review records added) under env -i, private HOME and TMPDIR; unshare --user --map-root-user --net with private lo up; require changed namespace ID, only lo UP, no external routes. Corepack offline, telemetry disabled. Commands executed inside ISO. See API-04 for tools. Probe chooses ports and removes owned roots. Desktop 1440×1000 en-US UTC with test owner attachment; phone 390×844 with paired session only. API-06 uses the worktree outside the test stack.

| ID | UC / REQ / AC | Surface | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-04 | 002–003/003/003 | Current builds | ISO pnpm -C autobyteus-server-ts build; ISO pnpm -C autobyteus-web build:mobile-web | ISO | Pass | API-04-build.log | bootstrap smoke passed; The /mobile build holds no demo code. | Preflight stopped before commands on DOWN kernel tunnel names; verified distinct namespace, only lo active, no other addresses or external routes. Root/web pnpm 10.28.2/10.28.1; Chromium 156.0.8078.129, FFmpeg 9.0.2 (imageio binary on private PATH). |
| API-05 | 002–004/002–003/002–003 | Whole browser attempt | ISO pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=/tmp/api98r2/whole | ISO | Not Tested | API-05-incomplete.log, API-05-desktop.png, API-05-phone.png | MSP-01: 8 matching IDs, Show older (3); both Delivery Team and Delivery Org. MSP-15 null and 6. | Interrupted exit 143 at MSP-102; no cause or final verdict inferred. 22 completed passes, two explicit failures below. Stopped remaining owned frontend, checked namespace empty and isolated old TMPDIR. |
| API-05 (08,16) | 003/003/003 collateral | Text previews in above run | Mobile Artifacts on Team lead; tap conversation text-file link | ISO | Fail | API-05-offline.log, API-05-offline-500.png | ERR_INTERNET_DISCONNECTED for Monaco loader; page errors, Error 500 and two locator timeouts | **Out of scope: FU-003, CRR-002 F-1** (existing product CDN dependency). Same components, probe and lock as base. Targeted control in replacement whole run below. |
| API-05b | 002–004/002–003/002–003 | Whole production phone and desktop probe with static CDN fixture | ISO env NODE_OPTIONS=--require=/tmp/api98r2/cdn.cjs pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=/tmp/api98r2/API-05b | ISO, b4219262a3 (FU-003 record only since API-05) | Fail | API-05b-fixture.log, API-05b-whole.log, API-05b-history.log, API-05b-781.log, API-05b-781-page.png | MSP-01, MSP-15, MSP-08, MSP-16 Pass. MSP-781-7 Fail: AC-003 every WebSocket of the phone closed (the page's and the feed) | 148/149 passed. **MSP-781-7 out of scope: FU-004, CRR-002 F-2** (stale socket attribution). No unknown browser errors. The last failing assertion is the separate applications probe's own AC-003. |
| API-05c | 003/003/003 collateral | Current-frame application control | ISO pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=/tmp/api98r2/API-05c --cases=MSP-781-7 | ISO, b4219262a3, no preload | Pass | API-05c-781.log | MSP-781-7 echo with actual closedAt; stillOpen empty, 4403, 403, sessionLeft false after Check | No prior app frame or recorded sockets; all four close events 1 ms relative to removal response. This does not erase the failed whole assertion. |
| API-06 | all | Evidence hygiene | PATH=/root/.local/bin:$PATH scripts/check_secrets.sh origin/personal..HEAD | Linux, 48f774d5d9 | Pass | API-06-secret-gate.log | 14 commit(s); PASS (no secrets found) | Includes all probe evidence. |

## Acceptance-Criteria Proof

This table is for the Round 2 requirements. The mobile cases have their own unrelated AC numbering.

| Critical criterion | Result | Cases and evidence to inspect |
| --- | --- | --- |
| AC-001 (Yes) | Proven at ticket stage | API-01, API-03. IMP-01-before.log → IMP-02-after.log: unchanged 84 consumers; "other files reachable 1 plugin false" on both views. IMP-11-scope.log: key literal and augmentation only in utils/apollo/clientBinding.ts; getter and installer converge there. API-03-ticket.log: exact removed identities, zero added, no review items. Not a claim of a merged tree; strict check at Delivery. |
| AC-002 (Yes) | Proven | API-02. IMP-16-nuxt.log: plugins/__tests__/apollo.client.spec.ts 6 tests. Lines 23–45 use vi.importActual on the actual getter despite setup/websocket.ts, real registration and distinct client objects, A → A → B → A identity assertions and precise error on a fresh unbound app. IMP-04-web.log: zero production errors. API-05/05b complement the mocked app selector with normal Nuxt startup. |
| AC-003 (Yes) | Proven for the changed and preserved paths | API-02,04,05,05b. API-05b-history.log between MSP-01 start and pass: ListWorkspaceRunHistory and ListCollaborationRootHistory returned 200 in **both** contexts. After readiness, stores/runHistoryLoadActions.ts:83–92,115–126,157–166 uses one getApolloClient() for these network-only queries. Desktop DOM and paired production /mobile reload: same eight ordered IDs, including generated delivery team and org, newest five and Show older (3) → Show fewer. Same outcome without fixture in API-05-incomplete.log. MSP-15 observes null/6 history windows. IMP-16 includes Projects list/create/cache/error/rebind controls (13) and project runs (11). Apollo spec:47–110 switches URL on one client; GraphQL and network errors reach the UI; remote INVALID triggers recheck, REQUIRED does not, approved connection text for both; embedded and browser/phone distinct. Diff excludes consumers and policies: per-operation auth link still reads current headers, link order, cache defaults and refusal logic intact. |

No unmet in-scope criteria, accepted-unverified risks, user-only parts or evidence decisions. CRR-002 confirms both unrelated failures are follow-ups, not prerequisites; the whole-run exit remains recorded.

## Failure analysis · API-REV-001 and CRR-002 disposition

1. **API-05 / FU-003.** Expected an artifact and text preview. In private networking the browser could not load jsDelivr's Monaco loader. FileViewer uses MonacoEditor.vue (awaited init at :123 and :277); the probe saw a page error on both cases and Error 500 in MSP-16. API-05b supplied static editor assets matching the loader's 0.55.1 URL, without changing application code or assertions. Both cases rendered content (API-05b-history.log: artifacts direct 1, text true; opened viewer 1, text true). Different from a blind retry: captured failed request, unchanged code and lock against base, actual loader and editor served locally, same isolated network constraint and verified visible result. No assurance of offline editor availability without that fixture.
2. **API-05b / FU-004.** Expected the phone's current echo socket and others to close after owner removal. mobile-applications-781-cases.mjs:253–255 records sockets across the module. Lines 668–681 suppress the current echo timeout, then select the latest per redacted path over all cases, even if an old frame never reported close. Measured in API-05b-781.log: the **only** echo is from MSP-781-2. MSP-781-5 then restarts the server twice and records a new page. No echo was logged from -7; after removal the page still says ready. Thus the sole reported still-open echo belongs to a prior frame/server, not a measured live socket from -7. Why the click did not yield a fresh echo is not established. The other three current closes measured 12–13 ms, old access returned 403, Check cleared the session. API-05c-781.log: with a fresh current-case socket in the unmodified isolated probe, four closes at 1 ms, code 4403 and 403; not proof of the previous sequence. No surviving access established. The intermediate wait for Check is also documented in the earlier applications-on-phone FU-781-06.
3. **Independent disposition (CRR-002).** Pre-existing product dependency (F-1, FU-003) and probe bookkeeping fault (F-2, FU-004), both outside this ticket. No review gap, source correction, test correction or rerun required here. CRR-001 stands. Both already reported by Solution Designer. No fresh base run claimed.

## Final confidence (Round 2 scope)

| Category | Final | Support, limit and potential improvement |
| --- | --- | --- |
| Requirement and acceptance-criteria proof | 98% | All three rows above. Integrated identity check remains a Delivery gate. |
| Changed-boundary execution directness | 99% | API-01/02/03 and real selector in API-05/05b. Additional app contexts could broaden sampling. |
| Cross-boundary integration realism | 97% | Browser, API, local nodes, scripted inference, real history responses. Physical device could extend platform coverage. |
| Environment, identity and fixture fidelity | 96% | Actual production phone build, owner and phone identities. Static editor served locally in 05b; test offline assets independently under FU-003. |
| Failure, lifecycle and recovery | 96% | Actual unbound and simulated refusal paths plus phone reload. Phone removal regression coverage needs reliable current-frame attribution per FU-004. |
| User surface | 97% | Real Chromium DOM and network outcomes on both surfaces. No native shell assertion; extra engines could extend confidence. |
| Durable regressions | 95% | Focused reader checks and real browser test remain useful. Remove dependency on public assets and stale frame observations separately. |

Arithmetic mean 678/7 = **96.9%** scoped confidence. No category below 90%; meets 95% by score, not a waiver of red cases. Post-repository scores and Required browser decision above.

## Scope, methods and cleanup

- Native Electron shell, releases, physical phones and paid inference are outside the changed boundary. No user instance targeted or touched by these runs. No new persisted data contract, migration, fallback, dual reader, legacy branch or compatibility-only test.
- No API/E2E-owned durable test changes. IR-001 updated autobyteus-web/plugins/__tests__/apollo.client.spec.ts (API-02); no removals. Store tests use getter doubles, focused controls replace fetch/current app/window, and the desktop probe carries the launch owner credential instead of Electron. Phone pairing, application data and queries real against test-owned nodes; LAN name mapped to private loopback. Agents use scripted AGY/recorded ACP. Live MSP-98,106,107 intentionally gated off. No actual provider secrets.
- Deviations: API-05 interrupted; replaced in full by API-05b with a test-only static dependency. The temporary preload handled only pinned Monaco CDN paths and observed two history operation names and status codes. See API-05b-fixture.log for setup. No GraphQL, WebSocket, client or DOM substitution. API-05c stock focused control. SR-004 respected throughout.
- API-05b/c receipts: frontend exited, zero servers left, root removed, applications browser closed. Verified empty network namespaces after runs. API-05 orphaned frontend group terminated only after checking namespace and cwd. All private profiles, temp roots, copies of tooling, downloaded editor package, preload and diagnostics removed. Normal ignored build outputs left in assigned worktree; existing SDK outputs not staged. Full logs and probe outputs in private /tmp/api98r2/{server.log,mobile.log,whole,whole.log,API-05b,API-05b.log,API-05c,API-05c.log}; portable excerpts in evidence/.
- Delivery must still check on the integrated commit with pnpm check:module-cycles against freshly fetched origin/personal. No authorization to push, merge, dispatch or release inferred. Same Task remains open.

## Latest authoritative result

API-REV-002 **Pass** for AC-001–003. Broader validation Required and executed. The aggregate probe remains 148/149 with the out-of-scope failure noted, not a clean suite. All in-scope criteria directly proven; no material residual risk for the scoped change. No user-only check, accepted unverified risk or missing evidence. Route to /delivery_engineer. Strict integrated comparison outstanding at Delivery; no permission inferred for remote actions.
