# Investigation Notes: autobyteus-961

## Investigation Meta

- Package identifier: `autobyteus-961-computer-engine-agent-kit`
- Workspace root: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-961-computer-engine-agent-kit` (Git)
- Branch: `codex/autobyteus-961-computer-engine-agent-kit`; base and finalization target `origin/personal` at `a7fef927d4`
- Other repositories read, nothing changed: autobyteus-extensions `origin/main` `ae4dba9`; autobyteus-skills and autobyteus-agents `origin/main`. Implementation makes its own worktrees there
- Bootstrap: created 2026-12-26; `pnpm install --frozen-lockfile --offline` ran in the worktree; no blocker
- Current solution revision: `SR-009`
- Authorities read, 2026-12-26: `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `reality-check.md`, `design-principles.md`, `project-documents.md`, `handoff.md`; the workspace's `DESIGN.md`; `data_migration_guideline.md` sections 1 to 3; parts of `TESTING.md` and `RELEASE.md`

## Request

The user's words are in `requirements-doc.md`. During the investigation he said to look at the Desktop Control extension and design this one from it (2026-12-26).

## Source Log

| Source | Finding |
| --- | --- |
| `autobyteus-extensions/desktop-control/` (2.0.0, contract 8) | The pattern: tools declared in `extension.json`; `agentTools` handlers in the last sections of `server/index.mjs`, each checking what the declaration cannot say; a refusal is a result with `isError`; one short `skills/desktop-control/SKILL.md` ending with "Without these tools…" |
| `autobyteus-extensions/computer-engine/` (1.0.0, contract 4) | One module of 833 lines in numbered sections; `actions: { start, stop }`; no tools |
| `autobyteus-extensions/DESIGN.md` 48-51 | "An extension's tools and their skill live with the extension" |
| `src/agent-tools/computers/`, `agent-tools/mcp/providers/computer-tools-mcp-adapter-provider.ts` | The five tools: contract, manifest, native tools, MCP adapter. They call `getProcessComputerManager()` |
| `src/computers/computer-manager.ts` 121-235, 480-500 | Create, run, stop, destroy, list for a run. The rules for an application's run are here (`isApplicationRun`), not in the tools |
| `src/extensions/agent-kits/extension-tool-gateway.ts` | The only way to an extension's tool; refuses an application's run; checks arguments strictly |
| `agent-tool-mcp-catalog.ts:171-177`, `application-agent-tool-composer.ts:39-43, 60-88` | The two places that leave extension tools out for an application |
| `application-owned-agent-source.ts:63-92` | An application's bundled agent: `extensionIds` is read by nobody, so it is always empty |
| `application-runtime-definition-validator.ts:107-115` | An application's agent with a tool name that is not registered does not start |
| `autobyteus-agent-tool-resolver.ts:152` | Any other agent: an unknown tool name is skipped with a warning |
| `server-part-host.ts` `bind` | Role-only fields of `ctx`, read when used: the place for `ctx.computers` |
| `build-studio-server.ts:317-333` | Extensions are composed before the computers; two later owners are already given as functions read when used |
| `utils/computerToolResult.ts`, `toolResultRecord.ts` | The chat reads `structuredContent` or JSON text, so an extension's answer gives "Open computer" as today |
| `v1.5.20:…/extension-description.ts` | The stable version supports contract 1 to 4 and ignores fields it does not know |
| `signed-list.ts:89`, `check-catalog.mjs:20` | The catalog holds one version of an extension |
| `autobyteus-skills/autobyteus-computers/SKILL.md` | Public, 300 lines, out of date: no `stop_computer`, no named computers, "Apple silicon Macs so far", a link to a skill beside it |
| autobyteus-910 `follow-ups.md` FU-910-01, FU-910-09 | The skill lacks `stop_computer`; files outside `/home/vncuser` and the workspace are lost when a computer is rebuilt |

### An application's agent: who knows (SR-003)

| Source | Finding |
| --- | --- |
| `architecture-review-revision-record.md` ARCH-REV-001, MP-001 | An application also runs members of its own team (`team_local`) and the user's agents (`shared`). Checked again in the code: correct |
| `agent-run-execution-profile.ts:46-58` `profileKindOf` | The existing rule for a run's kind, from its config |
| `skill-service.ts:229-317` | Every skill lookup gets only the definition |
| `application-run-binding-launch-service.ts:46-49, 283` | The application run lookup holds the team's run and every member's |
| `integration-access-rule.ts`, `integration-catalog.ts:80-120` | An integration's folder lies in an imported skill source, so an extension's skill never grants one |
| `check:module-cycles --base a7fef927d4` in a throwaway clone, `profileKindOf` moved to `agent-run-config.ts` and imported by the nine planned files (2026-12-26) | Exit 0, no new pair; gone: `agent-execution/domain` ↔ `runtime`, `agent-execution/runtime` ↔ `services/published-artifacts`. It lists new edges inside existing groups, no group grows. No type check or tests were run on it |
| Import graph of `src/`, type imports included | File by file only; the project's check compares folders. `agent-run-execution-profile.ts` reaches neither `agent-tool-mcp-catalog.ts` nor `skill-update-notices.ts`; `server-part-host.ts` does not reach `computer-composition.ts` |

