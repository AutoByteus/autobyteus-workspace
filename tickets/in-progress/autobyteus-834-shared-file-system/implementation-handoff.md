# Implementation Handoff — autobyteus-834: the Shared File System extension

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High); Pass, ARCH-REV-006, design SR-008 (ARCH-REV-005 passed SR-007, which the build started from).
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7`; `probes/`, `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `design-review-report.md` (ARCH-REV-006: SR-008 passed) for `code-review-report.md`'s CR-008
  (CRR-003, Design Impact); before it CRR-002 and CRR-001 (Fail, Local Fix)

## Current Implementation Summary

Design steps 1 to 7 are built in three repositories, with two proofs they name still open: N-1 (step 7, needs a signed
app) and the real network program's relay in N-8 (step 1, needs the owner's sign-in). Nothing is released, published or
renamed, and nothing was mounted or installed on this Mac or on the founder's machines.

**IR-002 fixed the five findings of the first source review, IR-003 CR-006 of the second, and IR-004 builds SR-008, which
answers CR-008** (tables below). CR-006 and CR-008 have not been source-reviewed together yet; the source goes to API/E2E
only after that.

| Repository | Worktree | Branch | Head | Base |
| --- | --- | --- | --- | --- |
| AutoByteus | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system` | `codex/autobyteus-834-shared-file-system` | the commit of this handoff; last code commit `6f62379da8`, unchanged since IR-002 | `0b243f0d3e`, target `origin/personal` |
| Extensions | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-834-shared-file-system` | same name | `28cffb6` | `16d283b`, target `main` |
| File server (today `autobyteus-nfs`) | `/Users/normy/autobyteus_org/autobyteus-nfs-worktrees/autobyteus-834-shared-file-system` | same name | `d2b23db` (product code `ff25524`) | `6fe01d6`, target `main` |

- AutoByteus: extension contract 5 (`ctx.ownNodes`, `ctx.shortDir`, `ctx.sharesChanged`, `fromOwnNode`, role
  `shared-file-system`), two node routes, the stream carrier process, file shares and the start of runs in them, runs
  brought back after a restart once their share is there, files by reference, skills in shared workspaces, the web page
  bridge, card, dialogs and workspace menu; the NFS Guide is removed.
- Extensions: the new `shared-file-system` package.
- File server: the NFS setup tool replaced by one program (`share`, `door`, `check`, `disks`, `look`).

`origin/personal` is now `9705dc1c2d`, 29 commits ahead (autobyteus-49, -923, -928, version 1.5.20): no file in common
with this branch and `git merge-tree` shows no conflict. Not merged here.

- Implementation cycle: design revision (SR-008) after code review
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-004`
- Related solution revision IDs: `SR-007`, `SR-008`
- Related architecture-review revision IDs: `ARCH-REV-005`, `ARCH-REV-006`
- Related code-review revision IDs: `CRR-001`, `CRR-002`, `CRR-003`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-008` (IR-003: `CR-006`; IR-002: `CR-001` to `CR-005`)

### SR-008 (CR-008), built in IR-004

A create that names no size, for a regular file that is there and not empty, is answered once with "look again", so a save
from a computer that did not know the file empties it first.

| Part | What Changed | Where |
| --- | --- | --- |
| Opening | `system` (`darwin` or `linux`) in the "files" open and in the program's first line; anything else refused, like a bad token | `E:server/index.mjs` (`location.system`, `accept`), `F:internal/nfs/server.go` |
| Finding the case | Where the create itself finds the file: `Share.Create` answers `ErrHasContent` with the node | `F:internal/share/operations.go` |
| Answer and mark | `NFS3ERR_STALE` to Linux, `NFS3ERR_EXIST` to macOS, once; the same create within 10 s gets the file; marks in memory only | `F:internal/nfs/again.go`, `changing.go` |
| What is "the same" | The mount's token and `Node.Key()`: path (folder and name), file number (S-1) and birth time | `F:internal/share/identity.go` |

The birth time goes beyond S-1's words: ext4 gives a deleted file's number to the next one at once, so the number alone
may not tell the file made again from the old one. The design's prototype looked the file up before the create; this does
not. `probes/look-again/prototype.patch` is not in the product.

The narrow-case text is gone from both `README.md` files. The file server's `DESIGN.md` (SR-008's wording, which also
answers CR-007) and `docs/design-cases.md` Cases 63 and 64 are the Solution Designer's; I committed both as it asked.

### Second source review (CRR-002), fixed in IR-003

| Finding | What Changed | Where | Check |
| --- | --- | --- | --- |
| CR-006 a save over a read-only file went through on a current Linux | A create that names a size on a file whose owner may not write it is refused (`EACCES`) and changes nothing | `F:internal/share/operations.go` (`Create`), `F:internal/nfs/server_test.go` | IMP-28 to IMP-31 |

Root on the connected computer gets the same refusal for such a file it has not looked at, which a local disk would not
give; the server's `Create` is not told who calls, and no program here is known to need it.

CR-007 (the design sentence) went to the Solution Designer and is reworded (below).

