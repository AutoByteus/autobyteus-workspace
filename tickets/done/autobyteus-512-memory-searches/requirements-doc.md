# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-005
- Package identifier: `autobyteus-512-memory-searches`
- Request: Project Task autobyteus-512, FU-004 only (authorized 2026-12-22)
- Requested by: `/project_task_manager` (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan
- Requirements owner: Solution Designer. Date: 2026-12-22
- Approved by and reference: `User`, 2026-12-22, in this run's conversation, answering the one-tool proposal: "let's use one tool, follow the design principles. First the design the data contract […] after you finish the design you can just... Stop and I'll review your design first before you send for architecture reviewer."
- Changed by Ryan, 2026-12-22, on seeing the design: "So we give it a memory category […] So we remove this past work of".
- Changed by Ryan, 2026-12-22, after implementation had started. He asked whether a scope is needed at all: "even for episodic memory, it's the same, right? Because the search could return, like even from other agents' memory as well. And that's one advantage, actually. […] One agent can also learn from what others have done." I recommended yes to searching every agent's memory, named the privacy cost (any agent can see parts of any other agent's notes, also private ones) and proposed `owner`. His answers: "Yeah, owner is absolutely better. Yeah, let's use owner." and "I think we settled. […] the memory should belong to someone. So it's either the agent […] attach the […] team name there and the owner everyone and shared by all agents yeah I agree now. Now you can continue to work." I told him I take this to include every agent's memory; he then said "Yeah, continue."
- Exact approved baseline: SR-005. SR-003 limited lessons to the asking agent's own and the global memory. SR-001 (two tools) was never approved; SR-002 had the past-work filter that Ryan removed.
- This replaces, for semantic documents only, the Task's "Preserve permissions, no expanding access": Ryan set that constraint and lifted it for this. Files' permissions do not change.
- Behavior-defining supplement: `tool-description.txt` (REQ-006). An earlier text was shown to Ryan on 2026-12-22 and he named `memory_type`; SR-005 changes it for every agent's documents, `owner` and opening both groups (EXP-04 to EXP-06), a wording decision of the Solution Designer within REQ-006
- Evidence: [investigation-notes.md](investigation-notes.md)

## Problem And Desired Outcome

- Problem: `search_memory` searches only past work and does not say that it holds no lessons. Nothing searches lessons. In the 2026-12-19 case the search did return the predecessor's journals, but the agent did not open them until a person sent the paths (E-1, E-3).
- Affected: every agent on every runtime; Ryan, who had to step in.
- Outcome: an agent starting a job finds, with one search, what was learned and how it was done before, knows which of the two it is reading, and opens the source itself.
- Success: a fresh agent given a job similar to an earlier one opens the predecessor's journal without being told a path.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required outcome | Constraint |
| --- | --- | --- | --- |
| An agent | Do a job as well as the last time | Finds and opens lessons and past work | Knows whose memory it reads |
| Ryan | Not to pass on paths by hand | Agents learn from predecessors and from each other by themselves | Files' permissions stay as they are |

## Use Cases

