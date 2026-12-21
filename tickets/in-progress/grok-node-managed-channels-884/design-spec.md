# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements: [requirements-doc.md](requirements-doc.md) at SR-001. DEC-001 to DEC-003 by the user, the rest by the Solution Designer within the direction.
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-20/21): `references/design-principles.md`, root `DESIGN.md`, `autobyteus-server-ts/docker/README.md`
- Conflicts with project principles: none

## Current-State Read

`AgentRuntimeNodeInstalls` owns the node's store `<data>/agent-runtimes/`: it reads the newest version, installs into staging, checks, switches the launcher script, rolls back and keeps one previous copy. The catalog says where each runtime comes from. Grok's source there is npm, and the image's Dockerfile also uses npm. npm has only Grok 1.x, and Grok refuses to change the channel of an npm install. So the reason a node can't reach 2.x is one wrong install source, in two places. The safeguards around it are right and stay as they are.

`AcpAgentSession` ends a turn from the agent's prompt signals. The signal `prompt_completed` carries only the stop reason, so an own prompt's failure text is lost, and only `cancelled` is treated apart. The converter decides a compaction's trigger from "was there a start frame", which 2.x also sends for a typed `/compact`.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. About 12 production files in three small areas: node installs, the Docker image and its checks, and ACP/Grok turn ends.
- Architectural risk: `High`.
- Rationale: it changes what every new Docker image and every self-updating node runs, raises the image's system level, and changes how kept copies in existing data volumes are found. A mistake would show up on nodes that update by themselves.
- Escalation trigger: `state.json` needs a new field; the installer writes outside its own home on a real node; `/compact` or a failure can't be recognised as described on either Grok line.

## Architecture Investigation Evidence

