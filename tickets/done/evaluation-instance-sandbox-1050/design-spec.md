# Design: evaluation instances in a light sandbox (autobyteus-1050)

Paths are in `autobyteus-server-ts/` unless said otherwise.

## Solution And Approval Basis

- Current solution revision ID: `SR-008` (how login shells on the Mac find our commands; the rest is SR-005, which passed ARCH-REV-003)
- Approved requirements: `requirements-doc.md` at `SR-001`, approved by the Solution Designer within the direction, the user informed on 2026-12-31
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md` (P-numbers below are its findings)
- Authorities read (2026-12-31): `design-principles.md`, repository `DESIGN.md`, `design-review-report.md` (ARCH-REV-001, 002); `design-examples.md`: contents only
- Conflicts with project principles: none

## Current-State Read

`EvaluationInstances.bringUp` (`src/evaluation-instances/evaluation-instances.ts:178-232`) makes the folder, builds the environment, starts the process, fills it and answers. `EvaluationInstanceFolder` owns the paths, `EvaluationInstanceProcess` the child process (`spawn` of the node's own program with an `ipc` channel, `evaluation-instance-process.ts:58-76`), `EvaluationInstanceModelAccess.environment` the environment. One removal ends the process and deletes the folder. A sweep at the start of the app finds left folders by name and their process by `ps` with the folder in its arguments (`:110-115`). These owners stay; the sandbox is a new concern the start uses.

## Task Size And Architectural Risk (Mandatory)

- Task size: `Medium`. One area of the server: four new files and three shell programs, small changes in eight existing source files, texts and tests.
- Architectural risk: `High`. It changes what an instance's programs may see and reach, how its process is started on three systems, and a tool's answer.
- Escalation trigger: a runtime or an everyday command that does not work in the sandbox; the real Linux app image not starting in it (R-1); a need for more rights on the host.

## Architecture Investigation Evidence

| Source | Observation | Decision supported |
| --- | --- | --- |
| P-1, P-2 | The Mac form works with four runtimes | Mac profile, environment names |
| P-3, P-19 | `ps` replaced by own small programs, first on `PATH` also in login shells | `macos-commands/`; `path_helper` may not run |
| P-5 | A sandbox inside: let `sandbox-exec` through | Profile rule; Codex full access on the Mac |
| P-6 | Reopened folder in a closed one | "open again" list, metadata of the folders above |
| P-7 | The log must be inside the instance | `logFile` stays where it is |
| P-8 | A launch file keeps the pid and the parent channel | One `launcher`, the process owner stays free of sandbox knowledge |
| P-9, P-10, P-12 | `bwrap` works in our image, in WSL and with our installed Ubuntu app's permission | Linux form |
| P-11, P-13 | It can be refused | The check before the start, `withoutSandbox` |
| P-14 | The corrected folders rule on an invented home: links, tools, programs and files named by settings, and what must stay closed; the same result on the Mac and in our Linux image; on the Mac also for an instance started inside an instance | The folders rule, both forms |
| P-16 | A real server inside an instance's instance on the Mac; ending it from outside its sandbox | "Closed" includes the name patterns; `(target children)` |
| P-15 | On the Mac the target "others" leaves out programs of the same process group; the app and all its instances share one | `(target others) (target pgrp)` in the profile |

## Intended Change

Start the instance's server through a launch file that puts it, and with it all it starts, into the system's own light sandbox: `sandbox-exec` on the Mac, `bwrap` on Linux and in the Windows app's Linux environment.

## Change Scope (Mandatory)

- In scope: UC-001 to UC-007; `src/evaluation-instances/`, its composition, its tool text, one build script line, the module document, the glossary, tests.
- Derived consumers of the tool's answer: agents only (the answer goes through as an object); none in code besides the tool and its tests.
- Deliberately left alone: `evaluation-instance-contents.ts`, the client, the caller, the Docker launcher and image, ordinary agent runs.
- Overlap with autobyteus-927: words of `EVALUATION_INSTANCE_LIMIT_REACHED`, the start tool's description, one row of the module document. Whoever merges second takes both.
- Follow-ups: FU-001, FU-002.

## Terminology

- **Closed:** can't be read or written inside the sandbox (on Linux it looks empty).
- **Opened again:** a folder or a file inside a closed folder that the instance needs.

## Use Cases And Production Paths (Mandatory)

| UC | Status | Current path | Target path | Spines |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | tool -> `EvaluationInstances.start` -> `bringUp` -> process -> fill -> answer | the same; before the process, `EvaluationInstanceSandbox.prepare`; the process starts through its launcher; the answer adds `workFolder` | DS-001, DS-002 |
| UC-002 | New | agent's shell -> system `ps` | Mac: shell -> our `ps` -> the real one -> own pids; Linux: the real one in its own process list | DS-003 |
| UC-003, UC-004 | New | no separation | every file access and signal is decided by the sandbox the server was started in | DS-003 |
| UC-005 | Changed | evaluator reads the folder; stop | same, and `workFolder`; the removal also deletes the temporary folder | DS-004 |
| UC-006 | New | - | `prepare` answers `withoutSandbox`; the process starts as today; the answer has the reason | DS-002 |
| UC-007 | Changed | sweep / close / next start -> `remove` | same; both folders go | DS-004 |
| UC-008 | Passing through | environment, keys, accounts | same; their folders are opened again | DS-001 |
| UC-009 | Passing through | `EvaluationInstanceRefusal` | same | DS-001 |

## Relevant Supplemental Task Artifacts

| Path | Relationship |
| --- | --- |
| `probes/macos/profile.sb`, `probes/macos/commands/` | Starting point of the shipped profile and programs |
| `probes/macos/two-instances.mjs`, `probes/linux/try.sh` | The proof to repeat with the real code |

## Task Design Health Assessment (Mandatory)

- Posture: `Feature`. Current design issue: `No`.
- Triggers checked: two systems with different means behind one need -> one owner with two forms, chosen in one place, both real. A growing start sequence in `bringUp` -> it gains one step and no sandbox knowledge. No new process-wide state.
- Deliberate deviations: none. Root cause: `No Design Issue Found` (a missing capability). Refactor needed now: `No`.

## Data Contract (Mandatory When The Change Stores Or Exchanges Data)

The answer of `start_evaluation_instance` (`StartedEvaluationInstance`, `evaluation-instance-calls.ts:60-74`) gets two fields. Read by agents. Shown to the user in words with the requirements message; no answer needed.

| Field | Meaning | Written by | Read by |
| --- | --- | --- | --- |
| `workFolder` (string, always) | A folder inside the instance for the projects the tested agent works on | `EvaluationInstances` from the folder | The evaluator |
| `withoutSandbox` (string, only when there is none) | Why the instance runs without the sandbox | `EvaluationInstances` from the sandbox owner | The evaluator |

- Present only when it applies, as `keysNotCopied` is today. No field says "with a sandbox": that is the normal case.
- `instance.json` stays `{pid}`.

```json
{ "instanceId": "ei_6a4f7c8b0a", "address": "http://127.0.0.1:58558",
  "workFolder": "/private/var/…/autobyteus-evaluation-<node>-ei_6a4f7c8b0a/work", "…": "…" }
{ "…": "…", "withoutSandbox": "bwrap: setting up uid map: Permission denied" }
```

### Data Contract Validation

| UC | Step | Served |
| --- | --- | --- |
| UC-001 | The evaluator knows where to put the project | Yes: `workFolder` |
| UC-004 | It knows that it may run several at once | Yes: no `withoutSandbox`; the tool text says so |
| UC-005 | It reads results | Yes: `workFolder`, `memoryFolder` |
| UC-006 | It knows the gap and the reason | Yes: `withoutSandbox` |

Checks run: P-1 used exactly this work folder with real agents. Changes caused: a parameter for the project was dropped (DEC-006).

## Persisted Data / State Transition Decision

`Not Affected`: an instance's folder is temporary; the record in it is unchanged.

## Data-Flow Spine Inventory

| ID | Scope | UC | Attached at | Start | End | Governing owner |
| --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary | 001, 006, 008, 009 | - | tool call | answer | `EvaluationInstances` |
| DS-002 | Bounded local | 001, 006 | DS-001 at `EvaluationInstanceSandbox` | folder and environment | launcher, or the reason why not | `EvaluationInstanceSandbox` |
| DS-003 | Primary | 002, 003, 004 | - | the agent's command | its result | the system's sandbox, with our small programs on the Mac |
| DS-004 | Primary | 005, 007 | - | stop, sweep, close, next start | no process, no folder | `EvaluationInstances` |

**Area:** `src/evaluation-instances/*`, the composition, the tool contract.

## Primary Execution Spine(s)

- DS-001: `tool -> EvaluationInstances.start -> bringUp -> EvaluationInstanceFolder.create -> modelAccess.environment -> EvaluationInstanceSandbox.prepare -> EvaluationInstanceProcess.start(launcher) -> healthy -> fillInstance -> answer`
- DS-003 (Mac): `agent's shell -> <instance>/commands/ps -> /bin/ps (outside the sandbox) -> kill -0 per pid (inside) -> /bin/ps -p <own> -> output`
- DS-003 (Linux): `agent's shell -> ps -> /proc of the sandbox`
- DS-004: `stop | sweep | close -> remove -> process.stop -> folder.remove`; next start: `sweepAtStart -> leftBy -> endLeft -> folder.remove`

## Bounded Local / Internal Spines

DS-002: `closed and opened folders -> the system's form (files, environment) -> check with a program that does nothing -> ready | withoutSandbox`. It matters because every way to fail ends in one place with one outcome.

## Spine Narratives (Mandatory)

- **DS-001.** After the environment is built, `bringUp` asks the sandbox owner to prepare. It gets either a launcher and some environment names, or a reason. With a launcher the process owner starts `launcher <program> <server file> …` instead of `<program> <server file> …`; nothing else in it changes, because the launch file replaces itself (`exec`): the pid, the parent channel, the log and the stop stay. `prepare` comes before the existing `assertStarting`, so an instance given up meanwhile starts nothing.
- **DS-002.** The owner works out what is closed and what is opened again, writes the system's file and the launch file into the instance's folder, and runs `/bin/sh -c :` through the launcher (at most 5 s). If anything on this way fails (no `bwrap`, the system refuses, the list of workspaces can't be read), the outcome is `withoutSandbox` with the last line the system said or the error's message.
- **DS-003.** On the Mac a program can't be given its own list of programs. So the system's list is closed to the instance, and three small programs named like the system's come first on `PATH`. Only they may start the real ones outside the sandbox; they keep the pids that can be signalled from inside, which are the instance's own. On Linux the sandbox has its own list, nothing is needed.
- **DS-004.** The folder owner deletes both folders, the temporary one first, so that a removal cut short is found again by the main folder's name. On Linux the end of the sandbox's first process also ends everything left in it.

## Ownership Map

```text
EvaluationInstanceSandbox (src/evaluation-instances/evaluation-instance-sandbox.ts; planned)
- Decides: which system's form; whether the sandbox works here; the reason when not
- Holds or writes: nothing after prepare; writes the form's files through the folder
- Used by: EvaluationInstances, DS-001
- Does not own: starting or ending the instance (EvaluationInstanceProcess), the paths (EvaluationInstanceFolder)

sandboxFolders (src/evaluation-instances/sandbox-folders.ts; planned)
- Decides: what is closed, what is opened again and which links stay usable, the same for both systems
- Used by: EvaluationInstanceSandbox

macosSandbox, linuxSandbox (src/evaluation-instances/{macos,linux}-sandbox.ts; planned)
- Decides: how the system is told; the system's environment names
- Used by: EvaluationInstanceSandbox
- Does not own: which folders

EvaluationInstanceFolder (src/evaluation-instances/evaluation-instance-folder.ts; existing, modified)
- Now: the paths and files of the instance's folder. After: also `work`, the own temporary folder and the sandbox's files
- Does not own: what those files say

EvaluationInstances, EvaluationInstanceProcess: existing, modified by one step and one input; nothing else moves.
```

## Off-Spine Concerns Around The Spine

| Concern | Spine | Serves | Responsibility |
| --- | --- | --- | --- |
| `macos-commands/ps`, `pgrep`, `top` | DS-003 | the tested agent | List own programs only |
| Registered workspaces | DS-002 | `sandboxFolders` | `WorkspaceManager.listRegisteredWorkspaceRootPaths()`, through the composition |

## Existing Capability / Subsystem Reuse Check

| Need | Existing | Decision |
| --- | --- | --- |
| Registered workspaces without side effects | `src/workspaces/workspace-manager.ts:236` | Reuse |
| Quoting for a shell file | `shellWord`, `evaluation-instance-folder.ts:20` | Reuse |
| Shipping files that are not TypeScript | `scripts/copy-build-assets.mjs` | Extend by one entry |
| A sandbox | searched `sandbox`, `seatbelt`, `bwrap`, `apparmor`: only Codex's setting and the installer's profile | Create |

## Main Domain Subject Naming Check

"Sandbox" is what the Task and the user call it. `withoutSandbox` reads as a sentence next to `keysNotCopied`. `workFolder` follows `memoryFolder`. No drift.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict |
| --- | --- | --- | --- |
| 1 | The instance's environment | `EvaluationInstanceModelAccess` (what reaches models), the sandbox forms (`PATH`, temporary folder, Codex mode) | Separate owners: the second set exists only when there is a sandbox. `EvaluationInstances` joins them, the sandbox's names last |
| 1 | Names of folders on disk | `EvaluationInstanceFolder` only; the Mac profile needs the name patterns of all instances | One owner: the folder file exports the two patterns' prefixes |
| 2 | nothing new | | settled |

## Ownership Boundaries

`EvaluationInstanceSandbox.prepare` is the only entrance to the folders rule and the two forms. `EvaluationInstanceProcess` learns only "a file to start through".

## Dependency Rules

| From | To | Allowed |
| --- | --- | --- |
| `evaluation-instances.ts` | `evaluation-instance-sandbox.ts` (type; the object comes from the composition) | Yes |
| `evaluation-instance-sandbox.ts` | `sandbox-folders.ts`, `macos-sandbox.ts`, `linux-sandbox.ts`; `evaluation-instance-folder.ts` (the folder); `evaluation-instance-process.ts` (type `InstanceProgram`) | Yes |
| `macos-sandbox.ts`, `linux-sandbox.ts` | `sandbox-folders.ts` (type of its result), `evaluation-instance-folder.ts` (the folder, `shellWord`, the name patterns) | Yes |
| `sandbox-folders.ts` | `evaluation-instance-process.ts` (type `InstanceProgram`); `evaluation-instance-folder.ts` (the name patterns, the folder's type) | Yes |
| the four sandbox files | `WorkspaceManager`, `AppConfig` | No: the composition gives the values |
| `evaluation-instance-process.ts`, `-folder.ts`, `-model-access.ts` | the four sandbox files | No |

All in one folder: the sandbox is one concern of this area and works on its folder and program types. A folder of its own would close a pair with the area (`check:module-cycles`; the reviewer tried both layouts: exit 1 with it, 0 without).

## Interface Boundary Mapping

```ts
// evaluation-instance-sandbox.ts
export type PreparedSandbox =
  | Readonly<{ launcher: string; env: Readonly<Record<string, string>> }>
  | Readonly<{ withoutSandbox: string }>;

export class EvaluationInstanceSandbox {
  constructor(dependencies: Readonly<{
    home: string;                                   // os.homedir()
    dataFolder: string;                             // this node's
    workspaces: () => Promise<readonly string[]>;   // listRegisteredWorkspaceRootPaths
    program: InstanceProgram;
    platform?: NodeJS.Platform;                     // tests only
  }>) {}
  prepare(input: Readonly<{
    folder: EvaluationInstanceFolder; packages: readonly string[]; env: NodeJS.ProcessEnv;
    /** Programs the instance runs that its environment does not name. */
    programFiles: readonly string[];
  }>): Promise<PreparedSandbox>;
}
```

- `EvaluationInstanceProcess.start` gets `launcher: string | null`.
- `EvaluationInstanceModelAccess.environment` also answers `antigravityCommand: string | null`: what the `agy` script runs, with an added account. In the environment that name already means the instance's own script, so `bringUp` passes the command as `programFiles`.
- `EvaluationInstancesDependencies` gets `sandbox: Pick<EvaluationInstanceSandbox, "prepare">`, required.
- The two forms are two functions with one shape: `(input: { folder, folders: { closed, links, openedAgain }, env }) => env additions`, writing their file and the launch file through the folder. Any platform but `darwin` and `linux`: `withoutSandbox: "There is no sandbox for this system."`

## Interface Boundary Check

Each is about one instance, given by its folder; no ambiguous selector.

## Subsystem / Final File Responsibility / Folder Mapping (Change Inventory)

| File | Change | What |
| --- | --- | --- |
| `src/evaluation-instances/evaluation-instance-sandbox.ts` | Add | `prepare`, the choice of the form, the check |
| `src/evaluation-instances/sandbox-folders.ts` | Add | The folders rule |
| `src/evaluation-instances/macos-sandbox.ts` | Add | Profile, commands, environment |
| `src/evaluation-instances/linux-sandbox.ts` | Add | `bwrap` arguments, environment |
| `src/evaluation-instances/macos-commands/{ps,pgrep,top,mktemp}` | Add | From `probes/macos/commands/`; `pkill` is the copy of `pgrep` under that name. `mktemp` (CR-001, CR-002): the system's passes over `TMPDIR` when a call names no template |
| `src/evaluation-instances/evaluation-instance-folder.ts` | Modify | `workFolder`, `temporaryFolder`, `launcher`, `sandboxFile`, `commandsFolder`; the two name patterns of all instances; `create` makes work and temporary folder; `remove` deletes both |
| `src/evaluation-instances/evaluation-instance-process.ts` | Modify | `launcher` input |
| `src/evaluation-instances/evaluation-instances.ts` | Modify | One step in `bringUp`, two answer fields |
| `src/evaluation-instances/evaluation-instance-calls.ts` | Modify | Two fields |
| `src/evaluation-instances/evaluation-instance-model-access.ts` | Modify | `antigravityCommand` in the answer of `environment` |
| `src/compositions/evaluation-instance-composition.ts` | Modify | Builds the sandbox owner; `program` once for both. Gets the workspaces from its input, given by `build-studio-server.ts` |
| `src/compositions/build-studio-server.ts` | Modify | Passes the workspace manager's list (line 365) |
| `src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts` | Modify | The start tool's text |
| `scripts/copy-build-assets.mjs` | Modify | One entry: `macos-commands` |
| `docs/modules/evaluation_instances.md`, `GLOSSARY.md` (repository root) | Modify | Sandbox section, folder, fields, known limits; the glossary entry says that it runs in a sandbox. The module document's "it is not a locked box" sentence is replaced |
| `src/evaluation-instances/evaluation-instance-{contents,client,caller,run-records}.ts` | Keep | |
| `tests/unit/evaluation-instances/*`, `tests/e2e/evaluation-instances/*` | Modify, Add | See Guidance |

## Applied Patterns

None beyond two functions of one shape.

## Legacy Removal Policy, Removal Plan, Compatibility

Nothing is replaced and no old path is kept. Starting without a sandbox is an approved behavior (REQ-008), not a compatibility path. No setting turns the sandbox off.

## Concrete Examples / Shape Guidance

### The folders rule (`sandbox-folders.ts`)

Proven by the prototype `probes/sandbox-folders.mjs` with `probes/try-folders.sh` (P-14); start from it. The result is `{ closed, links, openedAgain }`.

A name is followed step by step to its **real path**, and every **link** on the way is noted (`follow` in the prototype). What does not exist is left out. A step that can't be read for another reason counts as no link: inside an instance the closed folders answer "not permitted", and they must stay closed for an instance started there.

**Closed**, by real path:
1. every entry of the home folder whose name does not start with a dot, except `Library`, `Applications`, `snap`, `go` (one constant);
2. `<home>/.autobyteus` and this node's data folder;
3. each registered workspace that is not inside the home folder.

Left out: a folder that is or contains the home folder (a workspace `/`, a test's data folder that holds its home); one inside another closed one.

On the Mac, "a closed folder" below also means every folder of an instance: what the two name patterns of `EvaluationInstanceFolder` match, wherever it lies. The profile closes those by pattern, so an instance started inside another one lies in a closed folder itself, and so does a package in the first one's work folder. On Linux the hidden temporary folder does this.

**Opened again**, by name: its real path when that lies in a closed folder (on Linux also in a hidden temporary folder), and each noted link that lies in one, so that the name itself works too.
1. The agent packages given to the start.
2. Tool folders: every folder in the environment's `PATH`, and every value of a name ending in `_HOME` or of `GOPATH`. A `PATH` folder named `bin`, `sbin`, `.bin` or `condabin` counts as the folder above it. This also opens the node-managed runtimes, whose `bin` is on `PATH`.
3. Files named by a setting: every value of the environment that is the absolute path of an existing file, such as `NODE_EXTRA_CA_CERTS`; for a program (executable) also its folder, as in 2, such as `CODEX_APP_SERVER_COMMAND`. The same for `programFiles`. Never a file in AutoByteus data: on this Mac `DB_NAME` names the app's own database. Values that are other folders are not opened: `PWD` and the like would open projects.
4. Settings that are links: links directly in the home folder whose name starts with a dot (`~/.gitconfig` to `~/dotfiles/gitconfig`), and links directly in such a folder (`~/.config/nvim`). Not deeper: a deep link can lead to a whole project.
5. This node's program: the program file's folder, or the one above when it is named `bin` or `MacOS`; and for the server file: nothing more when it lies in that folder, as in a packaged app; the checkout when the node runs from source; otherwise the outermost folder below the closed one that holds a `node_modules`. Data in such a folder stays closed (as built, code review C-2).
6. `<data folder>/agent-runtime-accounts`.
7. On Linux: `/tmp/.X11-unix` and the folder of `SSH_AUTH_SOCK`.

Never opened again by 1 to 4: a folder that is, or contains, the home folder or a data folder. For a `bin` directly in the home folder the `bin` itself is opened.

The instance's own folder and temporary folder come last.

Examples. A node started from a worktree: closed `~/autobyteus_org`; opened again `~/autobyteus_org/autobyteus-worktrees/x` (program) and `~/autobyteus_org/packages/tester` (package). `PATH` with `~/tools/current/bin`, where `current` links to `v2`: opened again `~/tools/v2`; link `~/tools/current`.

### Mac

`<folder>/sandbox` (profile), in this order; every path through `JSON.stringify` (P-6):

```scheme
(version 1)
(allow default)
; the group too: the app and all its instances share one, and "others" leaves it out (P-15)
(deny process-info* (target others) (target pgrp))  (allow process-info* (target self) (target same-sandbox))
; children: one with a sandbox of its own, such as an instance started here, is in another sandbox (P-16)
(deny signal (target others) (target pgrp))         (allow signal (target self) (target children) (target same-sandbox))
(deny mach-lookup (global-name "com.apple.sysmond"))
(deny sysctl-read (sysctl-name-prefix "kern.proc."))
; our ps, pgrep and top are dash scripts: only dash may start the real ones, outside the sandbox
(allow process-exec* (with no-sandbox) (require-all (process-path "/bin/dash")
  (require-any (literal "/bin/ps") (literal "/usr/bin/pgrep") (literal "/usr/bin/top"))))
; a program's own sandbox (Codex, swift) can't be made inside this one
(allow process-exec* (with no-sandbox) (literal "/usr/bin/sandbox-exec"))
; it would put the system's program folders before ours in a login shell (P-19)
(deny process-exec* (literal "/usr/libexec/path_helper"))
(deny file-read* file-write* (subpath "<closed>") … (regex #"/autobyteus-evaluation-[^/]*-ei_[0-9a-f]+(/|$)") (regex #"^/private/tmp/(.*/)?ei_[0-9a-f]+(/|$)"))
(allow file-read-metadata (literal "<each folder above an opened one, a link or the instance's own two, within a closed one>") …)
(allow file-read* (literal "<link>") …)
(allow file-read* file-write* (subpath "<opened again>") … (subpath "<instance>") (subpath "<own temporary>"))
```

The two patterns name every instance's folders wherever they lie, so they also hold for an instance started inside another. The first rules are `probes/macos/profile.sb`, which was proven. A plain `(deny process-info*)` looks simpler but breaks `nohup` and `lsof`. Also, a `deny process-exec` for the real `ps`, `pgrep` is not needed, the system refuses set-user-ID programs in a sandbox and `pgrep` finds nothing.

`<folder>/launch`: `#!/bin/sh` / `exec /usr/bin/sandbox-exec -f '<folder>/sandbox' "$@"`.

