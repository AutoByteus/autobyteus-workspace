# T-5 plan: the Private Network extension (implementation engineer's working plan)

## Basis

- `design-spec.md`:
  - DS-1: Install/On → the program joins → status on the card;
  - DS-9: node start → `start` → the program reuses its state;
  - the role actions.
- `pairing-contract.md` and `private-network-types.md`: the role's results.
- Product: `autobyteus-web-design/tickets/done/private-network-661/ui-ux-spec.md`, VIS-P1-*, the extension's own page (Tailscale only), and extensions-ui-516's T1 spines.

## Already in place (earlier slices)

- **T-2:** the program, `AutoByteus/autobyteus-network`.
  - JSON lines on stdin/stdout.
  - The states notJoined / waitingApproval / joined / expired / signedOut / unreachable.
  - Sign-in link, auth key, machines, relay, leave.
  - Built with `ts_omit_logtail`.
  - Release workflow: per-platform archives with `SHA256SUMS`, published only on the founder's word.
- **T-4, the node side:**
  - `provides: "private-network"` and `ctx.privateNetwork` = `{ callerSocketPath, nodePort }`;
  - `PrivateNetworkRole` calls the actions `status`, `machines`, `relay`, `signIn`, `useAuthKey`, `leave`;
  - the caller socket.
- **T-6:** Manage Nodes uses the role. Its "Set up Private Network" / "Open Private Network" link points to Settings → Extensions.

## Build (repository `autobyteus-extensions`, branch `codex/autobyteus-661-private-network`)

1. **`private-network/extension.json`:**
   - `provides: "private-network"`;
   - offered on every node (not only the desktop's own node);
   - platforms darwin-arm64, darwin-x64, linux-x64, linux-arm64, win32-x64;
   - zh-CN translations;
   - contract version 1.
2. **`private-network/server/index.mjs`** (Node built-ins only; one module, like Voice Input):
   - `install`: download the program archive for `ctx.platform` from its pinned release, check its SHA-256, and unpack it into `ctx.dir/program/`.
   - `start(ctx)`: run the program with `ctx.dir/state` and `ctx.privateNetwork`. Keep the JSON-lines session. Restart on crash with backoff.
   - `stop`: end it. A stop during start cancels the start (FU-661-05 rule).
   - Actions: `status`, `machines`, `relay`, `signIn` (returns the sign-in link to the page only, never logged), `useAuthKey({key})` (never logged), `leave`.
   - Logs carry no link, key or credential.
3. **`private-network/ui/index.html`:** the page per VIS-P1-* (Tailscale):
   - not joined → Sign in with Tailscale / Use an auth key;
   - waiting for approval;
   - joined: This machine, My machines (shared by …);
   - expired / signed out → Sign in again;
   - unreachable;
   - Leave with a confirmation;
   - `{ locale }` on load (en, zh-CN).
4. **Tests** (`npm test`): the server part against a scripted program; the page's bridge calls; packing.
5. **README:** the extension's row; nothing about keys.

## Open, put to the Solution Designer (2026-11-30)

- How the package pins the program while no program release exists (see the message).
- Validation uses a test-owned catalog and key (`AUTOBYTEUS_EXTENSIONS_CATALOG_URL`/`_PUBLIC_KEY`), never the founder's key.
