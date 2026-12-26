# Handoff: autobyteus-961, architecture design complete

- Classification: `Architecture Design Complete`; `task_size=Large`, `architectural_risk=High` (reasons: `design-spec.md`)
- Package: `autobyteus-961-computer-engine-agent-kit`, `SR-006`; Task autobyteus-961
- Request: the user, relayed 2026-12-26: "we need to include the tools and the skill for the computer engine in the extension itself." In this run, 2026-12-26: design it from how Desktop Control is implemented
- Approval: requirements `SR-001`, unchanged in SR-003, Solution Designer within the direction, user informed in this run's conversation on 2026-12-26. The user's own decision still to come: when the catalog lists the new engine (DEC-007), at release
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-961-computer-engine-agent-kit`, branch `codex/autobyteus-961-computer-engine-agent-kit`, base and target `origin/personal` (`a7fef927d4`). The ticket's documents are not committed yet. No source is changed; `docs/design-cases.md` has case 80 and an addition to case 79
- Other repositories in scope: autobyteus-extensions (`origin/main` `ae4dba9`) and autobyteus-agents; no worktree there yet

## What changed since round 1 (ARCH-REV-001)

| Finding | Answer | Where in `design-spec.md` |
| --- | --- | --- |
| AR-001 | The run decides for skills too, by the existing `profileKindOf(config)`. `SkillService` gets it as a required argument; every caller and what it passes is named. `IntegrationAccessRule` asks only for the agent's own skills | "Who tells `SkillService` which run it is"; overlap check; walk, four rows for UC-004; new checks |
| AR-002 | The three answers' fields are in the contract; the host types them as `unknown`; the adapter gives an error that is no refusal the code `COMPUTER_TOOL_FAILED` | Data Contract, "Errors", "Types in the host"; validation table |
| AR-003 | The three tests are listed | Tests that move |
| `null` for an optional argument | Refused, as a named choice in the contract test | Validation table |

AC-006 in `requirements-doc.md` now names the three forms of an application's agent. This changes how it is checked, not what is intended.

## Withdrawn in SR-006

The user, 2026-12-26: "we don't have to add this extension to the computer user operator. It depends on the user. When they add it, then they get it." UC-011, REQ-010 and AC-014 of SR-004 are withdrawn; that package is not changed. The skill draft now says how a computer differs from the user's own desktop, for any agent that has both.

## Changed in SR-005 (ARCH-REV-002)

| Finding | Answer | Where in `design-spec.md` |
| --- | --- | --- |
| AR-004 | `profileKindOf` and `AgentRunExecutionProfileKind` move to `src/agent-execution/domain/agent-run-config.ts`; every importer changes, tests included. `check:module-cycles` with the move and the nine planned imports: exit 0, no new pair | Dependency Rules; inventory; guidance |
| AR-005 | Gone with UC-011 (SR-006) | - |

## Evidence

A draft of the extension ran through the real description reader, extension host, gateway and computer manager, with a scripted Docker: 21 of 21 calls answered as today's tools do. Run again for SR-003: the same, and a full disk while creating reads `COMPUTER_TOOL_FAILED`, as today (that error is scripted). The run-kind argument of `SkillService` was not prototyped; it was traced in the code and on the import graph. How to run it again: `investigation-notes.md`, Runtime Findings.

## Open

- Linux has not been run (R-01, AC-007). The skill's commands are not yet proven in a real computer (R-02, REQ-006).

## Expected next

Architecture review of `SR-006`, round 3: AR-004, and the withdrawal of UC-011.

- Route: `/architecture_reviewer` (rule: Large or High)
