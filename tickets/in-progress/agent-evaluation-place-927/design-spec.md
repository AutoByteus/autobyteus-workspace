# Design Spec: Evaluation Instance Tools (part 1 of autobyteus-927)

Two tools of the app: one starts a separate, temporary AutoByteus to test an agent in, the other removes it.

## Solution And Approval Basis

- Current solution revision ID: SR-052 (the rule for test chats, corrected after ARCH-REV-004)
- Approved requirements baseline: part 1 of [requirements-doc.md](requirements-doc.md), approved by the user on 2026-12-29 (SR-047)
- Behavior-defining supplements: none for part 1 (no page changes)
- User approval of the design: `Approved`, 2026-12-29. He wanted to read it before the review, asked about the inputs, the returned fields, the keys, the data folder and the evaluator's use, and then said: "since you validated send for review"
- Design status: `Ready for Approval`: waits for the user's answer to DEC-040, then goes to round 5. SR-049 passed (ARCH-REV-003) and was built; API/E2E then found that a test chat's files are not all named by its ID (API-22, CR-004). SR-051 and SR-052 change that rule and nothing else of the structure
- Investigation notes: [investigation-notes.md](investigation-notes.md), E-28 to E-57
- Authorities read (2026-12-29): `references/design-principles.md`; project `DESIGN.md`; `docs/design/node_access_model.md`; headings of `references/design-examples.md`
- Conflicts with project principles: none

## Intended Change

An agent whose definition lists the tools can call `start_evaluation_instance` with one or more agent packages. The app starts its own
server a second time with an empty private data folder, gives it the model access this node uses now, loads the packages and
answers with an address and what was loaded. `stop_evaluation_instance` removes all of it. The app removes a forgotten one itself.
What happens in between (messages, comparing, judging) is the calling agent's work, through the instance's normal API (part 2).

## Change Scope

- **In scope:** UC-014, UC-008, UC-007, UC-009 and UC-011 as far as they concern the instances. `autobyteus-server-ts` only: a new area
  `src/evaluation-instances/`, its two tools and their wiring, one reaction in the server's shutdown owner, documents.
- **Derived consumers:** `N/A`; no shared stored structure changes.
- **Deliberately left alone:** Key Vault sharing (E-41), the provider relay (it changes how Claude and Codex sign in), computers and
  their tools, runtime accounts (read only), the web UI (the normal tool card shows the call), `autobyteus-agents` (part 2).
