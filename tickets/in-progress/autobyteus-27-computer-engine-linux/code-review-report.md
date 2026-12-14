# Code review — autobyteus-27 / Mac -800 · CRR-007

**Fail · 9.7/10 · Design Impact → Solution Designer.** The retry, the grant reuse, the kept start's cancellation and the asking side's input checks are correct and well tested. One High finding, CR27-003: `/rest/remote/pair` needs no authentication. Any caller that reaches it without a grant (the request-ID form) now gets back the per-address probe outcome for up to 8 addresses it chooses. From this node's network position that tells it whether a port is closed, filtered or serving HTTP, and whether a host name resolves. Before this change the answer gave no reason. The design asks for the reasons "on every path into `receivePair`", so the fix belongs in the design. Computer pairing always uses a grant and does not need the reasons on the no-grant path.

## Review Round Meta

- Review entry point: **Implementation Review**, round 7, 2026-12-14. Current revision **CRR-007** in [code-review-revision-record.md](code-review-revision-record.md). Prior: CRR-006 Pass (IR-005, Computer Engine extension), CRR-005 Blocked (failure origin, F27-IMAGE / F27-SUPERVISION).
- Trigger: /implementation_engineer [IR-006](implementation-handoff.md) ([revision record](implementation-revision-record.md)), SR-036 / DI-27-pair after API-13 RLY-02 failed once with `PAIR_ADDRESS_UNREACHABLE`.
- Context read: [requirements](requirements-doc.md) SR-012 (AC-002), [investigation](investigation-notes.md) L49–L51, [solution history](solution-revision-record.md) SR-036, [design](design-spec.md) § SR-036 "Revision for ARCH-REV-008", [design review](design-review-report.md) and [architecture record](architecture-review-revision-record.md) ARCH-REV-008 Fail → ARCH-REV-009 Pass (AR27-009…012), [SR-036 review handoff](handoff-architecture-sr036.md), [execution gate](handoff-execution-gate.md), [follow-ups](follow-ups.md), [base integration](handoff-base-integration-2026-12-14.md). API-REV-001 and DR: not applicable to this round.
- Review scope: **Full Review of the SR-036 delta.** A different area (server pairing) from CRR-006's extension delta, with a changed shared data shape (error details, 409 answer). The full structural checks and scorecard ran on it. Earlier source results for the extension (CRR-004/006) are untouched: no E or extension change this round.

## Routing Classification Review

- Task size **Medium** (package; SR-036 alone Small), architectural risk **High**: confirmed. The change is on the shared pairing path that user pairing and the private-network path also use, and it changes an unauthenticated route's answer. Independent source review required: Yes.

## Review Scope

- W `design/autobyteus-27-computer-engine-linux`. Source `8e471b5504..ba5ed1d174` (4 source files +118/−23, 6 test files +248/−6). Reviewed at HEAD `4ca30ba325`, then rechecked at `391af6096d`. Its two later commits (`08c8b446bc`, `391af6096d`) change only the web probe's paths and ticket notes. These HEADs merge origin/personal `0de9c32a7c` (merge `209ad80924`, then `d3d3c0084c`, `6386abf894`). `git diff ba5ed1d174 HEAD` is empty for the four source files, and `git diff 0de9c32a7c HEAD -- autobyteus-server-ts/src` is exactly the SR-036 delta.
- Files: `src/remote-collaboration/domain/remote-collaboration-settings-error.ts`, `src/remote-collaboration/pairing/peer-pairing.ts`, `src/computers/computer-pairing.ts`, `src/computers/computer-kept.ts`. Callers traced: `api/rest/remote.ts:129–145`, `api/security/node-route-permissions.ts:58–68`, `channel/peer-client.ts:146–151,364–399`, `channel/peer-pairing-client.ts:35–69`, `api/graphql/types/remote-collaboration-settings.ts:104–110`, `computer-temporary.ts:191`, `computer-kept.ts:287–356`.
- Method: I read the source, the tests and the retained evidence. I built an import graph of the four files at `8e471b5504` and at HEAD with the TypeScript parser (absolute Node 22.23.2, `env -i`, read-only). No product run, test, build, VM or scratch. CR27-003 is established by **reading** (not reproduced): the route, its exemption, the request-ID branch and the probe messages are cited below.
- Exclusions: E / Computer Engine extension (unchanged), live pairing, Mac parity.

