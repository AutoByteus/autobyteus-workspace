# Implementation Handoff — autobyteus-661 Stage 2, build slice T-6: Manage Nodes

Earlier slices keep their own handoffs:
- T-3: `implementation-handoff.md`
- T-2: `implementation-handoff-t2.md`
- T-4: `implementation-handoff-t4.md`
- T-7: `implementation-handoff-t7.md`

This file covers T-6. Working plan and progress log: `t6-plan.md`.

## Upstream Artifact Package

- Requirements: `requirements-doc.md`, corrected 2026-11-30:
  - REQ-020: the Manage Nodes section structure;
  - REQ-021: the app side of access codes;
  - REQ-022: Controlled by;
  - UC-013, UC-014;
  - 661's REQ-008, REQ-010, REQ-012, REQ-016, REQ-018 and REQ-019 on the page.
- Product specs (normative; screenshots in `visual-references/`):
  - `autobyteus-web-design/tickets/done/extensions-ui-516/ui-ux-spec.md`: Manage Nodes and the Docker Guide;
  - `autobyteus-web-design/tickets/done/private-network-661/ui-ux-spec.md`.
  - The runnable reference is the design repository @ personal 69f0ad18.
- The Solution Designer's decisions (2026-11-30):
  1. Option (a): build the whole approved Manage Nodes, after T-7.
  2. Controlled by on the desktop's own node: choice (a). "Since" is the node identity's `createdAt`.
  3. The launcher and CLI wording follows the catalog: "Manage Nodes > Add node > Access code".
  4. O-T7-2: the launcher line before the code says where to paste it.
  5. The allowlist of node IDs in the evidence log.
- The Private Network page itself (VIS-P1-*) is the extension's own page and belongs to T-5. The extension pages of Settings → Extensions came with autobyteus-516.

## Commits (codex/autobyteus-661-private-network)

| Commit | Part | What |
| --- | --- | --- |
| c7b7087fde | a | Electron `PrivateNetworkProxy` (PAC while joined; proxy login for the relay); GraphQL `privateNetwork` overview |
| dbdbab8bcd | b1 | `privateNetworkNodesStore` with its GraphQL operations |
| 30c3a30b01 | b2 | the 661 texts (`nodes.*`, en + zh-CN); `NodeJoinFirstNotice`, `LocalAllowPrompt`, `LocalNetworkVisibility` |
| 3d623e3f54 | c | server: Controlled by. `GET /rest/node-access/owner-credentials` marks the caller's entry `current`; the launch credential is listed first for its holder. `NodeIdentityService.getCreatedAt` |
| 32125ac85c | d | This node: `ThisNodeControllers`, `NodeCodePanel`, `thisNodeAccessStore`; `NodeAccessNotice` on the approved texts |
| e16624f693 | e | `PrivateNetworkCard` (thisNode, requests, found); `useAddWithAccessCode` |
| e62f2edcf9 | f | the Manage tab's sections; `NodeList` (Controlled / Paired); `PairByAddressPanel`; `LocalNetworkFoundCard` |
| 290fef4cd8 | g | `AddNodePanel`: one form, Address · Name · Access code |
| a24aec2d31 | h | `NodeRow`: one-click Pair, Paired + Unpair below the row, someone else's rows, Pair again (pre-node-key pairings); `pairDirect`/`unpairDirect` |
| d6c28430ee | i | the approved Pair/Unpair and Remove texts; the Remove dialog in words |
| 71019b1673 | j | Docker Guide: the access-code command card and the connect steps |
| ead2afa03d | docs | `autobyteus-web/docs/settings.md` (Manage Nodes); the stale `peer.role === 'sandbox'` → `peer.sandbox`; `NodeCollaborationSwitch.vue` removed (unused) |
| 3af459c004 | probes | FU-661-02: both browser probes rewritten for the new page |
| 057dbf306c | launcher | O-T7-2: "Paste this access code in Manage Nodes > Add node > Access code:" before the code; the URL block's "Next step" line removed |
| 27dcd70bb1 | gate | narrow gitleaks allowlist for `srv_` node IDs in `evidence/api-e2e-t7/desk-run1.log` (accepted by the Solution Designer) |

## What the page does now (the approved structure)

The Manage tab shows these sections, top to bottom, each node in exactly one:
1. This node
2. Asking to pair
3. Controlled nodes
4. Paired nodes
5. Found on your private network
6. Found on your local network

