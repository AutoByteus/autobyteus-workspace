# Docs Sync Report

## Scope

- Ticket: `response-blocks-681` (Project Task `autobyteus-681`; requested by `/project_task_manager` for the founder, 2026-11-30: one agent response is one block, live and read back, on desktop and phone, in agent, Team and Org runs).
- Trigger: API/E2E's handoff, API-REV-001 `Pass` (96 %), on the direct route (`task_size` `Medium`, `architectural_risk` `Low`; the review documents are `N/A — not applicable`). Implementation IR-002 (`c00f45d3e8`), API/E2E's commit `2f58fce2a1`.
- Bootstrap base reference: `origin/personal` `1131b41003`.
- Integrated base reference used for docs sync: `origin/personal` `5e184a6e86` (the base had moved 14 commits: autobyteus-675, one Model Routing switch, and the v1.5.15-beta.5 release records and version bump, autobyteus-686; merged as `1299e4ea72`, no conflict, no file in common with this ticket).
- Post-integration verification reference: `evidence/delivery/` on the ticket branch; the release/deployment report lists it.

## Why Docs Were Updated

- Summary: the ticket wrote the change itself, in the two web docs that own it: `agent_execution_architecture.md` (the one block per turn rule, the turn a block remembers, the running turn's input never placed after its output) and `agent_teams.md` (a live member load never makes a block of one tool call; older versus not yet stored). Delivery's review of both against the merged code found them accurate, and found no other long-lived doc that this change makes wrong. No delivery edit was needed.
- Why this should live in long-lived project docs: a later change to how a stored state is loaded into a live view, or to a notice or a turn id, must keep the one rule (a block continues while the output is the same turn; a load never makes a single-call block), and a later reader of `AIMessage.turnId` must know it is read from the live event and the stored projection and never stored.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/agent_execution_architecture.md` | The ticket's own addition ("One agent response is one block, live and after a load (autobyteus-681)"). Read against `segmentHandler.ts` (`findOrCreateAIMessage`: "continues the last block when it is still open or holds the event's turn"), `userMessageProjection.ts` (`applyPendingUserMessage`, the `forwarded` rule) and `types/conversation.ts` (`AIMessage.turnId`) | `No change` | Every identifier it names exists on the merged tree; the sentence on notices, a person's message and an event with no turn id matches the rule. The base's changes (autobyteus-675, the release records) do not touch this file |
| `autobyteus-web/docs/agent_teams.md` (§ Historical Content And Current Tool Decisions) | The ticket's own rewrite of the paragraph on a missing historical tool entry | `No change` | Matches `unstoredToolCallPlacement.ts` and `teamMemberToolStateReconciliation.ts` (older: the stored window has earlier events, `hasEarlierActiveTraceEvents`, and the call's time is before its first entry; otherwise not yet stored, joins the latest block). The preserved tool-decision rules of that section are unchanged, as REQ-004 requires |
| `autobyteus-server-ts/src/run-history/projection/run-projection-types.ts` (a comment) | The ticket's one server change, a comment on the projection's `turnId` | `No change` | No behavior, wire or stored shape changed (the requirements' Scope Guardrail) |
| `docs/design-cases.md` | Delivery checks it for a design miss the ticket found. SR-002's DI-001 (an input placed after its output) was a design impact resolved inside the ticket | `No change` | The Solution Designer recorded "Design cases: none added" (`solution-revision-record.md` SR-001); the case-writing belongs to the designing roles, not to delivery |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` (repository root) | The skill's list of project documents | `No change` | Unchanged between the bootstrap base and the integrated base (`git diff --stat 1131b41003 origin/personal -- DESIGN.md TESTING.md RELEASE.md AGENTS.md` is empty). The probe follows TESTING.md's isolation and probe rules (design S-5: `env -i`, test-owned data, synthetic pictures); no discrepancy the ticket's reports recorded needs a guide edit |
| `GLOSSARY.md`; `autobyteus-web/docs/agent_management.md` and the other web docs that describe the conversation rows (674's and 677's) | Their rows must render as before (AC-004) | `No change` | The row specs of 674 and 677 pass in the whole web suite on the merged tree (`DEL-03`); no doc describes a block boundary this ticket changes |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| (the ticket's own edits, kept) `autobyteus-web/docs/agent_execution_architecture.md`, `autobyteus-web/docs/agent_teams.md` | Behavior | the rules named above | the change |
| (delivery) none | | | |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One response is one block | A block continues while the output is the same turn; a load into a live view never makes a block of one tool call; a running turn's own input is never placed after its output | `investigation-notes.md`, `design-spec.md` (S-1 to S-6), `requirements-doc.md` (DEC-001 to DEC-005) | `autobyteus-web/docs/agent_execution_architecture.md`, `autobyteus-web/docs/agent_teams.md` (both already written by the ticket) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| A live member load appended every live tool call the stored window lacked as its own block; a load mid-turn started a second block | The older/not-yet-stored rule and the turn identity rule | the two docs above |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: `No impact` from delivery. The ticket's own two edits were reviewed and kept; delivery changed no long-lived doc.
- Rationale: both docs match the merged code identifier by identifier, the base's changes (Model Routing settings, the release records) touch none of the documented behavior, and the project's guides are unchanged.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: handoff summary, release notes, the release/deployment report and finalization.
- Notes: none.
