# Implementation Handoff — autobyteus-661 Stage 2, build slice T-7: the access code

Earlier slices keep their own handoffs: T-3 in `implementation-handoff.md`, T-2 in `implementation-handoff-t2.md`, and T-4 in `implementation-handoff-t4.md`. This file covers T-7 only.

## Upstream Artifact Package

- Requirements: `requirements-doc.md`, corrected 2026-11-30: UC-013 and REQ-021. REQ-020 and REQ-022 (Manage Nodes structure, Controlled by) are T-6's.
- Contract: `pairing-contract.md` §6, the access code.
- The Solution Designer's direction (2026-11-30, option a):
  - T-7 first, then T-6, then T-5;
  - T-7 and T-6 each go through review and validation.
- The Solution Designer's T-7 decisions (2026-11-30):
  1. Create access code shows whenever the node has an address another computer can really reach, the desktop's own node included. "Reachable" means the node actually listens on that address, not only that NA-3 would admit a caller from it. The check lives in the access code service's reachable address.
  2. `setup-code` is removed from the socket. This is a clean cut: the socket answers `access-code` only, and the launcher in this repository changes in the same commit. An older launcher against a newer node gets "unknown command", and updating is the user's responsibility (rule 9). The release notes must say so (below).
- Working plan: `t7-plan.md`.
- Commit: **63fd1213e1** on `codex/autobyteus-661-private-network`. It is local, not pushed; Secret Gate PASS over the 5 unpushed commits.
  - Before it on the branch, also local: c7b7087fde, dbdbab8bcd and 30c3a30b01. These are T-6 parts a, b1 and b2. They go to review with T-6, not here.

## What Changed

### Node (`autobyteus-server-ts`)

**Access code format** (`src/node-access/domain/access-code.ts`, new):
- The code is `abps_` + base64url of the JSON `{nodeId, address, setupCode, expiresAt}`. `address` is `host:port` with no scheme, and IPv6 is bracketed.
- `readAccessCode` is strict: a `srv_` node ID, `host:port`, a non-empty setup code, and a parseable expiry. Anything else gives `null`.

**`AccessCodeService`** (`src/node-access/services/access-code-service.ts`, new):
- It wraps `SetupCodeService.create()`, so NA-5/NA-10 are unchanged: 30 minutes, one use, hash in memory, never logged.
- It adds the node ID and the reachable address.
- With no address, `create()` throws `NODE_NO_REACHABLE_ADDRESS` (409).

**Reachable address** (`node-access-composition.ts`, plus `src/server-addressing/listen-address.ts`, new):
1. The private-network address while joined comes first. The program hands its callers over itself, whatever the node listens on.
2. Inside a container: `null`. Only the launcher knows where it published the node.
3. Otherwise, an interface address the server **really listens on**:
   - `listensOn(listenHost, address)`: `0.0.0.0` covers every IPv4 address; `::` covers every address; a specific IP covers only itself; loopback or a host name covers nothing.
   - A Tailscale-range address comes first.
   - Then a local-network address, but only while the node's local network is allowed (NA-3).
   - The port is the listen port.
   - The listen host and port come from `--host`/`--port`: `server-runtime` → `buildStudioServer({listen})` → `startNodeAccess({listen})`. A composition without `listen` (test servers) offers only the private-network address.

**Owner routes** (`src/api/rest/node-access.ts`; NAS-55 row in `node_access_model.md`):
- `GET /rest/node-access/access-codes/address` returns `{address|null}`. `null` hides Create access code.
- `POST /rest/node-access/access-codes` returns 201 `{accessCode, expiresAt, address}`, or 409.
- They sit under `/rest/node-access/*`, which is owner-only (NA-7). A phone gets 403, no credential 401.

**Local control socket** (`local-control-socket.ts`):
- It answers `access-code` only, with `{nodeId, address, setupCode, expiresAt}`.
- Anything else, `setup-code` included, gets `{"error":"UNKNOWN_REQUEST"}`.
- `requestSetupCode` and `SETUP_CODE_REQUEST` are removed. The client is `requestAccessCodeParts`.

**CLI** (`src/node-access-cli.ts`, a thin entry, plus `src/node-access/node-access-cli-command.ts`, new and testable):
- `access-code --data-dir <dir> [--address <host:port>]` prints `Access code: abps_…` and its validity.
- The address is `--address`, else the node's own reachable address.
- Exit codes:
  - no address at all: exit 1 with "Pass --address";
  - a malformed `--address`: exit 2;
  - `setup-code`: exit 2 with "setup-code is now access-code";
  - a stopped node: exit 1.

