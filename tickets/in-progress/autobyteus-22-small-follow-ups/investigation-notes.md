# Investigation Notes — autobyteus-22 (small follow-ups batch)

## Investigation Meta

- Package identifier: `autobyteus-22-small-follow-ups`
- Request / ticket: Project Task `autobyteus-22` (Project `project_de48ed0e-f4a2-43d7-b22a-4c162c9b1dda`), five items A–E
- Workspace root: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups`
- Repository mode: `Git`
- Task worktree / branch: the path above / `fix/autobyteus-22-small-follow-ups`
- Resolved base remote / branch / revision: `origin/personal` @ `4a8c53c0f4` (fetched 2026-12-03)
- Finalization target remote / branch: `origin/personal`. **Merge hold:** nothing is merged into or pushed to origin/personal until the Project Task Manager confirms. The merge plan goes to the PTM, which applies the Mac node's four conditions (message of 2026-12-03, recorded in requirements `CON-*`).
- Bootstrap result: worktree created from fresh `origin/personal`; `pnpm install --frozen-lockfile` and `pnpm prepare:source` (server) done in the worktree (pnpm 10.28.2 through a corepack shim at `/tmp/ab22-bin`, outside the repository)
- Bootstrap blocker: none
- Current solution revision ID: `SR-001`
- Authorities read (requirements reading gate, 2026-12-03): `references/requirements-engineering.md`, `references/finding-the-cause.md`, `references/ticket-scope.md`; templates for requirements, investigation notes and solution revision record; `TESTING.md` sections on load and Rule 12 (for Item C)
- Investigation status: complete for requirements; architecture investigation extends these notes (section Architecture Investigation Findings)

## Initial Request And Clarifications

- Original request: the Task text (user, 2026-12-03: "Merge the smaller follow-ups into one and then work on it."). Items A (relay login-token settings), B (not-signed-in chat error), C (two timing-sensitive server tests), D (Docker nodes on the same Linux computer: hint, Tailscale state, pairing), E (document the sandbox-preserving isolated-app launch).
- Clarifications received: PTM message 2026-12-03 with the Mac node's conditions for the merge plan: (1) list every file under `scripts/public/docker/` separately, keep launcher changes separable (own commits), autobyteus-623 ownership rules, launcher tests with a fake docker only; (2) no change to `TESTING.md`, `RELEASE.md` or `DESIGN.md` without the founder's yes: each proposed as its own commit with exact wording; (3) Item C waits on an event/condition, not a longer fixed wait; (4) the plan names every file outside `tickets/` and every user-visible text change as release-note lines.
- User-supplied facts and constraints: do not change the running desktop app, its data, or docker-8001/8002; disposable instances only; no release.
- Initial ambiguity: Item B "team decides whether to also check before a run starts"; Item D.3 "team decides a safe way".

## Product And Domain Understanding

- Product area: server settings (A), agent run error reporting (B), server unit tests (C), Manage Nodes / Phone Setup / node network admission (D), contributor documentation for isolated app instances (E).
- Affected actors: node owner (A, D), any chat user (B), contributors and agents running tests (C) and isolated instances (E).
- Terminology: *desktop node* = the desktop app's embedded node; *Docker node* = a node in a container created by `autobyteus-docker`; *network admission* = the node's check of a connection's client address before any key (`NetworkAdmission`).

## Source Log

| Date | Type | Exact Source / Command | Why | Finding | Follow-Up |
| --- | --- | --- | --- | --- | --- |
| 2026-12-03 | Code | `autobyteus-server-ts/src/services/server-settings-service.ts` L104–108, L345–360, L400–404 | Item A | `SENSITIVE_SETTING_NAME = /(API[_-]?KEY\|TOKEN\|…)/i`; one exact exemption (`AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`). `updateSetting` refuses any match; predefined settings with a value are still listed | E-A1 | — |
| 2026-12-03 | Doc | `tickets/done/codex-relay-https-19/follow-ups.md` FU-003; `.../evidence/API-08-12-live-r1/CRD-01.json` | Item A source | Both relay settings refused with "Sensitive settings must use their write-only credential editor." | E-A1 | — |
| 2026-12-03 | Code | `autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relay-settings.ts` L8–10, 56–92 | Item A semantics | `…_LOGIN_TOKEN_RUNTIMES`: runtime list validated against `claude_agent_sdk, codex_app_server, grok_build`; `…_LOGIN_TOKENS`: `true` switch | E-A2 | — |
| 2026-12-03 | Command | `evidence/SD-B1-codex-not-signed-in-probe.mjs` with a throwaway `CODEX_HOME` → `evidence/SD-B1-codex-not-signed-in.log` | Item B, Codex | E-B1 | E-B1 | — |
| 2026-12-03 | Command | `claude -p … --output-format stream-json --verbose` with a throwaway `CLAUDE_CONFIG_DIR`/`HOME` → `evidence/SD-B2-claude-not-signed-in.log` | Item B, Claude | E-B2 | E-B2 | — |
| 2026-12-03 | Command | `agy -p` on the host with a throwaway HOME → `evidence/SD-B3-antigravity-not-signed-in.log` | Item B, Antigravity | **Not isolated**: agy found the user's existing sign-in outside HOME and ran one turn ("Say hi.", 9,984 tokens). No setting or file of the user was changed. Discarded as evidence of the signed-out case; redone in a container (next row) | E-B3 | — |
| 2026-12-03 | Command | disposable `docker run --rm autobyteus/autobyteus-server:beta` (no login, no ports): `evidence/SD-B4-grok-acp-probe.mjs`, `agy -p`, `agy models` → `evidence/SD-B4-grok-antigravity-not-signed-in.log` | Item B, Grok and Antigravity | E-B3, E-B4 | E-B3, E-B4 | — |
| 2026-12-03 | Code | `backends/codex/thread/codex-thread-notification-handler.ts` L100–120; `backends/codex/events/codex-error-kind.ts`; `backends/claude/session/claude-session-output-events.ts` L54–100; `runtime-management/agent-runtimes/agent-runtime-sign-in-reader.ts`; strategies `codex/claude/grok/antigravity-agent-runtime-strategy.ts` `readSignIn` | Item B, where errors are classified and who owns "signed in" | E-B5, E-B6 | — | — |
| 2026-12-03 | Code | `autobyteus-web/services/agentStreaming/protocol/messageParser.ts` L92–110; `handlers/agentStatusHandler.ts` L129–160; `components/conversation/segments/ErrorSegment.vue` | Item B, how chat shows errors | E-B7 | — | — |
| 2026-12-03 | Doc | `tickets/done/remote-node-runtime-sign-in/investigation-notes.md` E-07; `evidence/SD-02-docker-node-codex-401.log` | Item B origin | 6× 401 on the user's Docker node | — | — |
| 2026-12-03 | Command | 10 runs of both Item C test files in the HDD worktree → `evidence/SD-C1-hdd-10-runs.log` | Item C, does it still fail on HDD | E-C1 | E-C1 | — |
| 2026-12-03 | Code | `tests/unit/agent-execution/backends/claude/claude-provider-turn-race.test.ts` L82–90; `tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts` L150–165, L355–390; `git log` of both | Item C, current waits | E-C2, E-C3 | — | — |
| 2026-12-03 | Code | `autobyteus-web/localization/messages/{en,zh-CN}/privateNetworkNodes.ts` `nodes.nodeCode.needsText`; `components/settings/nodes/NodeAccessNotice.vue` L11 | Item D.1 | E-D1 | — | — |
| 2026-12-03 | Code | `scripts/public/docker/autobyteus-docker.d/bash/commands.sh` L117–129, L184–245, L270–284, L389–392; `core.sh` L20–60 | Item D.1, what the CLI accepts | E-D1 | — | — |
| 2026-12-03 | Code | `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts` L67–92; `stores/phoneAccessStore.ts` L95–140; `types/remoteAccess.ts` L11–18 | Item D.2 | E-D2 | — | — |
| 2026-12-03 | Code | `autobyteus-server-ts/src/node-access/services/network-admission.ts`; `remote-access/services/network-interface-classifier.ts` L25–48; callers `api/security/node-access-gate.ts` L49, `mcp-gateway/mcp-gateway-access.ts` L29 | Item D.3 | E-D3 | — | — |
| 2026-12-03 | Runtime | `ip -4 -o addr show`; `docker inspect … autobyteus-server-0/1` (read only) | Item D.3 host facts | docker0 172.17.0.1/16; containers 172.17.0.3 (8001), 172.17.0.2 (8002); tailscale0 100.100.151.112; wlp10s0 192.168.2.124/24. Ports are published on 127.0.0.1 and the Tailscale address | E-D3 | — |
| 2026-12-03 | Doc | `tickets/done/sandbox-provider-relay-581/requirements-doc.md` DEC-105 rows | Item D.3 prior decision | Linux/Windows hosts differ from Docker Desktop; implementation for them was a follow-up | E-D3 | — |
| 2026-12-03 | Doc | `docs/isolated-app-instances.md` L312–370 | Item E | Linux section offers only host changes (sysctl/AppArmor, setuid on the bundled helper) | E-E1 | — |
| 2026-12-03 | Doc | `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-workspace-handoffs/autobyteus-8/agent-package-result.md` L99, `evaluation-report.md` runs table | Item E source | Five runs used `CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox`; renderer Seccomp 2, NoNewPrivs 1, no `--no-sandbox`; agents still listed `/opt` and `~/.ssh` names (foreign-path scan) | E-E1, E-E3 | — |
| 2026-12-03 | Code | `autobyteus-web/scripts/electron-launch/launchEnvironment.mjs` L1–45; `autobyteus-web/electron/server/isolatedBaselineEnv.json`; `git log` (ec52666872, 2026-12-02, autobyteus-623) | Item E, does the variable still reach the app | E-E2 | — | — |
| 2026-12-03 | Runtime | `ls -la /opt/google/chrome/chrome-sandbox`; `sysctl kernel.apparmor_restrict_unprivileged_userns kernel.unprivileged_userns_clone` | Item E host facts | `-rwsr-xr-x root root`; `apparmor_restrict_unprivileged_userns = 1` | E-E1 | — |

## Evidence

### Item A

- **E-A1 (Read).** `updateSetting` refuses every name matching `SENSITIVE_SETTING_NAME` before any other check; the only exemption is the exact key `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE` (a token *count*). Both relay names contain `TOKEN`, so the API and the Settings page (which calls the same `updateServerSetting`) refuse them. Both are predefined settings (L314–317) with descriptions, so they are listed when set (L354–359) but cannot be saved. The same rule hides unknown sensitive names from the list (`getVisibleSettingKeys`), which is the intended protection for real secrets.
- **E-A2 (Read).** Neither setting holds a secret: one is a comma list of runtime kinds, the other `true`/anything. The relay node's actual login tokens stay in the runtimes' own credential stores; nothing in these values grants access.

### Item B

- **E-B1 (Reproduced, Codex 0.173.0).** With no login, `account/read` answers `{"account":null,"requiresOpenaiAuth":true}`. A turn produces 10 `error` notifications with `willRetry: true`, message `Reconnecting... n/5` (WebSocket 5, then HTTPS 5 after a `warning` "Falling back from WebSockets to HTTPS transport"), each with `codexErrorInfo: {"responseStreamDisconnected":{"httpStatusCode":401}}` and `additionalDetails` "unexpected status 401 Unauthorized: Missing bearer or basic authentication in header…"; then `thread/status/changed` → `systemError`, a final `error` with `willRetry: false` and `codexErrorInfo: {"httpConnectionFailed":{"httpStatusCode":401}}`, and `turn/completed` with `status: "failed"`. From the first error to the final one: about 19 s.
- **E-B2 (Reproduced, Claude Code 2.1.335, the CLI the Agent SDK runs).** With no login: one `assistant` message with `error: "authentication_failed"`, `api_error: "no_credential"`, text "Not logged in · Please run /login"; then a `result` with `is_error: true`, `result: "Not logged in · Please run /login"`. The server already classifies this as `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` (marker list `authentication_failed`, `not logged in`, `please run /login`) but shows the CLI's text, whose "/login" is meaningless in AutoByteus.
- **E-B3 (Reproduced in a disposable container, agy 1.5.23).** `agy -p … --output-format stream-json` with no login prints "Authentication required. Please visit the URL to log in: https://accounts.google.com/o/oauth2/auth?…", then "Waiting for authentication (timeout 60s)… Or, paste the authorization code here", and after the wait a pre-`init` result `{"event":"result","result":{"status":"ERROR","error":"authentication failed or timed out",…}}`. The server's run path spawns agy with `--input-format stream-json` (stdin is the server's pipe), so a run waits about 60 s before that result, which the backend raises as `AgyStartupRefusedError` "AGY_STARTUP_REFUSED: authentication failed or timed out". `agy models` answers at once: "Error: Please sign in to view available models…" (the reader's `AGY_SIGN_IN_REQUIRED`). The host probe (SD-B3) showed that agy's sign-in is not isolated by `HOME`/`XDG_*`; any future probe must run in a container.
- **E-B4 (Reproduced in a disposable container, grok 1.0.97).** ACP `initialize` lists `authMethods: [{id:"grok.com"}]`; `session/new` fails with JSON-RPC error `{"code":-32000,"message":"Authentication required","data":"no auth method id provided"}`. The run fails at activation (session start), before any turn.
- **E-B5 (Read).** Errors become run `ERROR` events with a `code` (e.g. `CODEX_THREAD_STATUS_FAILED`, `CLAUDE_RUNTIME_AUTHENTICATION_FAILED`, `ACP_SESSION_FAILED`, `AGY_STARTUP_REFUSED`) and `error_effect` `diagnostic` (Codex `willRetry`) or `terminal`. A precedent classification exists: `error_kind: "usage_limit"` (autobyteus-646), set by each backend, read by `UsageLimitDetector`.
- **E-B6 (Read).** `AgentRuntimeSignInReader` (`runtime-management/agent-runtimes/agent-runtime-sign-in-reader.ts`) is "the one owner of 'is this runtime signed in'" for the Agent Runtimes page and application launch readiness; it asks each runtime (`account/read`, `claude auth status`, `grok models`, `agy models`) and on a relayed node answers from the relay status. Costs per read: Codex one request to a running app-server; Claude a CLI spawn; Grok and Antigravity a network command (`NETWORK_COMMAND_TIMEOUT_MS`).
- **E-B7 (Read).** The web shows every `ERROR` as an error segment titled "An Error Occurred" with `message` and optional `details`; `diagnostic` errors are shown too (each "Reconnecting… n/5" is its own segment). The wire `ERROR` payload has a fixed key set (`code, message, details, provider_*, error_scope, error_effect, turn_id, occurred_at`), checked by `exactKeys` in the web parser.

### Item C

- **E-C1 (Measured).** At `4a8c53c0f4` in the HDD worktree (ext4, `/dev/sdb1`), shared packages built, 10 consecutive runs at load 1.97–2.45 on 10 cores (`evidence/SD-C1-hdd-10-runs.log`): `claude-provider-turn-race.test.ts` passed 10/10; `agent-package-folder-watcher.test.ts` failed in 4/10 runs (runs 3, 6, 7, 8), always one case of the "catch-up request" block ("re-arms quietly once…" 3×, "repairs a folder that stays unwatched only once…" 1×), each `expected [FakeWatch] to have a length of 2 but got 1`. Before the shared packages were built, one run also showed 3 failures in `agent-package-folder-watcher.test.ts` "catch-up request" cases (`expected [FakeWatch] to have a length of 2 but got 1`, `expected [Array(2)] to have a length of 3 but got 2`); that run was invalid for the Claude file (missing build) but the watcher file does not depend on the missing package, so the watcher failure is a real intermittent failure under that run's load (a concurrent `prisma generate`).
- **E-C2 (Read).** `claude-provider-turn-race.test.ts` was changed on 2026-11-22 (`c27b85c52a`, autobyteus-579 I-4) to wait with `until` (`vi.waitFor`) on what each step asserts; the IMP-06 failures (2026-10-21) predate it. The remaining question is only whether it now passes reliably on the HDD (E-C1).
- **E-C3 (Read).** `agent-package-folder-watcher.test.ts` was changed on 2026-11-20 (`c65a971c90`, fake OS events) and 2026-11-30. It still has fixed-count waits: `settle()` (whenReady + 20 `setImmediate` turns, before negative checks), `untilIdle` (up to 200 turns), and in the catch-up block `advance(ms)` = fake-timer advance + **50 `setImmediate` turns** "to let the catch-up's file-system work finish". Real file-system work (stat/readdir on the libuv thread pool) is not bounded by event-loop turns, so under load a catch-up's work can finish after the 50th turn and the next `expect(watches).toHaveLength(…)` fails. That matches the failing cases (all in the catch-up block). The helper `waitFor` (polling a predicate every 5 ms, 2 s bound) is condition-based.

### Item D

- **E-D1 (Read).** `nodes.nodeCode.needsText` (en and zh-CN) inserts the node's **name in this app** into the command: "autobyteus-docker access-code {{name}}". For a node added by address the name is its URL (the user saw `http://localhost:8002`), and the launcher takes its own node name (positional or `--name`, e.g. `autobyteus-server-1`) and fails with "No launcher state found for http-localhost-8002". `autobyteus-docker status` lists each node as `NODE CONTAINER STATUS http://localhost:<port>`; `access-code` with no name uses the default node (`autobyteus-server-0`). Other texts (`controlHint`, `dockerGuide.connectStep1`, `formHint`) use the placeholder `<node-name>` and are correct.
- **E-D2 (Read).** `recognizeNodeKind` returns `local_container` only when the node reports `runsInContainer` **and** the desktop's address for it is a loopback host. An access code from `autobyteus-docker access-code` carries the host's Tailscale address when Tailscale runs (`access_code_published_address`: Tailscale, else LAN with `--allow-local-network`, else 127.0.0.1), so a node added from a code is at `100.100.151.112:8001` and is classified `remote`. For `remote`, Phone Setup takes Tailscale facts from the container itself (which has no Tailscale) and reports "isn't reachable through Tailscale". For `local_container` it takes this computer's facts from the embedded node (`hostNetwork`) and the node's port. The embedded node's `/remote-access/network` lists this computer's own addresses (`tailscale.address`, `localNetwork.addresses`, `vpnAddresses`).
- **E-D3 (Read + host facts; pairing failure itself as reported by the user, worked around on this computer).** `NetworkAdmission.matches` admits: the private-network program's proven callers, loopback, Tailscale clients on this node's Tailscale address, the allowed local network's subnets, `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`, and everything when the node itself runs in a container. On Linux a container's request to the host's LAN or Tailscale address arrives with the container's bridge address (here 172.17.0.2/.3), which matches none, so the desktop node refuses it (`NODE_NETWORK_REFUSED`) and pairing ends "This node reaches the asking node at none of the addresses it gave." Docker Desktop on macOS forwards container→host connections so they arrive from loopback (autobyteus-581: "`host.docker.internal` reaches host loopback services"), so the same pairing works there without settings. The interface classifier excludes `docker*`, `br-*`, `veth*` etc. from the ways **phones** reach this computer; that rule is about phones and stays. Admission guards the node-access gate (all node API routes, before keys) and the MCP gateway.

