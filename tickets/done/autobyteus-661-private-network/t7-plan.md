# T-7 plan: the access code (implementation engineer's working plan)

Basis:
- pairing-contract.md §6: `abps_` + base64url of `{nodeId, address, setupCode, expiresAt}`;
- the Solution Designer's decision, 2026-11-30 (option a): REQ-021, REQ-022, UC-013, UC-014;
- NA-5/NA-10 unchanged: the setup code inside is today's (30 min, one use, hash in memory, never logged).

## Today (read 2026-11-30)

- `SetupCodeService` (`src/node-access/services/setup-code-service.ts`): `create()` → `{setupCode, expiresAt}`; `exchange({setupCode, desktopName})` → owner credential; 401 `NODE_SETUP_CODE_INVALID`.
- The local control socket (`local-control-socket.ts`): one line in, one JSON line out. `setup-code` → `{setupCode, expiresAt}`. `requestSetupCode(dataDir)` is the client.
- The CLI (`src/node-access-cli.ts`): `setup-code --data-dir <dir>` prints "Setup code: …".
- REST (`src/api/rest/node-access.ts`):
  - `POST /node-access/setup-exchanges` (exempt);
  - `POST /node-access/setup-codes` (owner);
  - `GET` / `DELETE /node-access/owner-credentials[/:id]` (NA-11).
- The Docker launcher is in this repository: `scripts/public/docker/autobyteus-docker.sh`, `.ps1`, and the modules under `autobyteus-docker.d/{bash,powershell}/`. `commands.sh` has `SETUP_CODE_CLIENT_JS` (inline `node -e` run in the container through docker exec, talking to the socket), `print_setup_code[_of_running_node]`, and the `setup-code` command. `docker-runtime.sh:479` prints a code at the end of new-container; `core.sh` has the help text. `Commands.ps1` mirrors all of it.

## Build

1. **Domain** `src/node-access/domain/access-code.ts`:
   - `formatAccessCode({nodeId, address, setupCode, expiresAt})` → `abps_…`;
   - `readAccessCode(text)` → the fields, or a reason: `malformed`.
   - The web gets its own reader (`autobyteus-web/utils/accessCode.ts`) with the app's checks: malformed, expired (before connecting), another node (`nodeId` ≠ the node it is for, or already listed), used/expired at the exchange (401 → "used or expired").
2. **Control socket:** request `access-code` → `{nodeId, setupCode, expiresAt, address}`. `address` is the node's private-network address while joined (`PrivateNetworkRole.ownAddress`), else null. `setup-code` keeps answering (older launchers).
3. **CLI** `access-code --data-dir <dir> [--address host:port]`: prints `Access code: abps_…` and "Valid once, until …". Address: `--address`, else the node's private address; none → exit 1, "this node has no address another computer can reach: pass --address". `setup-code` is renamed: it now prints the usage that points to `access-code` (no compatibility path).
4. **Owner route** `POST /rest/node-access/access-codes`: `{accessCode, expiresAt, address}`, or 409 `NODE_NO_REACHABLE_ADDRESS`. `GET /rest/node-access/access-codes/address`: `{address | null}`, which decides whether This node shows Create access code. Reachable address: the private-network address while joined; else a local-network address the node is published on (it listens beyond loopback and its local network is allowed: `server-address-candidate-service` candidates that are not loopback). Owner only (NA-7: `/rest/node-access/*` is already owner).
5. **Launcher** (bash + PowerShell):
   - the `setup-code` command becomes `access-code`; the inline client asks `access-code` and builds `abps_` with the address = the node's private address, else the launcher's published backend (the host's Tailscale address, or the LAN address with `--allow-local-network`, else 127.0.0.1 with a note);
   - new-container prints an access code at its end;
   - help texts and README.
6. **Docs:** node_access_model.md NA-5 (the access code), README, docker/README.md.
7. **Tests:**
   - domain: the format both ways;
   - control socket `access-code`;
   - CLI;
   - routes: owner-only (NAS row), 409 without an address;
   - the launcher's shell test if one exists (`autobyteus-web/utils/__tests__/dockerNodeLauncherCommands.spec.ts` covers commands);
   - web reader checks.
8. **Handoff** `implementation-handoff-t7.md`, IR-007 (63fd1213e1), then `/code_reviewer`. Done 2026-11-30.
