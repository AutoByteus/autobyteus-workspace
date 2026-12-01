# Code Review Report — autobyteus-661 build slice T-6 (Manage Nodes)

Slice T-6's canonical report; the other slices keep their own. All share `code-review-revision-record.md`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements: `requirements-doc.md` (REQ-020 sections, REQ-021 app side, REQ-022 Controlled by; UC-013, UC-014; 661's REQ-008/010/012/016/018/019 on the page)
- Product specs (normative): `extensions-ui-516/ui-ux-spec.md` (Manage Nodes, Docker Guide) and `private-network-661/ui-ux-spec.md`; design repository @ personal 69f0ad18
- Design: DS-7 / AR-004 (the desktop's proxy)
- Solution Designer's decisions 2026-11-30: option (a); Controlled by choice (a); catalog wording; O-T7-2; the evidence allowlist
- Implementation handoff: `implementation-handoff-t6.md` (IR-008); plan `t6-plan.md`
- Current Code Review Revision ID: `CRR-019`. Round 2, `Targeted Delta Review` of 46c1160a6d (IR-008a); round 1 (CRR-018) was a `Full Review`.
- Round 2 scope: `privateNetworkNodesStore.ts`, its spec and `docs/settings.md` only; round 1's other checks carry forward.
- Commits reviewed (pushed up to 14d6af47f5):
  - web: c7b7087fde (a), dbdbab8bcd (b1), 30c3a30b01 (b2), 32125ac85c (d), e16624f693 (e), e62f2edcf9 (f), 290fef4cd8 (g), a24aec2d31 (h), d6c28430ee (i), 71019b1673 (j);
  - server: 3d623e3f54 (c);
  - docs: ead2afa03d;
  - probes: 3af459c004, 14d6af47f5;
  - launcher: 057dbf306c;
  - gate: 27dcd70bb1.

## Routing Classification Review

- `Large` / `High`. Confirmed: the desktop's proxy and its relay credential, owner-credential listing and revocation, pairing controls across nodes, and a broad UI rewrite.

## Upstream Behavior And Production-Path Basis Confirmation

- Behavior-basis status: `Confirmed`, except CR-T6-001.

| Behavior | Status | Evidence |
| --- | --- | --- |
| DS-7/AR-004: app windows reach private addresses through the embedded node's relay while joined | Confirmed | `PrivateNetworkProxy`:<br>• the PAC lists exactly the machine list's IPv4 addresses (validated, deduplicated, sorted) → `PROXY 127.0.0.1:<relay>`, everything else DIRECT;<br>• not joined, no relay or no address → `mode: direct`;<br>• set on `session.defaultSession` only, the app windows' session that the credential attacher also uses; the in-app and agents' browser uses its own partition (`browser-session-profile.ts:14`), so it gets neither the PAC nor the credential (NA-8);<br>• `app.on('login')` answers only `isProxy` on 127.0.0.1 at the relay port with `autobyteus:<credential>`;<br>• refresh every 15 s and on node restart; stop sets direct. |
| REQ-022: Controlled by | Confirmed | `GET /rest/node-access/owner-credentials` marks the caller's entry `current`. The launch credential is listed only for its holder ("since" = the identity's `createdAt`, else process start). It is never stored, so `DELETE` cannot revoke it. The UI hides Revoke on the current entry. |
| REQ-021: Create access code | Confirmed | Shown only when `GET …/access-codes/address` gives an address; QR made locally; Copy; countdown. "Used" is a new Controlled-by entry (decision 2; every setup exchange adds one). |
| Add a node | Confirmed | `useAddWithAccessCode`:<br>1. checks the code (expired, another node, another address typed, already listed);<br>2. probes the node's identity at the code's address;<br>3. lists it, then exchanges the setup code; a refused exchange removes the entry again.<br>Without a code, `collaborate: false`, so adding never pairs (decision 6). |
| Rows: one-click Pair, Unpair below the row, someone else's rows, Pair again | Confirmed | `pairDirect`/`unpairDirect` run the connector's plans. Step failures are recorded by `connector.run`, and `finishRun` shows a failed connect step with Try again. |
| Local network visibility (REQ-018, contract §4b) | Confirmed (round 2) | `localAddress` takes the bound node's port (`boundNodePort(nodeBaseUrl)`) |
| The Remove dialog, sections and texts | Confirmed | Approved texts; the decision 4 exceptions are reasoned (the product is newer than the reference) |

## Supported Product Scenario And Reachability Gate