## Use Cases And Behavior Basis

Approved basis: SR-012 AC-002 (a computer With AutoByteus starts paired). The design's SR-036 walk table is the expected behavior.

| UC / walk | Status | Implementation path and evidence |
| --- | --- | --- |
| UC-003 temporary, With AutoByteus: miss then pair | Confirmed | `computer-temporary.ts:191` → `ComputerPairing.pair` (`computer-pairing.ts:151–176`): one grant (:155–162), loop with `refusedCode === "PAIR_ADDRESS_UNREACHABLE"` (:170–172), 2 s `sleep` (:174), at most 3 attempts. No signal, as designed. Grant not consumed on 409 (`peer-pairing.ts:301–306`: deleted only after an answering address). |
| UC-008 kept: Stop/Remove/Off during the pause | Confirmed | `computer-kept.ts:333` passes `signal` (from :288). `sleep` rejects with `signal.reason` on abort (`computer-pairing.ts:46–51`). The sequence's catch maps an aborted signal to `interrupted` (:347), as for its other steps. |
| Three misses | Confirmed | `failed(error)` keeps the prefix and appends the joined reasons (:153–154,172). Temporary cleanup and the kept catch are unchanged. |
| Other refusals not retried | Confirmed | `missed` is false for every other code, for a refusal with no code and for non-settings errors (:171). |
| User / private-network pairing: answering side lists reasons | Confirmed as designed, but see CR27-003 | `receivePair` → `answeringAddress` (:435–444) → `noAddressAnswered` (:112–119), on both the grant and the request-ID branch. |
| Asking side keeps code and validated entries | Confirmed | `refusalOf` (:488–496) → `refusalDetails` (:131–141). GraphQL spreads `details` after `code` (`remote-collaboration-settings.ts:108`); the key `refusedCode` does not collide with `code`. |
| UC-001/002/004/005/006/007/009 | Passing through, not touched | No change to their code. |

Behavior basis: **Confirmed**. The approved outcome is implemented as designed. CR27-003 concerns a security consequence of the design, not a behavior contradiction.

## Supported Product Scenario And Reachability Gate

