# Implementation Handoff — autobyteus-661 Stage 2, build slice T-5: the Private Network extension

Earlier slices keep their own handoffs:
- T-3: `implementation-handoff.md`
- T-2: `implementation-handoff-t2.md`
- T-4: `implementation-handoff-t4.md`
- T-7: `implementation-handoff-t7.md`
- T-6: `implementation-handoff-t6.md`

Working plan: `t5-plan.md`.

## Upstream Artifact Package

- Design:
  - `design-spec.md`: DS-1 (Install/On → the program joins → status), DS-9 (node start → `start` → the program reuses its state), the role's actions;
  - `pairing-contract.md`, `private-network-types.md`.
- Product: `autobyteus-web-design/tickets/done/private-network-661/ui-ux-spec.md`:
  - VIS-P1-* (the extension's page, Tailscale only);
  - UXJ-101/102 (the conditions and their approved texts);
  - the card description.
- The Solution Designer's decisions (2026-11-30):
  - (a) Pin program 0.1.0 by each archive's URL + SHA-256, with placeholders until that release. Placeholders refuse with a clear message (tested). The package is not released and there is no catalog entry until the founder's word.
  - `AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL` is a documented developer override, like Voice Input's.
  - Tests use a test-owned program folder, catalog and key, never the founder's catalog key.
  - The release order goes into both READMEs.
  - (b) Program 0.1.0, extension package 1.0.0.
  - `openUrl`: an optional addition to extension contract §5, written into the contract doc and `extensions.md` first. `https:` only, one link per extension per 3 s, only from the extension's frame, no reply, the link never logged.

## Commits

| Repository / branch | Commit | What |
| --- | --- | --- |
| workspace `codex/autobyteus-661-private-network` | 68232a7c55 | contract §5 `openUrl`: contract doc and `extensions.md`; `extensionPageBridge` (https only, 3 s per extension, never logged); `ExtensionPageFrame`; Electron `extension-page:open-url` (`electron/extensions/externalLinkIpc.ts`, checks https again; the app's own `open-external-link` moved there unchanged); preload and types |
| same | 44df7016c3 | `extensions.md`: the program override next to the catalog overrides; a Private Network section |
| same | 66dee9c35d | This node shows "Starting the network program…" (the extension's message) while the extension starts, not "turned off" (found in the integration check) |
| `AutoByteus/autobyteus-extensions` `codex/autobyteus-661-private-network` (pushed; not merged, not released) | 56b006b | `private-network/` (extension.json, server/index.mjs, ui/index.html); tests; README (the extension, the pin and the override, the release order) |
| `AutoByteus/autobyteus-network` `codex/autobyteus-661-network-program` (pushed) | 12b3351 | README: the release order with the extension's pin |

## What it does

**`extension.json`:**
- Offered on every node, on darwin-arm64, darwin-x64, linux-x64, linux-arm64 and win32-x64.
- `provides: "private-network"`.
- The approved description, plus zh-CN.

**`server/index.mjs`** (Node built-ins only):
- **Install:**
  - The pinned `v0.1.0` archive, checked against `PROGRAM_SHA256`.
  - While those are placeholders: "The network program 0.1.0 is not released yet, so Private Network cannot be installed. Nothing was downloaded.", before any download.
  - With `AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL` (an http(s) URL or a local folder): the platform's archive from `SHA256SUMS`, checked.
  - Only the binary is unpacked, from `.tar.gz` or `.zip`.
  - Progress: "Downloading the network program · x of y MB" with a percent, then "Checking the network program".
- **`start`:** runs the program with:
  - `--state-dir ctx.dir/state`;
  - `--hostname` (this computer's name, sanitized);
  - `--caller-socket ctx.privateNetwork.callerSocketPath`;
  - `--listen-port 8000`.

  It waits for `ready` (20 s) and restarts the program after a crash, with backoff from 1 to 30 s. A stop during start wins. Without `ctx.privateNetwork` it says "update AutoByteus".
- **Card `status`:** the approved text per state, the same text the role passes to This node.
- **Role actions:** `status` (with the approved text, plus `lastMachine` out of the network so the page can name it), `machines`, `relay`.
- **Page actions:** `signIn` (returns the link), `useAuthKey` (a refusal gives the approved text), `leave`.
- **Logs:** sign-in links and auth keys are never logged. Lines the program printed are redacted (`<link>`, `<auth key>`).

**`ui/index.html`:** the reference page (VIS-P1-*), with its styles and zh-CN table, on the real actions:
- not joined: Sign in with Tailscale, which opens the link through `openUrl`, then "Finish signing in…" with "Open the sign-in page again" and Cancel; or the auth key;
- waiting for approval;
- joined: This machine and My machines (account "you", "shared with you", tag);
- expired and signed out: the notice with Sign in again; My machines hidden;
- unreachable: "Trying again…";
- Leave with its confirmation.

## Decisions taken in the build (for review)

1. **`lastMachine` in `status`.** The approved expired and signed-out notices name the machine, but the program reports `machine` only while joined. The server part keeps the last joined machine in `ctx.dir/last-machine.json`. The node's role reads only `state`/`machine`/`message`.
2. **The program's hostname** is this computer's name, lowercased to `[a-z0-9-]`. In a container that is the container's hostname; Tailscale makes names unique.
3. **The access-rules block (VIS-P1-09) is not built.** The program reports no blocked machines; PoC check 10 is optional and the founder's call. The page has no "Blocked" state.
4. **Cancel while signing in** only returns the page to Join: the program has no cancel. A later sign-in asks for a new link.
5. **Install keeps an installed program of the same pinned version.** With the developer override it always installs again.

## Checks Run

| Check | Result |
| --- | --- |
| `autobyteus-extensions` `npm test` | 17 + 2 new: all pass. `tests/private-network.test.mjs` (10) runs against a scripted program speaking the real protocol: placeholder refusal with nothing downloaded; the developer folder (SHA256SUMS, percent, checksum, binary only); a checksum mismatch installs nothing; start flags and the card text per state; links and keys never logged; restart after a crash with a redacted log line; a stop during start; Windows zip (stored and deflated); packing (layout, `every-node`, `provides`, five platforms); the page sends the link only as `openUrl` and logs nothing |
| Web: bridge spec, Electron `externalLinkIpc` spec, preload spec | pass: https opens; http, javascript, file, data and non-URLs refused; 3 s per extension; nothing logged with the link; `open-external-link` unchanged |
| Web typecheck, guards, `PrivateNetworkCard` spec (starting state) | PASS at baseline |
| **Integration in an isolated desktop instance** (`pnpm isolated-app start --build --data-root /tmp/abx-661-iso`) | **Pass**. Setup: the program built from autobyteus-network `codex/autobyteus-661-network-program` with `ts_omit_logtail`, in `/tmp/abx-661-t5/program` with SHA256SUMS; the package packed; a catalog signed with an Ed25519 key made for this run, served on 127.0.0.1 and pointed to through the data root's `.env`. Results: the card listed ("Private Network 1.0.0 Not installed …"); Install → installed and On, card "Not on your private network yet. Sign in with Tailscale below."; the page shows "Join your private network" with Sign in with Tailscale and Use an auth key instead; a made-up auth key gets the approved refusal; This node: "Not on your private network yet…" with Open Private Network. No sign-in link was requested (nothing reached Tailscale's login). Screenshots: `/tmp/abx-661-render/t5/` |
| Log hygiene in that instance | no `tskey-auth` or `login.tailscale.com` in the server data, the extension log or the app log (the only match is the page's own placeholder text); the refused key appears only as the approved message |
| Cleanup | instance stopped and its data root removed; catalog server stopped; no program of mine left running (the four under `/tmp/661-api` are API/E2E's) |
| Secret Gate (workspace) / gitleaks (extensions, network) | PASS / no leaks |

Not run here: a real sign-in (Tailscale account), joining, machines and the relay through the extension, the Electron proxy. These are PoC phase C on the founder's devices (checks 6, 5, 4; 10 optional).

Known, not T-5: appUpdateErrorClassifier.spec.ts fails 3/4 only in a checkout whose path contains 'network' (FU-661-08; passes in other checkouts).

## Review fix rounds

| Round | Finding | Commit | What |
| --- | --- | --- | --- |
| CRR-020 → designer decision (b) | CR-T5-001 (REQ-017) | 1a392fa159 | The node classifies a private-network peer that does not answer: its machine online → `possiblyBlocked`, offline → `offline` (`PrivateNetworkReachability`); `privateNetwork.possiblyBlocked` in GraphQL; AutoByteus's own notice above the extension's page (`PrivateNetworkBlockedNotice`), worded as a guess |
| CRR-023 | CR-T5-002, CR-T5-003 | 44764f2ce3 | The window classifies controlled nodes by the same rule (`classifyOnPrivateNetwork`, once in `nodeListStore.ask`); the notice joins both lists once; the node's list is read against its current peers |
| CRR-025 | CR-T5-004 | 5b4d6fda4a | A window's probe goes through the desktop's PAC, which lists the **embedded** node's machines (AR-004). The window now classifies only against `thisComputerMachines`: the embedded node's machines while it is joined, else none. In another node's window they are read from the embedded node with `{ privateNetwork { state machines { ip online } } }`, where the state was already read. The bound node's list is never used for a window probe. The notice counts window-probed rows only while this computer's node is joined; the node's own list is unchanged |

| CRR-032 (post-API/E2E) | CR-T5-005, CR-T5-006 | extensions 5c6380a | `status()` says "Starting the network program…" only while a start is wanted (in progress, or a restart after a crash); after `stop`, also a stop that won during start, it gives the app's approved Off wording "Private Network is installed but turned off on this node." (`nodes.privateNetwork.setup.off`, no new copy). The page polls 2 s while waiting and now 15 s while joined (status and My machines), refreshes at once when shown again, and never while an action runs or while hidden |

CR-T5-004 checks:
- specs:
  - the store: the embedded window takes its own machines; in another node's window the embedded node not joined → none, on another network → its own list, not answering → none;
  - `nodeListStore`: a remote-bound window, the bound node listing the machine online, the embedded node not joined or on another list → stays `timeout`;
  - the notice: window rows hidden while this computer's node is not joined, the node's list still shown;
- `vitest stores components/settings`: 189 files, 1660 tests pass;
- web typecheck: PASS at the 85/35 baseline;
- Secret Gate: PASS.

## Release (for delivery; only on the founder's word)

The order: program `v0.1.0` → fill `PROGRAM_SHA256` from its SHA256SUMS → the `private-network-v1.0.0` package → its catalog entry and the catalog → the app. A package with placeholders is never released. This is in both READMEs.

## Next

`/code_reviewer` targeted round 4 (CR-T5-004), then API/E2E, then PoC phase C.

CR-T5-005/006 checks:
- `autobyteus-extensions` `npm test`: 20/20.
  - The status assertions (before start: off; during start: starting; after a stop that won: off) and the new page test fail on the old code (3 fail).
  - The page test runs the page's own script in a `vm` with a scripted bridge and driven timers: a machine that joins while the page is open is listed; a hidden page asks nothing; shown again, it refreshes at once.
- gitleaks: no leaks. Pushed to `codex/autobyteus-661-private-network`; not merged, not released. That branch has no CI.
- O-T5-4 is T-6 code and was left alone mid-round, as asked.

## CRR-038 (cumulative re-audit): CR-661-01, commit 8faf971b83

- **Problem:** `autobyteus-server-ts/src/remote-collaboration/channel/peer-client.ts` was at 504 effective lines after 1a392fa159 (REQ-017).
- **Fix:**
  - `PrivateNetworkReachability.explain(peer, transport)` returns `{ reason, detail }`. `detail` is `POSSIBLY_BLOCKED_TEXT` or `OFFLINE_TEXT`, both now exported from `private-network-reachability.ts`, or `null`, in which case the transport's own detail stands.
  - `PeerClient`'s catch only calls `explain` and builds the refusal.
  - In the same file, one three-line `if (target.kind === "unavailable") { throw … }` from this ticket became one line. No behavior change.
  - `peer-client.ts` is now **498** effective lines.
- **No behavior change:** the agents' refusal texts and the reasons are identical. The existing tests pass unchanged.
- **Tests:**
  - New: `explain` in `private-network-reachability.test.ts` (the reason, the exact words, `null` otherwise).
  - `tests/unit/remote-collaboration` and `tests/unit/private-network`, including the resolver test: 39 files, 282 tests pass.
  - Server typecheck: PASS at 972/299.
  - The server package has no lint script or config.
- **Pushed** after the Secret Gate. The push also carried API/E2E's local commits 00fad7bfad, 7c51154e41 (its test commit), 3c799cf7f7 and 7205201430.