| ID | Scenario | Validity | Use |
| --- | --- | --- | --- |
| S-1 | The owner opens Manage Nodes in the window of a server node (e.g. a Linux box on the office LAN listening on :8000) and turns on "Visible on my local network" | Supported Normal (UC-012, REQ-018) | Use (CR-T6-001) |
| S-2 | The owner tells a colleague the shown "Visible as … at <address>", and the colleague pairs by address | Supported Normal (REQ-008/019) | Use |
| S-3 | The desktop's own node | Supported Normal | Use (correct: the production embedded port is 29695) |
| S-4 | A code used by a different desktop while this panel shows another code | Concurrent, contrived | Reject (decision 2 approximation) |

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-01 | `privateNetworkNodesStore.localAddress` = `<bound node's local IP>:${location.port \|\| 29695}`. `location.port` is the renderer page's port, not the bound node's listen port. It is shown as "Visible as <name> at <address>" (`LocalNetworkVisibility.vue:26`), and Pair by address uses it as one of "this node's own addresses" (`PairByAddressPanel.vue:64`). | **Promote → CR-T6-001** | For any bound node not listening on 29695 (a server node on :8000, a node on another port), the page shows an address nothing answers at. A colleague pairing by that address fails, and the self check misses this node's real address. |
| C-02 | `unpairDirect`'s failures show no unfinished step (`finishRun` keeps one only for connect/finish) | Reject (observation) | The row is asked again and shows its real state (still paired). No approved text for a failed Unpair was found; noted for API/E2E. |
| C-03 | The process detail in the handoff: one push went past a BLOCKED Secret Gate (piped into `tail`) | Reject as code finding | The findings were `srv_` node IDs (false positive). It was reported at once; 27dcd70bb1 allowlists narrowly (one rule, exact shape, one file); the process is corrected. |
| C-04 | Decisions 1–7 | Reject (accepted) | 1: the name falls back to the code's host (renamable). 2: "used" via Controlled-by polling, no new route. 3: one new error key. 4: catalog exceptions where the product is newer. 5: `update --all` kept. 6: add-by-address never pairs (DEC-015). 7: Unpair of someone else's node tells it through `unpairPeer`; of a controlled node, both sides. |
| C-05 | The launcher wording (057dbf306c) | Reject (correct) | "Paste this access code in Manage Nodes > Add node > Access code:" before the code; the "Next step" line removed; Windows run 46392392981 (TESTING Rule 11) |

## Structural / Design Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Ownership | Pass | `privateNetworkNodesStore` (network, visibility, Found, requests); `thisNodeAccessStore` (This node's owner routes); `nodeChangeDialogStore` (the pair and unpair plans); `useAddWithAccessCode` (one shared add flow for Add node and Control) |
| Boundaries | Pass | The window talks to its bound node; the embedded node's state is read through the desktop's credential attacher; the proxy lives in Electron main |
| Security (credential handling) | Pass | Relay credential only to its own proxy challenge; the default session only; access codes never logged; the QR is local |
| Interfaces / naming | Pass | Approved texts; one new key |
| Dead code | Pass | `NodeCollaborationSwitch.vue` removed (unused) |
| File sizes | Pass | Largest changed: `electronApplication.ts` 478, `NodeRow.vue` 381, `PrivateNetworkCard.vue` 320; `build-studio-server.ts` 498 |
| Tests | Pass | Specs for every new component, store and composable; `privateNetworkProxy.spec.ts`; server `owner-credential-service` and `node-identity-service`; browser probes MN-01…08 and ND-01…05 rewritten (FU-661-02) |
| Correctness | Pass (round 2) | CR-T6-001 resolved |

## Docs-Impact Verdict

