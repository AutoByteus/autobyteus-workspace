# Investigation Notes: Computers (autobyteus-739)

Canonical notes for requirements and design. Worktree `computers-739`, branch `codex/computers-739`,
fast-forwarded to `origin/personal` `127bc64358` on 2026-12-07.

## 1. Request and decisions so far

- Task autobyteus-739 (PM): a second kind of sandbox, a disposable Linux desktop + browser that an agent on the node
  controls from outside; includes FU-731-01 (Chromium starts by itself) and FU-731-02 (a timed-out command is really
  stopped); same guardrails; a usage skill as a PR to the public skills repository (and fix the stale
  `autobyteus-sandboxes` skill); a security statement. Not in 739: remote computers from a paired node (hook only),
  a public service. The founder approves requirements and design before anything is built.
- PM instruction: the screen handoff is in 739; saved per-user browser profiles are a later Task.
- Founder, 2026-12-07 (this conversation):
  - D1 Name: everything is a **computer**; one tool family `create_computer`, `run_in_computer`, `destroy_computer`;
    today's sandbox becomes a computer with AutoByteus inside (an `autobyteus` block); the word "sandbox" leaves
    the product (clean rename, no aliases).
  - D6 Custom applications: an application's user does not see the agent but must see and operate the screen in
    the application. The platform gives the application the facts (events) and an easy way to show and operate the
    screen; what to show is application logic.
  - D3 Chromium switch: option (b), remove the `mobile-safe` leftover and give the base image a clear switch.
    "I don't mind the cost, I just want clean code."
  - Work step by step: investigation → requirements → full-flow prototype → design → build → publish.
- Data contract written first: [data-contract.md](data-contract.md) (DESIGN.md rule 13).

## 2. Current code (evidence)

### 2.1 Sandboxes (autobyteus-581), `autobyteus-server-ts/src/sandboxes/`

- `sandbox-manager.ts`: create (platform check, image, folders, serialized limit of 4, `starting` record, start,
  pair, import packages, `ready`, expiry timer), `runIn` (argv, 1–600 s, 64 KiB caps, `truncated || timedOut`),
  `destroy` (keeps folders), `sweepAtStart` (records, containers by host label, peers marked `sandbox`), refusal codes
  `SANDBOX_*`, ownership by `createdByRunId`.
- `sandbox-docker.ts`: `docker run -d --name autobyteus-<id> --label autobyteus.sandbox=<id> --label
  autobyteus.sandbox.host=<node> -p 127.0.0.1:<port>:8000 --memory 6g --cpus 4`, bind mounts, anonymous volumes,
  env by name; `exec` = `docker exec` with a client-side SIGKILL at the limit (the command keeps running inside:
  FU-731-02); `rm -f -v`; `ps -a --filter label=…`.
- `sandbox-records-store.ts`: `<appDataDir>/sandboxes/sandboxes.json`.
- `sandbox-folders.ts`: protected folders (home, credential folders, app data, test vault), mount paths
  `/home/autobyteus/{workspace,shared/<name>,data}`.
