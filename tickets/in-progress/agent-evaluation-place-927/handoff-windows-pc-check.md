# Handoff: the evaluation tools on a real Windows PC

- Package: `agent-evaluation-place-927` (autobyteus-927), SR-060. Classification: `Evidence Decision` (DEC-038, DEC-044).
- Criterion: AC-025 (Windows), with AC-012 and AC-013 as far as they concern start, one run and stop.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-evaluation-place-927`, branch `codex/autobyteus-927-agent-evaluation-place`, base `personal`. Part 1 is released in `v1.5.22-beta.9`; no source changes are planned.
- Requirements approved; behavior and design unchanged.

## The user's words (2026-12-30)

"If you want to check for Windows PC, if you look at search in the history, how in the past way we test for Windows, I think we use the Windows virtual machine or something."

It was his real PC, not a virtual machine: `ssh autobyteus-windows`, Windows 11 Home. It answered on 2026-12-30 at 11:25. His standing permission of 2026-12-14 to test there, and the scripts, are in your own memory: `windows-wsl-pc-validation.md` and `windows-pc-harness/`. Read the PC's present state first; the notes about it are two weeks old.

## What is proven, what is not

- Proven in part 1: the tools in the desktop app on macOS, and the server package in a Linux image with the runtimes and the WSL image's layer (Linux evidence, DEC-038).
- Not proven: the real WSL kernel, x64, the Windows app around it, and the published beta itself.

## What to show, with the published Windows build of v1.5.22-beta.9

1. An agent that lists `start_evaluation_instance` and `stop_evaluation_instance` starts an instance with a small agent package. The answer has all its fields.
2. `nodeJsProgram` runs a script there. Use the merged skill's `scripts/instance.mjs` and `scripts/scan-transcript.mjs` (`autobyteus-agents` main, merge `1a98f08`, `agents/agent-package-creator/skills/agent-package-evaluation/`): `run`, `say`, `wait`, then the scan on `memoryFolder`. This also covers the skill's paths, which nobody has tried there.
3. The tested agent answers one message, and its run record is in `memoryFolder`.
4. The stop answers `{ "stopped": true }`; process and folder are gone, and the app's own data folder holds nothing of the test.
5. If it costs little: two instances at once, and an instance left running when the app is quit is gone at the next start.

## Limits

- No sign-in or key is copied to the PC. A stand-in model as a custom provider is enough (your `stub-model.js`; the tools copy custom providers into the instance). A runtime that is already signed in there may be used for one short run.
- Prefer your own test copy and test distribution. If the installed app has to be updated for it, leave it working, and say so in the report. Never remove the user's own files or sign-ins. Before a restart of Windows, tell the user.
- The repository is public: no machine name, address or private application name in the evidence.
- A fault in the tools: classify it as usual; the merged skill already tells the user when an evaluation can't run, so nothing is urgent.

## Expected

The result per point with evidence in the ticket's `evidence/`, what stayed untested, and what was changed and cleaned up on the PC. Send it to the Solution Designer. No delivery follows from a Pass: part 1 is delivered, and the ticket stays open for the rest of part 2 and part 3.
