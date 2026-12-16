# API/E2E execution coverage report — autobyteus-314

API-REV-001, Large / High, IR-001 CRR-001. E1 macOS temporary roots and allowlist.

## Cases

|Case|Outcome|Evidence|
|---|---|---|
| API-00 | Pass scoped | IR-001 IMP-01…15 per implementation-handoff.md Checks run, including IMP-03-server4.log 424, IMP-04-server5.log 81, IMP-05-web3.log 104, IMP-15-mr2.log 22. Unit/preview is not a live verdict. |
| API-01 D-10 | Pass preflight | API-01-live.log: pnpm test-vault status and anonymous counts from read-only availableAgentRuntimes through the real Studio composition. 31 models. One blocked: autobyteus kimi-k3, no balance left. |
| API-01 AC-021 | **Fail F-314-01** | API-01-live.log final lines. A new node reconfirmed the block twice. Sonnet 5.5 active; saved a Grok preference via Talk. Synthetic worker turn returned provider 429 but TURN_FAILED LLM_PROVIDER_ERROR error_kind null. Still zero proposals and zero requests after 45 seconds; persisted trace excerpt. Auto leg not reached. |
| API-02 AC-018 ASM-001 | Pass scoped | API-02-owner.log: two fresh Studio hosts, scripted AGY → Codex, with routing on and off. PID existed before save, gone after, metadata pending on same stored ID. Talk delivered a handover with the actual prior journal containing a unique preference. Settings-only edit retained ID, next turn high. Two changes before restore created fresh IDs and medium effort; no request logged for Talk. No active request here: cancellation follow-through belongs to API-03. |
| API-03 | Next Round | After AC-021 ruling: replace retired file oracles with live requests, states, revisions and outcomes; preserve real handover and app controls. Prove cancellation on change with a live pending request, drop on Continue, agent/Team/Org events vs read, reload, restart, migration and SDK cap. |
| API-04 | Next Round | After ruling: update delegation, AGY and paired-node fixtures and prove live blocks / node ownership, tools and removed task kind. |
| API-05 | Next Round | After ruling: connected Settings and paired client probes, multiple roots, event/no polling, EN/zh-CN, Decisions and See, picker. |
| API-06 | Pass focused; remainder Next Round | API-06-focused.log: catalog 3656 in 65 groups, 0 file diagnostics each. Full gates, demo and fresh macOS package await valid candidate (load 26–60, TESTING.md limit 20 for heavy runs); runner-only signing and non-host platforms Not Tested. |

## F-314-01 — AC-021 failure-origin review required

**Expected.** D-10 explicitly allows any model the live report says is blocked. With the target preference supplied via Talk and a usage-limit failure, classify the turn, call the active router, get one answered request with Grok and update the card; independently switch on auto-approve. The no-blocked-model exemption does not apply to the observed report.

**Actual.** See API-01-live.log: real Studio read at 17:18:47Z and again on the test host at 17:20:36Z and 17:20:48Z: only Kimi kimi-k3, native, “no balance left”. Router active Claude Sonnet 5.5 and usable native Grok grok-4.7. The Kimi 429 returned “insufficient balance, please recharge your account”. The failure trace and stream both have error_kind null; no classified failure, zero SWITCH_PROPOSAL_UPDATED and zero modelRoutingRequests after the 45 s allowance. There is no request to time out. Auto switch is **Not Proven**, not a second claimed failure. No failure attributed to Sonnet or the proposal UI.

