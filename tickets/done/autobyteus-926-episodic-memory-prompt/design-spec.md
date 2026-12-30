# Design Spec: the Episodic Memory section (autobyteus-926)

## Solution And Approval Basis

- Current solution revision: `SR-002`. Requirements approved by the user, 2026-12-30 (`requirements-doc.md`, Document Status).
- User approval of the design: `Not required`. Design status: `Ready`.
- Evidence: `investigation-notes.md`, "Architecture Investigation".
- Authorities read (2026-12-30): `design-principles.md`, project `DESIGN.md`. No conflicts.

All paths below are under `autobyteus-server-ts/`.

## Task Size And Architectural Risk

- Task size: `Medium`. Nine source files, most with one or two lines, inside existing owners; one is new.
- Architectural risk: `Low`. The change adds one read of a file's existence and one prompt section. No stored data, API, access right or ownership boundary changes, and a prompt without a catalog stays identical.
- Escalation trigger: the change needs wider file access, a change to the catalog, or a change to another section.

## Current State And Intended Change

Five backends prepare the run's semantic folders and give them to one composer, which sets the sections and their order. The catalog's path is known only inside the catalog store. The change adds one function that says where a run's catalog is, and the composer renders one more section from it.

## Change Scope

- In scope: UC-001; UC-002 preserved.
- Deliberately left alone: `AgentSemanticMemory` and its folders, Claude's additional directories and Codex's writable roots, the catalog's content and timing, `search_memory`, the existing sections' texts.
- Project rule files (`DESIGN.md`, `TESTING.md`, `RELEASE.md`): not changed.
- Follow-ups: none.

## Task Design Health Assessment

- Posture: Feature. Design issue found: No. Refactor needed: No. Root cause classification: `No Design Issue Found`; the composer and the catalog store absorb the change.
- Triggers considered: *Ownership overlap*: the path of `catalog.md` would get a second author, so the store exports it and uses it itself. *Hidden dependency*: the new function reads the server's memory folder from the app config, a read-only value fixed before startup, as `AgentSemanticMemory` does.
- Not chosen: returning the catalog from `AgentSemanticMemory.prepareForRun`. It would save the five call lines but put episodic data under a semantic name.

## Data Contract; Persisted Data

`Not Affected`. The catalog is read by the agent as it is today; nothing stored or exchanged changes.

## Spines

| ID | Scope | Use Cases | Chain | Governing Owner |
| --- | --- | --- | --- | --- |
| DS-001 | Primary | UC-001, UC-002 | Run start or restore -> runtime backend -> `episodicCatalogOfRun` -> composer -> `renderEpisodicMemorySection` -> the runtime's instructions | The runtime backend; the composer for the order |

No return or bounded local spine.

## Ownership

