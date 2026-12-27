# Docs Sync Report: autobyteus-979

## Scope

- Ticket: autobyteus-979, an agent lists every account's usage limits and switches accounts when the user asks or agrees
- Trigger: `code_reviewer` handoff after the test-code review (CRR-003, Pass)
- Task size / architectural risk / route: Medium / High / independent reviews
- Bootstrap base reference: `0101ce414a` (merge base of the ticket branch)
- Integrated base reference used for docs sync: `origin/personal` at `23ac2b2fac`, merged as `8569510320`
- Post-integration verification reference: `release-deployment-report.md`, rerun plan

## Why Docs Were Updated

- Summary: implementation updated the module documents and `GLOSSARY.md` with the code. Delivery added one behaviour API/E2E found afterwards and made one older sentence precise.
- Why this should live in long-lived project docs: who may change the account, who sees the accounts and what happens to the asking agent are rules later tickets have to keep.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `GLOSSARY.md` | Changed wording on accounts and the notice | No change | Updated by implementation; matches the code |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | The two tools and the by-account answer | No change | Updated by implementation |
| `autobyteus-server-ts/docs/modules/agent_tools_mcp_server.md` | Tool families | No change | Updated by implementation |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | Accounts and limits model | No change | Updated by implementation |
| `autobyteus-server-ts/docs/modules/restart_resume.md` | The asking agent's stop and continuation | Updated | Added the further-message case (E2E-06); "the same turn" was narrower than the code, which counts any running turn |
| `autobyteus-web/docs/settings.md` | Runtimes tab describes the list tool's answer | Updated | "The same answer" now holds only for an agent without the switch tool |
| `docs/design-cases.md` | Cases 87 and 88 added; changed on both sides | No change | No case number is used twice |
| `docs/model-routing-contract.md`, `model_routing.md`, `remote_collaboration.md` | Other readers of the list tool | No change | The Model Router and peers get the answer by runtime, as before |
| `DESIGN.md`, `TESTING.md` | Project rules | No change | No new project-wide rule |
| `RELEASE.md` | Finalization and release rules (changed by the base) | No change | Followed as merged |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `restart_resume.md`, "The asking agent goes last" | Addition and precision | A message written while the asking agent still answers: taken into the running turn on Claude Code and Codex; on a runtime that takes nothing into a running turn it can start a turn that the stop cuts, and the continued agent finds it in its work journal | Found by API/E2E after the documents were written |
| `autobyteus-web/docs/settings.md`, Runtimes tab | Precision | Names which agents get the same answer as the tab | An agent with the switch tool gets it by account |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The account changes only on the user's word | By his own action or by an agent he asked; nothing switches by itself | requirements-doc.md (DEC-001) | `agent_runtimes.md`, `GLOSSARY.md` |
| Limits belong to the account | Two views of one reading; only an agent with the switch tool is told the accounts | design-spec.md, requirements-doc.md (DEC-004, 005) | `agent_runtimes.md`, `agent_tools.md` |
| The asking agent goes last | It gets its answer, then restarts | design-spec.md (DS-004, DEC-003, 006) | `restart_resume.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Limits on a runtime's entry, for a runtime that runs on an account (by-account answer only) | Limits inside `accountInUse` and `otherAccounts` | `agent_tools.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finish the rerun plan, then finalize
- Notes: no follow-up added by docs sync.