**Sandboxes** (`sandbox-pairing.ts`): the in-sandbox script asks `access-code` and keeps only the setup code. Sandbox pairing behaviour is unchanged.

### Docker launcher (`scripts/public/docker/`, bash + PowerShell)

- The `access-code [--name <node>]` command replaces `setup-code`. `setup-code` now fails with "setup-code is now access-code: autobyteus-docker access-code --name <node>". `new-container` ends by printing an access code.
- The in-container client (run with `node -e` through `docker exec`) asks `access-code` and builds the `abps_` code itself:
  - The address is the node's own when it has one (a node that joined a private network itself).
  - Otherwise it is the address the launcher published the node on:
    1. this computer's Tailscale address (published with or without `--allow-local-network`);
    2. else, with `--allow-local-network`, the local-network address of the default route (`ip route` / `route`+`ipconfig`; `Get-NetIPConfiguration` on Windows);
    3. else `127.0.0.1`. The launcher then adds a line saying only AutoByteus on this computer can use the code.
- The output is "Access code for <node>: abps_…", then "Valid once, until …. In AutoByteus: Nodes > Add a node, and paste it. It connects to <address>." Standard output holds only these lines, as before.
- A node older than access codes answers `UNKNOWN_REQUEST`. The client exits 3, and the launcher fails at once with "runs a server older than access codes: update it (autobyteus-docker update --name <node>)". It does not wait 90 s.
- The help texts and the URL block's "Next step" line are updated.

### Desktop (`autobyteus-web`)

**`utils/accessCode.ts`** (new): the app's reader and checks.
- `readAccessCode` returns the fields or `malformed`.
- `checkAccessCode(text, {now, forNodeId, listedNodeIds})` refuses with `expired`, `anotherNode` or `alreadyListed`.
- A used code is refused by the node at the exchange (`NODE_SETUP_CODE_INVALID`).
- T-6's Add a node uses the same checks, `alreadyListed` included.

