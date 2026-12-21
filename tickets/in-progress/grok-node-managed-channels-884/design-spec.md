# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-004`
- Approved requirements: [requirements-doc.md](requirements-doc.md) at SR-004. DEC-001 to DEC-003, DEC-007 and DEC-010 by the user, the rest by the Solution Designer within the direction.
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-20/21): `references/design-principles.md`, root `DESIGN.md`, `autobyteus-server-ts/docker/README.md`
- Conflicts with project principles: none

## Current-State Read

`AgentRuntimeNodeInstalls` owns the node's store `<data>/agent-runtimes/`: it reads the newest version, installs into staging, checks, switches the launcher script, rolls back and keeps one previous copy. The catalog says where each runtime comes from. Grok's source there is npm, and the image's Dockerfile also uses npm. npm has only Grok 1.x, and Grok refuses to change the channel of an npm install. So the reason a node can't reach 2.x is one wrong install source, in two places. A second fault is that the node never reads which channel its Grok belongs to: it returns `channel: null`, and its `startSwitchChannel` throws. The rule "offer the unified channel when it is newer" lives inside the Grok strategy's user-install command, so a node can't use it. The safeguards of the node store are right, except one: at every start the node takes a newer image copy unless its version is the one skipped version. When another version takes that place, a plain restart takes the image's copy again (AR-004). With a 2.x image that would change the channel.

`RuntimeProcessOperation` stops only the process it started. xAI's script starts eight parallel downloads without a time limit, so stopping the script alone does not end them (review finding AR-001).

`AcpAgentSession` ends a turn from the agent's prompt signals. The signal `prompt_completed` carries only the stop reason, so an own prompt's failure text is lost, and only `cancelled` is treated apart. The converter decides a compaction's trigger from "was there a start frame", which 2.x also sends for a typed `/compact`.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. About 18 production files in small, known areas: runtime installs, the Docker image and its checks, and ACP/Grok turn ends.
- Architectural risk: `High`.
- Rationale: it changes what every new Docker image and every self-updating node runs, raises the image's system level, and changes how kept copies in existing data volumes are found. A mistake would show up on nodes that update by themselves.
- Escalation trigger: `state.json` needs a field beyond `seenImage`; `grok --version` does not name the channel on a node; the installer writes outside its own home on a real node; `/compact` or a failure can't be recognised as described on either Grok line.

## Architecture Investigation Evidence

