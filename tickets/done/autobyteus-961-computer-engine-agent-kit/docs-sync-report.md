# Docs Sync Report: autobyteus-961

## Scope

- Ticket: autobyteus-961, the Computer Engine brings its own agent tools and skill
- Trigger: Code Reviewer's handoff of the merged state (CRR-003, API-REV-002, CRR-004)
- Bootstrap base reference: `a7fef927d4`
- Integrated base reference used for docs sync: `origin/personal` `5712e96675`, merged as `20629e2fb5`
- Post-integration verification reference: implementation's rerun plan (IMP-29 to IMP-37), API-REV-002

## Why Docs Were Updated

- Summary: the implementation updated the long-lived docs in the ticket branch; delivery corrected the five lines of CR-001.
- Why this should live in long-lived project docs: they describe the contract, the lookups and how applications get the tools.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/{extensions,computers,agent_tools,agent_definition}.md`, `docs/custom-application-development.md`, `GLOSSARY.md`, `docs/design-cases.md`, `autobyteus-web/docs/settings.md` | Contract 10, tools move to the extension | No change | Updated by the ticket's commits; read by the source review (CRR-001, CRR-003) |
| `autobyteus-server-ts/docs/modules/agent_execution.md`, `skills.md` | CR-001 | Updated | |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Delivery rule | No change | One guide fix proposed, see the release report |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `agent_execution.md`, `skills.md` | Correction | The skill lookups show their second argument `run` (five lines) | It is required in the code |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Who gives computer tools | The extension's tick, not the tool list; applications name the extension | `requirements-doc.md`, `design-spec.md` | `extensions.md`, `computers.md`, `custom-application-development.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `src/agent-tools/computers/` | Tools and skill in the Computer Engine extension, `ctx.computers` | `extensions.md`, `computers.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize and release the beta.
- Notes: autobyteus-965 FU-001 (one line in autobyteus-agents `docs/agent-package-authoring.md`) is written with the agents merge, after the beta.
