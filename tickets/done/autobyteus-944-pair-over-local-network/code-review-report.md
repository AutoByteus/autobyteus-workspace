# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-003)
- Investigation Notes Reviewed As Context: `investigation-notes.md`, where the requirements and design cite it
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-003)
- Supplemental Task Artifacts Reviewed As Context: None
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Design Review Report Reviewed As Context: `design-review-report.md`, round 2
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-001, ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: IR-001 ready for source review
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- API/E2E, delivery and failure fields: N/A

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: None. The change touches the access code's written shape, the mDNS record, one owner route and the pairing route choice.

## Review Scope

- Changed implementation and behavior reviewed: `git diff 3060fe3960 fb94197a58` (73 files outside `tickets/`): two Found queries, announced local addresses, `otherAddresses` in the access code, `localNetworkOf`, the order of offered addresses, and the Nodes page's look, pair, control and add paths.
- Files / areas reviewed: every changed server and web source file, every changed test, the changed docs and texts, the evidence logs and all five screenshots.
- Explicit exclusions: `autobyteus-web/generated/graphql.ts` (generated; IMP-08 checks it).
- Base: `origin/personal` is still `3060fe3960` and the branch merges cleanly, so the recorded checks stand.

## Use Cases And Behavior Basis

- Approved requirements basis understood: the owner picks the network by the row he clicks, and pairing, control and one-click Pair stay on it.
- Design spec's use cases and production paths verified against the implementation: Yes, all eleven.
- Design review report and round confirmed: round 2, ARCH-REV-002
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: None
- Remaining material ambiguity, if any: None

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `FoundNodes.onPrivateNetwork` and `onLocalNetwork` each leave out this node and paired nodes only; the store keeps the lists apart; each card also leaves out controlled nodes. The announcer's key holds the local addresses, so a changed address is announced again; the browser reads the address from the TXT record. | - |
| UC-002 | Confirmed | Row Pair → `needsLocalAllow` → `requestPair` at the row's address → `PeerPairing.pair`, which passes the answering address to `ownAddresses(toward)`; the other node keeps the first offered address that answers. | - |
| UC-003 | Confirmed | `useAddWithAccessCode` resolves the row's address with `accessCodeAddressFor` before the probe; an unnamed address returns before any request, and the card says so in its own words. | - |
| UC-004 | Confirmed | `nodeCollaborationConnector` asks `here.localNetworkOf` when it plans (prompt) and again in the pair step (route). `none` keeps the private-network route; otherwise no machine is sent. Pair, Pair again and Try again all pass through `pairDirect` or `request('finish')`. | - |
| UC-005 | Confirmed | `lookOnLocalNetwork` asks five times in turn and shows each answer; the card starts it on mount and ends it on unmount. The private list has its own query. | - |
| UC-006 | Confirmed | `reachableAddressesFor`: private, VPN, Tailscale, then the first local address; the others are the local addresses the node listens on and accepts. Same result on the app route and the control socket. | - |
| UC-007 | Confirmed | `requestPair` first cancels the same node's request under another row key; a failed cancel does not stop the second request. | - |
| UC-008 | Confirmed | A pasted code fills the field only when it is empty or still holds an earlier code's address; a cleared field means the default. A row that needs connecting uses its own address. | - |
| UC-009 | Confirmed | Private and VPN rows still send the machine and use `private:` keys; PN-04 and the one-click test hold. | - |
| UC-010 | Confirmed | One list each. | - |
| UC-011 | Confirmed | The launcher reads the socket fields it read before; a kept computer's code has no `otherAddresses`. | - |

## Supported Product Scenario And Reachability Gate (Mandatory)