- `autobyteus-web/docs/settings.md` § Manage Nodes is rewritten; the stale `peer.role === 'sandbox'` is fixed (CRR-012's note). After CR-T6-001, check that the docs' "Visible as … at" wording names the node's own port.

## Review Scorecard

- Overall: 9.36 / 10 (average; not the decision rule)

| # | Category | Score | Weak |
| --- | --- | --- | --- |
| 1 | Data-Flow Spine | 9.4 | — |
| 2 | Ownership & Boundaries | 9.4 | — |
| 3 | API / Interface | 9.4 | — |
| 4 | SoC & Placement | 9.3 | — |
| 5 | Structure Tightness | 9.3 | — |
| 6 | Naming | 9.4 | — |
| 7 | API/E2E Readiness | 9.3 | — |
| 8 | Runtime Correctness | 9.4 | — |
| 9 | No Legacy | 9.4 | — |
| 10 | Cleanup | 9.3 | — |

## Findings

No open findings.

- **CR-T6-001: resolved** (46c1160a6d, IR-008a).
  - `localAddress` = `<local IP>:${boundNodePort(useWindowNodeContextStore().nodeBaseUrl)}`, where `boundNodePort` is the URL's port, else 80 or 443 by scheme, else 29695. It is read reactively inside the computed, and it no longer uses `location.port`.
  - Both uses are fixed: "Visible as … at" and Pair by address's own-address check.
  - Spec "CR-T6-001": `http://192.168.2.10:8000` gives `192.168.2.10:8000`; rebound to the desktop's node it gives :29695; the scheme defaults and the fallback are covered.
  - `docs/settings.md` states the rule.
  - For a Docker node the bound URL's port is the published host port, the one other computers reach.
- Observation C-02 (a failed Unpair shows no reason) is kept as is by implementation: the row shows its state, like a failed Pair. Not a finding.

## Follow-ups

- None added.

## Classification

- None: the review passes.

## Recommended Recipient

- `/api_e2e_engineer`; `/implementation_engineer` gets an informational notice.

## Residual Risks

- Found on your private network and pairing over it were not rendered (no private network here; T-5 and the PoC).
- A failed Unpair shows no reason (C-02).
- FU-661-08 (`appUpdateErrorClassifier.spec.ts` in a 'network' path) is not T-6.

## Failure-Origin Review (CRR-022): F-T6-01, the desktop can't control a node at a private-network address

- Trigger: API/E2E F-T6-01 on 46c1160a6d. A packaged, isolated desktop whose embedded node is joined on testcontrol through the real program (417ddfa); node B is joined at 100.64.0.1.
- Evidence: `evidence/api-e2e-t6/shots/d1-add-private-fetch-failed.png`, `d1-found-control*.png`, `d1-proxy-log-lines.log`.
- The proxy itself passes (window requests to 100.64.0.1 go through the relay with its login; unlisted addresses and the in-app browser go DIRECT; Off and a killed program go DIRECT).

### Origin

- **Implementation defect, not design.** The approved spine UC-003 (`use-case-spines.md`) reads: "Add a node → desktop: … joined? yes → **request through this computer's node's local relay → setup exchange** → owner credential".
  - The setup exchange has always been a main-process request: autobyteus-437 says no credential crosses to a window.
  - So the design requires a main-process request to a listed private address to take the relay.
  - DS-7's entry wording ("Window fetch …") is narrower than UC-003. But AR-004's routing rule does not depend on who makes the request: listed addresses go to the relay, everything else and Off go DIRECT, and only the relay's own 407 gets the credential.
  - Applying that same rule to the main process changes no behavior, boundary or contract. So this is not Design Impact.
- **Mechanism (read at 46c1160a6d):**
  - `electron/nodeAccess/nodeConnectService.ts:152-153` defaults to Node's global `fetch` (undici). It does not use Chromium's network stack, so `session.defaultSession`'s PAC never applies.
  - That one path carries the setup exchange (`connect`, line 93) and the revoke (`revoke`, line 136, used by Disconnect and by Remove).
  - `electron/nodeAutoUpdate/nodeUpdateClient.ts:43` (C1 node updates) also uses the global `fetch`.
  - The only proxy-aware routing is `PrivateNetworkProxy`'s PAC on the windows' session (`privateNetworkProxy.ts`). Nothing routes the main process.
- **Why the flow fails exactly where it does:** in `useAddWithAccessCode.ts`, step 2 (`probeNodeIdentity`, a renderer request) does pass through the PAC. Step 3 (`access.connect`, IPC to main) goes DIRECT to 100.64.0.1 and fails, so the entry is rolled back.
- **What it breaks:**
  - UC-003, UC-013 and REQ-021 at a private address: adding with an access code, and Found → Control;
  - UC-014 and REQ-022 for such a node: Disconnect and Remove can't revoke this desktop's credential;
  - node updates for such a node.
  
  Pairing is not affected: it is a node-to-node request through `PeerConnector`.

### Second defect on the same path: the raw error text

- `useAddWithAccessCode.ts:69` shows `connected.message` for every refusal except `NODE_SETUP_CODE_INVALID`. For `NODE_UNREACHABLE` that is the undici error text ("fetch failed").
- The project rule (one-nodes-tab REQ-707, stated in `utils/nodeConnectionErrorText.ts:16`) is that "fetch failed" is never shown.
- This shows up in any unreachable case, not just private addresses (a node that goes down between step 2 and step 3, a timeout). The add flow is new in T-6, so it is this ticket's to fix.

### Findings

#### CR-T6-002: main-process requests to node addresses bypass the private-network routing (Local Fix, implementation)

- Required:
  - The main process's requests to a node address follow the **same** AR-004 routing as the windows: a listed private address of the embedded node's network goes through the relay, and every other address goes DIRECT. This covers `NodeConnectService` (exchange and revoke) and `nodeUpdateClient`.
  - Keep **one owner** of the routing decision (P11): `PrivateNetworkProxy` already holds the listed addresses and the relay. Main-process requests take the route from it and do not keep a second list.
  - The relay credential goes **only** to the relay's own challenge, on 127.0.0.1 at the relay port, as now. It is never sent to a node and never logged.
  - Off, not joined, or the node not answering: DIRECT, as for windows.
- Mechanism: implementation's choice. Either works, as long as the 407 is answered:
  - Electron's Chromium stack from the default session (`net.fetch` / `session.defaultSession.fetch` / `net.request`). Electron's docs don't say whether a `net.fetch` proxy 407 reaches `app.on('login')`, so prove it, or use `net.request` with its own `login` handler.
  - A proxy dispatcher for Node's `fetch`, chosen by `PrivateNetworkProxy` for listed addresses, with the relay's Basic credential sent only on that proxy hop.
- Tests:
  - a unit test that a listed private address is routed through the relay and an unlisted one, or the Off state, goes DIRECT, for both the exchange and the revoke;
  - a test that the credential is never sent to the node;
  - API/E2E reruns D1: Add node with B's code, Found → Control, Remove (B's Controlled by loses the entry), and a node update status read if practical.
