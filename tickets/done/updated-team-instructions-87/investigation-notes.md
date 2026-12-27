# Investigation Notes

## Investigation Meta

- Package identifier: updated-team-instructions-87; ticket autobyteus-87
- Workspace root: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-87-updated-team-instructions`
- Repository mode: Git; branch `fix/autobyteus-87-updated-team-instructions`
- Base: `origin/personal` at `a7fef927d4`; finalization target `origin/personal`
- Bootstrap result: done; dependencies installed, server built
- Current solution revision ID: SR-007
- Authorities read (requirements gate, 2026-12-26): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`; repository `AGENTS.md`, `DESIGN.md`, `TESTING.md` (to the application sections)
- Authorities read (design gate, 2026-12-26): `references/design-principles.md`, repository `DESIGN.md`, `autobyteus-server-ts/docs/design/data_migration_guideline.md` sections 1 to 3
- Investigation status: complete; architecture findings are in the evidence table of `design-spec.md` and below

## Initial Request And Clarifications

- The user (2026-12-25 and 26, in the Task): needing a restart is "definitely the bug"; "it should use the new instructions"; "when it's running, I install it, install a new one, it should stop it and possibly replace it, right? I don't know, you know the best"; asks whether a restarted application continues its team run or makes a new one.
- autobyteus-58 FU-002 (comment in the Task): an existing conversation keeps its old members; agree a change with the user.

- The user, 2026-12-26, in this conversation: see DEC-002 and SR-002.

## Source Log

Server paths are under `autobyteus-server-ts/src`.

| Source | Finding |
| --- | --- |
| `agent-team-execution/services/member-team-context-builder.ts` | `summaryCache` holds each team's instruction for the life of the process and is never cleared: the fault. The builder is made once per process (`agent-execution/runtime/process-run-supervisor.ts`) |
| `agent-team-definition/services/agent-team-definition-service.ts` | `getDefinitionById` answers the current definition, for application teams from the package's files |
| `agent-team-execution/local/flat-team-agent-execution-handle.ts`, `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` | A member's context, the team instruction in it, is built once per handle. A member stopped and started inside a live team run reuses it, so removing the cache is not enough |
| `agent-collaboration/execution/backends/configured-agent-execution-handle.ts` `stopForAccountChange`, `tryPrepareTerminationIfQuiescent`; `agent-execution/domain/agent-run-termination.ts` | An idle agent can be stopped and started again by its next input without its owner being told that the run ended (autobyteus-498). "Quiet" counts a turn, waiting inputs, a pending command and running background commands |
| `agent-team-execution/membership/*` | Own team runs follow their definition live and at restore; `followsTeamDefinition` leaves out application-bound runs (one condition) |
| `application-orchestration/services/application-reentry-service.ts`, `application-catalog-transition-service.ts` | Replacing a package stops the application's program, not its agents |
| `application-orchestration/services/application-run-control-service.ts` | Stop ends every open run of the application; Enter starts the program only |
| `application-orchestration/services/application-run-binding-launch-service.ts`, `application-agent-target-authorization-service.ts`, `application-run-observer-service.ts`, `application-run-ownership-service.ts` | The binding stores the team's members at launch, and addresses are looked up there: it must change with the members |
| `autobyteus-web/components/applications/ApplicationInstallDialog.vue`, `localization/messages/en/applicationsPage.ts`, `applications.ts` | The install asks "Replace {{name}}?"; Stop asks "{{name}} and its {{count}} working agents stop now. What it saved is kept. It starts again the next time you enter it." |
| Codex, Claude, DeepSeek, AutoByteus backends | Take the current instructions at every start, a continued conversation included |
| Grok Build (`_meta.rules` counts at `session/new` only), Antigravity (`agy-agent-run-backend-factory.ts`: "Restore retains the immutable main-agent text") | Keep the first ones: FU-001 |
| `docs/design/collaboration_model.md` §2.1, `docs/modules/agent_team_execution.md` "Membership Follows The Definition", `docs/modules/prompt_engineering.md` | Document today's rules: application runs keep their members; running sessions are not refreshed |
| `tickets/done/collaboration-prompt-wording` DEC-017 | The founder chose: a continued conversation follows the agent's latest instructions |
| autobyteus-98, branch `codex/autobyteus-98-configure-switches-running` at `93c22fc4a9`, read again at `462e126f58` | First requirements only; now in implementation. It builds on autobyteus-97. Overlap: `design-spec.md`, Risks |

