# Docs Sync Report

## Scope

- Ticket: `native-app-tool-search` (Project Task `autobyteus-54`), delivery round `DR-001`
- Trigger: API/E2E result `API-REV-001` (`Pass`, direct low-risk route, `task_size` Medium, `architectural_risk` Low), sent to delivery
- Bootstrap base reference: `origin/personal` `8340b9069a`
- Integrated base reference used for docs sync: `origin/personal` `c0f7cfe7b0` (48 commits, merged clean into the ticket branch as `6c0036cffc`); docs were edited only after that merge
- Post-integration verification reference: the rerun plan in `release-deployment-report.md` ("Initial Delivery Integration Refresh"); all results `Passed`

## Why Docs Were Updated

- Summary: on the native AutoByteus runtime an agent's tool search now describes every tool the agent has by the definition that tool's own instance carries, so per-run application tools are found and listed; a tool called through `call_tool` whose arguments do not fit is answered with the problems and that tool's argument schema. The implementation already wrote the two module docs; delivery corrected one sentence that API/E2E showed to be imprecise (a listed tool called through `call_tool` also gets the schema line), fixed the matching source comment, and added what an application author needs to know about the model-facing form.
- Why this should live in long-lived project docs: the library's tool-search contract (§4.8) and the server's native tool exposure are what the next change to tool search, to application tools or to a native provider path starts from; the author guide is the only place an application developer learns what a native model reads from a declaration.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `autobyteus-ts/docs/tool_schema_and_configuration.md` (§4.4, §4.8) | owns the library's tool-search and mismatch contract | Updated | implementation wrote the definition rule, the `search(query, tools)` signature and "A call whose arguments do not fit"; delivery corrected that last paragraph (see Docs Updated) |
| `autobyteus-server-ts/docs/modules/agent_tools.md` (native tool exposure) | owns what a native run has, lists and finds | Updated | implementation added the application tool's own definition and the `ToolArgumentsError` mapping; delivery made the route rule precise |
| `docs/custom-application-development.md` ("Application-owned agent tools") | the author guide says how native runs receive application tools | Updated | one sentence group added (Docs Updated) |
| `autobyteus-server-ts/docs/modules/applications.md` (`agentTools[]`) | declares what an application tool declaration holds | No change | it describes the declaration and discovery, not what a model reads; still accurate |
| `GLOSSARY.md` (*Listed tool*, *Searchable tool*, *Tool search*) | the vocabulary of this change | No change | *Searchable tool* already says the search result holds the tool's full definition, which is now true for application tools too; no new term (`ToolArgumentsError` and `argumentsMismatchHelp` are code names, not product words) |
| `DESIGN.md`, `docs/design-cases.md` | project design rules and cases | No change | the design followed existing rules and recorded no deviation (design spec, implementation handoff "Task Design Health Assessment Implementation Check"); a design case is the Solution Designer's to add |
| `TESTING.md` | the testing guideline (layers, gates, rerun by impact) | No change | the new gated suite's gate and run command are in its file header, as for the other gated suites (the guideline does not list gated suites one by one); the tool-exposure row already says what a native request carries and stays true (request bytes are unchanged, `NAT-3`, `IMP-15`); no command that no longer works was reported |
| `RELEASE.md` | the project's release guide | No change | nothing in finalization, tagging or rollout changes; two deviations of this delivery are recorded in the release report (the guide's macOS checkout path, and the ticket branch name) |
| `autobyteus-web/docs/*`, `autobyteus-ts` other docs | web and other library docs that might describe tool search | No change | `rg` of `search_tools`, `AgentToolSearch`, `requestToolSchemas`, `ToolArgumentsError`, `Searchable tool` over every `*.md` outside `tickets/` finds only the files above |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-ts/docs/tool_schema_and_configuration.md` | Correction (delivery), on top of the implementation's update | §4.8 "A call whose arguments do not fit": the sentence "A listed tool's error, a direct call's error, and any other failure keep their text" replaced by the actual rule: any tool the agent has, listed or searchable, gets the schema line when it is called through `call_tool` (the rule is the route, not the tool's kind; a tool the agent does not have gets none); a direct call, including a listed tool called under its own name, and any other failure keep their text. "the model has not seen the tool's schema" became "mostly has not seen" (a searchable tool's schema is only in a search result) | API/E2E showed it: a listed tool called through `call_tool` with arguments that do not fit also gets the line (`calledThrough === 'call_tool'`); the sentence was imprecise for that case |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | Correction (delivery), on top of the implementation's update | the application tool's refusal is mapped to `ToolArgumentsError` for every call; the definition is added to the answer when the call was made through `call_tool` (for any tool the agent has, listed or searchable); a direct call keeps the plain message | the earlier text tied the mapping to the `call_tool` route and said nothing of listed tools called that way |
| `docs/custom-application-development.md` | Addition (delivery) | "Application-owned agent tools": a native agent finds an application's tools with `search_tools` and calls them with `call_tool`; the model reads the name, description and input schema exactly as declared (a property without a description gets a generic one); a call whose arguments do not fit is answered with the validation problems and that schema; write the descriptions for a model that sees nothing else | the declaration is now the model's only source for a native application tool, and the proof runs show the declared text reaching the model (`API-11`, `API-12`: `Parameter 'idealCustomer'.` for an undescribed property, the declared description otherwise) |
| `autobyteus-ts/src/agent/loop/tool-phase.ts` (the comment above `withArgumentsHelp`) | Comment correction (delivery; no code change) | the comment said the model "has not seen it (a listed tool's is in every request)"; it now states the rule as the route and says a listed tool called through `call_tool` gets the line too | the same imprecision API/E2E found; a comment is documentation of the code, and no behavior, signature or text changed (library typecheck and the tool-phase tests rerun, see the release report) |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Where a tool's definition comes from | the agent's own tool instance first (registry-created tools carry the registry's definition; a per-run tool such as an application tool sets its own); the registry only for an instance that carries none; a tool with neither is left out with a warning | `design-spec.md`, `implementation-handoff.md` BEH-001 | `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.8 (implementation) |
| The mismatch answer | one typed marker (`ToolArgumentsError`), one rule (the `call_tool` route), one line (`AgentToolSearch.argumentsMismatchHelp`); the log lines and diagnostics keep the plain message | `design-spec.md`, `implementation-handoff.md` BEH-002, API/E2E notes 1 and 3 | `autobyteus-ts/docs/tool_schema_and_configuration.md` §4.8, `agent_tools.md` |
| What an application author controls | the declared name, description and input schema are what a native model reads; the schema shows `additionalProperties: false` and generic text for an undescribed property | API/E2E note 2 (`API-11`, `API-12`) | `docs/custom-application-development.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The tool search's name-only lookup in the process-wide registry (`defaultToolRegistry.getToolDefinition` per name, in `search` and in `requestToolSchemas`) | one resolver over the agent's tool instances (`AgentToolSearch.definitionsOf`, private), registry fallback only for an instance without a definition | `tool_schema_and_configuration.md` §4.8 "A tool's definition" |
| `ToolSchemaProvider.buildSchema(names)` as a production path of a request | `formatDefinitions` over the resolved definitions; `buildSchema` stays as public library API with no production caller | `tool_schema_and_configuration.md` §4.4 |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: docs changed (above).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize (ticket move to `tickets/done/`, commit, Secret Gate, push, merge into `origin/personal`, update the user's checkout, cleanup); no release (see `release-deployment-report.md`)
- Notes: follow-up `FU-001` (system-prompt guidance) is the one open follow-up about model behavior; `FU-002`…`FU-011` are tests that fail on the base or in this container and are the Solution Designer's to send (already sent). Delivery found no further doc discrepancy outside this ticket.
