# Evaluation Instances

An **evaluation instance** is a second, temporary process of this node's server with an empty data folder, for testing agents,
agent teams and Agent Orgs (autobyteus-927). An agent starts one with `start_evaluation_instance`, runs its tests through the instance's own API
and removes it with `stop_evaluation_instance`. The instance runs in a light [sandbox](#sandbox) of the system: its agents see only
the instance's own programs and can't reach other instances, the user's projects or AutoByteus data (autobyteus-1050). It is no
box against hostile code: sign-ins, tools and network are this computer's, with the user's rights.

## TS Source

- `src/evaluation-instances/`: the area. `EvaluationInstances` (`evaluation-instances.ts`) is its owner.
- The sandbox, in the same folder: `evaluation-instance-sandbox.ts` (prepares it and tries it), `sandbox-folders.ts` (the folders
  rule), `macos-sandbox.ts` with `macos-commands/`, and `linux-sandbox.ts`.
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
| `answerFile` | This answer as a file of the instance, readable by this user only, so that a script is given the file and nobody types the answer. It goes with the instance |
| `appVersion` | The app's release, of the desktop app or a Docker node's server package; missing for a server run from source |
| `agentPackages` | The package folders in use, as absolute paths |
| `credentialFile` | A file with the credential of the instance's API, never the credential itself |
| `nodeJsProgram` | A program file that runs JavaScript with this node's own program |
| `memoryFolder` | The instance's run records |
| `workFolder` | An empty folder for the project the tested agent works on: a full copy (a clone, not a git worktree of the caller's) in a folder of its own there, given as the run's workspace. The caller reads it, and worktrees made beside it, from outside |
| `withoutSandbox` | Only when the computer can't make the sandbox: why. The instance's agents then see the whole computer, so one evaluation runs at a time |
| `agents`, `teams`, `orgs` | What the packages brought, with the IDs that start a run; `loadIssue` when a file is broken |
| `keysNotCopied` | Keys in use, or custom providers, the instance does not have, each with a reason; never the key |

An empty list is left out, by the [tool result rule](./agent_tools.md#tool-result-rule); in `answerFile` it is `[]`.

A package folder is taken by the rule of an import (`validatePackageRoot`), so the two can't differ. A test needs one with
`agents/`, `agent-teams/` or `agent-orgs/`. The folders are used in place, not copied.

`stop_evaluation_instance { instanceId }` answers `{ "stopped": true }`. Only the run that started an instance stops it.

A stop, also an automatic one, deletes everything in the instance. Both descriptions say so: copy results and transcripts into your
own work folder first.

Refusals, as `CODE: message`:

| Code | When |
| --- | --- |
| `EVALUATION_INSTANCE_UNAVAILABLE` | The message names the reason: this node takes its models from another node's relay; it runs without the Studio; the calling run has no conversation to stop or delete (an application's agent, or no live root of this node runs it); or the app is closing |
| `EVALUATION_INSTANCE_LIMIT_REACHED` | The node has 6 instances, for all conversations together. The message says how many of them are the calling conversation's: stop one of those when its test is done, and otherwise wait and try again for up to an hour. There is no queue and no limit per conversation |
| `EVALUATION_INSTANCE_PACKAGE_INVALID` | A folder is missing, is no agent package, or the instance can't load it |
| `EVALUATION_INSTANCE_START_FAILED` | The start failed or took over 50 s; with the last lines of the instance's log |
| `EVALUATION_INSTANCE_NOT_FOUND` | Unknown, another run's, or already removed |

A runtime without a login or key is no refusal: the first message to the tested agent says what is missing. A refused start leaves
nothing behind.

## The Folder

`<temporary folder>/autobyteus-evaluation-<node ID>-<instance ID>/`, new, owner-only (0700), never inside this node's data folder. It
holds `credential` (0600), `node` (the JavaScript program file), `server-data/` (the instance's data folder, with an empty `.env`),
`server.log`, `instance.json` (`{pid}`), `work/` (`workFolder`), once the instance is ready `answer.json` (0600, the start's
answer; `answerFile`) and, with an added Antigravity account, `agy`. For the sandbox it
also holds `sandbox` (what the system is told), `launch` (the program file that starts the server in it) and, on macOS,
`commands/`. Everything else (the calling conversation, the port) is in memory only.

The instance also has a temporary folder of its own, removed with it: on Linux `tmp/` in its folder, which the instance sees as
`/tmp`; on macOS `/private/tmp/<instance ID>/`, outside its folder because a Unix socket's path may have only 104 bytes there.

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
| 9 | With a sandbox: on macOS `PATH` (`commands/` first; at the end the folders only `/etc/paths` and `/etc/paths.d` name), `TMPDIR`, `CLAUDE_CODE_TMPDIR`, `TMUX_TMPDIR`, `CODEX_APP_SERVER_SANDBOX`; on Linux `TMPDIR` | set | See [Sandbox](#sandbox) |

A setting is passed on unless a step says otherwise. A new setting that must not reach an instance needs the prefix `AUTOBYTEUS_`,
or a row here.

## Keys

The instance copies the key of each organization in use (except test-only keyrings) and the custom providers.
A selected organization without a key is reported in `keysNotCopied`; it does not switch to another one.
Each copied key gets an organization in the instance through `POST /rest/vault/keyrings/:keyring/organizations`. Keys are read all at once (10 s for all; they may come from the node that shares its keys) and put into the instance's own Key Vault through its API:
every keyring key except Qwen's first, one after another; then the packages; then Qwen's key and the custom providers at once,
because each asks its provider. A key that can't be read or is refused does not stop the start: it is named in `keysNotCopied`.
"Not confirmed in time" means the instance gave no answer within 20 s; the key may work. Keys never appear in the tool's answer, a
command line, an environment variable or a log.

## Sandbox

The instance's server, its agents and everything they start run together in one sandbox: `sandbox-exec` on macOS, `bwrap` on Linux,
in Docker and in the Windows app's Linux environment. The server is started through the launch file. No setting turns it off.

**Programs.** `ps`, `pgrep`, `pkill`, `top` and `lsof` show only the instance's own programs, and a signal to another one is
refused. On Linux the sandbox has its own list of programs. macOS can't give a program its own list: the system's list is closed to
the instance, and `commands/` holds small programs named `ps`, `pgrep`, `pkill` and `top`, first on `PATH`. They are `dash`
scripts, and the rule that lets them start the real ones outside the sandbox names `dash`. They keep what can be signalled from
inside. `top` shows the computer's load and memory without a list of programs.

**Login shells** (macOS). A login shell would put the system's program folders before `commands/`, through `path_helper`, so the
profile refuses to run it. The system's shell files ask first whether it may run and skip it, and the shell keeps the `PATH` it
was given, in the node's order, not with the system's folders first. The folders only `path_helper` would have added are at the
end of that `PATH`.

**Temporary folder.** `TMPDIR` names the instance's own. The Mac's `mktemp` asks the system first, so `commands/` also holds a
small `mktemp` that gives a call without a template or a folder of its own (`mktemp`, `-d`, `-t <prefix>`) a template in
`TMPDIR`. Other calls run as they are.

**Codex** (macOS). A command sandbox of Codex's own would take its commands out of this one, and `ps` is refused inside it. So in a
sandboxed instance the Codex runtime runs with full access (`CODEX_APP_SERVER_SANDBOX=danger-full-access`), whatever this node's
setting says, and the instance's sandbox is around it. On Linux both work together and the setting is passed on.

**Closed** (refused on macOS, empty on Linux; nothing written there reaches the disk):

- every visible entry of the home folder, except `Library`, `Applications`, `snap` and `go`;
- `~/.autobyteus` and this node's data folder;
- registered workspaces outside the home folder;
- the folders of other instances: on macOS by their names, on Linux because the whole temporary folder is replaced. So on
  Linux a caller's own folder in `/tmp` is not there either: a run's folder belongs in `workFolder`.

**Opened again**, by name, with the links on the way:

1. the agent packages given to the start;
2. tool folders: every folder of `PATH`, and every value of a name ending in `_HOME` or of `GOPATH`; a `bin`, `sbin`, `.bin` or
   `condabin` folder counts with the folder above it;
3. files a setting of the environment names, with the folder of a program (and Antigravity's program of an added account), never a
   file in AutoByteus data;
4. settings that are links: `~/.<name>` and the links directly in such a folder, not deeper;
5. this node's program and its server's package. A packaged app holds its server, so only the app is opened. For a node
   run from source it is the checkout, and nothing around it; its data lies in the checkout and stays closed there;
6. the added runtime accounts (`agent-runtime-accounts`);
7. on Linux, the sockets of the display and of the SSH agent.

Points 1 to 4 never open the home folder or a data folder. Hidden folders of the home folder stay open: they hold the sign-ins and
settings. The rest of the computer (tools, settings, caches, network) stays as for the node.

**The check.** Before the start a shell that does nothing runs in the sandbox, at most 5 s. When that fails (no `bwrap`, a system
that refuses it, or what has to be closed can't be read), the instance starts without a sandbox and the answer says why in
`withoutSandbox`.

### Known Limits

- macOS: `killall` and `sudo` are refused. A literal `/tmp/x` is the computer's shared folder. A browser needs `--no-sandbox`. The
  names of other instances' folders can be listed, not opened. `launchctl list` still works. A program that makes its own sandbox
  (Codex, Swift, Claude's command sandbox) runs outside this one.
- macOS: any command run by `dash` reaches the real `ps`, `pgrep` and `top` (`dash -c '/bin/ps -ax'`), so it sees every program of
  the computer. A signal to them stays refused. `sh`, `bash`, `zsh` and Node are refused.
- macOS: a shell file of the user's own can still change `PATH`. One that puts `/bin` or `/usr/bin` before `commands/` brings
  the system's programs back: `pgrep` and `pkill` then fail, `mktemp` uses the user's shared temporary folder, and `ps` and `top`
  are refused (`zsh` goes on to ours). One that calls `path_helper` without asking first prints one line, `operation not
  permitted`, in each login shell, which then goes on with the same `PATH`.
- macOS: a program that asks the system itself for the user's temporary folder gets the shared one, not the instance's: Java
  (`java.io.tmpdir`), Swift's `NSTemporaryDirectory()`, and `mktemp` run by its full path (`/usr/bin/mktemp`).
- macOS: a program an agent left running in the background, such as a preview server, goes on after the instance is stopped or
  removed, still in its sandbox, until somebody ends it. On Linux it ends with the sandbox.
- Linux: `sudo` as a normal user is refused, because `bwrap` stops programs from gaining rights.
- A Docker node on a Linux host with AppArmor (Ubuntu, Debian) can't make the sandbox, also with the launcher's rights: its
  instances start without one and say so.
- Everywhere: `docker ps` and the ports on `127.0.0.1` are the computer's.
- The visible entries of the home folder are read once, at the start: a folder made there later is open to a running instance.
- A setting that is a link two or more levels below a hidden folder of the home folder is not opened.
- On macOS an instance started inside an instance gets its own sandbox instead of a second one around it. The first one's `ps` does
  not list it. The node that started it can end a stuck one, but not what that one had started. It closes the same folders, except
  registered workspaces outside the home folder that only the first node knows.
- A node whose data folder holds the server itself (run by hand without `--data-dir`) can't have it closed.

## Test Chats

Claude, Codex, Antigravity and Grok keep a chat, and other files, in the user's home. **The app deletes nothing there**: a test's
chats stay as every AutoByteus chat stays, since the app deletes a runtime's chat nowhere, also not with its own conversation. So a
test's chats and other files stay after the instance is removed, and can show in those runtimes' own lists. They can hold content of
the test, such as the messages sent in it, command output and generated files. The app does not use them. The other runtimes keep
their chats in the instance's folder, which goes with it.

## Lifecycle

`starting → ready → removing → gone`. One removal: end the process (asked over the parent channel, 20 s, then everything it started
and itself by force) → delete the temporary folder and the folder.

| Removed when | Seen by |
| --- | --- |
| The agent calls `stop_evaluation_instance` | the tool |
| The start failed, or the instance's server ended | the process owner |
| The conversation that started it was stopped, deleted or archived | the minute sweep, twice in a row |
| Nothing was written in its run records for 60 minutes | the minute sweep |
| The app closes | `close()`, all at once, at most 7 s; the rest at the next start |
| The app was killed | the instance ends through the broken parent channel ([Bounded server shutdown](./agent_execution.md)), on Linux also with its sandbox; the next start deletes its folders |

"The conversation has ended" means that the run history of the calling run or Team, or of the Org around it, no longer reads as
present (`RootHistory.stateOf`). A delegated agent that sleeps keeps its instance.