### Source review findings (CRR-001), fixed in IR-002

| Finding | What Changed | Where | Check |
| --- | --- | --- | --- |
| CR-001 saving over a file kept the old end | A create that names a size on a file that is there sets that size, and nothing else; without a size the content stays | `F:internal/share/operations.go` (`Create`) | IMP-20, IMP-22, IMP-25, IMP-26 |
| CR-002 a hard-linked file was never flushed | A file that lives on under another name stays on the flush list after `Remove` and `Rename`, and its handle follows the other name; a new name of a waiting file waits too | `F:internal/share/{operations,identity,files}.go`, `linked_test.go` | IMP-21, IMP-22 |
| CR-003 a passing 401 ended a connection | 401 reads `unreachable`; an unpair still ends it through the node's own list. One effect, as the report says: a node unpaired while it was off reads `unreachable` until the owner disconnects | `S:remote-collaboration/channel/peer-extension-client.ts`, `docs/modules/extensions.md` | IMP-23 (unit only) |
| CR-004 wrong error on the first start in an unusable share | The share is asked before the folder is looked at | `S:workspaces/workspace-manager.ts` | IMP-23 |
| CR-005 collaborators decided by their absence | `fileShares` (materializer, sent and received files) and `extensions` (channel receiver) are required. While the studio has not composed them, use fails loudly: a failed call, never "not installed" | `S:agent-execution/backends/shared/workspace-skill-materializer.ts`, `agent-collaboration/execution/remote/outgoing-files.ts`, `remote-collaboration/**`, `compositions/**` | IMP-23, IMP-24 |

Also fixed, found while checking CR-004: the start operations answer with `String(error)`, so the chat would have shown
"RunFolderUnavailableError: “projects” on …". The error's text is now the sentence alone (`run-folder-check.ts`).

`composeFileShares` still takes `extensions: … | null`: the standalone application host has no extensions and says so.

### Decisions the design did not settle

