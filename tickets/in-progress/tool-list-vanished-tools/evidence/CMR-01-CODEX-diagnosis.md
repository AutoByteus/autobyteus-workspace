# CMR-01-CODEX — diagnosis of the attempt-1 failure (test prompt, not product)
Commands: the final run at 9e4c3d09f5 (`evidence/CMR-final-attempt1.log`), then two reruns of CMR-01-CODEX alone at the uncommitted diagnostics version (the second kept its runtime root so the Codex rollout could be read; the root was removed afterwards)
Commit: 9e4c3d09f5 / working tree before 6d3de2c0be
Environment: macOS Darwin 25.5.0, Node v22.23.1, built dist/app.js of my worktree, codex app-server (gpt-6.1-terra), throwaway CODEX_HOME
Date: 2026-12-06
Case ID: CMR-01-CODEX
---
## Observed
- Attempt 1 (final run): `AssertionError: CMR-01-CODEX: R1's cmr_echo works after the load (AC-001) (DONE): expected false to be true`.
- Diagnostic rerun 1: failed one step earlier, before any restart: `R1 calls cmr_echo before the restart (DONE)`. That is a fresh run with the server registered, so no 741 path was involved yet.
- Diagnostic rerun 2: the call before the restart passed and the call after the load failed again, with the turn's entries `[{"kind":"message","role":"user","content":"Call the cmr_echo tool once with text \"CMR-68B449\". If you do not have that tool, do not call any tool. Then reply with exactly: DONE"},{"kind":"message","role":"assistant","content":"DONE"}]`. No tool call was attempted.

## The Codex rollout of rerun 2 (`codex-home/sessions/.../rollout-*.jsonl`)
- Line 2, `additional_tools` at the thread start: `cmr in additional_tools: False | autobyteus_agent_tools mentions: 0`. Codex lists MCP tools to the model only inside its code-mode `exec` tool (`ALL_TOOLS`, `tools[...]`).
- Line 11, the turn before the restart: `custom_tool_call` `exec` with `const t = ALL_TOOLS.filter(x => x.name.includes("cmr_echo")); if (t.length === 1) await tools[t[0].name]({text:"CMR-D898A3"});`, then `Script completed`. The model looked the tool up and called it.
- Lines 21–30, the window turn ("Reply with exactly: OK"): `thread_settings_applied` with no new developer message, so no reopen.
- Lines 31–39, the turn after the load: `thread_settings_applied`, then a new developer `<skills_instructions>` message and `world_state` at the turn start. The thread was reopened at the next turn start, as the design says (Codex: reopen at next turn start). The model then answered `DONE` at once, with no `exec`.

## Conclusion
The product reopened the restored Codex thread at the turn after the load. The model skipped looking for a tool it cannot see at the top level, because the prompt offered "If you do not have that tool, do not call any tool" as a way out. The test is fixed in 6d3de2c0be: the prompt asks the model to look the tool up and call it, with no way out. A tool that is really absent still fails the case. Attempt 1's earlier run of the same case (`evidence/CMR-live.log`, at be3af4b688) passed with both calls succeeding.