**Needs connecting** (`NodeAccessNotice.vue`):
- The box takes an access code. Malformed, expired, or another node's code than the row's (when the row's node ID is known) is refused before connecting. The setup code inside is what gets exchanged.
- A bare setup code is still exchanged as it is. This is the path of a node older than access codes, whose CLI prints setup codes.
- Texts (en + zh-CN): the commands named are `access-code`; there are new errors for malformed, expired and another node; "used or expired" covers 401.

### Docs

- `node_access_model.md`:
  - NA-5 now covers the access code, with Create access code shown only for an address the node really listens on, never loopback;
  - NAS-03 and NAS-32 use `access-code`;
  - new NAS-55 row;
  - status table and code map updated.
- `GLOSSARY.md`: new **Access code** entry; Setup code adjusted.
- Server `README.md`: the CLI, the address rule, `--address`.
- `docker/README.md`: `access-code`, the address in the code, the older/newer mismatch, the command list.
- `docs/android_mobile_access.md`: steps 3–4.

## Decisions Taken in the Build (for review)

1. **The launcher's address order: Tailscale first, then the LAN with `--allow-local-network`, then 127.0.0.1.**
   - Rule: per decision 1, the code should point where another computer reaches the node.
   - Trade-off: a desktop on the same computer then connects through the Tailscale address while Tailscale runs.
   - Fallback: with no Tailscale and no `--allow-local-network`, 127.0.0.1 is the only working address, and the launcher says so.
2. **The bare setup code stays accepted in the Needs-connecting box.** This is the app side only. The socket's clean cut is unchanged. Without it, a newer app could not connect a node whose server predates access codes. T-6's Add a node takes access codes only, because it needs the address.
3. **Exit 3 for an older node** in the launcher's client, so the launcher fails at once instead of waiting 90 s.
4. **The CLI command moved into a module** (`node-access-cli-command.ts`) so it can be unit-tested without a TS runner. `dist/node-access-cli.js` keeps its path and behaviour.
5. **The launcher and CLI texts say "Nodes > Add a node"** (the CLI uses "→"). That entry arrives with T-6, in the same ticket and release. Until T-6 lands on the branch, the code can be pasted into a node's Needs-connecting box.

## Release-notes material (for delivery)

- Setup codes are now **access codes** (`abps_…`). One paste adds and connects a node: the code carries the node and its address.
  - Docker: `autobyteus-docker access-code --name <node>`; `new-container` prints one.
  - Server install: `node dist/node-access-cli.js access-code --data-dir <dir> [--address <host:port>]`.
  - An owner can also create a code from the desktop (Create access code) when the node has an address another computer reaches.
- **`setup-code` is gone.** Update the launcher (`autobyteus-docker install`) together with the nodes:
  - an **older launcher** asking a newer node gets "unknown command";
  - a **newer launcher** asking an older node is told to update that node first (`autobyteus-docker update --name <node>`).
- A pasted code is checked before connecting: malformed, expired, or for another node is refused; a used one is refused by the node.

## Checks Run (2026-11-30, this worktree)

| Check | Result |
| --- | --- |
| Server typecheck | PASS: production 0; test files 972/299 = baseline |
| Server unit + architecture + in-process e2e: `tests/unit/node-access`, `tests/unit/sandboxes`, `tests/unit/server-addressing`, `tests/unit/api`, `tests/e2e/node-access`, `tests/architecture` | 73 files, 421 tests pass. After the CLI move: `tests/unit/node-access` + architecture 21/114 pass |
| New server tests | `access-code.test.ts`: format; service; socket; CLI (own address, `--address`, none → 1, malformed `--address` / `setup-code` / usage → 2, stopped node → 1); REST NAS-55. `listen-address.test.ts`: wildcard / IPv4 / IPv6 / loopback / host name / specific IP. `local-control-socket.test.ts`: rewritten for `access-code`; an older launcher's `setup-code` gets UNKNOWN_REQUEST |
| Launcher, `scripts/tests/test_public_docker_launcher_access_code.py` (renamed from `_setup_code`) | 13 tests, 12 pass, 1 skipped (pwsh parse: no `pwsh` on this Mac). New cases:<br>• the address in the code with and without Tailscale;<br>• the launcher's real client JS against a real Unix socket, with the code decoded (published address; the node's own address wins);<br>• an older node → exit 3 and an immediate "update it";<br>• `setup-code` → the pointer, plus the PowerShell text contract |
| Launcher, `test_public_docker_launcher_shared_workspace.py` | 42 tests, 40 pass, 2 skipped (as before); the fake Docker now answers in the access-code shape |
| Web typecheck | PASS: production 0; test files 85/35 = baseline |
| Web guards and audits: `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | PASS |
| Web tests: `components/settings`, `electron/nodeAccess`, `utils`, `stores`, `localization` | 295 files / 2426 tests, plus 19 / 55; all pass. New: `utils/__tests__/accessCode.spec.ts` and `components/settings/nodes/__tests__/NodeAccessNotice.spec.ts` |
| Secret Gate `origin/codex/autobyteus-661-private-network..HEAD` | PASS (no secrets found) |

Not run here (for API/E2E):
- The Docker e2e tests that use the CLI inside a real node image: `github-private-repository-docker-node`, `running-runs-docker-node`, `sandbox-live`.
- The PowerShell launcher on Windows; the `pwsh` parse test (no `pwsh` installed).
- The launcher against a real container.

These need Docker and an image built from this branch, on an isolated instance, never `~/.autobyteus`. No founder node is touched.

Known, not T-7: appUpdateErrorClassifier.spec.ts fails 3/4 only in a checkout whose path contains 'network' (FU-661-08; passes in other checkouts). The updater code is untouched.

## Scope

- In scope: REQ-021's backend, the launcher, the CLI, and the app's checks in the existing Needs-connecting box.
- Not in scope (T-6): the Manage Nodes structure; This node → Create access code and Controlled by → Revoke (REQ-022, existing NA-11 routes); Add a node by access code; Found → Control.
- No updater code changed (FU-661-08). No release, tag or push.

## Next

- `/code_reviewer` (Large / High).
- Then API/E2E for the Docker and Windows paths above.
- Then T-6 continues on top.

## CRR-013 round (two Local Fixes), commit 025024419c

- **CR-T7-001: `build-studio-server.ts` over 500 effective lines.**
  - The node's extension inputs moved into `extensions-composition.ts` as `composeNodeExtensions(dataDir)`: platform, desktop node, catalog source, fetch and the private-network context. `composeExtensions` is unchanged for its tests.
  - `build-studio-server.ts` drops three imports and three wiring lines: 504 → **498** effective lines, no line compressed.
  - No behavior change. `extensions-composition` imports only `currentPrivateNetworkContext` from `private-network-composition`, which imports nothing from it at runtime (only types from `src/extensions`).
- **CR-T7-002: stale `setup-code` instructions.**
  - `docker/README.md`: the direct-command paragraph now gives `… node-access-cli.js access-code --data-dir /home/autobyteus/data --address <host>:<port>`, with the reason (a container has no address of its own).
  - `node_access_model.md`:
    - the glossary line now reads "the UI says 'access code' … and 'pair'";
    - NAS-04 and NAS-33 take an access code;
    - NAS-34 and the NA-4 status row name `access-code`.
  - `docs/android_mobile_access.md` line 41 now says access code.
  - A repo-wide grep of `*.md` outside tickets finds `setup-code` only in the two intentional "replaces / formerly `setup-code`" lines of the Docker README.
- **Checks:**
  - server typecheck at baseline (972/299);
  - `tests/unit/extensions`, `extensions-routes`, `tests/unit/compositions`, `tests/unit/node-access` and `tests/architecture`: 30 files, 169 tests pass;
  - Secret Gate PASS.

## DEC-661-03 round (targeted review), commits 8cab6e504b, 3f9f7d1940, 17cb3dc5b8

The Solution Designer's evidence decision DEC-661-03 and wording direction, 2026-11-30. The Get-UsedPorts fix is kept in T-7 (scope decision, same day). The defect is also recorded as FU-661-09 for the PM, because it is live on origin/personal.

- **8cab6e504b**, the workflow and the smoke:
  - `.github/workflows/docker-launcher-windows.yml` runs on windows-latest, with triggers limited to codex/autobyteus-661-** pushes and PRs that touch `scripts/public/docker/**`, `scripts/tests/windows/**`, the access-code test or the workflow.
    1. The pwsh parse test from `test_public_docker_launcher_access_code.py`. A skip fails the step.
    2. `scripts/tests/windows/launcher-access-code-smoke.ps1`: the real `autobyteus-docker.ps1` in a child pwsh against `scripts/tests/windows/docker.ps1`. That fake Docker runs in-process from PATH, so arguments arrive exactly as passed, and every path ends with `exit`. It checks new-container, access-code, setup-code, an older node (exit 3 → "update it", no wait), and `--allow-local-network` with the real `Get-NetIPConfiguration`.
  - Wording: the launcher (bash + PowerShell), CLI and docs say "Manage Nodes > Add node > Access code" (">" in the launchers, "→" in the CLI and docs), per the catalog.
  - ASCII: a "§" in a Commands.ps1 comment became "section". Windows PowerShell 5.1 reads BOM-less files as ANSI.
- **3f9f7d1940**: the smoke runs the launcher in a try/catch that prints `ScriptStackTrace` on failure.
- **17cb3dc5b8**: `Get-UsedPorts` (`powershell/DockerRuntime.ps1`) now returns `,$ports`.
  - Before, PowerShell unrolled the returned HashSet: empty became `$null`, one port a bare int.
  - `Pick-Port`'s `.Contains`/`.Add` then threw "You cannot call a method on a null-valued expression", and `new-container` failed on Windows.
- **Runs:**
  - before the fix, **46385095852** (failure, with the stack at `Pick-Port` ← `Select-Ports` ← `Start-Node` ← `New-Container`);
  - after, **46385497999** (success, every check PASS; the default-route IPv4 was 10.1.0.27).
  - 46384640203 is the first run, before the stack-trace wrapper.
- **Local:** bash -n OK; the launcher Python suites pass (55 tests, 3 skipped); `access-code.test.ts` passes (6); Secret Gate PASS before each push.

**Constraint (Solution Designer, 2026-11-30):** the PM made the Windows launcher fix its own release Task, autobyteus-680. The release team cherry-picks **17cb3dc5b8**'s launcher line onto personal.
- On this branch, keep that line exactly as it is (`return ,$ports` and its comment in `Get-UsedPorts`), so the later merge of 661 is clean.
- Don't rewrite or squash that commit, and don't push or merge it beyond this branch.
- If review asks to change that line, tell the Solution Designer first.

## autobyteus-680 additions (FU-001, FU-002), commits 4e1be003bc, 28bd56dae2

These come from the Solution Designer, out of autobyteus-680's delivery (`autobyteus-delivery-records/windows-launcher-ports-680-20261130/follow-ups.md`). 680 merged the launcher line byte-identically (same patch-id).

- **28bd56dae2:**
  - `docker-launcher-windows.yml` also runs on pushes to `personal`, with the same path filters.
  - The smoke now runs `new-container` with no, one and two existing nodes. These are the three unrolled shapes of the port set: `$null`, an int and an array. It checks that each new node gets its code and its own port.
- **4e1be003bc** `docs(testing)`, committed on its own as TESTING.md requires:
  - the "Docker launcher (offline)" row now says the PowerShell launcher is only parsed and text-checked there;
  - a new row, "Docker launcher on Windows", names the workflow and the local command;
  - Rule 11: a PowerShell launcher change is proven by a passing Windows run, and the report names it.
- **Run 46390392083** (head 28bd56dae2): success, every check PASS. new-container with 0, 1 and 2 existing nodes got three different ports (58026, 58027, 58028); `--allow-local-network` carried 10.1.0.218.
- The cherry-picked line (`return ,$ports`) is unchanged.