- **Not given to an instance:** the user's agents, memory, projects, MCP servers with their secrets, integrations, extensions, browser, and the settings that "The instance's environment" removes.
- **Project documents:** two cases added to `docs/design-cases.md` (Case 96: AR-006 and AR-010; Case 97: CR-004).
- **Follow-ups:** FU-004 (a force quit leaves the app's own server running), found by API/E2E, older than this ticket (DEC-039).

## Task Size And Architectural Risk

- Task size: `Medium`. About twelve new small files in one new area, two tools, four wiring points, no page, no migration
- Architectural risk: `High`. API keys are handed to a second server, the app starts and ends processes, and files in the user's home are deleted
- Escalation trigger: a needed change in Key Vault, node access rules or runtime accounts beyond what is written here

## Terminology

- **Evaluation instance** (code and tools; "test copy" in earlier notes; the user chose this name on 2026-12-29, and "test instance" already means the isolated app of our software tests): a second, temporary process of this node's own server, with its
  own empty data folder, without a window, for testing agents. Not a computer: it runs on the user's computer with his rights.
- **Instances folder:** a private folder in the computer's temporary folder, one per instance, never inside this node's data folder (DEC-034).
- **This node:** the AutoByteus server that starts it.

## Current-State Read

- A server can be started a second time from the same installation; this was done by hand with a script (E-28, E-32, E-37).
- `ServerProcessShutdown` (`src/shutdown/server-process-shutdown.ts`) is the one owner of a server's end: it cleans up, then ends every
  program the server started. It takes a stop from a signal or from the parent channel, but does not notice when that channel breaks (E-42).
- `RuntimeAccounts` (`runtime-accounts.ts`, `launchFor(kind).build(base)`) already says with which environment a vendor program uses the account in use.
- `NodeKeyrings.resolve` gives the key in use, also when this node takes its keys from another node.
- `TemporaryComputers` is the closest existing shape: create for a run, remove when unused, sweep at start. Its container, pairing and
  relay do not apply here, so its code is not shared; its lifecycle rules are followed.

## Architecture Investigation Evidence

| Evidence | Observation | Supports |
| --- | --- | --- |
| E-40 | Private launch credential works; healthy in 3 s; reachable from this computer only; readiness in 3 s | The start |
| E-41 | A key put in through the existing route reaches the model; custom providers keep their model names | Keys without sharing |
| E-42 | With the parent channel, everything is gone 1 s after a `kill -9` of the starter | No watcher process |
| E-37, E-38 | All six runtimes work; other accounts by variable; `HOME` only for Antigravity's program | The environment |
| E-43, corrected by E-53 | A chat's stored ID finds its own files, but not everything a runtime writes: Grok and Claude also save command output under names without it | Removing test chats |
| E-53, E-54 | Grok works with a home of its own and the user's sign-in; Claude's command output can be sent elsewhere. With both, a long output and a background command left nothing behind on any of the four runtimes | Private vendor folders |
| E-55 | What stays in the vendors' own lists and logs | Limits |
| E-56 | Grok starts under a sandbox profile only with copied settings files; `strict` can't read the sign-in | Grok's private home; Limits |
| E-57 | Every vendor place with the ID of one of the 4984 chats that AutoByteus started on this Mac | The places in "Deleted by ID" |
| E-44 | Extension tools need an installation by the user | Built-in tools |
| E-45 | Which left programs survive a stop; where the isolated app keeps its data | Limits; the place of the data |
| E-49 | Stop, delete and archive are recorded in the run history; an idle shutdown is not | When an instance goes |
| E-50 | Killing only the server leaves its programs; the existing sweep, pointed at the instance, ends all. The existing record readers find a team's chats in another data folder | Forced stop; removing test chats |
| E-52 | An instance started with the environment rule below: healthy, the user's own settings kept, the app's own gone, no update checks. With a silent Qwen and a silent custom provider every other key was stored at once | The environment; the order of the keys |
| E-46 | The evaluator always used temporary data folders and saved results before the stop | The place of the data; the warning in both tools |

## Use Cases And Production Paths

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-014 First test on this node | New | none (by hand, E-28) | tool → `EvaluationInstances.start` → ready instance → `stop` | DS-001, DS-002 |
| UC-008 Test not possible | New | none | the tested agent's first message fails with the missing login or key; or a refusal | DS-001 |
| UC-007 Several at once | New | none | independent instances, up to 6 on a node | DS-001 |
| UC-009 App closed or killed during a test | New | none | parent channel, then the sweep at the next start | DS-003, DS-004 |
| UC-011 Work stopped or deleted | New | none | the minute sweep sees that the conversation ended | DS-004 |
| UC-012 Normal chats | Passing through | unchanged | agents without the tools see nothing | - |

## Task Design Health Assessment

- Change posture: `Feature`. Current design issue found: `Yes`, small: a server started by another process outlives it (E-42)
- Root cause classification: `Missing Invariant`; the fix belongs into `ServerProcessShutdown`, not into a new watcher
- Structural triggers: none. New area with one owner; wiring files get one line each. `build-studio-server.ts` is near the 500-line limit, so the
  composition gets its own file
- Deliberate deviations: `None`. Refactor needed now: `No`

## Data Contract

### Tools

```jsonc
start_evaluation_instance { "agentPackages": ["/abs/path/new-version"] }        // one or more package folders
→ {
    "instanceId": "ei_3f9a1c20be",
    "address": "http://127.0.0.1:62388",
    "credentialFile": "/…/autobyteus-evaluation-…-ei_3f9a1c20be/credential",       // a path, never the credential itself
    "nodeJsProgram": "/…/autobyteus-evaluation-…-ei_3f9a1c20be/node",              // runs a JavaScript file; nothing to install
    "memoryFolder": "/…/autobyteus-evaluation-…-ei_3f9a1c20be/server-data/memory", // what the tested agents did
    "agents": [{ "id": "invoice-checker", "name": "Invoice Checker" }],   // plus "loadIssue" when a file is broken
    "teams": [],
    "keysNotCopied": [{ "key": "Qwen", "reason": "The provider refused this key." }]   // only when there is one
  }
stop_evaluation_instance { "instanceId": "ei_3f9a1c20be" } → { "stopped": true }
```

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `agentPackages` | Folders with `agents/` or `agent-teams/`; used in place, so the caller gives copies it does not change during a test | caller | start |
| `instanceId` | Names one instance | start | stop, caller |
| `address`, `credentialFile` | How the caller's script reaches the instance's API | start | caller's script (part 2) |
| `nodeJsProgram` | A small program file that runs JavaScript with the app's own program (E-31). Not called `node`: that word means an AutoByteus server, also in `delegate_task` | start | caller's script |
| `memoryFolder` | Run records of the tests. The evaluator's scripts wait for an answer, find the members of a team and scan a run in these files | instance | caller |
| `agents`, `teams` | What the packages brought, with the IDs to start a run | instance | caller |
| `keysNotCopied` | Keys in use, or custom providers, that could not be put into the instance now, each with the reason in plain words, never the key. The instance works without them | start | caller, who tells the user when the tested agent needs that key (REQ-012) |

Checked against 28 evaluation runs in the evaluator's records (E-48): nearly all needed the address, scripts, run records and the ID of what was loaded. No run
asked whether a runtime is ready, so the answer has no such list. A missing login or key shows in the first message to the tested agent, and the caller tells the
user from that error. Models are not returned: the caller asks for those of the one runtime it uses.

Both descriptions say that a stop, also the automatic one after 60 minutes without activity, deletes everything in the instance: copy the results and transcripts
you need into your own work folder first, as soon as a run ends (E-46).

**Refusals:** `EVALUATION_INSTANCE_UNAVAILABLE`, whose text names which reason it is, so the agent can tell the user (CR-001) (this AutoByteus takes its models from another node's relay, such as one inside a computer, or runs without the Studio; or an application's agent asks, whose run has no conversation to stop or delete), `EVALUATION_INSTANCE_LIMIT_REACHED` (6 on this node), `EVALUATION_INSTANCE_PACKAGE_INVALID`, `EVALUATION_INSTANCE_START_FAILED` (with the last
log lines), `EVALUATION_INSTANCE_NOT_FOUND` (unknown, another run's, or already removed). A runtime without a login or key is no refusal: another one may do.
A refused start leaves nothing behind.

### Stored

`<temporary folder>/autobyteus-evaluation-<this node's ID>-<instanceId>/`, new and owner-only (0700). As with the isolated app of our
software tests, nothing is written into this node's data folder. The node ID in the name lets the sweep find its own leftovers, and only these. It holds `credential`, `node`, `server-data/`, `server.log`, `grok/` (Grok's home in a test), `claude-output/` (what Claude saves of commands), and with an added Antigravity account `agy`.
One record, `instance.json`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `pid` | The instance's process | start | the sweep at the next start |
| `vendorFolders` | For Claude, Codex and Antigravity the folder in which chats are kept | start | the removal of test chats |

Everything else (the calling root, the port) lives in memory: after a restart of the app no instance is usable, only removed.

### The instance's environment

The server reads a setting from its environment first, its settings file second (`config/app-config.ts:450`), and `AppConfig` keeps this node's environment up to date with every saved
setting. So the instance gets this node's environment, minus what must not go along, and its `.env` is an empty file that the server needs to exist. `ModelAccess` builds it in this order; the last entry wins:

| Step | Names | In the instance | Why |
| --- | --- | --- | --- |
| 1 | this node's whole environment, with its settings as they are now | kept | Agents run as in the app: `PATH`, proxies, addresses of local models, the default image model, Codex's sandbox, the runtimes' programs, and every setting the user added himself |
| 2 | every name starting with `AUTOBYTEUS_`, except `AUTOBYTEUS_COMPACTION_TRIGGER_RATIO` and `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`; `DATABASE_URL`, `DB_TYPE` | removed | What this app is and has: its folders, agents, skills, pairing. The two exceptions decide how an agent on the AutoByteus runtime keeps its conversation short, so a test needs them |
| 3 | every name in this node's settings file (`AppConfig.getConfigData()`) that holds a secret (`isSensitiveSettingName`) | removed | Old keys saved there. Keys go through the Key Vault only |
| 4 | what `RuntimeAccounts.launchFor(kind).build` adds and removes for Claude, Codex and Grok | applied | The account in use |
| 5 | `GROK_HOME`; `GROK_AUTH_PATH` | the instance's `grok/`; the sign-in file of the account in use: as step 4 set it, else `auth.json` in the user's Grok home | Everything Grok writes goes with the folder. The sign-in stays the user's one file, whose lock lies beside it, so both renew it in turn (E-53) |
| 6 | `CLAUDE_CODE_TMPDIR` | the instance's `claude-output/` | Claude saves command output there, outside the home and not found by the old rule (E-54) |
| 7 | `ANTIGRAVITY_CLI_COMMAND` | the file `agy`, only with an added account | The file applies everything `RuntimeAccounts` returns for Antigravity (`HOME`, `BASH_ENV`, and the credential variables it removes), then runs this node's program for Antigravity |
| 8 | `ENABLE_UPDATE_CHECKS`, `AUTO_UPDATE_AGENT_PACKAGES`, `AUTO_UPDATE_SKILL_SOURCES`, `AUTO_UPDATE_AGENT_RUNTIMES` | `false` | A test runs on the versions the app has, also on Docker and Windows, where a node installs them itself |
| 9 | `PRIVATE_NETWORK_VISIBLE`, `OWNER_RUN_NETWORK_VISIBLE`, `LOCAL_NETWORK_VISIBLE` | `false` | No other node may find an instance. The second is on when it is absent, so removing is not enough |
| 10 | `AUTOBYTEUS_SERVER_HOST`, `AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL`; `ELECTRON_RUN_AS_NODE` when the running program is Electron | set | The start itself |

A setting is passed on unless a step says otherwise, so no list of the settings that models need has to be kept up to date. A new setting that must not reach an instance needs the prefix `AUTOBYTEUS_`, or a row here.

Example: this node has `AUTOBYTEUS_SKILLS_PATHS`, `PRIVATE_NETWORK_VISIBLE`, `OPENAI_API_KEY`, `OLLAMA_HOSTS` and the user's own `HTTPS_PROXY` saved. The instance gets the last two (tried with invented values, E-52).

### Lifecycle

`starting → ready → removing → gone`. One removal, always the same order: end its process → delete its test chats → delete its folder.

**Ending the process:** ask it to stop and wait up to 20 s. The server itself may need about 14.5 s: 10 s to clean up, then it ends its programs (`docs/modules/agent_execution.md`,
"Bounded server shutdown"). Then by force: `terminateServerProcessTree` with the instance's `pid` ends every program below it, then the instance is killed (E-50). The start sweep ends a left process the same way.

| Removed when | Seen by |
| --- | --- |
| the agent calls `stop_evaluation_instance` | the tool |
| the start failed, or the instance ended by itself | the process owner |
| the conversation that started it was stopped, deleted or archived | the minute sweep, twice in a row, asks `InstanceCaller` (below) |
| nothing was written in it for 60 minutes | the minute sweep: newest change of its run records |
| the app closes | `close()`, all at the same time, within the 10 s this node has for its own end; what is left goes at the next start |
| the app was killed | the instance ends itself; the sweep at the next start deletes the rest |

**"The conversation has ended"** is a stored fact, not "no agent is running", and the app already has its one owner: `RootHistory.stateOf(root)` (`restart-resume/root-history.ts`) says `present`, `terminated`,
`archived` or `gone`. `InstanceCaller` only decides which root to ask for: at the start it notes the run or Team the calling agent runs in (`RunningAgents.rootOf`), or the Org around it (`containedInOf`). Every answer except
`present` means ended. When the question fails, the instance stays and the next minute asks again. An application's agent (`isOutsideCollaboration`) is refused at the start.

| What happens to the conversation | Recorded? | The instance |
| --- | --- | --- |
| Stop, delete, archive, its Task closed | yes | goes within two minutes |
| A delegated agent or team sleeps after 10 quiet minutes and wakes with the next message | no | stays; the 60-minute rule applies |
| The account is changed | no | stays, with the account it started with |
| The conversation's model is changed | yes, until its next message | goes when that message does not come within two sweeps; `stop` then answers `EVALUATION_INSTANCE_NOT_FOUND` |
| One member of a Team is stopped, the Team goes on | no | stays; the 60-minute rule applies |

### Data Contract Validation

| UC | Step | Served? |
| --- | --- | --- |
| UC-014 | Start with a package, run an agent through `address` with the credential from the file, read the records, stop | Yes; E-40, E-41, E-43 |
| UC-014 | Old and new version at the same time | Yes: two calls, two IDs. An instance holds what its packages bring, so old and new never share one |
| UC-008 | Codex or Grok signed out | Yes: Grok refuses the start, Codex fails its first turn; both name the missing sign-in (E-39) |
| UC-008 | No key for the AutoByteus runtime | Yes: the run is refused because no key is in use; the other runtimes stay usable |
| UC-008 | The Qwen key is refused, the tested agent uses Claude | Yes: the start goes on, `keysNotCopied` names Qwen |
| UC-007 | A seventh instance | Yes: refusal; the builder says so and tries later |
| UC-009 | Kill during a command | Yes: gone in 1 s (E-42); `pid` and `vendorFolders` are enough for the rest |
| UC-009 | Continue after a restart | `stop` answers `EVALUATION_INSTANCE_NOT_FOUND`; the builder starts a new one |

Changes the validation caused: a keeper process and a temporary Key Vault grant, both planned before, were dropped; `credential` became a file path;
the list of tools an agent misses was dropped, because the caller can compare two queries of the instance's API.

## Persisted Data / State Transition Decision

`Not Affected`. The new folder holds temporary data only; no existing data changes.

## Data-Flow Spine Inventory

| Spine | Scope | Use Cases | Attached At | Start | End | Governing Owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 Start | Primary | UC-014, UC-007, UC-008 | - | tool call | answer with address and what was loaded | `EvaluationInstances` |
| DS-002 Stop | Primary | UC-014 | - | tool call | process, chats and folder gone | `EvaluationInstances` |
| DS-003 The starter is gone | Bounded Local | UC-009 | DS-001 at the instance's process | parent channel breaks | server and its programs ended | `ServerProcessShutdown` in the instance |
| DS-004 Sweeps | Bounded Local | UC-009, UC-011 | DS-001 at `EvaluationInstances` | app start; every minute | forgotten instances removed | `EvaluationInstances` |

```text
DS-001  tool → EvaluationInstances → ModelAccess (what this node uses now) → InstanceProcess (start, healthy)
             → InstanceClient (keys, providers, packages) → answer
DS-002  tool → EvaluationInstances → InstanceProcess (stop) → RunRecords (chat IDs from disk) → VendorChats (delete) → folder deleted
DS-003  channel to the starter breaks → ServerProcessShutdown.request() → cleanup → end every started program → exit
DS-004  app start: each left folder → process gone? else end it → RunRecords → VendorChats → folder deleted
        every minute: InstanceCaller (conversation ended?), RunRecords (newest change over 60 minutes ago?) → DS-002
```

### Narratives

**Start.** The tool passes the calling run and the package folders. `EvaluationInstances` checks the folders and the limit, and registers the instance as
`starting`, so that every remover can see it. It makes the folder, a random credential and the environment (see "The instance's environment"). `InstanceProcess` starts the same program and server file
that run this node, on 127.0.0.1 and a free port, with the parent channel. When it is healthy, `InstanceClient` puts in the keys in use and
the custom providers, and loads the packages (order below). Before answering, `EvaluationInstances` checks that the conversation has not ended.
The whole start may take 50 s, because agents on Antigravity, Grok and DeepSeek Harness may give up a tool call after 60 s (`agent-tools-call-bound.ts`); measured without packages: 3 s. The parts with a limit of their own take 25 s together: 10 s for reading the keys, 15 s for the providers that are asked.
A start that takes longer is refused at once, and its removal goes on in the background.

**The accounts.** The account in use for Claude, Codex and Grok comes from `RuntimeAccounts` as environment variables. Antigravity's added account needs another `HOME`; that would sign out the others (E-38). So the
instance gets a small program file `agy` that applies the account for Antigravity alone, named in the existing setting `ANTIGRAVITY_CLI_COMMAND`.

**The keys.** Copied are the keyrings of this node that have a key in use, without the two only for our live tests (`TEST_ONLY_SECRET_IDS`), and the custom providers.
They are read all at the same time, with 10 s for all, because they may come from the node that shares its keys. Then, because the instance's Key Vault makes one change after another and asks Qwen inside its turn (`key-vault.ts:59`, `:176`):

1. every key except Qwen's, one after another; no provider is asked, so this takes less than a second
2. the packages; a broken one is refused here, without waiting for a provider
3. Qwen's key and the custom providers, all at the same time: each asks its provider, which ends after 15 s with a stored key or with the reason

So no key waits behind a silent provider (E-52). A key that can't be read or is refused does not stop the start: it is left out and named in `keysNotCopied`, which is written after the instance has answered for every key. Only when the instance
itself gives no answer within 20 s is a key named without knowing; the reason then says "not confirmed in time", and the key may work.
The instance stores them in its own encrypted Key Vault, as this node does, and they are deleted with its folder. They never appear in the
tool's answer, a command line, an environment variable or a log. After a power failure they stay in the folder until the app's next start, or until the computer empties its temporary folder.

**The test chats.** Claude, Codex, Antigravity and Grok keep a chat in the user's home. The first version deleted every entry with the chat's ID in its name. That misses what a runtime saves under a name of its own (CR-004). The rule now, in this order:

1. **Kept in the instance's folder**, wherever the vendor lets us name the place without touching the sign-in. It goes with the folder; nothing has to be found.
2. **Else deleted by the chat's complete ID**, in the known folders only.
3. **Never deleted:** a file that does not carry the ID. That a chat mentions a file does not prove that it made it (6 of 21 such files here are named by two chats). Such a rest is named under Limits.

| Runtime | In the instance's folder | Deleted by ID | Why not all in the folder |
| --- | --- | --- | --- |
| Grok | everything (`GROK_HOME`) | nothing | - |
| Claude | saved command output (`CLAUDE_CODE_TMPDIR`) | `projects/*/`, `session-env`, `file-history` (copies of edited files), `telemetry` | On macOS its sign-in belongs to the settings folder |
| Codex | nothing | its own `thread/delete`; after it, what that leaves: `generated_images`, `visualizations/*/*/*/`, `browser/sessions` | Its sign-in lies in the same folder |
| Antigravity | nothing | `conversations`, `brain`, `presence`, `annotations` (a chat's title) | Its folder moves only with `HOME`, and the sign-in with it (E-38); saved output lies in `brain/<ID>` (E-54) |

The places in "Deleted by ID" come from the names of all vendor files that carry the ID of a chat AutoByteus ever started here (E-57), not from one trial.

**Grok's private home** gets the user's settings by name; a missing one is skipped:

| How | Entries | Why |
| --- | --- | --- |
| Copied, links inside followed | `config.toml`, `requirements.toml`, `managed_config.toml`, `managed_config.sig.json`, `sandbox.toml`, `lsp.json`, `AGENTS.md`, `hooks-paths`, `disabled-hooks`, `team_hooks.json`, `team_hooks.sig.json`, and the folder `hooks` | With a sandbox profile, Grok refuses to start when most of these are links (AR-014, E-56). Copied for everybody, so there is one way. A copy may hold a key the user wrote into it; it is readable by him only (0600, folder 0700) and goes with the folder |
| Linked with the existing `linkSettings` | the folders `rules`, `skills`, `managed-skills`, `plugins`, `installed-plugins`, `agents`, `workflows`, `roles`, `personas` | Grok accepts these as links, and they can be large |

Not taken along: Grok's memory, so a test neither reads nor changes it; sign-ins of Grok's own MCP servers, because renewing a copy could end the user's; trusted folders, which our runs do not need (`GROK_FOLDER_TRUST=0`). The sign-in is never copied, for the same reason. Deleting the folder removes the links, never what they point to.

**Deleting by ID.** When the process has ended, `RunRecords` reads each chat's ID and
runtime from the instance's files: `run_metadata.json` of every agent run, delegated ones too, and the execution tree of every team run, whose members, former ones included, have their ID only there. Codex deletes its own (`thread/delete`), through this node's Codex client manager. It gets an account entry of its own (the instance's ID, with `CODEX_HOME` set to the folder in `vendorFolders`), so it never joins a running client of the user, and it works after a change of account; for Claude and Antigravity every entry with that ID in its name goes, in the
known folders only. Only complete IDs from these records are used, so no chat of the user can match. A chat that cannot be deleted is logged and left.

## Ownership Map

```text
EvaluationInstances (src/evaluation-instances/evaluation-instances.ts; planned)
- Decides: whether one may start, who may stop it, when a forgotten one goes; the order of start and removal
- Holds: the running instances (calling root, state, port, folder), in memory
- Starts: the minute sweep
- Used by: both tools, the composition (start sweep, close)
- Does not own: how a process starts (InstanceProcess), what model access is (ModelAccess), whose conversation it is (InstanceCaller), whether that has ended (RootHistory)

InstanceProcess (evaluation-instance-process.ts; planned)
- Decides: program, arguments, channel, health, stop with its limit and by force, whether a left process is really ours (`ps` shows the folder in the command of that `pid`)

InstanceCaller (evaluation-instance-caller.ts; planned)
- Decides: which root an instance belongs to
- Does not own: whether that root has ended (`RootHistory`, existing, unchanged)

RunRecords (evaluation-instance-run-records.ts; planned)
- Decides: which files of an instance's memory folder name a vendor chat, and when they last changed. Reads files only, so it works after a restart too
- Uses: the existing readers of these files, given the instance's memory folder

InstanceClient (evaluation-instance-client.ts; planned)
- Decides: nothing; speaks the instance's existing owner API: keys, custom providers, packages

ModelAccess (evaluation-instance-model-access.ts; planned)
- Decides: what an instance gets to reach models: keys in use, custom providers, the environment; which key is left out and why. Names the private vendor folders and the user's Grok home in it; the instance's folder file makes them, as it does for `agy`
- Reads: NodeKeyrings, LlmProviderService, RuntimeAccounts, AppConfig

VendorChats (vendor-chat-removal.ts; planned)
- Decides: where Claude, Codex and Antigravity keep a chat, and deletes the given ones. Grok is not its matter any more

ServerProcessShutdown (src/shutdown/server-process-shutdown.ts; existing, modified)
- Now: a stop comes from a signal or a message of the parent. After: also when the parent channel breaks
- Does not own: why the parent is gone
```

### Ownership Overlap Check

| Pass | Item | Owners | Verdict |
| --- | --- | --- | --- |
| 1 | Create for a run, remove when unused, sweep | `ComputerManager`, `EvaluationInstances` | Separate owners: containers in an engine against a child process; a change of one (images, kept computers) does not touch the other |
| 1 | Environment of a server process | `serverRuntimeEnv.ts` (desktop), `ModelAccess` | Separate owners: the desktop decides for its own server, in another package; the instance starts from what that server already has |
| 1 | Which account a runtime uses | `RuntimeAccounts` | One owner; `ModelAccess` only asks |
| 1 | Ending what a server started | `ServerProcessShutdown` | One owner, also for an instance; `EvaluationInstances` ends no agent program itself |
| 1 | Whether a conversation was stopped, archived or deleted | `RootHistory` | One owner, also for restarts and changes of account; `InstanceCaller` asks it (first version read the history itself, AR-010) |
| 1 | Which Org a run is in | `containedInOf` of the Org containers | One owner; asked as in `runtime-account-restart-composition.ts` |
| 1 | Which setting holds a secret | `isSensitiveSettingName` | One owner; `ModelAccess` asks it |
| 1 | Whether a run is live | `isRunActive` for computers | Not used here: an instance outlives a sleeping run |
| 1 | Ending a process tree | `terminateServerProcessTree`, the desktop's `forceStop` | The instance uses the first; the desktop is another package |
| 1 | Checking a package folder | `resolveAgentPackages` in `computers` | Separate owners: that one is about folders shared with a container; here the instance's import decides, plus "exists and is a folder" |

Pass 2 found nothing new.

## Interfaces And Dependencies

| Interface | Responsibility | Identity |
| --- | --- | --- |
| `InstanceCaller.rootOf(runId)` / `.hasEnded(root)` | the conversation behind an instance | run ID; root |
| `RunRecords.chats(memoryFolder)` / `.newestChange(memoryFolder)` | what an instance's files say | folder |
| `EvaluationInstances.start(runId, agentPackages)` / `.stop(runId, instanceId)` | one instance for one run | run ID; run ID with instance ID |
| `EvaluationInstances.sweepAtStart()` / `.close()` | end of the lifecycle around the app's own | - |
| `VendorChats.remove(chats, vendorFolders)` | delete exactly these chats | runtime with vendor chat ID |

| From (`src/`) | To | Spine step | |
| --- | --- | --- | --- |
| `agent-tools/evaluation-instances` | `evaluation-instances/evaluation-instances.ts` | DS-001, DS-002 | Allowed; the only way in |
| `evaluation-instances.ts` | the other files of its area | all | Allowed; nothing outside the area |
| `evaluation-instance-model-access.ts` | `secret-management/keyrings`, `secret-management/catalog`, `llm-management` (custom providers), `runtime-management/runtime-accounts`, `config`, `services/server-setting-secret-names`, `update-notifications/domain/settings` (names) | DS-001 environment and keys | Allowed, read only |
| `evaluation-instance-process.ts` | `shutdown/server-process-shutdown` (the words of the channel), `shutdown/server-process-tree-sweep` | DS-001 start, DS-002 and DS-004 end | Allowed |
| `evaluation-instance-folder.ts` | `runtime-management/runtime-accounts/account-folders/link-shared-entries` (`linkSettings`) | DS-001 Grok's private home, its folders | Allowed |
| `evaluation-instance-caller.ts` | types of `agent-collaboration/execution/domain` only | DS-001 last check, DS-004 | Allowed. `RunningAgents`, `RootHistory` and the Org of a run come in as functions |
| `evaluation-instance-run-records.ts` | `run-history/store` (`AgentRunMetadataStore`, `TeamRunExecutionTreeStore`), `agent-memory/store` (`AgentMemoryLayout`) | DS-002, DS-004 | Allowed, read only |
| `vendor-chat-removal.ts` | `runtime-management/codex/client` | DS-002, DS-004 `thread/delete` | Allowed |
| `compositions/evaluation-instance-composition.ts` | the area, and the owners above | wiring | Allowed. It passes in `RunningAgents.rootOf` and `.isOutsideCollaboration`, `restartResume.history.stateOf` and the Org containers' `containedInOf`, as `runtime-account-restart-composition.ts` does, and this node's ID (`remote-access/services/node-identity-service`) and whether this node is relayed (`relayedNodeSettings`) as plain values |
| `evaluation-instances/*` | `computers/`, `secret-management/sharing`, `credential-proxy` | - | Forbidden |
| any of the owners above | `evaluation-instances/*` | - | Forbidden |

Collaborators come through constructors from `compositions/evaluation-instance-composition.ts`. One process binding, as the other built-in tools have it
(`findAvailableAgentRuntimesService`): the tools find `EvaluationInstances` through it, set before any run can start; without it, for example in a standalone
application server, the tool answers that it is not available.

## File Mapping

All in `autobyteus-server-ts`.

| File | Change | Responsibility |
| --- | --- | --- |
| `src/evaluation-instances/evaluation-instances.ts` | Add | the owner: start, stop, sweeps, close |
| `src/evaluation-instances/evaluation-instance-process.ts` | Add | start, health, stop, left processes |
| `src/evaluation-instances/evaluation-instance-client.ts` | Add | calls to the instance |
| `src/evaluation-instances/evaluation-instance-model-access.ts` | Add; SR-051 | keys, providers, environment; **new:** steps 5 and 6 |
| `src/evaluation-instances/evaluation-instance-caller.ts` | Add | the calling root |
| `src/evaluation-instances/evaluation-instance-run-records.ts` | Add | chat IDs and the newest change, from an instance's files |
| `src/evaluation-instances/evaluation-instance-folder.ts` | Add; SR-051 | paths, `instance.json`, the empty `.env`, `credential`, `node`, `agy`; **new:** `grok/` with its copies and links, `claude-output/` |
| `src/evaluation-instances/vendor-chat-removal.ts` | Add; SR-051 | removing test chats; **new:** the added places, for Codex after `thread/delete`; **out:** all of Grok: its folder, its `CHAT_PLACES`, `removeGrokPrompts` |
| `src/evaluation-instances/evaluation-instance-calls.ts` | Add | inputs, answers, refusals, limits (6 at once, 60 min, 50 s to start, 20 s to stop) |
| `src/agent-tools/evaluation-instances/{evaluation-instance-tool-contract,evaluation-instance-tools,register-evaluation-instance-tools}.ts` | Add | names, descriptions, schemas; the tools on the AutoByteus runtime |
| `src/agent-tools/mcp/providers/evaluation-instance-tools-mcp-adapter-provider.ts` | Add | the same tools on the other five runtimes |
| `src/compositions/evaluation-instance-composition.ts` | Add | wiring |
| `src/startup/agent-tool-loader.ts`, `default-agent-tool-mcp-adapter-providers.ts`, `build-studio-server.ts` | Modify | one entry each |
| `src/shutdown/server-process-shutdown.ts` | Modify | a broken parent channel is a stop; then no result is sent |
| `docs/modules/evaluation_instances.md` | Add; SR-051 | this contract; the new rule and its limits (CR-003) |
| `docs/modules/agent_tools_mcp_server.md` | Modify | the two tools in "Supported Tool Families" (CR-002) |
| `docs/design/node_access_model.md` | Modify | NA-5 and NA-15: a node gives a launch credential to an instance it starts; NA-8: it lies in one owner-only file for the caller's script, opens only that instance, and goes with it. What protects the file and the instance's key database: the folder is for this user only (0700), and they are deleted with the instance. File tools are not closed for them: the calling agent's script has to read the credential, and a tested agent works with the user's rights (DEC-024) |
| `docs/modules/agent_execution.md` | Modify | "Bounded server shutdown": a broken parent channel also ends a server; `terminateServerProcessTree` also ends an instance |
| `docs/modules/{agent_tools,README}.md` | Modify | the new unit |
| `GLOSSARY.md` | Modify | "Evaluation instance" new; "Launch credential": also made by a node for an evaluation instance, where it lies in one owner-only file |

**Removal plan:** nothing in the app is replaced. From this branch's first version goes every deletion and rewriting in the user's Grok home, `prompt_history.jsonl` included. **Backward compatibility:** `N/A`.

## Options Not Taken

| Option | Why not |
| --- | --- |
| Keys through Key Vault sharing with a temporary grant (my first idea) | Sharing would have to be on for the whole app, or get a second kind of grant in security code; it does not work for a user whose app takes its keys from another node (E-41). Cost of the choice: the keys lie encrypted in the instance's folder while it lives |
| All models through this node's relay, as computers do | A relayed node sends every runtime through the relay: Claude and Codex would run differently than for the user, Antigravity would need an API key, and Anthropic does not allow passing the Claude login on (DEC-024) |
| Only the API keys through the relay, subscriptions direct (the user's question, 2026-12-29; E-47) | Gain: no key in the instance. But the relay has no such mix today; it does not cover custom providers or the keys for images, sound and search, so those would be copied anyway: two ways instead of one. It also needs the instance paired with this node. The gain is small, because the tested agent works on this computer with the user's rights either way |
| A list of ready runtimes in the answer (my first version) | No evaluation used one (E-48). It costs 3 s at each start and needs its own check for the AutoByteus runtime. Can be added later without changing the rest |
| A third tool "send a message to the tested agent" | Simpler for the builder, but the app would then own how a test talks and waits, and improving that would need an app release (REQ-019). It can come later without changing these two |
| The tools in an extension | One more thing the user has to install (REQ-023) |
| The instance's folder inside this node's data folder (my first version) | The user expects it apart from his real data, as with the isolated app of our software tests; an agent that searches the home folder would find it |
| An argument with which the caller names the data folder | Not needed: the caller copies what it wants to keep, and its test data and results lie in its own work folder anyway. A named folder would raise the question whether the app may delete it, with the keys in it. Can be added later as an optional argument |
| Finding Grok's saved output through the chat's own database, then deleting it | It reads a vendor's inner format, and a mention does not prove who made a file; a wrong guess deletes a file of the user (CR-004) |
| Deleting everything in the user's vendor folders that changed during a test | The user's own chats run at the same time |
| A watcher process beside each instance (the first prototype) | The parent channel does it with one reaction in the existing owner, and in 1 s instead of 6 s (E-42) |
| Reuse of computers | They need the Computer Engine and a sign-in inside (DEC-024) |

## Limits To Tell The User

- An instance keeps AutoByteus data apart, but it is not a locked box: the tested agent works on this computer with the user's rights (accepted, DEC-024).
- A test uses the user's subscription or keys, and its token use is not in his app's statistics.
- An agent that needs an MCP server, an integration, an extension or the app's browser does not have it in a test.
- A runtime's own subagents may leave a chat of their own in the vendor's folder (not with Grok).
- After a test, Antigravity's own list of conversations can keep one row with the beginning of the first message and the folder. Claude and Antigravity can keep the test folder's name in their logs, and Claude an empty project folder. No output of the tested
  agent was found there (E-54, E-55; AC-012, DEC-040). We do not edit a vendor's database.
- A test on Grok does not see what Grok remembers about the user (its memory), and Grok's own MCP servers that need a sign-in are not signed in.
- Who has set Grok's sandbox profile `strict` or `minimal`, or an own one based on them, can't test on Grok: Grok can then read a sign-in only in its own home, and says "Authentication required". Under the other profiles a test runs, but a sign-in that has to
  be renewed just then may not be saved, and he signs in to Grok again. The sign-in here lasts 60 days (E-56). Both hold in the app today for an added Grok account.
- After a force quit of the desktop app during a test, the app's own server can go on, as today without a test; the instance goes with that server (AC-013, DEC-039).
- A program that a tested agent detaches completely (its own session, for example a server started as a daemon) survives the stop, as it does in the app
  today; one started in the background with `nohup` and `&` does not (E-45). The evaluator's skill already looks for such programs by the test folder's path.

## Risks

| Risk | Handling |
| --- | --- |
| Linux and Windows are untried (E-31: same program and file; Windows runs the server in its Linux) | No code per system: program and server file are those of the running node. Linux is tried before the delivery of part 1. A real Windows PC is a condition of part 2 (DEC-038) |
| Real added accounts of Codex, Grok and Antigravity were not tried in an instance | The variables were followed (E-38) and work in the app (ticket 498). To test with real accounts where the user has them |
| A vendor changes where it keeps chats | One file knows the places; a missed chat is left, never a wrong one deleted. Grok cannot be missed this way: its whole home is private |
| A later Grok reads a new settings file that is not in the list | A test then runs without that setting; one list, named in the module document |
| Codex, Claude or Antigravity gets a new place for files of a chat | `probes/revision/chat-places.py` finds places with chat IDs from the records and is run again before a release that raises a runtime's version; what it can't see is output under other names, for that the probe with the long output |
| Private Grok home untried on Linux, with an added account, and when nobody is signed in | Tried on macOS with the default account. The other three are checked with the built app (Guidance, 4) |
| A new setting of the app reaches instances without anyone thinking of it | Harmless for how models are reached, which is the reason for the rule; the app's own state has the prefix `AUTOBYTEUS_`, and `docs/modules/evaluation_instances.md` names the table |
| Several instances need much memory (250 to 310 MB each, without agents) | Limit of 6; the builder stops one when its test is done |

## Design Walk

| UC | Walk | Result |
| --- | --- | --- |
| UC-014 | tool → package check → folder, credential → process → keys → package → answer; script runs the agent; stop → process, chats, folder | Every step has an owner |
| UC-008 | no login: the first message's error; a key that can't be put in: `keysNotCopied`; broken package: refusal and removal; instance ends while starting: refusal with log lines | Complete |
| UC-007 | two runs start at once: the limit is checked and the entry made in one step | Complete |
| UC-009 | app closed: `close()`; killed: DS-003, then DS-004. Restarted before the old one has ended: the sweep waits for `pid`, then ends it | First walk missed the last case; `pid` added to `instance.json` |
| UC-011 | conversation deleted while an instance starts: the check before the answer removes it | First walk missed it; check added |
| UC-011 | delegated builder sleeps after 10 minutes: no record of an end, the instance stays; stopped: record, gone within two sweeps | First version meant "no active run" and would have removed it (AR-006) |
| UC-009 | the instance hangs while stopping: 20 s, then its programs and itself by force; the app closes meanwhile: the app's own sweep ends all, the start sweep deletes chats and folder | First version killed only the server after 10 s (AR-005) |
| UC-014 | a team was tested: IDs of its members from the execution tree | First version read only `run_metadata.json` (AR-002) |
| UC-008 | Qwen gives no answer: the other keys are in at once, the start takes 15 s longer, `keysNotCopied` names Qwen alone | First version put them in side by side and would have named all (AR-011) |
| UC-014 | the user's own proxy setting reaches the tested agent | First version removed every saved setting (AR-012) |
| UC-014 | the tested agent prints a long output and starts a background server, on each of the four runtimes; stop; search home, caches and temporary folders for its text | First version left Grok's output (API-22) and Claude's (found while revising). Now nothing is left (E-54) |
| UC-014 | a user with a Grok sandbox profile tests on Grok | SR-051 linked the settings and Grok would not start (AR-014). With copies it starts and answers (E-56) |
| UC-014 | the tested agent on Codex makes an image; on Claude it changes a file | SR-051 left the image (AR-015) and Claude's copy of the changed file (found while revising). Both carry the ID and are deleted |
| UC-009 | the app is killed during such a test | The next start deletes the folder, and Grok's home and Claude's output with it; `instance.json` is needed only for the other chats |
| UC-012 | tools only for agents that list them | Unchanged |

## Guidance For Implementation

1. `ServerProcessShutdown`: the broken channel, with its test.
2. `src/evaluation-instances/` with a fake instance, then the real one.
3. The tools and their wiring; documents.
4. Proof with a built app, not only from source: AC-012, AC-013, AC-023; AC-025 for each runtime on macOS and Linux (Windows: DEC-038), with an added
   account where there is one, and for each runtime that the error of a missing login or key says what is missing (seen for Codex and Grok only). No real key in an instance (DEC-037).
5. For SR-051: `probes/revision/long-and-background.mjs` against the built server, now without `PRIVATE_FOLDERS`, because the instance itself has to set the folders. It writes a long output and starts a background command on each of the four runtimes and
   searches far more than the known places. Also: the user's Grok settings and sign-in file are unchanged after the stop; Grok on Linux; Grok when nobody is signed in still names the missing sign-in. Each agent also changes an existing file. A run on Grok with the sandbox profile `workspace`.
   Unit tests: settings files are copies and folders are links, a missing one is skipped, and deleting the folder keeps the user's; every added place is emptied of the test's ID and of no other.

`probes/revision/` holds the trials of E-50 to E-57. `probes/instance/` holds the prototype. Its `host.mjs` is the start in 60 lines; it is no code to copy: it has no refusals, sweeps or ownership.
