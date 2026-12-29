# Design Spec: Evaluation Instance Tools (part 1 of autobyteus-927)

Two tools of the app: one starts a separate, temporary AutoByteus to test an agent in, the other removes it.

## Solution And Approval Basis

- Current solution revision ID: SR-046
- Approved requirements baseline: **not approved yet.** Part 1 of [requirements-doc.md](requirements-doc.md) is `Ready for Approval`
- Behavior-defining supplements: none for part 1 (no page changes)
- User approval of the design: `Pending`. The user, 2026-12-29: "After you finish the design, don't send to architecture review immediately … I want to review first."
- Design status: `Draft`, complete, waiting for the user
- Investigation notes: [investigation-notes.md](investigation-notes.md), E-28 to E-47
- Authorities read (2026-12-29): `references/design-principles.md`; project `DESIGN.md`; `docs/design/node_access_model.md`; headings of `references/design-examples.md`
- Conflicts with project principles: none

## Intended Change

An agent whose definition lists the tools can call `start_evaluation_instance` with one or more agent packages. The app starts its own
server a second time with an empty private data folder, gives it the model access this node uses now, loads the packages and
answers with an address and what is ready. `stop_evaluation_instance` removes all of it. The app removes a forgotten one itself.
What happens in between (messages, comparing, judging) is the calling agent's work, through the instance's normal API (part 2).

## Change Scope

- **In scope:** UC-014, UC-008, UC-007, UC-009 and UC-011 as far as they concern the instances. `autobyteus-server-ts` only: a new area
  `src/evaluation-instances/`, its two tools and their wiring, one reaction in the server's shutdown owner, documents.
- **Derived consumers:** `N/A`; no shared stored structure changes.
- **Deliberately left alone:** Key Vault sharing (E-41), the provider relay (it changes how Claude and Codex sign in), computers and
  their tools, runtime accounts (read only), the web UI (the normal tool card shows the call), `autobyteus-agents` (part 2).
- **Not given to an instance:** the user's agents, memory, projects, settings, MCP servers with their secrets, integrations, extensions, browser.
- **Follow-ups:** none new.

## Task Size And Architectural Risk

- Task size: `Medium`. About ten new small files in one new area, two tools, five wiring points, no page, no migration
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
| E-43 | One stored ID finds every file of a test chat | Removing test chats |
| E-44 | Extension tools need an installation by the user | Built-in tools |
| E-45 | Which left programs survive a stop; where the isolated app keeps its data | Limits; the place of the data |
| E-46 | The evaluator always used temporary data folders and saved results before the stop | The place of the data; the warning in both tools |

## Use Cases And Production Paths

| UC | Status | Current Path | Target Path | Spines |
| --- | --- | --- | --- | --- |
| UC-014 First test on this node | New | none (by hand, E-28) | tool → `EvaluationInstances.start` → ready instance → `stop` | DS-001, DS-002 |
| UC-008 Test not possible | New | none | `runtimes` in the answer names what is missing; or a refusal | DS-001 |
| UC-007 Several at once | New | none | independent instances, up to 6 on a node | DS-001 |
| UC-009 App closed or killed during a test | New | none | parent channel, then the sweep at the next start | DS-003, DS-004 |
| UC-011 Work stopped or deleted | New | none | the minute sweep sees that the run ended | DS-004 |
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
    "runtimes": [
      { "runtime": "claude_agent_sdk", "ready": true },
      { "runtime": "codex_app_server", "ready": false, "problem": "SIGNED_OUT" },
      { "runtime": "autobyteus", "ready": true }
    ]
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
| `runtimes[].problem` | `NOT_INSTALLED`, `SIGNED_OUT`, `NOT_CHECKED`, `NO_API_KEY` | instance, for `autobyteus` this node | caller, who tells the user |

Checked against what the evaluator does today (`live-checks.md`, 2026-12-29): it cannot work without `instanceId`, `address`, `credentialFile`, `memoryFolder` and, on a computer
without Node.js, `nodeJsProgram`. `agents`, `teams` and `runtimes` it could ask the instance for; they stay, because every test needs them, a broken file is seen at once,
and readiness takes several calls and does not list the AutoByteus runtime (E-40). Models are not returned: the caller asks for those of the one runtime it uses.

Both descriptions say that a stop, also the automatic one after 60 minutes without activity, deletes everything in the instance: copy the results and transcripts
you need into your own work folder first, as soon as a run ends (E-46).