The details below are also written up in `autobyteus-web/docs/settings.md` § Nodes: Manage Nodes.

**This node:**
- Shows name, type and address.
- The private-network line has four states:
  - Set up Private Network;
  - installed but off;
  - the network's own message while not ready;
  - or the network line with "Visible on my private network".
- "Visible on my local network" asks to allow the local network first.
- In owner windows only:
  - **Controlled by**, with Revoke;
  - **Create access code**, only when the node reports a reachable address. It shows a QR code, Copy, a countdown and the password warning.

**Asking to pair:**
- A request comes by account (over the private network) or as "<name> at <address>" (by plain address).
- Accept or Reject.

**Controlled nodes and Paired nodes:**
- **Controlled nodes** are the nodes with a desktop entry. Add a node sits above the list.
- **Paired nodes** are this node's peers only, i.e. someone else's nodes. Pair by address sits above the list, with this node's requests by address under it.
- Pair on a controlled node is one click, no confirmation. A paired row reads "Paired · [Private network] · Unpair", and Unpair asks below the row.
- Someone else's node has no Open, no Remove and no server version.
- A pairing made before node keys shows "Paired before the update" with Pair again.
- There is no disconnect icon: Remove gives up control. That revokes this app's credential on the node (`nodeConnectService.nodeRemoved`), unpairing first.

**Add a node:**
- One form: Address · Name · Access code.
- A pasted code fills in the address and adds the node under control (`useAddWithAccessCode`).
- Without a code, the node is listed and its row asks for a code ("Needs connecting").

**Found on your private network and Found on your local network:**
- Someone else's node: Pair, then Waiting with Cancel, or Declined with Pair again.
- A machine of your own account: flagged, and Control takes its access code inline.

**Docker Guide:** the access-code command card, and the "Connect the new node to AutoByteus" steps 1–3.

## Decisions taken in the build (for review)

1. **A node added by access code is named by the typed name, else the found node's name, else the host the code carries.**
   - Before the owner credential, no route gives a node's own name.
   - The row can be renamed at any time.
2. **"Used" in Create access code is detected without a new route:**
   - While a code shows, the panel reads Controlled by every 5 s.
   - A new entry means the code was used.
3. **A new text key, `nodes.nodeCode.errorCreate`** ("No code was created: {{message}}", plus zh-CN). The catalogs have no text for a failed create.
4. **The catalog: the approved values for every pairing text**, with exceptions where the product is newer than the reference:
   - kept: the T-7 access-code text (`access.needsConnectingText`);
   - kept: the node-key texts of T-3 (`collab.description`, `dialog.trusted`, `rules.lead`), which the reference words as "share a secret";
   - not ported: the reference-only keys for remote collaboration being off "here" or "there", a state the product no longer has. These are `dir.offHere`/`dir.offThere`, `line.offThere`, `line.fixOffThere` and `step.turnOn*`.
5. **The Docker Guide keeps the product's `update --all` command card**, which is newer than the reference. The reference's "Design reference only" printed-output box is not built, as its spec says.
6. **Add by address, without a code, never pairs**: `AddNodePanel` passes `collaborate: false`. The row's Pair is the only pairing control (DEC-015).
7. **Unpair of someone else's node** calls this node's `unpairPeer`, which tells the other node. Unpair of a controlled node runs the both-sides plan (`unpairDirect`).

## Checks Run