**Preliminary classification: Design Impact / possible pre-existing prerequisite**, not a general request to change all HTTP 429s. At autobyteus-server-ts/src/run-events/detectors/usage-limit-detector.ts:18 the trigger requires error_kind usage_limit on the terminal ERROR or a late ERROR_CLASSIFIED. The native backend's autobyteus-stream-event-converter.ts:91 maps the error; this native case lacks a classification. LateUsageLimitClassification is installed by Claude, AGY and ACP, not native. API-06-focused.log records the wiring and unchanged backend + detector code against d3474a7b99. No base inference replay; evidence establishes the missing signal, not that 314 introduced it. Design-spec line 127 explicitly leaves classification alone; FU-001 excludes improving native usage reporting, but this model already has a live block. Request focused failure-origin review by code_reviewer; recommend solution_designer reconcile D-10 with the preserved boundary (prerequisite or explicit scope/evidence decision). Do not alter source, match provider text as policy or drop the assertion without adjudication.

## Acceptance-Criteria Proof — interim

- AC-021 UC-001 **Fail**, above. The live variant is specifically Kimi: a skipped future Kimi precondition alone cannot establish that no other model is blocked. Read all live facts again first.
- AC-018 UC-007,013 **ASM-001 proven** by API-02. Real stored owner hand-over, PID termination, settings-only edit, second pending save and no Talk records, both modes. Open-request cancellation covered at unit level in IMP-03; integrated assertion still planned.
- AC-008/024 UC-009/014: IMP-03 order, discard, retry and preservation; built startup check pending. AC-009–012,019,020,022,025 UC-001–003/008/010–012/015: IMP-03/04/15 scope and matched limits, fallback, inheritance, no task kind and no facts off; final E2E **Not Proven**.
- AC-013–017/023 UC-001–006: IMP-03/05/09 scoped sessions, status and request UI; live page and peer mapping **Not Proven**. AC-026–029 UC-016/017: IMP-03/05/09/10/11 unit, transport contract and renderer preview only; built event and connected surfaces **Not Proven**. Not using preview as proof of integration.

## Confidence and disposition

Broader validation **Required, partial**. Source tests alone cannot establish a provider's failure classification or the real owner process and journal. The live host and controlled CLI nodes resolved both questions; connected clients and release-like build outstanding.

| Category | Repository | Broader | Evidence / remaining |
|---|---:|---:|---|
| Requirements | 50% | 50% | Planned integrated criteria outstanding, live classification now disproved. |
| Changed boundary | 75% | 75% | Real owner and stream; event and paired paths pending. |
| Cross-boundary integration | 75% | 75% | Real provider refusal, no ensuing router request. |
| Environment and identity | 75% | 95% | Vault only, independent roots and CLI PIDs. No real device claim. |
| Recovery | 75% | 75% | Rapid replacement and restart units; integrated cancellation and restart pending. |
| User surfaces | 75% | 75% | IMP-09 previews, not live pairing. |
| Durable regressions | 75% | 75% | New tests capture this defect and ASM-001; retired fixture work remains. |

**Fail 71.4% → 74.3%** (500 → 520 over 7), Large / High, API-REV-001. Tests 9ed50d9f91, autobyteus-server-ts/tests/e2e/model-routing/{blocked-router-live,stored-router-launch}.e2e.test.ts. Retain the early red case for adjudication. Next round recheck F-314-01 first against the reviewed decision, then API-03–06. No passing-test review yet. Both owned test host types stopped, roots removed. No user DB or personal app used, no inherited provider keys, no merge or release.

## API-REV-002 — SR-014, D-25, D-26

CRR-002 adjudicated F-314-01 as a **Requirement Gap**, resolved by D-25. This supersedes the first-round failure and preliminary classification above. No production changes. API-REV-001 status remains historical. Current E2 (2026-12-16): same machine, gates, isolated directories and allowlist as API-01-live.log; new data per suite. Actual built Studio local subprocesses, loopback HTTP/GraphQL/WS and tool calls; only provider CLIs and LM Studio inference simulated unless explicitly live. No keys needed for simulation. Chrome headless, desktop Nuxt dev against loopback, own node pairing; production /mobile in phone viewport still planned. Fresh only: separate no-local clone, frozen pnpm store, single worker/low priority. D-26: full ARM packaging, bundled Prisma and terminal verification remain a **pre-merge** gate. Signing, notarization and other operating systems Not Tested (runner only).