- Docs: when the fix lands, the DS-7 entry wording ("Window fetch") should also name the main process's node requests. That is the Solution Designer's wording, recorded with the fix (the behavior is unchanged), together with the `docs/settings.md` and Electron doc lines that describe the proxy.

#### CR-T6-003: the add flow shows the raw transport error (Local Fix, implementation)

- `NODE_UNREACHABLE` (and any other non-approved refusal) maps to the plain-words cause through `causeText`, typically `cause.unreachable` or `cause.timeout`. The flow never shows `connected.message` raw.
- Check `NodeAccessNotice.vue:99` (Connect with a setup code) for the same pattern, and fix it the same way if it shows the message raw.
- A spec covers it: a refused connect with `NODE_UNREACHABLE` shows the approved text, never "fetch failed".

#### CR-T6-004: a desktop whose credential another desktop revoked keeps a dead credential, reads "Not reachable.", and has no way to connect again (Local Fix, implementation)

- Trigger: API/E2E addendum F-T6-02 on 46c1160a6d. D1 and D2 both control B, and D1 revokes D2 in Controlled by. REQ-022 itself passes in both windows.
- Evidence: `evidence/api-e2e-t6/shots/d2-after-revoke.png`, `d2-b-window-after-revoke.png`, `d1-b-window*.png`, `d2-b-window.png`.
- Mechanism (46c1160a6d):
  - `NodeConnectService.states()` (line 68) derives `needs_connecting` only from "this desktop holds no credential".
  - The only path that ends a held credential besides Disconnect and Remove is the remote-desktop viewer's WebSocket close 4403 `NODE_CREDENTIAL_REVOKED` (`utils/nodeDesktopClient.ts:53`).
  - A revoked credential on HTTP gets 401 `NODE_CREDENTIAL_INVALID`. Nothing maps that to the access state, so the desktop keeps the dead credential and reads `connected`.
  - The row's public identity probe succeeds (green dot), while its owner reads fail ("Not reachable.").
  - B's window shows the raw Apollo text "Response not successful: Received status code 401".
- Why it is T-6's: revoking *another* desktop (UC-014 Controlled by → Revoke) is new in this ticket, and so is the revoked desktop's state.
- Basis: the approved revoke text promises "it can control it again only with a new access code". The Product spec defines "Controlled row / needs connecting: no credential → amber notice, field, Connect; no Pair" (extensions-ui-516 ui-ux-spec, the state table, VIS-T8-09/10).
  - Once the dead credential is forgotten, the desktop holds none, so the existing approved Needs-connecting state and text apply. No new wording is needed, so there is nothing for the Solution Designer.
  - The approved text reads "does not control {name} yet". "yet" fits a revoked desktop well enough; if the Product owner wants a "control was revoked" variant, it is an optional refinement, not a gap.