Environment: `PATH` = `<folder>/commands:` + the environment's + every folder that `/etc/paths` and the files of `/etc/paths.d` (by name) name and the environment does not, at the end; `TMPDIR`, `CLAUDE_CODE_TMPDIR`, `TMUX_TMPDIR` = the own temporary folder; `CODEX_APP_SERVER_SANDBOX=danger-full-access` (DEC-004).

Login shells (P-19). `/etc/zprofile` and `/etc/profile` run `path_helper` when it is executable, and it puts the system's program folders first. In the sandbox it is not executable, so the shell skips it and keeps the `PATH` it was given, on every macOS version. The folders only `path_helper` would have added are therefore already in `PATH`. In a login shell the node's order then holds instead of "the system's folders first", as in every other shell of the instance. `PATH_HELPER_ROOT`, which only macOS 14 and later read, and the folder `paths/` are not used.

Own temporary folder: `/private/tmp/<instanceId>`, not inside the instance's folder: a Unix socket's path may have only 104 bytes there. When this node's own temporary folder already lies in `/private/tmp`, as it does inside an instance, the folder is made in that one, because the outer sandbox closes the other place. Mode 0700.

### Linux (also Docker, WSL)

`<folder>/launch`: `#!/bin/sh` / `exec bwrap --args 4 -- "$@" 4< '<folder>/sandbox'`. The arguments go through a file so that `ps` inside does not list the user's folders.

