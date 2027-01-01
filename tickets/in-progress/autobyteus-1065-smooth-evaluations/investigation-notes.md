# Investigation Notes: smooth evaluations (autobyteus-1065)

- Status: requirements and architecture investigation complete, SR-002
- Authorities read, 2027-01-01: `references/requirements-engineering.md`, `references/design-principles.md`, `references/ticket-scope.md`, `references/finding-the-cause.md`, `references/reality-check.md`, the repository's `DESIGN.md`, `autobyteus-agents/AGENTS.md`
- Temporary diagnostics: small read-only scripts in `/tmp`, removed. Repository unchanged
- Workspaces: this worktree, branch `codex/autobyteus-1065-smooth-evaluations`, base `origin/personal` `f3b0b19827`, target `personal`;
  repository `autobyteus-agents`, worktree `autobyteus-agents-worktrees/autobyteus-1065-smooth-evaluations`, branch
  `autobyteus-1065-smooth-evaluations`, base `origin/main` `5d01b4a` (holds autobyteus-agents-140), target `main`
- Direction: the user, 2027-01-01: the three Tasks (1039, 1066, agents-141) are done together here, so that the evaluation team works without friction
- Boundary confirmed by the user: the evaluator stands outside the instance and talks to the tested agent as a user does, through the
  API, with a script in its skill; it inspects the results in the files. No tool that talks to the tested agent.

## Findings

| ID | Finding | How established |
| --- | --- | --- |
| E-01 | 18 evaluations, 107 min; 48 min in calls that wait. 90 tested runs: median 12 s, 90 % under 21 s, longest 67 s. Each wait took 46 to 57 s, of which 30 s is the script's fixed quiet time | Measured from the saved run records |
| E-02 | 18 of 18 evaluators typed the start's answer into a file; 16 of 18 wrote helper functions; median 4,700 characters of commands per evaluation to operate instances | Measured |
| E-03 | In 6 of 18 evaluations the shell refused the command that builds the scan's `--marker` list (arrays in bash 3.2) | Measured |
| E-04 | The instance folder already has an `instance.json` (`recordFile`, the process ID for the sweep at the next start). The answer's file needs another name | Read: `evaluation-instance-folder.ts` |
| E-05 | An Org run checks every placement's model at creation (`AgentOrgRunService.validateCompleteConfiguration`). Agent runs and Team runs don't. The stored-model check (G-5) runs at a Team member's first start and at a stopped agent's restart, not at an agent's first start | Read |
| E-06 | So an agent started with a full ID that is not in the list (`claude-opus-5-6`) runs, but is refused once it was stopped and is started again | Read only, not run |
| E-07 | The list gives the full ID: `canonical_name` holds the SDK's `resolvedModel` (`opus` -> `claude-opus-5-6`), null-safe and never guessed when ambiguous | Read: `claude-sdk-model-normalizer.ts` |
| E-08 | Reading Claude's list starts the Claude program each time, uncached: 683, 754, 681, 1040 ms on this Mac. Creating a run avoids it on purpose (comment in `new-run-llm-config-projection.ts`, autobyteus-9) | Measured with the SDK in the installed CLI's environment; comment read |
| E-09 | `createAgentRun`, `prepareAgentRun`, `createTeamRun` also serve the app's chats, delegations, Org units, applications and the model router | Read: all callers |
| E-10 | The app version: the server has no `appVersion` of its own today; only the Electron part has one | Read, to be traced in design |
| E-11 | A package with only `agent-orgs/` is refused by `checkedPackages` and by `validatePackageRoot` (also the app's import); an empty `agents/` folder beside it makes it work | Read; the workaround was run in autobyteus-927 |
| E-12 | The branch `evaluation-test-user` (autobyteus-764) is at `1a98f08`, without commits of its own yet | Read |
| E-13 | Every saved user record of the last 21 days has a `message_id` (213 of 213; Claude, Codex, Antigravity, Grok), and the API takes the ID the sender gives (`instance.mjs` `say` already sends one) | Counted over this node's records, fields only |
| E-14 | (Holds on Claude, Codex, Antigravity and the AutoByteus runtime. Not on Grok: it is written when the tool ends, API/E2E RT-03) A `tool_call` record is written when a tool starts (`TOOL_EXECUTION_STARTED`, `PendingToolInvocationEvent`), its `tool_result` when it ends, both with `tool_call_id`. 82 of 82 finished tested runs end with an `assistant` record | Measured; field names read from records |
| E-15 | The SDK's list of the repository's bundled version: `default` and `opus[1m]` both resolve to `claude-opus-5-5[1m]`, `sonnet` to `claude-sonnet-5`, `haiku` to `claude-haiku-4-5-20251001`. So several entries can name one model | Ran `supportedModels()`, no prompt sent. The app uses the newer installed CLI, whose list differs |
| E-16 | The app's version reaches the server as `AUTOBYTEUS_RELEASE_VERSION`, from the desktop app (`embeddedServerLaunchConfig.ts`) and from a Docker node's supervisor (`docker/starter/server-supervisor.mjs:61`); `embeddedServerVersionFromEnvironment` (`node-update-routes.ts:11`) reads it, `null` from source. This settles E-10 | Read |
| E-17 | `agentOrgDefinitions { id name loadIssues { reason } }` and `definitionProblems(kind: AGENT_ORG)` exist, shaped as for Teams. The Org's ID is the one `createAgentOrgRun` takes | Read: `agent-org-definition.ts`, `*definition-problem*.ts` |
| E-18 | Callers of `validatePackageRoot`: local import, GitHub import and reload in `agent-package-service.ts:206,264,313`. Definition loading already reads `agent-orgs/` of every registered package (`registered-package-roots.ts:34`) | Read |
| E-19 | Throwing inside the script's socket handler (`say`, a refused message) ends the script with a stack trace instead of the reason | Read: `instance.mjs` `socket`, `say` |
| E-20 | Model refused for a Team, as recorded by the Creator team: `claude-opus-5-6` was listed as `opus`; an agent ran with it, a Team's first message was refused with `RUN_MODEL_NOT_OFFERED` | Attached `frictions.md`, row 2 |
| E-21 | An instance keeps its memory as the app does: `agents/<run>/`, `agent_teams/<team run>/<member run>/`, Orgs by their tree, with `raw_traces*.jsonl` and `work_journal/` side by side in each run's folder. The journal is brought up to date after each finished or interrupted turn, once the records are written (`work-journal-run-updater.ts`). It can have closed files beside the active one, and shortens long output | Read; layout seen in this node's memory |

## Settled

- Where the model is checked: DEC-001. Orgs: DEC-002.