- Required:
  - **One owner of the fact (P11):** `NodeConnectService` stays the single owner of the access state. When a request with this desktop's owner credential to a node is refused with 401 `NODE_CREDENTIAL_INVALID`, the service forgets that credential (`store.delete`, `refresh()`), so the state becomes `needs_connecting` and every window follows through `onNodeAccessChanged`.
  - **Main decides, on its own check:** a window may report a suspected refusal for an entry, but main confirms it with its own owner request before forgetting anything (e.g. `GET /rest/node-access/owner-credentials` with the stored credential → 401 `NODE_CREDENTIAL_INVALID`). A timeout, a network refusal or a 5xx never drops a credential.
  - **The row:** Needs connecting (amber notice, field, Connect; no Pair) replaces "Not reachable." with a green dot and Pair.
  - **The node's windows:** they show the Needs-connecting state (as `ExtensionsManager.vue:86` already does for its section), never the raw "Response not successful … 401" text.
  - **Reuse:** the existing 4403 `NODE_CREDENTIAL_REVOKED` viewer path should end in the same forget-and-refresh, so both refusals share one rule.
- Tests:
  - service: a 401 `NODE_CREDENTIAL_INVALID` confirms and forgets the credential (state → `needs_connecting`); a timeout or 5xx keeps it;
  - row and window: a revoked entry shows Needs connecting with the code box and no raw 401 text;
  - API/E2E reruns D1 revokes D2, then D2 pastes a new access code on the row and controls B again.

### Review gap (mine)

- In CRR-018 I did not trace the revoked side of the new Revoke (which desktop state it leaves behind). Same root as below: I checked the acting side only.
- In CRR-018 I confirmed DS-7 as "set on `session.defaultSession` only, the app windows' session". I did not check which **non-window** requests UC-003 sends to a private address (the setup exchange and the revoke in main). This was catchable from the source and the spine. I've added it to my lessons.

### Classification

- CR-T6-002, CR-T6-003, CR-T6-004: `Local Fix` (implementation). CR-T6-004 uses the approved Needs-connecting state; no new wording is needed.
- Not Design Impact: AR-004's rule and UC-003's spine already require the setup exchange to go through the relay. Only DS-7's entry wording needs widening, with no behavior change.

## Latest Authoritative Result

- Review Decision: `Fail` — failure-origin review CRR-022 (Local Fix, implementation; earlier review gap): CR-T6-002, CR-T6-003, CR-T6-004 (F-T6-02 addendum)
- Review Entry Point: `API/E2E Failure-Origin Review` (F-T6-01); the prior result was `Pass` (CRR-019)
- Supported Product Scenario Gate: `Pass` (UC-003/UC-013/UC-014 at a private address are Supported Normal)
- Material-Premise Gate: `Pass`
- Recommended Recipient: `/implementation_engineer`; then a targeted review by me, then API/E2E reruns D1 and the D1/D2 revoke.
- Notes: the T-6 head is 46c1160a6d. The proxy for windows is confirmed by API/E2E.

## Targeted Review of the CRR-022 Fixes (CRR-027): 7815fdf636 (IR-008b)

- Scope: 7815fdf636 only (Electron `privateNetwork/{nodeRequestFetch,desktopPrivateNetwork,privateNetworkProxy}.ts`, `nodeAccess/*`, `nodeUpdateClient.ts`; web `nodeAccessStore`, `nodeCredentialRefusal`, the Apollo and REST clients, `useVncSession`, `nodeListStore`, `nodeCollaborationApi`, `connectRefusalText`; docs).
- Reran: 7 spec files, 64/64 (Electron privateNetwork and nodeAccess, nodeUpdateClient, nodeAccessStore, nodeListStore, the Apollo client, useAddWithAccessCode, NodeAccessNotice, useVncSession, nodeCollaborationApi). I read the real-Electron proof `evidence/cr-t6-002/electron-route-run.log`: 10/10.

| Finding | Result | Evidence |
| --- | --- | --- |
| CR-T6-002 | Resolved | Main-process node requests (exchange, revoke, owner check, node update) go through `net.request` on an in-memory session with no attacher, no redirects, no cache and no cookies. `PrivateNetworkProxy` is the one owner and sets the same PAC on both sessions. `login` is answered only by `loginFor` (127.0.0.1, relay port, `isProxy`), else cancelled. A request waits for a refresh in progress. The global-fetch fallback is removed (`fetch` is required). Real Electron 42: listed address → 407 then authorized, absolute URL; the node never sees the credential; unlisted addresses and not joined → DIRECT. |
| CR-T6-003 | Resolved | `NODE_UNREACHABLE` carries `reason`. `connectRefusalText` maps it through `causeText`; `HTTP_<n>` reads as not AutoByteus; the node's own refusal keeps its message. Used in the add flow and in `NodeAccessNotice`. The timeout is now 20 s so "No answer within 20 seconds." is true; accepted. |
| CR-T6-004 | Resolved | `checkCredential`: main's own `GET owner-credentials`; forgets only on 401 `NODE_CREDENTIAL_INVALID`; one check per entry; a credential reconnected meanwhile (a different `credentialId`) is kept. Windows only report (`reportRefused`, at most every 10 s, desktop windows on remote entries only). Reporters: Apollo (approved text, no raw 401), REST, rows (`peers()` → `NODE_CREDENTIAL_INVALID`), the viewer's 4403/4401 close, and the node update client's 401. The row uses the existing Needs-connecting state. |

