# Implementation Handoff — autobyteus-834: the Shared File System extension

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High); Pass,
  ARCH-REV-008, design SR-010.
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: the approved screens `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/shared-file-system-834/ui-ux-spec.md` @ `0c0a91d7`; `probes/`, `evidence/`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `design-review-report.md` (ARCH-REV-008: SR-010 passed, with AR-015 to build and AR-016 to
  know). SR-010 answers ARCH-REV-007's AR-014, which came after the code review's pass (`code-review-report.md`, CRR-004)
  and API/E2E's pass (`api-e2e-execution-coverage-report.md`, API-REV-001).

## Current Implementation Summary

The feature is built in three repositories. IR-001 to IR-004 passed source review (CRR-004) and API/E2E (API-REV-001).
**IR-005 builds SR-010** (a Mac asks about a file at each open; the program's door repeats an answer for 50 ms), writes the
three limits into the documents, **and merges `origin/personal`** into the AutoByteus branch. Neither has been source
reviewed or run by API/E2E. Nothing is released, published or renamed, and nothing was mounted or installed on this Mac or
on the founder's machines.

| Repository | Worktree | Branch | Head | Target (all 0 behind at this handoff) |
| --- | --- | --- | --- | --- |
| AutoByteus | `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-834-shared-file-system` | `codex/autobyteus-834-shared-file-system` | the commit of this handoff; last code commit `36575baa5d` (the merge) | `origin/personal` `13324d3376` |
| Extensions | `/Users/normy/autobyteus_org/autobyteus-extensions-worktrees/autobyteus-834-shared-file-system` | same name | `445864b` | `origin/main` `16d283b` |
| File server (today `autobyteus-nfs`) | `/Users/normy/autobyteus_org/autobyteus-nfs-worktrees/autobyteus-834-shared-file-system` | same name | `b8a0b9b` | `origin/main` `6fe01d6` |

- AutoByteus: extension contract 5 (`ctx.ownNodes`, `ctx.shortDir`, `ctx.sharesChanged`, `fromOwnNode`, role
  `shared-file-system`), two node routes, the stream carrier process, file shares and the start of runs in them, runs
  brought back after a restart once their share is there, files by reference, skills in shared workspaces, the web page
  bridge, card, dialogs and workspace menu; the NFS Guide is removed.
- Extensions: the new `shared-file-system` package.
- File server: the NFS setup tool replaced by one program (`share`, `door`, `check`, `disks`, `look`).

- Implementation cycle: design revision (SR-010) after architecture review, and the merge of the target
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-005`
- Related solution revision IDs: `SR-009`, `SR-010`
- Related architecture-review revision IDs: `ARCH-REV-007`, `ARCH-REV-008`
- Related code-review revision IDs: `CRR-004`
- Related API/E2E revision IDs: `API-REV-001`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `AR-014`, `AR-015` (`AR-016` needs no code); CRR-004's "Integration With The Target"

### SR-010, built in IR-005

| Part | What Changed | Where |
| --- | --- | --- |
| Mac mount options | `actimeo=3` became `acregmin=0,acregmax=0,acdirmin=3,acdirmax=3,acrootdirmin=3,acrootdirmax=3,nonegnamecache`: folders are remembered for 3 s, files and names not found are not. Linux is unchanged | `E:server/index.mjs` (`macMountOptions`), its test |
| The door repeats an answer | GETATTR only, a successful answer only, the same call by the same account, 50 ms from the answer's arrival; every call that may change something empties what is kept; at most 1024 answers, in memory | `F:internal/door/repeated.go` (new owner), `door.go`, `F:internal/xdr/rpc.go` (`Succeeded`) |
| AR-015 | A question is remembered only if no change is without an answer when it is sent; its answer is kept only if no change was sent since. The reviewer's `overtaken_test.go.txt`, as written, passes; without the condition two tests fail | `F:internal/door/repeated.go`, `repeated_test.go` |
| Where answers are counted | `take` is the one place a waiting call ends, with its reply or with none, so a change that fails with a lost stream is counted back too | `F:internal/door/door.go` |
| Who keeps | `door.New(token, keep)`; the command passes 50 ms on macOS, 0 elsewhere. No setting, no environment variable | `F:cmd/autobyteus-file-server/main.go` |
| Documents | The three limits in the file server's `README.md`, `file_shares.md` and the extensions `README.md`; the door's rule, in the corrected wording, in the file server's `DESIGN.md` | |

The prototype (`probes/mac-cache-options/door-answers.patch`) was not applied: the product has its own file, without its
environment variable, and with AR-015's condition.

### The merge with `origin/personal` (`36575baa5d`, 125 commits)

| Where | How It Was Resolved |
| --- | --- |
| `docs/design/node_access_model.md` | Target took NAS-94 to NAS-98. This ticket's three rows are now **NAS-99 to NAS-101**, also in `node-access-model.e2e.test.ts` and `extension-channel.test.ts` |
| `docs/design-cases.md` | Target has Cases 63 and 64. This ticket's are now **65, 66 and 67**. Ticket records keep the old numbers |
| `search-content-http.e2e.test.ts` | Both: the target's `registerTestOwnerAccess` and `fileShares` |
| `helpers/private-network-test-network.ts` (a fifth conflict, not in CRR-004's list) | Both: the packaged-app node of N-8 and the target's `host` |
| `peer-node-offer-resolver.test.ts` | The target's side |
| `api/security/phone-permissions.ts` (no conflict) | **`fileShares` added to `PHONE_QUERIES`**, else a phone shows no shared folders; the incoming `phone-permissions-match-phone-page.test.ts` failed without it |
| `phone-owner-boundary.e2e.test.ts` (no conflict) | An incoming test built the file composition without this ticket's `fileShares` (typecheck); it now passes a stand-in that is not asked |

The auto-merged wiring in `remote-collaboration-services.ts` and `build-studio-server.ts` was read: both sides are there.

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
| p | (IR-004) "The same create" is told by the file's birth time too: ext4 gives a deleted file's number to the next one at once. |

Earlier rounds' findings (CR-001 to CR-008) and the two defects the first joined run found are in
`implementation-revision-record.md`, IR-002 to IR-004.

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: design spec, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed` (again after IR-005: SR-010 adds a short-lived copy of answers in the
  door, a concurrency rule on the user's files, and the merge touches node access)
- Evidence and rationale: three repositories, 153 files in AutoByteus outside the ticket, a new node-to-node channel, an
  administrator step, a contract that is frozen once published, and the user's files pass through new code. No
  escalation trigger fired: N-4 and N-5 passed; N-8 passed through the real network program (API-REV-001, E18); N-1 is
  still open (below); no contract field changed after a release (there is none); the 38 s run is explained (IMP-07).
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

`S:` = `autobyteus-server-ts/src/`, `W:` = `autobyteus-web/`, `E:` = extensions `shared-file-system/`, `F:` = file server.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | One folder shared, after one administrator step | `E:ui/page.js` → `W:services/extensions/extensionPageBridge.ts` → actions `checkFolder`, `share` in `E:server/index.mjs` → `F:internal/folder` (refusals), `internal/share`, `internal/nfs` | Done. Linux path run in the VMs (IMP-16). I did not run the macOS password window; API/E2E did, in a VM (E19) |
| UC-002 | The other computer lists and connects | action `connect` → step → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/peer-extension-client.ts`, `stream-carrier/`, `carrier-process/`, `inbound/extension-channel-receiver.ts` → mount | Done. Linux to Linux (IMP-16) |
| UC-003 | Work in it; chosen in the chat's workspace menu | `S:file-shares/`, `api/graphql/types/file-shares.ts` → `W:stores/fileSharesStore.ts`, `components/chat/ChatSharedFolderOptions.vue`; `S:workspaces/run-folder-check.ts` | Done. git and a 200 MB file, same bytes (IMP-16). Saving over files and git's own files fixed in IR-002 (IMP-20, IMP-21), read-only files in IR-003 (IMP-28), files made by another computer in IR-004 (IMP-33 to IMP-35). IR-005: on a Mac, files are asked about at each open (`E:` `macMountOptions`, `F:internal/door/repeated.go`), so an edit starts from the current text (IMP-46) |
| UC-004 | Something missing: pause, errors, named, comes back; REQ-011 sentence | states in `E:server/index.mjs`; `S:file-shares/share-unavailable-text.ts`; `run-folder-check.ts` | Done. Storage node stopped: card says it, a new start is refused with "“projects” on Office can’t be reached. Check that it is on and connected, then try again." in 280 ms, a file call errors in 3.6 s, all works again (IMP-16). The first start in such a share says the same (IR-002, unit test) |
| UC-005 | Stop, Disconnect, Turn off, Remove | actions and `stop(ctx)`; `W:components/settings/extensions/ExtensionDialogs.vue` | Done. Stop: the other computer's folder gone 1.1 to 1.4 s later (30 cycles) |
| UC-006 | Back after restart or crash, no password | `start(ctx)`; `S:restart-resume/runs-back-after-restart.ts` | Done. Node killed and started: mounted again (IMP-16). A run waiting for its share is covered by tests, not by the VM run |
| UC-007 | Files in a share go by reference between own nodes | `S:agent-collaboration/execution/remote/outgoing-files.ts`, `transferred-files.ts`, `remote-collaboration/inbound/received-files.ts`, `channel/peer-received-files-wire.ts` | Done. Unit tests only (`outgoing-shared-files`, `received-files`, gateway, client, receiver): no run between two real nodes sent a file by reference |
| UC-008 | Skills for agents on every computer of a shared workspace | `S:agent-execution/backends/shared/shared-workspace-skill-entry.ts`, `workspace-skill-materializer.ts` | Done. Unit tests; N-5 with a real agent on the prototype (IMP-04) |
| UC-009 | NFS tool and guide retired | `W:` NodeManager, removed card, builder, texts, document; `F:` old packages removed; `RELEASE.md`, `file_shares.md` | Done. One mention stays in the demo's made-up run history (`W:demo/world/content/runs.ts`, a past run's title) |
| UC-010, 011 | Copies and other extensions unchanged | parsers and tunnel moved, `ExtensionCalls` taken out without behavior change | Existing tests pass (IMP-11, IMP-12) |

API/E2E proved every acceptance criterion on the IR-004 build (API-REV-001). Where a row says something was not run by me,
read its report first.

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New owners: `S:file-shares/`, `S:remote-collaboration/channel/{peer-extension-client.ts,stream-carrier/,carrier-process/}`,
  `S:remote-collaboration/inbound/extension-channel-receiver.ts`, `S:extensions/services/extension-calls.ts`,
  `S:workspaces/run-folder-check.ts`, `S:restart-resume/runs-back-after-restart.ts`, `S:compositions/file-shares-composition.ts`, `F:internal/door/repeated.go`.
- Documents: `autobyteus-server-ts/docs/modules/{file_shares,extensions,remote_collaboration,restart_resume}.md`,
  `docs/design/node_access_model.md` (NAS-99 to NAS-101), `GLOSSARY.md`, `TEST-CATALOG.md` (group `file-shares`),
  `RELEASE.md` ("AutoByteus file server", which the design lists).

## Important Assumptions

- One account per computer runs AutoByteus with this extension (ASM-001).
- Releases follow the order in `RELEASE.md`: an app that reads contract 5 first; `PROGRAM_SHA256` in the part is a
  placeholder until the file server release exists, and an install refuses before downloading.

## Known Risks

- **N-1, open, blocks release:** macOS's own questions with a signed app have not been seen (no signed build without the
  release). Two page sentences depend on the answer (DEC-834-18).
- **AR-016, for API/E2E so that it is known when seen:** within the 50 ms after another computer's save, a Mac program that
  had only looked at a file can read the new text cut off, with a NUL byte. It is right at the next reads, and the file on
  the storage computer is not damaged. An edit saved from such a read counts as begun before the other's save.
- **The Mac results of API-REV-001 are from before SR-010.** Its list "To repeat after the build" is below.
- **Accepted limits (SR-008, SR-009, SR-010), now in the documents:** the last second of saves; two writers of one file,
  the last wins; a folder's list up to 3 s late; letter case on a Mac's disk; a current Linux (7.0) appends to a
  read-only file it has not looked at.
- **What SR-010 costs on a Mac** (VM, 1 ms each way, IMP-46): 500 small files 16 s, a commit of them 54 s.
- **Within 10 s of "look again" the same create for the same file is given the file without asking.** A mount that takes
  that very file at that name to be new a second time within the 10 s is not told again.
- After Stop sharing, the other computer's row can read "can't be reached" for a moment before "No longer shared".
- API/E2E's follow-ups FU-834-05 to FU-834-11 are open in `follow-ups.md`. Of FU-834-09's three limits, a refused git
  commit on a Mac did not happen once in 40 with SR-010 (IMP-46); the other two are now in the documents.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Feature, with one retirement
- Reviewed root-cause classification: No Design Issue Found
- Reviewed refactor decision: `Refactor Needed Now` (two extractions and the file server project)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: module cycles (IMP-41, after the merge): no new reciprocal pair, no group grows, the same five
  findings. Disposition of each edge listed for review:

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
- Notes: IR-005 adds `repeated.go` (85 non-empty lines; `door.go` 302); `build-studio-server.ts` stays at 487 through
  the merge

## Persisted Data Transition Check

- Approved decision: `Not Affected` (new records only)
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Follows the approved decision without migration or fallback: `Yes`
- Direct-use evidence: N/A
- Migration: N/A
- Deviation: `None`

## Environment Or Dependency Notes

- `ws` moved from `devDependencies` to `dependencies`; the lockfile changes only there.
- **Mac and Linux checks on a real mount:** `probes/build-sr010/{check,linux}.sh`; each names the files its folder needs.
- **This computer sleeps on idle when on battery** (12:09 to 12:46 during IR-005): a VM run is paused and `tart exec`'s
  output is lost. Write the VM's output to a file inside it, and see `pmset -g log` before reading a long time as a hang.
- **Running two nodes in the Linux VMs** (`~/.cache/mac-vm-834`, `linux-c`, `linux-d`): the VMs cannot reach each other;
  a forwarder on `192.168.64.1` was needed, each node advertising it in `AUTOBYTEUS_SERVER_HOST` and accepting the subnet
  with `AUTOBYTEUS_ALLOWED_CLIENT_NETWORKS`. `tart exec` does not return while processes it started live: start nodes
  with `sudo systemd-run`.
- **Do not poll a VM with `tart exec` several times a second:** Apple's virtualization process then traps and the guest
  stops. Drive loops with a script inside the VM.
- `mac-c`, `linux-c` and `linux-d` are stopped. The Linux VMs keep the two-node setup under `~/j` (throwaway test
  credentials) with builds of server `6f62379da8`: **build again** for the merged server, extension and program.
  `linux-d` is my clone of `linux-c`: delete it once validation is done. Steps: `probes/build-join/`.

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
| `node-access-model.e2e.test.ts` (NAS-99 to 101) | `node-access` | Add | AC-003 | The two routes |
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
| `F:internal/door/repeated_test.go` | — | Add | AC-009, QR-002 | IR-005: the design's cases, the overtaken answer, a failed change |
| `shared-file-system.test.mjs`, the Mac options | — | Needs Update | AC-009 | IR-005: SR-010's options |
| `phone-permissions-match-phone-page.test.ts` (incoming) | `phone` | Still Valid | — | It asked for `fileShares` |
| `phone-owner-boundary.e2e.test.ts` (incoming) | `phone`, `node-access` | Needs Update | — | The file composition has a new input |
| `node-access-model.e2e.test.ts`, `extension-channel.test.ts` | `node-access`, `remote-collaboration` | Needs Update | AC-003 | New scenario numbers |

- IR-005's groups (chosen after the merge was resolved, before its tests ran): the whole server unit and architecture
  suite (`others` and all), the end-to-end and integration files where the two sides meet, two-server delegation, and the
  web specs of the components both sides touch.
- Selected to run: IMP-08, IMP-11 to IMP-19; after IR-002 IMP-20 to IMP-27; after IR-003 IMP-28 to IMP-31; after IR-004
  IMP-32 to IMP-38; after IR-005 IMP-39 to IMP-47.

## Checks Run

Evidence files are in `evidence/`. Commits are AutoByteus's unless named. These are IR-005's rows; the rows IMP-01 to
IMP-38 are in this file at `d1fa6e5852` and their evidence files are in the same folder.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-39 | file server `gofmt`, `vet` and build for four platforms, `go test`, `go test -race`, amd64 tests under Rosetta, two mutations | file server `b8a0b9b` | macOS | `F:` | AC-008 to 013 | Pass (replaces IMP-31, 32) | `IMP-39-file-server-go.log` | `ok` for six packages three times; under the AR-015 mutation `--- FAIL: TestAnAnswerOvertakenByAChangeIsNotRepeated` |
| IMP-40 | extensions `npm test` | extensions `445864b` | macOS | `E:` | AC-001 to 007, 013 | Pass (replaces IMP-37) | `IMP-40-extensions.log` | `# pass 163`, `# fail 0` |
| IMP-41 | server build and typecheck, `check:test-catalog`, `check:module-cycles --ticket`, web typecheck, guards, `icons:check`, `codegen:check` | `36575baa5d` | macOS | server, web | — | Pass (replaces IMP-27) | `IMP-41-merge-tree-checks.log` | `[typecheck] PASS` twice; `no new reciprocal folder pair` |
| IMP-42 | server `test:unit` | `36575baa5d` | macOS | server | all | Pass, no red (replaces IMP-23) | `IMP-42-server-unit.log` | `1307 passed \| 5 skipped`; `11717 passed \| 9 skipped` |
| IMP-43 | e2e and integration files where the merge's two sides meet | `36575baa5d` | macOS, built server | node access, phone routes, private network, channel, search, private skills, collaboration | AC-003, 021 | Pass (with IMP-44 replaces IMP-24) | `IMP-43-server-e2e.log` | `13 passed \| 6 skipped (19)`; `102 passed \| 87 skipped` |
| IMP-44 | two-server delegation, fake runtime | `36575baa5d` | macOS, built server | remote collaboration, pairing, delegation with copies | AC-003, 020 | Pass | `IMP-44-two-server-delegation.log` | `68 passed \| 2 skipped` |
| IMP-45 | web specs: settings, chat, extensions, computers, run history | `36575baa5d` | macOS | `W:` | AC-014, 015, 019 | Pass | `IMP-45-web-specs.log` | `80 passed (80)`, `714 passed (714)` |
| IMP-46 | the built program with the extension's Mac options on a real mount: freshness, big and small files, edits and commits after another computer's, AC-008, AC-010, evidence 14's saves | file server `b8a0b9b`, extensions `445864b` | macOS 26.6 VM | `F:` door; the mount options | AC-008, 009, 010; QR-002; AR-014 | Pass (in two runs: the host slept in the first) | `IMP-46-mac-real-mount.log` | `the other’s change lost 0` in 12 shapes; `0 of 40 commits refused`; `8 KB at a time 4.3 s`; `failed: 0` three times |
| IMP-47 | the built program on a real Linux mount: AC-008, AC-010, evidence 14's saves | file server `b8a0b9b` | Linux 7.0 VM | `F:` door (keeps nothing there) | AC-008, 009, 010 | Pass | `IMP-47-linux-real-mount.log` | `0 of them missing or wrong`; `failed: 0` twice |

- `scripts/check_secrets.sh`: PASS on AutoByteus at the commits of this handoff. `gitleaks` on the new extensions and file
  server commits: none.
- Base merged this round: `Yes`, AutoByteus only: `13324d3376`, merged as `36575baa5d`; validated before it at
  `b5fd55170b` (IR-004's code, unchanged since `6f62379da8`). Rerun: IMP-41 to IMP-45. Stands: the file server's storage
  side and the extension's parts that did not change.
- Not run, and why:
  - **The built AutoByteus nodes joined on two machines** with the new extension and program (IMP-38's path). What passes
    between the parts did not change in IR-005; the changes are what the extension and the door say to macOS (IMP-46).
    API/E2E's.
  - SR-010's list for API/E2E (below): AC-011 and AC-021 on a Mac are not run by me.
  - The phone's workspace menu, rendered (its query is now allowed; IMP-41 to 43 cover the list, not the screen).
  - Linux 6.8; x86-64 Linux; a packaged app; the live-gated and Docker-gated e2e files.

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
- IR-005 changes no rendered component of this ticket. The merge brought the target's changes to the Nodes page beside
  this ticket's removed tab; its specs pass (IMP-45). Not rendered again.

## Downstream Coverage Hints / Suggested Scenarios

- **SR-010, "To repeat after the build":** AC-009 with edits and commits on a Mac beside Linux; AC-008 and QR-002 on a Mac
  (500 small files, a 200 MB read also in small pieces); AC-010 and AC-011 on a Mac; AC-021 on macOS; evidence 14's save
  cases on macOS; the extension's test of the mount options; the builds of E26. Linux's options and program behavior do
  not change.
- **Not run yet after the merge:** the phone's workspace menu (shared folders must show) and the node-access cases on a
  real setup (NAS-99 to NAS-101 passed in-process, IMP-43).
- **AR-016** (Known Risks): a cut-off read with a NUL byte within 50 ms of another computer's save is expected.
- An agent on a Mac edits a file another computer changed a moment ago, and commits after another computer's commit
  (AR-014 was found that way; UC-003).

## API / E2E / Executable Coverage Investigation And Execution Still Required

The Mac side needs its own verdict again on the merged server with the new extension and program, joined; the list is
above. N-1 stays the user's to check.