- `sandbox-settings.ts`: `AUTOBYTEUS_SANDBOX_IMAGE`, `AUTOBYTEUS_RELEASE_VERSION`, limits 4 / 120 / 480 min / 6g / 4.
- `sandbox-pairing.ts`: setup code via `docker exec`, setup exchange, package import.
- Tools: `agent-tools/sandboxes/sandbox-tool-contract.ts` (names, descriptions, schemas, parsers),
  `sandbox-tool-manifest.ts` (one manifest for native and MCP), `sandbox-native-tools.ts`;
  `agent-tools/mcp/providers/sandbox-tools-mcp-adapter-provider.ts` ("the catalog offers them only to agents whose
  definition lists them"); `agent-work-journal/rendering/platform/sandbox-tool-converters.ts`.
- Peer mark: `remote-collaboration/settings/peer-store.ts` row field `sandbox: true` (absent otherwise);
  `peer-directory.ts`, `peer-pairing.ts`, `domain/peer-node.ts`.
- The tools shipped in v1.5.15-beta.5 and every later beta (to beta.13).

### 2.2 Node desktop viewer (the screen the app already shows)

- `api/websocket/node-desktop.ts`: `/ws/node-desktop?mode=view|control[&access_token=]`, gated; query strictly
  validated; close codes 4400/4404/4429/4502 plus the gate's 4401/4403.
- `node-desktop/node-desktop-stream.ts`: WebSocket ↔ TCP bridge to an RFB target `{host, port}`, back-pressure
  watermarks, one metadata log line; the target is a parameter, so a computer's published port fits unchanged.
- `node-desktop/rfb-viewer-input-filter.ts`: View drops keys and pointer; both modes drop xvp and SetDesktopSize.
- `node-desktop/node-desktop-viewers.ts`: at most 4 streams per node, 2 per phone.
- Web: `autobyteus-web/utils/nodeDesktopClient.ts`, `components/workspace/tools/VncViewer.vue`,
  `NodeDesktopTile.vue`, `@novnc/novnc` `1.7.0-g7c36fab` (only in `autobyteus-web`).

### 2.3 Applications (custom applications on the application SDK)

- `applications/brief-studio`, `applications/socratic-math-teacher`; agents select tools in
  `agent-config.json` `toolNames` (for example `["get_brief_context", "publish_artifacts", "send_message_to"]`).
- Application page: an opaque-origin iframe; its only node endpoints live under
  `/rest|/ws/application-pages/<applicationId>/<pageToken>/…` (`api/security/application-page-origin.ts`). Platform
  WebSocket routes there: `agent-communication/*`, `backend/notifications`; the app's own routes are under
  `backend/routes/*` (`api/websocket/application-backends.ts`). A platform `computer-desktop` route does not collide.
- Backend events: `eventHandlers` keys `runStarted|runTerminated|runFailed|runOrphaned` ↔ families `RUN_*`
  (`autobyteus-application-sdk-contracts/src/index.ts`), delivered `AT_LEAST_ONCE` with a journal sequence and the
  run's `binding` (which carries `agentRunId`, and members' `agentRunId` for teams). Produced by
  `application-orchestration/services/application-run-observer-service.ts` through
  `ingressService.appendBindingLifecycleEvent({ family, binding, payload })`; `lookupStore` maps run IDs to bindings
  (so a creating run's application can be found).
- Application runs are hidden from the user's run list unless `AUTOBYTEUS_SHOW_APPLICATION_RUNS`.

### 2.4 Desktop base image (`/Users/normy/autobyteus_org/browser_docker`, `AutoByteus/browser-docker`)

- `origin/main` `VERSION` 1.4.2 (published 2026-11-21, autobyteus-598); the product pins it
  (`ebeec5840f`, `docker/system-level.json` `baseImages.default` `sha256:86b7891d…`, `zh` `sha256:c381f2e8…`,
  `Dockerfile.monorepo` `ARG BASE_IMAGE_DIGEST`).
- `start-chrome.sh`: `--no-first-run --disable-gpu --disable-dev-shm-usage --remote-debugging-port=9222`, plus
  `--no-sandbox` only when `AUTOBYTEUS_NODE_PROFILE=mobile-safe`. The only reader of `mobile-safe` in either
  repository's code (product search with ripgrep, excluding tickets: none; image repo: only this script, plus old
  ticket records under `requirements/`).
- Its `RELEASE.md`: linear `main`, `codex/<ticket>` branches, checks `tests/validate-source-contract.sh` and
  `tests/validate-build-wrapper.sh`; **publish only on the founder's explicit word**; both variants
  (default, `zh`) for amd64 and arm64; rollout: bump `system-level.json` `baseImages`, the `Dockerfile.monorepo`
  default and `systemInputsSha256`, then the server image release.
- The local checkout is on an old branch 33 commits behind `main`; left untouched (read with `git show origin/main:`).

### 2.5 Skills repository (`/Users/normy/autobyteus_org/autobyteus-skills`, `AutoByteus/autobyteus-skills`)

- `autobyteus-sandboxes/SKILL.md` on `main` (stale "Remote Collaboration must be on" line and
  `SANDBOX_REMOTE_COLLABORATION_OFF` row, per 679); `browser-automation/` (the CDP CLI the agent runs inside a
  computer). Do not push to `main`: a PR.

## 3. Prototype evidence

