# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-008`
- Approved requirements: [requirements-doc.md](requirements-doc.md) at SR-007. DEC-001 to DEC-003, DEC-007, DEC-010, DEC-012 and DEC-013 by the user, the rest by the Solution Designer within the direction.
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-20/21): `references/design-principles.md`, root `DESIGN.md`, `autobyteus-server-ts/docker/README.md`
- Conflicts with project principles: none

## Current-State Read

`AgentRuntimeNodeInstalls` owns the node's store `<data>/agent-runtimes/`: it reads the newest version, installs into staging, checks, switches the launcher script, rolls back and keeps one previous copy. The catalog says where each runtime comes from. Grok's source there is npm, and the image's Dockerfile also uses npm. npm has only Grok 1.x, and Grok refuses to change the channel of an npm install. So the reason a node can't reach 2.x is one wrong install source, in two places. A second fault is that the node never reads which channel its Grok belongs to: it returns `channel: null`, and its `startSwitchChannel` throws. The rule "offer the unified channel when it is newer" lives inside the Grok strategy's user-install command, so a node can't use it. The checks around an install are right. "Use previous version" (autobyteus-344) adds a second kept copy, a second reason for a skipped version and rules about both at every start; the user wants it gone.

`RuntimeProcessOperation` stops only the process it started. xAI's script starts eight parallel downloads without a time limit, so stopping the script alone does not end them (review finding AR-001).

`AcpAgentSession` ends a turn from the agent's prompt signals. The signal `prompt_completed` carries only the stop reason, so an own prompt's failure text is lost, and only `cancelled` is treated apart. The converter decides a compaction's trigger from "was there a start frame", which 2.x also sends for a typed `/compact`.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. About 18 production files in small, known areas: runtime installs, the Docker image and its checks, and ACP/Grok turn ends.
- Architectural risk: `High`.
- Rationale: it changes what every new Docker image and every self-updating node runs, raises the image's system level, and changes how kept copies in existing data volumes are found. A mistake would show up on nodes that update by themselves.
- Escalation trigger: `state.json` needs a new field; `grok --version` does not name the channel on a node; the installer writes outside its own home on a real node; `/compact` or a failure can't be recognised as described on either Grok line.

## Architecture Investigation Evidence

