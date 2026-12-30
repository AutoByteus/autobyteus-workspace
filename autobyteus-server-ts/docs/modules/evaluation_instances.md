# Evaluation Instances

An **evaluation instance** is a second, temporary process of this node's server with an empty data folder, for testing agents and
agent teams (autobyteus-927). An agent starts one with `start_evaluation_instance`, runs its tests through the instance's own API
and removes it with `stop_evaluation_instance`. It keeps AutoByteus data apart; it is not a locked box: a tested agent works on this
computer with the user's rights.

## TS Source

- `src/evaluation-instances/`: the area. `EvaluationInstances` (`evaluation-instances.ts`) is its owner.
- `src/agent-tools/evaluation-instances/` and `src/agent-tools/mcp/providers/evaluation-instance-tools-mcp-adapter-provider.ts`:
  the two tools.
- `src/compositions/evaluation-instance-composition.ts`: wiring.

## The Tools

Both are opt-in: an agent gets them only when its definition lists them. They work in both forms (native and Agent Tools MCP).

`start_evaluation_instance { agentPackages: [absolute folder, …] }` answers:

| Field | Meaning |
| --- | --- |
| `instanceId` | `ei_` and 10 hex characters |
| `address` | `http://127.0.0.1:<port>` |
| `credentialFile` | A file with the credential of the instance's API, never the credential itself |
| `nodeJsProgram` | A program file that runs JavaScript with this node's own program |
| `memoryFolder` | The instance's run records |
| `agents`, `teams` | What the packages brought, with the IDs that start a run; `loadIssue` when a file is broken |
| `keysNotCopied` | Keys in use, or custom providers, the instance does not have, each with a reason; never the key |

An empty list is left out, by the [tool result rule](./agent_tools.md#tool-result-rule).

The package folders (each with `agents/` or `agent-teams/`) are used in place, not copied.

`stop_evaluation_instance { instanceId }` answers `{ "stopped": true }`. Only the run that started an instance stops it.

A stop, also an automatic one, deletes everything in the instance. Both descriptions say so: copy results and transcripts into your
own work folder first.

Refusals, as `CODE: message`:

| Code | When |
| --- | --- |
| `EVALUATION_INSTANCE_UNAVAILABLE` | The message names the reason: this node takes its models from another node's relay; it runs without the Studio; the calling run has no conversation to stop or delete (an application's agent, or no live root of this node runs it); or the app is closing |
| `EVALUATION_INSTANCE_LIMIT_REACHED` | The node has 6 instances |
| `EVALUATION_INSTANCE_PACKAGE_INVALID` | A folder is missing, is no agent package, or the instance can't load it |
| `EVALUATION_INSTANCE_START_FAILED` | The start failed or took over 50 s; with the last lines of the instance's log |
| `EVALUATION_INSTANCE_NOT_FOUND` | Unknown, another run's, or already removed |

A runtime without a login or key is no refusal: the first message to the tested agent says what is missing. A refused start leaves
nothing behind.

## The Folder