### Item E

- **E-E1 (Read + host facts).** autobyteus-8's five evaluation runs started isolated instances of an extracted AppImage on this host (unprivileged user namespaces restricted by AppArmor; the installed app's AppArmor profile covers only its own AppImage path) with `CHROME_DEVEL_SANDBOX=/opt/google/chrome/chrome-sandbox`, Google Chrome's setuid-root helper (`-rwsr-xr-x root root` here). Result: sandbox on, renderer `Seccomp: 2`, `NoNewPrivs: 1`, no `--no-sandbox`, no host change. The doc's Linux section offers only host changes.
- **E-B8 (Reproduced, SR-002).** Signed-out agy started with the server's own argv (`--new-project --agent … --input-format stream-json --output-format stream-json --dangerously-skip-permissions`, stdin a pipe) in a disposable `autobyteus/autobyteus-server:beta` container refuses at once (+0 s) before `init`: stdout `{"event":"result","result":{"status":"ERROR","error":"authentication failed or timed out",…}}`, stderr `Error: authentication required. Run 'agy' to log in, then retry.` No sign-in URL and no 60 s wait in this mode; the URL prompt and wait of SD-B4 belong to `agy -p`. Today this reaches the user as `AGY_STARTUP_REFUSED: authentication failed or timed out` through `AgyStartupRefusedError.fromResult` (`agy-stream-process.ts` L189–191). Evidence: `evidence/SD-B5-agy-server-argv-not-signed-in.log`, probe `SD-B5-agy-server-argv-probe.sh`.
- **E-B9 (Read, SR-002, from ARCH-REV-001).** Grok and Antigravity fail while the run starts. A standalone run's command fails `ACTIVATION_FAILED` with the error's message (`agent-run-command-coordinator.ts` L116–119); the web shows `LOCAL_SUBMISSION_ERROR` with that message (`localUserSubmission.ts` L243–255). A team member or delegated agent gets `describeActivationFailure(error).description` = `<error.code>: <message>` when the error has a `code`, else the message (`configured-agent-execution-support.ts` L37–42; `configured-agent-execution-handle.ts` L187, L358). No details field on that path.
- **E-B10 (Read, SR-002).** Codex: `markTurnFailed` clears the active turn (`codex-thread.ts` L413–421) and `interrupt` requires it (L264–277). A turn's ERRORs come from three producers: the `error` notification (handler L101–121), `thread/status/changed` error/failed → `CODEX_THREAD_STATUS_FAILED` (handler L76–98), and `turn/completed` status `failed` → `CODEX_TURN_FAILED` (`codex-turn-event-converter.ts` L72–81, which emits it instead of TURN_COMPLETED). SD-B1 shows Codex's own end: `thread/status/changed` `systemError` (not matched by the handler), the terminal `error` (willRetry false), then `turn/completed` `failed`. The lifecycle converter does not pass a `details` field through (`codex-thread-lifecycle-event-converter.ts` L82–96). `awaitStartupReady` (L497–523) is a timed wait over the startup gate.
- **E-B11 (Read, SR-002).** Claude's signed-out result carries `api_error: "no_credential"` and `is_error: true` as well as the text (SD-B2 line 4); the synthetic assistant message carries `is_api_error_message: true`, `api_error: "no_credential"`, model `<synthetic>` (line 3). `processOrderedClaudeContentBlocks` projects every assistant text block, so that text is shown today.
- **E-A3 (Read, SR-002, from ARCH-REV-001).** No relay setting has a save-time value check (`server-settings-service.ts` L314–321 registers them without `valueValidation`); `parseRelayedNodeSettings` (`provider-relay-settings.ts` L53–77) checks at startup and throws `PROVIDER_RELAY_SETTINGS_INVALID`. `relayLoginTokensEnabled` reads `true` case-insensitively; anything else is off. Precedent for save-time checks: owner-exported `normalize…ForPersistence` functions (e.g. `model-routing-settings.ts` L79–82).
- **E-B12 (Read, SR-003, reported by the implementation engineer, confirmed at base `4a8c53c0f4`).** `AgyAgentRunBackendFactory` `createBackend` and `restoreBackend` call `assertAvailable(config)` before agy starts. That check runs `listAntigravityModels()` (`agy --help`, then `agy models`; `antigravity-cli-capability.ts` L116–124, not cached). Signed out, `agy models` fails with "Please sign in to view available models…" (SD-B4), which becomes `AgyDiscoveryError("AGY_SIGN_IN_REQUIRED")` with the fixed message "Not signed in on this node. Run `agy` to sign in." (L28, L102). So a signed-out user fails here, and SD-B5's start refusal only happens if `agy models` passes but the start is refused. The unit test `agy-agent-run-backend-factory.test.ts` "fails a run start on a signed-out CLI with the sign-in recovery text" pins today's text. SD-B5 ran agy by hand, so it bypassed this check: a lesson for tracing (trace from the factory entry, not from the process).
- **E-B13 (Observed by API/E2E API-07b; read, SR-004).** A delegation to a signed-out Antigravity agent on a peer is refused at admission, before any run exists: `RemoteDelegationReceiver.start` → `CollaboratorAdmission.catalogTaskSourceOf` → `CollaboratorLaunchResolver.checkConfigured` → `LaunchUsabilityCheck.runtimeVerdict` (`launch-usability-check.ts` L218–224) → `unavailableRuntimes` → `getRuntimeAvailability("antigravity_cli")` (`runtime-availability-service.ts` L107–109: `listAntigravityModels()`; on failure the reason is the capability's fixed diagnostic text) → verdict `runtime_unavailable` → `AGENT_CANNOT_RUN`. The peer frame (`remote-refusals.ts` L48–52) gives "The Agent <name> on node \"<node>\" cannot run there: <detail>" and, with routing state, strips the detail's final period and appends ", and Model Routing is off on node \"<node>\"." Observed text: "The Agent Agy Agent on node \"beta\" cannot run there: Not signed in on this node. Run `agy` to sign in, and Model Routing is off on node \"beta\"." With Model Routing's facts, `runtimeVerdict` already returns reason `signed_out`, detail "<Runtime> is signed out." for every runtime in `signedOutRuntimes`. Verdict details are embedded, period stripped, in other frames too: `collaborator-launch-resolver.ts` L397/L400 (collaborator add) and `launch-configuration-notes.ts` L41/L61 (launch fallback notes). `RuntimeAvailability` (`runtime-availability-service.ts`) is `{runtimeKind, enabled, reason}`; GraphQL maps those three fields explicitly (`api/graphql/types/runtime-availability.ts` L21–27), and the application launch validator shows `reason` for app launch configuration (L78–88).
- **E-B14 (Read, SR-004).** GLOSSARY.md "Agent runtime names": one name per runtime, from `agentRuntimeName` in `@autobyteus/agent-presentation-contracts` (Codex App Server, Claude Agent SDK, Antigravity CLI, Grok Build, …), "there are no short forms". The SR-001 design's short names ("Codex", "Antigravity") broke this rule, and ARCH-REV-001 did not catch it.
- **E-E2 (Read, then Reproduced).** Since autobyteus-623 (`ec52666872`, 2026-12-02) an isolated launch passes the Electron main only the variables in `electron/server/isolatedBaselineEnv.json` (plus `LC_*` and the test-vault selector). `CHROME_DEVEL_SANDBOX` is not in it, so `CHROME_DEVEL_SANDBOX=… pnpm isolated-app start …` no longer reaches Chromium: the autobyteus-8 method stopped working 12 days after it was used. Reproduced (U-002 resolved), with an extracted copy of the installed AppImage in `/tmp/ab22-e` and `evidence/SD-E-probe-isolated-sandbox.sh`:
  - **My own processes are not a contributor's context.** This agent runs under the installed app's AppArmor profile (`/proc/self/attr/current` = `autobyteus-desktop-1000 (unconfined)`), which allows user namespaces, so an instance started from here gets Chromium's namespace sandbox without any helper (`evidence/SD-E1-isolated-sandbox-baseline.log`: renderer Seccomp 2). A process started through `systemd-run --user` runs `unconfined`, where `unshare -Ur` fails ("uid_map: Operation not permitted"): the restricted case. All runs below use it.
  - Run B (unchanged baseline, variable set) and B0 (no variable): `FATAL:setuid_sandbox_host.cc:166 The SUID sandbox helper binary was found, but is not configured correctly … /tmp/ab22-e/squashfs-root/chrome-sandbox` (`evidence/SD-E2-restricted-unchanged-baseline.log`).
  - Run C (variable added to the baseline as a temporary edit): the same FATAL (`evidence/SD-E3-…`). Chromium takes `chrome-sandbox` next to the executable when one exists and reads `CHROME_DEVEL_SANDBOX` only when none does and the executable belongs to the user.
  - Run D (bundled `chrome-sandbox` moved out of the extracted copy, unchanged baseline): `FATAL:zygote_host_impl_linux.cc:128 No usable sandbox!` — the variable does not reach Chromium.
  - Run C2 (helper moved out, variable in the baseline): starts; renderer `Seccomp: 2`, `NoNewPrivs: 1`, gpu and broker `Seccomp: 2`, no `--no-sandbox`; stopped and data root removed (`evidence/SD-E4-restricted-helper-moved.log`).
  - Temporary diagnostic edit: `autobyteus-web/electron/server/isolatedBaselineEnv.json` (variable appended) for runs C and C2 only, restored from a copy each time; `git status` clean afterwards.
  - Conclusion: the documented launch needs (1) `CHROME_DEVEL_SANDBOX` passed by the isolated launch (REQ-E2) and (2) the build's own unconfigured `chrome-sandbox` moved out of the way in the extracted copy (a user-owned file in a throwaway folder; no host change).
- **E-E3 (Read).** The evaluation's foreign-path scans show agents in a sandboxed isolated instance still listing `/opt` and `~/.ssh` file names: Chromium's sandbox confines the renderer (web content), not the embedded server or the agent runtimes, whose tools run as the user with the user's file access.

## Relevant Existing Behavior And Supported Product Paths

| Behavior ID | Kind | Trigger | Current Path | Outcome | Evidence | Confidence |
| --- | --- | --- | --- | --- | --- | --- |
| BEH-A1 | User | Owner saves a relay login-token setting (Settings or API) | `updateServerSetting` → sensitive-name refusal | Refused; owner edits `.env` by hand | E-A1 | High (read; refusal observed live in autobyteus-19 CRD-01) |
| BEH-B1 | User | Chat with a Codex agent whose node has no Codex login | 10 diagnostic errors, then terminal 401 error | Up to 11 "An Error Occurred" segments over ~19 s; none says "not signed in" | E-B1, E-B7 | High (reproduced) |
| BEH-B2 | User | Same with Claude | One terminal error | "Not logged in · Please run /login" | E-B2 | High (reproduced CLI; mapping read) |
| BEH-B3 | User | Same with Grok | Activation fails | "Authentication required" at session start | E-B4 | High (reproduced ACP; mapping read) |
| BEH-B4 | User | Same with Antigravity | Process waits ~60 s for an OAuth code | "AGY_STARTUP_REFUSED: authentication failed or timed out" after ~60 s | E-B3 | High (reproduced CLI; mapping read) |
| BEH-C1 | Operational | Server unit suite on this machine | Folder-watcher catch-up cases count event-loop turns | Intermittent failures under load | E-C1, E-C3 | Medium (one failing run observed; 10-run log) |
| BEH-D1 | User | A Docker node not yet controlled, shown "Needs connecting" | Hint text with the app's name for the node | Command fails when the name is not the launcher's name | E-D1 | High (read; user report) |
| BEH-D2 | User | Phone Setup for a Docker node added from an access code | Node classified `remote` | "isn't reachable through Tailscale" though it is | E-D2 | High (read; user report) |
| BEH-D3 | User | Pairing a Docker node with the desktop node on Linux | Container→host requests from the Docker bridge refused | Pairing fails; works only after `.env` edit | E-D3 | High (read; user report and workaround) |
| BEH-E1 | Operational | Contributor starts an isolated instance on restricted Ubuntu | Doc offers host changes only; the env variable no longer passes | Sandbox start fails unless the host is changed | E-E1, E-E2 | High (read) |

## Relevant Codebase And Technical Facts

| Path | Responsibility | Requirement Implication | Design Question |
| --- | --- | --- | --- |
| `server-settings-service.ts` | Settings list/update; sensitive-name rule | A: exact exemptions for two non-secret names | Where the exemption list lives (next to the rule) |
| `agent-runtime-sign-in-reader.ts` | The one owner of runtime sign-in state | B: confirm "not signed in" before saying so | Call it from the backends on an auth failure, or classify from the runtime's own signal alone |
| Codex/Claude/ACP/AGY backends' error paths | Turn the runtime's failure into run `ERROR`s | B: one classified error per failure | One shared code; where retries stop |
| `ErrorSegment.vue`, `messageParser.ts` | Show errors | B: the chat text names runtime and node | Server text vs web-localized text; how the node name reaches the text |
| `autobyteus-web/localization/messages/*/privateNetworkNodes.ts` | Node page texts | D.1 | Text with port from the row's address |
| `phoneConnectionWays.ts`, `phoneAccessStore.ts` | Node kind and ways | D.2 | Use the embedded node's own addresses to recognise "this computer" |
| `network-admission.ts`, `network-interface-classifier.ts` | Admission | D.3 | Admit this computer's Docker bridges (user decision DEC-005) |
| `isolatedBaselineEnv.json`, `docs/isolated-app-instances.md` | Isolated launch env; contributor doc | E | Add one variable; document the method |

## Structural And Payload Surface Inventory

- Payload surfaces: run `ERROR` event payload (server canonical → wire; web parser has a fixed key set); server settings list; `/remote-access/network` response; access-code text; `isolatedBaselineEnv.json`.
- Structural surfaces: settings service; agent run backends (Codex, Claude, ACP/Grok, Antigravity); network admission (security boundary); web Phone Setup store; isolated-app launch environment.
- Potential structural impacts: security boundary (A: which names count as secrets; D.3: network admission); no persistence schema change; no API shape change expected (B uses existing `code`/`message`/`details`); no launcher change needed for D.1 (text only).

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Requirement Implication | Artifact |
| --- | --- | --- | --- | --- | --- |
| Codex app-server, throwaway `CODEX_HOME` | Turn without login | E-B1 | Reproduced | Codex 401s are recognisable on the first error | `evidence/SD-B1-*` |
| Claude CLI, throwaway config | Turn without login | E-B2 | Reproduced | Already classified; text to replace | `evidence/SD-B2-*` |
| agy on host | Turn without login | Not isolated, ran on the user's account | — | Probe only in containers | `evidence/SD-B3-*` |
| Disposable container (grok ACP, agy) | Session/turn without login | E-B3, E-B4 | Reproduced | Grok at activation; agy after a 60 s wait unless recognised earlier | `evidence/SD-B4-*` |
| 10 runs on HDD | Item C | E-C1 | Measured | Watcher catch-up waits are the remaining fixed-count waits | `evidence/SD-C1-hdd-10-runs.log` |

- Temporary diagnostics: none.
- Reproduction for implementation to start from: B — `evidence/SD-B1-codex-not-signed-in-probe.mjs` (throwaway `CODEX_HOME`), `evidence/SD-B4-grok-acp-probe.mjs` (container only); C — `evidence/SD-C1-hdd-10-runs.log` command (in its header).

## Stakeholder And User Evidence

| Source | Need | Strength | Implication | Open Question |
| --- | --- | --- | --- | --- |
| User, 2026-12-02 (docker-8001 setup, via Task) | D.1–D.3 problems | Direct observation | D requirements | D.3 safe mechanism (DEC-005) |
| User screenshot `tickets/done/remote-node-runtime-sign-in/evidence/user-03-chat-errors-and-vnc.png` | B | Direct | B requirements | — |
| PTM / Mac node conditions, 2026-12-03 | Merge plan form | Direction | CON-001..004 | — |

## External Contracts, Standards, And Dependencies

| Contract | Version | Behavior | Evidence | Risk |
| --- | --- | --- | --- | --- |
| Codex app-server `error` notification | codex-cli 0.172 (image) / 0.173 (host) | `codexErrorInfo.{responseStreamDisconnected,httpConnectionFailed}.httpStatusCode` | E-B1 | Field shapes may change with Codex upgrades |
| Claude Agent SDK assistant `error` | Claude Code 2.1.335 | `authentication_failed`, `api_error: no_credential` | E-B2 | Text differs in API-key mode ("Invalid API key") |
| ACP (Grok) | grok 1.0.97 | `-32000 Authentication required` on `session/new` | E-B4 | Code -32000 is generic; message decides |
| Antigravity CLI | agy 1.5.23 | "Authentication required. Please visit the URL…", 60 s wait, `authentication failed or timed out` | E-B3 | Text may change |
| Chromium setuid sandbox | `CHROME_DEVEL_SANDBOX` | Chromium uses the named root-owned setuid helper when namespaces are unavailable | E-E1 | A helper from another Chromium build: works in the evaluation; compatibility not guaranteed by Chromium |

## Persisted Data And State Facts

- A: the two settings are stored in the node's `.env` like other settings; no migration. Others: no persisted data change.

## Product Design Request Context

- Product Design request in the current input: `Not stated`.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Scope | Related IDs | Status | Approval |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-B1-codex-not-signed-in-probe.mjs`, `.log` | Solution Designer | Codex signed-out reproduction | B | REQ-B* | Current | Evidence |
| `evidence/SD-B2-claude-not-signed-in.log` | Solution Designer | Claude signed-out output | B | REQ-B* | Current | Evidence |
| `evidence/SD-B3-antigravity-not-signed-in.log` | Solution Designer | Record of the non-isolated host probe | B | — | Superseded by SD-B4 | Evidence (what not to do) |
| `evidence/SD-B4-grok-acp-probe.mjs`, `SD-B4-grok-antigravity-not-signed-in.log` | Solution Designer | Grok/Antigravity signed-out output | B | REQ-B* | Current | Evidence |
| `evidence/SD-C1-hdd-10-runs.log` | Solution Designer | Item C measurement | C | REQ-C* | Current | Evidence |
| `evidence/SD-E-probe-isolated-sandbox.sh`, `SD-E1..E4-*.log` | Solution Designer | Item E reproduction (restricted context via `systemd-run --user`) | E | REQ-E* | Current | Evidence |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Why It Matters | Resolution / Owner | Status |
| --- | --- | --- | --- | --- | --- |
| U-001 | Unknown | Whether a signed-in Codex ever gets a transient 401 that its own refresh fixes | A 401 alone would then not prove "not signed in" | Design: confirm with the sign-in reader before saying so (REQ-B2) | Handled by requirement |
| U-002 | Unknown | Whether Chromium's sandbox in AutoByteus's Electron accepts Chrome's helper today | E depends on it | Reproduced: yes, once the variable passes and the bundled helper is out of the way (E-E2, run C2) | Resolved |
| R-001 | Risk | D.3 widens network admission on Linux | Security boundary | User decision DEC-005 | Needs user |

## Architecture Investigation Findings

See E-E2 (Item E reproduction) and the design spec's Current-State Read; the further facts read for the design are cited there with file and line.

## Requirement Implications

- A is an exact-name exemption; real secrets keep their editor (REQ-A1/A2).
- B is reactive classification plus confirmation with the existing sign-in owner; no per-turn pre-check (DEC-002).
- C needs only the folder-watcher test changed, unless the 10-run log shows otherwise for the Claude test.
- D.1 and D.2 are web-only; D.3 changes a security boundary and needs the user (DEC-005).
- E needs one variable added to the isolated baseline as well as the doc, or the documented method does not work (DEC-006).

## Notes For Architecture Design

- Keep the classification of "not signed in" inside each backend (as `usage_limit` is), and the "is it signed in" answer in `AgentRuntimeSignInReader`.
- The node's name as the user knows it is the name in the app's node list (registry entry), known to the web, not necessarily to the node; decide where the text is composed.
- Launcher files under `scripts/public/docker/` are not expected to change; if one must, it goes in its own commit and the merge plan lists it (CON-001).
