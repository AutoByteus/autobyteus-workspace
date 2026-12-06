# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 4, targeted re-review of the CRR-003 Local Fix). Round 3 was the `API/E2E Failure-Origin Review`, and rounds 1 and 2 were `Implementation Review`. Their results below stand except where later rounds update them.
- Requirements Doc Reviewed As Context: `requirements-doc.md` at SR-006 (REQ-001 … REQ-011, AC-001 … AC-020)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (P-1, P-7, P-9, as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-001 … SR-006)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006 (D-1 … D-6)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001); project `DESIGN.md` (rules 9, 11, 13)
- Relevant Solution Revision IDs: SR-003, SR-004, SR-005, SR-006
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-005, Pass; notes N-1 … N-4, R-7, Behavior note; MP-001 … MP-004)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002 … ARCH-REV-005
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-005; includes its "CRR-001 Local Fix resolution" section)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001 … IR-005
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `Targeted Delta Review`. The IR-006 delta is only `tailscale-serve-status.ts` (+10 lines), its unit test, and one doc paragraph, all within CRR-003's required fix. No other production file changed (`git status`), so the other checks and scores carry forward. Round 3 was failure-origin; round 2 was a `Targeted Delta Review`
- Review Scope Evidence (round >1): the IR-005 delta touches only the files of CR-001 … CR-003: `phoneAccessStore.spec.ts`, `PhonesPanel.spec.ts`, `autobyteus-web/docs/remote_access.md` and `implementation-handoff.md`. No production file changed: every production source file's mtime predates the CRR-001 report, and the `phoneAccessStore.ts` diff stat is unchanged (+164). Unaffected checks and scores carry forward from round 1.
- Trigger: `/implementation_engineer` handoff, IR-005 (the CRR-001 Local Fix)
- Prior Review Round Reviewed: round 2 (CRR-002, Pass)
- Latest Authoritative Round: 4
- Coverage Investigation Reviewed (failure-origin entry point): `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed (failure-origin entry point): `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed (failure-origin entry point): `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Failing Scenario IDs: API-01 (AC-006, AC-007, AC-008; REQ-004/REQ-005 "read" branch; SCN-003/SCN-004)
- Exact Failing Commands / Execution Mode: live and read-only. A built server (`startBuiltTestServer()`) answers `GET /rest/remote-access/network/tailscale-serve` against this Mac's real Serve configuration (5 mappings). The real compiled `readTailscaleServeStatus()` was then rerun under the production server's real environment (`ps eww` of PID 74855)
- Failure Evidence Paths: `evidence/API-01-tailscale-serve-real-read-production-env.log`; commit range `e869d08331` … `436981221f`

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The work matches the design's evidence: about 20 files across iOS, the workflow, the server, the web app and docs, all inside existing owners. ATS is relaxed for four ranges (a security change), there is a new owner route, and the node now runs a host program (read-only). No correction is needed.

## Review Scope

- Changed implementation and behavior reviewed: PFU-002 (iOS commits `eb5730d7de` and `02f05e518a`, net against base `b441ecbb5c`); PFU-003 and PFU-004 (server and web, uncommitted); PFU-005 (docs); PFU-001/D-6 (web, uncommitted).
- Files / areas reviewed: `Info.plist`, `project.yml`, `TransportSecurityPolicyTests.swift`, `ios-release-contract-check.py`, `release-ios.yml`; `tailscale-serve-status.ts`, `node-network-service.ts`, `models.ts`, `api/rest/remote-access.ts` and their tests; `phoneAccessStore.ts`, `tailscaleServeCommand.ts`, `phoneConnectionWays.ts`, `phoneNodeName.ts`, `PhoneWayTab.vue`, `types/remoteAccess.ts`, the en/zh-CN strings and their specs; `utils/nodeIdentityProbe.ts` (reused, unchanged); `RELEASE.md`, `GLOSSARY.md`, the server and web `remote_access.md`, and `docs/android_mobile_access.md`.
- Explicit exclusions: AC-005 (the user's own device check after a beta). The reverted alias machinery (`1a7559c46c`, `8ecb28cdbf`) is also excluded: its net diff against the base is empty, which I verified.
- Check run by the reviewer: `NUXT_TEST=true pnpm exec vitest run components/settings/phone`: 2 files, 12 tests passed. I ran it because no recorded check covered `PhonesPanel.spec.ts` against the changed store and template; IMP-05 ran the full suite but carries 41 unrelated failing files.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: Yes. REQ-001 … REQ-011, with the Preserved Behavior Boundary (ATS for everything else, readiness by node ID, Serve never changed, names that are not addresses kept unchanged).
- Design-spec behavior map verified against the implementation: Yes. I traced DS-001 … DS-005 in code (table below).
- Design review report and round confirmed: ARCH-REV-005, Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior: none.
- Remaining material ambiguity: none.

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| BEH-001 | Confirmed | `Info.plist` has four CIDR keys, each exactly `{NSExceptionAllowsInsecureHTTPLoads: true}`; `NSAllowsArbitraryLoads` stays false. The hosted test was red on the base (run 47624441721: `100.64.0.10` and `100.127.255.10` returned -1022) and green on the branch (run 47627455646) | — |
| BEH-002 | Confirmed | Same keys. The RFC 1918 cases returned -1001 on both runs (P-2), and the contract check pins the keys | — |
| BEH-003 | Confirmed (code) | Serve-status path: `readNetworkFacts` → `readTailscaleServe` (`apiService` in the embedded window, `requestEmbeddedNode` otherwise; any error → `unreadable`) → `preferredTailscaleServePort` → `chooseTailscaleServePort` → `composeConnectionWays({tailscaleHttpsPort})`. On the server: route → `NodeNetworkService.getTailscaleServe` (container → `unreadable`) → `readTailscaleServeStatus` (`execFile`, exact args, 2 s). The D-4 table cells match code line for line | Store-level wiring is untested; see CR-001 |
| BEH-004 | Confirmed (code) | `nodeName` → `phoneFacingNodeName` → `createCode` `serverName`. Nothing writes to `nodeStore` (AC-013) | Store-level AC-011 is untested; see CR-001 |
| BEH-005 | Confirmed | `RELEASE.md` uses `<ticket-branch>` and the real main-checkout path; no `codex/<ticket-name>` remains | — |
| BEH-006 | Confirmed (code) | `checkAddresses` → `probeNodeIdentity` → `networkRefusedAddresses` → `wifiAllowOffer` → view → `showCode` → `allowThenConfirm` → `writeLocalNetworkAllowed(true)` (keeper `target` for a remote node) → up to 3 re-checks → `createCode`, or `writeLocalNetworkAllowed(false)` + `wifi.notConfirmed` | The error branches and the view rules are untested; see CR-001 |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001/002 | BEH-001/002 | User | Owner with iPhone/iPad | Pair over a private http address | Phone Setup QR → app scan | Normal | DS-001 | ATS lets the request through | User report; requirements | Supported Normal Scenario | Use |
| SCN-003/004 | BEH-003 | User | Owner | Use or give a node a Serve https name | Phone Setup → Tailscale → Advanced | Normal | DS-002, DS-003 | Existing mapping found, else a free port proposed; caution when unreadable | P-1; the 2026-12-05 collision | Supported Normal Scenario | Use |
| SCN-005 | BEH-004 | User | Phone user | See a meaningful node name | QR `serverName` | Normal | DS-004 | Name derived from the computer | Prior E-1…E-3 | Supported Normal Scenario | Use |
| SCN-006 | BEH-005 | Operational | Delivery engineer | Finalize a ticket | `RELEASE.md` | Normal | Document | Commands name a real branch and path | Prior FU-005 | Supported Normal Scenario | Use |
| SCN-007 | BEH-006 | User | Owner | First Wi-Fi setup for a node that refuses this network | Phone Setup → Same Wi-Fi | Normal | DS-005 | Allow → re-check → QR, or the allow taken back | P-7; user decision DEC-008 A | Supported Normal Scenario | Use |
| SCN-007-ERR | BEH-006 (AC-018 alternate, D-6 step 3) | User | Owner | Same, and the allow write or the take-back write fails | Same | Explicit Edge | `allowThenConfirm` catch branches | Error shown; nothing to take back, or an appended error with the allowed row still shown | AC-018 alternate outcome; D-6 step 3 | Supported Explicit Edge Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Store-level Serve wiring is untested. The existing Docker-node store test passes only because the Serve read is unanswered: the fetch mock throws, the read is `unreadable`, and the preferred port 8443 is kept | SCN-003/004; design l.421 test mapping (engineering contract) | Panel load in a Docker node's window | `readTailscaleServe` → `chooseTailscaleServePort` → candidate URL. A wrong route path, response key or window branch would pass every unit test | `phoneAccessStore.spec.ts` l.242-255; no `tailscale-serve` answer anywhere in the spec; `fetchMock` throws for unmapped URLs | Promote | This ticket | CR-001: add the store tests the design mapped |
| C-02 | D-6 error branches and the retry-then-confirm path are untested: first write fails, take-back fails, refused in round 1 then confirmed in round 2, and a timeout never offers | SCN-007, SCN-007-ERR; AC-017/AC-018 alternate outcomes; design l.421 | Press "Allow and show QR code" | `allowThenConfirm` catch branches and the loop's break conditions | Spec l.330-410 cover only the main AC-016 … AC-020 outcomes | Promote | This ticket | CR-001 |
| C-03 | D-6 and D-4 view rules are not verified at component level (status text, enabled button and Allow block in the allowable state; the caution line), and nothing was rendered live | AC-016 verification intent "Store and component tests"; design l.421 names `PhonesPanel.spec.ts` | Same | `PhoneWayTab.vue` `statusText`, the `v-if` and `:disabled` expressions | `PhonesPanel.spec.ts` exists, mounts `PhoneWayTab`, already covers the Wi-Fi question (l.132-145), and passes (reviewer run: 10 tests). The handoff says no spec exists to extend, which is inaccurate | Promote | This ticket | CR-001 |
| C-04 | The design's D-6 doc rows were not done: `autobyteus-web/docs/remote_access.md` l.85 and l.123 do not mention the Allow offer on a refusal or the take-back | Design Final File Responsibility Mapping l.420 | — | The doc describes only the old dead-end-free path | `grep` finds no D-6 text in that doc | Promote | This ticket | CR-002 |
| C-05 | The implementation handoff contradicts itself on scope: l.9 says REQ-011 is "out of scope" and l.92 says "PFU-001/REQ-011 untouched, per DEC-008", while it also reports D-6 implemented. l.117's root-cause line says `N/A` where the design says `Missing Invariant` | Handoff accuracy (the API/E2E input) | — | API/E2E reads the handoff to scope coverage | Handoff l.9, l.92, l.117 against l.84 and IR-003 | Promote | This ticket | CR-003 |
| C-06 | During the re-check rounds, `localNetworkAllowed` is true and the way is not ready. So `localNetworkAllowable` is false, the Allow block hides, and the status briefly reads "This computer isn't on a Wi-Fi or LAN network." until a code or the take-back | SCN-007 | Press | View derives from D-6 step 4's rules as designed; this lasts about 1-3 s while the button is disabled (`creating`) | `PhoneWayTab.vue` l.16, l.73, `statusText` | Reject as a finding: it follows the reviewed design and is brief and cosmetic | — | Residual risk for API/E2E's rendered check |
| C-07 | `isAddressLikeName` treats any colon-containing name as IPv6 (the design says "colon-containing IPv6 literal") | SCN-005 | — | A name with a colon would be replaced | `nodeListStore.ts` `NAME_RULE` forbids `:` in user-entered names, so only address-derived names contain one | Reject (not reachable through a supported naming surface) | — | — |
| C-08 | A tab switch during `allowThenConfirm` (discardCode mid-sequence) | — | Two concurrent user actions | — | No product goal for the combination | Reject (contrived concurrency) | — | — |
| C-09 | N-3 timing: the button is disabled for the whole sequence | SCN-007 | Press | `showCode` branches before `if (!address) return`. `discardCode` sets `none` synchronously, then `allowThenConfirm` sets `creating` before its first await and holds it to the end | Store l.340-395 | Reject as a finding: verified correct | — | — |
| C-10 | Behavior note: the `probeNodeIdentity` switch affects every way | Approved readiness rule (REQ-003 of Phone Setup) | Panel load | `probeNodeIdentity` never rejects (every path is caught), so `Promise.all` is safe. An answer counts only with `isNodeId` and a matching ID. A non-timeout failure makes one extra opaque request | `nodeIdentityProbe.ts`; IMP-08 | Reject as a finding: no approved outcome changes | — | — |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved by the implementation | Pass | Owners were extended as designed; no refactor was needed | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | None behavior-defining; D-1 … D-6 match the code | — |
| Data-flow spine inventory clarity and preservation | Pass | DS-001 … DS-005 trace in call order (table above) | — |
| Ownership boundary preservation and clarity | Pass | The route goes through the service, never to the reader directly. The store owns sequencing; the port and name rules are pure utils | — |
| Off-spine concern clarity | Pass | Reader, port policy and name rule each serve one owner | — |
| Existing capability/subsystem reuse check | Pass | The Serve read extends `NodeNetworkFactsSource`; the refusal reuses `probeNodeIdentity`; the port policy extends `tailscaleServeCommand.ts` | — |
| Reusable owned structures check | Pass | `parseIpv4` is exported and reused rather than copied | — |
| Shared-structure/data-model tightness check | Pass | `TailscaleServeStatus` is a tight discriminated union; `localPort` is nullable for a reason | — |
| Repeated coordination ownership check | Pass | One port-choice owner | — |
| Empty indirection check | Pass | No new interface or wrapper. The route is a thin transport entry the framework requires | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | — | — |
| Ownership-driven dependency check | Pass | Utils depend on types only | — |
| Visible dependencies check | Pass | The new fact goes through the existing constructor-injected facts source. The route uses the existing `getNodeNetworkService()` like its neighbours (it only uses that lookup) | — |
| Authoritative Boundary Rule check | Pass | — | — |
| File placement check | Pass | — | — |
| Flat-vs-over-split layout judgment | Pass | — | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `tailscaleHttpsPort: number`, so `null`-means-443 is gone | — |
| Naming quality and naming-to-responsibility alignment check | Pass | Names match the design's Terminology and GLOSSARY | — |
| No unjustified duplication of code / repeated structures in changed scope | Pass | The web and server `TailscaleServeStatus` types mirror each other, as `NodeNetwork` already does | — |
| Patch-on-patch complexity control | Pass | The alias machinery was reverted cleanly before the hosted test was added; the net diff against the base holds only the final shape | — |
| Dead code removed in the touched files and modules | Pass | `tailscaleServeHttpsPortFor` and the `null` branches are removed. `fetchRemoteAccessStatusFromBaseUrl` stays used by `useTypedAddress` | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Pass (round 2) | CR-001 resolved. The store spec now answers the Serve route through `requestEmbeddedNode` (read with no mapping → 8443 confirmed; 8450 mapping → ready `https://…:8450`; non-loopback container → 8444). AC-009 is unreadable → 443 with the caution. A remote node stays at 443. AC-011 gives "Test Computer — Docker 8001". D-6 now covers round-2 confirmation, the first-write failure, the take-back failure and a genuine `TimeoutError`, with fake timers. `PhonesPanel.spec.ts` asserts the refusal status text, the Allow block, the enabled button and the caution line | — |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | `refusedAt` and `statusAt` helpers; describes per kind | — |
| No stale, duplicated, or compatibility-only tests are retained in changed scope | Pass | — | — |
| API/E2E readiness for the next workflow stage | Pass (round 2) | CR-001 … CR-003 resolved; the handoff now records IMP-13 … IMP-15 | — |

