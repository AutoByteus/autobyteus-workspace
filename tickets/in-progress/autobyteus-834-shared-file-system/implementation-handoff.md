# Implementation Handoff — autobyteus-834: the Shared File System extension

Status: **in progress** (IR-001 not yet complete). Sections other than the Test Impact Plan are filled at handoff.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High); Pass, ARCH-REV-005, design SR-007.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7`; `probes/`, `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: N/A (initial)

## Test Impact Plan

Written before any product code changed (2026-12-23). Updated when the change grows.

Picked groups:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `others` | Every ticket | — |
| `extensions` | Contract version 5, `ServerPartHost`, `ExtensionManager` → `ExtensionCalls`, card, dialogs, page bridge, GraphQL fields | 3, 5 |
| `remote-collaboration` | Two new routes, the channel, gateway, connector, parsers, files by reference on the wire | 3, 9 |
| `node-access` | Two new routes | — |
| `collaboration` | `SentFile` / `ReceivedFile` through delegation and messages | 1 |
| `workspaces` | The run folder check, the menu's group, GraphQL `fileShares` | 3 |
| `skills` | The workspace skill materializers (and the Codex thread tests that build them) | 1 |
| `restart-resume` | `RunsBackAfterRestart`; the two existing owners take their runs as an argument | 1 |
| `agent-runs` | A start can be refused with a sentence; restore | 1, 4 |
| `teams`, `orgs` | `ReceivedFile` through their ports; a member's start in a share | 1 |
| `run-history` | `RunOwnAgentsReader.foldersOf` | 6 |
| `app-runtime`, `server-lifecycle`, `migrations`, `projects` | The server composition changes (every host composes `FileShares`) | 9 |
| `web-shell` | New texts, English and Chinese | — |
| `phone` | The workspace menu's group on the phone; a query open to phones | 3 |
| `computers` | It holds the NFS Guide specs that are removed | 3 |
| `build-release` | A new GraphQL operation: the demo's operation coverage spec | 5 |

Unaffected areas:

- No runtime integration, protocol or tool list changes: `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `acp-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-management`, `runtime-switch`, `agent-tools`, `mcp-and-tool-lists`, `llm-providers`.
- No change to what a run streams, to the conversation, composer, run settings or its usage: `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `memory`, `memory-sync`, `work-journal`, `context-files`, `user-files`, `file-explorer`, `terminal`.
- No change to definitions, packages, applications' listing or pages: `agent-definitions`, `agent-packages`, `app-catalog`, `app-config`, `app-pages`, `app-sdks`.
- No change to phone pairing, settings values, updates, the desktop shell, the native wrappers or the gateway: `remote-access`, `settings`, `updates`, `desktop-shell`, `ios-app`, `android-app`, `message-gateway`.
- `autobyteus-ts` and the contract packages are used, not changed: `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `ts-other`, `stream-contracts`.

Search (names removed or renamed, and owners changed):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `ReceivedFiles` (`verify` → `accept`), `OutgoingFiles`, `openRelayTunnel` (moved), `NfsGuideCard`, `nfsLauncherCommands` | `grep -rln -E '\.verify\(\|ReceivedFiles\|new OutgoingFiles\|openRelayTunnel\|NfsGuide\|nfsLauncher'` over server, web and `test-support` tests | `outgoing-files.test.ts`, `received-files.test.ts`, `root-communication-engine-received-files.test.ts`, `org-units-remote-files-and-renewal.test.ts`, `peer-connector.test.ts`, `peer-client.test.ts`, helpers `in-process-peer-files.ts`, `explicit-host-collaborators.ts`; web `NfsGuideCard.spec.ts`, `nfsLauncherCommands.spec.ts`, `NodeManager.spec.ts` |
| `RestartResumer`, `RunningRunRestorer` | `grep -rln 'new RestartResumer\|new RunningRunRestorer'` | `restart-resumer.test.ts`, `running-run-restorer.test.ts` |
| `WorkspaceSkillMaterializer` and its subclasses | `grep -rl WorkspaceSkillMaterializer` | the materializer and input-release tests under `unit/agent-execution/backends/`, `codex-thread-bootstrapper` tests, `agent-run-input-row-order-runtimes.test.ts`, `unit/skills/**`, `fixtures/run-workspace-skills-fixtures.ts`, `agent-package-private-skills.e2e.test.ts`, `github-skill-runtime-harness.ts` |
| `WorkspaceManager` | `grep -rl 'new WorkspaceManager\|WorkspaceManager('` | `workspace-manager*.test.ts`, the workspace and file-explorer e2e files, two architecture tests |
| `PeerGateway` | `grep -rl PeerGateway` | `peer-gateway.test.ts`, the remote delegation and messaging tests, `remote-delegation-two-server.e2e.test.ts`, `helpers/in-process-peer-files.ts` |
| `ServerPartHost`, `ExtensionManager`, `contractVersion` | `grep -rl` | `extension-parts.test.ts`, `extension-manager.test.ts`, `extension-availability.test.ts`, `extensions-routes.test.ts`, `helpers/test-extension-manager.ts`, `fixtures/extension-packages.ts` |
| `RunOwnAgentsReader` | `grep -rl RunOwnAgentsReader` | `run-own-agents-reader.test.ts`, `delegated-run-agents-reader.test.ts` |
| Page bridge, card, dialogs, store, menu | `grep -rl 'extensionPageBridge\|ExtensionPageFrame\|ExtensionCard\|ExtensionDialogs\|extensionsStore\|ChatWorkspaceMenu'` | the specs of those components, the bridge and store specs, the four `ChatWorkspaceMenu` specs |

Coverage decisions (by area; exact files are listed with the Checks Run):

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `file-share-server` Go tests (other repository) | — | Add | AC-008 to 013 | The protocol without mounting |
| `shared-file-system.test.mjs` (extensions repository) | — | Add | AC-001 to 007, 013 | Two parts joined in memory, scripted program and mount |
| Channel tests with two node processes | `remote-collaboration` | Add | AC-003, 004, 021 | Main threads blocked while bytes flow |
| `extension-manager.test.ts`, `extension-parts.test.ts`, `extension-availability.test.ts` | `extensions` | Needs Update + Add | AC-002, contract 5 | New role, context fields, `ExtensionCalls` |
| `peer-gateway.test.ts`, `peer-connector.test.ts` | `remote-collaboration` | Needs Update + Add | AC-003 | Parsers and tunnel move; relayed target names its relay |
| `outgoing-files`, `received-files`, `root-communication-engine-received-files`, `org-units-remote-files-and-renewal` | `collaboration` | Needs Update + Add | AC-016, AC-020 | `accept`, references |
| `file-shares` unit tests; run folder check; `runs-back-after-restart` | `workspaces`, `restart-resume` | Add | AC-012, AC-022, AC-023 | New owners |
| `restart-resumer.test.ts`, `running-run-restorer.test.ts` | `restart-resume` | Needs Update | — | Runs are an argument |
| Skill materializer tests | `skills` | Needs Update + Add | AC-017 | Links in a share |
| `NfsGuideCard.spec.ts`, `nfsLauncherCommands.spec.ts` | `computers` | Stale / Remove | AC-019 | The tool is retired |
| `NodeManager.spec.ts` | `remote-collaboration` | Needs Update | AC-019 | Tab removed |
| Menu, card, dialog, bridge, store specs | `workspaces`, `extensions` | Needs Update + Add | AC-014, AC-015 | The approved screens |

- Selected to run: see Checks Run.