### Cases (current)

|Case|Outcome|Steps, proof and limits|
|---|---|---|
| API-01 / D-25 | **Not Tested** | Original API-01-live.log retained for FU-004, not a 314 failure. API-01-D25.log: repeat only the gated read script from that file at 17:29 UTC: 31 models, only native kimi-k3 blocked, none on classified runtimes. No prompt or forced exhaustion on recheck. Gated regression now filters the supported runtimes before sending anything. No live Grok switch claim. |
| API-02 | Pass | Reuse API-02-owner.log from round one, source unaffected. New launch with and without routing; proof of actual CLI stop and usable journal at first restored Talk, settings + rapid changes. |
| API-03 / ul1, ul2, peer1, tfc1 | Pass | API-03-studio.log: 4 + 15 + 2 + 1 passes with exact filters. Seed old files before first boot, verify removal and no recreated logs. Automatic, manual with two sockets and one request, unavailable router, no fallback, explicit routing off, blocked default and inherited model, AGY late classification, peer ownership, Team and Org direct unit, SDK switch, restart while asking, notice replay and continuation. |
| API-03 / ul3 | 8 pass; two test corrections | API-03-studio.log: delegated members from agent/Org (both ordinary and limit), early Continue and Stop. Two cancellations correctly recorded but card oracle wrongly expected failure. Design Contract F, line 293: only failed codes. Check null on card but require both cancellation codes in records. |
| API-04 / mr2–5 | Pass | API-04-starts.log: MR-01…09 and MR-778 across selections, no duplicate credit. Routing off, two choices in one record, burst, correction, timeouts, current-vs-fresh Talk identity, live-block override, failed request status and recovery, tools. MR-07 receives a new routing request before checking the fresh run. |
| API-04 / rc2 | Pass | Same log RC-03/40/771I paired real servers. After preparing missing Brief Studio fixture verified both peer requests by ID on beta alone. Healthy live read after failure shows neither blocked nor exhausted, explicit choice works. |
| API-06 / clean install | Pass | 2c2608a91a no-local clone, frozen install, both metadata guards and independent builds of three contract packages; no tracked drift. API-06-fresh.log. |
| API-06 / types | Pass | API-06-fresh.log: server and web both clean of production errors; test diagnostics identical to baselines (848 and 85). Capped settings; later c9fb71d829 changes only browser fixtures and the UL-33 diagnostic/test, not product or build inputs. Focused UL TypeScript check found 0 diagnostics; node --check on all three updated .mjs files passed. |
| API-03 / ul4,5,6 | **Fail F-314-02** | API-03-router-failure.log: UL-28/29 pass on corrected oracle. UL-33 fails 3/3 including alone on delayed HTTP 400. Compare the same native router turn, row, ready event, read and lastFailedRequest in ul6. |
| API-05 / mrd1 | Partial 7/9 | API-05-connected.log: MRD-01/03/04/05/06/07/08 pass on paired nodes. Configuration, Talk, live-block precedence, request display, EN and zh-CN, peer copies, internal mention exclusion, no browser error. MRD-02 passed filters, cursor and See before navigation timeout coincident with Vite reload. MRD-09 invalid setup tried saving an absent model; correctly refused. Prewarm conversation and first save a valid model then remove it on restart, respectively, in c9fb71d829. Changes not yet executed. Neither counted as passing. |
| API-06 / focused | Pass | check:test-catalog 3656 files / 65 groups / 718 folder lines. Narrow checks above, range secret scan through c9fb71d829 clean. API-06-fresh.log. |
| API-06 / packaging | **Pending D-26** | 1-min load 38.87 at 17:51 UTC >20. Fresh pnpm build:electron:mac -- --arm64, Verify bundled Prisma and Verify packaged terminal runtime not tested yet; required before merge. No risk accepted. Do not copy to another host. |

### F-314-02 — a provider error is called silence