`<folder>/sandbox`, each value ended by a NUL byte:

```text
--dev-bind / /
--bind <folder>/tmp /tmp        and the same for the node's temporary folder when that is another one
--tmpfs <closed folder> …       --ro-bind /dev/null <closed file> …
--symlink <its target> <link> …
--bind <opened again> <same> …
--bind <folder> <folder>
--unshare-pid --proc /proc --die-with-parent
```

A closed path inside a hidden temporary folder is left out: `bwrap` would create it. A link is made again as it was, so relative ones work. Own temporary folder: `<folder>/tmp`, mode 1777 as `/tmp` has (P-9: apt fails otherwise; `chmod` after `mkdir`, because of the umask). Environment: `TMPDIR=/tmp`.

### The start tool's text (added)

> workFolder, a folder inside the instance for the project the tested agent works on: put a full copy (a clone, not a git worktree of yours) into a folder of its own there, such as workFolder/shop, and give that folder as the run's workspace; worktrees beside it stay inside, and you read all of it from outside. […] The instance runs in a sandbox: its agents see only the instance's own programs, have a temporary folder of their own, and can't reach other instances, the visible folders of the user's home folder or AutoByteus data; sign-ins, tools and network are this computer's. So several can run at once. When this computer can't make the sandbox, withoutSandbox says why: the agents then see the whole computer, so run one evaluation at a time.