| Owner | Decides | Does Not Own |
| --- | --- | --- |
| `episodicCatalogFileOf(home, agentDefinitionId)` in `episodic-catalog-store.ts` (new export; `writeCatalog` uses it) | The path of an agent's `catalog.md` in a home | Whether a run is told |
| `episodicCatalogOfRun(run)` in `services/run-episodic-catalog.ts` (new) | Which catalog belongs to a run (the run's home), and that there is none until the file exists | The text; the home rule (`MemoryHomes`) |
| Composer | The section's place, and that `null` means no section | Paths |
| `renderEpisodicMemorySection(catalogPath)` | The exact text | When it appears |

Overlap check, one pass: the path has one owner after the export; a run's home has one owner, `MemoryHomes.ofPath`. Nothing else is held twice.

## Interfaces

```ts
// src/agent-episodic-catalog/services/run-episodic-catalog.ts
/** The catalog of the run's agent in the run's memory home; null when the agent has none there yet. */
export const episodicCatalogOfRun = async (
  run: { agentDefinitionId: string; memoryDir: string | null },
  homes: MemoryHomes = memoryHomesOf(appConfigProvider.config.getMemoryDir()),
): Promise<string | null>
```

- A run with no memory folder, or one in no home: `null`.
- The file is not there: `null`, silently (UC-002).
- Any other failure (an ID that gives no folder name, a permission): `null`, with a logged warning `EPISODIC_CATALOG_NOT_TOLD { definitionId, reason }`. Memory never stops a run from starting, as for the semantic folders.

`SharedCarpenterPromptComposerInput` gets the **required** field `episodicCatalog: string | null`, so a backend that forgets it does not compile. A relative path is refused, as for the semantic folders (generalize `absoluteFolderOrNull`; keep its semantic message unchanged).

## Dependencies

| From | To | Allowed |
| --- | --- | --- |
| The five backends | `agent-episodic-catalog/services/run-episodic-catalog.ts` | Yes |
| `run-episodic-catalog.ts` | `episodic-catalog-store.ts`, `agent-memory/store/memory-homes.ts`, `config/app-config-provider.ts` | Yes |
| `run-episodic-catalog.ts` | `agent-execution`, or the running `EpisodicCatalog` service | No |
| Composer and sections | `agent-episodic-catalog` | No: they receive a path |

## File Mapping

| Path | Change | What |
| --- | --- | --- |
| `src/agent-episodic-catalog/services/run-episodic-catalog.ts` | Add | `episodicCatalogOfRun` |
| `src/agent-episodic-catalog/store/episodic-catalog-store.ts` | Modify | Export `episodicCatalogFileOf`; `writeCatalog` uses it |
| `src/agent-execution/prompt/carpenter-prompt-sections.ts` | Modify | `renderEpisodicMemorySection` |
| `src/agent-execution/prompt/carpenter-prompt-composer.ts` | Modify | The input field; the section after Project and before Semantic Memory |
| `claude-session-bootstrapper.ts`, `codex-thread-bootstrapper.ts`, `agy-agent-run-backend-factory.ts`, `acp-agent-run-backend-factory.ts`, `autobyteus-agent-run-backend-factory.ts` (under `src/agent-execution/backends/`) | Modify | Ask for the catalog beside `prepareForRun` and pass it. In ACP it travels in `PreparedRun`. The AutoByteus factory has 484 effective lines: stay under 500 |
| `src/agent-memory/services/agent-semantic-memory.ts` | Keep | |
| `docs/modules/prompt_engineering.md` | Modify | The table row, the order, the exact text |
| `docs/modules/agent_episodic_catalog.md`, `agent_memory.md`, `agent_execution.md` | Modify | Say that a run is told its catalog; the section list |

Removal plan, legacy and compatibility: nothing is replaced; none kept.

## The Text

```ts
`## Episodic Memory

Your episodic memory is what happened in your earlier runs. The system lists them in \`${catalogPath}\`, newest last, each with the path of its Work Journal.`
```

The user approved these words. Any change to them goes back to him.

## Tests

| AC | Test |
| --- | --- |
| AC-001 | Composer: the exact section between Project and Semantic Memory, for the shared and the native prompt; a relative path refused |
| AC-002 | Composer: with `null`, the output equals the output with a catalog minus exactly this section; the existing exact-text tests pass with `episodicCatalog: null` |
| AC-003 | For each of the five backends: the composed instructions hold the section when the agent's `catalog.md` exists, and no `## Episodic Memory` when it does not |
| AC-004 | `episodicCatalogOfRun`: the node's home, an application's home (a catalog in the node's home alone gives `null`), a Team member's run folder, no file, no memory folder |

Because the field is required, give every direct compose call in the tests a value (list in the investigation notes); the typecheck does not report these. `TESTING.md`, row "A runtime's system prompt", names every other prompt-reading test to run, gated ones included: a second run of the same agent in such a test now has the section.

## Design Walk

| Walk | Result |
| --- | --- |
| UC-001, start, all five backends | Pass: each has the definition ID and `memoryDir` at the compose call |
| UC-001, continued conversation | Pass: composed again where the runtime does so; Claude, Antigravity and Grok keep the instructions the conversation began with, as for every section |
| UC-001, Team member, delegated copy | Pass: the run folder lies in the home; the catalog is per definition |
| UC-001, application's agent | Pass: `ofPath` gives the application's home |
| UC-002, first run | Pass: no file, no section |
| Dependencies and change inventory | Pass: each edge serves DS-001; every area file is listed |

## Guidance For Implementation

- Reproduction to start from: none; this is new behavior.
- No release in this Task. Do not widen what an agent may read or write.
