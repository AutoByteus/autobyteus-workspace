# Docs Sync Report

## Scope

- Ticket: autobyteus-1065-smooth-evaluations
- Trigger: API/E2E Pass of round 2 (API-REV-003, IR-002, SR-008), direct low-risk route; release added by SR-009
- Bootstrap base reference: `origin/personal` at `f3b0b19827`
- Integrated base reference used for docs sync: `origin/personal` at `b774519e19`, merged into the ticket branch as `f2f72ccc28`
- Post-integration verification reference: `release-deployment-report.md`, Initial Delivery Integration Refresh

## Why Docs Were Updated

- Summary: implementation updated the two module docs that own the changed behavior. One gap was left: `agent_packages.md` owns imports but did not say what makes a folder a package, and this ticket widened that rule.
- Why this should live in long-lived project docs: one rule now decides an import, a GitHub install or update, and an evaluation start; a later change to it must know all of them, and that the package list does not count Agent Orgs.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/evaluation_instances.md` | Owns the start answer and the package folders | No change (delivery) | Updated by implementation; agrees with the code and the packaged-app answer (E2E-02) |
| `autobyteus-server-ts/docs/modules/grok_build_runtime.md` | Owns Grok's tool-call mapping | No change (delivery) | Updated by implementation; agrees with the converter |
| `autobyteus-server-ts/docs/modules/agent_packages.md` | Owns package import | Updated | Added the package-root rule |
| `autobyteus-server-ts/docs/modules/agent_tools.md`, `agent_tools_mcp_server.md`, `agent_execution.md`, `docs/modules/README.md`, `docs/design/node_access_model.md` | Name evaluation instances | No change | Nothing they say changed |
| `GLOSSARY.md`, `TEST-CATALOG.md` | Terms and test groups | No change | No new term, test file or folder |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rules | No change | No new rule proposed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_packages.md` | New section "What Makes A Package Root" | The four folders, the one validator and who uses it; Agent Orgs are not counted in the list | Durable rule that had no home |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One package rule (DEC-003) | Import, GitHub install/update and evaluation start accept the same folders | `requirements-doc.md`, `design-spec.md` | `agent_packages.md`, `evaluation_instances.md` |
| Answer file | The start's answer is also a file, so a script is given it | `design-spec.md` | `evaluation_instances.md` |
| Grok reports no call start | The profile states it; only runs without approval act on it | `investigation-notes.md`, `evidence/solution-design/` | `grok_build_runtime.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The evaluation start's own folder check (`agents/` or `agent-teams/`) | The import rule, `validatePackageRoot` | `evaluation_instances.md`, `agent_packages.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket, finalize both repositories, release one beta.
- Notes: the evaluation skill's text and scripts live in `autobyteus-agents`, whose own `SKILL.md` is their documentation.