- Notes:
  - `electronApplication.ts` is at 499 effective lines. The next change that grows it must split it, which is that change's to do.
  - The DS-7 wording ("Window fetch") is noted for the Solution Designer by implementation.
  - The Electron spec failure `appUpdateErrorClassifier.spec.ts` is FU-661-08 (path-dependent, not this change).

### Result

- Review Decision: `Pass`. CR-T6-002, -003 and -004 are resolved.
- Recommended Recipient: `/api_e2e_engineer`, a fresh T-6 round on 7815fdf636: F-T6-01/02 and the flows the fix touches first (Add node by code at a private address, Found → Control, Remove revokes, node update status; D1 revokes D2 → D2 Needs connecting → a new code → controls again), then the rest of T-6. `/implementation_engineer` gets an informational notice.

## Failure-Origin Review (CRR-029): F-T6-03, the revoked desktop's node window still shows the raw 401

- Trigger: API/E2E's fresh T-6 round on 7815fdf636 (API-REV-010, 713456c4b4).
  - F-T6-01: all pass at 100.64.0.1:8000.
  - F-T6-02's row: passes.
  - F-T6-03: D2's window on B shows "Response not successful: Received status code 401" twice (Workspaces), also after a reload; no approved text. Evidence: `evidence/api-e2e-t6-r2/d2-b-window-after-revoke.png`, `d2-b-window-reloaded.png`.

### Origin: implementation defect in the CR-T6-004 fix (Local Fix; earlier review gap)

- API/E2E's hypothesis (`windowUsesOwnerCredential()` stops holding) does not hold: it is `supported() && !isEmbeddedWindow` (`nodeAccessStore.ts:69`) and does not depend on the credential.
- The actual mechanism:
  - The fix works as designed up to the point where main forgets the refused credential. The attacher then adds **no** Authorization header for B's origin.
  - From then on, and after any reload, the node answers every request from D2's window with **401 `NODE_CREDENTIAL_REQUIRED`** ("This node needs a credential. Connect it on the Nodes page.", `node-access-refusal.ts`), not `NODE_CREDENTIAL_INVALID`.
  - `utils/nodeCredentialRefusal.ts` `isCredentialRefusal` recognizes only `401 NODE_CREDENTIAL_INVALID`. So `credentialRefusalLink`, the error link (`30.apollo.client.ts:46` → `uiErrorStore.push`) and the REST interceptor treat the REQUIRED answers as ordinary errors and show Apollo's raw text.
  - Only the first refused request (INVALID, before the credential was forgotten) is mapped. Every later request is REQUIRED.
- The same state arises for a remote entry that was never connected (added by address, `needs_connecting`). Its window would show the same raw 401s.
- Earlier review gap: CRR-027 checked the refusal mapping but not the window's state *after* the fix worked (no credential → REQUIRED), and the specs only use INVALID.

### CR-T6-005 (Local Fix, implementation)

