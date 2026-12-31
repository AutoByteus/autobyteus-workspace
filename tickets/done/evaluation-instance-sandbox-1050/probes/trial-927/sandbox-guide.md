# The Light Sandbox For Evaluation Instances: What Was Done And How It Works

For autobyteus-1050. Written on 2026-12-31 by the Solution Designer of autobyteus-927, after trials on the user's Mac (macOS 26.7.5, installed app 1.5.22). This file stands alone; details per trial are in `result.md`. Everything here is a prototype, not a design.

## 1. The Problem

An evaluation instance is a second, temporary AutoByteus server with its own data. Its agents run on the same computer as the same user. So a careful agent that looks at the running programs (`ps`, `lsof`) sees the tests of another instance, thinks something is already running, and waits for it or reads its files. Three real test runs were lost this way.

## 2. What The User Wants

- An agent feels as if it were alone on the computer: it sees only its own programs. This is the main point.
- It is already signed in, with the sign-ins the computer has. Nothing to set up.
- Usual commands don't break: `ps`, npm, Node, Git and the other tools of the system.
- It works in its own workspace. Worktrees it makes stay inside. It has its own temporary folder.
- The evaluator outside can read the results.
- It can't reach the other instances, the user's projects or his AutoByteus data.
- Not wanted: limits on the network, closing the runtimes' old chats, a perfect wall. Start open and add single rules later.
- On Mac, Linux and Windows.

## 3. The Idea In One Picture

```text
the user's AutoByteus
 └─ start_evaluation_instance
     └─ sandbox (a list of rules, given to the operating system)
         └─ the instance's server
             └─ agents (Claude, Codex, Grok, Antigravity) → their commands, web servers, worktrees
```

- The operating system applies the rules to the server and to everything it starts. So one sandbox around the server covers every runtime; no runtime needs its own solution.
- It is not a second computer. The agents run on the user's computer, as the user. That is why the sign-ins work: each runtime finds its sign-in where it always is, and no rule closes that place. Nothing is copied or passed on.
- A computer (container) with the sign-ins mounted is no replacement: Claude and Antigravity were signed out there. Claude's sign-in is in the macOS Keychain, not in a file, and Anthropic forbids passing it on in a shipped feature (ticket 924).

## 4. macOS: How It Works

### Starting

`sandbox-exec` is part of macOS. The server's command stays the same, with this in front:

```bash
/usr/bin/sandbox-exec -f profile.sb <program of the app> <server>/dist/app.js --port <port> --data-dir <folder>
```

It replaces itself with the server, so the process number stays the same and stopping works as before. In the trial this was the only change to the harness `probes/test-copy.mjs`.

### The rules, one by one

```scheme
(version 1)
(allow default)                                        ; start open: everything not named below works as today

; programs: only the own ones
(deny process-info* (target others))                   ; no path, no command line, no open files of other programs (lsof)
(allow process-info* (target same-sandbox))
(deny mach-lookup (global-name "com.apple.sysmond"))   ; pgrep asks this system service, so without this rule it lists all
(deny sysctl-read (sysctl-name-prefix "kern.proc."))   ; the raw list of short names
(deny signal (target others))                          ; can't stop other programs
(allow signal (target same-sandbox))
(allow process-exec* (with no-sandbox)                 ; the real ps and pgrep, for the helpers below
  (literal "/bin/ps") (literal "/usr/bin/pgrep"))

; folders of others
(deny file-read* file-write*
  (subpath "<the other instances>") (subpath "<the user's projects>") (subpath "<his AutoByteus data>"))
```

What each lesson cost a try:

- "Allow default" alone hides nothing, and hiding process information alone is not enough: `pgrep` still lists all programs through the service `sysmond`.
- `ps` runs with special rights, and macOS refuses such programs in a sandbox ("Operation not permitted"). A copy without these rights is killed. So `ps` needs the helper.
- For files, rules for `file-read-data` win over later rules for `file-read*`. Use the same word in both.
- A program must be able to read the folders above its own one, or `git` and Claude stop with "unable to get current working directory".

### `ps` and `pgrep` that show only the own programs

Two small programs named `ps` and `pgrep` stand first in the agents' `PATH` (prototype: `own-programs.py`). They

1. list all process numbers and keep those whose path can be read, which the sandbox allows only for its own programs;
2. call the real `/bin/ps` for exactly these numbers, so the output looks as usual; for `pgrep`, they filter its answer.

