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

## Changed on 2026-12-30: a Windows machine of GitHub Actions instead of the PC (DEC-045, SR-061)

The user's PC has a fault after an upgrade of the app. **Don't use the PC** until he says so. "What to show" and "Limits" above stay as they are, with these steps:

1. **Trial first, a few minutes:** a workflow on a throwaway branch, as in ticket 790 (`windows-desktop-diagnosis-facts.md` in the Solution Designer's memory, your own notes on Windows runners). Does a small distribution start as WSL version 2 (`wsl --list --verbose`, `uname -r`) on `windows-2025`, and on `windows-2022`? Keep the output either way: it corrects our notes.
2. **If it does, the best form that works:**
   - a) the published installer on `windows-2025`: the app sets up and starts its Linux itself (the app wants the build number of Windows 11, which Server 2022 does not have);
   - b) otherwise the published WSL archive of beta.9, imported and started with the commands the app uses.
   Then points 1 to 4 of "What to show". Say in the report which form it was and what it leaves open.
3. **If WSL 2 does not run there:** stop and tell me. No paid runner and no cloud machine.

The throwaway branch holds the workflow and the test files only, is never merged and is deleted at the end with its runs' artifacts. The repository is public: no key, no private name, a stand-in model only.

## Changed again on 2026-12-30: the user's PC is released (DEC-046, SR-062)

The user: "You can ask API E2E to use our own machine … currently I have a bug. I cannot upgrade, but then the API E2E can help me to uninstall and reinstall. I'm completely fine … I never use it to run any like a real."

1. **Save the fault first.** Before anything is started, removed or installed: the app's logs (`app.log` is emptied at each start), the installed version and folder, what the updater downloaded, the state of the `AutoByteus` distribution, a screenshot of the user's session. Then try the upgrade once as he would and note where it stops. The cause is not to be found or repaired in this ticket. Send me what you saw as soon as you have it: which version to which, what the user sees, whether data is at risk, whether other users would meet it.
2. **Then uninstall and reinstall** v1.5.22-beta.9. Try "keep the data" first, because a user would. Use "remove the data" only if the app does not work otherwise; copy the data folder aside before that.
3. **Then "What to show"** above, in the installed app or your own test copy, whichever is easier.
4. **GitHub's Windows machine** is the second way, if the PC does not get ready.

Leave the PC with a working beta.9. His other files, WSL distributions and Docker stay as they are. The API/E2E engineer of autobyteus-878 gets the PC after you.

## In force since 2026-12-30, 11:55: GitHub's Windows machine, not the PC (SR-063)

The section "Changed again" above is withdrawn. Another team needs the PC as it is. The section about GitHub Actions (DEC-045) holds.
