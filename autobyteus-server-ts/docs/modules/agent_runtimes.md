# Agent Runtimes

## Reading one runtime

`list_available_agent_runtimes({runtime})` uses `readOne` to query just that
runtime, including the settings of models offered for new runs. A setting
has a name, type and, when available, values or bounds, default and description.
Omit the filter for the full list without settings.
Only a live provider limit marks a model `blocked`. A reported block can include a reset;
unknown usage is not a block. An unknown ID returns the known runtime names.
See [choosing a launch](agent_tools.md#choosing-the-launch-of-a-delegated-run).

## Scope

Reports, for the node it runs on, each external agent runtime's installed
version, update state and sign-in state: Codex, Claude, Antigravity, Grok and
DeepSeek Harness.
It also starts the vendor's own update and login commands. This is the server
side of Settings -> Agent Runtimes (see
[Settings](../../../autobyteus-web/docs/settings.md#settings-agent-runtimes)).

It also answers "what can run on this node now": every available agent
runtime with its offered models and its live usage limits, read with 0 tokens
(see [Available Agent Runtimes](#available-agent-runtimes)). That is the server
side of the opt-in tool `list_available_agent_runtimes` and of Settings ->
Model Routing -> "Agent runtimes now".

On a node that runs the AutoByteus server image, the node also installs and
updates its agent runtimes itself (see [Node Installs](#node-installs)).

Out of scope:

- Installing runtimes on other nodes (desktops, a server run from source). The
  user installs them; the page links to each vendor's official instructions.
- How runtimes are found and how they execute agents. The four existing
  resolvers are reused unchanged, so the page shows what agent runs use. A
  runtime installed while the server runs may need a restart to be found.
- Credentials. The vendor owns them. The server neither reads nor copies
  them. See the separate identity and terminal boundaries below.

## TS Source

- `src/runtime-management/agent-runtimes/agent-runtime-status-service.ts` —
  `AgentRuntimeStatusService`, the only public boundary. It owns the five rows
  (last results, current operation, `checkedAt`), runs the checks for each
  runtime on their own, allows one operation per runtime, enforces the
  agents-running rule, and stops its processes on `close()`. It also reports
  the node fact `signInBrowserAvailable()`, decided once at construction. For
  update notifications on nodes that check their runtimes it offers
  `listUpdateStates()`, `checkInBackground(kind)`, `runUpdate(kind)` and one
  update-state listener; see [Update Notifications](update_notifications.md).
- `sign-in-browser-availability.ts` — `isSignInBrowserAvailable(platform, env)`:
  whether a runtime's own login can open a browser on this node's desktop.
  macOS and Windows: yes. Otherwise yes only when `BROWSER`, `DISPLAY` or
  `WAYLAND_DISPLAY` is set (the AutoByteus server Docker image sets `BROWSER`,
  its VNC Chromium, and `DISPLAY`).
- `agent-runtime-installer.ts` — the port `AgentRuntimeInstaller` the status
  service updates and installs through: the newest version, `startUpdate`,
  `startInstall`, `startSwitchChannel` (each a `RuntimeInstallOperation` that
  settles `installed` with the version now in use, or `failed` with its text),
  and `skippedVersionOf(kind)` (a version that failed to start). It has two
  implementations: `user-installs.ts` (`UserInstalls`, the vendor's own update
  command and the strategy's newest-version source; it never installs) and
  `AgentRuntimeNodeInstalls` (below). The service applies one rule to an
  outcome in both: a success sets the installed version, and either outcome is
  followed by a re-check of that runtime.
- `agent-runtime-sign-in-reader.ts` — `AgentRuntimeSignInReader`, the one
  owner of "is this runtime signed in". It returns a server-internal
  `SignInReading` (`signedIn`, `signedOut`, `notRequired`, or `unknown` with a
  `detail`). The service and the Application launch-readiness adapter both use
  it.
- `agent-runtime-strategy.ts` and `strategies/*-agent-runtime-strategy.ts` —
  one strategy per runtime: finding the executable, a fresh `--version` read,
  the sign-in read, the newest-version source, the update command, the sign-in
  route and the install link. Strategies hold no state.
- `runtime-process-operation.ts` — one long vendor process (update or login).
  It strips ANSI from the output, caps it at 4 KB and keeps the latest line.
  Cancel sends SIGTERM, then SIGKILL after 3 s. It times out after 10 minutes.
- `runtime-command-runner.ts` (short commands, 10 s time-out),
  `runtime-source-fetch.ts` (HTTP, 10 s time-out), `runtime-version.ts`
  (the full version, `x.y.z` and any prerelease such as `0.2.2-rc.1`, read from version text without build metadata, and SemVer 2.0.0 precedence: a prerelease is older than its release; the Grok and Antigravity minimum-version gates use the same rule), `agent-runtime-types.ts`.
- `src/api/graphql/types/agent-runtimes.ts` — thin GraphQL resolver (studio
  server only).
- `src/compositions/agent-runtime-status-composition.ts` — builds the service
  and its `countRunningAgents(runtimeKind)` port, with the node installs when
  the server prepared them and `UserInstalls` otherwise, and re-checks a
  runtime whose copy the node installs switched at start. This signal calls
  `recheckChangedCopy`, not the scheduled check. If a check is in flight,
  the service immediately replaces it, reading both versions and the channel
  from the new copy. Only the replacement can finish the row and notify
  listeners. A page check also reads the account again; a background check
  still reads versions only.
  `build-studio-server.ts` prepares the node installs first
  (`prepareAgentRuntimeNodeInstalls`) and closes the service on server close.
- `src/runtime-management/agent-runtime-installs/` — the node installs (see
  [Node Installs](#node-installs)).

## Runtime authentication

On a node without a provider relay peer, Codex, Claude, Antigravity and Grok
use their own sign-in for checks, model lists and runs. DeepSeek Harness
uses the selected DeepSeek organization's key. Its row's nullable `key` gives
the organization label or the key problem. Other rows and all rows on relayed nodes return `key: null`.
The key is looked up only when a query selects it: a shared Key Vault can be
away, and the phone's reading of the accounts must not wait for it.
A relayed node uses the peer routing policy.

The Accounts column no longer writes an authentication choice. Old beta
settings may remain on disk but have no effect. Update server and web
together: the query now asks for `key { label problem { … } }` instead
of `auth`. See [Credential Proxy](credential_proxy.md#provider-relays).

## Runtime accounts

On a non-relayed node each supported runtime has its own list, beginning
with the user's normal sign-in. `runtime-management/runtime-accounts/`
owns `agent-runtime-accounts/accounts.json` under server data (0600).
It stores the selection and reported identities, not sign-in state or
credentials. Added accounts have their own private vendor home or config
folder. Only specified settings link to the user's normal folder.
Conversations are never shared between accounts, and nothing is written
into the user's normal folder. Deleting an account's folder never follows a
link. The account in use changes only on the user's word: by his own action on
Settings -> Agent Runtimes or the phone, or by an agent he asked
(`switch_agent_runtime_account`, see
[Agent Runtimes tools](agent_tools.md#agent-runtimes-tool)). Nothing switches by
itself. If the node cannot read the selection and an added folder exists, it
refuses a start rather than guessing.

Each run knows its process account (account, sign-in revision, identity)
before its program starts. Finishing a sign-in or saving a new identity
advances the revision. Codex shares an app-server by account, revision and
canonical working folder.

A run is **outdated** when its account is not in use any more, or when that
account was signed in again since (`RuntimeAccounts.isOutdated`). A reading
that finds another person after a sign-in also makes the runs started in
between outdated.

- **The stop.** After a Switch (the page's or an agent's; an asking agent on
  the switched runtime is stopped last, after its turn:
  [After an account change](restart_resume.md#after-an-account-change)), a
  sign-in on a listed line, such a reading
  and before Remove, `RuntimeAccountRestart` stops every outdated run of
  the runtime, idle or working, each through its owner: its live root, or
  `AgentRunService`. The interrupt waits at most 10 seconds for the
  program's answer, then the run is released. The mutation answers how
  many could not be stopped.
- **Continuing.** Runs that were working, and runs that had stopped at the
  usage limit of the account that was left, then continue by themselves with
  the account change notice, and so does an asking agent whose turn failed;
  idle ones are not woken. See
  [After an account change](restart_resume.md#after-an-account-change).
- **A run that could not be stopped** takes no input: a message is refused
  with an error. The user's Stop, or another Switch or Remove, ends it once
  its program answers.
- **The next input** starts the run on the account in use.
  `conversation_account.json` in the run's folder says on which account and
  identity its vendor conversation was begun. If that is another one, no
  program is asked to reopen it: the run continues in a new conversation
  whose first input tells the agent to read its work journal (the renewal
  of a lost session). A run nobody spoke with simply starts new, as at any
  start of such a run ([Run History](run_history.md)).
- **A start that a change overtook** is repeated by the owner of the start
  (`StandaloneAgentRunLifecycleService`, `ConfiguredAgentExecutionHandle`)
  before its message is posted, so the message arrives once, on the account
  in use.
- **An application's bound run** must stay live: it is started again right
  after the stop. The platform does not continue it. The application keeps its binding and event stream. If
  that start fails, the application can reopen its binding.

A failed turn stores only the opaque identity id, never an email. A card resolves
it from current node records; removing or replacing an identity removes
the old name from display. A limits reset must belong to the same identity.

## Per-Runtime Strategies

The Update column is a user install's update (`UserInstalls`); node installs
install the newest version instead (see [Node Installs](#node-installs)).

| Runtime | Sign-in read | Newest version from | Update | Sign in from the page |
| --- | --- | --- | --- | --- |
| Codex | app-server `account/read`: account → signed in; `requiresOpenaiAuth === false` → not required (page shows "–"); otherwise signed out | The tag `github.com/openai/codex/releases/latest` redirects to (`rust-v` stripped; no REST API quota, GitHub's `web` gate) | `codex update` | `codex login` |
| Claude | `claude auth status --json`, asked without inherited API keys, as agents are started (with one, Claude names the key and no email); JSON read whatever the exit code (signed out exits 1); without JSON, exit 0 + "logged in" text → signed in | `downloads.claude.ai/claude-code-releases/<channel>`, channel = `autoUpdatesChannel` in the user's Claude `settings.json` (`CLAUDE_CONFIG_DIR` or `~/.claude`), default `latest` | `claude update` | `claude auth login` |
| Antigravity | `agy login --status` for identity; `agy models` through `listAntigravityModels`; `AGY_SIGN_IN_REQUIRED` → signed out | the vendor updater manifest for the OS and CPU | `agy update` | `agy login` |
| Grok | Identity: `grok whoami` only on unified builds, otherwise ACP `_x.ai/auth/info`; `grok models`: "You are not authenticated." → signed out; other exit 0 → signed in | `grok update --check --json` on the installed channel; see below for the separate unified check | `grok update`; only **Switch** runs `grok update --channel unified` | `grok login --oauth` |
| DeepSeek Harness | on a non-relayed node, the organization's label, a key removal notice naming the organization, or another reason (no selection, vault unreachable, access key refused or sharing off), with **Open Key Vault**; on a relayed node, relay status | `npm view @deepseek-ai/dsh version` | `npm install -g @deepseek-ai/dsh@latest` | No: route `API_KEY_SETTING`, a pointer to Settings → Key Vault |

Grok 1.x treats `whoami` as a prompt. Only a successful `--version` reading
ending in `[unified]` permits the command. Otherwise a short ACP process
asks for the account email without opening a session. An unreadable identity
does not change the result of `grok models`. Both reads share a 15 s limit
or the caller's earlier deadline.

For Grok user installs the check's `latestVersion` is the only version used
for Update, automatic updates and notifications. When the check names
`stable` or `alpha`, the strategy also makes one anonymous GET of
`https://x.ai/cli/unified/latest` (10 s timeout). Only a version newer
than the **channel's latest** produces a note. A missing channel skips the
GET. A failed GET or unreadable version omits just the note.

Node installs use the same rule for offering unified. They read the active
program's `--version` through the shim: only a final `[unified]` means
unified. Other versions use stable, including 1.x reporting a cached
`[alpha]`. An unreadable version fails the check. The node asks xAI for
`/cli/stable` or `/cli/unified/latest` on x.ai. Update checks the channel
again before installing and never switches it. Missing Grok gets unified.

A failed own version source marks only that row `CHECK_FAILED` and keeps the
installed version. A failed sign-in read gives `UNKNOWN`.

## GraphQL API

- `agentRuntimes: [AgentRuntime!]!` — the five rows. `signInRoute` is
  `BROWSER`, `COMMAND_LINE` or `API_KEY_SETTING` (a provider key in the vault,
  DeepSeek Harness). It only reads, and never
  starts work. `checkInProgress: Boolean!` says whether the node is checking
  that row. The page uses it for **Check again** and fast polling.
  `accountChangeInProgress: Boolean!` says whether a Switch or Remove of one of
  that runtime's accounts runs, from before its first wait until just before it
  answers. A client that lost that answer waits for it to be false before it
  says which account is in use (the phone,
  [Accounts](../../../autobyteus-web/docs/remote_access.md)). An account's
  `CHECKING` means no reading yet, even if a version-only check has finished;
  a known account keeps its previous reading while a check runs.
  Each row's `updates` has the update state, `latestVersion` and two nullable
  fields: `channel` (which channel the latest version belongs to) and
  `newerChannel` (`channel`, `version`, `switchCommand` for display, null on node installs).
  Checks replace these together. A failed check or missing
  runtime clears them; a pending check may retain them but the page hides
  them. See [Switch for node and user installs](../../../autobyteus-web/docs/settings.md#settings-agent-runtimes).
- `agentRuntimeSignInBrowserAvailable: Boolean!` — whether this node's
  runtimes' own logins can open a browser on this node's desktop. Read only;
  fixed for the server's lifetime.
- `checkAgentRuntimes` — a user-started check. It clears finished results and
  starts a check for every runtime that is not already checking and has no
  running operation.
- `updateAgentRuntime(runtimeKind)` — starts the vendor update. Exit 0 with a
  newer version gives `SUCCEEDED` with `fromVersion` and `toVersion`, followed
  by an automatic re-check of that runtime that keeps the result. A failure,
  or exit 0 with the same version (for example Homebrew's "Claude is up to
  date!"), gives `FAILED` with the vendor's output.
- `switchAgentRuntimeChannel(runtimeKind: String!): Boolean!` — starts the
  channel switch only at the user's request. The server uses its own offer,
  not a command, channel or version from the client.
  The runtime must be installed, idle, have no running agents and have a
  current offer. For user installs Grok decides whether the account may
  switch; as with Update the command must exit 0 and install a newer version.
  A node uses the installation path below. A re-check keeps the result,
  including the reason for a refusal. No notification or automatic pass
  starts a switch.
- `accountsMode` and `accounts` describe the available lines. `SEVERAL`
  supports adding, switching and removing. `OWN_ONLY` offers just the
  user's normal line (including Antigravity outside macOS). `STATE_ONLY`
  offers no local action. `UNREADABLE` returns an empty list. The separate
  `agentRuntimeAccountIdentities` lookup starts no vendor process.
- `startAgentRuntimeSignIn(runtimeKind, accountId)` and
  `addAgentRuntimeAccount(runtimeKind)` run one vendor login in a PTY,
  never a shell. The node-gated `/ws/agent-runtimes/:kind/sign-in`
  terminal shares the last 64 KiB of output in memory between windows.
  No transcript or input history is stored or logged. Disconnect detaches;
  `endAgentRuntimeSignIn(runtimeKind)` cancels or closes the terminal.
  The node verifies the program group has ended before checking the
  sign-in, discarding an unconfirmed Add or reporting the outcome.
  An interrupted Add has a pending marker for cleanup on restart.
- `useAgentRuntimeAccount` checks the chosen sign-in before switching, then
  stops the runtime's outdated runs. It and the tool
  `switch_agent_runtime_account` are one switch,
  `AgentRuntimeStatusService.useAccount`; on a runtime nothing has checked since
  the start it reads the installed version first, so it also works when nobody
  opened the page. It answers `agentsNotStopped`, which does
  not undo the switch. The runs that were working, or had stopped at the usage
  limit, then continue
  ([After an account change](restart_resume.md#after-an-account-change)).
  `removeAgentRuntimeAccount` refuses the user's own or active account. It
  stops outdated runs first and refuses while one could not be stopped
  (`ACCOUNT_AGENTS_NOT_STOPPED`). Only then does it sign out and delete the
  account folder.
- `agentRuntimeInstallMode: AgentRuntimeInstallMode!` — `USER` (the user
  installs and updates them) or `NODE` (node installs). Read only; fixed for
  the server's lifetime.
- Each row also carries `skippedVersion { version }`, null unless the node
  skipped a version that did not start. Operations are `UPDATE`,
  `SWITCH_CHANNEL`, `INSTALL` (a missing runtime on a node) and `SIGN_IN`.
- Refusals carry `extensions.code`: `AGENT_RUNTIME_AGENTS_RUNNING`,
  `AGENT_RUNTIME_BUSY`, `AGENT_RUNTIME_NOT_INSTALLED`,
  `AGENT_RUNTIME_SIGN_IN_UNSUPPORTED`, `AGENT_RUNTIME_UNKNOWN` (only the five
  external runtime kinds are accepted), `AGENT_RUNTIME_VERSION_SKIPPED` (the
  newest version is the skipped one),
  `AGENT_RUNTIME_NO_NEWER_CHANNEL` (no current offer).

Remote and Docker node windows read the same query and run the same
operations on the node: a login started there opens in the node's own browser
(on a Docker node its VNC Chromium). The web client offers Sign in on a remote
node only when `agentRuntimeSignInBrowserAvailable` is true. It offers **Update**
on the desktop's own node, and in any window of a
node whose `agentRuntimeInstallMode` is `NODE`. The same windows offer
**Switch** when a newer channel is known. Only a remote window of a node
with user installs shows the command instead.

## Background Checks And Automatic Updates

On the desktop's own node, and on a node with node installs that is not a
temporary computer, the update-notifications pass checks each runtime at
its interval (default 60 minutes) with `checkInBackground(kind)`: the installed
and newest versions only, never the sign-in, skipped while the runtime is
checking or has a running operation, and keeping the page's finished update and
sign-in results. A newer version becomes an "Agent runtime update"
notification. With automatic updates for agent runtimes on, the pass updates
through `runUpdate(kind)`, the same path `updateAgentRuntime` starts: the same
refusals are returned as results (agents running → it waits and tries again at
the next pass; busy, not installed or a skipped version → nothing this time)
instead of thrown codes. With node installs a background check that finds a
runtime missing installs it, when the node installs allow it.

If a new version did not start, `listUpdateStates()` still reports it as the
newest. The notification keeps the failure until a newer version replaces it.

## Node Installs

`src/runtime-management/agent-runtime-installs/` (autobyteus-344). A node runs
them when `/opt/autobyteus/system-level` exists (every AutoByteus server image)
— `agent-runtime-node-policy.ts`, the one owner of that fact, of
`AUTOBYTEUS_TEMPORARY_COMPUTER=1` (a temporary computer's node, set by the host)
and of what follows from them: the install mode, whether the node checks its
runtimes, and the default of automatic runtime updates (on with node installs,
except on a temporary computer).

The store is `<data>/agent-runtimes/`:

- `bin/<command>` — one shim per command (`codex`, `claude`, `agy`, `grok`,
  `dsh`), the only way the server runs a runtime. `prepareAgentRuntimeNodeInstalls`
  puts `bin/` first on the server's `PATH` before anything else starts. A shim
  sets the vendor's self-update switch (`DISABLE_AUTOUPDATER`,
  `AGY_CLI_DISABLE_AUTO_UPDATE`, `GROK_DISABLE_AUTOUPDATER`) and runs the active
  copy: an image copy found on the start `PATH`, or a store copy (Codex and
  DeepSeek Harness with the private Node). Without a copy it exits 127 with
  "<command> is not installed on this node yet.".
- `<command>/<version>/` — store copies; `node/<version>/` — the private Node
  (pinned version and SHA-256 per platform, `private-node.ts`); `.staging/` —
  installs in progress. Each npm install has its own cache beside its folder
  (`<folder>.npm-cache`), removed with it whatever the outcome.
- `state.json` — per command the copy in use (`active`, with source and
  version) and, if a start check failed, `skipped` (version and
  `reason: "failedCheck"`). The reader ignores unknown fields and other
  skip reasons; the next atomic write leaves them out.

`AgentRuntimeNodeInstalls` (`agent-runtime-node-installs.ts`) owns it, one
queue per command. Installs of different commands run at the same time, so no
install shares or removes another's files:

- At start the shim runs the active store copy if its program exists,
  otherwise the image's copy. In the background the node selects the image
  over a working store copy only if it is newer, then rechecks a changed
  row. An unreadable version does not displace the active image. A working
  image is eligible even if a download of that version failed. Only a
  skip newer than the active version survives.
- An update installs the newest version into staging (`npm install` with the
  private Node into its own prefix; Antigravity with its vendor script
  `install.sh --dir`; Grok with xAI's installer), checks `--version` there, moves it to its version folder,
  switches the shim and checks `--version` through the shim. A version that
  fails either check is removed and skipped, and the copy in use stays or is
  switched back: the outcome is `failed` with "<command> <N> did not start on
  this node; <M> stays in use." (or "… is in use again."). A failed download
  sets no skip. Updates respect the skip; an explicit **Switch** can retry.
- A running agent may still load files from the replaced folder. The node
  removes unused folders before the next install of that command and at
  server start, sparing the copy the shim started with until the next such
  cleanup. Active Codex and DeepSeek Harness store copies move to the
  pinned Node. While a replaced copy of either remains, all private Node
  versions stay available too. At the next start the node removes unneeded
  Nodes once those folders are gone.
- Grok uses xAI's stable or unified install script with the exact version
  in an isolated staging home. Only the resolved program inside that home
  moves to `grok/<version>/grok`. Installs don't change the user's Grok home.
- Stopping a node install or reaching the time limit signals the installer
  and its downloads together (TERM, then KILL after three seconds). A timeout
  reports that it timed out, not the last progress line.
- A missing runtime is installed when automatic runtime updates are on and the
  node is not a temporary computer.

Besides xAI for Grok, the version sources are Antigravity's updater manifest
and the npm registry (`/<package>/latest`) for the other three runtimes. The catalog of the five is
`agent-runtime-install-catalog.ts`.

## Running-Agent Rule

Update is refused while the runtime has running agents. The count is the
process `AgentRunManager`'s active runs of that runtime kind: standalone runs,
team and Org members and Application agents, which run in the same manager
(autobyteus-80). `agent-runtimes/` does not import it; the composition supplies
the port.

## Application Launch Readiness

The launch check (`application-launch-host-capability-validator.ts`) runs at the
standalone host's start. In AutoByteus, opening, saving and starting an
application ask no agent runtime; a runtime that cannot run an application's
agent fails that agent's start or turn with its own reason (autobyteus-68,
[`application_orchestration.md`](./application_orchestration.md)). The check's
`application-provider-credential-readiness-adapter.ts` reads runtime sign-in
through `AgentRuntimeSignInReader` (built in
`create-application-orchestration-services.ts`) instead of running its own
commands: Codex per workspace, and Claude, Antigravity and Grok by their own
login, once per process and runtime (authority `runtime_sign_in`; autobyteus-774).
A signed-out or unknown reading is not configured, with its reason. A Claude
status read that times out takes 10 s and gives the reason "Command timed out
after 10000ms.". The check reports a runtime whose availability is signed out
(Antigravity's `agy models`) as `RUNTIME_AUTHENTICATION_UNAVAILABLE`, not as
unavailable, as normal launches do. On a relayed node the reader's relayed
reading decides: Antigravity requires the Gemini relay with an API key.

## Available Agent Runtimes

`src/available-agent-runtimes/available-agent-runtimes-service.ts` —
`AvailableAgentRuntimesService.read()`, the one boundary for the tool `list_available_agent_runtimes`
(`src/agent-tools/agent-runtimes/`, AutoByteus local tool and Agent Tools MCP
adapter) and the GraphQL query `availableAgentRuntimes: JSON!`
(`src/api/graphql/types/available-agent-runtimes.ts`; one JSON value, the
same report the tool returns, which the tool gives by the one tool result rule:
its null values are left out). The composition builds it from the same
strategies and sign-in reader as the status service and binds it until
`close()`. The folder `src/available-agent-runtimes/` (service, report,
`usage-limit-model-matching.ts`) sits above `runtime-management` and
`llm-management`, which it reads; neither imports it. Every call reads the runtimes again; nothing is cached, polled or
stored. Reads are single-flight: callers that arrive while a read is in
progress (several agents, the page) share it, so their runtime processes never
overlap. The answer resolves as soon as it is complete; the read stays the one
in progress until its client holds are released.

The failed-turn picker reads `switchProposal(root, agentRunId, turnId)`
([Model Routing](./model_routing.md)). While asking the router it shows a history pick.
It only preselects a listed model and never replaces the person's own choice.

`readRuntime(kind)` (autobyteus-646) reads one external runtime the same way,
its limits and models with their blocks, or `null` when it is not installed or
signed out. It gives a usage limit's scope and reset to the usage-limit detector
([run_events.md](run_events.md)), and it answers the limits read that the
Antigravity, Grok and Claude backends ask after a terminal turn error, to
classify it late (`ERROR_CLASSIFIED`). Codex classifies its own errors: a
usage-limit `ERROR` carries `error_kind: "usage_limit"` (`codexErrorInfo:
usageLimitExceeded`; `backends/codex/events/codex-error-kind.ts`).

**Available** means installed (`strategy.readVersion(...) !== null`, the
Agent Runtimes page's rule) and not known to be signed out. A runtime whose
sign-in could not be read is listed with `signIn: "not checked"`. For
AutoByteus, per provider kind:

| Provider kind | Listed when | Models |
| --- | --- | --- |
| Static, keyed (OpenAI, Anthropic, DeepSeek, …) | its key is configured | the AutoByteus catalog's models of that provider |
| Discovered, local (Ollama, LM Studio) | it answers with at least one model now | the reload's models; not answering, an error or a time-out → left out |
| Discovered, keyed (custom endpoint) | its key is configured | the reload's models; a failed reload (`ERROR` / `STALE_ERROR`) → `"unknown: <name> model list could not be read: <source's safe message>"`, a time-out → `"unknown: <name> model list timed out"`, no model → `"unknown: <name> model list could not be read: the endpoint listed no models"` |

Discovered providers are reloaded on every read through
`ModelCatalogService.reloadProviderModelCatalog(id, "autobyteus")` (the
settings' own reload; it refreshes the shared catalog, and a failed reload
keeps the previous rows for launch lists).

**Steps and caps.** All runtimes are read in parallel. Per runtime: install
(4 s) → sign-in (6 s) → models ‖ limits (8 s each), at most 18 s; AutoByteus:
provider list (4 s) → per provider its discovered models ‖ its usage (8 s
each), all providers in parallel. Each cap is a `ReadDeadline`
(`src/runtime-management/read-deadline.ts`, an end time) that every command,
probe, handshake and request inside the step shares: each gets its usual
time-out cut to the time left, and nothing starts once it has passed, so the
step's own processes stop. Codex requests race the deadline and release their
lease in `finally`. Callers without a deadline (this page, launch paths) keep
their usual time-outs.

**Failures.** Strategies' `readUsageLimits`, catalogs and provider readers
return their answer or throw; the service alone words a failed step (REQ-007):
"<subject> timed out" when `isDeadlineExceeded(error)` (or a provider reader's
time-out signal); "<subject> could not be read: <reason>" for an answer a
parser or reader classified as unusable (`UsageLimitsUnreadableError`,
`ProviderUsageUnreadableError`); otherwise "<subject> could not be read". The
error's own text is never shown. Subjects: "<Runtime> usage limits",
"<Runtime> model list", "<Provider> usage", "<Provider> model list".

**Time-outs.** A step stopped by its own deadline surfaces a
`DeadlineExceededError` (from `raceDeadline`, the command runner, or as the
`cause` of a helper's own time-out diagnostic). A command's bound is
`commandBound(deadline, usualMs)`: its usual time-out cut to the time left,
`byDeadline` when the time left set it. Only then is its time-out the step's;
an ordinary per-command time-out (e.g. Antigravity's 10 s `--help` probe) is an
ordinary failure ("could not be read"). The rule is never decided by reading
the clock afterwards (timers and `Date.now()` can disagree by a millisecond).

**Codex client hold.** After the install step the service holds the runtime's
shared client for the rest of the read (`AgentRuntimeStrategy.holdClient`, Codex
only: a home-folder lease taken without `acquire()`), so sign-in, models and
limits start the app-server once and no step meets another's close; the hold
is released when the read is done. When another Codex user of the same folder
is closing its app-server as the hold is taken, the hold is on the next
generation. The step that starts it waits for the close to end and then goes
on, and is not refused (autobyteus-43; see
[Codex Integration](./codex_integration.md#app-server-generations-per-folder)). A failed or timed-out step
gives: install → left out; sign-in → `signIn: "not checked"`; models →
`"unknown: …"` (an empty model list is never "no models"); limits →
`"unknown: …"`.

### Accounts and their limits

A limit belongs to the account it was read for; what can run now belongs to the
runtime. The service reads into that model (`runtime-reading.ts`:
`RuntimeReading` with the `AccountReading` of the account in use; an account
reading is made by `runtime-account-read.ts` in two steps, sign-in with the
reported identity recorded, then limits), and two answers are views of it:

- **By runtime** (`AvailableAgentRuntimesReport`): what this node can run now,
  with the limits of the account in use on the runtime's entry. Its readers ask
  exactly that: the page, the conversation cards, Model Routing, the launch
  usability rule, peers and every agent without the switch tool. It names no
  account.
- **By account** (`AccountsReport`, `readAccounts`, autobyteus-979): for an
  agent whose tools include `switch_agent_runtime_account`, on its own node. A
  runtime that runs on an account (its own sign-in, not an API key or a relay)
  holds `accountInUse` and `otherAccounts`, each with its own limits, and has no
  limits on its entry. The other accounts are read in parallel after the node's
  shared read, for that caller only, each within the sign-in and limits caps; an
  account that is signed out or cannot be read says so in its own place. They
  carry no models. Nothing is switched and no tokens are spent.

**Limits** (`AgentRuntimeStrategy.readUsageLimits`, parsers in
`usage-limits/`; plans, tiers, credits and vendor texts are dropped, and only
the by-account answer names accounts):

| Runtime | Source (0 tokens) | Limits | A model is blocked when |
| --- | --- | --- | --- |
| Codex | app-server `account/rateLimits/read` (home-folder app-server) | each window: "5-hour", "Weekly" (a model-specific entry adds " · <model>"); remaining = 100 − used % | its window is used up and the account has no credits; with credits, `limitsNote` says Codex runs on paid credits |
| Claude | Agent SDK `get_usage` control request on a query opened with an input that never yields (`claude/client/claude-sdk-control-query.ts`; model discovery uses the same query) | `rate_limits.limits[]`: "5-hour", "Weekly", "Weekly · <model>"; no plan limits (API key) → `not reported` | a covering limit is at 100 % |
| Antigravity | `agy -p "/usage" --output-format json` | each enabled bucket: "<group> · weekly" / "<group> · 5-hour" | its group (by the model families the group lists, or the group name; most specific wins) has 0 % left |
| Grok | ACP `_x.ai/billing` after initialize; only on method-not-found, `_x.ai/account/usage` on the same connection | Billing: "Billing period", reset at period end, remaining only with `creditUsagePercent`. Account plan: "Weekly" or "Monthly" for all models, remaining = 100 − `usedPercent`, reset at `resetsAtMs` (epoch milliseconds). No individual limits: not reported. Partial or unknown answer: could not be read. | reported usage reaches 100 %, even with pay-as-you-go enabled |

Remaining percentages are whole numbers rounded down (99.7 → 99); a limit's
exhaustion is decided on the unrounded value. A limit that maps to no offered
model covers no model. Only an unscoped limit covers the entire runtime. A limit names what it covers in its source's
terms (`appliesTo`): the whole runtime, model ids (Codex), or display-name
families (Claude, Antigravity; a family covers a model when its words appear in
the display name in order from the first word, and an id is never matched as
a family). Each model is given to its most specific family across all of the
runtime's limits; only then do the used-up limits block it. The service
derives each model's `blocked: {until, by}` (until the latest reset of the
used-up limits covering it). AutoByteus providers are read by
`src/llm-management/provider-usage/` (see
[LLM Management](llm_management.md#provider-usage)).

## Tests

- Unit: `tests/unit/runtime-management/agent-runtime-installs/` (the store,
  shims, state, private Node, catalog, policy and `AgentRuntimeNodeInstalls`
  over fake image programs, a fake Node tarball and fake installs; version
  order, a user's own installs, the update offer and automatic updates),
  `tests/unit/update-notifications/agent-runtime-rollback-notifications.test.ts`
  (C-11 with the real update pass),
  `tests/unit/runtime-management/agent-runtimes/` (the page's status service,
  its sign-in terminal and vendor processes),
  `tests/unit/runtime-management/runtime-accounts/`,
  `tests/unit/runtime-management/runtime-availability/` (the availability
  service, the probe time bound, read deadlines, each runtime's strategy, and
  `usage-limits/`, from the recorded answers in
  `tests/fixtures/usage-limits/`),
  `tests/unit/available-agent-runtimes/`
  (service, concurrency, matching, dependency direction),
  `tests/unit/api/graphql/agent-runtimes-page/agent-runtimes-resolver.test.ts`,
  `tests/unit/application-platform/`.
- E2E on a real studio server with scripted CLIs
  (`tests/fixtures/agent-runtimes-fake-cli.mjs`, selected through
  `CODEX_APP_SERVER_COMMAND`, `CLAUDE_CODE_EXECUTABLE_PATH`,
  `ANTIGRAVITY_CLI_COMMAND`, `GROK_BUILD_COMMAND`):
  `tests/e2e/runtime/agent-runtimes-page/agent-runtimes-graphql.e2e.test.ts` and
  `tests/e2e/runtime/agent-runtimes-page/agent-runtimes-running-agents.e2e.test.ts` (the latter
  needs `pnpm test:integration:prepare` for Brief Studio), and
  `tests/e2e/runtime/runtime-availability/available-agent-runtimes-graphql.e2e.test.ts` (AAR-01…06:
  the `availableAgentRuntimes` answer with 0 tokens, sign-in and install rules,
  step time-outs, the tool over Agent Tools MCP and shared reads, no secrets
  in any output, discovered providers; provider endpoints, LM Studio and a
  custom endpoint are answered by an in-process stub). Run them with a
  clean environment and a temporary `HOME`, so no real account is read.
- Live (gated, real signed-in CLIs, spends model tokens):
  `tests/e2e/runtime/runtime-availability/available-agent-runtimes-live-agents.e2e.test.ts`: per
  enabled runtime (`RUN_CODEX_E2E`, `RUN_CLAUDE_E2E`, `RUN_AGY_E2E`,
  `RUN_GROK_E2E`; AutoByteus with `RUN_LMSTUDIO_E2E` or `RUN_DEEPSEEK_E2E`, the
  key from `AUTOBYTEUS_TEST_VAULT`), LR-1 an agent without the
  tool cannot call it, LR-2 an agent with it gets the node's report, the same as
  the GraphQL read; LR-3 (`RUN_ROUTED_DELEGATION_E2E=1`) is Model Routing's busy-router
  fallback (see [Model Routing](model_routing.md)).
