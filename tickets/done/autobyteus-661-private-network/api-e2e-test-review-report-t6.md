# API/E2E Test Review and Cumulative Re-Audit — autobyteus-661 slice T-6

## Round Meta

- Review: post-API/E2E test review plus the promised full architecture re-audit of the cumulative T-6 change (CRR-038).
- API/E2E result: `Pass` (API-REV-015). Product 079f5a4cdc, test fix 7c51154e41.
- Re-audit scope:
  - the whole T-6 change from 4be6fe2177 (before T-6 part a) to 079f5a4cdc, web and server source;
  - T-5's workspace code that lives in the same files (REQ-017).

## Test-Code Review

| File | Result | Notes |
| --- | --- | --- |
| `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` (7c51154e41) | Pass | NAS-08 not joined pins `possiblyBlocked: []`. The new joined case uses a real `PrivateNetworkReachability` and covers the current-peers read (rename, unpair); the binding is released in `finally`. API/E2E's mutation check failed the case as expected. Reran: 4/4. |

- Other round commits touch only the ticket folder (evidence, probes, reports). No other durable test code changed.

## Cumulative Re-Audit

| Check | Result | Evidence |
| --- | --- | --- |
| One owner per fact (P11) | Pass | Route: `PrivateNetworkProxy` (both sessions). Credential lifetime: `NodeConnectService` (main decides; windows report). Own or teammate: `peer.relation`. Possibly blocked: `PrivateNetworkReachability`, read against the current peers. Access state: main's states via `onNodeAccessChanged`. |
| Boundaries | Pass | No credential reaches a window. The relay credential goes only to its own 407. Main-process node requests have no global-fetch fallback. |
| Duplicated rules | Accepted, recorded | The REQ-017 rule exists twice: the node classifies its own peer requests (server `PrivateNetworkReachability.classify`), and the window classifies its own probes against the embedded node's machines (`classifyOnPrivateNetwork`). They are different requesters in different processes, with no shared runtime module between server and web. Each is 3 lines, cross-referenced and tested on both sides. A shared API would add a round-trip per probe for no gain. Decision: keep, with the cross-references. |
| Dead code | Pass | New exports all have production users. `NodeCollaborationSwitch.vue` was removed earlier. |
| Texts | Pass | No raw transport or status text. No "you's" (the `othersAccount` guard). `who()`'s remaining "you" goes only into non-possessive texts ("added by you"). |
| `>500` effective lines | **Fail: CR-661-01** | `autobyteus-server-ts/src/remote-collaboration/channel/peer-client.ts`: 493 on origin/personal, 495 before REQ-017, **504 at 079f5a4cdc**. REQ-017 (1a392fa159) took it over 500. |
| `>500` others | Pass | `build-studio-server.ts` 498, `electronApplication.ts` 478 effective (499 lines with blanks), `peer-pairing.ts` 398, `NodeRow.vue` 397 |
| `>220` delta | Pass, reviewed | `PrivateNetworkCard.vue` (+336, now 320) and `privateNetworkNodesStore.ts` (+321) are new, cohesive owners (the card's sections; the private and local network state on Manage Nodes). Reviewed in CRR-018. |

### CR-661-01: REQ-017 took `peer-client.ts` over the 500-line limit (Local Fix, implementation)

- Missed by my CRR-023 (no size check in the targeted round).
- Required: the private-network part of the unreachable answer belongs to its owner.
  - Move the classification and its wording out of `PeerClient`'s catch into `PrivateNetworkReachability`: for example, `reachability.explain(peer, transport)` returning `{reason, detail}`, with `POSSIBLY_BLOCKED_TEXT` and the offline text living there.
  - `PeerClient` then only calls it and builds the refusal, so the file is back under 500.
  - No behavior change.
- Tests: the existing `private-network-reachability.test.ts` and the remote-collaboration unit tests pass unchanged (the agents' refusal texts stay identical).

## Result

- Decision: `Fail`, Local Fix (implementation): CR-661-01. The test code passes.
- Recommended Recipient: `/implementation_engineer`. Then my targeted review. Then API/E2E reruns the server suites covering peer requests (remote-collaboration, private-network) and the REQ-017 node-side case, since the code moved. Then delivery.

## Targeted Review of the CR-661-01 Fix (CRR-039): 8faf971b83 (IR-009c)

- Scope: 8faf971b83 only (`peer-client.ts`, `private-network-reachability.ts`, its test).
- Reran `tests/unit/remote-collaboration` and `tests/unit/private-network`: 39 files, 282 tests, all pass.

| Check | Result | Evidence |
| --- | --- | --- |
| The REQ-017 wording and classification live with their owner | Pass, resolved | `PrivateNetworkReachability.explain(peer, transport)` → `{reason, detail}`; `POSSIBLY_BLOCKED_TEXT`/`OFFLINE_TEXT` live there; `PeerClient`'s catch only calls it and builds the refusal |
| No behavior change | Pass | Same reasons and texts; with no reachability, the transport's reason and detail stand; existing tests unchanged; the new `explain` test pins the words |
| Size | Pass | `peer-client.ts` 498 effective lines (was 504); `private-network-reachability.ts` 64 |

- Note (not a finding): the `fetchNodeId` guard was folded onto one 169-character line. Without it the file would be at 500, still within the limit. The fold isn't needed and only saves lines, so the next change to that function should restore the block form. There is no lint rule for it here.

### Result

- Decision: `Pass`. CR-661-01 is resolved, and the cumulative T-6 re-audit (CRR-038) has no open findings.
- Recommended Recipient: `/api_e2e_engineer` (rerun the peer-request suites and the REQ-017 node-side case on 8faf971b83, then delivery through the post-API/E2E review); `/implementation_engineer` gets an informational notice.

## Final Post-API/E2E Review (CRR-040): API-REV-016 on 8faf971b83

- API/E2E `Pass`:
  - server suites, 61 files and 420 tests, typecheck at baseline;
  - REQ-017 node side on a packaged desktop: possiblyBlocked (the same row text), offline, and an answer clearing it;
  - the proxy guard is clean.
- Durable test code changed: none (d604252271 touches only the ticket folder). Test-code review: `Not Applicable`.
- The notice above the Private Network page was not rerun (the stack uses the `pn-real` stand-in). Accepted:
  - its only input from the node, `privateNetwork.possiblyBlocked`, was checked;
  - its component and texts are untouched by 8faf971b83;
  - it was proven end to end with the real extension in T-5 (API-T5-17n).
- The agent-facing refusal texts are pinned exactly by the `explain` unit case.

### T-6 Complete

- Final workspace head for T-6 and T-5's workspace part: **8faf971b83** (with the API/E2E ticket commit d604252271).
- Code review: CRR-018, -019, -022, -027, -029, -031, -034, -036, -037, -038, -039, -040.
- API/E2E: API-REV-008, -010, -012, -014, -015, -016.
- No open findings.
- Accepted and recorded:
  - O-T6-1, O-T6-2;
  - the REQ-017 rule's two copies (node and window).
- Notes for the Solution Designer and delivery:
  - DS-7 wording ("Window fetch" → also the main process's node requests);
  - the optional own-node Unpair wording;
  - `electronApplication.ts` is at 478 effective lines (499 with blanks): the next growth must split it;
  - the one-line `fetchNodeId` guard in `peer-client.ts` should go back to block form at the next change there.

### Result

- Decision: `Pass`.
- Recommended Recipient: `/delivery_engineer` (T-6 complete; the integrated "whole ready" message stays with the Solution Designer).
