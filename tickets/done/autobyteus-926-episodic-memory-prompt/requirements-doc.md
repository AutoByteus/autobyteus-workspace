# Requirements: the system prompt says where the agent's episodic memory is

## Document Status

- Status: `Approved`
- Current solution revision ID: `SR-004` (`SR-003` and `SR-004` are evidence decisions only)
- Package identifier: `autobyteus-926-episodic-memory-prompt`
- Request / ticket: Project Task `autobyteus-926`
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the user
- Requirements owner: Solution Designer
- Date: 2026-12-30
- Approved by and reference: the user, 2026-12-30, in the Solution Designer's conversation. He was shown the exact text and asked "Is this text OK to go in? If you want other words, just write them here." He changed only the order: "Maybe you put the episodic memory before semantic memory because normally, when we talk about memory we talk about episode of memory semantic memory right". The Solution Designer answered that it takes the words as approved with that order.
- Exact approved baseline: `SR-002` of this document
- Release: not part of this Task

## Problem And Desired Outcome

- Problem: the system prompt tells an agent where its semantic memory is, but not that its earlier runs are listed, or where.
- Desired outcome: an agent with earlier runs knows from its prompt that they exist and where the list is.
- Success: the section below is in the composed prompt of every runtime when the agent has a catalog, and nothing changes when it has none.

## The Exact Text (approved)

```text
## Episodic Memory

Your episodic memory is what happened in your earlier runs. The system lists them in `<folder>/catalog.md`, newest last, each with the path of its Work Journal.
```

`<folder>` is the agent's absolute episodic folder in the run's memory home. The section stands directly before `## Semantic Memory`: Episodic Memory, Semantic Memory, Global Semantic Memory.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | System | A run starts, or is continued, for an agent that has a catalog in the run's memory home | The prompt is composed -> it holds the section | None | New | Only the semantic sections (`carpenter-prompt-composer.ts`) | The section is present on every runtime and run kind | Supported Normal Scenario: the user's request |
| UC-002 | System | An agent's first run in that memory home | The prompt is composed; no catalog exists yet -> no section | None | Passing through | Prompt without an episodic section | Same as current | Supported Normal Scenario: every new agent |

Rejected scenarios: none.

## Scope Guardrail

- In scope: UC-001.
- Out of scope: catalog content, format or size; `search_memory` and its description; which files an agent may read or write; the Memory page; a release.
- Non-goals: past content in the prompt; advice on when to look; a new measurement study.
- Preserved: UC-002; the texts, order and folders of every existing section.
- Prerequisites: none.
- Review authority: a blocking finding cites a requirement, criterion or use case here; new behavior is a `Requirement Gap`.

## Requirements

| ID | Requirement | Use Cases | Priority | Source |
| --- | --- | --- | --- | --- |
| REQ-001 | When the agent's `catalog.md` exists in the run's memory home as the prompt is composed, the prompt holds exactly the text above with the real absolute path. | UC-001 | Must | User, 2026-12-30 |
| REQ-002 | When it does not exist, the prompt is byte-identical to today's. | UC-002 | Must | DEC-002 |
| REQ-003 | This holds for every runtime that composes the prompt (native AutoByteus, Codex, Claude, Antigravity, Grok Build, DeepSeek Harness) and every run kind. | UC-001, UC-002 | Must | Task |

## Acceptance Criteria

| ID | Requirements | Use Cases | Trigger | Expected Outcome | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | Compose with a catalog present | Exact section directly before Semantic Memory; the semantic sections and all others unchanged | Unit |
| AC-002 | REQ-002 | UC-002 | Compose with no catalog | Output equal to today's; no heading, no extra blank line | Unit |
| AC-003 | REQ-003 | UC-001 | A real run of an agent that already ran | The instructions the runtime receives hold the section, and the path opens the agent's own catalog | Each backend's tests, plus a real run where the runtime's instructions can be read |
| AC-004 | REQ-001 | UC-001 | An application's agent with a catalog in the application's memory home | The path is the one in that home, not the node's | Unit |

## Data Continuity

- Persisted data affected: No.

## Decisions

| ID | Question | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- |
| DEC-001 | The exact words | He wants to see every word that goes into the prompt. The text holds only what an agent cannot guess: the path, that the system writes the list (an agent writes its semantic memory itself), and that the newest run is last (the catalogs are oldest first and reach 382 KB, so reading from the top shows the oldest runs). | User | Decided (approved 2026-12-30) |
| DEC-005 | Where does the section stand? | Before the semantic sections: the user's order, "episode of memory semantic memory". | User | Decided |
| DEC-002 | Show it when there is no catalog yet? | No. A new agent would be sent to a file that is not there. | Solution Designer | Decided |
| DEC-003 | One text for the node's and an application's agents? | Yes. "Your earlier runs" is right for both; the path differs. | Solution Designer | Decided |
| DEC-004 | Change file access so the catalog opens without a question? | No. With auto-approve off, Claude already asks before it opens an earlier journal (autobyteus-512, API-14); the user did not ask for wider access. | Solution Designer | Decided |
| DEC-006 | Evidence decision: the remaining build-dependent checks (AC-003, AC-004 and the gates) while this Mac's load is above 20 | Run them all here, now, one heavy run at a time with capped workers, and record the load with each. The user's standing word: "no, not pausing" (2026-12-13), "No one is allowed to pause without my permission" (2026-12-15). `TESTING.md` also bounds load by how runs start, "not by waiting for it to fall". No other host is needed and nothing is accepted as unverified. | Solution Designer, on the user's standing rule | Decided |
| DEC-007 | Evidence decision: the live checks of AC-003 that need the test vault (native AutoByteus and a test-owned Claude) | Use other evidence. The vault does not answer, and its Anthropic key is at its limit until 2027-01-01, so starting it would not give a Claude answer either. This change only decides which text the runtime is given, and the installed CLIs against a scripted model on this computer show exactly that text in the request. The live suite runs on Codex with its existing sign-in. Unproven, accepted: how a real Anthropic model, on Claude or native AutoByteus, reacts to the section. Low risk: the text only names a file, and earlier real Claude runs with a similar line answered correctly (autobyteus-651). | Solution Designer | Decided |

This ticket replaces autobyteus-512 REQ-009 / DEC-002 ("no path to past work in the system prompt"), by the user's word of 2026-12-30.

## Readiness Check

- Content ready for approval: Yes. Approval recorded: Yes. Ready for architecture design: Yes. Open decisions: none.
