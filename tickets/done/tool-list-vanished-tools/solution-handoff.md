# Solution Handoff — autobyteus-741 (SR-002)

- Outcome: `Architecture Design Complete`
- Classification: `task_size=Medium`, `architectural_risk=High` (design-spec.md, Task Size And Architectural Risk)
- Route: `/architecture_reviewer`. The applied rule: "Architecture Design Complete with task_size=Large or architectural_risk=High".
- Task: autobyteus-741 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, delegated by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Worktree / branch / commit: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools`, `codex/tool-list-vanished-tools`, documents at the commit named in the message (SR-002). Base: `origin/personal` at `262545ca43`. Finalization target: `origin/personal`. No release.

## Package (absolute paths)

- Requirements (Approved, SR-001): `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/requirements-doc.md`
- Investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/investigation-notes.md`
- Design spec (Ready): `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/design-spec.md`
- Solution revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/solution-revision-record.md`
- Follow-ups: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/follow-ups.md`
- Reproduction: `/Users/normy/autobyteus_org/autobyteus-worktrees/tool-list-vanished-tools/tickets/in-progress/tool-list-vanished-tools/evidence/repro-741.test.ts`. To run it, copy it under `autobyteus-server-ts/tests/unit/tmp-repro/`, then run `pnpm -C autobyteus-server-ts exec vitest run tests/unit/tmp-repro/repro-741.test.ts --no-watch`. It passes because it asserts today's stale behavior.

## Summary

**Cause** (Measured from the server log and the run's trace; Reproduced at component level).
- At startup, restart resume restores runs before the background "MCP Tool Registration" has registered the configured MCP tools (`server-runtime.ts:255`). The restored run's Agent Tools session is resolved at that moment, without the `droplet_ssh_*` tools.
- Nothing ever re-resolves it afterwards:
  - the tool registry has no change events;
  - `McpConfigService` tells no one;
  - all five backends return early when the requested names are unchanged.
- The run's next input compared its stored record (19 names) with its session (15) and announced "No longer available". The notice was true about the session; the cause was timing.

**Not recent.** The same notice appears on 11-09, 11-10, 11-18, 11-20, 11-25, 12-01 and 12-06. It exists since autobyteus-324 plus restart resume (autobyteus-285). autobyteus-638 widened the set of restored runs, and the beta.6–11 update restarts made it frequent.

**Fix.**
- A `ConfiguredMcpToolChangeSignal`, owned by `McpConfigService`, marks configured MCP tools as not settled until the startup load completes and during each replacement. It notifies listeners after every change.
- `ToolListUpdateService` runs its existing pass on that signal, and does not announce or record a diff with removals while the tools are not settled.
- The backends re-resolve on every pass. `AgentToolMcpSessionService.replaceForRun` does nothing when the resolution is unchanged. Native rebuilds its tools through `replaceTools`.
- Startup order is unchanged.

**All runtimes are affected today:** Claude, Codex, Grok and DeepSeek harness (ACP), Antigravity and native. A notice appears only for restored runs. New runs created during a window lack the tools silently.

## Review Focus

- The settled state:
  - its start (the Studio creates `McpConfigService` at composition, `startupLoadPending: true`);
  - the standalone host's `NO_CONFIGURED_MCP_TOOL_CHANGES`;
  - a failed startup load still settles.
- `replaceForRun`'s no-op comparison (route tables field by field; the application route escalation trigger).
- Early-return removal in five backends, and the kinds each returns.
- RSK-001: removal notices wait while the tools are not settled, bounded by the MCP timeouts.

## Constraints

Do not touch the founder's running runs, his MCP configuration or personal settings. No release. No rule-file change.

## SR-002 (after ARCH-REV-001)

- **AR-001.** Per-run confirmation is now owned by `ToolListUpdateService` (design-spec DS-005, DS-006):
  - a change count, incremented synchronously;
  - each run's count at its last re-resolution;
  - announce or record a removal only when the tools are settled and the run is current;
  - re-resolve every newly tracked run once, inside its tracking;
  - a per-run apply chain;
  - `deliverIfBusy` after every apply.
- **AR-002.** The signal starts settled. `server-runtime.ts` calls `McpConfigService.declareStartupLoad()` right after `buildStudioServer`, before the stages, listen and restore. The in-process E2E host stays settled.
- **AR-003.** The whole `loadAllAndRegister` body runs in the replacement that completes the startup load.
- **Recommendations adopted:**
  - application routes compared by identity fields and `fingerprint`;
  - the `replaceForRun` comment;
  - the `resetInstance()` note.
- **The SR-001 rename is dropped:** `onDefinitionsChanged` stays, and `onConfiguredToolsChanged` is added.
- Red-first tests for each finding are listed in the design spec, Guidance For Implementation.
- Requirements are unchanged; the classification is unchanged (Medium / High).