### Bad shape

A list of every setting that can name a program: it goes out of date with the next runtime. `if (process.platform === "darwin")` in `EvaluationInstanceProcess` or in `bringUp`; a setting to switch the sandbox off; a second list of closed folders per system.

## Change / Refactor Sequence

1. Folder, calls, process input. 2. The four sandbox files with their unit tests. 3. The step in `bringUp`, the composition. 4. Tool text, documents. 5. Live proof with the built server on the Mac, then in the Docker image.

## Key Tradeoffs

- The home folder's visible entries are read once at the start: a project folder made in the home folder while an instance runs is open to it. Small, and one rule for both systems.
- A setting that is a link two or more levels below a hidden folder (a single linked command file in `~/.claude/commands/`) is not opened. Opening those would mean searching deep and could open a project.
- On the Mac an instance started inside an instance gets its own sandbox instead of a second one around it. The first one's `ps` does not list it. It stops the usual way; a stuck one can be ended by the node that started it, but not what that one had started. It closes the same folders, except registered workspaces outside the home folder that only the first node knows.
- Hidden folders of the home folder stay open, projects in them too: they hold the sign-ins and settings (the user: "everything else stays open").
- On the Mac small programs stand in for `ps`: more to keep, but the only way that shows something instead of an error.

## Risks