The evidence is in [investigation-notes.md](investigation-notes.md#runtime-probe-or-reproduction-findings); rows are cited here as "row N".

| Evidence | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- |
| Rows 5, 6, 7: the 2.x installer in a separate home, exact version, both architectures | The new install source; keep one file | none |
| Row 8: that one file runs agents with a tool in a home used by 1.x | The node's copy needs no Grok configuration | A signed-in turn on a node (RK-001) |
| Rows 14, 15, 18: only 2.x prints `[unified]`; 1.x prints no tag, `[stable]` or `[alpha]`, from its own cache; both installers stay inside their home | The channel is read from the installed Grok by one test, `[unified]` or not; one install method for both channels | none |
| Row 21: the store without a previous version, real class | One recorded copy; when the old folder goes | none |
| Row 16 and the reviewer's check: a signal to the process group ends the script and all downloads | How an install is stopped | none |
| Row 9: the `error` field of `turn_completed` | The failure text of an own prompt | none |
| Row 10: 2.x compaction frames | The trigger comes from the message, not from the frame | none |

## Intended Change

1. Grok's install source becomes xAI's own installers: unified in the image, and the installed channel's on a node.
2. One rule for channels, used by node installs and by user installs: the installed Grok's channel gives the row's text and its updates, and a newer unified version gives the Switch.
   A newer image copy is always used. "Use previous version" is removed for all agent runtimes.
3. A stopped or timed-out node install ends with everything it started.
4. An own prompt's failure ends its turn as failed with the reason.
5. A compaction's trigger follows the user's message.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003, UC-004, UC-006, UC-007 and UC-009, in the areas listed under Target File Mapping.
- Derived consumers: `state.json` is read and written only by `node-installs-state.ts` and `AgentRuntimeNodeInstalls`. `switchCommand` becomes nullable in GraphQL; the page shows it only for user installs in a remote window, where it is always present. `UserInstalls.startSwitchChannel` runs it; null can't occur there, so it throws "This switch has no command." `prompt_completed` is read only by `AcpAgentSession`; the compaction payload keeps its fields.
- Deliberately left alone: what `UserInstalls` does and what a Mac shows (#882); the status service, which already passes channel and Switch through; the page's components and texts, which already show them for node installs; stopping of sign-ins and of user installs' own update commands; the update pass; `/root/.grok`; the 1.x code for turns.
- Follow-ups: FU-001 (Grok's runtime folders), FU-002 (end of 1.x).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `Dockerfile.monorepo` RUN layer -> `npm install -g @xai-official/grok` -> `/usr/bin/grok` | the same layer -> xAI's script in a scratch home -> `/usr/local/bin/grok`, like `agy` | DS-001 |
| UC-002 | Changed | update pass or Update -> `AgentRuntimeStatusService` -> `AgentRuntimeNodeInstalls.readNewestVersion` / `startUpdate` -> npm -> staging -> check -> launcher | the same, with the installed channel's feed and script in place of npm | DS-002 |
| UC-003 | Removed | `AgentRuntimeRow` -> GraphQL -> `startUsePrevious` -> launcher of the kept copy | none | - |
| UC-004 | Changed | `open` / `reconcile`: active, previous and skipped decide | the newer one of the image's copy and the copy in use; it can go from 1.x to 2.x (DEC-002) | DS-002 |
| UC-005 | Passing through | launcher -> ACP session | the same | - |
| UC-006 | Changed | `turn_completed` -> `prompt_completed` -> `endTurnFor` -> `TURN_COMPLETED` | -> `prompt_completed` with the failure -> `failTurn` -> `ERROR` (turn, terminal) | DS-003 |
| UC-007 | Changed | `auto_compact_*` -> `converter.compaction` -> trigger by frame | the same -> trigger by the running message | DS-004 |
| UC-008 | Passing through | `UserInstalls` -> Grok strategy -> its own `newerUnified` | the same -> the shared rule | DS-005 |
| UC-009 | Changed | the row has no channel; `startSwitchChannel` throws | check -> installed channel -> shared rule -> row with Switch -> `switchAgentRuntimeChannel` -> `AgentRuntimeNodeInstalls.startSwitchChannel` -> staging -> check -> launcher | DS-005, DS-002 |

## Relevant Supplemental Task Artifacts

None beyond the evidence files.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` and `Bug Fix`.
- Current design issue found: `Yes`, small. The channel rule sits in one installer's command code although it is a fact about Grok. The catalog's `script` source means "Antigravity's script" in three places (its `--dir` option, its manifest as newest version, its looser version check).
- Root cause: `Boundary Or Ownership Issue` for the channel rule; `Local Implementation Defect` for the sources, the stop and the trigger; `Missing Invariant` for UC-006 (a prompt's failure is not part of its end signal) and for UC-004 (the store does not know which image it has already looked at).
- Structural triggers: a second vendor script with other rules could tempt an `if (command === "grok")`. Response: a source kind of its own that carries its facts as data.
- Refactor needed now: `Yes`, small: the channel rule and Grok's addresses move to one Grok file, and reading the newest version moves out of `agent-runtime-node-installs.ts` (436 lines) into its own file. The other owners, boundaries and queues fit.
- Deliberate deviations: none.

## Data Contract

**`state.json`** per command, after the change:

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `active` | The copy in use, `{ source: "image" \| "store", version }` | `switchTo` | the launcher's text, `reconcileCommand`, updates |
| `skipped` | `{ version, reason: "failedCheck" }`: a version that did not start on this node | `installVersion` | updates, the row |

- Removed: `previous`, the reason `wentBack`, and `seenImage` (never released).
- The reader is tolerant: it ignores `previous` and a `skipped` with another reason than `failedCheck`, and the next write drops them. So a version the user once went back from is a normal update again.
- `reason` stays in the file, because it tells a real failure from an old `wentBack`. In the code and in the API it has only one value left, so it goes there: `skippedVersion { version }`.
- An older server reads the new file as it is.

The installed channel is not stored. It is read from the program that runs: only unified builds print `[unified]`.

**Grok's channels** (`grok-release-channels.ts`, code):

| Channel | Newest version, plain text | Installer; its one argument is the version | Program inside the installer's home |
| --- | --- | --- | --- |
| `stable` | `https://x.ai/cli/stable` | `https://x.ai/cli/install.sh` | `.grok/bin/grok` |
| `unified` | `https://x.ai/cli/unified/latest` | `https://x.ai/cli/unified/install.sh` | `.grok/bin/agent-host` |

| Function | Result |
| --- | --- |
| `grokChannelOf(versionText)` | `unified` when the text of `grok --version` ends with `[unified]`; else `stable`. A node installs only from these two channels. Grok 1.x's own tag is not used: it compares the program with a cache in `~/.grok/version.json`, so a stable copy can print `[alpha]`. Examples: `grok 2.0.25 (d45bc0d81417, public 1.0.116) [unified]` -> `unified`; `grok 1.0.116 (d45bc0d81417)`, the same with `[stable]` and with `[alpha]` -> `stable` |
| `readNewerGrokChannel(channel, ownLatest, fetchText)` | `{ channel: "unified", version }` when `channel` is `stable` or `alpha` and unified's newest is newer than `ownLatest`; else null, also when the feed can't be read. This is #882's rule, moved |

**The catalog's Grok entry** (code):

| Field | Value | Meaning |
| --- | --- | --- |
| `source.kind` | `"homeScript"` | A vendor script that installs a named version into the home folder it is given |
| `source.channels` | the two channels above | Where each channel's versions come from |
| `source.firstChannel` | `"unified"` | The channel of a first install |
| `source.channelOf`, `source.readNewerChannel` | the two functions above | How an install knows its channel and its offer |
| `source.environment(home)` | `GROK_HOME=<home>/.grok`, `GROK_BIN_DIR=<home>/.grok/bin`, `GROK_CHANNEL=stable`, `GROK_DEPLOYMENT_KEY=` (empty) | Settings of the installer. They replace the node's own, which could point at the user's files or at another feed |
| `source.binDir` | `.grok/bin` | Put first on `PATH`. Otherwise the 1.x script links `grok`, `agent` and `gork` into `/usr/local/bin` |
| `entry` | `grok` | The one file kept in `<store>/grok/<version>/` |

`GROK_CHANNEL=stable` names the feed inside each script, not the channel above; both scripts know `stable` and `alpha`.

**The offer.** `RuntimeNewerChannel.switchArgv` becomes `readonly string[] | null`, and GraphQL's `switchCommand` becomes nullable. It is null on node installs: AutoByteus does the switch itself and there is no command to copy.

Session effect: `prompt_completed` gets `failure: string | null`, the agent's text when the prompt failed.

Example store after a Switch from 1.0.116 to 2.0.26 on an image with 2.0.25:

```text
agent-runtimes/state.json   {"runtimes":{"grok":{"active":{"source":"store","version":"2.0.26"}}}}
agent-runtimes/grok/2.0.26/grok
agent-runtimes/grok/1.0.116/grok      (not recorded; deleted at the next start or update)
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002 | Update on 1.x | active 1.0.112, no `[unified]` -> `stable` | active 1.0.116 | Yes |
| UC-009 | Check on 1.x | no `[unified]` -> `stable`; unified's newest 2.0.25 | nothing; the row offers 2.0.25 | Yes |
| UC-009 | Switch | active 1.0.116 | active 2.0.25 | Yes |
| UC-009 | Switch to a version that failed before | skipped 2.0.25 | active 2.0.25, skip cleared | Yes |
| UC-003 | State of a released version | active 2.1.340, previous 2.1.346, skipped 2.1.346 `wentBack` | active 2.1.340 only; 2.1.346 is offered as an update | Yes |
| UC-004 | New image over a volume of an older AutoByteus | active 1.x names a copy without the program `grok`, image 2.0.25 | active image; the old folder is pruned | Yes, by the existing rule for a missing copy |
| UC-004 | New image over a copy this version installed | active store 2.0.25, image 2.0.27 | active image; the folder 2.0.25 goes at the next start | Yes |

## Persisted Data / State Transition Decision

- Subject: the Grok copies in `<data>/agent-runtimes/grok/<version>/`, at most two per node, and `state.json`.
- Decision: no migration and no code for old data.
- Grok copies installed from npm: `Discard`, decided by the user (DEC-012). The store already treats a copy whose program is not at `entry` as missing: `open` runs the image's Grok at once, `reconcileCommand` drops the reference, and `prune` removes the folder. Nothing names npm. What is lost is a program; sign-in, settings and conversations are in `/root` and stay.
- `state.json`: no migration; what the reader does with old fields is in the Data Contract. The user gave up the kept versions (DEC-013).
- An older server that meets a new-style copy treats it as missing in the same way.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | image build | `/usr/local/bin/grok` | `Dockerfile.monorepo` |
| DS-002 | Primary | UC-002, UC-003, UC-004, UC-009 | update pass, Update, Switch, server start | launcher `bin/grok` | `AgentRuntimeNodeInstalls` |
| DS-005 | Primary | UC-008, UC-009 | the runtime's check | the row's channel and Switch | `AgentRuntimeStatusService`, by the installer's reading |
| DS-003 | Return-Event | UC-006 | Grok's `turn_completed` | turn end event | `AcpAgentSession` |
| DS-004 | Return-Event | UC-007 | Grok's compaction frame | `COMPACTION_STATUS` | `AcpAgentSession` with its converter |

## Spine Narratives (Mandatory)

**DS-001.** This is the unified channel's installer, so a new node starts on the latest and offers no Switch. In the existing CLI layer, download `https://x.ai/cli/unified/install.sh` to the scratch folder, check that it starts with `#!`, and run it with a scratch home. Install the real program behind `.grok/bin/agent-host` as `/usr/local/bin/grok`. The existing final checks stay: native ELF file, `command -v grok`, version in an empty home. The npm install and the check of npm's path go.

```dockerfile
  && curl -fsSL https://x.ai/cli/unified/install.sh -o "${cli_scratch}/grok-install.sh" \
  && test "$(head -c 2 "${cli_scratch}/grok-install.sh")" = '#!' \
  && mkdir -p "${cli_scratch}/grok-home/tmp" \
  && HOME="${cli_scratch}/grok-home" GROK_HOME="${cli_scratch}/grok-home/.grok" TMPDIR="${cli_scratch}/grok-home/tmp" \
     bash "${cli_scratch}/grok-install.sh" \
  && install -m 0755 "$(readlink -f "${cli_scratch}/grok-home/.grok/bin/agent-host")" /usr/local/bin/grok \
```

The layer is part of the image's system part: `system-level.json` gets level 4 and the hash that `check-system-level.mjs` prints (DEC-004).

**DS-005, the check.** `AgentRuntimeStatusService` asks its installer for the newest version, as today.
- User installs: the Grok strategy asks `grok update --check --json`, which names the channel, then calls `readNewerGrokChannel` and adds the command `grok update --channel unified`.
- Node installs: read the active copy's `--version` text through the launcher, get the channel with `source.channelOf`, read that channel's newest version, then call `source.readNewerChannel`. The offer's `switchArgv` is null. A program that gives no readable version fails the check ("Check failed").
- Sources without channels return `null` for both, as today.

The status service, GraphQL and the row then do for a node what they do for a Mac: "Up to date on the stable channel", "Version 2.0.25 is on the unified channel", the Switch, its refusal while agents run and its result. Automatic updates and notifications read only `latestVersion`, which is the installed channel's, so they never change the channel.

**DS-002, the change.** One private `installVersion(entry, strategy, version, channel, control)` serves three callers:

| Caller | Channel | A skipped version |
| --- | --- | --- |
| `startUpdate` | the active copy's, read again in the queue; also for its re-read of the newest version | Refused, as today |
| `startInstall` (Grok is missing) | `source.firstChannel` | Refused, as today |
| `startSwitchChannel` | the offer's | Allowed: the user asked for exactly this version |

The skip check therefore moves from `installVersion` to the first two. After a success, `installVersion` keeps an older skip only when the skipped version is newer than the new copy (`<` instead of `<=`), so a version in use is never marked as skipped.

In its first step the package installer runs `bash <staging>.install.sh <version>` with the channel's script, `HOME=<staging>/.home`, `TMPDIR=<staging>/.home/.tmp`, the source's `environment(home)`, and `<home>/<binDir>` first on `PATH`. It creates the temporary folder first.

On exit 0 the installer moves the real file behind the channel's program to `<staging>/<entry>` and removes `<staging>/.home`. If the program is missing or lies outside `.home`, the install fails. If the script fails, times out or is cancelled, the owner removes the staging folder. The start check requires exactly the requested version, as for npm; only Antigravity's `script` source accepts a newer one.

**DS-002, server start (UC-004).** `reconcileCommand` has one rule for all five agent runtimes: the image's copy when it is newer than the store copy in use, or when no store copy is usable; else the store copy. It asks nothing about skips: an image copy that prints its version does start here. A skip that is not newer than the copy in use is cleared. If the image's copy is in use and its version can't be read this time, the reference stays, so the launcher keeps running it.

**DS-002, the old copy (REQ-013).** `switchTo` records only the copy in use. The replaced folder is not deleted at that moment, because an agent can have started from it during the download, and Codex and DeepSeek Harness load more files from their folder while they run. `prune` runs
- at the start of `installVersion`: updates and switches are refused while agents of that runtime run, so nothing runs from an older folder then;
- in `reconcileCommand` at server start. There it also spares the store copy that `open` had started with, in case the image's copy has just replaced it; that one goes at the start after.

So at most one unused copy per runtime lies on the disk, as today. No state, row or API names it.

**DS-002, the private Node (REQ-013).** A replaced copy of Codex or DeepSeek Harness runs on the private Node, and `dsh` starts it again for each shell command. So the Node goes only together with that copy:
- `applyNodePin` installs the pinned Node when a store copy of a `node` runtime is in use. It looks at `active` only.
- It removes Nodes that are not needed only when no unused copy of a `node` runtime is left in the store. If one was spared at this start, all Nodes stay until the next start. This also holds when a new server brings another pinned Node: the old copy keeps the old one.
- The store's folders say this. Nothing new is stored.

**UC-003, the removal.** Everything in this list goes, without a replacement: `startUsePrevious` in the installer interface, both installers and the status service; the operation `usePrevious`; `previousVersion`; `RuntimeCopies` (the port keeps one method for the skipped version); the error `AGENT_RUNTIME_NO_PREVIOUS_VERSION`; the GraphQL mutation, operation kind and fields; the rule C-11 for a version the owner left, in `listUpdateStates`; the row's button, states, messages and texts in both languages, also in the page's description; the glossary's "Previous version".
A new app asks a node for fewer fields, so it works with older nodes. An older app asks a new node for removed fields, and its Agent Runtimes page for that node fails until the app is updated. App and nodes are updated together, as for #882; the release note says so.

**DS-002, stopping an install (REQ-010).** `RuntimeProcessOperation` stays the one owner of stopping. It gets an option `processGroup: true`. With it the process is started as the leader of its own group (`detached`), and `stop()` sends SIGTERM, and SIGKILL after 3 s, to the group, with `signalProcessGroups` of `src/utils/process-tree.ts`. All children then close the output, so `finished` settles.
- The package installer sets it for every node install: npm, Antigravity's script and Grok's.
- User installs' update commands and sign-ins do not set it and stay as they are. A sign-in may have opened the user's browser as its child, and stopping it must not close that browser.
- Node installs exist only in AutoByteus's Linux images. On Windows, which has no process groups, the option does nothing and the child alone is stopped, as today.
- Server close already cancels running operations, and its final sweep already covers groups led by the server's children (`server-process-tree-sweep.ts`).

`describe` reports a time-out before any output: "<installer> timed out." Otherwise the row would show the script's last line, "Installing Grok 2.0.25...".

**DS-003.** `interpretGrokTurnCompleted` returns `failure` when `stop_reason` is `error`: `describeAcpError(new RequestError(error.code, error.message, error.data))`, so the text is the same as for a failed message. If there is no usable `error`, it uses `agent_result`, then "Grok gave no reason."

`AcpTurnPrompts.promptEnded` returns true when it ended the agent's own running prompt. In `onPromptCompleted`, a failure of such a prompt sets `turnFailure ??= () => failTurn("ACP_PROMPT_FAILED", failure)`, and `settle` runs as before. This is the path a failed message uses, so DEC-005 follows: a waiting message is answered first, then the turn ends as failed. A client message's own failure is not taken from this signal, because its rejected `session/prompt` reports it already; otherwise it would be decided twice.

The existing listeners of a terminal turn error then also work for these turns, for example reading the usage limits after an error (`LateUsageLimitClassification`).

**DS-004.** The profile gets an optional `isCompactCommand(text)`. Grok's is true for `/compact` alone or followed by white space. `AcpTurnPrompts.messageSent` takes this fact for the message, and the running prompt carries it from the moment it starts. `AcpAgentSession` passes "the running prompt is a compact command" to `converter.compaction`. The trigger is decided at the start and kept with the open compaction, so its end, a stop or a failure say the same. A completion, stop or failure without a start (Grok 1.x) asks the running prompt too; without a running prompt it stays manual. Agents without the hook keep today's result. The Grok payload builder uses the given trigger for the start, too.

The frame's `reason` and `no_estimate` are not used: they describe the size estimate, not who asked, and Grok could send them for an automatic compaction after an overflow.

## Ownership Map

| Owner | Owns |
| --- | --- |
| `grok-release-channels.ts` | Grok's channels, their addresses, and the one rule for the offer |
| `agent-runtime-install-catalog.ts` | Each runtime's install facts, as data |
| `runtime-newest-version.ts` | Reading a source's installed channel, newest version and offer |
| `RuntimeProcessOperation` | Starting and stopping one vendor process, with its group when asked |
| `runtime-package-install.ts` | Running one installer into staging and leaving only the copy there |
| `AgentRuntimeNodeInstalls` | Versions, checks, switching, the store |
| `grok-build-prompt-signals.ts`, Grok profile | Reading Grok's frames and commands |
| `AcpAgentSession`, `AcpTurnPrompts` | When a turn ends and how |

## Existing Capability / Subsystem Reuse Check

| Need | Existing Holder | Decision |
| --- | --- | --- |
| Download and run a vendor script | `runtime-package-install.ts`, script branch | Extend; share the download step |
| Failure text | `describeAcpError` | Reuse |
| Failed turn | `converter.failTurn`, `turnFailure` | Reuse |
| Channel and Switch on the row, the mutation, the refusals | #882's `NewestVersionReading`, `startSwitchChannel`, `AgentRuntimeRow.vue` | Reuse unchanged |
| Stop a process group | `src/utils/process-tree.ts` `signalProcessGroups` | Reuse |

## Ownership Overlap Check (Mandatory)

| Item | Owners | Verdict |
| --- | --- | --- |
| The channel rule and feed addresses | Grok strategy (user installs) and node installs | One owner: `src/runtime-management/grok/grok-release-channels.ts`; both use it |
| Installing Grok in the image and on the node | Dockerfile and catalog | Separate owners, as for the other runtimes: a build has no server code. A unit test compares the script address in both, as the dsh test does for the Node pin |

## Dependency Rules

- The ACP layer stays free of Grok names (`acp-layer-neutrality.test.ts`).
- `agent-runtime-node-installs.ts` and `runtime-package-install.ts` contain no check for a command name or a channel name.
- `grok-release-channels.ts` imports only `runtime-version.ts`; the caller passes the function that fetches text.

## Interface Boundary Check

| Interface | Change | Singular And Explicit? |
| --- | --- | --- |
| `RuntimeInstallSource` | new kind `homeScript` | Yes |
| `PackageInstallRequest` | `channel: string \| null` | Yes |
| `RuntimeProcessOperation` options | `processGroup?: boolean` | Yes |
| `RuntimeNewerChannel.switchArgv`, GraphQL `switchCommand` | nullable: null means AutoByteus switches itself | Yes |
| `AcpSessionEffect` `prompt_completed` | `failure: string \| null` | Yes |
| `AcpAgentSessionProfile` | `isCompactCommand?(text: string): boolean` | Yes |
| `AcpTurnPrompts.messageSent` | takes `{ compactCommand: boolean }` | Yes |

## Target Subsystem / Folder / File Mapping

| Path (`autobyteus-server-ts/` unless noted) | Change | Responsibility |
| --- | --- | --- |
| `src/runtime-management/grok/grok-release-channels.ts` | Add | Grok's channels, their addresses, `grokChannelOf`, `readNewerGrokChannel` |
| `src/runtime-management/agent-runtime-installs/runtime-newest-version.ts` | Add | The newest version, channel and offer per source kind (`readNewest` moves here) |
| `src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.ts` | Modify | Grok's new entry; `homeScript`; `installEnvironment` removed |
| `src/runtime-management/agent-runtime-installs/runtime-package-install.ts` | Modify | The `homeScript` install; the process group; the time-out text; Grok's leftovers in the npm branch removed |
| `src/runtime-management/agent-runtimes/runtime-process-operation.ts` | Modify | `processGroup` |
| `src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts` | Modify | The Switch; the skip check at its callers; one copy in use; when folders are pruned; `startUsePrevious` removed |
| `src/runtime-management/agent-runtime-installs/node-installs-state.ts` | Modify | Only `active` and `skipped` |
| `src/runtime-management/agent-runtimes/user-installs.ts` | Modify | A null command throws; `startUsePrevious` removed |
| `src/runtime-management/agent-runtimes/agent-runtime-installer.ts`, `agent-runtime-status-service.ts`, `src/api/graphql/types/agent-runtimes.ts` | Modify | UC-003 removed. The service has 515 lines and gets shorter |
| `autobyteus-web`: `AgentRuntimeRow.vue`, `AgentRuntimesManager.vue`, `agentRuntimesPresentation.ts`, `composables/settings/useAgentRuntimes.ts`, `types/agentRuntimes.ts`, the query and mutation files, `generated/graphql.ts`, `demo/graphql/unreachable-operations.json`, `localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` | Modify | UC-003 removed |
| `docs/modules/update_notifications.md` | Modify | The paragraph on "Use previous version" goes |
| Tests: container NI-03 goes, NI-02, NI-06, NI-07, NI-08 without returning; `grok-node-channels.test.ts`: "retains npm copies", "uses a kept copy for Switch", A, B and both C go; the unit, resolver, component and notification tests lose their cases for going back; `agent-runtime-rollback-notifications.test.ts` keeps only the version that did not start | Modify | UC-003 removed; no fixture has the old npm layout |
| `tests/e2e/helpers/agent-runtimes-e2e-harness.ts` | Modify | The nullable command |
| `src/runtime-management/agent-runtimes/strategies/grok-agent-runtime-strategy.ts` | Modify | Use the shared rule; `newerUnified` removed |
| `src/runtime-management/agent-runtimes/agent-runtime-types.ts`, `src/api/graphql/types/agent-runtimes.ts`, `autobyteus-web/types/agentRuntimes.ts`, `autobyteus-web/generated/graphql.ts` | Modify | The nullable command |
| `src/agent-execution/backends/grok/grok-build-prompt-signals.ts`, `grok-build-session-profile.ts`, `grok-build-compaction-status-payload.ts` | Modify | The failure text; `/compact`; the start's trigger |
| `src/agent-execution/backends/acp/acp-agent-session-profile.ts`, `session/acp-agent-session.ts`, `session/acp-turn-prompts.ts`, `events/acp-session-update-converter.ts` | Modify | DS-003 and DS-004. `acp-agent-session.ts` has 478 lines; keep it below 500 |
| `docker/Dockerfile.monorepo`, `docker/system-level.json` | Modify | DS-001 |
| `scripts/tests/test_server_docker_cli_latest_defaults.py`, `scripts/tests/server_docker_cli_smoke.py` (repository root) | Modify | Expect xAI's script and `/usr/local/bin/grok` |
| `autobyteus-web/localization/messages/{en,zh-CN}/updateNotifications.ts` | Modify | `runtimesNode` also names xAI (Grok) |
| `docker/README.md`, `docs/modules/agent_runtimes.md`, `GLOSSARY.md`, `autobyteus-web/docs/settings.md` | Modify | Grok's source, sizes (292 MB per copy, about 700 MB while installing, 375 MB runtime in `/root/.grok`), channel and Switch on nodes, level 4 |
| `docs/modules/grok_build_runtime.md` ("Context compaction", "Turns Grok starts itself"), `docs/modules/agent_memory.md` (Grok compaction) | Modify | The trigger follows the message; 2.x sends a start for `/compact` too; an own prompt's failed end |
| Comments in `acp-session-update-converter.ts` (`compaction`) and `grok-build-compaction-status-payload.ts` | Modify | The same rule |
| `TESTING.md` (Docker server nodes, Computers), `tests/support/docker-node-system-level.ts` (new), and the container suites `agent-runtime-node-installs-container`, `running-runs-docker-node`, `github-private-repository-docker-node`, `codex-login-token-relay-docker` | Add, Modify | Running this worktree's package on an older image, see Guidance |

No new folder. `grok-release-channels.ts` sits beside the other Grok runtime files.

## Legacy Removal Policy And Plan (Mandatory)

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| The npm source and the npm engine range of Grok | Not used any more | `homeScript` |
| `installEnvironment` | Only Grok's npm install used it | - |
| `newerUnified` in the Grok strategy; the `startSwitchChannel(): never` of node installs | One shared rule | `readNewerGrokChannel`; the node's Switch |
| `GROK_HOME` and `.grok-home` in the npm branch | The same | The source's environment |
| `npm install -g @xai-official/grok` and the check of npm's path in the Dockerfile | The same | DS-001 |
| The slow Grok npm download in container test NI-02 | Grok no longer comes from npm | Slow down Claude Code's npm download; Grok and Antigravity finish meanwhile |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Reason |
| --- | --- | --- |
| Keep npm as a fallback source for Grok | Rejected | It would install an older product line without saying so |
| The channel in `state.json` | Rejected | The program names it; a stored copy could disagree |
| Clearing or reading Grok's `version.json` | Rejected | It is Grok's own file |
| `grok update --channel unified` inside a node | Rejected | Grok refuses it for npm copies and when signed out, and the launcher would still run the old copy (rows 2 to 4) |
| Hiding the button "Use previous version" but keeping its code | Rejected | DEC-013: "completely" |
| Deleting the old copy right after an update | Rejected | It can break an agent that started during the download (DEC-014) |
| A second program path for copies installed from npm (`earlierEntry`, in SR-001 to SR-004) | Rejected, removed | DEC-012: the code assumes the correct installation |

## Change / Refactor Sequence

1. The shared channel file and the strategy; then the process group; then catalog, package installer and node installs, each with unit tests; then the nullable command.
2. Dockerfile, system level and the image tests.
3. DS-003 and DS-004, with unit tests and the real-version suite.
4. Texts and documentation.

## Key Tradeoffs

- **Two installers on nodes, not one:** a node on 1.x could be left without 1.x updates, and only the unified script would be needed. But then the row would follow another rule than on a Mac. The second script is one row of data and goes with 1.x (FU-002).
- **Version shown by xAI as stable:** new images run a newer Grok than xAI's `stable`. The user decided this. The start check and skipping keep out a version that does not start. A version that starts but works badly stays until the next one (DEC-013).
- **System level 4:** existing containers need the new image before they get newer servers. The alternative, keeping npm's Grok 1.x in the image, is against REQ-001.

## Risks

- RK-001: a signed-in turn on a node was not run. The delivery report must say so.
- RK-002: disk growth, FU-001.
- An installed 2.x build can disappear from xAI's feed between the check and the update. The update then fails with the installer's text, and the re-check that follows finds the newer version.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-004, a volume of an older AutoByteus with an npm copy gets a new image | Pass | The copy counts as missing; the image's 2.x runs from the first moment |
| UC-002, node on 1.x, automatic updates on | Pass | Goes to 1.0.116 and stays on stable |
| UC-002, a download hangs until the time limit, or the server closes | Fixed (AR-001) | The process group ends at once; staging is removed; the row says it timed out |
| UC-002, the row's version is older than the active copy, because a new image was adopted meanwhile | Pass | `startUpdate` reads the active copy's channel and its newest version again |
| UC-009, the offered version does not start | Pass | Undone, skipped for updates and for the image; the row still offers Switch, so the user can try again |
| UC-009, the server restarts after a Switch | Pass | State and launcher name the store copy; an image with the same version changes nothing |
| UC-009, unified feed not readable | Pass | The row names its own channel and offers nothing, as on a Mac |
| UC-002, `GROK_HOME` set on the node | Fixed | The installer would write into the user's home. The source now always sets it |
| UC-003, then restart, then the next check | Pass | 1.x stays in use. The node stays on stable and offers unified |
| UC-004, image and store have the same version | Pass | Existing rule |
| UC-002, an agent starts while the update downloads | Fixed | Its folder stays until the next start or update (row 21) |
| UC-004, a new image replaces a DeepSeek Harness copy while an agent already runs from it (AR-009) | Fixed | The copy and its Node stay for this start and go at the next; also with a new pinned Node (row 21) |
| UC-003, a released state with `previous` and `wentBack` | Pass | Ignored and dropped; the version is offered again |
| UC-004, the image's Grok can't be read at one start | Fixed | The reference stays and the launcher keeps running it (row 21) |
| UC-009, 1.x with an old `version.json` (AR-005) | Fixed | `[alpha]` counts as stable, so check, update and Switch work |
| Temporary computer | Pass | Uses the image copy; installs nothing |
| UC-006, nothing waits | Pass | Failed with the reason |
| UC-006, a message waits | Pass | Answered, then failed (DEC-005) |
| UC-006, the user stops the turn | Pass | Grok reports `cancelled`: interrupted, as today |
| UC-006, the next own prompt fails before its turn opened | Pass | No turn was shown for it, so none is shown as completed |
| UC-007, `/compact` joined to a turn Grok started | Pass | The running prompt carries the fact, not the turn |
| UC-008 | Pass | The same rule, moved; the command is still shown in a remote window |

## Guidance For Implementation

- **Unit tests:** the cases of `evidence/no-previous-version-prototype.txt`; a released `state.json` with `previous` and `wentBack`; the installer's environment, its result (only `grok` in the folder) and its failures (exit 1, cancelled, program missing); newest version, channel and offer for `[unified]`, `[stable]`, `[alpha]`, no tag and an unreadable version; the Switch (new version, version that failed before, running agents); updates never leave the channel; a script that leaves a background child holding the output, stopped and timed out; an own prompt that fails alone, and with a message waiting; the trigger for typed, joined, stopped and automatic compactions.
- **Texts for users and docs:** in `docs/modules/agent_runtimes.md`, the sentence that the shim still runs 1.x store copies in their npm layout goes. The release note's "What you need to do" says: recreate each existing Docker container once with the new image to get the newest Grok; the Grok sign-in stays and the old Grok is gone; update the app and the nodes together, because an older app can't show the Agent Runtimes page of a new node. Under the changes: "Use previous version" is removed.
- **Real Grok, no account:** add an own prompt that fails (HTTP 400) and the trigger of `/compact` to `grok-build-real-versions.e2e.test.ts` for 1.x and 2.x. `tests/support/grok-local-model.ts` needs a step that answers with an error.
- **Container test, on `:beta` with a level file:** this branch's package needs level 4 and `:beta` provides 3, so the image's starter refuses it. Mount a one-line file with `4` read-only over `/opt/autobyteus/system-level`. This stands for a node of the new image whose user has Grok 1.x: `:beta` brings Grok 1.0.106 from npm. Put a `version.json` with an older `stable_version` into the node's `/root/.grok` first, so that 1.x prints `[alpha]`. NI-02 updates Grok to the newest 1.x (stable). Then: the offer, the Switch to 2.x, one file in the version folder, unchanged files in `/root/.grok`, a restart: the unified version must still run. Run a Grok agent through the launcher with the stand-in model. `probes/managed-copies.sh` shows the setup.
- **On an image built from this branch, once:** AC-001, "Up to date on the unified channel" without Switch, and AC-006: recreate a container of the previous image with its volumes. The row must settle on the image's version and channel without another click (APIF-001). No fixture with the old npm layout stays in the repository.
- **Other container suites:** a small helper `tests/support/docker-node-system-level.ts` reads the level from `docker/system-level.json` and returns the mount argument; the four suites use it. For computers, the test image that takes this worktree's server package also takes the level file. `TESTING.md` says so, and that the mount is allowed only when what is tested does not depend on the changed system part; otherwise build the image. Once an image with the level is published, the mount changes nothing.
- Before the merge, `RELEASE.md` requires the Server Docker Release's `build_only` run for changes under `docker/`. It publishes nothing. It is not the beta. The beta (UC-010) follows after the merge and changes nothing in this design.
- Never touch the containers `autobyteus-server-0`, `-1` and `-2`, and never read `~/.grok/auth.json` or the shell's `GROK_API_KEY`. Run Grok under `env -i` with a throwaway home.