- First 739 prototype (before 2026-12-07): base image with `AUTOBYTEUS_NODE_PROFILE=mobile-safe`: CDP 9222/9223
  answered in about 3 s; browser-automation inside the container typed a search, clicked, saved a screenshot to the
  workspace; xdotool and scrot work; `timeout --signal=TERM --kill-after=2 N` stopped the foreground command (124)
  and kept an intentional `nohup` job. Container `sbx739-probe-computer` removed 2026-12-07.
- 2026-12-07 screen probe ([probes/rfb-handshake.mjs](probes/rfb-handshake.mjs),
  [probes/rfb-handshake.log](probes/rfb-handshake.log)): `-p 127.0.0.1::5900`; RFB 3.8, security None, ServerInit
  1920×1080; CDP ready in ~2 s. Container `sbx739-probe-screen` removed.
- 731 evidence (Chromium fails without the switch; leftover-process timeout): 
  `/Users/normy/autobyteus_org/autobyteus-delivery-records/sandbox-computer-731-20261204/`.

## 4. Open technical facts for design

- How the frontend SDK ships a viewer (noVNC is only in `autobyteus-web`; a custom `1.7.0-g7c36fab` build).
- Exact place to emit `COMPUTER_READY` / `COMPUTER_REMOVED` into the application event journal, and whether new
  families need an SDK contract version bump.
- Whether an application agent on each runtime (native, Codex, Claude MCP) gets the computer tools by `toolNames`
  (prototype).
- Rendering of the `create_computer` tool-call card in Studio and its "Open desktop" action.

## 5. Design-phase evidence (2026-12-07)

- **Full-flow validation** of the contract: see [data-contract.md](data-contract.md) §6 and
  [probes/computer-flow-probe.log](probes/computer-flow-probe.log). Probe image `autobyteus-probe/computer-739:switch`
  built locally from [probes/switch-image/](probes/switch-image/) (pinned base + proposed `start-chrome.sh`); all probe
  containers removed by exact name (`autobyteus-cmp_probe739n`, `autobyteus-cmp_probe739a`,
  `autobyteus-cmp_probe739node`).
- **Docker nodes and Chromium:** `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:70-71` starts nodes
  with `--cap-add SYS_ADMIN --security-opt seccomp=unconfined`; no launcher code sets `AUTOBYTEUS_NODE_PROFILE`.
  Today's sandbox nodes run without those, which is why their Chromium failed (731).
- **Studio:** `autobyteus-web/components/layout/RightSideTabs.vue:68-70` shows `VncViewer` for tab `vnc`
  (label `shell.rightTabs.vncViewer` = "VNC Viewer", `localization/messages/en/shell.ts:128`); `VncViewer.vue` shows
  one `NodeDesktopTile`; the tab shows a remote note for a run on another node (`RightSideTabs.vue:136-141`).
  `stores/agentActivityStore.ts:258` keeps each run's tool activity results; MCP tool names may carry a prefix
  (`tests/e2e/desktop-stopped-call-trace-cases.mjs:147` matches `endsWith("__<tool>")`).
- **Stored names (DESIGN.md rule 10; Data Migration Guideline §2-§4):** `peers.json` rows carry `sandbox: true`
  (`remote-collaboration/settings/peer-store.ts:48,58,73`); records `<appDataDir>/sandboxes/sandboxes.json`
  (`sandbox-records-store.ts`); result folders `<appDataDir>/sandboxes/<id>/{workspace,run-memory}` kept after destroy
  (`sandbox-manager.ts`); setting `AUTOBYTEUS_SANDBOX_IMAGE` is a predefined server setting
  (`services/server-settings-service.ts:329`) persisted in `<appDataDir>/.env` (`config/app-config.ts:289,472`).
  Container labels `autobyteus.sandbox*` and names `autobyteus-sbx_*` (`sandbox-docker.ts`).
- **Predecessor migrations read:** `20261206_peer_private_network_provider` (peers.json rewrite pattern: tolerant
  JSON read, atomic rewrite with mode, SKIPPED/MIGRATED/FAILED, STARTUP_ONLY, gates nothing); registry order in
  `app-data-migrations/released-migration-order.json` (last: `20261206_peer_private_network_provider`); frozen
  `frozen/released-peers-file.ts`, `frozen/released-node-identity-file.ts`.