**Fail**, preliminary Local Fix (implementation engineer), recommend implementation engineer after code reviewer adjudication. AC-014, AC-017 and AC-026, UC-001/006/016, Contracts B/F. Not F-314-01: here the worker's usage limit *is classified*, the request reaches the router, and it is **the router's own provider** which rejects its request. No real credentials or paid inference.

Repro on IR-001 with tests c9fb71d829 (see API-03-router-failure.log; private mktemp D with empty home and tmp subdirectories; Studio dist built):

    env -i PATH="$PATH" HOME="$D/home" USER="$USER" TMPDIR="$D/tmp" LANG=en_US.UTF-8 RUN_USAGE_LIMIT_SWITCH_E2E=1 nice -n 15 pnpm -C autobyteus-server-ts exec vitest run tests/e2e/run-events/usage-limit-switch-built-server.e2e.test.ts --no-watch --maxWorkers=1 -t 'UL-33 '

Seed history, enable routing without auto-approval, switch the scripted Codex worker to a limit. Through the actual Studio AutoByteus runtime return HTTP 400 from the local LM Studio fixture after 1.5 s. Read router history through agentRunHistoryPage and compare the worker WS event with the failed-turn read, newest request and status.

- Expected: one failed request, TURN_FAILED with short provider detail; current launch lastFailedRequest and card agree, preserving history as the fallback.
- Observed: router turn_0001 shows TURN_FAILED (LLM_PROVIDER_ERROR, “400 Scripted router model refusal”) then TURN_COMPLETED. Request rq_338cbe96 has NO_ANSWER, null detail. Revision 2 ready event, independent READY read and lastFailedRequest repeat the wrong reason. The history pick and single record are correct. Both instant and delayed refusals reproduce. AGY MR-09 handles a failed CLI turn; no claim that all providers lose it.
- Trace to investigate, not a proven internal cause: model-router.ts:95–97,319–344 consumes lifecycle facts, with completed mapping to NO_ANSWER and failed to TURN_FAILED. agent-run-input-lifecycle.ts:19–53 handles TURN_COMPLETED and terminal/global ERROR, not TURN_FAILED directly. Compare the separate agent-turn-failures.ts processor. These lifecycle files did not change from d3474a7b99. No before/after claim for the new request API. Please distinguish a missed terminal signal from a design gap; protect genuine completed-without-proposal, interrupted and late/cancelled outcomes.

### Acceptance-Criteria Proof (current, supersedes API-REV-001)

|AC|Verdict|Cases and evidence in evidence/|
|---|---|---|
|008,024|Pass|API-03-studio.log startup fixture: old logs discarded without removing request data or recreating logs. IMP-03-server4.log for migration retry and units.|
|009–012,019,020,022|Pass at required unit/controlled boundaries|IMP-03-server4.log and IMP-04-server5.log service, filter, live scope, all blocked and resolver checks; API-03-studio.log UL-05…13 and ULP, API-04-starts.log RC-40/771I for local and peer live facts, no remembered exhaustion, routing-off and usable fallback. No real exhausted account claimed.|
|013,015|Pass|API-03-studio.log UL-03/17 (one answered request, automatic or manual, no switch log); API-04-starts.log MR-02 (one request with both choices).|
|014,017,026|**Fail**|F-314-02, API-03-router-failure.log ul6. Also positive UL-28/29 cancel, API-04-starts.log MR-09, API-05-connected.log MRD-01/03/06. Cannot establish accurate failure words on the card when backend loses detail.|
|016,023|Partial|IMP-05-web3.log, API-05-connected.log MRD-01…06; see mrd1 limitations. Full connected proof Not Proven until rerun.|
|018|Pass|API-02-owner.log ASM-001; process, stored ID, pending and handover proved on isolated runtimes, not paid Claude inference.|
|021|**Not Tested D-25**|API-01-D25.log no blocked classified source. Earlier API-01-live.log retained for FU-004. No user action requested.|
|025|Pass at unit and tool boundary|IMP-05-web3.log and API-04-starts.log MR-02, no task kind in new proposal or launch contract. MRD-04/05 in API-05-connected.log for source rendering.|
|027|Partial|API-03-studio.log UL-17 two sockets, IMP-05-web3.log revision handling. Reload and second browser screen Not Proven.|
|028|Pass|API-03-studio.log UL-21: two restarts, fresh history pick and continue.|
|029|Partial|API-03-studio.log UL-30 SDK pick with settings; wait cap in UL-19 not rerun on this state owner.|