The review relies on the requirements' own scenarios, UC-001 to UC-011, unchanged: each has its actor, entry, path and evidence there and in the design spec's Use Case Paths, and each is `Supported Normal Scenario` / `Use`.

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | The doc comment of `NodeNetwork` lost its type | Engineering contract: readable source | N/A, not a scenario | A reader of `LocalNetworkAnswer` sees two doc comments, one of them wrong; `NodeNetwork` has none | `autobyteus-web/types/remoteAccess.ts:10-17` | Promote | This ticket | Move the new type; see CR-001 |
| C-2 | A failed read of the allowed networks now means no access code, also on a private network | UC-006 | Needs a damaged or unreadable settings file, which no use produces | `AccessCodeService.current()` answers `null` | `AllowedLocalNetworkStore.isAllowed` rejects only then | Reject | - | Unsupported; a missing file reads as "none allowed" |
| C-3 | `load()` no longer refreshes the local list | UC-005 | Checked every caller | Callers are the page's own open (the card looks itself), VPN changes and the provider dialog; none of them changes what is on the local network | `PrivateNetworkCard.vue:266,407`, `ProviderSwitchDialog.vue:158`, `PrivateNetworkBlockedNotice.vue:40` | Reject | - | No event lost its refresh |
| C-4 | A plan made outside the dialog store could ignore `allowLocalNetworkFirst` | UC-004 | - | `nodeListStore` plans only `rename` and `changeAddress`, which have no pair step | `runWithoutConfirmation` in `nodeListStore.ts` | Reject | - | Not reachable |
| C-5 | The owner route `GET /rest/node-access/local-network` lacks a permission test | NAS-55 | - | `access-code.test.ts` asserts the route is the owner's only and answers for the address given | NAS-55 case in `access-code.test.ts` | Reject | - | Covered |
| C-6 | A local look that ends after "Allow", or both rows clicked in the same instant | UC-004, UC-007 | Needs clicks within milliseconds of each other | - | - | Reject | - | Contrived |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | UC table; IMP-07, 11, 12, 14, 16, 17, 22, 23 agree with the traces | None |
| Approved behavior-defining supplemental artifacts | 1 | N/A | None exist | None |
| Data contract followed | 2 | Pass | `otherAddresses` (optional, at most 8, strict) and TXT `addresses` are written and read as the design's contract says; server and web readers refuse the same malformed values | None |
| Persisted-data transition decision followed | 2 | Pass | No stored shape changes; codes live an hour, announcements are not stored | None |
| Reusable owned structures | 2 | Pass | `accessCodeAddressFor`, `foundPairKey`, `announcedTxt`/`announcedAddresses` each in one owned file | None |
| Shared-structure tightness | 2 | Pass | `ReachableAddresses`, `LocalNetworkAnswer`: no redundant field | None |
| Data-flow spine preserved | 3 | Pass | DS-001 to DS-007 run through the chosen owners in order | None |
| Off-spine concern clarity | 3 | Pass | Name lookup and address order stay at the edges that need them | None |
| Task design health assessment | 4 | Pass | The guess in the window was removed, as assessed | None |
| Ownership boundary preservation | 4 | Pass | "On my local network, and accepted?" is decided only in `NetworkAdmission`; the window asks | None |
| Existing capability reuse | 4 | Pass | `ip-network`, `needsLocalAllow`, `LocalAllowPrompt`, `requestPair` reused | None |
| Repeated coordination ownership | 4 | Pass | The held prompt has one owner, `nodeChangeDialogStore` | None |
| No unjustified duplication | 4 | Pass | The two access-code readers are the written contract's two sides, as before | None |
| Empty indirection | 4 | Pass | `NodeNetworkService.localAddresses()` (outside the design's file mapping) gives the announcer and the access code one reading of the same fact | None |
| Authoritative Boundary Rule | 4 | Pass | The route calls `NodeAccess.localNetworkOf`, never admission itself | None |
| Dependency graph | 5 | Pass | `pnpm check:module-cycles`, run here at HEAD: `new reciprocal folder pairs: 0`, `no finding`. Import diff: the one new runtime module edge is `server-addressing → node-access/domain/ip-network`, which the design allows; both forbidden edges are absent | None |
| Visible dependencies | 5 | Pass | All new collaborators arrive from the composition roots | None |
| Interface clarity | 6 | Pass | Each new query, route and method has the subject the design's interface table gives it | None |
| Separation of concerns | 7 | Pass | - | None |
| File placement | 7 | Pass | - | None |
| Layout judgment | 7 | Pass | No new source file | None |
| Naming and readability | 8 | Fail (Low) | CR-001 | Move the type |
| Patch-on-patch complexity | 9 | Pass | - | None |
| Test scenarios and assertions clear | 11 | Pass | Cases carry their AC. The one supplied fact (`accepted` in the one-click test) is stated in the file header with its reason, and a second case runs the real answer | None |
| Fixtures and helpers | 11 | Pass | The two-node helper gains one `host` option | None |
| No stale tests | 11 | Pass | The once-rule and `alreadyListed` cases are gone | None |
| Tests outside the picked groups | 11 | Pass | None | None |
| Added or renamed tests placed and named | 11 | Pass | `tests/unit/node-access/reachable-addresses.test.ts`: folder right, name right | None |
| Catalog entries and check | 11 | Pass | `pnpm check:test-catalog`, run here at HEAD: `3719 test files in 65 groups, 717 folder lines; OK` | None |
| API/E2E readiness | 11 | Pass | Built, type-checked, fresh-start build done (IMP-21) | None |

The implementer's five calls:

1. "Code read" only for an address the code names: right. It follows REQ-006 better than the design's wording, which promised control at an address Add refuses.
2. `localAddresses()`: right, see Empty indirection.
3. The local row's Pair is also off while the private row asks: right; UC-007 is symmetric.
4. AR-007, the cleared field: done, in the code and in the AC-009 spec.
5. `peer-pairing.ts` at 494 lines: under the limit, three lines added.

## Source File Size And Structure Audit (If Applicable)

Non-empty lines at `3060fe3960` and `fb94197a58`. No changed file is over 500 and no change passes 220 lines. The largest and most changed files:

| Source File | Before | After | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/src/remote-collaboration/pairing/peer-pairing.ts` | 491 | 494 | Pass | Pass (+6 -3) | Pass | Pass | None | None |
| `autobyteus-web/components/settings/nodes/NodeRow.vue` | 428 | 439 | Pass | Pass (+16 -5) | Pass | Pass | None | None |
| `autobyteus-web/components/settings/nodes/PrivateNetworkCard.vue` | 435 | 439 | Pass | Pass (+12 -8) | Pass | Pass | None | None |
| `autobyteus-web/stores/privateNetworkNodesStore.ts` | 310 | 353 | Pass | Pass (+62 -17) | Pass | Pass | None | None |
| `autobyteus-web/services/nodeCollaboration/nodeCollaborationConnector.ts` | 236 | 248 | Pass | Pass (+22 -10) | Pass | Pass | None | None |
| `autobyteus-server-ts/src/remote-access/services/node-network-service.ts` | 218 | 225 | Pass | Pass (+8 -0) | Pass | Pass | None | None |
| `autobyteus-server-ts/src/compositions/node-access-composition.ts` | 156 | 203 | Pass | Pass (+78 -27) | Pass | Pass | None | None |

The other changed source files are under 210 lines, with at most 43 added lines.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | A node on an older release, without TXT `addresses`, is not listed; the library's address records are not used instead |
| No legacy old-behavior retention in changed scope | Pass | `foundNodes`, the once rule and the 1.5 s / 0.8 s waits are gone |
| Dead code removed in the touched files and modules | Pass | Search for the removed names finds nothing. The unused-code scan of the changed files finds only an `os` import in two test files; both were there on the base |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change
- Why: the access model, private network, collaboration and settings docs, the glossary and the design cases describe the changed behavior and match the code.
- Files or areas likely affected: none left

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| MP-001 to MP-004 | Confirmed | - |

New or reclassified premises: None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | None |
| 2 | `Data Contract And Data-Model Tightness` | 10 | None |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | None |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | None |
| 5 | `Dependency Graph And Direction` | 10 | None |
| 6 | `API / Interface / Query / Command Clarity` | 10 | None |
| 7 | `Separation Of Concerns And File Placement` | 10 | None |
| 8 | `Naming Quality And Local Readability` | 9.5 | CR-001 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | None |
| 10 | `Cleanup Completeness` | 10 | None |
| 11 | `Tests And API/E2E Readiness` | 10 | None |

Overall: 9.95 / 10.

## Findings

### CR-001 — Low — category 8 — a doc comment sits on the wrong type

- Protects: readable source; candidate C-1.
- Problem: `LocalNetworkAnswer` was inserted between `NodeNetwork` and its doc comment. At `autobyteus-web/types/remoteAccess.ts:10` the comment "One node's report of the network of the computer it runs on" now stands above the new type's own comment (lines 11 to 14), and `NodeNetwork` (line 17) has none.
- Required action: move lines 11 to 16 above line 10. No behavior changes.
- Classification and owner: `Local Fix`, implementation. It does not hold the review; it can go in with the next change to this branch.

## Follow-ups

- Follow-ups this review added: None

## Classification

N/A, the review passes.

## Recommended Recipient

- `/api_e2e_engineer`, then an informational message to `/implementation_engineer`

## Residual Risks

- Two real computers on one network, both also on a private network, have not been tried. This is the user's own setup and the reason for the ticket: on one computer a node's own address answers `none`, so AC-010's local route ran with that one answer supplied (IMP-16).
- Control from a local row, and Add node with a typed local address, have not been run in the packaged desktop app, whose main process attaches the owner credential to the request.
- The user's constraints hold in the commits: the secret scan passes, the logs and screenshots show invented names and addresses, and the only test that announces on the network uses `_autobyteus-test._tcp`.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95 / 10; below 10: category 8 (9.5, CR-001)
- Failure Origin: N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: checks run here at HEAD: module cycles, test catalog, secret scan, unused-code scan, merge check against `origin/personal`. No recorded test was rerun.