## 6. Design-phase evidence, second pass (2026-12-07, read-only)

| Source | Observation |
| --- | --- |
| `autobyteus-server-ts/package.json` "files" (`dist`, `prisma`, `application-packages`); `autobyteus-web/scripts/prepare-server.mjs` (`pnpm deploy --legacy`) | `docker/system-level.json` is not in the packaged server today; the plain image pin is unreadable at runtime unless shipped |
| `scripts/write-release-identity.mjs`, `src/restart-resume/release-identity.ts` | Precedent for build-time stamps in `dist`; not chosen (second copy, absent in source runs) |
| `docker/system-level.json` (level 2, `baseImages.default` `sha256:86b7891d…`, `zh` `sha256:c381f2e8…`); `Dockerfile.monorepo:6`; `scripts/server-package/check-system-level.mjs` | Changing the base raises `level` and `systemInputsSha256` |
| browser-docker `origin/main` `f6fde98` (1.4.2): `start-chrome.sh:11` the only code reader of `mobile-safe`; `tests/validate-source-contract.sh:94`; `RELEASE.md` "Release Decision", "Watching The Rollout" | Switch change is one file plus tests and README; publish on the founder's word, then the product pin |
| `api/websocket/node-desktop.ts:40-66`; `node-desktop-viewers.ts`; `node-desktop-stream.ts:20-30,107-140` | Registry made per registration; close reasons fixed in stream and registry; filter result has `forward` only |
| `rfb-viewer-input-filter.ts:7-17` | Control forwards KeyEvent (4), PointerEvent (5), QEMU key (255); View drops them |
| `api/security/node-route-permissions.ts:31-42,107-126` | Unlisted WS routes are owner-only; `/rest/*` defaults to owner + phone unless an owner action |
| `compositions/build-studio-server.ts:354-356,464-482` | Sandboxes composed before route registration in the same function |
| `agent-tools/sandboxes/sandbox-tool-manifest.ts`, `…-contract.ts`, `…-native-tools.ts`; `mcp/providers/sandbox-tools-mcp-adapter-provider.ts` | One manifest, two entry forms; unknown arguments refused |
| `claude-session-event-converter.ts:51-60`; `antigravity/stream/agy-mcp-tool-call.ts:23`; `codex/agent-tools-mcp/codex-agent-tools-mcp-event-payload.ts` | Agent Tools MCP tool names reach events without the server prefix |
| Web `utils/nodeDesktopClient.ts`, `composables/useVncSession.ts:89-90`, `components/workspace/tools/NodeDesktopTile.vue` (no props), `VncViewer.vue` | The node desktop route is hard-wired; one tile |
| Web `utils/toolCardPresentation.ts`, `components/conversation/ToolCallIndicator.vue:84,174`, `types/segments.ts:20-29` | Cards carry `toolName`, `arguments`, `result`, `status`; a card click opens Progress |
| Web `localization/messages/en/agentRuntimesSettings.ts:10,43` and `__tests__/agentRuntimesSettingsCatalog.spec.ts:16-21` | Sign-in notes name the tab "VNC Viewer": derived consumer of the tab label |
| Web `localization/messages/en/mobileNodeDesktop.ts:5` | Phone title "VNC Viewer" |
| `app-data-migrations/` layout; `migrations/peers-to-node-keys/peers-to-node-keys-migration.ts:64-138` (`.env` edit); `frozen/released-node-identity-file.ts`; `frozen/released-peers-file.ts`; `released-migration-order.json` (last `20261206_peer_private_network_provider`) | Migration precedents and shared frozen readers |
| `docs/design/data_migration_guideline.md` §4 "Sealed migration area" | Imports limited to `domain/`, Node APIs, third-party; per-migration folder; boundary test |
| Skills `origin/main`: `autobyteus-sandboxes/SKILL.md`, `README.md:31`; Codex `sandbox_mode` lines (other meaning) | Skills PR scope |
| Probe `computer-flow-probe.mjs:30-38` | Readiness = `docker exec … curl -s -m 2 http://127.0.0.1:9222/json/version` until `webSocketDebuggerUrl` |