| # | Decision |
| --- | --- |
| a | A stream opened for files answers `{ instance }`. |
| b | After `folderGone` the connected side unmounts and mounts again when the folder is back. |
| c | Records exist but the shared location is not ready (the helper or folder is gone): the one step is asked again. |
| d | `share` and `connect` answer once the step is shown; the work goes on behind the page. |
| e | The name of an ended share is given up when another share or connection wants it. |
| f | The extension's server part is one file of about 1,450 lines (that repository's convention, as the design says). |
| g | `scripts/lib/extension-package.mjs` in the extensions repository also changed (it must accept the new role). |
| h | The page gets `used` on a row, and `name` and `folder` with a failed Share. |
| i | The page is `words.js` (sentences) and `page.js`. |
| j | `ExtensionManager` got an `installedProvider` question; the skill registry and the received-files wire types got files of their own. |
| k | In another computer's window the menu names the own share's computer by its node name, not "This computer" (the page's rule for that window). |
| l | Menu lines for states the screens do not show: folder gone "Its folder isn’t there any more", ended "No longer shared", connecting and starting show the path. |
| m | The standalone application host passes `ownNodeId` to `FileShares` (one more import edge, below). |
| n | The own share is recorded and reported by its real folder (links resolved after the program opened it), so the page's Folder field shows the real path. |
| o | Records and the program are flushed to the disk before they are renamed into place (below). |

### Two defects the joined run found, fixed here

1. **The carrier could not start on an installed node.** `ws` was a devDependency of the server and the carrier is the
   first code that imports it at run time. A strict production install lacked it: the carrier exited and every Connect
   failed. Moved to `dependencies`; `tests/architecture/build-release/server-runtime-dependencies.test.ts` now fails for
   any such import. The packaged desktop app had hidden it (IMP-09). `445878c180`.
2. **A power cut shortly after Share broke the extension for good.** `share.json` was left empty and every later call
   failed with "Unexpected end of JSON input". Reproduced and fixed (IMP-19): `c04ad1f`, and the same flush for core's
   `known-shares.json` in `dfbd5f6a19`.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed` (again after IR-004: SR-008 adds one field to the stream's opening, which
  only the new extension and program read, and one rule in the program)
- Evidence and rationale: three repositories, 153 files in AutoByteus outside the ticket, a new node-to-node channel, an
  administrator step, a contract that is frozen once published, and the user's files pass through new code. No
  escalation trigger fired: N-4 and N-5 passed; N-8 passed against a stand-in relay only and N-1 is still open (both
  below); no contract field changed after a release
  (there is none); the 38 s run is explained (IMP-07).
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

`S:` = `autobyteus-server-ts/src/`, `W:` = `autobyteus-web/`, `E:` = extensions `shared-file-system/`, `F:` = file server.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One folder shared, after one administrator step | `E:ui/page.js` → `W:services/extensions/extensionPageBridge.ts` → actions `checkFolder`, `share` in `E:server/index.mjs` → `F:internal/folder` (refusals), `internal/share`, `internal/nfs` | Done. Linux path run in the VMs (IMP-16). The macOS password window was never run end to end |
| UC-002 | The other computer lists and connects | action `connect` → step → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/peer-extension-client.ts`, `stream-carrier/`, `carrier-process/`, `inbound/extension-channel-receiver.ts` → mount | Done. Linux to Linux (IMP-16) |
| UC-003 | Work in it; chosen in the chat's workspace menu | `S:file-shares/`, `api/graphql/types/file-shares.ts` → `W:stores/fileSharesStore.ts`, `components/chat/ChatSharedFolderOptions.vue`; `S:workspaces/run-folder-check.ts` | Done. git and a 200 MB file, same bytes (IMP-16). Saving over files and git's own files fixed in IR-002 (IMP-20, IMP-21), read-only files in IR-003 (IMP-28), files made by another computer in IR-004 (IMP-33 to IMP-35) |
| UC-004 | Something missing: pause, errors, named, comes back; REQ-011 sentence | states in `E:server/index.mjs`; `S:file-shares/share-unavailable-text.ts`; `run-folder-check.ts` | Done. Storage node stopped: card says it, a new start is refused with "“projects” on Office can’t be reached. Check that it is on and connected, then try again." in 280 ms, a file call errors in 3.6 s, all works again (IMP-16). The first start in such a share says the same (IR-002, unit test) |
| UC-005 | Stop, Disconnect, Turn off, Remove | actions and `stop(ctx)`; `W:components/settings/extensions/ExtensionDialogs.vue` | Done. Stop: the other computer's folder gone 1.1 to 1.4 s later (30 cycles) |
| UC-006 | Back after restart or crash, no password | `start(ctx)`; `S:restart-resume/runs-back-after-restart.ts` | Done. Node killed and started: mounted again (IMP-16). A run waiting for its share is covered by tests, not by the VM run |
| UC-007 | Files in a share go by reference between own nodes | `S:agent-collaboration/execution/remote/outgoing-files.ts`, `transferred-files.ts`, `remote-collaboration/inbound/received-files.ts`, `channel/peer-received-files-wire.ts` | Done. Unit tests only (`outgoing-shared-files`, `received-files`, gateway, client, receiver): no run between two real nodes sent a file by reference |
| UC-008 | Skills for agents on every computer of a shared workspace | `S:agent-execution/backends/shared/shared-workspace-skill-entry.ts`, `workspace-skill-materializer.ts` | Done. Unit tests; N-5 with a real agent on the prototype (IMP-04) |
| UC-009 | NFS tool and guide retired | `W:` NodeManager, removed card, builder, texts, document; `F:` old packages removed; `RELEASE.md`, `file_shares.md` | Done. One mention stays in the demo's made-up run history (`W:demo/world/content/runs.ts`, a past run's title) |
| UC-010, 011 | Copies and other extensions unchanged | parsers and tunnel moved, `ExtensionCalls` taken out without behavior change | Existing tests pass (IMP-11, IMP-12) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New owners: `S:file-shares/`, `S:remote-collaboration/channel/{peer-extension-client.ts,stream-carrier/,carrier-process/}`,
  `S:remote-collaboration/inbound/extension-channel-receiver.ts`, `S:extensions/services/extension-calls.ts`,
  `S:workspaces/run-folder-check.ts`, `S:restart-resume/runs-back-after-restart.ts`, `S:compositions/file-shares-composition.ts`.
- Documents: `autobyteus-server-ts/docs/modules/{file_shares,extensions,remote_collaboration,restart_resume}.md`,
  `docs/design/node_access_model.md` (NAS-94 to NAS-96), `GLOSSARY.md`, `TEST-CATALOG.md` (group `file-shares`),
  `RELEASE.md` ("AutoByteus file server", which the design lists).

## Important Assumptions

- One account per computer runs AutoByteus with this extension (ASM-001).
- Releases follow the order in `RELEASE.md`: an app that reads contract 5 first; `PROGRAM_SHA256` in the part is a
  placeholder until the file server release exists, and an install refuses before downloading.

## Known Risks

- **N-1, open, blocks release:** macOS's own questions with a signed app have not been seen (no signed build without the
  release). Two page sentences depend on the answer (DEC-834-18).
- **N-8 is shown only in part.** The carrier ran from the packaged app and through a stand-in CONNECT relay (IMP-09), not
  through the real network program on a tailnet; the design's own run of the stream (evidence 12) used a stand-in too.
- **macOS was never run end to end.** The door and the program passed against the Mac's file client in a VM (IMP-06) and
  the part's darwin paths have tests with scripted programs. The password window, the mount by the real part and the
  folder unlock on a real macOS are untested together.
- **AC-022 with real agents on the page is not done.** The sentence was read from `createAgentRun` with the Claude
  runtime, not from a chat with a running agent.
- **A current Linux (seen on 7.0) appends to a read-only file it has not looked at** (IMP-33, `LIMIT`): told to look
  again, it sends the same create at once instead, and gets the file. Accepted in SR-008; in both `README.md` files.
