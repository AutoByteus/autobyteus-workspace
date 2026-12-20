# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-004`
- Approved requirements baseline: SR-005, which adds only the beta release (REQ-008, for delivery) to SR-003; the Switch button approved by the user on 2026-12-20 (quoted in the requirements)
- Built so far: SR-002 in commits `3f675ad8ea` to `9adfc722dd`. [The delta from it](#delta-from-sr-002) is what to build now
- Behavior-defining supplements: none
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: [investigation-notes.md](investigation-notes.md)
- Authorities read (2026-12-20): `references/design-principles.md`, root `DESIGN.md`, `docs/design-cases.md` (titles, Case 14)
- Conflicts or discrepancies: none

## Current-State Read

`AgentRuntimeStatusService` holds one row per runtime. A check reads the installed version, then asks the installer for
the newest version (user installs → the runtime's strategy; node installs → npm). Both check paths compare the two and
set `upToDate`, `updateAvailable` or `checkFailed`. The GraphQL type and the page show that state. Grok's strategy
receives the channel from the vendor and drops it. The ownership is right; the returned fact is too small.

Paths below are under `autobyteus-server-ts/src/runtime-management/` (`AR/` = `agent-runtimes/`) unless they start with
a package name.

## Task Size And Architectural Risk

- Task size: `Medium`
- Rationale: about 10 small server source files, 5 web files, tests and documents, all inside existing owners.
- Architectural risk: `Low`
- Rationale: the Switch button repeats the existing Update path: same installer port, process runner, refusals, row
  operation and success rule, with another argument list. SR-002 named a switching command as an escalation trigger; it
  was re-judged here: the command is the vendor's own, started only by the user, under rules already in production.
  Besides it, one optional part is added to a view type that ships with its only client; an internal port returns an object
  instead of a string, checked by the compiler; one anonymous GET through an existing helper. No stored data, security,
  concurrency, deployment or ownership change.
- Escalation trigger: a need to store something, to switch without the user's click, to send input to the command, to
  read the vendor's settings files, or to change what notifications read.

## Architecture Investigation Evidence

In the notes: [Cause](investigation-notes.md#cause), [Technical Facts](investigation-notes.md#technical-facts),
[Architecture Investigation Findings](investigation-notes.md#architecture-investigation-findings).

## Intended Change

A runtime's newest-version answer carries its channel and, when there is one, the newer version on the vendor's other
channel. The row shows both and offers one button that runs the vendor's switch command.

## Delta From SR-002

1. `newerChannel` loses `infoUrl`; on the server it holds `switchArgv` instead of `switchCommand`.
2. New operation kind `switchChannel`, installer method `startSwitchChannel`, service method `startSwitchChannel`,
   error code `AGENT_RUNTIME_NO_NEWER_CHANNEL`, mutation `switchAgentRuntimeChannel`.
3. The row: a shorter note, the button, its outcomes. The link is gone; the command shows only for another node.
4. Documents and glossary: AutoByteus switches only on the user's click.

## Change Scope

- In scope: UC-001, 002, 005, 010, 011.
- Derived consumers of the changed port: the status service's two check paths; `listUpdateStates()` (unchanged, reads
  version and state only, UC-007); `AgentRuntimeNodeInstalls`' own uses of its private `readNewest` (unchanged).
- Deliberately left alone: the update command, notifications, automatic updates, the node installer's behavior, Claude's
  channel, and Grok's install link (the vendor redirects it to its new address).
- Follow-ups: FU-001, FU-002.

## Terminology

New glossary entry in `GLOSSARY.md` › Agent Runtimes, **Update channel (agent runtime):** the vendor's release line an
installed agent runtime follows (Grok Build: `stable`, `alpha`, `unified`, …). "Up to date" is always about this
channel. A **newer channel** is another channel on which the vendor has a newer version. AutoByteus shows it and
switches to it only when the user presses **Switch to <version>**. It is not AutoByteus's own beta channel (Settings → Updates).

## Use Cases And Production Paths

| UC ID | Status | Current Path | Target Path | Spine |
| --- | --- | --- | --- | --- |
| UC-001, 002, 010 | Changed | Page → `checkAgentRuntimes` → service `check` → `UserInstalls` → Grok strategy → version only | The same path; the answer also carries channel and newer channel | DS-001 |
| UC-005 | New | - | Same path; a failed second read gives no newer channel | DS-001 |
| UC-003, 004, 008, 009 | Passing through | Same path | Same path; `channel` and `newerChannel` null | DS-001 |
| UC-006 | Passing through | `updateAgentRuntime` → `UserInstalls.startUpdate` → `updateArgv` | Unchanged | - |
| UC-011 | New | - | Button → `switchAgentRuntimeChannel` → service `startSwitchChannel` → `UserInstalls` → vendor command → row → re-check | DS-003 |
| UC-007 | Passing through | `checkInBackground` → `listUpdateStates` → notifications | The same; the row gets the new facts, `listUpdateStates` does not | DS-002 |

## Relevant Supplemental Task Artifacts

| Path | Purpose | Related IDs |
| --- | --- | --- |
| `probes/grok-channels-probe.sh` | Real Grok 1.x and 2.x in throwaway homes | AC-001, AC-003 |

## Task Design Health Assessment

- Change posture: `Bug Fix`
- Current design issue found: `Yes`, small
- Structural triggers: *Data contract* (below). *Derived data / repeated rule*: the compare-and-set block exists twice in
  the service (`agent-runtime-status-service.ts:220-229`, `325-333`); the new facts would double it again → one private
  method.
- Deviations: none
- Root cause classification: `Shared Structure Looseness` (a bare string where the answer has a channel)
- Refactor needed now: `Yes`, only merging the two blocks. It also keeps the file (491 lines) under 500.
- Deferrals: none

## Data Contract

In memory and over GraphQL only. Shown to the user: with the result, in the message for SR-001.

**Server, `AR/agent-runtime-types.ts`:**

```ts
/** A newer version the vendor offers on another channel than the installed runtime's. Only the user's Switch installs it. */
export type RuntimeNewerChannel = Readonly<{
  channel: string;        // "unified"
  version: string;        // "2.0.25"
  switchArgv: readonly string[];  // ["grok", "update", "--channel", "unified"]
}>;

/** The newest version an installer can install, with the channel it was read from when the vendor names it. */
export type NewestVersionReading = Readonly<{
  version: string;
  channel: string | null;
  newerChannel: RuntimeNewerChannel | null;
}>;
```

`AgentRuntimeStatus` gains `channel: string | null` and `newerChannel: RuntimeNewerChannel | null`.

**GraphQL:** `AgentRuntimeUpdates` gains `channel: String` and `newerChannel: AgentRuntimeNewerChannel` (both nullable),
with `channel`, `version`, `switchCommand` (all `String!`; the resolver joins `switchArgv` with spaces). The operation
kind gains `SWITCH_CHANNEL`. New mutation `switchAgentRuntimeChannel(runtimeKind: String!): Boolean!`. The web types
mirror them.

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `channel` | The channel `latestVersion` belongs to, as the vendor names it; null when it names none | Grok strategy | The row's "Up to date" text |
| `newerChannel.channel` / `.version` | Where the newer version is, and which | Grok strategy | The row's note |
| `newerChannel.switchArgv` | The exact command, built from the executable AutoByteus runs | Grok strategy | `UserInstalls.startSwitchChannel`; as `switchCommand`: the row's note for another node |
| `operation.kind` `switchChannel` | The row's running or finished switch; the other operation fields as for an update | Service | The row, the live region |

Invariants: `newerChannel` is set only together with `channel`. Both are null unless the last check read the newest
version (`upToDate` or `updateAvailable`); while `checking` they keep their last value, as `latestVersion` does, and
the row does not show them.

Examples (`updates`):

```json
{"state":"UP_TO_DATE","latestVersion":"1.0.116","channel":"stable","newerChannel":{"channel":"unified","version":"2.0.25","switchCommand":"grok update --channel unified"}}
{"state":"UP_TO_DATE","latestVersion":"1.0.116","channel":"stable","newerChannel":null}
{"state":"UP_TO_DATE","latestVersion":"2.0.25","channel":null,"newerChannel":null}
{"state":"CHECK_FAILED","latestVersion":null,"channel":null,"newerChannel":null}
```

### Data Contract Validation

| UC ID | Step | Served? |
| --- | --- | --- |
| UC-001, 002, 010 | The row reads channel, version and command; it already knows whether this window may update | Yes |
| UC-011 | The service reads `switchArgv` from its own row, never from the client; the outcome fits the update's fields | Yes |
| UC-003 | 2.x names no channel → null → plain text | Yes |
| UC-004, 005 | Third and fourth examples above | Yes |
| UC-007 | `listUpdateStates` does not read the new fields | Yes |

Checked against the real dependency: both Grok versions' JSON and the public version file
(`evidence/grok-channels-probe-20261220.txt`). Changes caused: an earlier draft repeated the own channel inside
`newerChannel`; it became the separate `channel`, so the status stays truthful when the second read fails.

## Persisted Data / State Transition Decision

`Not Affected`: nothing is stored.

## Data-Flow Spine Inventory

| Spine | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001 to 005, 008 to 010 | - | Page open / Check again | The row's text | `AgentRuntimeStatusService` |
| DS-002 | Primary | UC-007 | - | Background pass | Update notifications | `AgentRuntimeStatusService` |
| DS-003 | Primary | UC-011 | - | Switch button | The row's outcome and new status | `AgentRuntimeStatusService` |

**DS-001:** `AgentRuntimesManager -> checkAgentRuntimes -> AgentRuntimeStatusService.check -> AgentRuntimeInstaller.readNewestVersion -> Grok strategy.readLatestVersion -> (vendor check, then the unified version file) -> row -> agentRuntimes query -> AgentRuntimeRow`

**Grok's read:** run `grok update --check --json` as today. Take `channel` when it is a non-empty string, else null. When
it is `stable` or `alpha`, read the unified version with `fetchRuntimeSource`. Set `newerChannel` only when that version
is newer than this channel's `latestVersion`. Any failure of this second read (HTTP error, time-out, no version in the
text) gives `newerChannel: null`. The own check's failures throw as today.

**DS-002:** `pass -> checkInBackground -> same read -> row; listUpdateStates -> notifications` (version and state only).

**DS-003:** `AgentRuntimeRow -> useAgentRuntimes.switchChannel -> switchAgentRuntimeChannel -> AgentRuntimeStatusService.startSwitchChannel -> UserInstalls.startSwitchChannel -> grok update --channel unified -> runChange (outcome, announce, re-check) -> AgentRuntimeRow`

The service refuses, in this order and before anything starts: not installed or busy (`requireIdleInstalledRow`), agents
running (`AGENT_RUNTIME_AGENTS_RUNNING`), no newer channel on the row (`AGENT_RUNTIME_NO_NEWER_CHANNEL`). Then it calls
`runChange(row, "switchChannel", …)`, which already shows progress, the outcome and the re-check. After a success the
re-check asks the new Grok, which names no channel, so note and button disappear. After a failure the re-check brings
them back and keeps the failure text.

Who may switch: the page shows the button where it shows Update (`canUpdateHere`: the desktop's own node). Nodes that
install their own runtimes never have a newer channel. The server applies the same refusals to every caller, as Update
does today.

## Ownership Map

```text
Grok strategy (AR/strategies/grok-agent-runtime-strategy.ts; existing, modified)
- Decides: Now: which version is the newest. After: also the channel it belongs to, whether unified is worth a note,
  and the switching command
- Holds or writes / Creates / Publishes to: none
- Starts: the vendor's check command; After: also one GET. It never runs the switch
- Does not own: the state (service), the texts (page)

AgentRuntimeStatusService (AR/agent-runtime-status-service.ts; existing, modified)
- Decides: up to date / update available / check failed (now in one method)
- Holds or writes: the rows; After: also the two facts, cleared whenever the newest version is unknown
- Starts: updates, returns, sign-ins; After: also a switch, only from `startSwitchChannel`
- Does not own: what a channel means (strategy)

UserInstalls (AR/user-installs.ts; existing, modified)
- Decides: whether a vendor command installed a newer version (one rule for update and switch)
- Starts: the vendor's update command; After: also its switch command
- Does not own: the command's words (strategy), the refusals (service)

AgentRuntimeRow (autobyteus-web; existing, modified)
- Decides: which text to show, the button, and the other-node form of the note
- Does not own: which channels exist, or the command text
```

## Off-Spine Concerns And Reuse Check

| Need | Existing holder | Decision |
| --- | --- | --- |
| A short GET with a time-out | `AR/runtime-source-fetch.ts` | Reuse |
| Version compare and extraction | `AR/runtime-version.ts` | Reuse |
| "Do this in a terminal", own or other node | `signIn.hint` / `hintOnNode`, `AgentRuntimeRow.vue:67` | Same pattern |
| A link that opens in the browser | Install link, `AgentRuntimeRow.vue:20-27` | Same markup |

Searched `channel` and `updateChannel` in `runtime-management`, `api/graphql` and the web `settings` folders: only
Claude's own reader and AutoByteus's beta channel (another subject).

## Ownership Overlap Check

| Pass | Item | Owners | Verdict | What Changes |
| --- | --- | --- | --- | --- |
| 1 | Compare newest with installed, set state | Service `:224`, `:328` | One owner | One private method in the service |
| 1 | Claude's and Grok's channel | Claude strategy (user setting), Grok strategy (vendor's answer) | Separate owners: different inputs, `claude-agent-runtime-strategy.ts:44-54` and Grok's JSON. A change to Grok's channels touches only Grok | None |
| 2 | Run a vendor command, then "exit 0 and a newer version runs" | `UserInstalls.startUpdate` (`user-installs.ts:25-39`), the planned switch | One owner | One private method in `UserInstalls`, given the argument list |
| 2 | Refusals of update, return and switch | Service `beginUpdate`, `startUsePrevious`, `startSwitchChannel` | One owner (the service); each adds only its own condition | None |
| 3 | Nothing new | - | - | Settled |

## Dependency Rules

Added imports: Grok strategy → `AR/runtime-source-fetch.ts`, and `compareRuntimeVersions` from `AR/runtime-version.ts`.
`agent-runtime-strategy.ts` and `agent-runtime-installer.ts` → `NewestVersionReading` from `agent-runtime-types.ts`.
Forbidden: the service, the GraphQL type or the page naming a Grok channel; anything reading `~/.grok`; notifications
reading the new fields.

## Interface Boundaries

| Interface | Change |
| --- | --- |
| `AgentRuntimeStrategy.readLatestVersion(executable)` | Returns `Promise<NewestVersionReading>` |
| `AgentRuntimeInstaller.readNewestVersion(strategy, executable)` | Returns `Promise<NewestVersionReading>`. Node installs wrap their npm version with both facts null |

| `AgentRuntimeInstaller.startSwitchChannel(strategy, executable, fromVersion, newerChannel)` | New method, returns `RuntimeInstallOperation`. Node installs throw, as user installs do for `startUsePrevious`: the service never calls it without a newer channel, and they never report one |
| `AgentRuntimeStatusService.startSwitchChannel(runtimeKind)` | New; mirrors `startUsePrevious` |

No new interface or wrapper. Returning the whole reading from every strategy is deliberate: a second optional
strategy method would have to run Grok's network check twice to learn the channel.

## Target File Mapping

| Path | Change | Responsibility |
| --- | --- | --- |
| `AR/agent-runtime-types.ts` | Modify | The two types; two fields on `AgentRuntimeStatus` |
| `AR/agent-runtime-strategy.ts`, `AR/agent-runtime-installer.ts` | Modify | Return type and its comment |
| `AR/strategies/grok-agent-runtime-strategy.ts` | Modify | The channel and the unified read |
| `AR/strategies/{codex,claude,antigravity,deepseek-harness}-agent-runtime-strategy.ts` | Modify | `{ version, channel: null, newerChannel: null }` |
| `AR/user-installs.ts`; `agent-runtime-installs/agent-runtime-node-installs.ts` | Modify | Pass through and run the switch; wrap and throw |
| `AR/agent-runtime-status-service.ts` | Modify | One method for the newest-version step; two row fields; `startSwitchChannel`. Keep it under 500 non-empty lines (462 now) |
| `autobyteus-server-ts/src/api/graphql/types/agent-runtimes.ts` | Modify | `AgentRuntimeNewerChannel`, two fields, the operation kind, the mutation |
| `autobyteus-web/types/agentRuntimes.ts`, `graphql/queries/agentRuntimesQueries.ts`, `generated/graphql.ts` (codegen) | Modify | The contract on the client |
| `autobyteus-web/graphql/mutations/agentRuntimesMutations.ts`, `composables/settings/useAgentRuntimes.ts` | Modify | The mutation; `switchChannel`; the two announcements |
| `autobyteus-web/components/settings/agent-runtimes/{AgentRuntimeRow.vue,AgentRuntimesManager.vue,agentRuntimesPresentation.ts}` | Modify | Status text, note, button and outcomes; event and announcement texts; `offersSwitch`, `isSwitching`, changing and blocked rules |
| `autobyteus-web/localization/messages/{en,zh-CN}/agentRuntimesSettings.ts` | Modify | The texts from the requirements |
| `AR/runtime-source-fetch.ts`, `AR/runtime-version.ts`, notification files | Keep | They read operation kind `UPDATE` only (`updateNotificationsStore.ts:131, 276-277`) |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md`, `autobyteus-web/docs/settings.md`, `GLOSSARY.md` | Modify | Strategy table, GraphQL fields, what "Up to date" covers, the Switch button, its conditions (sign-in, organization) and the way back (`grok update --legacy-stable`), the term |
| Tests and fixtures (see Guidance) | Modify | - |

No new file: each addition belongs to the file that already owns its subject.

## Legacy Removal Policy And Removal Plan

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| `infoUrl` on the server, in GraphQL, the client and the row; the link's texts; the own-node command note and its texts | The button replaces them | The button and the shorter note |
| The two inline compare-and-set blocks (`agent-runtime-status-service.ts:220-229`, `325-333`) | Same rule twice | One private method |

Kept compatibility paths: `None`. Rejected: a `string | reading` union, and a server without the new fields (GraphQL is
one release with the app, `DESIGN.md` rule 10). Dead code found in the touched files: none.

## Concrete Examples

```ts
// Grok strategy, after the own channel's answer
const newerUnified = async (executable: string, ownLatest: string): Promise<RuntimeNewerChannel | null> => {
  try {
    const version = extractRuntimeVersion(await fetchRuntimeSource("https://x.ai/cli/unified/latest"));
    if (!version || compareRuntimeVersions(version, ownLatest) <= 0) return null;
    return { channel: "unified", version, switchArgv: [executable, "update", "--channel", "unified"] };
  } catch {
    return null; // the own channel's status stays right without it
  }
};
```

Avoid: `latestVersion: "2.0.25"` with `UPDATE_AVAILABLE`. Update runs `grok update`, which stays on `stable`, installs
nothing newer, and the row would report a failed update; automatic updates would try again at every check.

## Change Sequence

From the built SR-002: types and port, Grok strategy, installers, service, GraphQL, codegen, composable, page and texts,
fixtures and tests, documents.

## Key Tradeoffs

- The Grok row's state waits for a second small read, at most 10 s more when that source hangs. Other rows do not wait.
- The note and the button are also there for someone who went back to 1.x on purpose (DEC-004).

## Risks

- The vendor changes its channels: the note disappears or the channel goes unnamed; no wrong statement.
- A successful real switch can't be tested without an account. The command is the one the founder ran; a scripted CLI
  covers success and the real signed-out Grok covers the refusal. If the vendor ever asks a question, the command gets
  no input (`runtime-process-operation.ts:51`) and ends as a failure with its text, or at the 10-minute limit.

## Design Walk

| Walk | Result | What Changed |
| --- | --- | --- |
| UC-001, 002, 010 | Pass | - |
| UC-003 | Pass | No channel → no second read |
| UC-004 after a note | Fixed | Both facts are cleared with `latestVersion`, also when the runtime is no longer installed |
| UC-005 | Fixed | `channel` became its own field |
| UC-006, 007 | Pass | `listUpdateStates` and `updateArgv` untouched; `runUpdate` has no path to the switch |
| UC-011: success, refusal by Grok, agents running, busy, no newer channel | Pass | The service takes the command from its own row, not from the client |
| UC-008, 009 | Pass | Null facts give today's texts |
| Overlap, dependencies, inventory, claims | Pass | - |

## Guidance For Implementation

- Reproduction to start from: `probes/grok-channels-probe.sh` shows the cause outside AutoByteus. Write a failing
  strategy test first: channel `stable`, unified newer, expecting channel and note.
- **Test network:** the scripted Grok already answers `"channel":"stable"`, so checks on it now ask for the unified
  version. Add a Grok source to both stubs (`autobyteus-server-ts/tests/e2e/helpers/agent-runtimes-e2e-harness.ts`,
  `autobyteus-web/tests/e2e/fixtures/agent-runtimes-vendor-sources.mjs`) and look for other tests that check this fake
  without a stub. No test may reach x.ai. Give the fake a state for the channel, including "names none" as 2.x does.
- Regression tests to cover: AC-001 to AC-014, each where its Verification Intent says.
- The scripted Grok needs `update --channel unified`: succeed (version becomes the unified one, channel none) or refuse
  with the real signed-out text: `can't switch to the unified channel: unknown channel "unified". If this is unexpected,
  sign in with \`grok login\` and try again.`
- For the real before/after (AC-001, AC-003), API/E2E installs Grok in a throwaway home as the probe does and starts a
  server under `env -i` with `GROK_BUILD_COMMAND` pointing at it. No account, no paid call, never the user's `~/.grok`.
- The row's line uses `break-words`, so the command also wraps in the stacked layout. An override in
  `GROK_BUILD_COMMAND` shows as its path in the command; that is intended, because it names the install AutoByteus runs.