### Remaining cases and disposition

**Next Round** after reviewed F-314-02 decision: rebuild if source changed, run UL-33 first; regression for failure vs no-answer/cancel and AGY. Finish API-03 UL-14/19/22 (wall-clock gate for app wait), optional UL-25/26 long windows; API-04 RC-03/41/771B (delayed peer and manual card). API-05 rerun MRD-02/09 with full probe, run production phone bundle plus desktop connected proposal/crew and MSP-771-1: Team/Org, second screen, reload, edit, no polling, including the corrected failed card. API-06 isolated iOS demo --build, final gates and D-26 packaging subject to load; if not safe at handoff, delivery must run it before merge. No waiting loop. No emulator or physical device. No passing-test review yet.

Broader validation **Required, partial**. Built hosts and connected Chrome exposed differences that units cannot establish. Tests 2c2608a91a and c9fb71d829, changed paths per git diff --name-only c8ed66cf2b..c9fb71d829 (11 test/fixture files); earlier API-02 reused. Test jobs exited; browser, cloned tree and synthetic artifacts isolated in private scratch for follow-up. No product edits, merge or release.

|Category|Repository|Broader|Reason|
|---|---:|---:|---|
|Requirements|75%|75%|Most criteria exercised, three affected by native failure.|
|Changed boundary|75%|75%|Request, status and event agree but lose the actual error.|
|Cross-boundary integration|75%|75%|Real paired nodes; app wait and clients remain.|
|Environment and identity|90%|95%|Frozen install and fresh contracts, test vault isolation and actual paired browser identities. Packaging outstanding.|
|Recovery|90%|90%|Real stop, cancellation, restore, restart; long queued turns outstanding.|
|User surfaces|75%|75%|Connected desktop partial, phone not run.|
|Durable regressions|90%|90%|Repro red, actual history retained; remaining fixture reruns needed.|

**Fail 81.4% → 82.1%** (570 → 575 over 7). Confidence is evidence coverage, not a pass rate or release approval.

## API-REV-003 — IR-002, SR-015

Large / High. CRR-003 adjudicated F-314-02 Design Impact, superseding the previous preliminary classification. ARCH-REV-003, deeecc976c, CRR-004 handoff 01b24e3bd9. Reuse API-REV-002 outside the failure path and new connected checks, and IMP-16…21 (including before-fix red and 228 green, prepared type gates and regenerated presentation contract). E3: same Mac and private allowlist as API-REV-002. Single scoped worker per run. Studio rebuilt; actual Chrome desktop and production /mobile in an independent touch viewport, loopback pairing; no external phone. Scripted AGY/Codex/LM Studio, no account costs. Synthetic data only.

### Cases (API-REV-003)