## Source File Size And Structure Audit (If Applicable)

| Source File | Effective Non-Empty Lines Before (base) | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-web/stores/phoneAccessStore.ts` | 357 | 485 | Pass | Pass (+128) | Pass | Pass | Under the limit, close to it | Keep added tests out of the store; any later growth should land in owned utils |
| `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` | 183 | 203 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/utils/phoneAccess/tailscaleServeCommand.ts` | 46 | 84 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/utils/phoneAccess/phoneNodeName.ts` (new) | 0 | 40 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-web/components/settings/phone/PhoneWayTab.vue` | 207 | 218 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/remote-access/services/tailscale-serve-status.ts` (new) | 0 | 61 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-server-ts/src/remote-access/services/node-network-service.ts` | 173 | 186 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ios/scripts/ios-release-contract-check.py` | 388 | 428 | Pass | Pass | Pass | Pass | — | — |
| `autobyteus-ios/project.yml` | 122 | 140 | Pass | Pass | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | An older node without the route is simply `unreadable` (DESIGN.md rule 9); there is no version branch |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | — |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Not Affected`; nothing is stored |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | — |
| Approved transition mechanics match the reviewed design | Pass | N/A |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: D-6 adds user-visible behavior (an Allow offer on a refusal, and a take-back), and the design mapped it to the web doc.
- Files or areas likely affected: `autobyteus-web/docs/remote_access.md` l.85 and l.123 (CR-002, resolved in round 2: the refusal reaching Allow, the re-check and the take-back are described). The other mapped docs (server `remote_access.md`, `GLOSSARY.md`, `RELEASE.md`, `docs/android_mobile_access.md`, the D-4 and D-5 parts of the web doc, iOS README, `docs/ios_mobile_access.md`) are done and accurate.

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 | Confirmed | `preferredTailscaleServePort` returns `null` for a non-loopback `local_container`; the unit test covers it |
| MP-002 | No Longer Relevant | Superseded by SR-006; the alias machinery was reverted (net diff empty) |
| MP-003 | Confirmed | The take-back is implemented (`allowThenConfirm`) |
| MP-004 | Confirmed | `ats-check.autobyteus.example` returned -1022 on both dispatches |

