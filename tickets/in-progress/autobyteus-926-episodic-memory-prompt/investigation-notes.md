# Investigation Notes: autobyteus-926

- Worktree / branch: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-926-episodic-memory-prompt`, `codex/autobyteus-926-episodic-memory-prompt`
- Base and finalization target: `origin/personal` @ `9ed7d842ee` (fetched 2026-12-30)
- Authorities read (requirements phase): the skill, `requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `handoff.md`, `project-documents.md`; own lessons (L1)

## Evidence

| Source | Finding | Established |
| --- | --- | --- |
| `src/agent-execution/prompt/carpenter-prompt-composer.ts` | One shared builder makes the sections for both composers; the semantic sections come last among the shared ones | Read |
| Backends `autobyteus`, `codex`, `claude`, `antigravity`, `acp` | Each calls `AgentSemanticMemory.prepareForRun({ agentDefinitionId, memoryDir })` and passes the result to the composer | Read |
| `src/agent-memory/store/memory-homes.ts` | `MemoryHome.agentEpisodicDir(id)` gives the folder, named as the semantic one, in the run's home | Read |
| `src/agent-episodic-catalog/store/episodic-catalog-store.ts` | Writes `catalog.md` only for agents with runs; owns the file name (`EPISODIC_CATALOG_FILE_NAME`) | Read |
| `~/.autobyteus/server-data/memory/episodic/` | Real catalogs: 10.8 KB (`project-task-manager`) to 382 KB (588 runs, this role); header "oldest first", "Maintained by the system: do not edit" | Measured 2026-12-30 |
| `docs/modules/prompt_engineering.md`, "When The Texts Are Read" | Composed at every start and restore; Claude, Antigravity and Grok keep the instructions a conversation began with | Read |
| autobyteus-512 execution report, API-14 | With auto-approve off, Claude asks before it opens an earlier journal; Codex does not | Read |
| autobyteus-651 (journal of 2026-11-26) | 24 runs: all correct with and without the line, about 0.7 fewer tool calls with it; nothing merged | Read |
| `TESTING.md`, row "A runtime's system prompt" | Names the tests a prompt change must run, gated suites included | Read |

## Supplements

None.