|Case|Outcome|Evidence under evidence/|
|---|---|---|
|API-03 / ul7|**Pass F-314-02 resolved**|API-03-recheck.log: rebuild, then UL-33 first unchanged. Same provider 400 no longer called silence.|
|API-03 / ul8|3 pass, UL-19 investigate|API-03-recheck.log: UL-33 repeated with stored trace; request, status, event and read preserve TURN_FAILED and “400 Scripted router model refusal”. UL-14 deadline and UL-22 three concurrent failures pass. UL-19 got fallback instead of proposal after prior refusal; diagnostic below.|
|API-05 / sw1, sw2|**Fail**|API-05-cards.log: production phone build, exact probe command, selectors and cleanup. Standalone after reload, untouched vs edited pickers, single phone continuation, failed router and Org pass functional assertions. Team receives the answer but violates one-read rule. Console also reports missing suggestion icon on both clients. sw2 adds per-turn receipts, desktop first.|
|API-06 / icons|**Fail**|API-06-icons.log: independent bundle check and existing focused buildIconBundle.spec.ts fail.|
| API-05 / mrd2, mrd3 | **Fail** | API-05-decisions.log: 8 functional passes each including 47 IDs ordered, 8 filtered, conversation navigation, launch clearing and absent ALT after reboot. mrd2 MRD-07 caught permission failure on about:blank from probe initialization; 1c1928b67b limits initialization to the frontend. mrd3 MRD-07 now observes the missing cancelled icon (added icon console check f62fbeabab). |
| API-03 / ul9, ul10 | Fixture; rerun Not Proven | API-03-recheck.log: temporary trace shows two consecutive requests in one user message after refusal. The scripted answer used the first, already closed ID. 3b759c0392 takes the latest ID and agent together. The Mac restarted before I collected ul10; the temporary receipt is gone. No pass claimed. |
| API-06 / light gates | Pass scoped | node --check for both altered browser probes and check:test-catalog (3656 files, 65 groups) passed. IMP-18/19 cover IR-002, not the later UL fixture. |

### F-314-03 — missing local icons

**Fail**, preliminary Local Fix (implementation engineer), AC-016/REQ-013 (ui-brief.md:51, cancelled request), AC-026/REQ-022 (ready suggestion), project browser error gate. The Decisions list should render the cancelled symbol, and the card's ready suggestion should render without icon errors. API-05-decisions.log mrd3 captures `heroicons:minus-circle-solid` on desktop; API-05-cards.log sw1 and sw2 capture `heroicons:sparkles-solid` on **both** clients. These are not Vite cold-load messages. Their new uses are in ModelRoutingRequestRow.vue:62 and TurnFailureRouterLine.vue:4. The plugin registers only tracked local assets (01.localIcons.client.ts) without network fallback. The committed bundle did not change from d3474a7b99. API-06-icons.log: `pnpm -C autobyteus-web icons:check` exits 1. The repository buildIconBundle.spec.ts names exactly these two missing keys. Recommend bringing the tracked bundle up to date using the project's generator. No production files modified here.

### F-314-04 — same Team card reads again

**Fail**, preliminary Local Fix (implementation engineer), AC-026/027, REQ-022, DS-009. The answer does arrive and the picker selects the right model. This is **not proof of a periodic poll**. It violates the separate one-read rule on the late screen.

- Repro with fresh built Studio and `pnpm -C autobyteus-web build:mobile-web` then `node autobyteus-web/tests/e2e/agent-runs/turn-failure-desktop-probe.mjs --settings=proposal --output-dir=<new-path>` in the clean environment described above. A real paired phone viewport triggers the scripted AGY quota on an active Team member. Hold the provider. Open a second desktop screen while it says choosing. The desktop has read its initial snapshot. Release the answer, wait for the displayed reason, then open the picker.
- Expected: one snapshot when opening late, then the proposal event suffices. API-05-cards.log sw1 and sw2 both show an extra read on each screen after release. sw2 correlates by identical root, member ID and turn: desktop first at −367 ms, another at +85 ms; phone at −2237, −1571 and +83 ms. WS frames observed at +86/+84 ms. The duplicate already happened **before** the picker opened (`beforePicker` vs `before`). Observer timestamps describe proximity only, not precise JS scheduling. Org comparator: one read per client; both get proposal by event.
- Investigate TurnFailureSegment.vue:154–161 watching the computed root object, activeContextStore.ts:235–245 producing objects, and Team view updates/remounts. The trace proves the requests, not which internal invalidation triggers them. Preserve the genuine reads on changed root, member, turn or reload, and revision protection.

### Acceptance-Criteria Proof (API-REV-003, latest)

