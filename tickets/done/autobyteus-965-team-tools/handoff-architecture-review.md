# Handoff: architecture review of autobyteus-965 (tools set on a Team), round 2

- Classification: `Architecture Design Complete`; `task_size: Medium`, `architectural_risk: High` (a new stored and GraphQL field, a new personal setting, and the tool resolution all five runtimes use)
- Current revision: SR-003, answering ARCH-REV-001 (Fail on SR-002)
- Route: `/architecture_reviewer`, by the handoff rule for `architectural_risk=High`

## What changed since round 1

All three findings were right. Requirements and the server design are unchanged.

| Finding | Fix in `design-spec.md` |
| --- | --- |
| AR-001, import cycle | `GroupableTagInput.vue` and its test move to `components/definitions`; the edges are in Dependency Rules and the mapping. The cycle check on the planned imports gives 0 new reciprocal pairs, exit 0 (P-4, `evidence/module-cycles-planned-imports.txt`). It lists two new ordinary edges in the web's existing cyclic group; accepted |
| AR-002, second avatar field | Dropped. The avatar is not touched; the member card is extracted for room (`AgentTeamMemberCard.vue`), and it has no counterpart |
| AR-003, other listeners | Named in DS-003 with the visible effect |
| Suggestion on the Antigravity and ACP factories | In Guidance For Implementation |

The mistake is recorded in `docs/design-cases.md`, Case 44.

## Request

Task autobyteus-965, from `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`). The user, 2026-12-26: "When I configure on the team page, I configure the tools and then ... just provision that to every agent." The Team page gets a Tools section like the agent's; MCP tools are tools; only tools, not skills, not extensions. Done when a tool set once on the Team page is available to every member in a real run, shown and tested, and finalized on the base branch. **No release without the user's word.**

## The solution in short

- `team-config.json` gets an optional `toolNames`; for a Team from a package the user's choice is a personal setting with Reset, like an agent's tools. No migration.
- The one place where every runtime resolves a run's tools adds the names the member's Team has now to the agent's own. Start, reopen and live changes follow from that.
- The Team form and page show the tools; the agent form's picker becomes shared, with its tag input.

## Approval

Requirements approved by the Solution Designer within the direction at SR-001, user informed. DEC-001 to DEC-006 settle the points the Task left open; none needs the user.

## Evidence and what is not proven

A throwaway prototype on a real test server showed the tool lists of members started, changed live and reset, of a delegated Team, a Team in an Org, and an agent outside the Team (`evidence/contract-prototype-result.json`; investigation notes P-1). Not run: a configured MCP server's tool on a Team, reopening a run, runtimes other than the scripted Antigravity one, a package update, the UI. These are acceptance criteria.

## Workspace

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-965-team-tools`
- Branch: `codex/autobyteus-965-team-tools`; base and finalization target `origin/personal`, from `22fb84a7f5`
- Ticket folder: `tickets/in-progress/autobyteus-965-team-tools/` there; only this folder and `docs/design-cases.md` have changed
- Open risk: a small merge with autobyteus-961 in `application-runtime-definition-validator.ts`
- Follow-ups: FU-001, FU-002, not urgent, not yet sent

## Next

Review SR-003: the web part and DS-003. After a Pass it goes to implementation.