No new or reclassified premises.

## Review Scorecard (Mandatory)

- Overall score: 9.37 / 10 (simple average, for trend only; round 2)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.4 | All five spines are traceable in call order | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.4 | Service is the boundary for the reader; the store sequences; utils are pure | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | Explicit port number; tight union contract; owner route | — | — |
| 4 | Separation of Concerns and File Placement | 9.3 | Clean placement | `phoneAccessStore.ts` at 485 of 500 | Keep future growth in owned utils |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.4 | Tight union; reused IPv4 parser | — | — |
| 6 | Naming Quality and Local Readability | 9.3 | Names match the glossary and design; comments are clear | Some comments carry ticket IDs heavily | — |
| 7 | API/E2E Readiness | 9.3 | Round 2: the store's Serve wiring, the D-6 branches and the view states are tested; the handoff is accurate | The embedded window's `read` branch (`apiService`, `response.data.tailscaleServe`) is exercised only in its error form; the window's success form is covered by the symmetric `requestEmbeddedNode` tests | API/E2E's live read-only Serve check (AC-007) in the desktop's own node window covers it |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.4 | Every D-4 cell, D-5 row and D-6 step matches the code; the AC-018 alternate branches are now tested | — | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.5 | Clean cut; no version fallback | — | — |
| 10 | Cleanup Completeness | 9.3 | Dead code removed; the revert is clean; the D-6 docs are done (round 2) | — | — |