| UC | Kind | Actor and trigger | Steps -> expected outcome | Errors and refusals | Status | Current behavior | Validity and evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | An agent starts work similar to earlier work | Searches once; gets lessons and past work apart; opens the files; applies what it learned | Nothing found, index missing or incomplete: said per group | Changed | Finds past work, is not told to look before similar work | Normal; E-1 to E-5 |
| UC-002 | System | An agent needs a rule, a preference or a lesson | Finds the document and the lines in any agent's or the shared semantic memory, sees whose it is, opens it | Empty folder, no match: said. Meaning search not ready: found by words, said | New | No supported search; the agent lists its folder | Normal; E-2 |
| UC-003 | System | An agent recalls something from anywhere on the node ("last time …") | Node-wide past work, as today | As today | Preserved | As desired | Normal; #496 |
| UC-004 | System | An agent reviews how work was done, or looks up a rule | Searches only episodic or only semantic memory | An unknown value: refused | New | No choice | Normal; asked for by Ryan. No test run used it (EXP-03) |
| UC-005 | User | Ryan searches on the Memory page | As today | As today | Passing through | As desired | Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why not | Evidence |
| --- | --- | --- | --- |
| A rule for who may find whose documents or past work | Out of scope | The privacy rule (#497), parked by Ryan; until then semantic documents are as open as past work already is | C-8, #496 |
| Preferring the asking agent's own documents in the order | Not wanted | Ryan: ordered by how well it matches | L-4 |
| Searching other nodes | Out of scope | #678 | Task text |
| Narrowing episodic memory to the own agent's or team's runs | Not wanted now | Ryan removed it: no run used it, and it needed new facts about every run | X-2 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-004: the tool `search_memory`, its input, result and description, and what it searches.

### Out Of Scope

The privacy rule (#497); other nodes (#678); building facts from journals (#233); FU-002, FU-003, FU-005; team-level semantic memory; the Memory page; the system prompt; live changes; a stable release. (A beta release is wanted: DEC-010.)

### Non-Goals

Changing how past work is ranked. Finding a lesson written in another language than the question when the installed embedding model is English only.

### Preserved Behavior Boundary

UC-003, UC-005. Which journals an agent can find; who can open which file; the asking run left out; secrets masked; how the index is built; the tool's name.

### Prerequisites

None.

### Review Authority

A blocking finding cites a REQ, AC or UC below. New behavior is a Requirement Gap for Ryan. An adjacent concern is a non-blocking note.

## Requirements

| REQ | Requirement | UC | Priority | Rationale | Feasibility evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | One tool, `search_memory`, searches lessons and past work. It answers in two labelled groups, `semantic` first and then `episodic`, never one mixed ranking. | 001-003 | Must | The two answer different questions; a label prevents confusing them | EXP-02 | Ryan 2026-12-22 |
| REQ-002 | Lessons come from the semantic memory of every agent on this node and the global one, ordered by match alone. Each names its owner in words: the agent's name, with its team in brackets when it belongs to one (or its org), or `Everyone (shared by all agents)`. An agent whose definition is gone or cannot be read is named by its ID. | 001, 002 | Must | An agent learns from others and can judge whether a lesson fits its role | L-4, O-1, EXP-06 | Ryan 2026-12-22; the org and the ID: Solution Designer |
| REQ-003 | A lesson result gives the document's path, lines and a snippet, and the heading of the section when it has one. At most 5, one per document. | 002 | Must | Enough to choose and open; keeps each search short | L-1, L-3 | Ryan 2026-12-22 ("the lessons group stays short") |
| REQ-004 | The episodic group returns the same runs, in the same order, with the same fields as today. | 001, 003 | Must | Preserved | N/A | Ryan 2026-12-22 |
| REQ-005 | An optional category searches only semantic or only episodic memory. Without it, both are searched. | 004 | Should | Reviewing work needs one, starting a job both | X-3 | Ryan 2026-12-22 |
| REQ-006 | The description says what each group holds, to search before starting work similar to earlier work, to open what is found in both groups, and that another agent's lesson may not hold for the reader. | 001 | Must | The cause of the 2026-12-19 case; a fitting lesson alone kept agents from the journal (EXP-04) | EXP-02, EXP-06: 8 of 8 | Ryan 2026-12-22 |
| REQ-007 | Lessons are found whether or not the journal index was built and whether or not the embedding model is on disk; matching by words only is said. A search never starts a download. | 002 | Must | Agents on every node | L-2 | Derived |
| REQ-008 | Snippets and headings of both groups have secrets masked. | 001, 002 | Must | Preserved for journals | Exists | Derived |
| REQ-009 | No path to past work is added to the system prompt. | 001 | Must | Results give the path; #651 found no accuracy gain | #651 | Ryan 2026-12-22 |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected outcome | Failure outcome | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 002, 003 | 001, 002 | A query that matches an own document, a global document and a journal | `semantic` with both documents, each with owner, path, lines, heading, snippet; `episodic` with the run | N/A | Unit, API/E2E |
| AC-002 | 002 | 002 | A word that exists only in another agent's document: an agent on its own, a team's agent, an org's agent, an application's team agent with a shortened folder name | The document, with owner `Name`, `Name (Team)`, `Name (Org)`, `Name (Team)` | The agent's definition is gone, or cannot be read: the document with the agent's ID as owner; the search does not fail | Unit, API/E2E |
| AC-011 | 003 | 002 | A match in a document without a heading | The result without `heading` | N/A | Unit |
| AC-003 | 003 | 002 | Seven documents match, one of them in three sections | 5 results, each document once | N/A | Unit |
| AC-004 | 004 | 003, 005 | The same query before and after the change | Same runs, order and fields in `episodic`; the Memory page's result unchanged | N/A | Unit |
| AC-005 | 005 | 004 | The category is `semantic`, `episodic`, absent, or anything else | Only that group; both; a refusal | The other memory is not read | Unit |
| AC-007 | 006 | 001 | A fresh agent gets a job similar to an earlier one, no path in the prompt | It opens the predecessor's journal, also when a lesson already fits | N/A | EXP-06 (done, stub); one live run with the real tool, with a fitting lesson of another agent in the memory |
| AC-008 | 007 | 002 | No journal index; no model on disk; no semantic document on the node yet | Lessons by words and a `coverage` line; no download; an empty group with a note | N/A | Unit |
| AC-009 | 008 | 001, 002 | A planted key in a document's text, in its heading and in a journal | Masked in both snippets and in the heading | N/A | Unit |
| AC-010 | 001, 009 | all | Every runtime | The tool is listed with the same contract; the system prompt is unchanged | N/A | Existing live default-tool test |

## UI, Interaction, And Experience Requirements

N/A — not applicable. No screen changes.

## Quality And Non-Functional Requirements

| Quality | REQ / AC | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-002, REQ-008 | Privacy | Only Markdown files inside the semantic folders are read; links are not followed; secrets are masked | Unit |

What Ryan accepted: any agent on this node, on any runtime and so at any model provider the user connected, can get parts of any other agent's notes, as it already can for past work.

Speed has no fixed limit: with all 190 documents of this node, reading and indexing took 60-125 ms and matching about 12 ms (L-4); about a third of a second with 1,000 documents (S-1).

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes, only the derived search indexes. Journals and semantic documents are only read.
- Acceptable: rebuilding derived data. Not acceptable: asking the user to rebuild the journal index because of this change.

## External Contracts And Dependencies

The tool's input, result and description, read by every agent. No program parses the result ([investigation-notes.md](investigation-notes.md), C-9).

## Supplemental Artifacts

| Path | Purpose | REQ / AC | Status |
| --- | --- | --- | --- |
| `tool-description.txt` | The description agents read; implementation takes it from here | REQ-006, AC-007 | Behavior-defining; see Document Status |
| `evidence/contract-walk/` | The complete contract on synthetic data | all | Evidence only |
| `evidence/EXP-01/` to `EXP-06/` | The description; EXP-06 is the current text | REQ-002, REQ-006, AC-007 | Evidence only |
| `evidence/owner-names/` | The owner's name for this node's real folders | REQ-002 | Evidence only |
| `evidence/lessons-matching/` | How lessons are matched; size and time | REQ-003, REQ-007 | Evidence only |

## Assumptions

None.

## Decisions

| DEC | Question | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | One tool or two? | One: the label prevents confusion, and an agent cannot pick the wrong tool. | Ryan | Decided |
| DEC-002 | A path to past work in the prompt? | No: results give the path. | Ryan | Decided |
| DEC-003 | Whose lessons? | Every agent's and the global ones (SR-005; own and global before). Cost: the expected document was in the first three for 14 of 20 questions instead of 17 (L-4). | Ryan | Decided |
| DEC-004 | Default for past work? | The whole node. | Ryan | Decided |
| DEC-005 | Other nodes? | This node only; #678 can add a node label as an optional field. | Solution Designer | Decided |
| DEC-006 | A filter by own agent or team? | No. | Ryan | Decided |
| DEC-007 | A category for one memory? | Yes, optional, both by default, named `memory_type`. | Ryan | Decided |
| DEC-008 | How to say whose memory it is? | `owner`, in words a language model reads directly. | Ryan | Decided |
| DEC-010 | A release? | A beta release with this ticket, after its merge, by the project's `RELEASE.md`. Ryan, 2026-12-22: "there should be a beta release for this ticket." No stable release and no update of running nodes was asked for. | Ryan | Decided |
| DEC-009 | Internal agents (the Model Router)? | Searched like the others, as their past work already is. | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | 001-003 | 001, 010 |
| REQ-002 | 001, 002 | 001, 002 |
| REQ-003 | 002 | 001, 003, 011 |
| REQ-004 | 001, 003 | 004 |
| REQ-005 | 004 | 005 |
| REQ-006 | 001 | 007 |
| REQ-007 | 002 | 008 |
| REQ-008 | 001, 002 | 009 |
| REQ-009 | 001 | 010 |

## Architecture Phase Input

- Preserve: REQ-004, REQ-007. Verify: an owner's name for every kind of agent.

## Readiness Check

- Content ready for approval: Yes. Approval recorded: Yes. Ready for architecture design: Yes.