| Check | Result |
| --- | --- |
| Web typecheck | PASS, production 0; test files 85/35 = baseline |
| `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | PASS |
| Web specs (`components`, `stores`, `composables`, `utils`, `localization`) | 539 files / 4360 tests and 193 / 1279 (after part j), all pass |
| New or changed specs | `ThisNodeCard`, `NodeAccessNotice`, `PrivateNetworkCard`, `NodeSections` (lists, Pair by address, local Found), `AddNodePanel`, `NodeRow`, `NodeChangeDialog`, `nodeChangeDialogStore`, `useAddWithAccessCode`, `DockerNodeStartGuideCard`, `dockerNodeLauncherCommands`, `accessCode` |
| Server (part c) | typecheck at baseline (972/299); node-access unit + e2e; `owner-credential-service` (controllers, launch entry, never revocable); `node-identity-service` (`getCreatedAt`); NAS-04 e2e extended |
| Browser probe `test:e2e:remote-nodes-page` (rewritten; test-owned servers, real Chrome) | **Pass, 8/8** (MN-01…MN-08); evidence `/tmp/abx-661-mn-probe/` |
| Browser probe `test:e2e:nodes-docker-address` (updated; a test-owned container) | **Pass, 5/5** (ND-01…ND-05); see "Docker probe" below |
| Launcher (057dbf306c) | bash suites pass (55, 3 skipped); Windows run **46392392981** success, including "the line before the code says where to paste it" (TESTING.md rule 11) |
| Secret Gate | PASS before every push (after 27dcd70bb1; see the gate note below) |

Known, not T-6: appUpdateErrorClassifier.spec.ts fails 3/4 only in a checkout whose path contains 'network' (FU-661-08; passes in other checkouts). The updater code is untouched.

**Gate note.** My push of 057dbf306c went past a BLOCKED Secret Gate: I piped the gate into `tail`, which masked its exit code.
- The findings were three `srv_` node IDs in API/E2E's evidence log, i.e. a false positive.
- It was reported to the Solution Designer and API/E2E at once. 27dcd70bb1 allowlists the node IDs narrowly.
- I now run the gate on its own and push only on its exit code. RELEASE.md does not pipe the gate.

## Docker probe (FU-661-02, 14d6af47f5)

The local `autobyteus/autobyteus-server:beta` image is older than this branch: its `autobyteus-ts` lacks modules that this branch's server `dist` imports, so mounting only `dist` cannot start the node.
- Per TESTING.md § Docker server nodes, I built this worktree's server package for the image's platform: `docker buildx build -f autobyteus-server-ts/docker/Dockerfile.monorepo --target server-package --output type=local,dest=/tmp/abx-661-server-package .`
- The probe gained `--server-package=<dir>`, which mounts that package over `/opt/autobyteus/server-package`.
- Result **Pass, 5/5**:
  - ND-01: add the Docker node by address, then one-click Pair. Decision (b): the Docker node keeps desk at `http://host.docker.internal:<desk port>`. Desk keeps the Docker node at the address it paired with, `127.0.0.1:<published port>` (grant pairing, T-3 CR-002, which replaced M-9's first own candidate `localhost:<port>`). Both directions work, and each node lists the other's Agents.
  - ND-04: the add form never shows the Docker hint.
  - ND-05: the window on the Docker node.
  - ND-02: the loopback hint and Use this.
  - ND-03: the causes.
- The container was removed (`containerLeft: null`). The package folder stays in `/tmp` for reuse; it is not in the repository.

## Rendered check (isolated desktop instance)

Done with `pnpm isolated-app start --build` (instance `iso-63446-c423`, stopped afterwards, data root removed) and one test-owned server of this worktree. Driven over CDP with playwright-core (`/tmp/abx-661-render/drive.mjs`, outside the repository). The access code went from the server's CLI straight into the page; it was never printed. Screenshots are in `/tmp/abx-661-render/out/`.

- **R-01, This node in the owner window:**
  - Controlled by shows "normy's MacBook Pro · This AutoByteus · since … · last used …": the launch entry, choice (a).
  - Create access code is shown. The desktop's own server listens on `*:<port>`, and the node reports an address of the kind "a Tailscale address" (this Mac runs Tailscale). That matches decision 1: shown when the node listens on an address another computer reaches. On a computer without Tailscale and without an allowed local network, it is hidden (unit-tested).
- **R-02/R-03, Add a node with an access code:**
  - The code fills in the address: "Access code for the node at 127.0.0.1:<port>: this AutoByteus will control it."
  - Add node runs the desktop's real setup exchange. The node is listed under Controlled nodes with Pair and no "Needs connecting".
- **R-04, Pair:** one click, no dialog → "Paired · Unpair", "Agents on both nodes can work together.". Matches VIS-T5-03 (row layout, mark, line, Open and Remove).
- **R-05, Remove:** "Remove render-remote from this AutoByteus? This AutoByteus gives up control of it (its access is revoked on the node). To control it again, paste a new access code. It is unpaired first. The node and its data are not touched." The row goes.
- **R-06, Docker Guide:** the access-code card and the connect steps.
- Not shown in this environment:
  - Found on your private network and Asking to pair over the private network: there is no private network here (T-5).
  - The zh-CN screens: the texts come from the catalogs that the localization tests check.

## Scope