`<temporary folder>/autobyteus-evaluation-<node ID>-<instance ID>/`, new, owner-only (0700), never inside this node's data folder. It
holds `credential` (0600), `node` (the JavaScript program file), `server-data/` (the instance's data folder, with an empty `.env`),
`server.log`, `instance.json` (`{pid, vendorFolders}`) and, with an added Antigravity account, `agy`. Everything else (the calling
conversation, the port) is in memory only.

The folder's path is longer than a Unix socket path may be, so on macOS and Linux an instance runs without its local control socket
and says so in its log. Nothing needs it: the instance gets its credential through its environment.

## The Instance's Environment

The server reads a setting from its environment first. So an instance gets this node's environment without what must not go along,
in this order; the last entry wins:

| Step | Names | In the instance | Why |
| --- | --- | --- | --- |
| 1 | This node's whole environment, with its settings as they are now | kept | Agents run as in the app: `PATH`, proxies, addresses of local models, default models, the runtimes' programs, the user's own settings |
| 2 | Every name starting with `AUTOBYTEUS_`, except `AUTOBYTEUS_COMPACTION_TRIGGER_RATIO` and `AUTOBYTEUS_ACTIVE_CONTEXT_TOKENS_OVERRIDE`; `DATABASE_URL`, `DB_TYPE` | removed | What this app is and has: its folders, agents, skills, pairing. The two exceptions decide how an agent on the AutoByteus runtime keeps its conversation short |
| 3 | Every name in this node's settings file that holds a secret (`isSensitiveSettingName`) | removed | Keys go through the Key Vault only |
| 4 | What `RuntimeAccounts.launchFor(kind).build` adds and removes for Claude, Codex and Grok | applied | The account in use |
| 5 | `ANTIGRAVITY_CLI_COMMAND` | the file `agy`, only with an added account | The file applies what `RuntimeAccounts` returns for Antigravity (its `HOME`, among others) to Antigravity's program alone; a changed `HOME` for the whole instance would sign out the other runtimes |
| 6 | `ENABLE_UPDATE_CHECKS`, `AUTO_UPDATE_AGENT_PACKAGES`, `AUTO_UPDATE_SKILL_SOURCES`, `AUTO_UPDATE_AGENT_RUNTIMES` | `false` | A test runs on the versions the app has |
| 7 | `PRIVATE_NETWORK_VISIBLE`, `OWNER_RUN_NETWORK_VISIBLE`, `LOCAL_NETWORK_VISIBLE` | `false` | No other node may find an instance |
| 8 | `AUTOBYTEUS_SERVER_HOST`, `AUTOBYTEUS_LAUNCH_OWNER_CREDENTIAL`; `ELECTRON_RUN_AS_NODE` under Electron | set | The start itself |

A setting is passed on unless a step says otherwise. A new setting that must not reach an instance needs the prefix `AUTOBYTEUS_`,
or a row here.

## Keys

Copied are the keyrings with a key in use, without the two only for our live tests, and the custom providers. They are read all at
once (10 s for all; they may come from the node that shares its keys) and put into the instance's own Key Vault through its API:
every keyring key except Qwen's first, one after another; then the packages; then Qwen's key and the custom providers at once,
because each asks its provider. A key that can't be read or is refused does not stop the start: it is named in `keysNotCopied`.
"Not confirmed in time" means the instance gave no answer within 20 s; the key may work. Keys never appear in the tool's answer, a
command line, an environment variable or a log.

## Test Chats

Claude, Codex, Antigravity and Grok also keep a chat in the user's home; the other runtimes keep their chats in the instance's folder.
The rule: **the app deletes the chat, found by its complete ID in the runtime's chat folders. Everything else a runtime saves stays
as it is.** We do not control what these programs save and where.

When an instance's process has ended, the chat IDs are read from its run records (every agent run, and every team member, former ones
included). Codex deletes its own (`thread/delete`); for the others, every entry with a complete ID in its name goes, in that
runtime's known chat folders only. A chat that can't be removed is logged and left.

What stays, as after every normal chat, and can hold content of the test:

- long command output (Grok, Claude), generated images (Codex), copies of changed files (Claude);
- the beginning of the first message and the working folder, in Antigravity's own list of chats (`conversation_summaries.db`);
- every message sent in the test, in Grok's own list (`prompt_history.jsonl`);
- folder names in the runtimes' logs, and empty project folders.

The app does not use these files and does not edit them.

## Lifecycle

`starting → ready → removing → gone`. One removal: end the process (asked over the parent channel, 20 s, then everything it started
and itself by force) → delete the test chats → delete the folder.

| Removed when | Seen by |
| --- | --- |
| The agent calls `stop_evaluation_instance` | the tool |
| The start failed, or the instance's server ended | the process owner |
| The conversation that started it was stopped, deleted or archived | the minute sweep, twice in a row |
| Nothing was written in its run records for 60 minutes | the minute sweep |
| The app closes | `close()`, all at once, at most 7 s; the rest at the next start |
| The app was killed | the instance ends through the broken parent channel ([Bounded server shutdown](./agent_execution.md)); the next start deletes its chats and folder |

"The conversation has ended" means that the run history of the calling run or Team, or of the Org around it, no longer reads as
present (`RootHistory.stateOf`). A delegated agent that sleeps keeps its instance.
