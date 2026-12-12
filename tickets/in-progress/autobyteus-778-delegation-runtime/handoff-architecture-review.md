# Handoff — autobyteus-778 to architecture review (SR-004)

- **Result:** `Architecture Design Complete`. task_size **Large**, architectural_risk **High**.
- **Package:** `autobyteus-778-delegation-runtime`. Task autobyteus-778 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder.
- **Workspace:**
  - worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime`;
  - branch `codex/autobyteus-778-delegation-runtime`;
  - base `origin/personal` at a8d348cd22;
  - finalization target `personal` (Task: "merged into personal"; no release without the founder's word).
- **Original request (Task, short):**
  - `delegate_task` takes an optional runtime configuration (runtime, model, model settings); for a team: whole team, a swap rule, per member.
  - A wrong value is refused with the reason, with no silent swap.
  - The delegator can read usage first.
  - The result and the conversation show who chose what.
  - Without the parameter, nothing changes. Docs are updated.
- **Founder direction in the Solution Designer's conversation:**
  - He will give a delegator (the PM) a skill that decides runtime, model and thinking level; the tool must accept the choice (DEC-007).
  - The caller is just one agent: the chooser is "the delegating agent" (DEC-008).
- **Approval basis:**
  - Requirements were approved at SR-003 by the Solution Designer within the direction; the founder was informed (2026-12-12).
  - No behavior-defining supplements.
  - Founder's standing rule: an architecture-review Pass counts as design approval. The Task says he reads the design with the Solution Designer. There is no open point needing him; he is told the contract in plain words.
- **Constraints:**
  - Keep it simple. DESIGN.md and TESTING.md apply: isolated instances and test data, never the founder's live nodes, the test vault only per AGENTS.md.
  - No secrets printed or sent.
  - No release.

## Documents

All are in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/`:

- `requirements-doc.md`: Approved, SR-003. UC-001..013, REQ-001..010, AC-001..009, DEC-001..008.
- `investigation-notes.md`: E1–E12, P1/P2, and the architecture evidence A1–A16 (section "SR-004").
- `design-spec.md`: the design, with the data contract first and validated.
- `solution-revision-record.md`: SR-001..SR-004.
- `follow-ups.md`: FU-001 (API spend cap → autobyteus-314) and FU-002 (runtime choice for peers). Both Pending; they are sent when the ticket leaves the team.
- `evidence/contract-prototype.mjs` and `.log`: the contract check against the real settings validator (A16).
- `evidence/requirements-probe.mjs` and `.log`: P1 usage parsers, P2 validator.

## Design in one paragraph

`delegate_task` gains one optional `runtime_choice` object: `runtime`/`model`/`settings` for the agent or the whole team, `swaps[]` from a configured runtime, and `members[]` by member name.

1. It is parsed at the tool edge. With `node` or a run ID it is refused.
2. It is carried beside the work, not inside `SpawnTaskInput` or `DelegationWork`, to the sender root's placement.
3. One pure matcher decides coverage: member > swap on the configured runtime > whole.
4. One `RuntimeChoiceCheck` checks every chosen launch as a batch. It uses `LaunchUsabilityCheck` with the runtime facts always read, refuses unknown setting names, and adds usage-unknown notes.
5. In the catalog path, `CollaboratorLaunchResolver` treats chosen agents as a top layer; they are never routed and never fall back. In the in-run configured path, the same matcher, checker and record rules rewrite the snapshot.
6. A failure is a `RuntimeChoiceError`, which `toNewRun` returns as a refusal before anything is created. It is never turned into not-found.
7. The source gets a new stored variant `{origin:"delegator", fallbacks:[], chooser}`. It is added to the store, the DTO package, the routing decision sources and the web labels, with no migration.
8. Every successful result gets `launches: [{name, runtime, model, settings?, chosen_by, chooser?, reason?}]`, for local and peer starts, shown on the conversation card.
9. Two reads: `list_available_agent_runtimes{runtime}` gives one runtime with each model's settings; `list_available_agents{team}` gives members with their configured runtime and model.
10. `task-delegation.ts` (516 lines) is split: work preparation moves to `new-run-work.ts`.

## Open risks for review

- Whether both MCP clients (Codex, Claude) accept a free-form `settings` object nested in arrays. This is an escalation trigger.
- The team read shows the catalog definition's configured runtimes. For an in-run configured placement, swap matching uses the snapshot's runtimes; the refusal lists them. This is a known limitation.
- The delegation latency added by reading the chosen runtimes' facts.
- The resolver's size target is ≤ 480 lines.

## Expected next action

Independent architecture review of `design-spec.md` against the approved requirements. A Pass goes on to implementation per the reviewer's rules. Findings go back to the Solution Designer.

## Route record

`get_handoff_rules` was called on 2026-12-12. Matching rule: Large or High risk → `/architecture_reviewer`. Sent with `send_message_to`.
