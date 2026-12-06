# Design Review Report — phone-setup-followups

## Review Round Meta

- Upstream Requirements Doc: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/requirements-doc.md` (SR-006; AC-001…AC-003 verification restated as the ATS decision, DEC-012; REQ-001…REQ-011 and AC-001…AC-020 approved; REQ-011 approved by the user, 2026-12-06, DEC-008 A; DEC-011 told to the user with option A)
- Upstream Investigation Notes: `…/phone-setup-followups/investigation-notes.md`
- Upstream Solution Revision Record: `…/phone-setup-followups/solution-revision-record.md` (SR-001…SR-004)
- Reviewed Design Spec: `…/phone-setup-followups/design-spec.md` (SR-006: D-2 replaced, i.e. the hosted ATS test; escalation trigger; change sequence step 1; file mapping rows for project.yml, the hosted test, the removals, the workflow and the docs; earlier SR-005: D-6, DS-005, BEH-006 row, file mapping rows for PFU-001, docs row l.420, tests, change sequence step 6; earlier SR-004: D-2 delta, Task Size escalation trigger, Change sequence step 1, file mapping row for `ios-transport-check.sh`)
- Supplemental Task Artifacts Reviewed: `follow-ups.md` (FU-001), `handoff.md` (SR-003 and SR-004 sections), `implementation-handoff.md`, investigation P-6, P-7, P-8, P-9, `evidence/host-precheck-47618063469.txt`; prior-ticket evidence (`phone-setup-lan-self-admission/docker-node-ios-reach-findings.md`), read-only
- Relevant Solution Revision IDs: SR-001…SR-006
- Architecture Review Revision Record: `…/phone-setup-followups/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-005`
- Current Review Round: 5
- Trigger: SR-006 (D-2 replaced after the implementation engineer's `Unclear` under D-2 O-3), from `/solution_designer`, 2026-12-06
- Prior Review Round Reviewed: 4 (`ARCH-REV-004`, Pass)
- Latest Authoritative Round: 5
- Current-State Evidence Basis: as in round 1 (worktree `task/phone-setup-followups-20261205` at base `b441ecbb5c`, nothing committed; the code cited below was opened at its lines). Round 2 rechecked the SR-003 design-spec sections (Design Decisions D-1…D-5, Data Contract Validation, Interface Boundary Mapping, Removal plan, File mapping, Examples, Change sequence, Escalation trigger) and the requirements rows REQ-005, REQ-006, AC-015 and DEC-010 against `tailscaleServeCommand.ts` l.18-50, `phoneConnectionWays.ts` l.36-175, `phoneAccessStore.ts` l.100-150, `useAddWithAccessCode.ts` l.56-57, `node-network-service.ts` l.94 and `ios-release-contract-check.py` l.430-440. Round 3 reviewed the SR-004 delta: D-2 "Host precheck diagnostics" and outcomes O-1…O-3, the Task Size escalation trigger, Change sequence step 1, and the `ios-transport-check.sh` row of the file mapping. It checked them against investigation P-6 and the branch commit `1a7559c46c`, whose `ios-transport-check.sh` l.43-60 adds every alias, then starts the fake node, then curls under `set -e` and stops at the first failure. The run log of `47503431123` could not be re-read from here (`gh run view --log` returned nothing), so P-6's recorded log facts are taken as the evidence; the script corroborates them. Round 4 reviewed D-6 against `autobyteus-web/utils/nodeIdentityProbe.ts` l.73-101 (reads `NODE_NETWORK_REFUSED` as `network_refused`), `phoneAccessStore.ts` (`checkAddresses` l.200-212, `writeLocalNetworkAllowed` l.291-301, `showCode` l.323-339, which returns early when the way has no ready address), `PhoneWayTab.vue` l.1-95 and l.182-190 (status, Allow question only `v-if … ready`, button disabled unless ready), `phoneConnectionWays.ts` `blockedReason` l.204-209 (null for a remote node with candidates, so the offer is not hidden behind a banner), and `autobyteus-server-ts/src/node-access/services/network-admission.ts` l.38-115. Admission admits the node's own allowed subnets. It refreshes its snapshot when the owner allows a network (`onAdmissionFactsChanged`) and on a refused address at most every 5 s. A container admits every arrival. Round 5 reviewed the SR-006 D-2 against `evidence/host-precheck-47618063469.txt`. All five aliases timed out. The application firewall is disabled, pf is disabled with only the Apple anchors, and every alias routes to `lo0` (`UH`, `LOCAL`). So neither H1 nor H2 holds, and the reason no non-loopback address answers on the runner remains unestablished (P-9). It also checked `autobyteus-ios/project.yml` (no hosted test target today; scheme test targets: core tests and UI tests) and the branch diff against the base (`git diff --stat b441ecbb5c -- autobyteus-ios .github`): the alias machinery exists only on the branch, the app's `Info.plist` is unchanged (red first), and `fake-mobile-server.py` is untouched.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Classification rationale reviewed: unchanged since round 1 and still correct. The deltas are bounded and stay in existing owners. Risk is High for four reasons: the ATS security policy, a new owner route, a new host program run, and the CI sudo/alias step.
- Independent Architecture Review required by the classification: `Yes`
- Classification evidence or correction required: None.

## Upstream Behavior And Production-Path Basis Confirmation

- Overall Basis Status: `Confirmed`
- Approved requirements / intended behavior understood: Yes. SR-003 clarifies REQ-005/006 for a node on this computer with no preferred port (DEC-010; AC-015): the first free port from 8443, or 8443 with the caution when Serve is unreadable, never 443. This fills the gap that round 1 raised as a design finding. It applies REQ-005's existing "else the first free port from 8443" and adds no new class of behavior. The Solution Designer approved it within the direction (user informed). That is consistent with the Review Authority.
- Relevant existing behavior and evidence confirmed: Yes (round 1 evidence still valid; no code changed).
- Scope guardrail confirmed: Yes (unchanged; UC-005/REQ-011 still excluded).
- Approved change, preserved behavior, and outside scope understood: Yes.
- Every prospective blocking `Design Impact` finding is traceable: `Yes` (none remain).
- Remaining material ambiguity: None.
- Statements about existing code the design relies on: all checked. The new evidence rows (`useAddWithAccessCode.ts` l.56-57; `recognizeNodeKind` l.76-90; `tailscaleServeCommand.ts` l.23-29; `ios-release-contract-check.py --repo-root` l.430-433) are accurate. The `D-n` references now resolve to the "Design Decisions" section.

| Behavior ID | Kind | Design Alignment With Approved Intent | Approved Trigger / Contract And Current-State Evidence | Target Outcome / Path / Spine Coherence | Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-001 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-002 | User | Pass | Pass | Pass | Confirmed | — |
| BEH-003 | User | Pass | Pass | Pass (D-4 table covers both registry forms of `local_container`, embedded, and remote at 443) | Confirmed | — |
| BEH-004 | User | Pass | Pass | Pass (D-5 table: embedded / `local_container` / remote / remote in a container) | Confirmed | — |
| BEH-005 | Operational | Pass | Pass | Pass | Confirmed | — |
| BEH-006 | User | Pass (REQ-011 / DEC-008 A, user-approved; DEC-011 take-back) | Pass (P-7 observed the dead end on screen; the code paths cited are accurate) | Pass (D-6 steps 1-4 give the sequence in call order; DS-005 has no arrow chain, a form note, see R-7) | Confirmed | — |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose And Scope Are Clear? | Linked To Relevant Core Artifacts? | Internally Complete? | Consistent With Related Core Artifacts? | Status And Approval Applicability Are Clear? | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| Prior `docker-node-ios-reach-findings.md` / `follow-ups.md` (read-only evidence) | Pass | Pass | Pass | Pass | Pass | — |
| `follow-ups.md` (FU-001) | Pass | Pass | Pass | Pass | Pass | — |
| `handoff.md` | Pass | Pass | Pass | Pass (minor: its "Open risks" lists only the `100.64.0.10` escalation trigger; the design spec, which is authoritative, also has the `203.0.113.10` and precheck triggers) | Pass | None (note only) |

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment is present for the current task posture | Pass | Design spec "Task Design Health Assessment" | — |
| Root-cause classification is explicit and evidence-backed | Pass | Missing Invariant (Serve port, phone-facing name); Local Implementation Defect (plist) | — |
| Refactor decision is explicit | Pass | `No`; the owners are healthy | — |
| Refactor decision is supported by the concrete design sections | Pass | "Several kinds or forms" now names both `local_container` forms | — |

## Data Contract Verdict

| Record / Message | Each Field Has A Meaning, A Writer And A Reader? | Identities, Relationships And Lifecycle Are Explicit? | Each In-Scope Flow Walked, With An Example Per Case? | Checked Against Existing Data And Real Dependencies? | Layers Above Follow It Without Mappings / Recomputed Facts? | Verdict |
| --- | --- | --- | --- | --- | --- | --- |
| `TailscaleServeStatus` | Pass | Pass | Pass (new rows: two mappings to the node, MP-001 mapping / no mapping / unreadable, remote) | Pass (P-1 live prototype) | Pass | Pass |
| QR `serverName` (value only) | Pass | Pass | Pass (D-5 examples incl. remote container "Docker 8001") | N/A | Pass | Pass |

## Spine Inventory Verdict

| Spine ID | Scope | Spine Is Readable? | Narrative Is Clear? | Facade Vs Governing Owner Is Clear? | Main Domain Subject Naming Is Clear? | One Owner Per Node, In Call Order? | Off-Spine Concerns Stay Off Main Line? | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | iOS transport | Pass | Pass | N/A | Pass | Pass | Pass | Pass |
| DS-002 | Phone Setup port choice | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-003 | Serve read on the node | Pass | Pass | Pass | Pass | Pass | Pass | Pass |
| DS-004 | Phone-facing name | Pass | Pass | N/A | Pass | Pass | Pass | Pass |

## Boundary Encapsulation Verdict

| Boundary / Owner | Authoritative Public Entry Point Is Clear? | Internal Owned Mechanisms Stay Internal? | Caller Bypass Risk Is Controlled? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `NodeNetworkService.getTailscaleServe()` | Pass | Pass | Pass | Pass | — |
| `phoneAccessStore` | Pass | Pass | Pass | Pass | Component reads `tailscaleServePort`, `tailscaleServePortUnconfirmed` |
| `/rest/remote-access/network/*` owner gate | Pass | Pass | Pass | Pass | — |

## Dependency Direction / Forbidden Shortcut Verdict

| Owner / Boundary | Allowed Dependencies Are Clear? | Forbidden Shortcuts Are Explicit? | Direction Is Coherent With Ownership? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Server route → service → facts source → reader | Pass | Pass | Pass | Pass | — |
| Store → pure utils | Pass | Pass | Pass | Pass | — |
| Renderer → embedded node | Pass | Pass | Pass | Pass | — |

Owners receive their collaborators from the composition root; no new lookup or silent fallback: `Pass`

## Interface Boundary Verdict

| Interface / API / Query / Command / Method | Subject Is Clear? | Responsibility Is Singular? | Identity Shape Is Explicit? | Generic Boundary Risk | Verdict |
| --- | --- | --- | --- | --- | --- |
| `GET /rest/remote-access/network/tailscale-serve` | Pass | Pass | Pass | Low | Pass |
| `NodeNetworkFactsSource.tailscaleServeStatus()` / `NodeNetworkService.getTailscaleServe()` | Pass | Pass | Pass | Low | Pass |
| `preferredTailscaleServePort(kind: 'embedded' \| 'local_container', …): number \| null` | Pass | Pass | Pass | Low | Pass |
| `chooseTailscaleServePort({ preferredPort: number \| null, nodePort, serve }): { port: number; portUnconfirmed: boolean }` | Pass | Pass | Pass (total over the D-4 table) | Low | Pass |
| `composeConnectionWays({ …, tailscaleHttpsPort: number })` | Pass | Pass | Pass (remote passes 443, the real https default, as today; reason recorded in D-4 step 3) | Low | Pass |
| `buildTailscaleServeCommand({ platform, nodePort, httpsPort: number })` | Pass | Pass | Pass | Low | Pass |
| `isAddressLikeName`, `phoneFacingNodeName(…)` | Pass | Pass | Pass (see implementation note N-1 on `nodePort: number \| null`) | Low | Pass |

Empty indirection check: `N/A` (no new interface, port or wrapper).

## Existing Capability / Subsystem Reuse Verdict

| Need / Concern | Existing Capability Area Was Checked? | Reuse / Extension Decision Is Sound? | New Support Piece Is Justified? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| Host Serve read | Pass | Pass | Pass | Pass | — |
| Port policy | Pass | Pass | N/A | Pass | — |
| Fake node for iOS test | Pass | Pass | N/A | Pass | — |
| Transport check runner (+ host precheck) | Pass | Pass | Pass | Pass | — |
| AC-004 check via `--repo-root` on mutated temp copies | Pass | Pass (no new harness) | N/A | Pass | — |

## Subsystem / Capability-Area Allocation Verdict

| Subsystem / Capability Area | Ownership Allocation Is Clear? | Reuse / Extend / Create-New Decision Is Sound? | Supports The Right Spine Owners? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| iOS app + scripts + workflow | Pass | Pass | Pass | Pass | — |
| Server remote-access | Pass | Pass | Pass | Pass | — |
| Web phone setup | Pass | Pass | Pass (both `local_container` forms traced, D-4) | Pass | AR-001 resolved |

## Reusable Owned Structures Verdict

| Repeated Structure / Logic | Extraction Need Was Evaluated? | Shared File Choice Is Sound? | Ownership Of Shared Structure Is Clear? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| IPv4 parser (name rule ↔ way composition) | Pass | Pass | Pass | Pass | — |
| `TailscaleServeStatus` type (server ↔ web) | Pass | N/A | Pass | Pass | — |
| Tailscale program location (shown command vs. run program) | Pass | N/A | Pass | Pass | Different runtimes and purposes |

## Shared Structure Tightness Verdict

| Shared Structure / Type / Schema | One Clear Meaning Per Field? | Redundant Attributes Removed? | Overlapping Representation Risk Is Controlled? | Shared Core Vs Specialized Variant Decision Is Sound? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| `TailscaleServeStatus` | Pass | Pass | Pass | N/A | Pass | — |

Derived consumers of a changed structure listed with a decision for each: `Pass`

Each domain word keeps one meaning (Serve port, local port, preferred Serve port, port unconfirmed, phone-facing name): `Pass`. The rename of `unreadable` to `portUnconfirmed` in the store and result removes the round-1 overlap between "Serve unreadable" and "port not confirmed" (which also covers all-used).

## File Responsibility Mapping Verdict

| File | Responsibility Is Singular And Clear? | Matches The Intended Owner? | Re-Tightened After Extraction? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| iOS files, scripts, workflow | Pass | Pass | N/A | Pass | — |
| Server files | Pass | Pass | N/A | Pass | l.94 class comment now in the removal plan |
| Web utils, store, component, strings | Pass | Pass | Pass | Pass | — |

## Subsystem / Folder / File Placement Verdict

| Path / Item | Target Placement Is Clear? | Folder Matches Owning Boundary? | Mixed-Layer Or Over-Split Risk | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `src/remote-access/services/tailscale-serve-status.ts` | Pass | Pass | Low | Pass | — |
| `utils/phoneAccess/phoneNodeName.ts` | Pass | Pass | Low | Pass | — |
| `scripts/ios-transport-check.sh`, `PrivateAddressTransportUITests.swift` | Pass | Pass | Low | Pass | — |

## Removal / Decommission Completeness Verdict

| Item / Area | Redundant / Obsolete Piece To Remove Is Named? | Replacement Owner / Structure Is Clear? | Removal Scope Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `null` = 443 (command, composition) | Pass | Pass | Pass | Pass | — |
| `tailscaleServeHttpsPortFor` → `preferredTailscaleServePort`; store `tailscaleServeHttpsPort` | Pass | Pass | Pass | Pass | — |
| "Runs no Tailscale command" (doc l.95 and class comment l.94) | Pass | Pass | Pass | Pass | AR-002 resolved |
| RELEASE.md stale branch/path | Pass | Pass | Pass | Pass | — |

## Legacy / Backward-Compatibility Verdict

| Area | Compatibility Wrapper / Dual-Path / Legacy Retention Exists? | Clean-Cut Removal Is Explicit? | Verdict | Notes |
| --- | --- | --- | --- | --- |
| Serve port API | No | Pass | Pass | — |
| Desktop vs. an older node | No | Pass | Pass | DESIGN.md rule 9 |

## Persisted-Data Transition Verdict (When Applicable)

| Area / Stored Subject | Approved Decision | Evidence Is Sufficient? | Choice Is Proportionate? | Migration Safety Complete If Required? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- | --- |
| Registry, Serve configuration, phone's saved name | `Not Affected` | Pass | Pass | N/A | Pass | — |

## Change / Refactor Safety Verdict

| Area | Sequence Is Realistic? | Temporary Seams Are Explicit? | Cleanup / Removal Is Explicit? | Verdict |
| --- | --- | --- | --- | --- |
| iOS red-first (now with the host precheck) → plist + contract check + AC-004 mutations | Pass | Pass | Pass | Pass |
| SR-006 / D-2: remove the branch-only alias machinery, add the hosted target, test and `-only-testing`, red first without the plist change, then the plist change | Pass (nothing from the alias machinery ever reached the base, so removing it is a clean cut) | N/A (no temporary seam) | Pass (D-2 *Removed* and the file mapping name each file and line) | Pass |
| SR-005 / D-6: web-only addition in the store, one pure function and the view; overlaps PFU-004 in `phoneAccessStore.ts`, `PhoneWayTab.vue`, the strings | Pass (step 6 is independent of the iOS steps) | N/A | Pass (`fetchRemoteAccessStatusFromBaseUrl` stays only for `useTypedAddress`) | Pass |
| SR-004: one diagnostic dispatch on the red-first commit → first matching outcome O-1 / O-2 / O-3 | Pass (decision rule decided up front; no open-ended investigation loop; O-3 returns to the Solution Designer with evidence) | Pass (O-1's firewall allow runs only when `GITHUB_ACTIONS=true` and only if the diagnostics show H1; a local run prints the commands and changes nothing) | Pass (diagnostics are written only on failure; the precheck stays as the AC-003 discriminator) | Pass |
| Server → web → docs | Pass | N/A | Pass | Pass |

## Example Adequacy Verdict

| Topic / Area | Example Was Needed? | Example Is Present And Clear? | Bad / Avoided Shape Is Explained? | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| ATS keys | Yes | Pass | Pass | Pass | — |
| Serve JSON contract | Yes | Pass | N/A | Pass | — |
| Port choice (both columns) | Yes | Pass | Pass | Pass | — |
| Name rule (all D-5 rows) | Yes | Pass | Pass | Pass | — |
| Reader invocation | Yes | Pass | Pass | Pass | — |

## Material Premise Validation (Only When Needed)

### MP-001 — A Docker node on this computer can be in the registry at this computer's Tailscale/LAN address (not loopback)

- Related approved requirement: REQ-004, REQ-005, REQ-006 (clarified by DEC-010); AC-008, AC-015
- Relevant behavior ID(s): BEH-003
- Initiating basis kind: `User`
- Independent trigger: the owner adds a node with its access code in Manage Nodes.
- Support evidence: `useAddWithAccessCode.ts` l.56-57 (`baseUrl = http://${code.address}`); `recognizeNodeKind` (`phoneConnectionWays.ts` l.76-90) explicitly supports a Docker node at this computer's Tailscale or LAN address as `local_container`.
- Forward production path: Add with access code → registry `http://<this computer's IP>:<port>` → Phone Setup in that node's window → `local_container` → Serve read → `preferredTailscaleServePort` = `null` → `chooseTailscaleServePort` (D-4 "No preferred port" column) → a port ≥ 8443 → `composeConnectionWays` / Advanced command.
- Lifecycle preconditions and material consequence: Tailscale runs on this computer; the Tailscale way is ready. Without the rule, 443 (the desktop's own node) would have been proposed. With D-4 and DEC-010 it never is.
- Reachability: `Reachable`
- Review consequence: addressed by D-4, DEC-010 and AC-015 (AR-001 resolved).

### MP-004 — ATS returns -1022 before connecting, including for a host name that never resolves (SR-006 D-2)

- Related approved requirement: AC-001…AC-003 (DEC-012), REQ-001, REQ-002
- Relevant behavior ID(s): BEH-001, BEH-002 (their proof)
- Initiating basis kind: `Contract` (Apple ATS: a refused cleartext load fails with `NSURLErrorAppTransportSecurityRequiresSecureConnection`; the iOS 17 notes and DTS threads in the investigation)
- Forward path: hosted test (the app process, the app's `Info.plist`) → `URLSession` GET `http://<host>:9/…` → ATS evaluation → -1022, or the network attempt → a network error code.
- Lifecycle preconditions and material consequence: if ATS ran only after DNS, then `ats-check.autobyteus.example` would fail with "cannot find host" instead of -1022, and the must-be-refused case would fail on the base.
- Reachability: `Unclear` until the red-first run, and covered. The escalation trigger "a must-be-refused case is not -1022 on the base or the branch" stops the work and returns it with evidence, so no in-scope machinery depends on the premise. The IP cases do not depend on DNS. A local-network-privacy refusal of an allowed address is still not -1022, so the must-not-be-refused cases stay valid on this runner (P-9).
- Review consequence: accepted.

### MP-003 — Something at the target's reported Wi-Fi/LAN address answers `NODE_NETWORK_REFUSED` but is not the target node

- Related approved requirement: REQ-011 (QR only when an address answers with the node's ID; otherwise the allow is taken back), DEC-011
- Relevant behavior ID(s): BEH-006
- Initiating basis kind: `User`
- Independent trigger: the owner opens Phone Setup → Same Wi-Fi for a remote node while the desktop sits on a different LAN that reuses the same private address for another AutoByteus node (RFC 1918 reuse).
- Support evidence: a refusal carries no node ID (`probeNodeIdentity` returns only `network_refused`), so the offer cannot attribute it.
- Forward path: `checkAddresses` → `network_refused` at the candidate → `wifiAllowOffer` non-null → press → allow written to the target over the owner connection → re-check: no answer with the target's ID → take back (D-6 step 3).
- Consequence: the target's own network is allowed for a few seconds and then restored. No code is shown, and the sentence explains why.
- Reachability: `Reachable` but unusual. It is handled by the approved take-back (DEC-011), so no additional machinery is required.
- Review consequence: none. It confirms that DEC-011 is the right safeguard.

### MP-002 — The CI runner does not deliver connections to a lo0 alias (validation environment, SR-004)

- Related approved requirement or established contract: AC-001…AC-003 verification intent (DEC-003: proof on the `release-ios.yml` dispatch)
- Relevant behavior ID(s): BEH-001, BEH-002 (their proof, not their behavior)
- Initiating basis kind: `Operational`
- Independent trigger: the implementation engineer's red-first dispatch, step 1 of the design's change sequence (run `47503431123`).
- Support evidence: P-6. The alias was added (passed under `set -e`), the fake node started, and the host `curl` to `100.64.0.10:29877` timed out after 5 s (no answer, not refused). The other aliases were never tried.
- Forward path: dispatch → `build-ios` → `ios-transport-check.sh` → alias added → fake node on `0.0.0.0` → host precheck → timeout → step fails.
- Lifecycle preconditions and material consequence: without a working precheck there is no attributable proof of AC-001…AC-003 (the merge gate for PFU-002).
- Reachability: `Reachable` (observed). The cause is `Unclear` between H1 (firewall drop: every alias fails) and H2 (runner route over `100.64/10`: only that alias fails). D-2's diagnostics separate them, and O-1/O-2 add machinery only once the diagnostics establish the matching premise. Neither fix is applied on speculation.
- Review consequence: accepted. Two cheap evidence additions are recommended in Residual Risks (R-5, R-6); without them, O-3 still returns safely.

The D-4 row "all of 8443…8542 used" is labeled Technically Possible but Unsupported/Contrived. It adds no machinery: it is the one cell that keeps the pure function total, and it reuses the caution already required. Accepted.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (round 5, SR-006). The new D-2 proves exactly what differs between iOS and Android: ATS's decision on the URL, read as its own error code, inside the app process where the app's `Info.plist` applies.
- No address needs to answer, so the runner's unexplained local-network gate (P-9) no longer matters.
- It stays red first, and the boundary cases (`100.127.255.10` in the range, `100.128.0.10` just outside it) pin the CIDR exactly.
- The branch-only alias machinery is removed as a clean cut.
- DEC-012 restates how AC-001…AC-003 are verified, within the Solution Designer's evidence authority. Intended behavior is unchanged, and the scope this leaves untested (an actual open at a private address on a device) stays visible as AC-005.

Round 4 (SR-005) remains as follows.

`Pass` (round 4, SR-005). PFU-001's D-6 is a proportionate, web-only change that matches the user's decision (DEC-008 A) and DEC-011:
- It reuses the existing owner of "who answers here, or why not" (`probeNodeIdentity`), the existing keeper and allow route, and admission as it is.
- The offer is a pure, kind-agnostic rule that only a real network refusal plus a not-allowed network can satisfy.
- The allow is kept only after an answer with the node's ID, and taken back otherwise.
- Both write failures are visible.
- AC-016…AC-020 map one-to-one onto D-6's rules and the test list.

Round 3 (SR-004) remains as follows.

`Pass` (round 3, SR-004). Requirements are unchanged, and the behavior basis stays confirmed. The D-2 delta is a proportionate diagnostic step with outcomes decided up front:
- O-1 changes the firewall only on the ephemeral CI runner, and only after the diagnostics show H1.
- O-2 stays inside `100.64.0.0/10`, so AC-001's claim ("an address in `100.64/10`") is unchanged.
- O-3 escalates with evidence.

The red-first criteria and the AC-003 precheck stay. The completed PFU-003/004/005 implementation is unaffected. REQ-011/PFU-001 (the user approved DEC-008 A) comes separately as SR-005, with its own review.

## Findings

None open. AR-001 and AR-002 were resolved in `ARCH-REV-002`. Rounds 3 to 5 raise no finding.

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer` (primary); `/solution_designer` (informational).

## Residual Risks

Implementation notes (not findings; resolve while implementing, and code review checks them):

- **N-1, D-5 `nodePort: number | null`.** The design defines `nodePort` as `portOfBaseUrl(registry baseUrl)`. That function never returns `null`: it falls back to 80/443 (`phoneConnectionWays.ts` l.58-61). So the "no port → 'Docker'" branch can't be reached as specified. Either pass `portOfBaseUrl`'s number and drop the `null` branch, or define `nodePort` as the URL's explicit port. Do not ship an unreachable branch (Principle 7).
- **N-2, the port when no Serve read happens.** For embedded or `local_container` without Tailscale facts, the store reads nothing, but `composeConnectionWays` still requires a number. The value has no effect: there is no `dnsName`, so no https candidate, and Advanced is hidden while the Tailscale way is not ready. Pass the preferred port, or 8443 when there is none, and do not set `portUnconfirmed`.

SR-006 notes (non-blocking):

- **R-8, stale lines in the design spec.** These are form only; the classification and the plan are unaffected:
  - the risk rationale (l.28) still names "a step that changes the runner's loopback aliases (sudo, ephemeral runner)";
  - the reuse row (l.377) still lists `fake-mobile-server.py --host` for iOS tests;
  - the guidance (l.468) still says "Keep `fake-mobile-server.py` unchanged except what the test needs".

  Replace the first with the hosted ATS test target, and drop the other two.
- **N-4, run the hosted test without a hang risk.** Run the eight requests concurrently, or keep the 5 s per-request bound, so an unrouted allowed address cannot push the core-test step toward its job timeout. Use the attachment D-2 asks for (code and elapsed time per URL) as the API/E2E evidence for AC-001…AC-003.
- **Superseded by SR-006:** MP-002 and R-5/R-6 (alias reachability on the runner) no longer apply. The alias machinery is removed.

SR-005 implementation notes and recommendations (non-blocking):

- **N-3, `showCode`'s early return.** `showCode` returns at once when `readiness[way].address` is null (`phoneAccessStore.ts` l.325-326), which is exactly the allowable state. `allowThenConfirm` must branch before that line. Hold `codePhase = 'creating'` across the whole sequence (allow, re-check rounds, then code or take-back) so the button stays disabled throughout.
- **R-7, DS-005 arrow chain.** DS-005 has an inventory row but no arrow chain under "Primary Execution Spine(s)". D-6 steps 1-4 carry the same order, so this is form only. A one-line chain would keep the spec uniform: `Same Wi-Fi tab → checkAddresses (probeNodeIdentity) → wifiAllowOffer → press → allowThenConfirm → writeLocalNetworkAllowed(true) via keeper → re-check ≤3×1 s → createCode | writeLocalNetworkAllowed(false) + wifi.notConfirmed`.
- **Behavior note, not a finding.** `checkAddresses` moving to `probeNodeIdentity` also changes the Tailscale/VPN/company checks in two ways. A non-timeout failure now makes one extra opaque request (bounded by the same 2 s timeout, in parallel). An answer counts only when its `nodeId` passes `isNodeId`, which every real node ID does. Neither changes an approved outcome. The existing `phoneAccessStore.spec.ts` cases for those ways should still pass with the mocked probe.

SR-004 recommendations (non-blocking; adopt while implementing the D-2 delta):

- **R-5, pf as well as the application firewall.** The diagnostics record only `socketfilterfw` state. A drop by the packet filter (`pf`) gives the same "every alias times out" pattern with the application firewall off, which lands in O-3 with no cause. Adding `sudo -n pfctl -s info` and `sudo -n pfctl -s rules` (both read-only) to `host-precheck.txt` costs two lines and could save a round.
- **R-6, the executable O-1 allows.** `python3` on a macOS runner is usually a stub (`/usr/bin/python3`) or a framework launcher that re-executes the real interpreter (`…/Python.framework/…/Resources/Python.app/Contents/MacOS/Python`). The application firewall judges the binary that owns the listening socket, so allowing the stub may not unblock it, and O-1 would end in O-3. Allow the resolved executable of the running fake node, taken from its PID (`ps -o comm= -p <pid>`, or `lsof -p <pid>`), then restart it. On the ephemeral runner, `socketfilterfw --setglobalstate off` (CI only) is an equally acceptable, simpler O-1.

Accepted risks, unchanged: RSK-001 (early iOS 17.x CIDR), RSK-002 (Serve JSON on other platforms; Homebrew `tailscale` off the GUI PATH → `unreadable`, safe), RSK-003 (`100.64/10` = CGNAT), R-4 (the transport step gates releases; intended). The escalation triggers are in the design spec's Task Size section.

## Latest Authoritative Result

- Review Decision: `Pass`
- Material-Premise Gate: `Pass` (MP-001 addressed; MP-002 observed, with its fixes gated on diagnostic evidence; MP-003 handled by DEC-011; MP-004 covered by the escalation trigger until red first; MP-002 superseded by SR-006; the all-used cell accepted)
- Notes: `ARCH-REV-005`; SR-001…SR-006; `task_size: Medium`, `architectural_risk: High`. N-1 and N-2 (round 2) still apply if they are not yet resolved in the implementation.