|AC|Verdict|Case and supporting evidence|
|---|---|---|
|008–013,015,018–020,022,024,025,028|Pass at prior stated boundaries|Carry API-REV-002 Acceptance-Criteria Proof and its named evidence. No changed rule on these paths. IR-002 router success/settlement unit regressions IMP-17-r2green.log.|
|014,017|Pass at reproduced boundary|API-03-recheck.log UL-33 x3; exact code, detail, record and status in ul8; UL-14 54.7 s to recorded timeout, UL-22 three deadlines at 55 s. IMP-17 plus prior MR-09; real AGY/disable/replacement regression reruns still planned.|
|016|**Fail presentation**, data pass|API-05-decisions.log MRD-02/06/07/09, API-06-icons.log F-314-03.|
|021|Not Tested D-25|API-01-D25.log no blocked classified runtime.|
|023|Pass|API-05-decisions.log MRD-03 three tabs, no Overview; reused IMP-05.|
|026,027|**Fail**|API-05-cards.log F-314-03/04. Standalone after reload, untouched vs edited pickers (low vs high), single phone continuation and Org pass. Failed router case shows the short words with history, event, no new read and TURN_FAILED; native error detail established independently in API-03-recheck.log.|
|029|Not Proven in full|Earlier UL-30 SDK pass; UL-19 cap and full sequence unverified after the fixture change.|

**Next Round** after reviewed correction: recheck F-314-03/04 first (icons:check, buildIconBundle, freshly built mobile, paired proposal probe, Decisions probe). Finish UL-33 → UL-19 with RUN_ROUTING_WINDOW_E2E=1 and focused diagnostics on 3b759c0392, cancellation/replace and AGY MR-02/03/09; optional UL-25/26 long windows; RC-03/40/41/771B, crew and MSP-771-1; isolated iOS demo --build and final gates. Packaging Pending D-26 on corrected source; load 266.63 at 18:40 UTC following restart, no safe packaging run. Must use fresh no-local clone, frozen install and ARM64 build plus bundled Prisma and terminal verification before merge; delivery runs this if still unsafe at successful handoff. No waiver. Signing, notarization and other OS Not Tested.

Broader **Required, partial**. Both findings came from connected Chrome: repository types did not prove the local assets or read count. Cleanup receipts in API-05-cards.log and API-05-decisions.log. Moved generated mobile output out and restored the pre-existing desktop dist. Mac reboot removed scratch including prior clean clone and ul10 receipt; process check after restart found no remaining probe. No merge or release.

|Category|Repository|Broader|Basis|
|---|---:|---:|---|
|Requirements|75%|75%|Error fix proved; icons and Team read fail.|
|Changed boundary|75%|75%|Current launch and trigger proved, Team update unresolved.|
|Cross-boundary integration|90%|90%|Real paired provider, status, UI and two-screen traces; SDK cap remains.|
|Environment and identity|90%|95%|Actual paired clients and isolated nodes, not a physical phone; packaging outstanding.|
|Recovery|90%|90%|HTTP 400, queue and expiry, restart; additional regressions planned.|
|User surfaces|75%|75%|Real rendering errors; both clients receive the proposal.|
|Durable regressions|90%|90%|Tracking same-turn reads and console errors, UL fixture rerun outstanding.|

**Fail 83.6% → 84.3%** (585 → 590 over 7). Focused failure-origin review requested, not passing-test review.

### Project document update for delivery — CRR-005

F-314-03 and F-314-04 are implementation-owned Local Fixes. To catch missing icons at the implementation stage, standalone commit a4d8cdb826 adds the **Web icons** gate beside Web guards in TESTING.md. When Iconify names are added, renamed or removed, run `pnpm -C autobyteus-web icons:check`; regenerate a stale local bundle with `pnpm -C autobyteus-web icons:build`, recheck and commit it. The failure before correction is in API-06-icons.log. This documentation change does not change the round result; the next reviewed fix still needs the checks.
