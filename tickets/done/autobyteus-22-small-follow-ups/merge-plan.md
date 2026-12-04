# Merge Plan — autobyteus-22 (small follow-ups: A, B, C, D.1, D.2, E)

For the Project Task Manager's go-ahead (CON-005). Nothing is pushed or merged. D.3 is not in this merge (DEC-005 waits for the user).

## State

- Worktree: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups`
- Branch: `fix/autobyteus-22-small-follow-ups` (local only), brought current with origin/personal `02f76dacb0` (CON-006) by two merges, `6baae4664f` (base `c0f7cfe7b0`, 202 commits) and `3fcfdcc0a2` (base `02f76dacb0`, autobyteus-54). Neither merge had a conflict.
- Validated code commit: `e59cd3e6b5` (API/E2E API-REV-002 Pass, 93%; code review CRR-003 Pass; test-code review CRR-004 Pass)
- Checks rerun after the merges, where the two sides meet: all pass (release-deployment-report.md, "Rerun plan"). The one failure in the implementation's server unit suite (`work-journal-run-updater.test.ts`, IMP-05/IMP-14) passes on the merged state, because the merge brings its fix `056f117a23`.
- Release: none (CON-005; RELEASE.md default). The change ships with the next release.

## How it is merged (RELEASE.md, Finalization Target)

1. Fetch origin/personal. If it has moved, merge it into the ticket branch again and rerun the checks where the two sides meet.
2. Secret Gate: `scripts/check_secrets.sh origin/personal..fix/autobyteus-22-small-follow-ups`, then push the ticket branch.
3. `git checkout -b finalize/autobyteus-22-small-follow-ups origin/personal`; `git merge --no-ff fix/autobyteus-22-small-follow-ups`; run the Secret Gate again on the merged state.
4. Fetch again and check that origin/personal has not moved, then `git push origin HEAD:personal`.
5. Fast-forward the user's checkout (`autobyteus-workspace`, on `personal`) only if git can do it without touching local work.

## Constraints

| ID | Check | Result |
| --- | --- | --- |
| CON-001 | Files under `scripts/public/docker/` | None changed (`git diff --name-only origin/personal HEAD -- scripts/public/docker` is empty) |
| CON-002 | `TESTING.md`, `RELEASE.md`, `DESIGN.md` | Unchanged |
| CON-003 | Item C waits on conditions, not a longer fixed wait | Yes (commit `51463a12ee`; IMP-C1: 20/20 on the HDD and on tmpfs, and the mutation check fails) |
| CON-004 | Every file outside `tickets/` and every user-visible text change | Listed below |
| CON-005 | No merge or push before your go-ahead, no release, disposable instances only | Held. API/E2E did not touch docker-8001/8002 or the running app. Another actor recreated the user's containers `autobyteus-server-0/1` at 01:15 CET on 2026-12-04 (`evidence/API-r2-final-cleanup.log`), and delivery leaves them alone |
| CON-006 | Branch current with origin/personal; affected checks rerun | Done at `02f76dacb0` |
| CON-007 | `remote-delegation-two-server.e2e.test.ts` not changed by this branch | No diff from this branch (the base's own edits to it come in through the merge) |

## Commits (outside `tickets/`)

| Commit | Item | What |
| --- | --- | --- |
| `bbdfa40194` | A | The relay login-token settings save from Settings, checked when saved |
| `642ccda7d8` | B | Shared not-signed-in error; Codex |
| `dc47365179` | B | Claude, Grok, Antigravity |
| `51463a12ee` | C | Watcher test waits on conditions |
| `88c2cfd8c3` | D.1, D.2 | Access-code hint; Docker node at this computer's address |
| `9139303080` | E | `CHROME_DEVEL_SANDBOX` in the isolated launch; doc |
| `4caada6c88` | tests | E2E for B and A |
| `e59cd3e6b5` | B (SR-004) | Launch-check signed-out verdict; glossary names |
| `598a357465` | docs | Delivery docs sync (three docs, below) |

## Every file outside `tickets/` (58)

**Item A (server):**
- `autobyteus-server-ts/src/credential-proxy/provider-relays/provider-relay-settings.ts`
- `autobyteus-server-ts/src/services/server-setting-secret-names.ts` (new)
- `autobyteus-server-ts/src/services/server-settings-service.ts`
- `autobyteus-server-ts/tests/unit/services/server-setting-secret-names.test.ts` (new)
- `autobyteus-server-ts/tests/e2e/server-settings/server-settings-graphql.e2e.test.ts`

**Item B (server):**
- `autobyteus-server-ts/src/agent-execution/domain/runtime-not-signed-in-error.ts` (new)
- `autobyteus-server-ts/src/agent-execution/backends/codex/events/codex-thread-lifecycle-event-converter.ts`
- `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-sign-in-failure.ts` (new)
- `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-thread-notification-handler.ts`
- `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-thread-startup-gate.ts`
- `autobyteus-server-ts/src/agent-execution/backends/codex/thread/codex-thread.ts`
- `autobyteus-server-ts/src/runtime-management/agent-runtimes/strategies/codex-agent-runtime-strategy.ts`
- `autobyteus-server-ts/src/runtime-management/codex/codex-account-sign-in.ts` (new)
- `autobyteus-server-ts/src/agent-execution/backends/acp/acp-agent-session-profile.ts`
- `autobyteus-server-ts/src/agent-execution/backends/acp/session/acp-session-launcher.ts`
- `autobyteus-server-ts/src/agent-execution/backends/antigravity/backend/agy-agent-run-backend-factory.ts`
- `autobyteus-server-ts/src/agent-execution/backends/claude/events/claude-session-event-converter.ts`
- `autobyteus-server-ts/src/agent-execution/backends/claude/session/claude-session-content-block-processor.ts`
- `autobyteus-server-ts/src/agent-execution/backends/claude/session/claude-session-output-events.ts`
- `autobyteus-server-ts/src/agent-execution/backends/claude/session/claude-session.ts`
- `autobyteus-server-ts/src/agent-execution/backends/claude/session/claude-turn-tracker.ts`
- `autobyteus-server-ts/src/agent-execution/backends/grok/grok-build-session-profile.ts`
- `autobyteus-server-ts/src/runtime-management/antigravity-cli-capability.ts`
- `autobyteus-server-ts/src/launch-preferences/launch-usability-check.ts`
- `autobyteus-server-ts/src/runtime-management/runtime-availability-service.ts`
- `autobyteus-server-ts/docs/modules/agent_execution.md`
- `autobyteus-server-ts/tests/e2e/runtime/claude-agent-auth-marker-reply.e2e.test.ts`
- `autobyteus-server-ts/tests/e2e/runtime/codex-not-signed-in.e2e.test.ts` (new, gated `RUN_CODEX_E2E=1`)
- `autobyteus-server-ts/tests/e2e/runtime/grok-build-runtime-replay.e2e.test.ts`
- `autobyteus-server-ts/tests/fixtures/claude-result-frames/claude-auth-marker-result-frames.ts`
- `autobyteus-server-ts/tests/unit/agent-collaboration/collaborators/collaborator-launch-resolver-model-routing.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/agent-run-command-coordinator.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/acp/acp-agent-run-backend-factory.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/acp/acp-missing-session.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/antigravity/agy-agent-run-backend-factory.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/claude/events/claude-session-event-converter.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/claude/session/claude-session-output-events.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/claude/session/claude-session.test.ts`
- `autobyteus-server-ts/tests/unit/agent-execution/backends/codex/thread/codex-sign-in-failure.test.ts` (new)
- `autobyteus-server-ts/tests/unit/launch-preferences/launch-usability-check.test.ts`
- `autobyteus-server-ts/tests/unit/remote-collaboration/remote-delegation-receiver.test.ts`
- `autobyteus-server-ts/tests/unit/runtime-management/antigravity-cli-capability.test.ts`
- `autobyteus-server-ts/tests/unit/runtime-management/runtime-availability-antigravity-signed-out.test.ts` (new)

**Item C (test only):**
- `autobyteus-server-ts/tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts`

**Items D.1, D.2 (web):**
- `autobyteus-web/components/settings/nodes/NodeAccessNotice.vue`
- `autobyteus-web/components/settings/nodes/__tests__/NodeAccessNotice.spec.ts`
- `autobyteus-web/localization/messages/en/privateNetworkNodes.ts`
- `autobyteus-web/localization/messages/zh-CN/privateNetworkNodes.ts`
- `autobyteus-web/stores/phoneAccessStore.ts`
- `autobyteus-web/stores/__tests__/phoneAccessStore.spec.ts`
- `autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts`
- `autobyteus-web/utils/phoneAccess/__tests__/phoneConnectionWays.spec.ts`

**Item E:**
- `autobyteus-web/electron/server/isolatedBaselineEnv.json`
- `autobyteus-web/scripts/electron-launch/__tests__/launchEnvironment.node-test.mjs`
- `docs/isolated-app-instances.md`

**Delivery docs sync:**
- `autobyteus-server-ts/docs/modules/credential_proxy.md`
- `autobyteus-web/docs/settings.md`
- `autobyteus-web/docs/remote_access.md`

## User-visible text changes (release-note lines)

1. **Run error when a runtime is not signed in** (Codex App Server, Claude Agent SDK, Grok Build, Antigravity CLI; glossary names, DEC-011): "`<Runtime>` isn't signed in on the node this agent runs on. Sign in to `<Runtime>` in Settings → Agent Runtimes for that node." This replaces Codex's "Reconnecting… n/5" series and 401 text, Claude's "Not logged in · Please run /login", Grok's "Authentication required…" and Antigravity's "Not signed in on this node. Run `agy` to sign in." / "AGY_STARTUP_REFUSED: authentication failed or timed out". Codex App Server and Claude Agent SDK put the runtime's own text under Show Details. Grok Build, and Antigravity CLI when agy refuses the start, end the message with "(`<Runtime>` said: …)". English only (the server composes it; localising runtime text is a non-goal).
2. **Launch-check refusal** (delegation to an agent on the same node or a peer, adding a collaborator, a launch fallback note): "`<Runtime>` isn't signed in on the node the agent would run on (sign in to `<Runtime>` in Settings → Agent Runtimes for that node)." The frame around it is unchanged, for example "The Agent X on node "beta" cannot run there: …, and Model Routing is off on node "beta"." It replaces "`<Runtime>` is signed out." (Model Routing's signed-out runtime) and, for Antigravity CLI, the availability text "Not signed in on this node. Run `agy` to sign in." Settings → Agent Runtimes keeps that text.
3. **"Needs connecting" hint (D.1).** en: "This AutoByteus does not control {name} yet. On the computer it runs on, run “autobyteus-docker status” to find its node name (the one with port {port}), then “autobyteus-docker access-code --name <node>” (Docker node), or “node dist/node-access-cli.js access-code --data-dir <data folder>” (server install). Or create one in an AutoByteus that controls it: This node → Create access code. Then paste it here." zh-CN: "此 AutoByteus 尚未控制 {name}。请在它所在的电脑上运行“autobyteus-docker status”，找到它的节点名（端口为 {port} 的那个），然后运行“autobyteus-docker access-code --name <node>”（Docker 节点），或“node dist/node-access-cli.js access-code --data-dir <数据文件夹>”（服务器安装）。也可以在已控制它的 AutoByteus 中创建：本节点 → 创建访问码。然后粘贴到这里。"
4. **Settings → Server Settings (A).** The two relay login-token settings save and list. A bad value is refused at save with the node's existing startup messages ("… names 'codex'; allowed: claude_agent_sdk, codex_app_server, grok_build." and "… must be true or false.") instead of "Sensitive settings must use their write-only credential editor."
5. **Phone Setup (D.2).** No new text. A Docker node added at this computer's Tailscale or LAN address now shows this computer's states (for example "Ready: Tailscale is on, on this computer.") instead of saying that Tailscale doesn't reach it.

The user-facing release notes are in `release-notes.md`.

## Limits that stay open (for your and the user's decision)

- **AC-D2a at this computer's Tailscale address: Only The User Can Check.** API/E2E proved D.2 live for a Docker node added at this computer's LAN address ("Ready: Tailscale is on, on this computer."). The kind rule is the same function for every address (unit-tested). The Tailscale-address form needs a desktop node that has joined the user's tailnet through the Private Network, which only the user's own app has (docker-8001 is that case). That app gets the change only through a release and an update. Proposal: the user checks Phone Setup for docker-8001 after the next release that carries this change. Delivery will finalize on your go-ahead unless you or the user want that check to come first.
- **DEC-012 (Accepted Unverified Risk):** the live same-node `delegate_task` fallback note was not run. It is proven by unit tests and by the live peer form (API-07b), which goes through the same verdict.
- **D.3** (pairing a Docker node with the desktop node on Linux) is not implemented and waits for the user's DEC-005. Proposal: archive this ticket as done for A–E, and D.3 continues as its own Task once DEC-005 is answered. Please say if you want it otherwise.
- **Follow-ups for failures already on the base:** FU-004, FU-007, FU-008, FU-009 (urgent, already sent to you), and FU-005, FU-006 (not urgent; the Solution Designer sends them when the ticket closes).