The evidence is in [investigation-notes.md](investigation-notes.md#runtime-probe-or-reproduction-findings); rows are cited here as "row N".

| Evidence | Design Decision Supported | Remaining Uncertainty |
| --- | --- | --- |
| Rows 5, 6, 7: the 2.x installer in a separate home, exact version, both architectures | The new install source; keep one file | none |
| Row 8: that one file runs agents with a tool in a home used by 1.x | The node's copy needs no Grok configuration | A signed-in turn on a node (RK-001) |
| Row 9: the `error` field of `turn_completed` | The failure text of an own prompt | none |
| Row 10: 2.x compaction frames | The trigger comes from the message, not from the frame | none |
| Persisted facts: existing copies' program path | `earlierEntry` | none |

## Intended Change

1. Grok's install source becomes xAI's 2.x installer, on the node and in the image.
2. An own prompt's failure ends its turn as failed with the reason.
3. A compaction's trigger follows the user's message.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002, UC-003, UC-006, UC-007, in the areas listed under Target File Mapping.
- Derived consumers: `state.json` keeps its shape. `prompt_completed` is read only by `AcpAgentSession`; the compaction payload keeps its fields.
- Deliberately left alone: `UserInstalls` and the Grok strategy (#882's Mac behavior); the status service; the page's components; the update pass; `/root/.grok`; the 1.x code for turns.
- Follow-ups: FU-001 (Grok's runtime folders), FU-002 (end of 1.x).

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | `Dockerfile.monorepo` RUN layer -> `npm install -g @xai-official/grok` -> `/usr/bin/grok` | the same layer -> xAI's script in a scratch home -> `/usr/local/bin/grok`, like `agy` | DS-001 |
| UC-002 | Changed | update pass or Update -> `AgentRuntimeStatusService` -> `AgentRuntimeNodeInstalls.readNewestVersion` / `startUpdate` -> npm -> staging -> check -> launcher | the same, with xAI's feed and script in place of npm | DS-002 |
| UC-003 | Changed | `startUsePrevious` -> launcher of the kept copy | the same; the program is found in both folder layouts | DS-002 |
| UC-004 | Passing through | `open` / `reconcile` | the same | DS-002 |
| UC-005 | Passing through | launcher -> ACP session | the same | - |
| UC-006 | Changed | `turn_completed` -> `prompt_completed` -> `endTurnFor` -> `TURN_COMPLETED` | -> `prompt_completed` with the failure -> `failTurn` -> `ERROR` (turn, terminal) | DS-003 |
| UC-007 | Changed | `auto_compact_*` -> `converter.compaction` -> trigger by frame | the same -> trigger by the running message | DS-004 |
| UC-008 | Passing through | `UserInstalls` | the same | - |

## Relevant Supplemental Task Artifacts

None beyond the evidence files.

## Task Design Health Assessment (Mandatory)

- Change posture: `Behavior Change` and `Bug Fix`.
- Current design issue found: `Yes`, small. The catalog's `script` source means "Antigravity's script" in three places (its `--dir` option, its manifest as newest version, its looser version check).
- Root cause: `Local Implementation Defect` for the sources and the trigger; `Missing Invariant` for UC-006 (a prompt's failure is not part of its end signal).
- Structural triggers: a second vendor script with other rules could tempt an `if (command === "grok")`. Response: a source kind of its own that carries its facts as data.
- Refactor needed now: `No`. The owners, boundaries and queues fit.
- Deliberate deviations: none.

## Data Contract

`state.json` is `Not Affected`. The catalog's Grok entry (code, not stored):

| Field | Value | Meaning |
| --- | --- | --- |
| `source.kind` | `"homeScript"` | A vendor script that installs a named version into the home folder it is given |
| `source.url` | `https://x.ai/cli/unified/install.sh` | The script; its one argument is the version |
| `source.newestVersionUrl` | `https://x.ai/cli/unified/latest` | Plain text: the newest version |
| `source.program` | `.grok/bin/agent-host` | The installed program inside that home (a link to the real file) |
| `source.channel` | `"unified"` | The channel the row names |
| `source.environment(home)` | `{ GROK_HOME: "<home>/.grok", GROK_CHANNEL: "stable" }` | Settings of the installer. They replace the node's own, which could point at the user's files or the alpha feed |
| `entry` | `grok` | The one file kept in `<store>/grok/<version>/` |
| `earlierEntry` | `node_modules/@xai-official/grok/bin/grok-native` | Where copies installed before this change have it |

Session effect: `prompt_completed` gets `failure: string | null`, the agent's text when the prompt failed.

Example store after an update from an old node:

```text
agent-runtimes/state.json   {"runtimes":{"grok":{"active":{"source":"store","version":"2.0.25"},"previous":{"source":"store","version":"1.0.116"}}}}
agent-runtimes/grok/2.0.25/grok
agent-runtimes/grok/1.0.116/node_modules/@xai-official/grok/bin/grok-native
```

### Data Contract Validation

| UC ID | Flow Step | Reads | Writes | Served? |
| --- | --- | --- | --- | --- |
| UC-002 | Update from an npm copy | active 1.x (`earlierEntry`) | active 2.x, previous 1.x | Yes |
| UC-003 | Go back, restart, next check | previous 1.x (`earlierEntry`) | active 1.x, skipped 2.0.25 | Yes |
| UC-004 | New image over an npm store copy | active 1.x, image 2.x | active image, previous 1.x | Yes |
| UC-004 | New image after going back from the same 2.x | skipped = the image's version | unchanged, 1.x stays | Yes |

## Persisted Data / State Transition Decision

- Subject: the Grok copies in `<data>/agent-runtimes/grok/<version>/`, at most two per node.
- Decision: `Directly Usable — No Migration`.
- Rationale: an old copy is a complete program that still runs. Only its path inside the folder differs, and one catalog field says so. Without it, the first start of the new server would treat the copy in use as missing, delete it, and "Use previous version" would lose its target. Moving files at start would do the same with more risk. The field goes with 1.x support (FU-002).
- An older server that meets a new-style copy treats it as missing and goes back to the previous or the image copy. That code exists and needs no change.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Cases | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 | image build | `/usr/local/bin/grok` | `Dockerfile.monorepo` |
| DS-002 | Primary | UC-002, UC-003, UC-004 | update pass, Update, Use previous version, server start | launcher `bin/grok` | `AgentRuntimeNodeInstalls` |
| DS-003 | Return-Event | UC-006 | Grok's `turn_completed` | turn end event | `AcpAgentSession` |
| DS-004 | Return-Event | UC-007 | Grok's compaction frame | `COMPACTION_STATUS` | `AcpAgentSession` with its converter |

## Spine Narratives (Mandatory)

**DS-001.** In the existing CLI layer, download `https://x.ai/cli/unified/install.sh` to the scratch folder, check that it starts with `#!`, and run it with a scratch home. Install the real program behind `.grok/bin/agent-host` as `/usr/local/bin/grok`. The existing final checks stay: native ELF file, `command -v grok`, version in an empty home. The npm install and the check of npm's path go.

```dockerfile
  && curl -fsSL https://x.ai/cli/unified/install.sh -o "${cli_scratch}/grok-install.sh" \
  && test "$(head -c 2 "${cli_scratch}/grok-install.sh")" = '#!' \
  && mkdir -p "${cli_scratch}/grok-home/tmp" \
  && HOME="${cli_scratch}/grok-home" GROK_HOME="${cli_scratch}/grok-home/.grok" TMPDIR="${cli_scratch}/grok-home/tmp" \
     bash "${cli_scratch}/grok-install.sh" \
  && install -m 0755 "$(readlink -f "${cli_scratch}/grok-home/.grok/bin/agent-host")" /usr/local/bin/grok \
```

The layer is part of the image's system part: `system-level.json` gets level 4 and the hash that `check-system-level.mjs` prints (DEC-004).

**DS-002.** `readNewestVersion` reads the source's newest version and returns the source's channel (`null` for sources without one). For `homeScript` the text of `newestVersionUrl` is the version. `newerChannel` stays `null`, and `startSwitchChannel` still refuses.

`installVersion` is unchanged. In its first step the package installer runs `bash <staging>.install.sh <version>` with `HOME=<staging>/.home`, `TMPDIR=<staging>/.home/.tmp` and the source's `environment(home)`. `GROK_HOME` must always be set, because a node's own `GROK_HOME` would point the installer at the user's files.

On exit 0 the installer moves the real file behind `source.program` to `<staging>/<entry>` and removes `<staging>/.home`. If the program is missing or lies outside `.home`, the install fails. If the script fails or is cancelled, the owner removes the staging folder, as today. The start check requires exactly the requested version, as for npm; only Antigravity's `script` source accepts a newer one.

One function answers "where is the program of this copy": `entry` if the file exists there, else `earlierEntry` if that exists, else `entry`. `copyExists` and `runArgv` both use it.

**DS-003.** `interpretGrokTurnCompleted` returns `failure` when `stop_reason` is `error`: `describeAcpError(new RequestError(error.code, error.message, error.data))`, so the text is the same as for a failed message. If there is no usable `error`, it uses `agent_result`, then "Grok gave no reason."

`AcpTurnPrompts.promptEnded` returns true when it ended the agent's own running prompt. In `onPromptCompleted`, a failure of such a prompt sets `turnFailure ??= () => failTurn("ACP_PROMPT_FAILED", failure)`, and `settle` runs as before. This is the path a failed message uses, so DEC-005 follows: a waiting message is answered first, then the turn ends as failed. A client message's own failure is not taken from this signal, because its rejected `session/prompt` reports it already; otherwise it would be decided twice.

The existing listeners of a terminal turn error then also work for these turns, for example reading the usage limits after an error (`LateUsageLimitClassification`).

**DS-004.** The profile gets an optional `isCompactCommand(text)`. Grok's is true for `/compact` alone or followed by white space. `AcpTurnPrompts.messageSent` takes this fact for the message, and the running prompt carries it from the moment it starts. `AcpAgentSession` passes "the running prompt is a compact command" to `converter.compaction`. The trigger is decided at the start and kept with the open compaction, so its end, a stop or a failure say the same. A completion without a start stays manual (Grok 1.x). Agents without the hook keep today's result. The Grok payload builder uses the given trigger for the start, too.

The frame's `reason` and `no_estimate` are not used: they describe the size estimate, not who asked, and Grok could send them for an automatic compaction after an overflow.

## Ownership Map

| Owner | Owns |
| --- | --- |
| `agent-runtime-install-catalog.ts` | Each runtime's install facts, as data |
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
| Channel on the row | `NewestVersionReading.channel`, `AgentRuntimeRow.vue:35` | Reuse |

## Ownership Overlap Check (Mandatory)

| Item | Owners | Verdict |
| --- | --- | --- |
| The unified feed's address | Grok strategy (`newerUnified`, user installs) and the catalog (node installs) | One owner: move the constant to `src/runtime-management/grok/grok-release-feed.ts`; both import it |
| Installing Grok in the image and on the node | Dockerfile and catalog | Separate owners, as for the other runtimes: a build has no server code. A unit test compares the script address in both, as the dsh test does for the Node pin |

## Dependency Rules

- The ACP layer stays free of Grok names (`acp-layer-neutrality.test.ts`).
- `agent-runtime-node-installs.ts` and `runtime-package-install.ts` contain no check for a command name.

## Interface Boundary Check

| Interface | Change | Singular And Explicit? |
| --- | --- | --- |
| `RuntimeInstallSource` | new kind `homeScript` | Yes |
| `AcpSessionEffect` `prompt_completed` | `failure: string \| null` | Yes |
| `AcpAgentSessionProfile` | `isCompactCommand?(text: string): boolean` | Yes |
| `AcpTurnPrompts.messageSent` | takes `{ compactCommand: boolean }` | Yes |

## Target Subsystem / Folder / File Mapping

| Path (`autobyteus-server-ts/` unless noted) | Change | Responsibility |
| --- | --- | --- |
| `src/runtime-management/grok/grok-release-feed.ts` | Add | The addresses of xAI's unified feed and installer |
| `src/runtime-management/agent-runtime-installs/agent-runtime-install-catalog.ts` | Modify | Grok's new entry; `homeScript`; `earlierEntry`; `installEnvironment` removed |
| `src/runtime-management/agent-runtime-installs/runtime-package-install.ts` | Modify | The `homeScript` install; Grok's leftovers in the npm branch removed |
| `src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts` | Modify | Newest version and channel by source; the program's place in a copy |
| `src/runtime-management/agent-runtimes/strategies/grok-agent-runtime-strategy.ts` | Modify | Import the feed address only |
| `src/agent-execution/backends/grok/grok-build-prompt-signals.ts`, `grok-build-session-profile.ts`, `grok-build-compaction-status-payload.ts` | Modify | The failure text; `/compact`; the start's trigger |
| `src/agent-execution/backends/acp/acp-agent-session-profile.ts`, `session/acp-agent-session.ts`, `session/acp-turn-prompts.ts`, `events/acp-session-update-converter.ts` | Modify | DS-003 and DS-004. `acp-agent-session.ts` has 478 lines; keep it below 500 |
| `docker/Dockerfile.monorepo`, `docker/system-level.json` | Modify | DS-001 |
| `scripts/tests/test_server_docker_cli_latest_defaults.py`, `scripts/tests/server_docker_cli_smoke.py` (repository root) | Modify | Expect xAI's script and `/usr/local/bin/grok` |
| `autobyteus-web/localization/messages/{en,zh-CN}/updateNotifications.ts` | Modify | `runtimesNode` also names xAI (Grok) |
| `docker/README.md`, `docs/modules/agent_runtimes.md`, `GLOSSARY.md`, `autobyteus-web/docs/settings.md` | Modify | Grok's source, sizes (292 MB per copy, about 700 MB while installing, 375 MB runtime in `/root/.grok`), channel on nodes, level 4 |

No new folder. `grok-release-feed.ts` sits beside the other Grok runtime files.

## Legacy Removal Policy And Plan (Mandatory)

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| The npm source and the npm engine range of Grok | Not used any more | `homeScript` |
| `installEnvironment` | Only Grok's npm install used it | - |
| `GROK_HOME` and `.grok-home` in the npm branch | The same | The source's environment |
| `npm install -g @xai-official/grok` and the check of npm's path in the Dockerfile | The same | DS-001 |
| The slow Grok npm download in container test NI-02 | Grok no longer comes from npm | Slow down Claude Code's npm download; Grok and Antigravity finish meanwhile |

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Decision | Reason |
| --- | --- | --- |
| Keep npm as a fallback source for Grok | Rejected | It would install an older product line without saying so |
| Channel switch on nodes, channel in `state.json` | Rejected | DEC-001 |
| `earlierEntry` | Kept, small | It is not an old behavior but the address of existing data that UC-003 needs (see the persisted-data decision) |

## Change / Refactor Sequence

1. Catalog, package installer and node installs, with unit tests.
2. Dockerfile, system level and the image tests.
3. DS-003 and DS-004, with unit tests and the real-version suite.
4. Texts and documentation.

## Key Tradeoffs

- **Version shown by xAI as stable:** nodes run a newer Grok than xAI's `stable`. The user decided this. The start check, skipping and "Use previous version" limit the damage of a bad release.
- **System level 4:** existing containers need the new image before they get newer servers. The alternative, keeping npm's Grok 1.x in the image, is against REQ-001.

## Risks

- RK-001: a signed-in turn on a node was not run. The delivery report must say so.
- RK-002: disk growth, FU-001.
- An installed 2.x build can disappear from xAI's feed between the check and the update. The update then fails with the installer's text, and the re-check that follows finds the newer version.

## Design Walk (Mandatory)

| Walk | Result | What Failed And What Changed |
| --- | --- | --- |
| UC-001 | Pass | - |
| UC-002, node on an npm copy | Fixed | With only a new `entry`, the first start removed the copy in use. `earlierEntry` added |
| UC-002, `GROK_HOME` set on the node | Fixed | The installer would write into the user's home. The source now always sets it |
| UC-003, then restart, then the next check | Pass | 2.0.25 stays skipped; 2.0.26 installs, by the existing rule |
| UC-004, image and store have the same version | Pass | Existing rule |
| Temporary computer | Pass | Uses the image copy; installs nothing |
| UC-006, nothing waits | Pass | Failed with the reason |
| UC-006, a message waits | Pass | Answered, then failed (DEC-005) |
| UC-006, the user stops the turn | Pass | Grok reports `cancelled`: interrupted, as today |
| UC-006, the next own prompt fails before its turn opened | Pass | No turn was shown for it, so none is shown as completed |
| UC-007, `/compact` joined to a turn Grok started | Pass | The running prompt carries the fact, not the turn |
| UC-008 | Pass | Only an imported address changes |

## Guidance For Implementation

- **Unit tests:** the store with an old-layout copy as active and as previous copy (update, go back, reopen); the installer's environment, its result (only `grok` in the folder) and its failures (exit 1, cancelled, program missing); newest version and channel; an own prompt that fails alone, and with a message waiting; the trigger for typed, joined, stopped and automatic compactions.
- **Real Grok, no account:** add an own prompt that fails (HTTP 400) and the trigger of `/compact` to `grok-build-real-versions.e2e.test.ts` for 1.x and 2.x. `tests/support/grok-local-model.ts` needs a step that answers with an error.
- **Container test:** NI-02 updates Grok from the image's 1.x to 2.x. Assert the channel, one file in the version folder, unchanged files in `/root/.grok`, then "Use previous version" and a restart. Run a Grok agent through the launcher with the stand-in model. `probes/managed-copies.sh` shows the setup.
- The local `:beta` image has Grok 1.0.106 from npm, so it is a real "old node".
- Before the merge, `RELEASE.md` requires the Server Docker Release's `build_only` run for changes under `docker/`. It publishes nothing. It is not the release the Task forbids.
- Never touch the containers `autobyteus-server-0`, `-1` and `-2`, and never read `~/.grok/auth.json` or the shell's `GROK_API_KEY`. Run Grok under `env -i` with a throwaway home.
