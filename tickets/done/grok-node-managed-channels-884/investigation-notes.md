# Investigation Notes

## Investigation Meta

- Ticket: autobyteus-884, package `grok-node-managed-channels-884`. Investigator: Solution Designer. Date: 2026-12-20/21.
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/grok-node-managed-channels-884`, branch `codex/autobyteus-884-grok-node-managed-channels`, base `origin/personal`. Finalization target: `origin/personal`.
- Status: requirements and architecture investigation complete.
- Authorities read: `requirements-engineering.md`, `design-principles.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`, all templates, root `DESIGN.md`; relevant parts of `TESTING.md`, `RELEASE.md`, `autobyteus-server-ts/docker/README.md`, `docs/modules/agent_runtimes.md`.

## Initial Request And Clarifications

The Task asks that Grok on node-managed installs (every AutoByteus Docker image) is as current and as clear as on a Mac, plus two follow-ups of #882: FU-008 (a turn Grok started itself that fails must show as failed with its reason) and FU-003 (a typed `/compact` is not an automatic compaction). FU-007 waits until xAI's `stable` is 2.x; it is 1.0.116 today. FU-002, FU-004 and FU-005 are excluded by the Task.

The Task asked for a user-controlled switch between channels on nodes. The user then decided a simpler behavior for Docker, in this conversation (2026-12-20/21), in his words:

1. "I completely agree with you. We should possibly use the correct way to install. Inside the Docker. Basically we should use the correct way of installing."
2. "I mean for the Docker let's just install the latest version right since it's Docker why do we install the older version Don't you think so? There's no need to."
3. "I guess we need to update the Docker how we install in the Docker."
4. Asked whether existing nodes on 1.x should move as a normal update, he answered: "Basically in the Docker, we always, was latest installed the newer version, because it's Docker, right? People just installed the new Docker."

5. "It doesn't make any sense that we installed one older version. [...] On the Mac, it was installed by the user, so the user possibly installed the older stable version, so that's why we need to handle this. But in the Docker, I think it will be automatically the latest version. The reason is that because it was from our Docker itself, right? [...] I also have like a computer as well."

Answers 4 and 5 were first read as "no channel switch on nodes" (SR-001). The user corrected that (2026-12-21):

6. "whether there's a switch button depends on whether what is installed in the Docker right But because the Docker is controlled by us, so of course we want to update the Docker. [...] Of course we want to update the Docker now to use the latest version. [...] But the logic itself [...] It doesn't matter, it's the same set of logic."

So: the image has the latest Grok, and one rule decides the row and the Switch everywhere, by the Grok that is installed (SR-002).

7. After the design review: "Oh, by the way, there should be a beta release. Write this in the requirement." (SR-004)

8. On old copies from npm, first to the Code Reviewer: "We don't try to create a compatible, because that was not compatible. [...] I'll keep our code clean". Then here: "It's not about removing the 1.x support from Docker nodes. [...] It's just the user needs to install the newest Docker anyways"; "the source code just doesn't try to be compatible with how the incorrect grug were installed in the Docker"; "the source code is creating in a way which assumes that the Docker is already used the correct installation [...] We don't write any really dirty code to assume that the user used the NPM to install." (SR-006)
9. On going back: "why do we have like a use the previous version, this option, we should remove it. [...] Remove this functionality completely in this ticket as well. This is not correct. Why would I go back to the previous version?" and "It's completely redundant. Thanks a lot, remove that in this ticket." (SR-007)

The user was told in this conversation that existing containers, such as 8001, need to be recreated once with the new Docker image before they have Grok 2.x.

The Project Task Manager also asked whether the image's npm install of Grok can use Grok's own updater afterwards, and which program the managed launcher then runs. Answered under Runtime Findings, rows 1 to 4.

## Existing Use Cases And Supported Product Paths

| UC ID | Current behavior | Evidence |
| --- | --- | --- |
| UC-001, UC-002 | The image and the node install Grok from npm. npm has only 1.x, so the row says "Up to date" at 1.0.116 and names no channel | `docker/Dockerfile.monorepo:86-115`; `agent-runtime-install-catalog.ts` entry `grok`; `agent-runtime-node-installs.ts` `readNewestVersion` returns `channel: null` |
| UC-003 | "Use previous version" returns to the kept copy and skips the version left | `startUsePrevious`; container test NI-03 |
| UC-004 | A newer image copy replaces an older store copy at start; the store copy becomes the previous version | `reconcileCommand` |
| UC-006 | A failed prompt that Grok started itself ends as a completed turn, without a reason | `acp-agent-session.ts` `endTurnFor`; `evidence/managed-copies.txt`, `own-fails` |
| UC-007 | On 2.x a typed `/compact` is recorded with trigger `auto` | `acp-session-update-converter.ts` `compaction`; `grok-build-compaction-status-payload.ts` (`trigger: "auto"` is fixed for a start) |

## Runtime, Probe, Or Reproduction Findings

All in throwaway containers of `autobyteus/autobyteus-server:beta` (linux-arm64) unless noted, without an account. The live node 8001 was only read. Nothing was changed there or on the Mac.

| # | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| 1 | `grok update` on the image's npm Grok | Works: 1.0.106 became 1.0.116, still as an npm install | Reproduced | `evidence/upd-stable.txt` |
| 2 | The same through a launcher like the node's, which names a fixed copy | Grok says "Updated" and exits 0, but the launcher still runs the old copy | Reproduced | `evidence/upd-storelike.txt` |
| 3 | `grok update --channel unified` on an npm install | Refused: only a Grok installed with xAI's standard installer can switch channels | Reproduced | `evidence/upd-unified.txt` |
| 4 | The same after xAI's 1.x installer, signed out | Refused: asks to sign in | Reproduced | `evidence/official-installers-plain.txt` |
| 5 | xAI's 2.x installer in a separate home, exact version | Exit 0; 668 MB in that home; one program of 292 MB is all the node needs. Nothing outside the folder, nothing left running. 20 to 60 s | Reproduced | `evidence/latest-in-image.txt`, `evidence/official-installers-managed.txt` |
| 6 | The same on linux-amd64 (emulated, `node:22-bookworm`) | Exit 0, the program runs | Reproduced | `evidence/latest-in-image.txt` |
| 7 | A version that does not exist | Exit 1 with a clear message; nothing installed | Reproduced | `evidence/latest-in-image.txt` |
| 8 | The single 2.0.25 program runs agent turns with a tool in a home that has a 1.x sign-in file and was used by 1.0.116 | Works. The sign-in file is byte for byte the same. First session open 3.7 to 5.2 s, later 1.8 s | Reproduced | `evidence/managed-copies.txt` |
| 9 | Grok's own prompt fails | 1.x and 2.x: `turn_completed` with `stop_reason: "error"` and `error: {code, message, data: {message, http_status}}`, the same shape as a failed `session/prompt`. No other frame says it | Reproduced | `evidence/managed-copies.txt` (2.x); `../../done/grok-update-channels-882/evidence/grok-2-agent-runs/review-failing-prompts.txt` (both) |
| 10 | Compaction on 2.x | Typed (`/compact`, also with words after it): `auto_compact_started`, reason "Compacting to fit the context window", `no_estimate: true`. Automatic: `auto_compact_started`, reason "Context window 98% full". No field says who asked | Reproduced | `evidence/managed-copies.txt` |
| 11 | 2.x unpacks about 375 MB into `~/.grok/runtime` for each version, and did not remove the older version's folder at the next two starts | Two versions: two folders. Grok has no command to clean it; whether it cleans later is unknown | Measured | `evidence/runtime-folder-growth.txt`, `evidence/runtime-folder-cleanup.txt` |
| 12 | xAI's 1.x installer, run with the server's `PATH` | Writes `grok`, `agent` and `gork` links into `/usr/local/bin`. The 2.x installer does not | Reproduced | `evidence/managed-copies.txt`, part links |
| 13 | A 2.x conversation opened by 1.x | 1.x answers `FS_NOT_FOUND`; AutoByteus renews the session (autobyteus-599). A 1.x conversation opened by 2.x continues | Reproduced in #882 | `../../done/grok-update-channels-882/evidence/grok-2-agent-runs/2x-session-on-1x.txt`, `restore-1x-on-2x.txt` |

| 14 | `grok --version` of three copies | 2.0.25 ends with `[unified]`; 1.0.116 (xAI's installer) and 1.0.106 (npm) have no tag | Reproduced | `evidence/version-names-channel.txt` |
| 15 | Both installers with `GROK_HOME`, `GROK_BIN_DIR`, `TMPDIR` in one home and its `bin` first on `PATH` | Exit 0; no link outside | Reproduced | `evidence/version-names-channel.txt` |
| 16 | Each installer with hanging downloads, then SIGTERM to its process group | 17 processes before, none after 1 s | Reproduced | `evidence/stop-process-group.txt` |
| 17 | The same through `RuntimeProcessOperation` as it is today | Does not end at its time limit, only when the downloads end | Reproduced by the architecture reviewer | `evidence/arch-rev-001-checks.txt` |

| 18 | What Grok 1.x prints after `--version` with its cache `~/.grok/version.json` | No cache: no tag. Cache newer or equal: `[stable]`. Cache older than the program: `[alpha]`, also for a stable build and after an agent start. 2.0.25 prints `[unified]` in every case. `grok update --check --json` writes the cache; servers from v1.5.8-beta.2 until v1.5.17-beta.5 ran it on nodes | Reproduced by the architecture reviewer. It corrects row 14, which had empty homes | `evidence/arch-rev-002-checks.txt`, section 1 |
| 19 | Restart after going back twice, image 2.0.25 | Today's rule takes 2.0.25 again. With `seenImage` 1.x stays, and a later image 2.0.27 is still taken; a state file without the field works | Reproduced with the real class: the fault by the reviewer, the rule in a scratch clone by me | `evidence/arch-rev-002-checks.txt`, section 2; `evidence/seen-image-prototype.txt` |
| 20 | A volume of an older AutoByteus (npm copies 1.0.116 active, 1.0.112 previous, with and without a skipped version), image 2.0.25, `earlierEntry` and `programOf` removed | The launcher runs 2.0.25 right after `open`, and also after `reconcile` | Real `AgentRuntimeNodeInstalls` with fake programs in a scratch clone, 2 of 2 passed, 2026-12-21; the test was thrown away on purpose (DEC-012) | This row |
| 21 | The node store with one recorded copy, no `seenImage`, and pruning at the next start or update | Old folders stay until then and are never recorded; a newer image is used; a released state with `previous` works; an image unreadable at one start stays in use; a replaced `dsh` copy keeps its Node until the next start | Real `AgentRuntimeNodeInstalls` with fake programs in a scratch clone, 5 of 5 passed, with the Node cleanup of AR-009. Rows 19 and 20 are history: `seenImage` is withdrawn | `evidence/no-previous-version-prototype.txt` |

The live node (read only, 2026-12-20): 8001 runs the store copy 1.0.116 with 1.0.112 as the previous version; both came from npm.

## External Contracts

| Contract | Facts on 2026-12-21 |
| --- | --- |
| xAI 2.x feed and installer | `https://x.ai/cli/unified/latest` names 2.0.25. `https://x.ai/cli/unified/install.sh [X.Y.Z]` checks the download's SHA-256, honours `HOME`, `GROK_HOME`, `TMPDIR`; `GROK_CHANNEL=alpha` would select another feed. Older builds are kept only partly (2.0.21, 2.0.15 yes; 2.0.19, 2.0.10 no) |
| xAI 1.x | `https://x.ai/cli/stable` names 1.0.116. npm `@xai-official/grok` has only 1.x. xAI's docs give new users the 2.x installer |

