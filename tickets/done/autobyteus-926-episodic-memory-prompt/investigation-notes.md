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

## Architecture Investigation (2026-12-30, after approval)

Authorities read: `design-principles.md`, project `DESIGN.md`, `TESTING.md` (the prompt, required-input and removed-behavior rows).
All paths are under `autobyteus-server-ts/`. Everything here was read, not run.

| Source | Finding |
| --- | --- |
| `src/agent-execution/prompt/carpenter-prompt-composer.ts` (`buildSharedCarpenterPromptSections`) | The Project section, then the two semantic sections. The one place that sets the order |
| Compose calls | Five: `claude-session-bootstrapper.ts:105`, `codex-thread-bootstrapper.ts:218`, `agy-agent-run-backend-factory.ts:100`, `acp-agent-run-backend-factory.ts:157` (Grok Build and DeepSeek Harness), `autobyteus-agent-run-backend-factory.ts:339`. Each has the definition ID and the run's `memoryDir` at hand |
| `src/agent-memory/store/memory-homes.ts` (`MemoryHomes.ofPath`) | Gives the home a run folder lies in, or null; needs the server's memory folder as its root |
| `episodic-catalog-store.ts` (`writeCatalog`) | The only code that builds the path of `catalog.md` |
| `tests/setup/prisma-env.ts` | Tests run on a temporary app data folder, so reading the memory folder from the app config in a test touches no real data |
| `process-run-supervisor-input.ts:23` | `agent-execution` already imports `agent-episodic-catalog`, so no new edge between the two modules |
| Tests that compose directly | `carpenter-prompt-composer`, `semantic-memory-prompt-section`, `collaboration-prompt-sections`, `member-collaboration-instruction-provider-parity`, `claude-session-tool-gating` (unit); `claude-agent-websocket-interrupt-resume.e2e`, `tests/e2e/helpers/claude-live-agent-harness.ts` |
| Effective lines | Largest touched file: `autobyteus-agent-run-backend-factory.ts`, 484; the limit is 500 |

## Supplements

None.
