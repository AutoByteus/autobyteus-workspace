# Docs Sync Report — autobyteus-512

## Scope

- Ticket: autobyteus-512, FU-004 (`search_memory` answers from semantic and episodic memory), SR-005
- Trigger: test-code review pass CRR-004, delivery package from `/code_reviewer`
- Bootstrap base reference: `4f85e08da4` (`origin/personal`)
- Integrated base reference used for docs sync: `2adb47d78c` (`origin/personal`), merged as `7367f6469e`
- Post-integration verification reference: [evidence/delivery/DLV-01-integrated-rerun.txt](evidence/delivery/DLV-01-integrated-rerun.txt)

## Why Docs Were Updated

- Summary: implementation updated the long-lived docs with the code. Delivery checked them against the merged code and
  changed nothing further.
- Why this should live in long-lived project docs: what a search covers, and whose documents it can return, is lasting
  behavior that any later change to memory or to privacy has to know.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/memory_search.md` | The module's doc | No change | Checked against `memory-search.ts`, `semantic-memory-search.ts`, `memory-owners.ts` and `memory-tool-manifest.ts`: groups, `owner`, five documents, one section per document, `coverage`, `memory_type` match |
| `autobyteus-server-ts/docs/modules/agent_memory.md` | Says who reads semantic memory folders | No change | Says `search_memory` reads every agent's folder |
| `autobyteus-server-ts/docs/modules/agent_tools.md`, `embeddings.md`, `README.md` | Changed with the code | No change | Match the merged code |
| `autobyteus-server-ts/docs/modules/agent_tools_mcp_server.md`, `model_routing.md`, `prompt_engineering.md`, `tool_list_updates.md`, `agent_work_journal.md` | Mention `search_memory` or memory search | No change | Their statements still hold |
| `GLOSSARY.md` | Changed on both sides | No change | Merged without conflict; the Memory search entry and the base's account entries both stand |
| `TEST-CATALOG.md`, `TESTING.md`, `DESIGN.md`, `RELEASE.md` | Project rule files | No change | Nothing in them describes behavior this change alters |

No long-lived doc was found that calls an agent's semantic memory private to it. The one such sentence, in the Model
Router's built-in instructions, was removed by implementation.

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| None by delivery | — | — | Implementation's updates (`fe20ca175f`) are accurate on the merged state |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Semantic memory is searchable by every agent | Any agent on the node can get parts of any other agent's notes; accepted until the privacy rule (#497) | `requirements-doc.md` (REQ-002, QR-001) | `memory_search.md`, `agent_memory.md`, `GLOSSARY.md` |
| Owner naming | `owner` is looked up at each search and never stored; fallbacks for a gone or unreadable definition | `design-spec.md` | `memory_search.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `scope` on semantic results, and the asking-agent lookup (`asking-agent.ts`), both never released | `owner`; a search gives every agent the same semantic answer | `memory_search.md` |
| `MemorySearch.search` | `searchEpisodicMemory` and `searchSemanticMemory` | `memory_search.md`, Public Boundary |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize into `personal`, then release the beta (DEC-010)
- Notes: none
