# Requirements Document: autobyteus-953, the Docker launcher with Tailscale switched off

## Document Status

- Status: `Approved`
- Current solution revision ID: SR-001 (requirements), SR-002 (design)
- Package identifier: `autobyteus-953-launcher-tailscale-off`
- Request / ticket: Project Task autobyteus-953
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`)
- Requirements owner: Solution Designer
- Date: 2026-12-25
- Approved by and reference: `Solution Designer within the direction (user informed)`; the Solution Designer's message in its own conversation, 2026-12-25
- Exact approved requirements baseline: SR-001
- Behavior-defining supplements: none

## Problem And Desired Outcome

- Problem: with Tailscale installed but switched off, the Tailscale CLI still answers with the computer's Tailscale
  address (exit 0). The launcher publishes the node there. Docker refuses, the launcher takes the refusal for a taken
  port, tries five ports in vain, and has already removed the node's old container.
- Affected: everyone with Tailscale installed and switched off who runs `new-container`, `access-code`, `vpn`,
  `upgrade --all`, `workspace apply` or `reset`; moving from Tailscale to AutoByteus VPN leads there.
- Desired outcome: those commands work with Tailscale off. The node is published on this computer only and keeps its
  port and data.
- Observable success: the reported command (`access-code` on a node last published on the Tailscale address, Tailscale
  now off) ends with a running node and an access code.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error And Refusal Outcomes | Status | Current Behavior (Evidence) | Desired Behavior | Validity And Evidence |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | The owner runs a launcher command that starts a node, Tailscale installed and off | Command -> node published on `127.0.0.1` only -> running; the access code connects to `127.0.0.1` and says so | UC-004 | Changed | Five failed attempts, no container left (reported; cause reproduced, investigation P-1, P-2) | As the steps say; a node that exists keeps its port and named volumes | Normal; happened to the user on 2026-12-25 |
| UC-002 | User | The owner runs the command again after UC-001's failure: launcher state and volumes exist, the container is gone, Tailscale is off | Command -> node made anew from its state: same port, same volumes | UC-004 | Changed | Fails the same way every time | Works | Normal; the user's node is in this state now |
| UC-003 | User | The owner runs such a command with Tailscale on | Node published on `127.0.0.1` and the Tailscale address; the access code carries the Tailscale address | UC-004 | Passing through | `container-config.sh:18-25`, `commands.sh:184-189` | Same as current | Normal; NAS-27, NAS-32 tests |
| UC-004 | System | Docker refuses to publish on an address it does not have although the interface check passed | One attempt -> clear error | The error names the cause, that the data is kept, and what to do | Changed | Retried on five ports; ends in Docker's raw text | One attempt, then the clear error | Explicit edge scenario: asked for by the Task (item 2). Causes: Tailscale goes off while the command runs, or Docker runs in a virtual machine that lacks the address |
| UC-005 | System | The port is taken by another program | Fresh port, as before | After five attempts, the error | Passing through | `docker-runtime.sh:357-365` | Same as current; the final error also says the data is kept (REQ-004) | Normal |
| UC-006 | User | `new-container --allow-local-network`, Tailscale on or off | Published on every address. The code carries the Tailscale address when the computer has it, else the local-network address | - | Changed (Tailscale off only) | With Tailscale off the code carries the dead address, so it cannot connect (`access_code_published_address`, Read) | The code carries the local-network address | Normal |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why It Is Not A Use Case | Evidence |
| --- | --- | --- | --- |
| A computer with Docker and Tailscale but with neither `ip` nor `ifconfig` | Technically possible but unsupported | Tailscale's Linux client itself uses `ip`; macOS ships `ifconfig` | Investigation F-5. It would be published on this computer only |
| Restoring the previous container when any new one fails | Not taken (DEC-002) | No supported failure remains that it would repair | DEC-002 |

## Scope Guardrail (Mandatory)

### In Scope

UC-001, UC-002, UC-004, UC-006 in both launchers (bash and PowerShell), their tests and the sentences of the docs that describe them.

### Out Of Scope

- A node published on the Tailscale address that Docker itself starts while Tailscale is off (follow-up FU-001).
- Running these commands from the app (autobyteus-952), autobyteus-951, the VPN's own port.
- Any change to who may reach a node, except that the dead address is no longer published.
- The project rule files `DESIGN.md`, `TESTING.md` and `RELEASE.md`: not changed.

### Non-Goals

- Keeping a node on the Tailscale address across a Tailscale off/on switch without running a launcher command.

### Preserved Behavior Boundary

UC-003, UC-005; node names, ports, named volumes, saved state, state ownership (autobyteus-623), the VPN port's check and message.

### Prerequisites

None.

### Review Authority

As the template: a blocking finding cites an ID above; new behavior is a `Requirement Gap`; an adjacent concern is a follow-up.

## Requirements

| Requirement ID | Requirement | Use-Case IDs | Priority | Rationale | Feasibility Evidence | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The launcher uses the computer's Tailscale address, for publishing and in the access code, only when this computer has that address at that moment | UC-001, 002, 003, 006 | Critical | The CLI's answer alone does not say so | P-1, P-3 | Task item 1 |
| REQ-002 | REQ-001 holds in the bash and the PowerShell launcher | same | Critical | The PowerShell launcher has the same fault (Read) | bash measured; Windows proved on the Windows runner | Task item 1 |
| REQ-003 | A refusal because the computer lacks a published address is not treated as a taken port: no further attempt, and the error names the cause in plain words, with Docker's text | UC-004 | High | Other ports cannot help | P-2 (exact text) | Task item 2 |
| REQ-004 | When the launcher fails after it removed a node's container, the error says that the node's named volumes are kept and that the same command starts it again | UC-004, 005 | High | The user was left not knowing | UC-002 makes it true | Task item 3, DEC-002 |
| REQ-005 | Installed launchers learn of the fix: the published launcher revision is raised | all | High | An installed launcher is a local copy; the merge alone does not change it (`RELEASE.md`, Deployment) | existing notice | F-6 |

## Acceptance Criteria

| AC ID | REQ | UC | Preconditions / Trigger | Observable Expected Outcome | Alternate / Failure | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001 | UC-001 | The Tailscale CLI gives an address no interface has; `new-container` | Published on `127.0.0.1` only, one run; the code connects to `127.0.0.1` with the "only this computer" note | - | bash launcher against the fake Docker |
| AC-002 | REQ-001 | UC-001 | A node published with Tailscale on; then off (the CLI still answers); `access-code`, `upgrade --all`, `workspace apply`, `vpn` | Each recreates the node on `127.0.0.1` with the same port and volumes; exit 0 | Tailscale on again: the next command publishes both addresses, same port | same |
| AC-003 | REQ-001 | UC-002 | State file present, container absent, Tailscale off; `access-code` | The node runs on its saved port with its volumes | - | same |
| AC-004 | REQ-001 | UC-003 | The CLI gives an address an interface has | Both addresses published; the code carries the Tailscale address | An address that only begins like one the computer has does not count | same, for `ip` and for `ifconfig` output |
| AC-005 | REQ-001 | UC-006 | `--allow-local-network`, Tailscale off | The code carries the local-network address | - | same |
| AC-006 | REQ-003, 004 | UC-004 | Interface check passes; Docker answers "can't assign requested address" (macOS), "cannot assign requested address" (Linux) or "The requested address is not valid in its context" (Windows) | Exactly one run; exit not 0; no "retrying with fresh ports"; the error names the cause, the kept volumes and the next step, and holds Docker's text | - | same |
| AC-007 | REQ-004 | UC-005 | A taken port | Retries with a fresh port as today | After the last attempt the error says the volumes are kept | same |
| AC-008 | REQ-002 | UC-001, 003, 004 | The PowerShell launcher on Windows: the fake CLI gives an address the computer lacks; one it has; a refusing Docker | As AC-001, AC-004 and AC-006 | - | the Windows workflow run on the ticket branch, named in the report (`TESTING.md`, gate 11) |
| AC-009 | REQ-005 | all | An installed launcher of the previous revision runs `status` or `upgrade --all` | It prints the notice with the install command | - | the existing revision test with the raised revision |

## UI, Interaction, And Experience Requirements

- Applicable: `No` (terminal text only; the wording is in the design spec). Product design fields: N/A — not applicable.

## Quality And Non-Functional Requirements

| Quality ID | Related | Area | Constraint | Conditions | Verification Intent |
| --- | --- | --- | --- | --- | --- |
| QR-001 | REQ-001 | Security | The change never publishes on an address that was not published before | all commands | AC-001, AC-004 |
| QR-002 | all | Privacy | No real address or computer name in the repository; tests use 100.88.1.2 and 192.0.2.10 | all files | review |

## Data Continuity And Acceptable Loss

- Persisted data affected: `No`. State files keep their fields; named volumes are kept. The container is recreated once after Tailscale is switched, as today.

## External Contracts And Dependencies

| Contract / Dependency | Required Behavior | Evidence | Risk |
| --- | --- | --- | --- |
| Tailscale CLI `ip -4` | Prints the address, also while stopped | P-1 | none left: the interface decides |
| Docker's refusal text | Recognised in three wordings | macOS measured (P-2); Linux and Windows are the operating systems' standard texts (Read) | An unknown wording gives today's retries, then the REQ-004 error |

## Supplemental Artifacts

None that define behavior. Evidence: see the investigation notes.

## Assumptions

None open.

## Decisions

| ID | Question | Why It Matters | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- | --- |
| DEC-001 | What decides that Tailscale is on? | The CLI's answer does not | (a) an interface has the address; (b) `tailscale status`; (c) ask Docker with a throwaway container | (a). It is the fact Docker needs, also with Tailscale's userspace mode, where the CLI says "running" and no interface has the address. (c) adds a container start to every command | Solution Designer | Decided |
| DEC-002 | Keep the old container until the new one runs? | The Task asks to look at it | Stop, rename, run, restore took 2.9 s and works when the old one can start (P-2 D). A container published on a missing address cannot start either (P-2 B) | Not built. In the reported case the old container was published on the dead address, so the restore would have failed too. With REQ-001 that failure is gone; a taken port is solved by the retries. The rest does not justify a second container per node, with its own states after an interruption, in two launchers. Instead the error says that the data is kept and the same command starts the node (REQ-004) | Solution Designer | Decided |
| DEC-003 | Tell the user that Tailscale was left out? | He may expect his other devices to reach the node | `access-code`, `new-container` and `vpn` already print "Only AutoByteus on this computer can use it … For another computer, run Tailscale here …" | No new message; the docs say to run `access-code` again after switching Tailscale | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001, 002, 003, 006 | AC-001 to AC-005 |
| REQ-002 | UC-001, 003, 004 | AC-008 |
| REQ-003 | UC-004 | AC-006, AC-008 |
| REQ-004 | UC-004, 005 | AC-006, AC-007 |
| REQ-005 | all | AC-009 |

## Architecture Phase Input

- Paths to map: UC-001 to UC-006. Constraints: `TESTING.md` "The public Docker launcher can reach the user's nodes" (never the real daemon); NA-4 of the Node Access Model.

## Readiness Check

- Use cases, scope, requirements, criteria, scenario basis and decisions complete: `Yes`; product design: `N/A`
- Approval recorded, exact basis recorded, ready for architecture design: `Yes`; remaining blocker: none