## Who names the tools today

- This Mac's node (read-only): `personal-settings.json` (18 records), all `agent-config.json` of agents, teams, orgs and packages: none, except Agent Package Creator's package.
- Published: `autobyteus-agents` (Agent Package Creator: `create_computer`, `run_in_computer`, `destroy_computer`, skill `autobyteus-computers`). GitHub code search in autobyteus-lead-radar, autobyteus-proofline and autobyteus-applications: none.
- This repository: `applications/computer-desk`, the fixture `tests/fixtures/application-computers/build-package.mjs`, the live computer suites, `GLOSSARY.md`, `TESTING.md:688`, `docs/custom-application-development.md:845-905`, `docs/modules/computers.md`.
- Not known: agents of other users.
- The Computer Use Operator (autobyteus-agents `origin/main`, read 2026-12-26) names none of the tools; it ticks `desktop-control`. A user's own tick on a package's agent is kept outside the package and added to the package's ticks (`personal-settings-service.ts:66, 160`; `docs/modules/agent_definition.md:259`).

## Runtime Findings

| Method | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| Draft extension loaded by the real `readExtensionDescription` and `ServerPartHost`, called through the real `ExtensionToolGateway`, against the real `ComputerManager` with the unit tests' scripted Docker; compared with today's tools on a second manager | 21 calls: every tool, 11 refusals, lists as JSON text, 4 calls of an application's run | 21 of 21 the same (value, code, message); each answer's text equals its `structuredContent` | Reproduced | `contract-prototype/proto-961.test.ts.txt`, `contract-prototype/core-prototype.patch` |
| The same test | Declared texts and parameters against today's | Equal, except "Studio's Computers tab" → "the Computers tab" | Reproduced | same |
| The same test | Wrong type, over the maximum, missing field | "Invalid arguments for tool '…': data/argv must be array", and so on, without a code | Reproduced | same |

| The same test, run again for SR-003 with the error rule in the adapter | The manager throws `ENOSPC` in `create` | `COMPUTER_TOOL_FAILED` with the disk's message, equal to today; the 21 calls still the same | Reproduced; the disk-full error itself is scripted | same |
| The same test | `"name": null`, `"autobyteus": null` | "data/name must be string", "data/autobyteus must be object"; today's `parseCreateComputerInput` takes both as left out, and `selectorOf` and `timeoutSeconds` refuse `null` | Reproduced; today's side read in the code | same |

- SR-007, read in the code: `ComputerNativeTool._execute` returned `toToolResultJson(…)`, a string; `ExtensionAgentTool._execute` returns the answer object, which `native-tool-payload-format.ts:38` turns into JSON with the answer in it twice. The prototype compared answers at the gateway, so it could not show this. Chat (`toolResultRecord.ts`) reads the JSON text too, as it did for the old native tools.
- To run it again: apply the patch in `autobyteus-server-ts/`, copy the test to `tests/unit/extensions/proto-961.test.ts`, build the shared packages (`pnpm --filter "autobyteus-server-ts^..." run build`), run it with vitest under `env -i` with an empty HOME.
- The source edits were reverted and the build output removed. Not run: a real engine, a real model, Linux, the native adapter, the web.
- The prototype compared the manager's plain answers; today's adapters also leave out empty fields (`tool-result-json.ts`). That difference is accepted in REQ-002.

## Persisted Data And State Facts

- Computers: `ComputerRecordsStore` under the app data folder, written only by `src/computers`. The engine's machine and stamp: written only by the extension. Neither changes.
- Agent definitions and personal settings: tolerant readers; unknown tool names are skipped.

## Supplemental Artifact Inventory

| Artifact Path | Owner | Purpose | Related IDs | Status |
| --- | --- | --- | --- | --- |
| `contract-prototype/extension.json` | Solution Designer | The declared tools: final names, texts and parameters. Its other fields are placeholders | REQ-002 | Approved with SR-001 |
| `contract-prototype/server/index.mjs` | Solution Designer | The section "Tools" as proven; a start for implementation | REQ-002 to REQ-004 | Evidence |
| `contract-prototype/skills/autobyteus-computers/SKILL.md` | Solution Designer | The skill's content | REQ-006 | Draft: commands to be proven in a real computer |
| `contract-prototype/core-prototype.patch`, `proto-961.test.ts.txt` | Solution Designer | The proof | REQ-002 to REQ-004 | Evidence |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution / Owner | Status |
| --- | --- | --- | --- | --- |
| R-01 | Risk | Linux: the update keeps the machine by the same code, but it was not run for this ticket | The Linux side checks the released beta (DEC-010, `linux-check-request.md`) | Accepted by the user until then |
| R-02 | Unknown | What a script inside the plain computer can use to drive port 9222 without the browser skill (Python, Node) | Implementation checks it in a real computer and puts a working example in the skill, or drops the sentence | Open |
| R-03 | Risk | An agent with the installed public skill keeps reading its older text, because an agent's own skill wins | Accepted until the public skill is removed (FU-961-01) | Accepted |