- In scope: REQ-020, REQ-021 (app side), REQ-022, and the 661 pieces on the page; the Docker Guide; docs; FU-661-02.
- Not here: T-5 (the Private Network extension and its page); PoC phase C.
- No updater code changed (FU-661-08). No release or tag. Pushed only to this branch after the Secret Gate.

## Next

- `/code_reviewer` (Large / High). The review also covers the launcher wording 057dbf306c and the allowlist 27dcd70bb1.
- Then API/E2E.

## CRR-018 round (one Local Fix), commit 46c1160a6d

- **CR-T6-001:** `privateNetworkNodesStore.localAddress` built the local-network address with the app page's port (`location.port`). It now takes the port of the window's bound node: `boundNodePort(windowNodeContextStore.nodeBaseUrl)`, i.e. the URL's port, else 80 or 443 by scheme, else 29695.
  - A node on `:8000` shows `192.168.x.y:8000` in "Visible as … at", and PairByAddressPanel's own-address check uses the same address.
  - For a Docker node, the window URL's port is the published host port, the one other computers reach.
- **Spec:** `privateNetworkNodesStore.spec.ts` has a window bound to a node on `:8000`, then the desktop's node on `:29695`, plus the scheme defaults and the fallback.
- **Docs:** `settings.md` now says which port "Visible as … at" shows.
- **Checks:** web typecheck at baseline; the store and the node component specs pass (11 files, 96 tests). Secret Gate PASS, pushed.
- **Observation (unpairDirect shows no reason on failure):** noted, not changed. The row asks again and shows its state, as Pair does.

## CRR-022 round (three Local Fixes), commit 7815fdf636

### CR-T6-002: main-process node requests take the private-network route

- **Mechanism:** Electron's Chromium stack.
  - `electron/privateNetwork/nodeRequestFetch.ts` sends through `net.request` on its own in-memory session (`NODE_REQUEST_PARTITION`), with redirects refused, no cache and no cookies. The session has no credential attacher, so a request carries only the headers its caller set.
  - **One owner of the route (P11):** `PrivateNetworkProxy` now takes `sessions` and sets the same PAC on the windows' session and on the node-request session. There is no second address list.
  - The request's `login` event is answered by `PrivateNetworkProxy.loginFor`: the relay credential goes only to a proxy challenge on 127.0.0.1 at the relay port, and anything else is cancelled.
  - A request waits for a route refresh in progress (`settled()`).
  - `startDesktopPrivateNetwork` (`desktopPrivateNetwork.ts`) builds both. The app starts it before node access.
- **Users:** `NodeConnectService` (exchange, revoke, the new owner check) and `nodeUpdateClient`. Both now require `fetch`, so no request falls back to Node's global fetch.
- **Proof in real Electron 42:** probe `probes/cr-t6-002-electron-route/` (README), evidence `evidence/cr-t6-002/electron-route-run.log`, **10/10**. It uses a stand-in relay with Basic 407, like `autobyteus-network`'s relay, and a fake node; 192.0.2.10 (TEST-NET-1) is the listed address.
  - At a listed address, the exchange, the owner check and the DELETE go through the relay: a 407, then the authorized request with the absolute URL.
  - The node never gets the relay credential or `Proxy-Authorization`.
  - A 401 JSON body comes back through Chromium (no login is asked for it).
  - Unlisted addresses (127.0.0.1, 192.0.2.11) go DIRECT.
  - Not joined: the formerly listed address goes DIRECT and no credential is given.
- **Docs:** `settings.md` (the Add node paragraph) and `private_network.md` (the relay row: one route on both sessions).
- **For `/solution_designer`:** the DS-7 entry says "Window fetch". Its wording should also name the main process's node requests. The behavior is unchanged.

### CR-T6-003: plain words when a node is not reached

