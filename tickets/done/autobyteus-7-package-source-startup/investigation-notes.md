# Investigation Notes — autobyteus-7

- Worktree: `autobyteus-7-package-source-startup`, branch `fix/autobyteus-7-package-source-startup`, base `origin/personal`
  6db0e7a26c431ad622348689797705cc5efecbb1 (2027-01-01); nothing newer on 2027-01-02. Finalization target: `origin/personal`.
- Revision: `SR-010`. Code paths below are under `autobyteus-server-ts/src/` unless they start with `autobyteus-web/`.
- Read for this revision: the solution-designer skill, its references and templates; root `DESIGN.md`, `TESTING.md`, `AGENTS.md`;
  server and web `AGENTS.md`; the Task with its comments.
- Earlier rounds (SR-001 to SR-007, 2026-11-21 to 2026-12-03) reproduced the collision at older heads, also with the real Codex
  `skills/list` (Codex 0.171.0 and 0.173.0: it finds the old copy, asks for the new one, and hits the collision). Their probes no
  longer run on today's file layout and are replaced by the evidence below.

## Evidence

| ID | How | Source | Finding |
| --- | --- | --- | --- |
| E1 | Read + **Reproduced** at 6db0e7a26c | `evidence/reproduction.test.ts` (2 tests); `agent-execution/backends/shared/workspace-skill-materializer.ts`, `workspace-skill-links.ts`, `run-workspace-skills.ts`; `agent-packages/services/agent-package-service.ts:161` | Who holds a link is known only in memory (`registry`). After an exit without release the link is the workspace's: a live link to another folder is refused ("already points to live target"). A holder in this process with another source is refused ("is being materialized from"). `removePackage` touches no link; it deletes a GitHub package's files, but leaves a local folder where it is, so those links stay alive |
| E2 | Read (log of the user's computer, read-only) | its `server.log` | The collision happened twice for a Claude agent: the link led to the local package instead of the GitHub one. "Server shutdown exceeded 10s; forcing exit" four times: an ordinary quit with agents open leaves links behind |
| E3 | **Measured** (read-only; the removal part on a copy) | `evidence/old-skill-links-probe.mjs` and output | 115 skill links in the 9 known workspace folders; every one lies in a folder that `workspaces.json` or the temporary workspace names. 106 lead to the old local package; 95 of them work, and all 95 have the exact form AutoByteus makes; the other 11 are dead (skills that no longer exist) and are replaced or dropped at start today. From one blocked link, the common ending of the old and the new path gives exactly the old and the new package root in both workspaces, and one question covers 51 of 51 and 44 of 44 |
| E4 | Read | `agent-collaboration/execution/backends/configured-agent-execution-support.ts:59` and `-handle.ts:409`; `collaboration-agent-presentation-event-adapter.ts:86`; `autobyteus-web/services/agentStreaming/handlers/agentStatusHandler.ts:163` | A member's failed start publishes an error card with the error's own `code` when it has one, else a general one. The web keeps `code` on the error segment. No new field is needed on the way |
| E5 | Read | `agent-execution/services/agent-run-command-coordinator.ts:117`; `autobyteus-web/services/agentStreaming/agentStreamMessageProjector.ts:150`, `pendingTray.ts:58` | A single agent's failed start answers `ACTIVATION_FAILED` whatever the cause; the web puts that code on the same error segment. The run stays (the web prepares it first), so a card's button has a run to name. A run made in one call (`createAgentRun`: applications) is undone after a failed start: only text reaches the caller |
| E6 | Read | `codex/codex-workspace-skill-request-planner.ts`, materializer `reconcileResolved` | A Codex agent that already finds exactly the chosen copy takes no hold (`reconcile-discoverable`), so the registry does not know it uses the link |
| E7 | Read | `shared-workspace-skill-entry.ts` | In a shared folder the workspace's link leads to a link of its own per computer, never straight to the package. One that no agent uses is moved by itself at start. The cleanup's exact form does not match it. An ordinary link left from before the folder was shared is a collision like any other |
| E8 | Read | `workspaces/workspace-registry-store.ts`, `workspace-manager.ts` (`runFolderCheck`), `file-shares/file-shares.ts` | The saved workspace list. `runFolderCheck` waits for a share that is still connecting, so the cleanup does not use it: `FileShares.shareOf` says from saved data whether a folder is in a share |
| E9 | Read | `autobyteus-web/stores/activeContextStore.ts:259` `canContinueFailedTurn` | True only for the shown run, when it is not read-only, a peer's or an application's: the rule the button needs |
| E10 | **Trial** in the worktree, then removed (SR-009) | first version of `evidence/trial.patch`, 7 trial tests | The design's central class, wired into `RunWorkspaceSkills`: removal, keeping used links (also E6's), one question for all, replace then start, naming the agent, a real folder, a changed link: 7 of 7 pass, and all 59 existing tests in the two skill-link folders still pass |
| E11 | **Trial** changed for ARCH-REV-001, then removed (SR-010) | `evidence/trial.patch` (apply at the base; 12 trial tests); `evidence/architecture-review-probe.test.ts` | The reviewer showed that the first trial offered a project's own relative link, and did not know an `ALL_INSTALLED` agent working through an old link. With `settle` and the absolute-target rule both are right, as are members of one team refused together, an agent that began to use an offered link, and mid-run adds: 119 of 119 tests in `backends/shared` and `backends/skills` pass; production type check 0 errors |
| E12 | **Reproduced in the built app** with a real Claude agent, no fix (1.5.24-beta.7, same code here as the base) | `evidence/app-reproduction.md` | Both refusals appear in the chat after moving the package from a folder to GitHub: with the first run open, and after a killed app was started again. Deleting the one link cures it. A normal quit leaves no link. The steps serve as the before/after check of AC-002, AC-004 and AC-007 |

- Collision error consumers: `workspace-skill-materializer.ts:251` compares the message's first words; four test files read the text.
- Link folders per runtime: `.claude/skills`, `.codex/skills`, `.grok/skills`, `.dsh/skills`. Antigravity uses a folder per run.
- Temporary diagnostics: the trial, removed from the source. **Reproduction to start from:** `evidence/reproduction.test.ts`, and
  the trial tests in `evidence/trial.patch` as the target.
- Not run: a real provider agent and the built app. AC-002, AC-004 and AC-007 ask API/E2E for them, in an isolated instance with
  its own data; never the user's packages or links.
- Prerequisites: none. Follow-ups: FU-001.
