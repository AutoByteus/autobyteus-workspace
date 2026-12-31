# Docs Sync Report: autobyteus-1050, evaluation instances in a light sandbox

## Scope

- Ticket: autobyteus-1050 (`evaluation-instance-sandbox-1050`), `task_size` Medium, `architectural_risk` High, reviewed route
- Trigger: `/code_reviewer`, API/E2E test-code review Pass (`CRR-005`), with its follow-up correction (commit `0b5196bfa5`)
- Bootstrap base reference: `origin/personal` `7ef7b6757b`
- Integrated base reference used for docs sync: `origin/personal` `ccaac1c5e4`, merged into the ticket branch as `b9ee76ce0b`
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh"

## Why Docs Were Updated

- Summary: implementation had already updated the module document, the access model, the glossary and the test catalog.
  Delivery added three statements to the module document that the ticket's decisions and measurements established and the
  document lacked.
- Why this should live in long-lived project docs: a reader of the module document decides from it what a test instance
  closes and what still gets through. All three were only in ticket files.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/evaluation_instances.md` | The module's document | `Updated` | Implementation: sandbox, work folder, known limits. Delivery: three additions, below |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NA-8, who can read an instance's credential | `No change` | Updated by implementation; matches the sandbox |
| `GLOSSARY.md` | "Evaluation instance" | `No change` | Updated by implementation: sandbox and work folder |
| `TEST-CATALOG.md` | Group `evaluation-instances` | `No change` | Updated by implementation; the catalog check passed (`evidence/API-07-gates.log`) |
| `autobyteus-server-ts/docs/modules/agent_tools.md`, `agent_tools_mcp_server.md`, `agent_execution.md`, `README.md` | They mention evaluation instances | `No change` | They name the tools and the lifecycle and point to the module document |
| `DESIGN.md` | Project design rules | `No change` | The ticket adds no rule |
| `TESTING.md` | Testing guideline | `No change` | No report records a discrepancy; the test review says the same |
| `RELEASE.md` | Release guide | `No change` | No release in this delivery; its build-only rule was met by run `53000262168` |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `evaluation_instances.md`, "Sandbox" | Added paragraph "Codex (macOS)" | In a sandboxed instance on the Mac the Codex runtime runs with full access; the instance's sandbox is around it | The environment table named `CODEX_APP_SERVER_SANDBOX` without its value or reason (`DEC-004`; `macos-sandbox.ts`) |
| `evaluation_instances.md`, "Known Limits" | Added line | On the Mac a program left in the background goes on after a stop; on Linux it ends with the sandbox | Found by API/E2E (`API-18`, `FU-006`); "a stop deletes everything in the instance" speaks of folders |
| `evaluation_instances.md`, "Known Limits" | Added line | A Docker node on a Linux host with AppArmor can't make the sandbox | `DEC-005`, measured in `probes/linux/result-ubuntu-24.04.txt` |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Codex on the Mac | Why its own sandbox is off inside an instance | `requirements-doc.md` `DEC-004`, investigation `P-5` | `evaluation_instances.md` |
| Background programs | The Mac's difference to Linux | `follow-ups.md` `FU-006`, `evidence/API-18-mac-background-program.log` | `evaluation_instances.md` |
| Docker with AppArmor | Which nodes start without a sandbox | `requirements-doc.md` `DEC-005`, `FU-002` | `evaluation_instances.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "It is not a locked box": a tested agent works with the user's rights and sees the whole computer | A light sandbox per instance; still no box against hostile code | `evaluation_instances.md`, introduction and "Sandbox" |
| A `TMPDIR` shared with the computer | The instance's own temporary folder | `evaluation_instances.md`, "The Folder" and "Temporary folder" |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: repository finalization
- Notes: the three additions are text only. No source or test file differs from the validated commit `9ad736e4f9`.
