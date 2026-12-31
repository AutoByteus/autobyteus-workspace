# Investigation Notes

## Investigation Meta

- Package identifier: `autobyteus-1037-windows-system-level-upgrade`
- Request / ticket: autobyteus-1037
- Task worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1037-windows-system-level-upgrade`, `codex/autobyteus-1037-windows-system-level-upgrade`
- Base: `origin/personal` @ `e34ade4fb55a36c927fb0f46fef298230cc64618`; finalization target `personal` on origin
- Bootstrap result: done; no blocker
- Current solution revision ID: `SR-003`
- Authorities read (2026-12-30): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `design-principles.md`, `handoff.md`; the project's `DESIGN.md`; `TESTING.md` and `RELEASE.md` where they concern images, levels and the Windows archive

## Initial Request And Clarifications

- Original request: the Task (get stuck Windows installations to the current version, no Docker command on the Windows screen, no further raise without a way up for Windows).
- The user, 2026-12-30, in the conversation: could the home folder live outside the Linux, so that it is kept when the Linux is replaced; then: "the OS is the OS, right? The server package is server package. Why do we need to reinstall the complete OS?" and "automatically, like upgrade, update of the server package also works currently". This question led to the cause below.

## Facts From The Code

| Path | Behavior |
| --- | --- |
| `scripts/server-package/describe-server-package.mjs:83-91` | The package's `systemLevel` is the image's `level`. **This is where "what the image provides" becomes "what the package needs"** |
| `autobyteus-server-ts/docker/Dockerfile.monorepo:66-69`, `:173` | Writes the package's description and `/opt/autobyteus/system-level` from the same number |
| `docker/starter/system-facts.mjs:13-22`, `package-verifier.mjs:70` | A package fits when its level is not above the image's. `NEEDS_NEW_IMAGE` carries the Docker command |
| `scripts/server-package/check-system-level.mjs` | Every change of the system part demands a new `level` |
| `git show 6038b946d5` (autobyteus-884) | Level 3 to 4: the npm Grok 1.x is replaced by xAI's installer. `baseImages` unchanged |
| `src/runtime-management/grok/grok-release-channels.ts`, `agent-runtime-installs/` | The server supports both Grok channels and installs and updates all five agent runtimes in the data folder itself (autobyteus-344) |
| `agent-runtime-node-installs.ts` `usableActive`, `reconcileCommand` | A store copy whose program is not at the expected place is not used; the image's copy runs instead |
| `electron/server/windowsServerManager.ts:149-190` | At every start the app asks for its own version; a refusal's `message` goes to the screen as it is, from two places: the answer to the request and the later status |
| `components/windowsSetup/WindowsSetup.vue:16`, `details` | Shows `update.message` in the text and in the details |
| `components/settings/nodes/NodeRow.vue:175` | The app's own node never shows the "Copy command" row (`!isEmbedded`), so WindowsSetup is the only Windows screen with the command |
| `.github/workflows/release-server-docker.yml`, job with "Extract the built-in server package" | Has the exact package of each architecture before signing; also in a build-only run. Both legs run on `ubuntu-latest` (x64, line 468): files are only copied out of the image. The `build` job uses `ubuntu-24.04-arm` for arm64. (Corrected after AR-001: this row said that the job runs on a machine of the package's architecture, which had not been checked) |

Every release with a Windows archive has level 3 or 4 (`git show <tag>:autobyteus-server-ts/docker/system-level.json` for v1.5.17-beta.2, the first, to v1.5.22-beta.9). So level 3 is the lowest a Windows installation can have. Level 3 itself began with v1.5.16-beta.1; 1.5.16 is its first stable image, for both architectures.

## Probes

| ID | Method | Observation | Established |
| --- | --- | --- | --- |
| P-01 | The user's PC, read only | App 1.5.22-beta.9; server 1.5.19-beta.2; level 3; update `refused`, `NEEDS_NEW_IMAGE`. Agent runtimes in use come from the data folder; its Grok is an npm copy, 1.0.122 | Reproduced |
| P-02 | A separate test Linux on the PC from the published 1.5.19-beta.2 archive, started as the app does, then the real update to the published 1.5.22-beta.9 ([script](evidence/real-update-on-level-3-linux.sh)) | Unchanged: the refusal of the Task, word for word. With only the number in `/opt/autobyteus/system-level` changed: `succeeded` after 90 s, health ok, marker file in the home folder kept, all five agent runtimes found, Grok 1.0.112 | Reproduced |
| P-03 | Same run | An earlier `refused` state does not stop a later request | Reproduced |
| P-04 | Docker, arm64: the published 1.5.22-beta.9 package mounted over the built-in one of the published 1.5.17 image ([script](evidence/check-oldest-node-prototype.sh)) | As released (needs 4): `needsNewImage`, exit 1. Needs 3: healthy after 8 s, exit 0. Without `dist/app.js`: exit 1 | Reproduced |
| P-05 | All tags with a Windows archive | Levels 3 and 4 only | Measured |
| P-06 | Same image and package, with a data folder shaped like the PC's (npm Grok in use, `previous` entries) | Grok answered at once (the image's 1.0.112); within about 3 minutes the node had updated it to 1.0.122 from xAI's stable channel by itself. Codex, Claude and Antigravity updated too | Reproduced |
| P-08 | The architecture review's own run: the published 1.5.22-beta.9 arm64 package, needing 3, on the unchanged 1.5.16 image ([report](design-review-report.md)) | Healthy after 12 s, the same process a minute later; `codex`, `claude`, `agy` and `grok` answer. That image has no `dsh`; the server installs it | Reproduced |
| P-07 | Rehearsal of replacing the Linux, on the PC (see FU-001 in [follow-ups.md](follow-ups.md)) | Works, but only by switching the names of two registrations | Measured |

- Not covered by the probes: x64 of P-04 and P-06 (P-02 is x64), and data with real content. AC-002 to AC-004 and AC-008 cover them.
- Temporary diagnostics: the test Linuxes `AbtT-Old`, `AbtT-Next`, `AbtT-Previous`, the folder `D:\abt-1037-test`, a mount point in `/mnt/wsl`, and the local containers, volume and images were removed; checked. The user's `AutoByteus` got only read-only commands.
- Reproduction for implementation to start from: `evidence/check-oldest-node-prototype.sh <level 3 image> <package folder>`.

## Persisted Data And State Facts

No stored shape changes. `state.json` and `update.json` of the starter stay as they are. The old agent-runtime state (`previous`) is read by the current server (P-06).

## Supplemental Artifact Inventory

| Path | Purpose | Status |
| --- | --- | --- |
| `evidence/real-update-on-level-3-linux.sh` | Script of P-02 | Evidence only |
| `evidence/check-oldest-node-prototype.sh` | Script of P-04 | Evidence; the start for the release check |
| `evidence/expose.sh`, `carry.sh`, `linux-name-switch.ps1` | Scripts of P-07 | Evidence for FU-001 only |

## Unknowns And Risks

| ID | Description | Resolution | Status |
| --- | --- | --- | --- |
| R-01 | Is there a part of the server that needs something of level 4? | The only difference is Grok's source (diff above), and autobyteus-884 tested Grok 1.x with the current server in a container | Closed |
| R-02 | The PC may be reinstalled by the user before a release (another team's note, 2026-12-30) | The criteria use test Linuxes from published archives | Closed |

Other teams were told to stay off the PC while this ticket uses it. WSL 2 also runs on GitHub's `windows-2025` machines (run 52732973155), so AC-003 can run there.