**Refusals:** `EVALUATION_INSTANCE_LIMIT_REACHED` (6 on this node), `EVALUATION_INSTANCE_PACKAGE_INVALID`, `EVALUATION_INSTANCE_START_FAILED` (with the last
log lines), `EVALUATION_INSTANCE_NOT_FOUND` (unknown, another run's, or already removed). A runtime that is not ready is no refusal: another one may do.
A refused start leaves nothing behind.

### Stored

`<temporary folder>/autobyteus-evaluation-<this node's ID>-<instanceId>/`, new and owner-only (0700). As with the isolated app of our
software tests, nothing is written into this node's data folder. The node ID in the name lets the sweep find its own leftovers, and only these. It holds `credential`, `node`, `server-data/`, `server.log`, and with an added Antigravity account `agy`.
One record, `instance.json`:

| Field | Meaning | Written By | Read By |
| --- | --- | --- | --- |
| `pid` | The instance's process | start | the sweep at the next start |
| `vendorFolders` | Per runtime the folder in which its chats are kept | start | the removal of test chats |

Everything else (the owning run, the port, last use) lives in memory: after a restart of the app no instance is usable, only removed.

### Lifecycle

`starting → ready → removing → gone`. One removal, always the same order: ask it to stop (10 s, then by force) → delete its test chats → delete its folder.

| Removed when | Seen by |
| --- | --- |
| the agent calls `stop_evaluation_instance` | the tool |
| the start failed, or the instance ended by itself | the process owner |
| the run that started it has ended (stopped, deleted) | the minute sweep, twice in a row, because a change of account restarts a run |
| nothing was written in it for 60 minutes | the minute sweep: newest change of its run records |
| the app closes | `close()`, all at the same time |
| the app was killed | the instance ends itself; the sweep at the next start deletes the rest |

### Data Contract Validation

| UC | Step | Served? |
| --- | --- | --- |
| UC-014 | Start with a package, run an agent through `address` with the credential from the file, read the records, stop | Yes; E-40, E-41, E-43 |
| UC-014 | Old and new version at the same time | Yes: two calls, two IDs. An instance holds what its packages bring, so old and new never share one |
| UC-008 | Codex signed out: the first turn would fail late (E-39) | Yes: `runtimes` says it before the first run |
| UC-008 | No key for the AutoByteus runtime | Yes: `NO_API_KEY`; the other runtimes stay usable |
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
| DS-001 Start | Primary | UC-014, UC-007, UC-008 | - | tool call | answer with address and readiness | `EvaluationInstances` |
| DS-002 Stop | Primary | UC-014 | - | tool call | process, chats and folder gone | `EvaluationInstances` |
| DS-003 The starter is gone | Bounded Local | UC-009 | DS-001 at the instance's process | parent channel breaks | server and its programs ended | `ServerProcessShutdown` in the instance |
| DS-004 Sweeps | Bounded Local | UC-009, UC-011 | DS-001 at `EvaluationInstances` | app start; every minute | forgotten instances removed | `EvaluationInstances` |

```text
DS-001  tool → EvaluationInstances → ModelAccess (what this node uses now) → InstanceProcess (start, healthy)
             → InstanceClient (keys, providers, packages, readiness) → answer
DS-002  tool → EvaluationInstances → InstanceProcess (stop) → VendorChats (delete) → folder deleted
DS-003  channel to the starter breaks → ServerProcessShutdown.request() → cleanup → end every started program → exit
DS-004  app start: each left folder → process gone? else end it → VendorChats → folder deleted
        every minute: run ended, or 60 minutes without a change → DS-002
```

### Narratives

**Start.** The tool passes the calling run and the package folders. `EvaluationInstances` checks the folders and the limit, and registers the instance as
`starting`, so that every remover can see it. It makes the folder, a random credential, and the `.env` with the few settings by which models
are reached (local model addresses, Gemini project and option, search service). `InstanceProcess` starts the same program and server file
that run this node, on 127.0.0.1 and a free port, with the parent channel. When it is healthy, `InstanceClient` puts in the keys in use and
the custom providers, loads the packages, and reads which runtimes are ready. Before answering, `EvaluationInstances` checks that the run still exists.
The whole start may take 120 s; measured without packages: 3 s, readiness 3 s more.

**The accounts.** The environment of the instance is this node's own, without AutoByteus's settings and variables, and with the account in use for
Claude, Codex and Grok added by `RuntimeAccounts`. Antigravity's added account needs another `HOME`; that would sign out the others (E-38). So the
instance gets a small program file `agy` that sets it for Antigravity alone, named in the existing setting `ANTIGRAVITY_CLI_COMMAND`.

**The keys.** The instance stores them in its own encrypted Key Vault, as this node does, and they are deleted with its folder. They never appear in the
tool's answer, a command line, an environment variable or a log. After a power failure they stay in the folder until the app's next start, or until the computer empties its temporary folder.

**The test chats.** Claude, Codex, Antigravity and Grok also keep a chat in the user's home. Before the folder goes, the instance's own run records give
each chat's ID and runtime. Codex deletes its own (`thread/delete`); for the other three every entry with that ID in its name goes, in the
known folders only (E-43). Only complete IDs from these records are used, so no chat of the user can match. A chat that cannot be deleted is logged and left.

## Ownership Map

```text
EvaluationInstances (src/evaluation-instances/evaluation-instances.ts; planned)
- Decides: whether one may start, who may stop it, when a forgotten one goes; the order of start and removal
- Holds: the running instances (run, state, port, folder), in memory
- Starts: the minute sweep
- Used by: both tools, the composition (start sweep, close)
- Does not own: how a process starts (InstanceProcess), what model access is (ModelAccess)

InstanceProcess (evaluation-instance-process.ts; planned)
- Decides: program, arguments, channel, health, stop with its limit, whether a left process is really ours (pid and folder in its command)

InstanceClient (evaluation-instance-client.ts; planned)
- Decides: nothing; speaks the instance's existing owner API: keys, custom providers, packages, readiness

ModelAccess (evaluation-instance-model-access.ts; planned)
- Decides: what an instance gets to reach models: keys in use, custom providers, settings, environment with the accounts in use
- Reads: NodeKeyrings, LlmProviderService, RuntimeAccounts, AppConfig

VendorChats (vendor-chat-removal.ts; planned)
- Decides: where each vendor keeps a chat, and deletes the given ones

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
| 1 | Checking a package folder | `resolveAgentPackages` in `computers` | Separate owners: that one is about folders shared with a container; here the instance's import decides, plus "exists and is a folder" |

Pass 2 found nothing new.

## Interfaces And Dependencies

| Interface | Responsibility | Identity |
| --- | --- | --- |
| `EvaluationInstances.start(runId, agentPackages)` / `.stop(runId, instanceId)` | one instance for one run | run ID; run ID with instance ID |
| `EvaluationInstances.sweepAtStart()` / `.close()` | end of the lifecycle around the app's own | - |
| `VendorChats.remove(chats, vendorFolders)` | delete exactly these chats | runtime with vendor chat ID |

| From | To | |
| --- | --- | --- |
| `agent-tools/evaluation-instances` | `evaluation-instances/evaluation-instances.ts` | Allowed; the only way in |
| `evaluation-instances/*` | `secret-management/keyrings`, `llm-management`, `runtime-accounts`, `config` (read) | Allowed, only in `evaluation-instance-model-access.ts` |
| `evaluation-instances/*` | `computers/`, `secret-management/sharing`, `credential-proxy` | Forbidden |
| Any of these | `evaluation-instances/*` | Forbidden |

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
| `src/evaluation-instances/evaluation-instance-model-access.ts` | Add | keys, providers, settings, environment |
| `src/evaluation-instances/evaluation-instance-folder.ts` | Add | paths, `instance.json`, `.env`, `credential`, `node`, `agy` |
| `src/evaluation-instances/vendor-chat-removal.ts` | Add | removing test chats |
| `src/evaluation-instances/evaluation-instance-calls.ts` | Add | inputs, answers, refusals, limits (6 at once, 60 min, 120 s) |
| `src/agent-tools/evaluation-instances/{evaluation-instance-tool-contract,evaluation-instance-tools,register-evaluation-instance-tools}.ts` | Add | names, descriptions, schemas; the tools on the AutoByteus runtime |
| `src/agent-tools/mcp/providers/evaluation-instance-tools-mcp-adapter-provider.ts` | Add | the same tools on the other five runtimes |
| `src/compositions/evaluation-instance-composition.ts` | Add | wiring |
| `src/startup/agent-tool-loader.ts`, `default-agent-tool-mcp-adapter-providers.ts`, `build-studio-server.ts` | Modify | one entry each |
| `src/shutdown/server-process-shutdown.ts` | Modify | a broken parent channel is a stop; then no result is sent |
| `src/server-runtime.ts` (`configureFileToolDeniedPaths`) | Modify | the instances' key databases and credentials are closed to file tools, as this node's are |
| `docs/modules/evaluation_instances.md` | Add | this contract |
| `docs/design/node_access_model.md` | Modify | NA-5 and NA-15: a node gives a launch credential to an instance it starts; NA-8: it lies in one owner-only file for the caller's script, opens only that instance, and goes with it |
| `docs/modules/{agent_tools,README}.md`, `GLOSSARY.md` | Modify | the new unit; "evaluation instance" |

**Removal plan:** nothing in the app is replaced. **Backward compatibility:** `N/A`.

## Options Not Taken

| Option | Why not |
| --- | --- |
| Keys through Key Vault sharing with a temporary grant (my first idea) | Sharing would have to be on for the whole app, or get a second kind of grant in security code; it does not work for a user whose app takes its keys from another node (E-41). Cost of the choice: the keys lie encrypted in the instance's folder while it lives |
| All models through this node's relay, as computers do | A relayed node sends every runtime through the relay: Claude and Codex would run differently than for the user, Antigravity would need an API key, and Anthropic does not allow passing the Claude login on (DEC-024) |
| Only the API keys through the relay, subscriptions direct (the user's question, 2026-12-29; E-47) | Gain: no key in the instance. But the relay has no such mix today; it does not cover custom providers or the keys for images, sound and search, so those would be copied anyway: two ways instead of one. It also needs the instance paired with this node. The gain is small, because the tested agent works on this computer with the user's rights either way |
| A third tool "send a message to the tested agent" | Simpler for the builder, but the app would then own how a test talks and waits, and improving that would need an app release (REQ-019). It can come later without changing these two |
| The tools in an extension | One more thing the user has to install (REQ-023) |
| The instance's folder inside this node's data folder (my first version) | The user expects it apart from his real data, as with the isolated app of our software tests; an agent that searches the home folder would find it |
| An argument with which the caller names the data folder | Not needed: the caller copies what it wants to keep, and its test data and results lie in its own work folder anyway. A named folder would raise the question whether the app may delete it, with the keys in it. Can be added later as an optional argument |
| A watcher process beside each instance (the first prototype) | The parent channel does it with one reaction in the existing owner, and in 1 s instead of 6 s (E-42) |
| Reuse of computers | They need the Computer Engine and a sign-in inside (DEC-024) |

## Limits To Tell The User

- An instance keeps AutoByteus data apart, but it is not a locked box: the tested agent works on this computer with the user's rights (accepted, DEC-024).
- A test uses the user's subscription or keys, and its token use is not in his app's statistics.
- An agent that needs an MCP server, an integration, an extension or the app's browser does not have it in a test.
- A runtime's own subagents may leave a chat of their own in the vendor's folder.
- A program that a tested agent detaches completely (its own session, for example a server started as a daemon) survives the stop, as it does in the app
  today; one started in the background with `nohup` and `&` does not (E-45). The evaluator's skill already looks for such programs by the test folder's path.

## Risks

| Risk | Handling |
| --- | --- |
| Linux and Windows are untried (E-31: same program and file; Windows runs the server in its Linux) | No code per system: program and server file are those of the running node. The implementation tries both before delivery; it is a condition for this part, not a follow-up |
| Real added accounts of Codex, Grok and Antigravity were not tried in an instance | The variables were followed (E-38) and work in the app (ticket 498). To test with real accounts where the user has them |
| A vendor changes where it keeps chats | One file knows the places; a missed chat is left, never a wrong one deleted |
| Several instances need much memory (250 to 310 MB each, without agents) | Limit of 6; the builder stops one when its test is done |

## Design Walk

| UC | Walk | Result |
| --- | --- | --- |
| UC-014 | tool → package check → folder, credential → process → keys → package → readiness → answer; script runs the agent; stop → process, chats, folder | Every step has an owner |
| UC-008 | no login: `runtimes`; broken package: refusal and removal; instance ends while starting: refusal with log lines | Complete |
| UC-007 | two runs start at once: the limit is checked and the entry made in one step | Complete |
| UC-009 | app closed: `close()`; killed: DS-003, then DS-004. Restarted before the old one has ended: the sweep waits for `pid`, then ends it | First walk missed the last case; `pid` added to `instance.json` |
| UC-011 | conversation deleted while an instance starts: the check before the answer removes it | First walk missed it; check added |
| UC-012 | tools only for agents that list them | Unchanged |

## Guidance For Implementation

1. `ServerProcessShutdown`: the broken channel, with its test.
2. `src/evaluation-instances/` with a fake instance, then the real one.
3. The tools and their wiring; documents.
4. Proof with a built app, not only from source: AC-012, AC-013, AC-023; AC-025 for each runtime on macOS, Linux and Windows, with an added
   account where there is one. Real keys only through the test vault ([TESTING.md](../../../TESTING.md)).

`probes/instance/` holds the prototype. Its `host.mjs` is the start in 60 lines; it is no code to copy: it has no refusals, sweeps or ownership.