## Reproduction

`probes/updated-instructions.mjs`: a real built server, an invented application, a stand-in model endpoint that records the instructions of every request. Result: `evidence/before/result.json`.

Run: `env -i PATH="$PATH" HOME=<temp folder> TMPDIR=<temp folder> node probes/updated-instructions.mjs --output-dir=<new folder>`

| Case | Team text | Agent text | Members | Established |
| --- | --- | --- | --- | --- |
| R1: version 2 installed while running; open conversation (`T1`) | V1 | V1 | V1 | Reproduced |
| R1: open conversation whose agent had not worked yet (`T0`) | V1 | V2 | V1 | Reproduced |
| R1: single agent's open conversation (`A1`) | — | V1 | — | Reproduced |
| R1: a member the new version dropped, not started before | "AgentDefinition … not found" | | | Reproduced |
| R1: the member the new version added, from the old conversation | "The application agent target is invalid." | | | Reproduced |
| R1: new conversation (`T2`) | **V1** | V2 | V2 | Reproduced |
| R2: Stop, Enter, reopened (`T1`; the same team run) | **V1** | V2 | V1 | Reproduced |
| R3: Stop, version 3, Enter: reopened / new | **V1** / **V1** | V3 / V3 | V1 / V3 | Reproduced (members by R1, R2) |
| E1: own team and agent edited: open run | old | old | | Reproduced |
| E1: new run; first run stopped and continued | **old** | new | | Reproduced |

- Temporary diagnostics: none in the code.
- Agent Orgs' agents, and Grok Build and Antigravity: by reading only.

## Persisted Data And State Facts

- The team run's tree (`team_run_execution_tree.json`) and the application's binding (`__autobyteus_run_bindings`, `…_members`) both hold the members. Both have writers for a changed member list or a whole record; the architecture phase found one more need: a removed member's run must stay the binding's (`design-spec.md`, Data Contract).

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `probes/updated-instructions.mjs` | Solution Designer | Reproduction; start for the built-server test | Current |
| `evidence/before/result.json` | Solution Designer | Its result at the base | Current |
| `follow-ups.md` | All roles | FU-001, FU-002 | Current |

## Notes For Architecture Design

- What an agent's start takes from its definition besides the texts (tools, skills) decides what counts as "changed".
- The binding's members must be written when the tree's change; the ownership, observer and authorization services read them.

## Architecture Findings (SR-004, at `345c4471a4`)

- By reading, not run: Enter during an install, a removed member's artifacts and computers, Remove of a running application (its agents run on: `prepareParticipants` stops the worker only, and nothing ends the bindings).
- `ApplicationReentryService.recoverParticipants` keeps an application quarantined that was quarantined before a package change, so a failed stop must not go through its preparation.
- The definition signal is sent after the transition; a restored run reads the definition itself, so the order does not matter for a stopped application.
- SR-005: at a start of AutoByteus, recovery starts a single agent's run of an open binding at once and leaves the program off (`agent-run-service.ts` `resolveAgentRun`; `application-orchestration-recovery-service.ts`). Read, not run; the reviewer read the same.
- SR-006: a finding from another ticket, sent by the Project Task Manager on 2026-12-26 (private records, not copied): after a real update that renamed an agent, the new agent could not start, "Workspace skill path collision", while the old version's agent was alive; with the old runs ended first it started. Reproduced there, not here. Read here: `workspace-skill-materializer.ts` `acquireResolved` refuses another source while a run holds the folder; `run-workspace-skills.ts` releases it when the run ends.
- SR-007 (CRR-002, CR-003): the public `members` have readers outside the server. Searched: `git grep "runtime.members"` over the repository without tests and builds, and over the other local applications' sources. Found: Brief Studio (live and catch-up), Socratic Math Teacher (catch-up only; its live path takes the event's producer), the backend SDK's target address (address → member), two places in the documentation. The other applications have none. Refusal by Brief Studio: IMP-17, by the implementation. The tree's `formerMembers` hold each address.