- **Within 10 s of "look again" the same create for the same file is given the file without asking.** A mount that takes
  that very file at that name to be new a second time within the 10 s (another computer renamed it away and back) is not
  told again, and a shorter save would keep the old end on 6.8 or macOS. The design's probe, 640 opens at once, loses and
  mixes nothing (IMP-33 to IMP-35).
- After Stop sharing, the other computer's row can read "can't be reached" for a moment before "No longer shared".
- The other known limits are the design's ("Risks"), now also in the extensions `README.md`.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature, with one retirement
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: `Refactor Needed Now` (two extractions and the file server project)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: module cycles (IMP-17): no new reciprocal pair, no group grows. Disposition of each edge listed for
  review:

| Edge | Disposition |
| --- | --- |
| `remote-collaboration` (`channel/carrier-process`) → `node-https` | Planned (review part D): the carrier takes the node's certificate; no file imports the carrier |
| `remote-collaboration/inbound` → `remote-collaboration/pairing` (type only) | Planned: the receiver names the peer's `NodeKey` |
| `remote-collaboration/inbound` → `remote-collaboration/channel` now carries a value import | Planned: the receiver reads requests with `peer-request-parsers.ts` |
| `api/rest` → `remote-collaboration/domain` | The two routes read their request types there, as other routes of this file do |
| `remote-collaboration` → `remote-collaboration/inbound` | The service composes the new receiver beside the existing ones |
| `standalone-application-host` → `remote-access/services` | The host needs the node's own ID for `FileShares` (decision m) |

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None` beyond the design's one long extension file
- Changed source files within size guardrails: `Yes`. No AutoByteus source file is over 500 effective lines. Over 220
  changed lines: `carrier-process.ts`, `stream-carrier.ts`, `shared-workspace-skill-entry.ts` (new single owners),
  `peer-gateway.ts` and `peer-request-parsers.ts` (a move).
- Notes: none

## Persisted Data Transition Check

- Approved decision: `Not Affected` (new records only)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Follows the approved decision without migration or fallback: `Yes`
- Direct-use evidence: N/A
- Migration: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- `ws` moved from `devDependencies` to `dependencies`; the lockfile changes only there.
- Web `generated/graphql.ts` regenerated.
- **Running two nodes in the Linux VMs** (`~/.cache/mac-vm-834`, `linux-c`, `linux-d`): the VMs cannot reach each other;
  a forwarder on `192.168.64.1` was needed, each node advertising it in `AUTOBYTEUS_SERVER_HOST` and accepting the subnet
  with `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`. `tart exec` does not return while processes it started live: start nodes
  with `sudo systemd-run`.
- **Do not poll a VM with `tart exec` several times a second:** Apple's virtualization process then traps and the guest
  stops ("Internal Virtualization error", three times here, once on a VM that mounted nothing). Drive loops with a
  script inside the VM.
- `linux-c` and `linux-d` are stopped. Both keep the installed two-node setup under `~/j` (throwaway test credentials)
  for reuse; the builds there are IMP-38's (server `6f62379da8`): build again after any later change. `linux-d` is my
  clone of `linux-c`: delete it once validation is done. Scripts and steps: `probes/build-join/`.

## Test Impact Plan

Written before any product code changed (2026-12-23). Updated when the change grew.

Picked groups:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `others` | Every ticket | — |
| `extensions` | Contract version 5, `ServerPartHost`, `ExtensionManager` → `ExtensionCalls`, card, dialogs, page bridge, GraphQL fields | 3, 5 |
| `remote-collaboration` | Two new routes, the channel, gateway, connector, parsers, files by reference on the wire | 3, 9 |
| `node-access` | Two new routes | — |
| `collaboration` | `SentFile` / `ReceivedFile` through delegation and messages | 1 |
| `workspaces` | The run folder check, the menu's group, GraphQL `fileShares` | 3 |
| `file-shares` (new group) | The new owner | — |
| `skills` | The workspace skill materializers (and the Codex thread tests that build them) | 1 |
| `restart-resume` | `RunsBackAfterRestart`; the two existing owners take their runs as an argument | 1 |
| `agent-runs` | A start can be refused with a sentence; restore | 1, 4 |
| `teams`, `orgs` | `ReceivedFile` through their ports; a member's start in a share | 1 |
| `run-history` | `RunOwnAgentsReader.foldersOf` | 6 |
| `app-runtime`, `server-lifecycle`, `migrations`, `projects` | The server composition changes (every host composes `FileShares`) | 9 |
| `web-shell` | New texts, English and Chinese | — |
| `phone` | The workspace menu's group on the phone; a query open to phones | 3 |
| `computers` | It holds the NFS Guide specs that are removed | 3 |
| `build-release` | A new GraphQL operation; the server's production dependencies | 5 |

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

Coverage decisions (by area):

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| File server Go tests (other repository) | — | Add | AC-008 to 013 | The protocol without mounting |
| `shared-file-system.test.mjs` (extensions repository) | — | Add | AC-001 to 007, 013 | Two parts joined in memory, scripted program and mount |
| `extension-channel-two-server.e2e.test.ts`, `extension-channel.test.ts` | `remote-collaboration` | Add | AC-003, 004, 021 | Main threads blocked while bytes flow |
| `extension-manager.test.ts`, `extension-parts.test.ts`, `extension-availability.test.ts` | `extensions` | Needs Update + Add | AC-002, contract 5 | New role, context fields, `ExtensionCalls` |
| `peer-gateway.test.ts`, `peer-connector.test.ts` | `remote-collaboration` | Needs Update + Add | AC-003 | Parsers and tunnel move; relayed target names its relay |
| `outgoing-files`, `received-files`, `root-communication-engine-received-files`, `org-units-remote-files-and-renewal` | `collaboration` | Needs Update + Add | AC-016, AC-020 | `accept`, references |
| `tests/unit/file-shares/`, run folder check, `runs-back-after-restart` | `file-shares`, `workspaces`, `restart-resume` | Add | AC-012, AC-022, AC-023 | New owners |
| `restart-resumer.test.ts`, `running-run-restorer.test.ts` | `restart-resume` | Needs Update | — | Runs are an argument |
| Skill materializer tests | `skills` | Needs Update + Add | AC-017 | Links in a share |
| `node-access-model.e2e.test.ts` (NAS-94 to 96) | `node-access` | Add | AC-003 | The two routes |
| `server-runtime-dependencies.test.ts` | `build-release` | Add | — | The `ws` defect |
| `NfsGuideCard.spec.ts`, `nfsLauncherCommands.spec.ts` | `computers` | Stale / Remove | AC-019 | The tool is retired |
| `NodeManager.spec.ts` | `remote-collaboration` | Needs Update | AC-019 | Tab removed |
| `ChatWorkspaceMenu.sharedFolders.spec.ts`, card, dialog, bridge, store specs | `workspaces`, `extensions` | Needs Update + Add | AC-014, AC-015 | The approved screens |
| File server `linked_test.go`, `internal/nfs/server_test.go` | — | Add + Needs Update | AC-009, DEC-834-10 | IR-002: CR-001, CR-002; `TestACreateNeverEmptiesAFile` fixed the wrong behavior |
| `workspace-manager.test.ts`, `extension-channel.test.ts` | `workspaces`, `remote-collaboration` | Add + Needs Update | AC-022, REQ-005 | IR-002: CR-003, CR-004, receiver not composed |
| Tests that build the materializers and received or sent files | `skills`, `collaboration` | Needs Update | — | IR-002: CR-005, the collaborator is required |
| File server read-only create case in `internal/nfs/server_test.go` | — | Add | AC-008 | IR-003: CR-006 |
| `probes/fix-crr-001/{saves,git-flush}.sh` | — | Add | AC-009, DEC-834-10 | Real mounts: files the client has not looked at |
| File server look-again cases in `internal/nfs/server_test.go`; `export_test.go` shortens the 10 s | — | Add + Needs Update | AC-008, 009 | IR-004: both systems' answers, the second create, a new and an empty file, another mount, folder and name, a file made again, the mark forgotten, a wrong `system` |
| `shared-file-system.test.mjs`: `system` sent, required and passed on | — | Add + Needs Update | AC-008 | IR-004 |
| `probes/look-again/saves.sh`, `review-evidence/arch-rev-006/agent-shapes.sh` | — | Run unchanged | AC-009 | The design's and the reviewer's real-mount checks |

- Selected to run: IMP-08, IMP-11 to IMP-19; after IR-002 IMP-20 to IMP-27; after IR-003 IMP-28 to IMP-31; after IR-004
  IMP-32 to IMP-38.

## Checks Run

Evidence files are in `evidence/`. Commits are AutoByteus's unless named.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 to 03 | N-9: Claude and Codex while the storage is lost and returns (prototype) | `0b243f0d3e` | Linux VM; Mac | No product code | AC-022 premise | Pass | `IMP-01` to `IMP-03` | each turn's result |
| IMP-04 | N-5: skills of two computers, one real agent | `0b243f0d3e` | VMs | No product code | AC-017 premise | Pass | `IMP-04-n5-skills-two-computers.txt` | both agents find their skills |
| IMP-05, 06 | N-4: the door and program against the Linux and Mac file clients | file server `5ccb9c8` | Linux and macOS VMs | `F:` | AC-008 to 011, 013 | Pass | `IMP-05-n4-linux.log`, `IMP-06-n4-mac.log` | `Result: PASS` |
| IMP-07 | N-6: the 38 s run, 50 repeats | file server `5ccb9c8` | two Linux VMs | `F:` | AC-010 | Pass | `IMP-07-n6-two-vms.log` | 50 of 50, 4.3 to 5.9 s |
| IMP-08 | Step 3: typecheck, units, channel e2e | `d1e348f7ce` | macOS | channel, contract 5 | AC-003, 004, 021 | Pass | `IMP-08-step3-channel.log` | channel e2e 9 of 9 |
| IMP-09 | N-8: channel e2e from the packaged app, through a stand-in relay | `a19cd9d3b2` | macOS, unsigned app | carrier | AC-021 | Pass | `IMP-09-n8-packaged-carrier.log` | 9 of 9, 64 MB in 0.9 s |
| IMP-11 | `pnpm -C autobyteus-server-ts typecheck`; `test:unit`; rerun of the seven failed files | tsc `dfbd5f6a19`; units `c28b366c40`; rerun `56c2cb48ea` | macOS | server | all | Pass, two known reds (below) | `IMP-11-server-unit.log` | `production errors: 0`; `11648 passed`; then only NAS-86 and the package test with a built `dist/` |
| IMP-12 | two-server delegation e2e (copies); e2e groups; node access, channel, schema tests | `c28b366c40`, `56c2cb48ea` | macOS, built server | routes, delegation with copies | AC-003, 020 | Pass | `IMP-12-server-e2e.log` | `68 passed \| 2 skipped`; `66 passed` |
| IMP-13 | extensions `npm test`; the Computer Engine file alone | extensions `c04ad1f` | macOS | `E:` | AC-001 to 007, 013 | Pass (one known flake) | `IMP-13-extensions.log` | 161 of 162 (`not ok 27`, FU-834-04), 86 of 86 alone; Shared File System 22 of 22 |
| IMP-14 | web typecheck, `components/settings components/chat services/extensions stores/__tests__/extensions demo`, three guards | `dfbd5f6a19` | macOS | `W:` | AC-014, 015, 019 | Pass | `IMP-14-web.log` | `production errors: 0`; 89 files, 742 tests; guards exit 0 |
| IMP-15 | rendered check in headless Chrome, stand-in part, real page | tree of `a3488a403e` before two literal edits | macOS | page bridge, card, dialogs, menu | AC-014, 015, 019 | Pass | `IMP-15-render.log`, `IMP-15-*.png` | R1, R3 to R12, R15 Pass; see the log's note on R2 |
| IMP-16 | built server, packed extension and built program on two Linux VMs (`probes/build-join/`) | `56c2cb48ea`, `445878c180`; extensions `be5bbe4`; program `fa59c1b` | two Ubuntu arm64 VMs | the whole Linux path | UC-001 to 006; AC-006, 008, 012, 013, 022 (sentence) | Pass after the `ws` fix; the class name shown before the sentence was a defect I had missed, fixed in IR-002 | `IMP-16-joined-run.log` | `RunFolderUnavailableError: “projects” on Office can’t be reached`; `cycles with the folder gone: 30` |
| IMP-17 | `pnpm check:module-cycles --ticket` | `dfbd5f6a19` | macOS | server, web imports | design health | Pass | `IMP-17-module-cycles.txt` | `new reciprocal folder pairs: 0` |
| IMP-18 | file server `go test`, `go vet`, `gofmt -l`, `go test -race` | file server `fa59c1b` | macOS | `F:` | AC-008 to 013 | Pass | `IMP-18-file-server-go.log` | `ok` for six packages, `exit=0` |
| IMP-19 | power cut one second after Share, before and after the fix | extensions `be5bbe4` → `c04ad1f` | Linux VM, ext4 | the part's records | AC-012 | Pass after the fix | `IMP-19-power-cut.log` | before `share.json 0 bytes`; after `share.json 162 bytes`, `"state":"ok"` |
| IMP-20 | `probes/fix-crr-001/saves.sh` before and after CR-001; the same cases against Linux's own NFS server | file server `fa59c1b` → `917c3e1` | VMs: Linux 7.0 and 6.8, macOS 26 | `F:` create, on real clients | AC-009 | Pass, with the client limit below | `IMP-20-saving-over-real-mounts.log` | 7.0 `failed: 4` → `failed: 0`; 6.8 `failed: 2` both before and after, as with knfsd; macOS `LIMIT saved over right after` |
| IMP-21 | `probes/fix-crr-001/git-flush.sh` before and after CR-002 | file server `fa59c1b` → `917c3e1` | Linux VM 7.0 | `F:` flushing | DEC-834-10 | Pass | `IMP-21-git-objects-flushed.log` | `flushes of files under .git/objects: 7` → `202` of 202 |
| IMP-22 | file server `go vet`, `gofmt -l`, `go test -race`; the new tests by name | file server `917c3e1` | macOS | `F:` | AC-008 to 013 | Pass (replaces IMP-18) | `IMP-22-file-server-go.log` | `exit=0`; `--- PASS: TestAFileThatLosesOneOfItsNamesStillReachesTheDisk` |
| IMP-23 | server typecheck; `test:unit` | `6f62379da8` | macOS | server | all | Pass, one known red (replaces IMP-11) | `IMP-23-server-unit.log` | `production errors: 0`; `11677 passed`; the one failure is `NAS-86` |
| IMP-24 | private skills, node access, workspaces, stopped org and remote collaboration e2e, incl. two-server delegation and channel | `6f62379da8` | macOS, built server | studio composition, channel, routes | AC-003, 020, 021 | Pass (replaces IMP-12) | `IMP-24-server-e2e.log` | `149 passed \| 7 skipped (156)`; live-gated and skipped: the 4 tests of the Codex bootstrapper file (my change to it is typechecked, not run) and one peer-status test |
| IMP-25, 26 | `probes/build-step-2/n4-all.sh` again; on Linux also the Go tests in the VM | file server `917c3e1` | Linux and macOS VMs | `F:` | AC-008 to 011, 013 | Pass, same behaviour as IMP-05 and 06 | `IMP-25-n4-linux-after-fixes.log`, `IMP-26-n4-mac-after-fixes.log` | `program processes: 0`; `0 of them missing or wrong` |
| IMP-27 | `pnpm check:module-cycles --ticket`; `pnpm check:test-catalog` | `6f62379da8` | macOS | imports, catalog | design health | Pass (replaces IMP-17) | `IMP-27-module-cycles-catalog.txt` | `new reciprocal folder pairs: 0`; the same 5 findings; `3721 test files in 66 groups` |
| IMP-28 | `probes/fix-crr-001/saves.sh` with the read-only cases, before and after CR-006 | file server `917c3e1` → `7c37859` | VMs: Linux 7.0 and 6.8, macOS 26 | `F:` create | AC-008, 009 | Pass for CR-006; the failures on 6.8 and macOS are CR-008 | `IMP-28-read-only-real-mounts.log` | 7.0 `failed: 3` → `failed: 0`; 6.8 `failed: 3`, macOS `failed: 1`, all "looked up and not found" |
| IMP-29 | `probes/fix-crr-001/git-flush.sh` again | file server `7c37859` | Linux VM 7.0 | `F:` flushing | DEC-834-10 | Pass | `IMP-29-git-objects-flushed.log` | `flushes of files under .git/objects: 202` |
| IMP-30 | `probes/build-step-2/n4-all.sh` and the Go tests in the VM again | file server `7c37859` | Linux VM 7.0 | `F:` | AC-008 to 011, 013 | Pass, same behaviour as IMP-25; on macOS IMP-26 stands (that client names no size, so the new branch is not reached) | `IMP-30-n4-linux.log` | `program processes: 0`; six `PASS` |
| IMP-31 | file server `go vet`, `gofmt -l`, `go test -race`; the new test with and without the refusal | file server `5a71d94` | macOS | `F:` | AC-008 to 013 | Pass (replaces IMP-22) | `IMP-31-file-server-go.log` | `exit=0`; without the refusal `status 0, want 13` |
| IMP-32 | file server `gofmt -l`, `go vet`, `go test -race`; `nfs.test` in the VM | file server `d2b23db` | macOS; Linux VM 7.0 | `F:` | AC-008 to 013 | Pass (replaces IMP-31) | `IMP-32-file-server-go.log` | `vet: ok`, `exit 0` twice; `TestTheMarkToLookAgainIsOfOneMountAndOneFile/exfat` passes |
| IMP-33 | `nfs.test`, `share.test`, `cmd.test`; `probes/fix-crr-001/saves.sh`; `probes/look-again/saves.sh`; `review-evidence/arch-rev-006/agent-shapes.sh` | file server `ff25524` | VM, Linux 7.0.0-44 | `F:` create, on a real client | AC-008, 009 | Pass, with the append limit | `IMP-33-look-again-linux-70.log` | `failed: 0` three times; `mixed 0 of 40`; `LIMIT a read-only file appended to` |
| IMP-34 | the same | file server `ff25524` | VM, Linux 6.8.0-155 | the same | AC-008, 009 | Pass (CR-008's cases; 2 of them failed here before, evidence 14) | `IMP-34-look-again-linux-68.log` | `failed: 0` three times; `errors 0`, `mixed 0 of 40` |
| IMP-35 | the three real-mount scripts | file server `ff25524` | VM, macOS 26.6 | the same, macOS client | AC-008, 009 | Pass; the one `FAIL` is the probe's own | `IMP-35-look-again-macos.log` | `failed: 0`, `failed: 0`, then `FAIL read-only, saved over (look, 0 s)`: `chmod: f13.txt: No such file or directory`. The probe's `chmod` runs while macOS still believes the name absent, so the file was never protected (ARCH-REV-006 found the same); its `5 s` case and `saves.sh`'s read-only cases pass |
| IMP-36 | `probes/fix-crr-001/git-flush.sh` | file server `ff25524` | VM, Linux 7.0 | `F:` create and flushing | DEC-834-10 | Pass (replaces IMP-29) | `IMP-36-git-flush.log` | `flushes of files under .git/objects: 202` of 202 |
| IMP-37 | extensions `npm test` | extensions `28cffb6` | macOS | `E:` | AC-001 to 007, 013 | Pass (replaces IMP-13) | `IMP-37-extensions.log` | `163`, `pass 163`. A run an hour earlier on the same code failed only test 27 (FU-834-04) |
| IMP-38 | `probes/build-join/drive.mjs setup` to `stop`, with the new `unseen` step | AutoByteus `6f62379da8` (built server), extensions `28cffb6`, file server `d2b23db` | two VMs: Linux 7.0 stores, Linux 6.8 connects | the whole Linux path, the built parts together | UC-001 to 006; AC-006, 008, 009, 012, 013, 022 (sentence) | Pass (replaces IMP-16's steps; not its 30 stop cycles) | `IMP-38-joined-run.log` | `unseen`: `office holds: short`; `answered after 164ms`; `appended`; no `STEP FAILED` |

- Other: `pnpm check:test-catalog` OK at `445878c180` (3721 files, 66 groups). `scripts/check_secrets.sh` PASS
  (AutoByteus, 14 commits). `gitleaks` on the extensions commits: none. On the file server commits it reports three test
  constants (`main_test.go:98`, `door_test.go:14`, `server_test.go:20`): each is the counting placeholder
  `0123456789abcdef0123456789abcdef`, a false positive; that repository has no allow list.
- After IR-002: `scripts/check_secrets.sh` PASS (AutoByteus, 19 commits and this one); `gitleaks` on the new extensions
  and file server commits: none. After IR-003: the same, at the commits of this handoff.
- After IR-004: `scripts/check_secrets.sh` PASS (AutoByteus, at the commits of this handoff); `gitleaks` on the new
  extensions and file server commits: none.
- Base merged this round: `No`
- Not repeated after IR-004, and why: IMP-25, 26 and 30 (N-4: restarts, lost streams and disks are untouched; the opening
  with `system` is what every run of IMP-33 to IMP-36 used, through `carrier-stand-in.mjs`); IMP-23, 24 and 27 (AutoByteus
  code unchanged since `6f62379da8`; it passes the open's input through unread); IMP-14, 15 (web unchanged); IMP-19 (the
  records' flush is unchanged); IMP-16's 30 stop cycles.
- Not repeated after IR-002, and why: IMP-13 and IMP-19 (extensions code unchanged, `README.md` only); IMP-14 and IMP-15
  (web unchanged); IMP-07 and IMP-09 (the door and carrier are unchanged); **IMP-16, the joined two-VM run**, although
  the file program and the server changed; IR-004 repeated its steps (IMP-38).
- Red on the base, not from this change: NAS-86 is named in no test title (autobyteus-782);
  `server-package-contents.test.ts` fails while a built `dist/` is present (autobyteus-894; 5 of 5 with `dist/` aside);
  Computer Engine's stop-timing tests (FU-834-04, sent 2026-12-23).
- Not run, and why (left to API/E2E or gated): macOS end to end (needs the password window and a signed app); real agents
  in a chat on a shared folder; a teammate's node and a phone against a live node; a tailnet; a packaged Linux app; x64;
  the live-gated e2e suites.

## Frontend Rendered-Result Check

- Affected surfaces / journeys: Settings → Extensions (card, page frame, Turn off and Remove dialogs), the chat's
  workspace menu, Nodes page tabs.
- Approved UI/UX references: `ui-ux-spec.md` @ `0c0a91d7`, VIS-15, 35, 36, 37, 40, 41, 55.
- Existing design system and adjacent surfaces reviewed: the extension card and dialogs, the other menu groups.
- Testing guideline surface: the web dev server with a built node, headless Chrome; a stand-in part serving the real
  page's files.
- States inspected: not installed, installed, own share, connected, unusable shares, another computer's window, off,
  Turn off and Remove questions, English and Chinese, 1440 and 390 px, keyboard focus.
- Issues found and corrected: the own share showed the typed path, not the real one (decision n).
- Evidence and limits: IMP-15. The Desktop's native folder window is stood in; Electron itself was not rendered. The
  stand-in gives no disk name, so IMP-15-04 ends "on" with nothing after it; the program always gives one (IMP-16).

## Downstream Coverage Hints / Suggested Scenarios

- AC-022 on the page: a Claude and a Codex agent working in the connected folder; stop the storage computer; send a
  message; start a second agent; bring it back; send the same message. REQ-011 is the founder's own request.
- A restart of the connected computer's AutoByteus while an agent works in the share: the agent comes back once the
  folder is there (UC-006, not run over a real mount).
- Files by reference between two real nodes over a real mount (AC-016; not run by me): a file just written can take 3 s
  to be seen on the other side.
- The storage computer's disk pulled and put back (AC-011) with the real part.
- macOS as storage and as connecting computer, then N-1 with a signed app.
- Put load on the storage side while the connected node is busy with blocking calls (AC-018, 021): measured only for the
  channel (IMP-09) and the prototype.

- SR-008 with two or three computers, each with its own cache (ARCH-REV-006's open point; my runs have storage and one
  mount in one VM, the storage computer writing on its disk): a shorter save, an append and `git` on files another
  connected computer has just made.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All acceptance criteria need API/E2E's own verdict. In particular: AC-006 on macOS, AC-009 (three computers at once),
AC-010, 011, 018, 021 with the built product, AC-017 with two live agents, and AC-022 on the page. Follow-ups filed:
FU-834-01 to FU-834-04 (`follow-ups.md`).
