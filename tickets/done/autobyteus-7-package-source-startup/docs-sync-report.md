# Docs Sync Report — autobyteus-7

## Scope

- Ticket: `autobyteus-7-package-source-startup` (old skill links after an agent package moves)
- Trigger: delivery after source review (`CRR-001`), API/E2E (`API-REV-002`) and test-code review (`CRR-003`) passed
- Bootstrap base reference: `origin/personal` at `6db0e7a26c`
- Integrated base reference used for docs sync: `origin/personal` at `6db0e7a26c` (unchanged; the branch already contained it)
- Post-integration verification reference: not needed, no new base commits

## Why Docs Were Updated

- Summary: implementation wrote the three module docs with the change. Delivery checked them against the diff and found no other long-lived doc made untrue.
- Why this should live in long-lived project docs: the change adds an owner of what happens to a link left behind (`OldWorkspaceSkillLinks`), a new refusal code, a new mutation and a new card action.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/skills.md` | Link policy | `Updated` (implementation) | New section "Old skill links" |
| `autobyteus-server-ts/docs/modules/agent_packages.md` | Package removal | `Updated` (implementation) | Removal also removes unused links |
| `autobyteus-web/docs/chat.md` | Refusal card and button | `Updated` (implementation) | New section |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | `RunWorkspaceSkills` owns a run's links | `No change` | Still accurate; the reporting to the new owner is in `skills.md` |
| `autobyteus-server-ts/docs/modules/codex_integration.md`, `grok_build_runtime.md` | Collision rules | `No change` | A different live target is still refused and never overwritten at start |
| `autobyteus-server-ts/docs/features/remote_access.md` | One operation added to the phone list | `No change` | It points to the list and its test; it names no single mutations |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rules | `No change` | No report found a wrong or missing statement; the new phone case `MSP-7-1` follows the ID rule |
| `TEST-CATALOG.md` | New test files | `No change` | `check:test-catalog` passed with them (`evidence/api-e2e/API-08-typecheck-and-gates.log`) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `skills.md` | New section, one cross-reference | Who uses a link, the two refusals, the offer, package removal | Behavior added |
| `agent_packages.md` | One line | `removeAgentPackage` removes unused links | Behavior changed |
| `chat.md` | New section | The card, the button and where it is shown | UI added |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Old skill links | How a link is known to be unused and AutoByteus's own, and what is never touched | `design-spec.md`, `requirements-doc.md` (DEC-004, DEC-005) | `skills.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Deciding a collision by comparing message text | A typed error and `OldWorkspaceSkillLinks` | `skills.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: merge into `origin/personal`, release checks, beta
- Notes: none