- R-1: the Linux app's program lies in a mounted image under `/tmp`; point 5 of "Opened again" covers it. To be proven with the real app image (AC-010).
- R-2: an added account's folder. To be proven with an invented one (AC-006).
- A later macOS without `sandbox-exec` or with other rules: the check says so in the answer.

## Design Walk (Mandatory)

| UC | Walk | Result |
| --- | --- | --- |
| UC-001, from inside an instance | The Creator is tested: its own node makes the new instance's folders in its temporary folder -> own sandbox -> check -> start | Pass (P-14). Changed after AR-004: the place of the temporary folder, patterns that do not depend on a place, the folders above the own two, and signals to children; a real server becomes healthy there and reads a package from the first one's work folder (P-16) |
| UC-001 | folder -> environment -> prepare -> launcher -> healthy -> packages load from a reopened folder -> answer with `workFolder` | Pass. Changed by the walk: the folder owner makes the temporary folder at `create`, so a removal during `prepare` leaves nothing behind |
| UC-002 | `ps` in a plain, a login and a Node shell; the server's own `ps -A -o pid=,ppid=,pgid=` | Pass. Changed after CR-003: login shells no longer depend on the macOS version (P-19). A shell setup that sets `PATH` without our folder finds the system's `ps`: refused, never open |
| UC-003, UC-008, links and settings | `git` with a linked `~/.gitconfig`; a tool, a program and a certificate named by a setting; a package through a link | Pass (P-14). Changed after AR-002, AR-003 |
| UC-003 | clone in `work/shop`, worktree at `work/worktrees/x`, npm install, `$TMPDIR`, browser | Pass |
| UC-004, programs | A's agent lists and signals programs, while B's server and the app are in A's process group | Pass (P-15). Changed: the profile denies the group as well |
| UC-004 | A's folders are closed to B, whichever starts first: on the Mac by name pattern, on Linux because the whole temporary folder is hidden | Pass. Changed by the walk: a list of the other instances' folders would miss later ones |
| UC-005 | Evaluator reads from outside; stop request over the channel; both folders go | Pass |
| UC-006 | `bwrap` missing or refused -> check fails -> process starts without launcher and without the sandbox's environment -> answer | Pass |
| UC-007 | App killed: on Linux the sandbox dies with it, on the Mac the server ends through the broken channel; next start finds the main folder, ends a left process by its arguments (they contain the data folder in both forms), deletes both | Pass. Changed by the walk: the temporary folder is deleted first |
| UC-008 | Host sign-ins in hidden folders and `Library`; an added account; keys through the API; Antigravity's `agy` file in the instance | Pass; R-2 to prove |
| UC-009 | Refusals before `prepare`; a refused start removes both folders | Pass |

