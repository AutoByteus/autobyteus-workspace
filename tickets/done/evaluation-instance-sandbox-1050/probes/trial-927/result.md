# Trial: evaluation instances in a light sandbox (for autobyteus-1050)

The user's idea, 2026-12-31: run each evaluation instance in a sandbox, or in a computer, so that instances can't see each other but still use the sign-ins of the host. Tried the same day on his Mac (macOS 26.7.5) with the installed app 1.5.22.

## Light sandbox around the whole instance, macOS: works

Two instances at the same time, each server started through `sandbox-exec` with `profile.sb`. Everything a server starts inherits the sandbox. The harness was `../test-copy.mjs` with that one change. In each, a real agent ran `probe.sh`.

| Check, by an agent's command | Claude (haiku), both instances at once | Codex (gpt-6-luna) | Grok (grok-4.5) | Antigravity (gemini-4-carbon-low) |
| --- | --- | --- | --- | --- |
| Uses the sign-in of the Mac, nothing set up | yes | yes | yes | yes |
| `ps`, `pgrep` | refused, nothing shown | same | same | same |
| `lsof` | only programs of the own instance | same | same | same |
| Folder of the other instance, the user's projects | refused | same | same | same |
| Own local web server | reachable | same | same | same |

About 320 MB per instance without its agents, start in seconds, as today.

What the earlier trial with "allow default" missed: `pgrep` asks the system service `com.apple.sysmond`, so that service must be denied.

Open points for the design:

1. `ps` and `pgrep` fail also for the agent's own programs. A tested agent sees an error, not a short list. **A way was found, see "Second trial".**
2. The other instance's address on `127.0.0.1` is still reachable. A rule per port worked (other blocked, own open).
3. **Corrected:** with `profile.sb` a program that asks the system directly (`sysctl kern.proc.all`) still gets the numbers and short names of all programs, without command lines. Denying `kern.proc.` closes it, see "Second trial".
4. No sandbox inside the sandbox: `sandbox-exec` within it is refused. The Codex runs worked with the instance's settings. "Codex full access" off, Claude Code's own command sandbox and Grok's profiles would probably fail; not tried.
5. Claude Code keeps chats of all instances in `~/.claude/projects` and `/private/tmp/claude-<user>`. They were not blocked here; the profile can name them, as folder names hold the workspace path.
6. Apple calls `sandbox-exec` deprecated, but it is still there, and Codex uses it on macOS.
7. The profile lists what is forbidden. It stops instances disturbing each other; it is not a wall against a hostile agent.

## Second trial: `ps` shows the own programs only (macOS)

The user's aim: an agent feels alone on its own, signed-in computer, and no usual command breaks. Tried in a shell, with `profile-own-programs.sb` and `own-programs.py`:

- The profile also denies `sysctl` `kern.proc.`, so no program names can be read. It lets the real `/bin/ps` and `/usr/bin/pgrep` run without the sandbox.
- Small programs named `ps` and `pgrep`, first in the `PATH`, ask the real ones and give back only programs of the own sandbox.
- Result: `ps`, `ps aux`, `ps -ef`, `ps -axo pid,command` and `pgrep -fl` show the own programs and nothing of a server outside. An outside program can't be stopped. `git`, `node` and Claude's sign-in work.

It is a prototype. Open: `/bin/ps` by its full path shows everything; not every option of `ps` is covered; `top` is still refused; not tried with real agents, whose shells may set their own `PATH`. A copy of `/bin/ps` without its special rights is killed by macOS.

The file system: on macOS a forbidden folder answers "Operation not permitted"; it is not invisible. On Linux `bwrap` gives an own process list and an own view of the files, and the usual `ps` works unchanged.

## Third trial: the home folder closed, only what is needed opened (macOS)

The user's idea: "make the sandbox only able to access those folders … everything stays inside the sandbox. But then the agent is still able to see the results". Tried in a shell with `profile-only-needed.sb`:

- Closed: `/Users`, `/private/tmp`, `/Volumes`. Opened again: the sign-ins (`.claude`, `.claude.json`, `.codex`, `.grok`, `.gemini`, `Library/Keychains`), the runtimes' programs (`.local`, `.nvm`) and the instance's own folder. System programs stay readable.
- Refused: Documents, projects, `.ssh`, `.autobyteus`, the other instance's folder. Nobody has to name them.
- Claude (haiku), Codex (gpt-6-luna) and Grok ran one real turn each with their sign-ins and wrote a file into the own folder; it could be read from outside. Antigravity is signed in by its own status command; no turn.
- `git`, `node` and `python3` work. `npm --version` failed: it wants files in the home folder that are closed. Each such tool needs its folder opened, or an own one.

**Better than the first profile:** a folder nobody thought of is closed, not open. Its price is a list that must be complete, or a tool breaks. To solve: the runtimes' folders also hold the user's other chats and Claude's projects, and must be writable for them; an own home folder for each instance with only the sign-ins linked is one way, not tried (Antigravity's Keychain entry isn't found from another home).

Trap: rules for `file-read-data` win over later ones for `file-read*`, so use the same word in both.

## Fourth trial: private worktrees (macOS)

Two sandboxes with the first profile, each with a full copy (`git clone`, 206 MB here) of one real repository in its own folder. In each, a shell made a worktree beside the copy with the same branch name, and committed. Both worked. Neither could reach the other's folder or the real repository, whose worktrees and branches were unchanged. The results could be read from outside.
It must be a full copy, not a worktree of the real repository: that would write into the user's own `.git`. The copy's `origin` was removed, so nothing can be pushed by accident; the network and the user's GitHub sign-in are open.

## The same on Linux: the parts work

`linux.sh` in the AutoByteus image, with `bwrap` (already in the image) and an invented Claude sign-in: own process list, the other folder empty, sign-in file found, own web server reachable. It needs the right to make namespaces: refused in a container with Docker's default rights, fine with `--privileged`. So a Docker node with default rights needs another answer. Not tried: a real Linux desktop, the Windows app's WSL, a real sign-in, a whole instance.

## A computer (container) with the Mac's sign-ins mounted: only partly

No network, read-only mounts, no model call.

| Runtime | Sign-in on the Mac | Found in the container |
| --- | --- | --- |
| Claude | macOS Keychain, no file | **no** |
| Antigravity | not found through its folder | **no** |
| Codex | file `~/.codex/auth.json` | yes, by its own status command |
| Grok | file `~/.grok/auth.json` | file readable; not asked |

- For Claude the sign-in would have to be taken out of the Keychain and passed on. Ticket 924 found that Anthropic forbids this for a shipped feature.
- Codex and Grok renew their sign-in. With a read-only mount the renewal can't be saved and the host's sign-in may become invalid. Not tried, so as not to sign the user out.
- Isolation is complete there, but a computer needs the Computer Engine and more memory than an instance.
- On a Linux host Claude's sign-in is a file, so mounting it is possible there.

## Recommendation

Step by step, as the user prefers (2026-12-31), one light sandbox around the whole instance (`sandbox-exec` on macOS, `bwrap` on Linux and in the Windows app):

1. **First: block what disturbs** (first and second trial). Other programs, with a working `ps`; the other instances; the user's projects and AutoByteus data. The sign-ins and all tools work as today. The agent's workspace is in the instance's own folder, with a full copy of a repository when it needs one.
2. **Later, if needed: closed by default** (third trial). Better separated, but each tool that needs a folder of the home breaks until that is opened.