`ps`, `ps aux`, `ps -ef`, `ps -axo pid,command` and `pgrep -fl` showed the own programs and nothing from outside.

## 5. Linux And Windows

`bwrap` (Bubblewrap) is in our server image. It gives an own list of programs, so the usual `ps` works without a helper, and it can show a folder as empty:

```bash
bwrap --dev-bind / / --tmpfs <folder of the others> --unshare-pid --proc /proc --die-with-parent <server command>
```

- `--dev-bind / /`: the same files as outside, so tools and sign-in files are there
- `--tmpfs`: this folder looks empty
- `--unshare-pid --proc /proc`: own list of programs
- `--die-with-parent`: everything ends when the app ends

It needs the right to make namespaces. A container with Docker's default rights refused it; with `--privileged` it worked. The Windows app runs its server in WSL, which is Linux, so the same should apply; not tried.

## 6. Workspace, Worktrees And Results

- Everything of a test lies in the instance's own folder: the workspace, the agent package, the results. The evaluator is outside the sandbox and reads them there.
- When the agent needs a project, it gets a full copy (`git clone`), made from outside before the start. Not a worktree of the user's project: that would write into his `.git`.
- Our agents make worktrees beside the project. So the copy lies one level down (`work/project`), and the worktrees land in `work/worktrees`, still inside.
- Remove the copy's `origin`: the network and the GitHub sign-in are open, so an agent could push by accident.

Tried: two sandboxes made a worktree with the same branch name and committed. Neither saw the other; the real project was unchanged; both results were readable from outside.

## 7. What Was Tried

| What | How | Result |
| --- | --- | --- |
| Two whole instances at once, macOS | installed app's server, real Claude agents in both, a script that looks for the other one | nothing seen, other folders refused, own web server works |
| Codex, Grok, Antigravity, macOS | one real run each in such an instance | same |
| `ps` and `pgrep` helpers, macOS | in a shell, not with agents | own programs only |
| Worktrees, macOS | in a shell, two copies of a real project | private, real project unchanged |
| Closed by default, macOS | in a shell, one real turn of Claude, Codex, Grok | works, but npm broke; **not chosen for now** |
| `bwrap` | in the server image, invented Claude sign-in, no network | own programs only, sign-in file found, web server works |
| Computer with mounted sign-ins | no network, status commands only | Claude and Antigravity signed out; Codex recognised |

About 320 MB per instance without its agents; it starts in seconds, as today.

## 8. Not Tried Or Not Solved

1. A complete real evaluation in the sandbox: two at once, long, with a project and its tests. This is the check that counts.
2. The `ps` helpers with real agents. A runtime's shell may set its own `PATH`, and then the helper is not found. `/bin/ps` by its full path shows everything, not all options are covered, and `top` is refused.
3. Linux as a desktop, the Windows app, and a Docker node with default rights.
4. No sandbox inside the sandbox on macOS: a second `sandbox-exec` was refused. Codex with "full access" off, Claude Code's own command sandbox and Grok's profiles would probably fail.
5. An own temporary folder per instance. Agents and Claude Code write to `/private/tmp`, which all instances share today.
6. The npm command in the first profile. Node and Git were run; npm was run only in the closed trial, where it broke.
7. The other instance's local address can still be reached by who guesses it. The user wants no rule for it.
8. Which folders are "the user's projects" for any user. The trial named two folders by hand.
9. Apple calls `sandbox-exec` deprecated. It works, and Codex uses it on macOS too.
10. Where the rules file and the helpers live, how the other instances' folders are named when a new one starts later (a common parent folder would do), and what happens when the sandbox itself can't start.

It keeps tests from disturbing each other. It does not protect against a hostile agent; for that there is the computer.

## 9. How To Repeat It

| File | What it is |
| --- | --- |
| `profile.sb` | first profile, used with the two whole instances |
| `profile-own-programs.sb`, `own-programs.py` | the profile and helper for `ps` and `pgrep` |
| `profile-only-needed.sb` | the "closed by default" trial |
| `probe.sh` | what the agents ran: looks for other programs and folders, starts a web server |
| `linux.sh` | the `bwrap` trial, run in the server image |
| `result.md` | the notes of each trial |

In the profiles, words in capitals (`OTHER`, `APPDATA`, `PROJECTS`, `DIR`, `HOME`) stand for absolute folders. Quick check that a profile keeps the sign-ins: `sandbox-exec -f <profile> claude auth status --json`; it asks no model.