| ID | Use case / contract | Kind | Initiator | Goal / event | Entry | Shape | Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| P1 | UC-003/008, AC-002 | System | Agent or owner creates/starts a computer With AutoByteus | Computer's node pairs despite one transient miss | `create_computer` / kept Start | Normal | start → `ComputerPairing.pair` → `PeerPairing.pair` (grant) → computer node `receivePair` → 409 or 200 | Pairs on a later attempt; a lasting miss fails with reasons | design SR-036; L49–51 | Supported Normal | Use |
| P2 | UC-008 | User | Owner | Stop / Remove / Off during a kept start | Settings / tool | Explicit Edge | kept sequence → pause → abort | Ends at once, no further attempt | design walk row 4; AR27-009 | Supported Explicit Edge | Use |
| P3 | 661 contract §2; `node-route-permissions.ts:61–65` | Contract (security posture) | **Any party that reaches the node's remote access**, no credentials | A pair request from a node this app does not control (request-ID form) | `POST /rest/remote/pair`, exempt | Normal | `remote.ts:141` → `receivePair` (:280–302): identity syntax only (:158–160), request ID pattern (:297), then probes ≤8 offered addresses (:147, :301) → 409 body returned verbatim (`remote.ts:138–139`) | Asker learns only that it was refused | `peer-pairing.ts:163–175` doc: "A node this app does not control"; exempt list | Supported Normal (security contract applies) | Use |
| P4 | design Change 2 | Contract | Peer the owner chose to pair with | Answers a 409 with an oversized or odd body | peer answer | — | `refusalOf` | No throw; fields dropped or cut | design Change 2 | Supported Explicit Edge | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Scenario | Trigger | Path / consequence | Evidence | Disposition | Scope | Reason / response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C1 | The no-grant pair route now returns, for each of up to 8 addresses the caller chooses, what this node saw when it probed: "nothing answers at that address and port", "did not answer in time", "host name cannot be found", "is not an AutoByteus node" (something answered HTTP), relay detail. Before, the 409 text was fixed. | P3 | Unauthenticated `POST /rest/remote/pair` with a made-up identity, a valid-pattern `requestId` and 8 addresses, e.g. `http://127.0.0.1:5432`, `http://10.0.0.7:8080`, `http://intranet.local:80` | `receivePair` :297 passes, :301 probes, :302 `noAddressAnswered(failures)` → body `addresses[]` + message (`remote.ts:139`). Messages from `peer-client.ts:146–151,367–388`. Result: an unauthenticated closed/filtered/open/HTTP and DNS oracle over the node's loopback and LAN, 8 targets per request, ≤5 s each. Before the change, timing told only whether the probe hit the 5 s timeout. | Read: code above; test `peer-pairing.test.ts` (remote-collaboration/remote-collaboration) "B's 409 names each offered address…" shows the shape; the grantless `a.pairing.pair({ address: b.address })` case at its :216 takes the same branch | **Promote → CR27-003** | This ticket | The change adds this disclosure. High (security in scope). Design Impact: the design asks for it on every path. |
| C2 | The asking side casts a peer's `code` string to `RemoteCollaborationSettingsErrorCode` (`peer-pairing.ts:134`). | P4 | — | No reader on the asking side keys on an entry's `code`. `ComputerPairing` reads only `refusedCode`. GraphQL passes it on; the web ignores unknown extensions. | Read | Reject (no consequence now) | — | The design itself says both "existing codes only" and "strings". Suggestion for the SD revision: type received entries' `code` as `string`, or check it against the known codes. |
| C3 | The asking side does not bound a peer's `address` or `code` length (implementer's question). | P4 | A paired-to peer sends huge strings | The 409 body's `message` was already unbounded before this change (`peer-pairing.ts:494`; `peer-pairing-client.ts:64` reads the whole body). The peer is one the owner chose. | Read | Reject (not grown, contrived) | — | Design gives no bound; accepted reading. |
| C4 | `addresses` accepted all or nothing (implementer's question). | P4 | — | Matches Change 2 ("accepted only as an array … Anything else is dropped"). | Read; tests :497–520 | Reject (correct reading) | — | — |
| C5 | Non-retried failures are also logged once. | P1 | — | Matches "Each failed attempt is logged". | `computer-pairing.ts:169` | Reject | — | — |
| C6 | The probe itself is an unauthenticated outbound GET to caller-chosen addresses (before this change too). | P3 | — | Fixed path `/rest/remote-access/status`, no content returned. Pre-existing 661 design. Only the disclosure that CR27-003 adds is this change's. | Read | Reject as a separate finding | — | Context for CR27-003; no follow-up raised. |

## Structural / Design Checks

| Check | Cat | Result | Evidence | Required action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | **Fail** | CR27-003. The P1/P2 walks are correct: loop :163–175, abortable `sleep` :46–51 (listener removed on timeout, timer cleared on abort, already-aborted rejects), `throwIfAborted` before each attempt, attempt in flight not cut. | CR27-003 |
| Matches behavior-defining supplements | 1 | Pass | Design Changes 1–3, walk table, the four-file limit | — |
| Data contract | 2 | Pass | `PairAddressFailure` (settings-error.ts:28–37) exactly as designed. `refusedCode` ≤64, `addresses` ≤16, `message` ≤300, `reason` only if known (:35–40,124–141). The security problem is where the shape is sent (CR27-003, cat 1), not the shape itself. | — |
| Persisted-data transition | 2 | Pass | Not Affected: nothing stored. | — |
| Reusable owned structures | 2 | Pass | One failure type in the domain file, imported by both sides. | — |
| Shared-structure tightness | 2 | Pass | Two optional detail fields, one closed entry type. | — |
| Data-flow spine | 3 | Pass | start → ComputerPairing → PeerPairing → receivePair → answeringAddress; the retry sits with the computer pairing owner. | — |
| Off-spine concerns | 3 | Pass | Logging via the existing `createServerLogger("computers")` (same as `computer-kept.ts:22`, `computer-temporary.ts:24`). | — |
| Task design health | 4 | Pass | No Refactor Needed holds; owners kept. | — |
| Ownership boundaries | 4 | Pass | The probe owner reports reasons. Only `ComputerPairing` decides the retry. `PeerPairing.pair` keeps a single attempt. | — |
| Capability reuse | 4 | Pass | Reuses the probe's own errors; `PROBE_FAILURE_TEXT` stays private. | — |
| Repeated coordination | 4 | Pass | One retry policy, one caller-agnostic owner. | — |
| Duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | No new layer. | — |
| Authoritative Boundary Rule | 4 | Pass | `computers` uses `PeerPairing` (via `deps.pairing`) and the domain error type only. | — |
| Dependency graph | 5 | Pass | Parser (base `8e471b5504` vs HEAD): added exactly `computer-pairing.ts → ../logging/server-app-logger.js` and `→ ../remote-collaboration/domain/remote-collaboration-settings-error.js`, none removed. These are the design's two planned edges (AR27-011). The domain file imports only `../channel/transport-failure-reason.js` (type), so no new cycle. [IMP-25](evidence/IR-006/IMP-25-module-cycles.log): 0 new reciprocal folder pairs; one new edge inside the existing 242-member depth-2 group, accepted. It follows the spine direction (computers → remote collaboration). The merge does not change these four files or their imports, so IMP-25 stands. | — |
| Visible dependencies | 5 | Pass | Logger is a process-wide read-only value (allowed); the pairing owner is still injected. | — |
| Interface clarity | 6 | Pass | `pair(session, peerName, signal?)` mirrors `connect(…, signal?)`; one subject. | — |
| SoC / file responsibility | 7 | Pass | See audit. | — |
| Placement | 7 | Pass | — | — |
| Flat vs over-split | 7 | Pass | — | — |
| Naming | 8 | Pass | `refusedCode` vs `code` keeps the GraphQL extension unambiguous. `PairAddressFailure`, `noAddressAnswered` and `probeFailure` say what they hold. | — |
| Patch-on-patch | 9 | Pass | — | — |
| Test scenarios | 11 | Pass | Every Change 1 row (8 addresses incl. relay-unavailable and fallback); `refusalOf` validation incl. 17 entries, unknown reason, long message, odd code; retry with the same grant; 3 misses; 6 no-retry cases; abort during pause, during attempt, before first; kept Stop with the real `ComputerPairing` and fake timers; temporary path to its bound; GraphQL extensions. IMP-20/21 show the tests fail on the old code and on a dropped signal. | — |
| Fixtures / structure | 11 | Pass | `makeNode({probe})` is a small extension of the harness; the real `ComputerPairing` is used inside the kept and manager harness cases. | — |
| No stale tests | 11 | Pass | The old fixed-message assertion was updated, not kept. | — |
| Test plan: tests outside picked groups | 11 | Pass (catalog arrived with the merge) | The handoff planned before the catalog (N/A at `ba5ed1d174`). At HEAD all changed tests sit in catalog folders: `tests/unit/computers/` (TEST-CATALOG.md:795) and `tests/unit/remote-collaboration/remote-collaboration/` (:851). | — |
| Test plan: placement / names | 11 | Pass | `peer-pairing.test.ts` and `pairing-settings-resolver.test.ts` moved by the SD merge into their group folder; names say what they prove. | — |
| Test plan: catalog check | 11 | Pass | SD base integration: `pnpm check:test-catalog` OK (3598 files, 65 groups). | — |
| API/E2E readiness | 11 | Not ready | Blocked on CR27-003 (design first). The suggested RLY-02 ×5 plan in the handoff stays valid for the corrected build. | — |

## Source File Size And Structure Audit

| File | Before | After | >500 | >220 delta | SoC | Placement | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| `remote-collaboration/pairing/peer-pairing.ts` | 426 | 479 | Pass (close: the next addition needs a split, as the handoff notes) | Pass | Pass | Pass | Pass |
| `computers/computer-pairing.ts` | 181 | 202 | Pass | Pass | Pass | Pass | Pass |
| `remote-collaboration/domain/remote-collaboration-settings-error.ts` | 46 | 60 | Pass | Pass | Pass | Pass | Pass |
| `computers/computer-kept.ts` | 378 | 378 | Pass | Pass | Pass | Pass | Pass |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No compatibility mechanisms | Pass | New optional fields; an old answering image without `addresses` still carries `code`, so the retry applies. No version branch. |
| No legacy behavior kept | Pass | Fixed 409 text replaced. |
| Dead code removed | Pass | Old `sleep` replaced and all three callers still use it (:83, :137, :174); old boolean probe result replaced. |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: **Yes**, for delivery sync: `autobyteus-server-ts/docs/modules/remote_collaboration.md` (409 answer) and `docs/modules/computers.md` (pairing retry). The handoff lists both. Their content should follow the corrected CR27-003 design.

## Additional Material Premise Validation

None beyond C1 (CR27-003) above; ARCH-REV-008/009 premises (409 does not consume the grant; sequential reuse) confirmed at `peer-pairing.ts:291–306`.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 7 | CR27-003 (High) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — |

Overall **9.7/10** (summary only). The pass bar is 9.2 in every category; category 1 is at 7, so the review fails.

## Findings

### CR27-003 · High · category 1 · Design Impact → Solution Designer

- **Protects:** the node's exempt-route security posture (`node-route-permissions.ts:61–65`: the pair route is open because "the asking node is not a peer yet; a grant or an outstanding request decides"), 661 contract §2, and the ticket's unchanged security constraints ([investigation](investigation-notes.md):282, "same approved use cases and security constraints"). Candidate C1, scenario P3.
- **Problem:** `receivePair` (`peer-pairing.ts:280–302`) answers `noAddressAnswered(failures)` on the **request-ID** branch too. That branch requires only a well-formed identity (:158–160, any self-made key) and a request-ID pattern (:297), and it probes before any owner decision. The route sends the body unchanged (`remote.ts:136–141`). Each entry's message comes from `fetchNodeId` (`peer-client.ts:146–151,367–388`) and tells closed apart from filtered, unresolvable name, an HTTP service that is not AutoByteus, and relay detail. So anyone who can reach an exposed node can use it to classify up to 8 chosen addresses per request on the node's loopback and LAN, and to check which internal host names resolve. Before SR-036 the 409 text was fixed and gave nothing away beyond timing.
- **Why design:** design § SR-036 Change 1 says "This applies on **every** path into `receivePair`, including the private-network form with a `caller`", and the walk row "User or private-network pairing" expects the list. The implementation follows the design. ARCH-REV-009 did not consider the unauthenticated asker.
- **Proportionate response (for SD to decide):** return the per-address reasons (the `addresses` field and the joined reasons in `message`) only to an asker that presented a grant valid for its node ID. That grant is checked at :291–296, before probing, and this node's owner issued it for that node. The request-ID form keeps today's fixed text. This keeps every SR-036 diagnostic that matters: computer pairing (`computer-pairing.ts:155–166`) and one-click own-node pairing always use a grant, and the retry needs only `code`, which the request-ID path already has. In a revised design, also settle C2: type a received entry's `code` as `string`, or check it against the known codes. Expected implementation size: `noAddressAnswered` takes whether a grant was presented, plus one request-ID test that asserts the fixed text and no `addresses`.
- **Evidence kind:** Read (paths cited); not reproduced against a live node.

## Follow-ups

- Follow-ups this review added: None. (C6, the pre-existing blind probe, needs no follow-up; FU-27-02 remains open and unrelated.)

## Classification

- **Design Impact**: the approved SR-036 design sends per-address probe outcomes to unauthenticated askers.

## Recommended Recipient

- /solution_designer (Design Impact). After the design revision: implementation, then source review again (targeted on CR27-003), then API/E2E.

## Residual Risks

- Real pairing from inside a computer, real probe reasons and timing are unproven until API/E2E (RLY-02 ×5, RLY-03…07, item 5) on rebuilt node images.
- The root cause of the single API-13 miss is still unknown. The retry covers a transient miss only.
- The Mac parity check before merge stays required: the pairing path is shared.
- FU-27-02 (server typecheck without the frontend SDK) stays open. The SD's merged-tree typecheck passed at baseline.
- The implementer disclosed using `/tmp` for some IMP runs, against the execution gate, and has since removed those files. It does not affect source correctness; the gate owner tracks it.
- F27-IMAGE and F27-SUPERVISION (CRR-005) remain as recorded; this review neither changes nor clears them.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

## Latest Authoritative Result

- Review Decision: **Fail**
- Review Entry Point: Implementation Review (round 7, CRR-007)
- Supported Product Scenario Gate: Pass
- Material-Premise Gate: Pass
- Score: **9.7/10**; category 1 = 7 (CR27-003 High); all others 10
- Failure Origin: N/A
- Recommended Recipient: /solution_designer (Design Impact)
- Notes: No API/E2E start. Classification Medium / High unchanged. No live execution, merge or release authorized.
