# Docs Sync Report

## Scope

- Ticket: `tool-array-argument-json-text` (Project Task `autobyteus-88`)
- Trigger: API/E2E round 2 `Pass` (`API-REV-002`, 94.9%) on implementation `IR-003` (SR-004), direct low-risk route (`Small` / `Low`), received from `/api_e2e_engineer`
- Bootstrap base reference: `origin/personal` `0d5ff8db68`
- Integrated base reference used for docs sync: `origin/personal` `0d5ff8db68` (fetched at the start of delivery, 2026-12-10; `git ls-remote origin personal` agreed). The base has not advanced since bootstrap: nothing to integrate
- Post-integration verification reference: not needed (already current; no merge happened). The validated code is `7919927519` (parsers) and `afc4f61649` (one e2e assertion), unchanged by delivery

## Why Docs Were Updated

- Summary: this change makes a list or object that a model writes as JSON text an accepted argument on every native tool and on the project-task, computer and `send_message_to` parsers that their Agent Tools MCP adapters share, and makes every refusal of a native tool's arguments one plain message. The long-lived docs described the old behavior in one place (a direct call's refusal "keeps its text") and described the new rule nowhere.
- Why this should live in long-lived project docs: the rule has one owner (`autobyteus-ts/src/tools/tool-argument-json-text.ts`) and four callers; a future tool author or parser author has to know to call it, what the accepted and refused texts are (`""` is refused so it never becomes `[]`), and where the refusal wording lives.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules and the list of project-specific design documents | No change | General design principles; the change follows rules 1, 4, 5, 11 as the design spec records. No new design policy and no new area contract |
| `TESTING.md` | The testing guideline; the ticket added durable E2E files and met root-container reds | No change | The new tests follow its existing rules (layers, `env -i`, test-owned roots, the by-impact rerun). No command in it stopped working. The environment findings (root user, container detection, `sqlite3`) are FU-002..FU-006 and FU-009..FU-011, filed under autobyteus-16 by the Solution Designer; they are that Task's to write into the guideline, not this ticket's |
| `RELEASE.md` | The release guide; used for finalization | No change | Followed as written (see the release/deployment report). `gitleaks` is installed on this machine at `/root/.local/bin`, which is not on `PATH`: a machine fact, not a guide fault |
| `autobyteus-ts/docs/tool_schema_and_configuration.md` | Documents the runtime argument schema, `ToolArgumentsError` and the `call_tool` refusal help (§4.8) | Updated | New §4.9 (coercion, the JSON-text rule and its owner, the refusal wording); §4.8 corrected: the tool result is the plain message alone, and a direct call gets no schema line |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | The server's agent-tool module doc; holds the platform tool rules (Tool Result Rule) | Updated | New section "Tool Arguments Written As JSON Text": the rule, its owner, the four callers, `""` versus `"[]"`, and what is not covered (application tools, other MCP adapters) |
| `autobyteus-server-ts/docs/modules/projects.md` | Documents the project-task tools' inputs and refusals (`workspaces`, `context_files`, `depends_on`) | Updated | The shared-parser sentence, `workspaces: "[]"` / `""`, and the `context_files` refusal rule now say a JSON list as text counts as the list |
| `autobyteus-server-ts/docs/modules/computers.md` | Documents `create_computer` / `run_in_computer` inputs and `COMPUTER_ARGUMENT_INVALID` | Updated | One paragraph: `sharedFolders`, `autobyteus`, `argv` as JSON text are accepted, natively and over MCP |
| `autobyteus-server-ts/docs/modules/agent_communication.md` | Documents `send_message_to`'s `reference_files` contract | Updated | `reference_files` as a JSON list written as text is accepted; other text refused |
| `autobyteus-server-ts/docs/modules/agent_tools_mcp_server.md` | Documents the MCP adapters that call the shared parsers | No change | It says the adapters "call the same manifest/parser" as the native tools, which stays true; the behavior is documented once in `agent_tools.md` and linked from the three tool docs |
| `GLOSSARY.md` | Domain words | No change | No new domain word |
| `autobyteus-ts/docs/agent_runtime_loop_and_interrupt.md` | Says `ToolPhase` fails argument "coercion/schema/type validation" before a tool starts | No change | Still true |
| Other docs found by search (`rg` for `Expected type compatible`, `Invalid arguments for tool`, `Error preparing tool`, `ToolArgumentsError`, `coerceValueRecursively`) | The old refusal text and the changed symbols | No change | No other long-lived doc quotes the old text or the changed code |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-ts/docs/tool_schema_and_configuration.md` | New section + correction | §4.9 "Argument Coercion And The Refusal The Model Reads"; §4.8 "A call whose arguments do not fit" (plain message alone, no schema line on a direct call, other preparation failures keep their text) | The final behavior of `BaseTool`, `tool-argument-json-text.ts`, `tool-argument-feedback.ts` and `ToolPhase` |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | New section | "Tool Arguments Written As JSON Text" | The server-side parsers apply the rule on both surfaces (DEC-004) |
| `autobyteus-server-ts/docs/modules/projects.md` | Behavior note | JSON text for `workspaces`, `context_files`, `depends_on`; `"[]"` unlinks as `[]` does, `""` refused | Preserved-versus-changed behavior of the project-task parser |
| `autobyteus-server-ts/docs/modules/computers.md` | Behavior note | JSON text for `sharedFolders`, `autobyteus`, `argv` | Same |
| `autobyteus-server-ts/docs/modules/agent_communication.md` | Behavior note | `reference_files` as JSON list text accepted | Same |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| One owner of "text that spells a list or an object" | `jsonTextOfType` / `valueOrJsonText`; `BaseTool` and the three shared parsers call it; a new list or object parameter of a project-task tool is covered by declaring it; a new shared parser must call it for its own fields | `design-spec.md` (SR-004), `implementation-handoff.md` (IR-003) | `agent_tools.md`, `tool_schema_and_configuration.md` §4.9 |
| Why `""` is refused but `"[]"` is accepted | `""` is not JSON and must never become `[]` (it would unlink every workspace of a Project through `update_project`); `"[]"` is what the model wrote | `requirements-doc.md` DEC-004 | `agent_tools.md`, `projects.md` |
| The model-facing refusal | One owner of the wording (`tool-argument-feedback.ts`); the tool result is the message alone, the log keeps the prefixed text; the prompt renderer's `Error: ` label is shared by every failed result | `design-spec.md` Ownership Map, `solution-revision-record.md` notes after SR-003 | `tool_schema_and_configuration.md` §4.8, §4.9 |
| What is left out | Application tools (FU-012) and the other Agent Tools MCP adapters (FU-001) do not apply the rule | `follow-ups.md` | `agent_tools.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| `BaseTool.validateAgainstSchema` / `validateValue` / `mapJsonType` and the `Invalid arguments for tool '<name>': Invalid value for parameter …. Expected type compatible with <type>.` text (the model read it behind `Error preparing tool … Error:`) | `BaseTool.findArgumentProblems` / `findValueProblem` and `toolArgumentsRefusal` (`tool-argument-feedback.ts`) | `tool_schema_and_configuration.md` §4.9; no long-lived doc quoted the old text |
| `BaseTool`'s private `parseJsonTextOfType` | `jsonTextOfType` in `tool-argument-json-text.ts` | `tool_schema_and_configuration.md` §4.9, `agent_tools.md` |
| The parity tests that required `workspaces: "[]"` to be refused | The rewritten cases (accepted `"[]"`; refused `""`, `"not json"`, `"{}"`, `"[1]"`) | `agent_tools.md`, `projects.md` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: docs were updated (above).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: archive the ticket to `tickets/done/tool-array-argument-json-text/`, commit, merge into `origin/personal` with `--no-ff` on `finalize/tool-array-argument-json-text`, push, update the user's checkout, clean up
- Notes: docs describe the integrated state (`0962319ea9` code plus these edits). No follow-up outside the ticket was found by delivery; the follow-ups in `follow-ups.md` are API/E2E's, the implementation's and the Solution Designer's, and are the Solution Designer's to send.
