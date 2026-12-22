# Requirements Document

## Document Status

- Status: `Ready for Approval` (DEC-001 to DEC-004 need Ryan)
- Current solution revision ID: SR-001
- Package identifier: `autobyteus-512-memory-searches`
- Request: Project Task autobyteus-512, FU-004 only (authorized 2026-12-22)
- Requested by: `/project_task_manager` (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan
- Requirements owner: Solution Designer. Date: 2026-12-22
- Approved by and reference: pending
- Evidence: [investigation-notes.md](investigation-notes.md)

## Problem And Desired Outcome

- Problem: one tool, `search_memory`, searches only past work (episodic) and does not say so in its name. Nothing searches lessons (semantic). In the 2026-12-19 case the search did return the predecessor's journals, but the agent did not open them until a person sent the paths (E-1, E-3).
- Outcome: an agent starting a job finds how it was done before and what was learned, knows which of the two it is reading, and opens the source itself.

## Use Cases

| UC | Kind | Actor and trigger | Steps and outcome | Errors | Status |
| --- | --- | --- | --- | --- | --- |
| UC-001 | System | An agent starts work similar to earlier work | Searches past runs, optionally only its own or its team's, opens the journal lines, applies what it learned | Index not built or incomplete: said as today; no matches: said | Changed |
| UC-002 | System | An agent needs a rule, preference or lesson | Searches its own and the global semantic documents, opens the document | No matches or empty folders: said | New |
| UC-003 | System | An agent recalls something across the node ("last time …") | Node-wide search of past runs | As today | Preserved |
| UC-004 | User | Ryan searches on the Memory page | As today | As today | Preserved |

Rejected here: searching other agents' semantic documents (new exposure, DEC-003).

## Scope Guardrail

- In scope: the two agent tools, their scopes, descriptions and results; the mentions of `search_memory` in this repository and the agent packages.
- Out of scope: the privacy rule (#497); other nodes (#678); building facts from journals (#233); FU-002, FU-003, FU-005; team-level semantic memory; the Memory page; live changes and a release.
- Preserved: which journals an agent can find (a scope only narrows); the asking run left out; secrets masked in snippets; index build and ranking; file access.
- Prerequisites: none.
- Review authority: a blocking finding cites a REQ or AC below; new behavior is a Requirement Gap for Ryan.

## Requirements (proposed)

| REQ | Requirement | UC | Feasibility |
| --- | --- | --- | --- |
| REQ-001 | `search_episodic_memory {query, limit?, scope?}` searches Work Journals as `search_memory` does today. `scope`: `node` (default, as today), `own` (runs of the same agent definition), `team` (runs of the same team definition). | 001, 003 | Identity is in the run records; coverage to measure in design |
| REQ-002 | A scope is a filter, never a permission: no scope returns a run that today's search could not. `team` outside a team is refused with a plain message. | 001 | N/A |
| REQ-003 | `search_semantic_memory {query, limit?}` searches only the asking agent's own folder and the global folder. Each result gives the document path, lines, heading, snippet, whether it is `own` or `global`, and when the file last changed. | 002 | Word match: 2 of 3 judged questions; meaning match to measure |
| REQ-004 | Each tool's description says what it holds (what happened / what was learned), when to use it, including before starting work similar to earlier work, and to open the source. | 001, 002 | Unproven: before/after runs required |
| REQ-005 | Every agent on every runtime has both tools. `search_memory` is gone, with no alias. Skills, configs and built-in agents that name it are updated in the same change. | all | N/A |
| REQ-006 | Snippets of both tools have secrets masked. | 001, 002 | Exists |
| REQ-007 | No episodic path is added to the system prompt. | 001 | #651 |

## Acceptance Criteria (proposed)

| AC | REQ | Expected outcome | Verification |
| --- | --- | --- | --- |
| AC-001 | 001, 002 | With runs of two teams and two agents, `own` and `team` return only matching runs; `node` returns the same runs in the same order as `search_memory` did | Unit, API/E2E |
| AC-002 | 001 | A match in scope is found even when more than the candidate limit of better matches lie outside it | Unit |
| AC-003 | 003 | A word only in a third agent's semantic folder gives no result and no hint that it exists | Unit, API/E2E |
| AC-004 | 004 | A fresh writer given a new article, not told about paths, opens a predecessor's journal; run several times with the old and the new descriptions on synthetic data, on the model Ryan uses | Live comparison |
| AC-005 | 005 | Both tools listed on every runtime; no live text names `search_memory` | Unit, grep |
| AC-006 | 006 | A planted secret is masked in both tools' snippets | Unit |

## Data Continuity

The journals and semantic documents are only read. The search index is derived; new identity fields should arrive with the start catch-up (C-5, to prove in design).

## Decisions

| DEC | Question | Recommendation and reasoning | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | Two tools, and `search_memory` renamed? | Yes, a clean rename. The names carry the distinction; keeping both names gives agents two tools for one job. Weakest evidence: semantic search, since the writer found its lessons by listing its folder. It adds a second tool definition to every call. | Ryan | Needs user |
| DEC-002 | Episodic path in the prompt? | No. The search already returned the exact paths (E-1); #651 found no accuracy gain; a catalog can be 320 KB. Alternative: one line naming the catalog. | Ryan | Needs user |
| DEC-003 | Whose semantic documents? | Own and global only: what each agent is already told about. All agents' or teammates' documents would be a new exposure and belongs with #497. | Ryan | Needs user |
| DEC-004 | Default episodic scope? | `node`, as he decided in #496; `own` and `team` on request. Alternative: own first, which would hide a predecessor in another role. | Ryan | Needs user |
| DEC-005 | Other nodes | This node only; #678 can add a node label later as an optional field. | Solution Designer | Decided |

## Readiness

Content ready for approval: yes. Approved basis for design: no, awaiting Ryan.