## Findings

Round 2: CR-001, CR-002 and CR-003 are all **Resolved** (verification in `code-review-revision-record.md` CRR-002). No finding is open. The round-1 text below is kept for the record.

### CR-001 — Design-mapped tests are missing for the store's Serve wiring, D-6's alternate and error paths, and the D-6/D-4 view states (Local Fix, implementation)

- Protects: REQ-004 … REQ-006 and REQ-011; AC-007, AC-011, AC-015, AC-016 (verification intent "Store and component tests"), the AC-017 alternate (confirmed on a later round), and the AC-018 alternate (write failures). Contract: design-spec l.421 test mapping. Candidates C-01, C-02, C-03.
- Problem:
  1. No store test answers `GET …/remote-access/network/tailscale-serve`, so the store's Serve wiring is never exercised: the route path, the `tailscaleServe` response key, and the embedded-window versus `requestEmbeddedNode` branch. The existing Docker-node test (`phoneAccessStore.spec.ts` l.242-255) asserts `tailscaleServePort === 8443`, but it reaches 8443 only because the unanswered read is `unreadable`. That path also sets `tailscaleServePortUnconfirmed = true`, which the test does not check. A regression in the wiring would stay green.
  2. `allowThenConfirm` has untested branches: a refusal in round 1 followed by a confirmation in round 2 (the AC-017 alternate outcome); the first write failing (error shown, no take-back `PUT`); the take-back failing (appended error, allowed row still shown); and a timeout that never offers the allow (AC-019 names timeout, but the test covers only unreachable and another node's ID).
  3. The view rules in `PhoneWayTab.vue` have no component test: the `notAllowedYet` status text, the Allow block and the enabled button in the allowable state, and the caution line when `tailscaleServePortUnconfirmed` is true. `PhonesPanel.spec.ts` already mounts `PhoneWayTab`, covers the Wi-Fi question (l.132-145), and passes. The handoff's statement that there is no spec to extend is inaccurate.
- Required action (bounded):
  - Add store tests that answer the Serve route and assert the port, `tailscaleServePortUnconfirmed` and the composed `https://` candidate. Cover at least: a Docker node with an existing mapping on a non-preferred port such as 8450 (AC-007); a non-loopback `local_container` (AC-015, at the store level); `unreadable` with the caution; and a remote node at 443. Fix the l.253 assertion so it cannot pass through the unreadable fallback.
  - Add one store-level AC-011 name case (`http://localhost:8001` → "<computer> — Docker 8001" in the `serverName` posted).
  - Add the D-6 cases listed in item 2, with fake timers or a short delay so the suite stays fast.
  - In `PhonesPanel.spec.ts`, add a remote-node refusal case asserting the status text, the Allow block and the enabled "Allow and show QR code" button, and a Tailscale Advanced case asserting the caution line when the Serve read is unreadable.
- Not required: a live browser render (API/E2E's rendered check can observe it, including C-06).

### CR-002 — D-6 is not documented in the web Phone Setup doc (Local Fix, implementation)

- Protects: design-spec l.420 (docs for D-6); REQ-011.
- Problem: `autobyteus-web/docs/remote_access.md` l.85 and l.123 still describe only the confirmed-address path. Neither line mentions the Allow offer on a `NODE_NETWORK_REFUSED` answer, the re-check, or the take-back with its sentence.
- Required action: add D-6's one or two sentences at those lines, as the design's mapping row states.

### CR-003 — The implementation handoff contradicts itself on PFU-001 scope (Local Fix, implementation)

- Protects: an accurate API/E2E input package.
- Problem: `implementation-handoff.md` l.9 says "REQ-011 `Ready for Approval`, out of scope, DEC-008". l.92 says "PFU-001/REQ-011 untouched, per DEC-008". Both contradict l.84 and IR-003, which record D-6 as implemented. l.117 records the root cause as `N/A (follow-up/feature work)`, while the design records `Missing Invariant` / `Local Implementation Defect`. l.170 says `PhoneWayTab.vue` has no spec to extend.
- Required action: correct these lines to the current SR-006 / IR-004 state, and record the CR-001 tests in Checks Run.

## Follow-ups

- Follow-ups this review added: None.

## Classification

- Round 2: none (Pass). Round 1 was a `Local Fix` owned by implementation (CR-001 … CR-003), now resolved.

## Recommended Recipient

- Round 2: `/api_e2e_engineer` (implementation review passes). `/implementation_engineer` gets the informational pass notification.

## Residual Risks

- C-06: while `allowThenConfirm` re-checks (about 1-3 s), the Allow block hides and the status reads "This computer isn't on a Wi-Fi or LAN network." The button is disabled throughout. This follows D-6 step 4 as designed; API/E2E's rendered check should observe it and report if it reads badly.
- Live rendering of D-4's caution line and D-6's view states remains unverified until API/E2E; the component tests now cover the DOM states.
- The embedded window's successful Serve read (`apiService` → `response.data.tailscaleServe`) is exercised only through its error path in unit tests. AC-007's live read-only check on the user's Mac should run in the desktop's own node window, or in a Docker node window, and confirm the read.
- The Serve read runs before composition, so when Tailscale runs it can add up to 2 s to the panel load (QR-002 bounds it; it never blocks the panel).
- `design-spec.md` l.393 still describes the old alias-based `check_transport_wiring`. This is a design-doc tidy for the Solution Designer, not an implementation issue; the code matches D-2's prose.
- Staging note: the untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` are build outputs and must not be staged with the server and web changes.
- RSK-001 (early iOS 17.x CIDR handling) and RSK-002 (Serve JSON on other platforms; any failure is `unreadable`, so safe) remain as the design recorded them.

## API/E2E Failure-Origin Review (Round 3, CRR-003)

### Failure Context

- Expected: `{status:"read", servedPorts:[443→29695, 8443→8001, 8444→5193, 8445→4851, 8446→5233]}`, the user's real Serve state.
- Observed: `{status:"unreadable"}`. The panel then falls back to REQ-006's caution branch, so REQ-004 (use the port already serving the node) and REQ-005 (avoid used ports) never take effect.

### Scenario Basis

- SCN-003/SCN-004 are Supported Normal Scenarios: the owner opens Phone Setup → Tailscale in the desktop app.
- Independent trigger: a normal GUI launch of AutoByteus (Finder, Dock or Launch Services) starts the embedded node.
- Forward path (DS-003): route → `NodeNetworkService.getTailscaleServe` → `readTailscaleServeStatus` → `execFile(/Applications/Tailscale.app/Contents/MacOS/Tailscale, ["serve","status","--json"], {timeout: 2000})`, which inherits the node's environment.
- The failing scenario still represents approved behavior. The test is valid: it uses the real dependency, read-only, through the real route.

### Reviewer Reproduction

I ran the same `execFile` call under `env -i HOME USER PATH`, read-only, 3 runs per variant:

| Child environment | Result |
| --- | --- |
| no extra variable | 3/3 non-JSON: "The Tailscale GUI failed to start … (Tailscale.CLIError error 3.)", exit 0 |
| plus `SHLVL=1` | 3/3 JSON |
| plus `TAILSCALE_BE_CLI=1` | 3/3 JSON |

`TAILSCALE_BE_CLI=1` is Tailscale's documented switch. Its macOS CLI docs say: "If your script accidentally opens the macOS app version of Tailscale, you can force your script to run Tailscale as a CLI (instead of the macOS app) by setting the environment variable `TAILSCALE_BE_CLI=1`" (https://tailscale.com/kb/1080/cli/?tab=macos). The app-bundle binary decides between CLI mode and GUI mode from its environment. A shell ancestry, which sets `SHLVL`, happens to select CLI mode; a GUI-launched node has no shell ancestry. The production server's environment (`ps eww`) has no `SHLVL`, so every Serve read in production returns `unreadable`.

### Origin Classification

- Origin: `Runtime-only behavior` of an external dependency in the production launch environment. Behind it is a validation gap that predates implementation: the design's live prototype (investigation P-1, design "Checks run against real dependencies") ran `execFile` from an agent shell, which carries `SHLVL`, so it never met a non-shell environment.
- Implementation followed D-3 exactly: the programs, the args, `execFile` without a shell, the 2 s timeout, and "any error or unparsable output → `unreadable`".
- Not reasonably detectable in source review. Nothing in the source or the design shows that the app-bundle binary needs a CLI-mode switch; the unit tests inject `runFile`. CRR-001 and CRR-002 did not miss an invariant in the code. The miss is an undocumented environment dependency of the external program. Its documentation exists but was not consulted.
- Not an API/E2E problem: the check is valid and read-only, and the cause is isolated and reproducible (by me as well).
- Not a Design Impact: no structure, contract, owner or boundary changes. The fix stays inside the reader (`tailscale-serve-status.ts`), which owns "run the program", and D-3's contract (exact args, no shell, 2 s, never throws) holds.
- Not a Requirement Gap: REQ-004 … REQ-007 are unchanged. REQ-007's "only `serve status`" still holds, because an environment variable is not a command.

### Classification

`Local Fix`, owned by implementation.

### Required Fix (bounded)

1. In `readTailscaleServeStatus`, give the child process `env: { ...process.env, TAILSCALE_BE_CLI: "1" }`. That is Tailscale's documented switch; do not depend on `SHLVL`, which only works by accident of a shell heuristic. Setting it for every candidate is fine: the open-source `tailscale` CLI ignores it.
2. Widen the `RunFile` options type with `env`, and add a unit test asserting that the call carries `TAILSCALE_BE_CLI: "1"`, next to the existing "exact args" test.
3. Keep "unparsable output → `unreadable`" as designed. A fallback to `tailscale` on non-JSON output would not help on macOS, where it is normally not on PATH (log l.81), and it is not required.
4. Add one line on the CLI-mode switch to the reader's doc comment and to `autobyteus-server-ts/docs/features/remote_access.md` ("Tailscale Serve Status").
5. Evidence after the fix: rerun API-01's real-function check under the production-like environment (no `SHLVL`, as in log §3), expecting `read` with the five real mappings. API/E2E reruns API-01 after source review.

### Review Gap Statement

No earlier review missed a source invariant. Proportionate lesson: when a design depends on an external program's runtime behavior, its live validation should run in the production launch environment (no shell ancestry), not in the agent's shell. That belongs to the Solution Designer's design or testing guidance. I am noting it here, not raising it as a finding. The Solution Designer can add a one-line note to design-spec D-3 and investigation P-1 at the next revision or during delivery doc sync.

### Affected Score Rationale

- Row 8, Runtime Correctness And Behavioral Fidelity: in the production launch environment the `read` branch never runs. This is a real runtime defect that source review could not detect. The full scorecard is not repeated in a failure-origin round; the fix comes back through source review (targeted) and API/E2E.

## Round 4 — Targeted Re-Review Of The CRR-003 Local Fix (CRR-004)

- Fix verified against CRR-003's required items:
  1. Each candidate runs with `env: { ...process.env, TAILSCALE_BE_CLI: "1" }`: Tailscale's documented switch, not `SHLVL`.
  2. `RunFile` gains an optional `env`.
  3. A unit test asserts the env. The two exact-options assertions were widened to `objectContaining({ timeout: 2000 })`; the args stay exact, so REQ-007 is still guarded.
  4. A doc comment and one line in the server feature doc.
  5. "Unparsable → `unreadable`" is kept, with no new fallback.
- D-3's contract holds: exact args, `execFile` without a shell, 2 s, never throws.
- Evidence: `evidence/CRR-003-tailscale-serve-real-read-with-fix.log`. The real compiled function, under the production-like environment with no `SHLVL`, returns `read` with all five real mappings, matching ground truth. This matches my own reproduction in CRR-003, where `TAILSCALE_BE_CLI=1` gave 3/3 JSON. Server tests pass (4 files, 31 tests) and the typecheck baseline is unchanged (IMP-16, IMP-17).
- Row 8, Runtime Correctness: back to 9.4. The production-launch defect is fixed. The scorecard otherwise stands as in round 2 (average 9.37).
- Result: Pass. Next: API/E2E reruns API-01.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review` (round 4, targeted re-review after failure-origin CRR-003)
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score Summary: 9.37 average; every category is 9.3 or above (row 8 is back to 9.4)
- Failure Origin: the round 3 origin (runtime-only behavior of the Tailscale app binary) is fixed by IR-006
- Recommended Recipient: `/api_e2e_engineer` to rerun API-01; informational notice to `/implementation_engineer`
- Notes: CRR-004. Earlier results: CRR-003 failure-origin (Local Fix), CRR-002 Pass, CRR-001 Fail.
