# Requirements Document

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-003
- Package identifier: `autobyteus-512-memory-searches`
- Request: Project Task autobyteus-512, FU-004 only (authorized 2026-12-22)
- Requested by: `/project_task_manager` (`project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for Ryan
- Requirements owner: Solution Designer. Date: 2026-12-22
- Approved by and reference: `User`, 2026-12-22, in this run's conversation, answering the one-tool proposal: "let's use one tool, follow the design principles. First the design the data contract […] after you finish the design you can just... Stop and I'll review your design first before you send for architecture reviewer."
- Changed by Ryan, 2026-12-22, on seeing the design: "So we give it a memory category […] So we remove this past work of".
- Exact approved baseline: SR-003. SR-001 (two tools) was never approved; SR-002 had the past-work filter that Ryan removed.
- Behavior-defining supplement: `tool-description.txt` (REQ-006), shown to Ryan with the design on 2026-12-22; he then named `memory_type`
- Evidence: [investigation-notes.md](investigation-notes.md)

## Problem And Desired Outcome

- Problem: `search_memory` searches only past work and does not say that it holds no lessons. Nothing searches lessons. In the 2026-12-19 case the search did return the predecessor's journals, but the agent did not open them until a person sent the paths (E-1, E-3).
- Affected: every agent on every runtime; Ryan, who had to step in.
- Outcome: an agent starting a job finds, with one search, what was learned and how it was done before, knows which of the two it is reading, and opens the source itself.
- Success: a fresh agent given a job similar to an earlier one opens the predecessor's journal without being told a path.

## Stakeholders, Actors, And Outcomes

| Actor | Goal | Required outcome | Constraint |
| --- | --- | --- | --- |
| An agent | Do a job as well as the last time | Finds and opens lessons and past work | Sees no memory it could not find or was not told about before |
| Ryan | Not to pass on paths by hand | Agents learn from predecessors by themselves | No wider access to private history |

## Use Cases

| UC | Kind | Actor and trigger | Steps -> expected outcome | Errors and refusals | Status | Current behavior | Validity and evidence |
| --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | An agent starts work similar to earlier work | Searches once; gets lessons and past work apart; opens the files; applies what it learned | Nothing found, index missing or incomplete: said per group | Changed | Finds past work, is not told to look before similar work | Normal; E-1 to E-5 |
| UC-002 | System | An agent needs a rule, a preference or a lesson | Finds the document and the lines in its own or the global semantic memory, opens it | Empty folder, no match: said. Meaning search not ready: found by words, said | New | No supported search; the agent lists its folder | Normal; E-2 |
| UC-003 | System | An agent recalls something from anywhere on the node ("last time …") | Node-wide past work, as today | As today | Preserved | As desired | Normal; #496 |
| UC-004 | System | An agent reviews how work was done, or looks up a rule | Searches only episodic or only semantic memory | An unknown value: refused | New | No choice | Normal; asked for by Ryan. No test run used it (EXP-03) |
| UC-005 | User | Ryan searches on the Memory page | As today | As today | Passing through | As desired | Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why not | Evidence |
| --- | --- | --- | --- |
| Searching another agent's or a teammate's semantic documents | Out of scope | New exposure; belongs to the privacy rule (#497) | C-8 |
| Searching other nodes | Out of scope | #678 | Task text |
| Narrowing episodic memory to the own agent's or team's runs | Not wanted now | Ryan removed it: no run used it, and it needed new facts about every run | X-2 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-004: the tool `search_memory`, its input, result and description, and what it searches.

### Out Of Scope

The privacy rule (#497); other nodes (#678); building facts from journals (#233); FU-002, FU-003, FU-005; team-level semantic memory; the Memory page; the system prompt; live changes; a release.

### Non-Goals

Changing how past work is ranked. Finding a lesson written in another language than the question when the installed embedding model is English only.

### Preserved Behavior Boundary

UC-003, UC-005. Which journals an agent can find; the asking run left out; secrets masked; how the index is built; file access; the tool's name.

### Prerequisites

None.

### Review Authority

A blocking finding cites a REQ, AC or UC below. New behavior is a Requirement Gap for Ryan. An adjacent concern is a non-blocking note.

## Requirements

| REQ | Requirement | UC | Priority | Rationale | Feasibility evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | One tool, `search_memory`, searches lessons and past work. It answers in two labelled groups, `semantic` first and then `episodic`, never one mixed ranking. | 001-003 | Must | The two answer different questions; a label prevents confusing them | EXP-02 | Ryan 2026-12-22 |
| REQ-002 | Lessons come only from the asking agent's own semantic memory and the global one, and each says which. Nothing shows that other agents' documents exist. | 002 | Must | No wider access | C-2 | Ryan 2026-12-22 |
| REQ-003 | A lesson result gives the document's path, lines, heading and a snippet. At most 5, one per document. | 002 | Must | Enough to choose and open; keeps each search short | L-1, L-3 | Ryan 2026-12-22 ("the lessons group stays short") |
| REQ-004 | The episodic group returns the same runs, in the same order, with the same fields as today. | 001, 003 | Must | Preserved | N/A | Ryan 2026-12-22 |
| REQ-005 | An optional category searches only semantic or only episodic memory. Without it, both are searched. | 004 | Should | Reviewing work needs one, starting a job both | X-3 | Ryan 2026-12-22 |
| REQ-006 | The description says what each group holds, to search before starting work similar to earlier work, and to open what is found. | 001 | Must | The cause of the 2026-12-19 case | EXP-02, EXP-03: 5 of 5 against 2 of 5 | Ryan 2026-12-22 |
| REQ-007 | Lessons are found whether or not the journal index was built and whether or not the embedding model is on disk; matching by words only is said. A search never starts a download. | 002 | Must | Agents on every node | L-2 | Derived |
| REQ-008 | Snippets and headings of both groups have secrets masked. | 001, 002 | Must | Preserved for journals | Exists | Derived |
| REQ-009 | No path to past work is added to the system prompt. | 001 | Must | Results give the path; #651 found no accuracy gain | #651 | Ryan 2026-12-22 |

## Acceptance Criteria

| AC | REQ | UC | Trigger | Expected outcome | Failure outcome | Verification |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | 001, 003 | 001, 002 | A query that matches an own document, a global document and a journal | `semantic` with both documents, each with own or global, path, lines, heading, snippet; `episodic` with the run | N/A | Unit, API/E2E |
| AC-002 | 002 | 002 | A word that exists only in a third agent's semantic folder | No lesson, and no hint that it exists | N/A | Unit, API/E2E |
| AC-003 | 003 | 002 | Seven documents match, one of them in three sections | 5 results, each document once | N/A | Unit |
| AC-004 | 004 | 003, 005 | The same query before and after the change | Same runs, order and fields in `episodic`; the Memory page's result unchanged | N/A | Unit |
| AC-005 | 005 | 004 | The category is `semantic`, `episodic`, absent, or anything else | Only that group; both; a refusal | The other memory is not read | Unit |
| AC-007 | 006 | 001 | A fresh agent gets a job similar to an earlier one, no path in the prompt | It opens the predecessor's journal | N/A | EXP-02, EXP-03 (done, stub); one live run with the real tool |
| AC-008 | 007 | 002 | No journal index; no model on disk; no semantic folder yet | Lessons by words and a `coverage` line; no download; an empty group with a note | N/A | Unit |
| AC-009 | 008 | 001, 002 | A planted key in a document's text, in its heading and in a journal | Masked in both snippets and in the heading | N/A | Unit |
| AC-010 | 001, 009 | all | Every runtime | The tool is listed with the same contract; the system prompt is unchanged | N/A | Existing live default-tool test |

## UI, Interaction, And Experience Requirements

N/A — not applicable. No screen changes.

## Quality And Non-Functional Requirements

| Quality | REQ / AC | Area | Constraint | Verification |
| --- | --- | --- | --- | --- |
| QR-001 | REQ-002, AC-002 | Privacy | No semantic document of another agent is read for a search | Unit |

Speed has no fixed limit: a semantic search took 25-222 ms on real folders (L-3), about a third of a second with 1,000 documents (S-1).

## Data Continuity And Acceptable Loss

- Persisted data affected: Yes, only the derived search indexes. Journals and semantic documents are only read.
- Acceptable: rebuilding derived data. Not acceptable: asking the user to rebuild the journal index because of this change.

## External Contracts And Dependencies

The tool's input, result and description, read by every agent. No program parses the result ([investigation-notes.md](investigation-notes.md), C-9).

## Supplemental Artifacts

| Path | Purpose | REQ / AC | Status |
| --- | --- | --- | --- |
| `tool-description.txt` | The description agents read; implementation takes it from here | REQ-006, AC-007 | Behavior-defining; approved with the design |
| `evidence/contract-walk/` | The complete contract on synthetic data | all | Evidence only |
| `evidence/EXP-01/` to `EXP-03/` | The description | REQ-006, AC-007 | Evidence only |
| `evidence/lessons-matching/` | How lessons are matched; size and time | REQ-003, REQ-007 | Evidence only |

## Assumptions

None.

## Decisions

| DEC | Question | Reasoning and recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | One tool or two? | One: the label prevents confusion, and an agent cannot pick the wrong tool. | Ryan | Decided |
| DEC-002 | A path to past work in the prompt? | No: results give the path. | Ryan | Decided |
| DEC-003 | Whose lessons? | Own and global. | Ryan | Decided |
| DEC-004 | Default for past work? | The whole node. | Ryan | Decided |
| DEC-005 | Other nodes? | This node only; #678 can add a node label as an optional field. | Solution Designer | Decided |
| DEC-006 | A filter by own agent or team? | No. | Ryan | Decided |
| DEC-007 | A category for one memory? | Yes, optional, both by default, named `memory_type`. | Ryan | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | 001-003 | 001, 010 |
| REQ-002 | 002 | 002 |
| REQ-003 | 002 | 001, 003 |
| REQ-004 | 001, 003 | 004 |
| REQ-005 | 004 | 005 |
| REQ-006 | 001 | 007 |
| REQ-007 | 002 | 008 |
| REQ-008 | 001, 002 | 009 |
| REQ-009 | 001 | 010 |

## Architecture Phase Input

- Preserve: REQ-002, REQ-004, REQ-007. Verify: the asking agent's identity on every runtime.

## Readiness Check

- Content ready for approval: Yes. Approval recorded: Yes. Ready for architecture design: Yes.