Ownership and dependencies: settled as above; every dependency is used by a spine step.

## Guidance For Implementation

- Start from `probes/macos/`: the programs there are proven with the forms of `ps`, `pgrep`, `pkill`, `top` that agents use. Keep them short.
- Unit tests: the folders rule (each numbered point, with the cases of `probes/try-folders.sh`, a workspace `/`, and a setting that names the database); both forms' text; the launcher input of the process; the two answer fields; both folders deleted. Automatic tests that need the real sandbox run where it can be made and say so where not; on a Linux runner without the permission the existing cases run without it and prove UC-006.
- On the Mac, test signals and `ps` against a program outside the sandbox **in the same process group**, as a server starts its instances (`probes/macos/try-group.sh`), and `nohup` and `lsof` with them.
- AC-006 on the Mac starts a real instance inside an instance, with a package from the first one's work folder, and stops it. A shell command in place of the server does not prove it: that is how the first correction looked right and was not.
- Login shells (SR-008): remove `writePaths`, `pathsFolder` and `PATH_HELPER_ROOT`; the module document loses its limit for macOS 12 and 13 and the words "from macOS 14". Tests: the rule and the joined `PATH` as text; in the real sandbox `sh`, `bash` and `zsh` with `-lc` find the four commands and an own `mktemp`. Start from `probes/macos/login-shell-rule.mjs`.
- The check of at most 5 s must not block the node.
- Known limits for the module document: those of R-3, and two more. A program that makes its own sandbox on the Mac (Codex, Swift, Claude's command sandbox) runs outside ours. `sudo` as a normal user is refused on Linux too, because `bwrap` stops programs from gaining rights; API/E2E tries it once in the Ubuntu virtual machine.
- Extend the existing EVI cases (`tests/e2e/evaluation-instances/`) for AC-004 to AC-006, AC-008, AC-009 rather than adding a second harness.
- Live proof for AC-001 to AC-003, AC-007, AC-010 follows TESTING.md and DEC-007 (places); keys only through the test vault. The user's Windows PC only after he releases it. One heavy job at a time.
- No other product is named as a source in code, documents or commits; `sandbox-exec`, `bwrap` and the runtimes are named as what they are.