The evidence is in [investigation-notes.md](investigation-notes.md#runtime-probe-or-reproduction-findings); rows are cited here as "row N".

| Evidence | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- |
| Rows 5, 6, 7: the 2.x installer in a separate home, exact version, both architectures | The new install source; keep one file | none |
| Row 8: that one file runs agents with a tool in a home used by 1.x | The node's copy needs no Grok configuration | A signed-in turn on a node (RK-001) |
| Rows 14, 15, 18: only 2.x prints `[unified]`; 1.x prints no tag, `[stable]` or `[alpha]`, from its own cache; both installers stay inside their home | The channel is read from the installed Grok by one test, `[unified]` or not; one install method for both channels | none |
| Row 19: the reviewer's two restart cases and the prototype | `seenImage` | none |
| Row 16 and the reviewer's check: a signal to the process group ends the script and all downloads | How an install is stopped | none |
| Row 9: the `error` field of `turn_completed` | The failure text of an own prompt | none |
| Row 10: 2.x compaction frames | The trigger comes from the message, not from the frame | none |
| Persisted facts: existing copies' program path | `earlierEntry` | none |

## Intended Change

1. Grok's install source becomes xAI's own installers: unified in the image, and the installed channel's on a node.
2. One rule for channels, used by node installs and by user installs: the installed Grok's channel gives the row's text and its updates, and a newer unified version gives the Switch.
   A new image is taken once; a restart changes nothing.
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
| UC-003 | Changed | `startUsePrevious` -> launcher of the kept copy | the same; the program is found in both folder layouts | DS-002 |
| UC-004 | Changed | `open` / `reconcile`: a newer image copy is taken at every start unless skipped | the same, but only when the image's version differs from `seenImage`; it can go from 1.x to 2.x (DEC-002) | DS-002 |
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

**`state.json`** gets one optional field per command:

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `seenImage` | The version of the image's copy that this store has already looked at | `reconcileCommand` only, at each start, when it could read the image's version | `reconcileCommand`: the image is new when its version differs |

- Absent: no image was looked at. The image's copy counts as new, as today, so a recreated existing node gets 2.x.
- `switchTo` carries the current value on, so no update, Switch or return can drop it.
- An image whose version can't be read leaves the value as it is. The next start tries again.
- An older server ignores the field and drops it at its next write. That is the absent case.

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
| `earlierEntry` | `node_modules/@xai-official/grok/bin/grok-native` | Where copies installed before this change have it |

`GROK_CHANNEL=stable` names the feed inside each script, not the channel above; both scripts know `stable` and `alpha`.

**The offer.** `RuntimeNewerChannel.switchArgv` becomes `readonly string[] | null`, and GraphQL's `switchCommand` becomes nullable. It is null on node installs: AutoByteus does the switch itself and there is no command to copy.

Session effect: `prompt_completed` gets `failure: string | null`, the agent's text when the prompt failed.

Example store of a node whose 1.x copy came from npm, after a new image and then Switch or an update to a later 2.x:

```text
agent-runtimes/state.json   {"runtimes":{"grok":{"active":{"source":"store","version":"2.0.26"},"previous":{"source":"store","version":"1.0.116"},"seenImage":"2.0.25"}}}
agent-runtimes/grok/2.0.26/grok
agent-runtimes/grok/1.0.116/node_modules/@xai-official/grok/bin/grok-native
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002 | Update on 1.x | active 1.0.112 (`earlierEntry`), no `[unified]` -> `stable` | active 1.0.116 (`entry`), previous 1.0.112 | Yes |
| UC-009 | Check on 1.x | no `[unified]` -> `stable`; unified's newest 2.0.25 | nothing; the row offers 2.0.25 | Yes |
| UC-009 | Switch, no kept 2.x | active 1.0.116 | active 2.0.25, previous 1.0.116 | Yes |
| UC-009 | Switch to the version the user went back from | active 1.0.116, previous 2.0.25, skipped 2.0.25 | active 2.0.25 without a download, previous 1.0.116 | Yes |
| UC-009 | The same after a stable update replaced the kept 2.0.25 | skipped 2.0.25 | active 2.0.25, skip cleared | Yes |
| UC-003 | Go back, restart, next check | previous 1.x (`earlierEntry`) | active 1.x, skipped 2.0.25; the check stays on stable | Yes |
| UC-004 | New image over an npm store copy, state of an older server | active 1.x, no `seenImage`, image 2.0.25 | active image, previous 1.x, `seenImage` 2.0.25 | Yes |
| UC-004 | Restart after going back from the image's 2.0.25, Switch to 2.0.26 and going back again | active 1.x, skipped 2.0.26, `seenImage` 2.0.25, image 2.0.25 | unchanged | Yes |
| UC-004 | Restart after going back, a stable update, and going back again | active 1.0.117, skipped 1.0.118, `seenImage` 2.0.25 | unchanged | Yes |
| UC-004 | After that, a new image with 2.0.27 | `seenImage` 2.0.25, image 2.0.27 | active image, previous 1.x, `seenImage` 2.0.27 | Yes |
| UC-004 | New image after going back from the same 2.x | skipped = the image's version | unchanged, 1.x stays | Yes |

## Persisted Data / State Transition Decision

- Subject: the Grok copies in `<data>/agent-runtimes/grok/<version>/`, at most two per node, and `state.json`.
- Decision: `Directly Usable — No Migration`.
- Rationale: an old copy is a complete program that still runs. Only its path inside the folder differs, and one catalog field says so. Without it, the first start of the new server would treat the copy in use as missing, delete it, and "Use previous version" would lose its target. Moving files at start would do the same with more risk. The field goes with 1.x support (FU-002).
- `state.json`: the reader is tolerant and a missing `seenImage` has a true meaning, so files of older servers work as they are.
- An older server that meets a new-style copy treats it as missing and goes back to the previous or the image copy. That code exists and needs no change.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | image build | `/usr/local/bin/grok` | `Dockerfile.monorepo` |
| DS-002 | Primary | UC-002, UC-003, UC-004, UC-009 | update pass, Update, Switch, Use previous version, server start | launcher `bin/grok` | `AgentRuntimeNodeInstalls` |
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

The skip check therefore moves from `installVersion` to the first two. After a success, `installVersion` keeps an older skip only when the skipped version is newer than the new copy (`<` instead of `<=`), so a version in use is never marked as skipped. If the offered version is the kept previous copy, `startSwitchChannel` returns `startUsePrevious`: the copy is there already.

In its first step the package installer runs `bash <staging>.install.sh <version>` with the channel's script, `HOME=<staging>/.home`, `TMPDIR=<staging>/.home/.tmp`, the source's `environment(home)`, and `<home>/<binDir>` first on `PATH`. It creates the temporary folder first.

On exit 0 the installer moves the real file behind the channel's program to `<staging>/<entry>` and removes `<staging>/.home`. If the program is missing or lies outside `.home`, the install fails. If the script fails, times out or is cancelled, the owner removes the staging folder. The start check requires exactly the requested version, as for npm; only Antigravity's `script` source accepts a newer one.

**DS-002, server start (UC-004).** `reconcileCommand` takes the image's copy over the store's active copy when it is newer, its version differs from `seenImage` and is not skipped. It then writes the image's version as `seenImage`. The skip check stays: the user can have gone back from a version that a later image brings. The rule has no check for a command, so it holds for all five agent runtimes. For the others it means the same: what the user went back to survives a restart.

**DS-002, stopping an install (REQ-010).** `RuntimeProcessOperation` stays the one owner of stopping. It gets an option `processGroup: true`. With it the process is started as the leader of its own group (`detached`), and `stop()` sends SIGTERM, and SIGKILL after 3 s, to the group, with `signalProcessGroups` of `src/utils/process-tree.ts`. All children then close the output, so `finished` settles.
- The package installer sets it for every node install: npm, Antigravity's script and Grok's.
- User installs' update commands and sign-ins do not set it and stay as they are. A sign-in may have opened the user's browser as its child, and stopping it must not close that browser.
- Node installs exist only in AutoByteus's Linux images. On Windows, which has no process groups, the option does nothing and the child alone is stopped, as today.
- Server close already cancels running operations, and its final sweep already covers groups led by the server's children (`server-process-tree-sweep.ts`).

`describe` reports a time-out before any output: "<installer> timed out." Otherwise the row would show the script's last line, "Installing Grok 2.0.25...".

One function answers "where is the program of this copy": `entry` if the file exists there, else `earlierEntry` if that exists, else `entry`. `copyExists` and `runArgv` both use it.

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
| `src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.ts` | Modify | Grok's new entry; `homeScript`; `earlierEntry`; `installEnvironment` removed |
| `src/runtime-management/agent-runtime-installs/runtime-package-install.ts` | Modify | The `homeScript` install; the process group; the time-out text; Grok's leftovers in the npm branch removed |
| `src/runtime-management/agent-runtimes/runtime-process-operation.ts` | Modify | `processGroup` |
| `src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts` | Modify | The Switch; the skip check at its callers; `seenImage` in `reconcileCommand` and `switchTo`; the program's place in a copy |
| `src/runtime-management/agent-runtime-installs/node-installs-state.ts` | Modify | `seenImage`, read tolerantly and written exactly |
| `src/runtime-management/agent-runtimes/user-installs.ts` | Modify | A null command throws |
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
| Treating every image up to the skipped version as skipped, instead of `seenImage` | Rejected | It misses the case with a stable update (row 19) |
| Clearing or reading Grok's `version.json` | Rejected | It is Grok's own file |
| `grok update --channel unified` inside a node | Rejected | Grok refuses it for npm copies and when signed out, and the launcher would still run the old copy (rows 2 to 4) |
| Hiding the Switch when "Use previous version" names the same version | Rejected | DEC-008 |
| `earlierEntry` | Kept, small | It is not an old behavior but the address of existing data that UC-003 needs (see the persisted-data decision) |

## Change / Refactor Sequence

1. The shared channel file and the strategy; then the process group; then catalog, package installer and node installs, each with unit tests; then the nullable command.
2. Dockerfile, system level and the image tests.
3. DS-003 and DS-004, with unit tests and the real-version suite.
4. Texts and documentation.

## Key Tradeoffs

- **Two installers on nodes, not one:** a node that went back to 1.x could be left without 1.x updates, and only the unified script would be needed. But then the row would follow another rule than on a Mac. The second script is one row of data and goes with 1.x (FU-002).
- **Version shown by xAI as stable:** new images run a newer Grok than xAI's `stable`. The user decided this. The start check, skipping and "Use previous version" limit the damage of a bad release.
- **System level 4:** existing containers need the new image before they get newer servers. The alternative, keeping npm's Grok 1.x in the image, is against REQ-001.

## Risks

- RK-001: a signed-in turn on a node was not run. The delivery report must say so.
- RK-002: disk growth, FU-001.
- An installed 2.x build can disappear from xAI's feed between the check and the update. The update then fails with the installer's text, and the re-check that follows finds the newer version.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-004, a node with an npm copy as active copy gets a new image | Fixed | With only a new `entry`, the first start removed the copy in use. `earlierEntry` added |
| UC-002, node on 1.x, automatic updates on | Pass | Goes to 1.0.116 and stays on stable |
| UC-002, a download hangs until the time limit, or the server closes | Fixed (AR-001) | The process group ends at once; staging is removed; the row says it timed out |
| UC-002, the row's version is older than the active copy, because a new image was adopted meanwhile | Pass | `startUpdate` reads the active copy's channel and its newest version again |
| UC-009, after going back from 2.0.25 | Pass | Switch and "Use previous version" both lead to the kept copy (DEC-008) |
| UC-009, the offered version does not start | Pass | Undone, skipped for updates and for the image; the row still offers Switch, so the user can try again |
| UC-009, the server restarts after a Switch | Pass | State and launcher name the store copy; an image with the same version changes nothing |
| UC-009, unified feed not readable | Pass | The row names its own channel and offers nothing, as on a Mac |
| UC-002, `GROK_HOME` set on the node | Fixed | The installer would write into the user's home. The source now always sets it |
| UC-003, then restart, then the next check | Pass | 1.x stays in use. The node stays on stable and offers unified |
| UC-004, image and store have the same version | Pass | Existing rule |
| UC-004, restart after going back twice (both cases of AR-004) | Fixed | `seenImage` added; run with the real class, row 19 |
| UC-004, the image's Grok can't be read at one start | Pass | `seenImage` stays; taken at the next start |
| UC-009, 1.x with an old `version.json` (AR-005) | Fixed | `[alpha]` counts as stable, so check, update and Switch work |
| Temporary computer | Pass | Uses the image copy; installs nothing |
| UC-006, nothing waits | Pass | Failed with the reason |
| UC-006, a message waits | Pass | Answered, then failed (DEC-005) |
| UC-006, the user stops the turn | Pass | Grok reports `cancelled`: interrupted, as today |
| UC-006, the next own prompt fails before its turn opened | Pass | No turn was shown for it, so none is shown as completed |
| UC-007, `/compact` joined to a turn Grok started | Pass | The running prompt carries the fact, not the turn |
| UC-008 | Pass | The same rule, moved; the command is still shown in a remote window |

## Guidance For Implementation

- **Unit tests:** the store with an old-layout copy as active and as previous copy (update, go back, reopen); the installer's environment, its result (only `grok` in the folder) and its failures (exit 1, cancelled, program missing); newest version, channel and offer for `[unified]`, `[stable]`, `[alpha]`, no tag and an unreadable version; both restart cases of AR-004, a state without `seenImage`, and a new image after them (`evidence/seen-image-prototype.txt` has them; 13 existing tests compare `state.json` exactly and need the field); the Switch (new version, kept version, version gone back from, version that failed before, running agents); updates never leave the channel; a script that leaves a background child holding the output, stopped and timed out; an own prompt that fails alone, and with a message waiting; the trigger for typed, joined, stopped and automatic compactions.
- **Real Grok, no account:** add an own prompt that fails (HTTP 400) and the trigger of `/compact` to `grok-build-real-versions.e2e.test.ts` for 1.x and 2.x. `tests/support/grok-local-model.ts` needs a step that answers with an error.
- **Container test, on `:beta` with a level file:** this branch's package needs level 4 and `:beta` provides 3, so the image's starter refuses it. Mount a one-line file with `4` read-only over `/opt/autobyteus/system-level`. This stands for a node of the new image whose user has Grok 1.x: `:beta` brings Grok 1.0.106 from npm. Put a `version.json` with an older `stable_version` into the node's `/root/.grok` first, so that 1.x prints `[alpha]`. NI-02 updates Grok to the newest 1.x (stable). Then: the offer, the Switch to 2.x, one file in the version folder, unchanged files in `/root/.grok`, "Use previous version", a restart, and Switch again. Run a Grok agent through the launcher with the stand-in model. `probes/managed-copies.sh` shows the setup.
- **On an image built from this branch, once:** AC-001, "Up to date on the unified channel" without Switch, and UC-004 with a store that holds an npm copy as the active copy. This is the path of existing users. Then go back to 1.x, update or switch, go back again and restart: 1.x must still run. `:beta` can't show this, because its image has 1.x. If no newer 2.x is published for the Switch, use a store copy of an older 1.x with a stable update.
- **Other container suites:** a small helper `tests/support/docker-node-system-level.ts` reads the level from `docker/system-level.json` and returns the mount argument; the four suites use it. For computers, the test image that takes this worktree's server package also takes the level file. `TESTING.md` says so, and that the mount is allowed only when what is tested does not depend on the changed system part; otherwise build the image. Once an image with the level is published, the mount changes nothing.
- Before the merge, `RELEASE.md` requires the Server Docker Release's `build_only` run for changes under `docker/`. It publishes nothing. It is not the beta. The beta (UC-010) follows after the merge and changes nothing in this design.
- Never touch the containers `autobyteus-server-0`, `-1` and `-2`, and never read `~/.grok/auth.json` or the shell's `GROK_API_KEY`. Run Grok under `env -i` with a throwaway home.