## Persisted Data And State Facts

- `<data>/agent-runtimes/state.json`: per command `active`, `previous`, `skipped`. It holds one skipped version and does not say which image was looked at (row 19), so it needs one optional field.
- Existing Grok store copies hold their program at `node_modules/@xai-official/grok/bin/grok-native`. `copyExists` and `runArgv` look for the catalog's one `entry`; if that entry changes, a kept 1.x copy looks missing and is removed at the next start. The user accepts that (DEC-012).
- An older server that finds a new-style copy treats it as missing and returns to the previous or the image copy (`open`, `reconcileCommand`).
- `docker/system-level.json` (level 3) covers the Dockerfile part that installs Grok. Any change there needs level 4 (`check-system-level.mjs`), and a node refuses a server package that needs a higher level than its image provides (`docker/starter/system-facts.mjs:19`). So existing containers get the new server, and Grok 2.x, only after they are recreated with the new image; a level 4 package on `:beta` is refused with `NEEDS_NEW_IMAGE` (`evidence/arch-rev-001-checks.txt`). Therefore 1.x is in use under the new server only after "Use previous version". Levels 2 and 3 were raised the same way.

## Supplemental Artifact Inventory

| Path | Purpose |
| --- | --- |
| `evidence/*.txt` | Results named above |
| `probes/*` | The scripts that made them; each header says how to run it |

## How The Page Carries A Switch

`AgentRuntimeStatusService.startSwitchChannel`, GraphQL and `AgentRuntimeRow.vue` depend only on the installer's reading (`channel`, `newerChannel`). For node installs `updatesHere` is true in every window, so the row shows the button and never the command. Only `AgentRuntimeNodeInstalls` returns null for both today.

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Status |
| --- | --- | --- | --- |
| RK-001 | Unknown | A signed-in 2.x turn inside a Docker node was not run (no account in tests). On the Mac a signed-in 2.x turn worked in #882 | Open, reported |
| RK-002 | Risk | Disk use grows by about 375 MB per 2.x version in the node's root home | Follow-up FU-001 |
| RK-003 | Risk | 2.x is newer than what xAI calls stable | Accepted by the user; "Use previous version" stays |
