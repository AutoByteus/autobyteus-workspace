# CR-T6-002 probe: the main process's node requests on the private-network route (real Electron)

This probe runs the real `PrivateNetworkProxy`, `nodeRequestFetch` and `NodeConnectService` in Electron's main process. It uses:

- **A fake relay** on 127.0.0.1. It answers Basic 407 like the relay in `autobyteus-network` and forwards to the node.
- **A fake node** on 127.0.0.1.
- **192.0.2.10 as the listed private address.** It is in TEST-NET-1, so it is never a real machine.

It touches no tailnet, no `~/.autobyteus` and no installed app (`userData` is a temp folder).

Run it from `autobyteus-web`:

```sh
npx tsc --outDir /tmp/cr-t6-002-lib --rootDir . --module commonjs --target es2022 --moduleResolution node \
  --skipLibCheck --esModuleInterop --types node \
  electron/privateNetwork/privateNetworkProxy.ts electron/privateNetwork/nodeRequestFetch.ts electron/nodeAccess/nodeConnectService.ts
env -u ELECTRON_RUN_AS_NODE PROBE_LIB=/tmp/cr-t6-002-lib/electron ./node_modules/.bin/electron \
  ../tickets/in-progress/autobyteus-661-private-network/probes/cr-t6-002-electron-route/main.cjs
```

`--rootDir .` keeps every compiled file in `/tmp`, including the imported `shared/` and `types/` files, so nothing is written into the source tree.

What it checks, at a listed address:
- the setup exchange, the owner check (401 `NODE_CREDENTIAL_INVALID`, which forgets the credential) and the revoke all go through the relay;
- the relay's 407 is answered from `loginFor`;
- the node never gets the relay credential or `Proxy-Authorization`.

It also checks that unlisted addresses and the not-joined state go DIRECT. The result is in `evidence/cr-t6-002/electron-route-run.log`.
