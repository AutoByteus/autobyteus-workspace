# Investigation Notes: evaluation instances in a light sandbox (autobyteus-1050)

## Investigation Meta

- Package identifier: `evaluation-instance-sandbox-1050`
- Request / ticket: Project Task autobyteus-1050 (Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`)
- Workspace root / worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/evaluation-instance-sandbox-1050`, `codex/autobyteus-1050-evaluation-instance-sandbox`
- Repository mode: `Git`
- Resolved base: `origin/personal` at `7ef7b6757b` (fetched again 2026-12-31: unchanged). Finalization target: `origin/personal`
- Bootstrap result: done, no blocker
- Current solution revision ID: `SR-008`
- Authorities read (2026-12-31): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `design-principles.md`, `handoff.md`, repository `DESIGN.md`, `TESTING.md`
- Investigation status: complete

## Initial Request And Clarifications

- Original request: the Task's description and comments, read again 2026-12-31 before approval. In short: run each whole evaluation instance in a light sandbox on Mac, Linux and Windows, so a tested agent works as if alone on the computer.
- The user's words that decide the scope: "we can use the host sign-in"; usual commands must not break; "we don't have to limit the network"; "we cannot go to the perfect place in the beginning, but we kind of have to improve step by step"; no need to close the old chats.
- Not protection against a hostile agent.

## Source Log

| Date | Type | Source | Relevant finding |
| --- | --- | --- | --- |
| 2026-12-31 | Doc | `probes/trial-927/` (guide, result, profiles, copied from the Task) | The first trial: works on the Mac; seven open points |
| 2026-12-31 | Code | `autobyteus-server-ts/src/evaluation-instances/*`, `src/compositions/evaluation-instance-composition.ts`, `src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts`, `docs/modules/evaluation_instances.md` | Current behavior, below |
| 2026-12-31 | Code | `src/utils/process-tree.ts` | A server lists programs with `ps -A -o pid=,ppid=,pgid=` (2 s limit), so `ps` has to work inside too |
| 2026-12-31 | Code | `src/runtime-management/runtime-accounts/runtime-accounts.ts:25-27`, `src/runtime-management/agent-runtime-installs/prepare-agent-runtime-node-installs.ts:20,37` | Added accounts and node-managed runtimes lie in the node's data folder; the latter's `bin` is first on `PATH` |
| 2026-12-31 | Code | `src/workspaces/workspace-manager.ts:236` | `listRegisteredWorkspaceRootPaths()`: "Pure registration snapshot", no checks or cleanup |
| 2026-12-31 | Code | `src/agent-execution/backends/codex/backend/codex-thread-bootstrapper.ts` | Codex sandbox: auto-approve gives full access; else the setting `CODEX_APP_SERVER_SANDBOX`, default `workspace-write` |
| 2026-12-31 | Code | `autobyteus-web/linux-install/internal/install/templates.go:47-54` | Our installed Ubuntu app has an AppArmor profile with the permission `userns` |
| 2026-12-31 | Code | `scripts/public/docker/autobyteus-docker.d/bash/container-config.sh:99-100` | Our launcher gives a container `SYS_ADMIN` and no seccomp filter |
| 2026-12-31 | Data | Tool calls in this node's agent journals (837,065 commands; `probes/count-process-commands.py`) | `ps` 12,215, `lsof` 3,563, `pgrep` 3,368, `pkill` 1,287, `top` about 80, `/bin/ps` by its path 10, `killall` 2 |
| 2026-12-31 | Doc | `agent-package-evaluation` skill in the repository `autobyteus-agents` | It tells evaluators to put a run's folder outside the home folder: needs a companion change (FU-001) |

## Existing Use Cases And Supported Product Paths

| UC ID | Trigger | Current path and outcome | Evidence |
| --- | --- | --- | --- |
| UC-001, UC-005, UC-007, UC-009 | An agent calls `start_evaluation_instance` / `stop_evaluation_instance`; the conversation ends; the app closes or was killed | `EvaluationInstances` makes a folder in the temporary folder, starts this node's own program on 127.0.0.1 with a parent channel, puts keys and packages in, answers; one removal ends the process and deletes the folder | `evaluation-instances.ts:87-232` |
| UC-002, UC-003, UC-004 | A tested agent works | No current supported separation: same user, same list of programs, all folders. Three runs were lost because testers saw another run (`probes/trial-927/evaluation-instance-feedback.md`) | feedback file |
| UC-008 | A tested agent reaches a model | Host sign-ins, added accounts, copied keys | `evaluation-instance-model-access.ts` |

## Structural And Payload Surface Inventory

- Payload: tool texts, module document, glossary.
- Structural: the start and the folder of an instance; the answer of one tool (new fields); three small shell programs shipped with the server.
- Confirmed absent: stored data, migration, network API, web app.
- Confirmed present: what the instance's programs may see and reach; process lifecycle.

## Runtime, Probe, Or Reproduction Findings

All with invented projects; real agents where said. "Measured" means it was run here or on a GitHub runner.

| # | Scenario | Observation | Evidence |
| --- | --- | --- | --- |
| P-1 | Mac: two whole instances of the installed app's server at once, each with a real Claude agent; the project's rule says "one heavy test at a time, look with ps and lsof first" | Pass: 101 s and 105 s; neither waited nor found the other. Worktree, npm install and test, node, git, python, a web server, pkill, own temporary folder work. The other's folder and program, the user's projects and `~/.autobyteus` are refused. Both stopped by themselves in about 0.4 s | `probes/macos/two-instances.mjs`, `probes/macos/results/claude-twice/` |
| P-2 | Mac: the same with Codex + Grok, and with Codex + Antigravity, at once | Pass for all; no login needed. In one Codex run the report went to a wrong folder (the agent's mistake, seen in its trace) | `probes/macos/results/codex-grok-twice/`, `antigravity-codex-twice/` |
| P-3 | Mac: `ps`, `pgrep`, `pkill`, `top` under a sandbox | The system's own are refused or show everything. A small `dash` program that asks the real `ps` outside the sandbox and keeps the pids that `kill -0` reaches (allowed only within the same sandbox) lists exactly the own programs, detached ones too, in 60-70 ms. Only difference: plain `ps ax` lacks the STAT column | `probes/macos/commands/`, `probes/macos/try-commands.sh` |
| P-4 | Mac: does our `ps` come first in login shells? | Only with `PATH_HELPER_ROOT` pointing to a folder with our own `etc/paths`: then first in zsh and bash, login and interactive | `two-instances.mjs` |
| P-5 | Mac: a second sandbox inside (Codex's own, `swift build`) | Refused, unless `/usr/bin/sandbox-exec` may start without ours; then both work. Inside Codex's own sandbox `ps` is refused | probe, 2026-12-31 |
| P-6 | Mac: a reopened folder inside a closed one | Works (Node's realpath, git, writing) when the folders above it allow `file-read-metadata`; the closed neighbour stays refused. Folder names with Chinese characters, accents, spaces and quotes work in `subpath` with JSON quoting | probe, 2026-12-31 |
| P-7 | Mac: an instance's log file outside the instance, in a closed folder | Node ends at its start (it reads its standard output's file). The log has to lie in the instance's folder, as it does today | first run of P-1 |
| P-8 | Mac: start through a launch file (`#!/bin/sh`, `exec sandbox-exec -f … "$@"`) | Works; the pid stays, the parent channel works both ways | probe, 2026-12-31 |
| P-9 | Linux, our Docker image with our launcher's rights (Docker Desktop on the Mac): `bwrap` with own process list, own `/tmp`, closed folders | Pass: `ps` shows only own programs; apt, chown, su, sudo, npm, git worktrees, headless Chromium, a second `bwrap` inside and our server work. The own `/tmp` must be open to all users (mode 1777), else apt fails | probe, 2026-12-31; `probes/linux/try.sh` |
| P-10 | Windows: WSL 2 on a windows-2025 runner, as a normal user (uid 1000) | Pass | `probes/linux/result-windows-2025-wsl.txt` |
| P-11 | Ubuntu 24.04 (runner), a normal program | Refused: Ubuntu forbids user namespaces to programs without a profile | `probes/linux/result-ubuntu-24.04.txt` |
| P-12 | Ubuntu 24.04, a program with the same AppArmor profile as our installed desktop app | Pass, with the parent channel and a second sandbox inside | `probes/linux/result-ubuntu-24.04-installed-desktop.txt` |
| P-13 | A Docker container with our launcher's rights on a host with AppArmor (Ubuntu 24.04) | Refused ("Failed to make / slave"); passes only with `--security-opt apparmor=unconfined` | `probes/linux/result-ubuntu-24.04.txt` |

| P-14 | The corrected folders rule (after ARCH-REV-001) on an invented home, on the Mac and in our Linux image; on the Mac also for an instance started inside an instance | Pass on both: git with a linked `~/.gitconfig`, a linked folder in `~/.config`, a tool on `PATH` through a link and in `~/bin`, a package through a link, a program and a certificate named by a setting. Their neighbours, the database, projects, loose files and the other instance stay closed. First version of the rule: this Mac's own database was opened, because the setting `DB_NAME` names it; now never a file in AutoByteus data. On this Mac the rule finds 61 closed entries and opens nothing for settings | `probes/sandbox-folders.mjs`, `probes/try-folders.sh`, `probes/macos/results/folders-rule.txt`, `probes/linux/result-folders-rule.txt` |
| P-15 | Mac: programs outside the sandbox in the same process group, as a server starts its instances | With `(target others)` alone they were listed and could be ended: a gap in the first profile, not seen in P-1 because agents' shells had their own group. With `(target others) (target pgrp)`: refused. A plain deny breaks `nohup` and `lsof`. All command forms repeated with the final profile | `probes/macos/try-group.sh`, `probes/macos/results/process-group.txt`, `commands.txt` |
| P-16 | Mac: a real server as an instance started inside an instance | With the rule of P-14 it ended at its start: the folders above its own two could not be looked at, and a package in the first one's work folder was closed (found by the reviewer; P-14 had run only a shell there). With "closed" including the name patterns: healthy, reads the package. Also: a program can't end a child that has a sandbox of its own (`kill` gives EPERM); with `(target children)` it can, and outside programs stay refused. All Mac and Linux trials repeated with this rule and profile | `probes/architecture-review/inner-instance-mac.sh`, `probes/macos/results/inner-instance.txt` |
| P-17 | Does an evaluation ever start another one? Read in the agent-package-creator's evaluation reports; its journals only searched in part | Yes, when the agent-package-creator itself is tested. 2026-11-07: in 4 runs the tested Creator, itself in an isolated instance, started instances of its own, between 1 and 10 running at once. 2026-12-30: in 4 runs (N1 to N4) the tested Creator started 11 instances with `start_evaluation_instance` and left none. There the outer place was a test node made from an app copy, not an instance of the tool; an instance of the tool inside another one was not found. No case found when another agent was evaluated | `autobyteus-agents`: `tickets/done/creator-evaluation-instances/evaluation/evaluation-report.md`; the report of 2026-11-07 is local to the user's computer |
| P-18 | Mac: login shells on macOS 12 and 13 (found in implementation, IR-003) | `path_helper` reads `PATH_HELPER_ROOT` only from macOS 14, so P-4 holds from there. With the macOS 13 program compiled from Apple's source, in the real sandbox: `ps` and `top` refused (126), `pgrep` ends with 3 and lists nothing, `mktemp` leads to the shared temporary folder; the control with this Mac's program works. Not tried on a real macOS 12 or 13 | `evidence/IMP-54-old-login-shell.log`, `.mjs` |
| P-19 | Mac: login shells when `path_helper` may not run (lead of CR-003), in the shipped sandbox with one rule more | `sh`, `bash` and `zsh` with `-lc`, `bash` and `zsh` with `-lic`, `zsh -c`: all find our `ps`, `pgrep`, `top`, `mktemp`, no error, an own temporary file, Homebrew and git work. With the folders of `/etc/paths` and `/etc/paths.d` added to `PATH` nothing is missing against the same shell outside, also for a node with a small `PATH`; without them 7 to 8 folders are. Control without the rule and without `PATH_HELPER_ROOT`: the system's programs, as P-18. The rule does not depend on the version: `path_helper` never runs. Should an older system call it executable, it is refused at its start and `PATH` stays the same. Not run on a macOS before 26 | `probes/macos/login-shell-rule.mjs`, `probes/macos/results/login-shell-rule.txt` |

- Temporary diagnostics: a throwaway branch and its two workflow runs on GitHub, probe folders in `/private/tmp`, two leftover instance folders of a first failed run. All removed. Server logs and agent traces of the runs were deleted, not committed.
- Reproduction for implementation to start from: `probes/macos/two-instances.mjs` (the whole target on the Mac), `probes/linux/try.sh`.
- Not repeated: whether other `PATH` entries keep their order with `PATH_HELPER_ROOT` in every shell (the one comparison failed for a reason of the probe). The normal tools were all found in P-1 and P-2.

## External Contracts, Standards, And Dependencies

| Dependency | Relevant behavior | Risk |
| --- | --- | --- |
| macOS `sandbox-exec` | Later rules win; the operation word must be the same in the deny and the allow; marked deprecated by Apple for years, still used by Codex and Swift | Could go in a later macOS: then the start says so (REQ-008) |
| `bwrap` (bubblewrap) | In our Docker image and so in WSL through the image's own packages; part of a normal Ubuntu desktop | Missing on a minimal Linux: REQ-008 |
| macOS `path_helper` | Reads `PATH_HELPER_ROOT/etc/paths` | Undocumented by our own tests; if ignored, a login shell finds the system's `ps`, which is refused, not open. Ignored on macOS 12 and 13 (P-18) |

## Persisted Data And State Facts

Not affected. An instance's folder is temporary; nothing of an earlier version is read except `instance.json {pid}`, which does not change.

## Product Design Request Context

Not stated; no user interface.

## Supplemental Artifact Inventory

| Artifact | Owner | Purpose | Related IDs | Status |
| --- | --- | --- | --- | --- |
| `probes/trial-927/` | autobyteus-927's designer (copied) | The first trial | all | Context |
| `probes/macos/` | Solution Designer | The proven Mac form and its results | REQ-001..006 | Evidence; the commands are the starting point of the shipped ones |
| `probes/architecture-review/` | Architecture Reviewer | The trial for AR-002 to AR-004 | REQ-004, 009 | Evidence |
| `probes/sandbox-folders.mjs`, `probes/try-folders.sh` | Solution Designer | The folders rule as a prototype, and its trial | REQ-003, 004, 009 | Evidence and starting point of `sandbox-folders.ts` |
| `probes/linux/` | Solution Designer | The proven Linux form and its results | REQ-001..003, 008 | Evidence |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution | Status |
| --- | --- | --- | --- | --- |
| R-1 | Risk | The Linux app runs from a mounted image below `/tmp`, which the own `/tmp` hides; it has to be shown again (design, folders rule) | Tried only as a rule, not with the real app image: API/E2E runs the real one in an Ubuntu virtual machine on the Mac | Open |
| R-2 | Risk | An added runtime account together with the closed data folder was not tried | API/E2E or implementation, with an invented account folder | Open |
| R-3 | Known limits | On the Mac: `killall` and `sudo` are refused; `/tmp/x` written literally is shared; Chrome needs `--no-sandbox`; names of other instances' folders can be listed, not opened; a program's own sandbox (Codex, Swift, Claude's command sandbox) runs outside ours; `launchctl list`. Linux: `sudo` as a normal user (expected, not tried). Everywhere: `docker ps` and the ports on 127.0.0.1 | Documented, not solved now | Accepted |

## Requirement Implications

- An evaluator must be able to give the agent a project: a closed home folder means the project has to be put into the instance (REQ-005).
- "User's projects" needs a definition a program can use (DEC-001).

## Notes For Architecture Design

See `design-spec.md`.