- `NodeAccessActionResult` now carries `reason` for `NODE_UNREACHABLE` (`unreachableReasonOf`: timeout, refused, not_found, unreachable; from Chromium's `net::ERR_…` or the request's own timeout).
- `connectRefusalText` (`utils/nodeConnectionErrorText.ts`):
  - `NODE_UNREACHABLE` → `causeText` by reason;
  - `NODE_NETWORK_REFUSED` → its cause;
  - `HTTP_<status>` (an answer without the node's own refusal) → "isn't an AutoByteus node";
  - the node's own refusal keeps its message.
- Used in `useAddWithAccessCode` and in `NodeAccessNotice`, which had the same pattern (`errorOther` with the raw message).
- **One change for accuracy:** main's request timeout went from 15 s to 20 s, so the approved "No answer within 20 seconds." is true.

### CR-T6-004: a credential the node no longer accepts is forgotten

- **Main decides:** `NodeConnectService.checkCredential(entryId)` sends its own `GET /rest/node-access/owner-credentials` with the stored credential.
  - It forgets the credential only on 401 `NODE_CREDENTIAL_INVALID`, then `store.delete` and `refresh()`, so `onChange` reaches every window.
  - A timeout, a refused connection, a 5xx, a 401 without that code, a 403 or a 200 keep it.
  - One check per entry at a time. A credential connected again meanwhile is not forgotten.
  - `checkCredentialAt(baseUrl)` is for the node update client: main's own status read reports its 401 through `onCredentialRefused`, so this works with no window open.
- **IPC:** `node-access:check` with the entry ID, `electronAPI.checkNodeAccess`. A window only reports.
- **Windows:**
  - `nodeAccessStore.reportRefused(entryId)`: at most every 10 s per entry, and nothing once the entry needs connecting.
  - `reportWindowNodeRefused()` is for the bound node. It applies only to a desktop window bound to a remote entry (`windowUsesOwnerCredential`), never a browser, a phone or the embedded node's window.
- **Reporters:**
  - the bound Apollo client: the error link reports and does not push the raw error, and a mapping link gives callers the approved text;
  - the REST client (`services/api.ts`), the same way;
  - the rows: `nodeCollaborationApi` maps the 401 to `NODE_CREDENTIAL_INVALID` instead of `PEER_UNREACHABLE`, and `nodeListStore.ask` reports the entry;
  - the viewer: a 4403 `NODE_CREDENTIAL_REVOKED` close reports too, so both refusals share one rule.
- **The row** then needs connecting: its code box, no Pair, no server update line. These are the existing approved states.
- **The node's window** shows "This desktop is not connected to this node. Connect it on the Nodes page." This is the existing approved text (`NodeDesktopTile.needs_connecting`, en and zh-CN) and replaces "Response not successful: Received status code 401".

### Checks

- Electron specs: 67 of 68 files pass. The one failure is appUpdateErrorClassifier.spec.ts, which fails 3/4 only in a checkout whose path contains 'network' (FU-661-08; passes in other checkouts).
  - New and changed specs: `nodeRequestFetch.spec.ts`, `nodeConnectService.spec.ts` (reasons; forget on 401 INVALID; keep on timeout, refused, 5xx, 401 without the code, 403 and 200; one check at a time; by base URL), `privateNetworkProxy.spec.ts` (both sessions get the route; `settled`), and `nodeUpdateClient.spec.ts` (a 401 INVALID is reported, nothing else is).
- Web specs: `stores components composables plugins services utils`, 759 files, 6094 tests, all pass.
  - New and changed specs: `nodeAccessStore.spec.ts`, `apollo.client.spec.ts` (desktop remote window: approved text, nothing raw in the error store, reported; a browser keeps its handling), `useAddWithAccessCode.spec.ts` and `NodeAccessNotice.spec.ts` (never "fetch failed"), `nodeCollaborationApi.spec.ts`, `nodeListStore.spec.ts` (the row reports its entry), and `useVncSession.spec.ts` (4403 REVOKED reports; other closes do not).
- Web typecheck: PASS at 85/35. `electronApplication.ts` is 499 lines.
- Secret Gate PASS; pushed.
- The push also carried API/E2E's own docs commit 1002246ded, which was already on this checkout's branch.

### For API/E2E (after review)

- Rerun D1: Add node with B's code at its private address, Found → Control, then Remove. B's Controlled by should lose the entry, and the node update status read should go through the relay.
- Rerun D1 revoking D2: D2's row should go to Needs connecting with no raw 401 in B's window. Then D2 pastes a new access code on the row and controls B again.

## CRR-029 round (one Local Fix), commit e11b9b3545

- **CR-T6-005: 401 `NODE_CREDENTIAL_REQUIRED` in a window whose node needs connecting.**
  - **Cause:** after the main process forgets the credential, the attacher sends none, so the window's later requests (also after a reload) get 401 `NODE_CREDENTIAL_REQUIRED`. Only INVALID was mapped. A node never connected gets the same answer.
  - **The rule (`utils/nodeCredentialRefusal.ts`):** `isNeedsConnectingAnswer` / `isNetworkNeedsConnecting` / `isNeedsConnectingClose` match 401 INVALID or REQUIRED (and 4401 INVALID or REQUIRED, 4403 REVOKED) for **display**. `isCredentialRefusal` (INVALID only) stays the only answer **reported** to the main process; REQUIRED has nothing to check.
  - **Where (desktop window on a remote entry only, `windowUsesOwnerCredential()`):**
    - the bound Apollo client: the error link pushes nothing raw, and the mapping link gives callers the approved text;
    - the REST interceptor: the approved text, with the response kept;
    - the viewer: `viewerStateForClose(close, { desktopOwnerWindow })` reads 4401 INVALID or REQUIRED as needs connecting.
    - The embedded node's window, a browser and a phone are unchanged.
  - **What the window shows:** "This desktop is not connected to this node. Connect it on the Nodes page." where the raw error was (the Workspaces list shows the caller's error text).
- **Specs:**
  - `api.credentialRefusal.spec.ts` (new): REQUIRED and INVALID both give the approved text; only INVALID is reported; 403, other 401s and 500 are unchanged; the embedded and browser windows are unchanged.
  - `apollo.client.spec.ts`: REQUIRED gives the approved text, nothing in the error store and no report; the embedded window keeps the raw answer.
  - `nodeDesktopClient.spec.ts`: 4401 INVALID or REQUIRED in a desktop owner window means needs connecting; outside one, not allowed.
  - `useVncSession.spec.ts`: 4401 REQUIRED means needs connecting, without a report.
- **Checks:** web specs `stores components composables plugins services utils`: 760 files, 6099 tests pass. Web typecheck PASS at baseline. Secret Gate PASS; pushed.
  - Not rendered here: D2's window after the revoke is API/E2E's rerun.
  - The push also carried API/E2E's local docs commits 6ad535dccf and 713456c4b4 from this checkout.
- **Docs:** `settings.md` (the paragraph on a credential the node no longer accepts).

## CRR-034 round (one Local Fix), commit 079f5a4cdc

- **CR-T6-006: own nodes labelled Teammate; "you's node".**
  - **One owner of the fact:** `NodeRow.privateMark.role` is `peer.relation` only. A paired record always has a relation: pairing saves it (`PairedPeerInput.relation` is required, server `peer-directory.ts`). Only a pair made before node keys has `relation: null`, and that record is `paired: false`, so it is the separate `legacy` (Pair again) row, not `privateMark`.
    - Kept: `legacy.role` still uses list membership. It picks the Pair again path (one click needs this desktop's control of the node), not whose node it is. That record has no relation to read.
  - **Owner actions are a separate fact:** `ownerActions` = the node is in this desktop's list (or is the embedded node) and is not someone else's. It gates Open, Remove and the server version. Peer-only rows still get none, as before.
  - **Unpair text:**
    - a controlled own node: `unpairOwn` ("It stays in your Nodes list…");
    - an own node not in this list: `unpairTeammateAddress`, because "It stays in your Nodes list" would be false for it. **For the Solution Designer / Product:** that text says "one of you pairs by address again". It is accurate enough, but an own-node variant could be approved later; this is optional wording, not a gap.
  - **No "you's":** `privateNetworkNodesStore.othersAccount(account)` returns someone else's account, or null for the owner's own account or none. Every `{{account}}’s` template uses it, with the template's existing no-account variant otherwise:
    - `rowTeammate` → `rowTeammateAddress`;
    - `unpairTeammate` → `unpairTeammateAddress`;
    - `requests.teammate` → `requests.teammateAddress`;
    - `found.kindTeammate` → `found.kindTeammateUnknown`.
    - This applies in en and zh-CN alike, since the guard is on the value.
- **Specs:**
  - `NodeRow.spec.ts`: peer-only own rows (private network with the owner's account, and by address) read own with no owner actions; a teammate row reads the teammate line with the account; a teammate record on the owner's account gives "Teammate · peer only"; a controlled own node keeps its owner actions; "you's" appears nowhere.
  - `PrivateNetworkCard.spec.ts`: a pair request from the owner's own account and a Found machine shared from it never read "you's".
- **Checks:** web 760 files, 6101 tests pass; typecheck PASS. Secret Gate PASS; pushed. The push also carried API/E2E's local docs commits 2e177f23b8, 86a4a8937c and 6ecdba4be9.
- **Docs:** `settings.md` (the Paired nodes paragraph).