- Required:
  - In a desktop window bound to a remote entry (`windowUsesOwnerCredential()`), **401 `NODE_CREDENTIAL_REQUIRED` is treated like INVALID for display**: never the raw text; callers get the approved Needs-connecting text (`credentialRefusalError`); nothing raw is pushed to `uiErrorStore`. This applies to the Apollo links and the REST interceptor (and the viewer's 4401 REQUIRED close, if one exists).
  - Reporting stays as it is: REQUIRED means this desktop holds no credential. `reportRefused` already returns early while the entry is `needs_connecting`, so there is nothing for main to check.
  - INVALID stays the only answer that leads main to forget a credential.
  - The window shows the approved Needs-connecting text where the raw error used to appear (or one window-level notice), and stale node content is not presented as current where the window can tell. At least, no raw status text anywhere.
- Tests:
  - specs for the Apollo client and the REST client with 401 REQUIRED in a remote-bound desktop window → approved text, nothing raw pushed;
  - in an embedded or browser window, REQUIRED keeps today's handling.
- Then my targeted review; API/E2E reruns D2's window after the revoke and after a reload, then the new behaviors and the rest of T-6.

### Result

- Review Decision: `Fail`, Local Fix (implementation; earlier review gap): CR-T6-005.
- Recommended Recipient: `/implementation_engineer`.

## Targeted Review of the CR-T6-005 Fix (CRR-031): e11b9b3545 (IR-008c)

- Scope: e11b9b3545 only (`utils/nodeCredentialRefusal.ts`, `plugins/30.apollo.client.ts`, `services/api.ts`, `utils/nodeDesktopClient.ts`, `composables/useVncSession.ts`, `docs/settings.md`).
- Reran: `api.credentialRefusal`, `apollo.client`, `nodeDesktopClient`, `useVncSession` and `nodeAccessStore` specs, 44/44.

| Check | Result | Evidence |
| --- | --- | --- |
| REQUIRED is shown like INVALID in a remote-bound desktop window | Pass, resolved | display predicates (`isNeedsConnectingAnswer`, `isNetworkNeedsConnecting`, `isNeedsConnectingClose`): 401 INVALID or REQUIRED, 4401 INVALID or REQUIRED, 4403 REVOKED. Apollo error link: nothing raw pushed; the mapping link gives `credentialRefusalError` (approved text). The REST interceptor follows the same rule; the viewer gives `needs_connecting` with `desktopOwnerWindow`. |
| Only INVALID is reported | Pass | the report predicate `isCredentialRefusal` is separate (INVALID only); REQUIRED is never reported (specs) |
| Other windows unchanged | Pass | embedded, browser and phone windows keep the old handling (specs) |
| Docs | Pass | `docs/settings.md` states the rule |

- Note: whether stale node content stays visible in D2's window after the revoke is for API/E2E's rerun to observe. The required part (no raw status text, the approved text where it was) is in place.

### Result

- Review Decision: `Pass`. CR-T6-005 is resolved; T-6 has no open findings.
- Recommended Recipient: `/api_e2e_engineer` (continue the T-6 round on e11b9b3545: D2's window after the revoke and after a reload, then the new behaviors and the rest of T-6); `/implementation_engineer` gets an informational notice.

## Failure-Origin Review (CRR-034): F-T6-04, an own paired node is labelled "Teammate" ("Teammate · you's node")

- Trigger: API/E2E T-6 round on e11b9b3545 (API-REV-012, 86a4a8937c); evidence `evidence/api-e2e-t6-r3/own-node-label*.png`.
- Pass in this round, before the Fail:
  - F-T6-03 (the approved text in D2's window, also after a reload, and for a never-connected entry);
  - the 20 s timeout;
  - plain-words causes;
  - the credential kept on a timeout and on a 5xx, forgotten on INVALID;
  - T-5 REQ-017 window side.

### Origin: implementation defect in T-6 (Local Fix)

- `components/settings/nodes/NodeRow.vue` `privateMark`: `role: peer.relation === 'teammate' || !props.row.entryIds.length ? 'teammate' : 'own'`.
- The pairing record's `relation` (own or teammate, set by the grant, T-3/contract §3) is the fact. The fallback `!row.entryIds.length` overrides it for every paired peer that is not in this desktop's node list: the peer-only rows of DEC-706, such as an own node paired by an own grant from another window, or found on the private network and paired with one click.
- So E (own grant, loopback) reads "Teammate · peer only", and B (own grant over the private network, the owner's account) reads "Teammate · **you's node** · peer only". `accountLabel` returns "you" for the owner's account, which then goes into `rowTeammate` "{{account}}'s node". Two owners of one fact (P11).
- Supported Normal: own nodes paired over the private network are UC-005/REQ-012; such a node need not be in this desktop's controlled list.

### CR-T6-006 (Local Fix, implementation)

- Required:
  - the role comes from `peer.relation` only, so own peers show the own line and teammate peers the teammate line;
  - if implementation finds a case where `relation` is missing (e.g. a pre-update record), handle that case explicitly and say so; don't use desktop-list membership as a proxy;
  - no text ever reads "you's". The same `accountLabel` "you" goes into `unpairTeammate` and `found.kindTeammate`: guard every "{{account}}'s" template (own wording, or a "your node" form in en and the zh-CN equivalent).
- Tests: a NodeRow spec with peer-only rows (no desktop entry): relation own (with and without the owner's account) → the own line; relation teammate → the teammate line; and no "you's" anywhere.

### Observations triage

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| O-T6-1 | Two texts for a closed port (Add node: "No answer from that address."; row Connect: "{name} could not be connected: Nothing answers at that address and port.") | Accept | Each is an approved plain-words text for its surface; the row's adds the node's name. No raw text. |
| O-T6-2 | In D2's window after the revoke and after a reload, This node still shows B's name, its private-network line and the visibility switches | Accept, with the reason | After a reload these are live answers, not stale ones: B answers those reads to this loopback window (node-access model, loopback admission, pre-existing, 437). Every action that needs the owner credential gets the approved Needs-connecting text. Hiding readable state is not required by the Product spec. |

### Result

- Review Decision: `Fail`, Local Fix (implementation): CR-T6-006.
- Recommended Recipient: `/implementation_engineer`. Then my targeted review; API/E2E reruns the own-node labels, then the rest of T-6.

## Targeted Review of the CR-T6-006 Fix (CRR-036): 079f5a4cdc (IR-008d)

- Scope: 079f5a4cdc only (`NodeRow.vue`, `PrivateNetworkCard.vue`, `privateNetworkNodesStore.ts`, specs, `docs/settings.md`). Reran `NodeRow.spec.ts` and `PrivateNetworkCard.spec.ts`: 28/28.

| Check | Result | Evidence |
| --- | --- | --- |
| The role comes from the pairing record only | Pass, resolved | `privateMark.role = peer.relation`. A paired record always carries it (`PairedPeerInput.relation` is required). A pre-node-key record (`relation: null`) is `paired: false`, so it is the `legacy` row; its use of list membership there picks the Pair-again path, not whose node it is, which is reasoned and accepted. |
| Owner actions separated from the role | Pass | `ownerActions` = not someone else's and in this desktop's list (or embedded): it gates Open, Remove and the server version. Peer-only rows keep none, as before. |
| No "you's" | Pass | `othersAccount` (null for the owner's account or none) feeds all four possessive templates, which fall back to their existing no-account variants. The guard is on the value, so en and zh-CN are covered. Specs cover the rows, a pair request and a Found machine. |
| Unpair text for an own node not in this list | Pass (note) | `unpairTeammateAddress` (approved text) instead of `unpairOwn`, whose "It stays in your Nodes list" would be false there. An own-node variant is an optional wording point for the Solution Designer (in the handoff). |

### Result

- Review Decision: `Pass`. CR-T6-006 is resolved; T-6 has no open code findings.
- Recommended Recipient: `/api_e2e_engineer` (continue T-6 on 079f5a4cdc: the own-node labels first, then the rest of T-6: Create access code used/expiry, CR-T6-001 with Pair by address, Remove on loopback, migrated data, MN/ND, repository checks); `/implementation_engineer` gets an informational notice.

## Failure-Origin Review (CRR-037): F-T6-05, a stale resolver test

- Trigger: API/E2E T-6 round on 079f5a4cdc (API-REV-014, 00fad7bfad); `evidence/api-e2e-t6-r4/server-tests.log`.
- All other T-6 checks passed in that round:
  - F-T6-04 (own labels, a real teammate, no "you's");
  - Create access code ("used");
  - CR-T6-001 with Pair by address;
  - Remove on loopback;
  - migrated data;
  - MN 8/8 and ND 5/5;
  - web typecheck, guards and specs.
- Not finished: the Create access code expiry panel (a 30-minute wait, stopped with the round).

### Origin: stale test code (Local Fix, test code; earlier review gap)

- Reproduced: `tests/unit/private-network/private-network-resolver.test.ts` "NAS-08 …" fails (1 failed, 2 passed). Its `toEqual` at line 64 pins `{state, message, machine, machines}`. The resolver now also returns `possiblyBlocked` (`[]` unless joined), added by T-5 REQ-017 (1a392fa159).
- The product behavior is correct and approved (CR-T5-001 decision (b)). The test was made untrue by this ticket's change, so it is this ticket's to fix. Per the API/E2E skill ("Tests this ticket's change made untrue … Rewrite or remove each before the ticket can pass"), API/E2E rewrites it.
- Required:
  - the NAS-08 owner case includes `possiblyBlocked: []`;
  - one joined case pins `possiblyBlocked` from the reachability list (the resolver passes the current peers), so the field is covered at the resolver, not only in `private-network-reachability.test.ts`;
  - then rerun the four server folders.
- Earlier review gaps:
  - Implementation's 1a392fa159 ran the remote-collaboration unit tests, not `tests/unit/private-network`.
  - My CRR-023 did not apply my own standing lesson: grep for exact-shape assertions when a DTO gains a field.

### Result

- Review Decision: `Fail`: a test-code Local Fix owned by API/E2E (a stale test). No implementation change.
- Recommended Recipient: `/api_e2e_engineer`. Then the post-API/E2E test-code review of the rewritten test (and the round's other durable test changes), then my T-6 full re-audit before delivery.
