# Handoff — autobyteus-778 to architecture review (SR-007, for ARCH-REV-004)

## SR-007 update (after the ARCH-REV-003 Pass)

After the Pass, the founder changed the requirements in this conversation (DEC-010): a delegation with `runtime_model` runs as if Model Routing were off. His words are quoted in requirements-doc.md's Document status, and the requirements are approved by him at SR-007.

- **Requirements:** REQ-003, REQ-004, REQ-007, AC-004 and the Preserved line are revised. With a choice:
  - the router is not asked for any member;
  - its remembered exhaustion is not consulted;
  - no routing decision is recorded;
  - unnamed members start as with routing off today (configured defaults, else inherited).
  Without a choice, nothing changes.
- **Design:** see design-spec.md's "Requirement Change Impact (SR-007)" at the end.
  - The resolver skips `openDelegation()` when a choice is given.
  - The checker takes no routing reading and holds no exhaustion port; `chooseOnSnapshot` never opens routing; the admission holds no router port. AR-010 is thus resolved by construction.
  - The Model Routing vocabulary, records, statistics and web pages are no longer changed (the AR-006 changes are withdrawn).
  - The walk and step 4's tests are updated.
- **Implementation:** `/implementation_engineer` (run implementation_engineer_64efee7caa1d4ebba1f4f9051a06eab4) was told to hold sequence steps 4–6 and every Model Routing change in step 2 until this revision passes. Steps 0, 1, 3 and the launch-source part of step 2 continue.
- **Classification:** Large / High, unchanged.

The updates below still describe the rest of the package.

---


## SR-006 update (after ARCH-REV-002)

ARCH-REV-002 returned Fail at 9.8 with AR-010 and AR-011. Both are resolved in design-spec.md; see its section "Review Findings Resolution (ARCH-REV-002)". The requirements are unchanged (SR-005, approved by the founder).

- **AR-010:**
  - `ModelRouterPort.openDelegation()` stays the delegation's one routing reading. The resolver opens it on the catalog path, as today. `CollaboratorAdmission.chooseOnSnapshot` opens it on the in-run path after matching, through the same `PROCESS_MODEL_ROUTING` port the admission now holds.
  - `RuntimeChoiceCheck.check` takes `routing: DelegationRouting | null`, holds `PROCESS_RUNTIME_EXHAUSTION` by constructor, and never reads the switch.
  - Facts: the reading's when present, else `readOne` (routing off, or on with `facts: null`). A failed `readOne` is a refusal naming the reason.
  - The full rule is the "Checker routing rule" table under DS-003.
  - Routing decisions are unchanged: the in-run path records none.
  - The walk has the MP-003 case, the null-facts case and routing off. Step 4's tests cover every row, plus one test across both paths.
- **AR-011:** two new module edges are recorded (A24), both inside the pre-existing set.
- **Evidence:** A23–A24 in investigation-notes.md. The record is SR-006 in solution-revision-record.md.
- **New residual:** with routing on, an in-run choice now waits for the routing facts read (up to 40 s), as the catalog path already does.

The SR-005 handoff below still describes the package.

---

- **Result:** `Architecture Design Complete` after revision. task_size **Large**, architectural_risk **High**.
- **Package:** `autobyteus-778-delegation-runtime`. Task autobyteus-778 in Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`) for the founder. The Task was re-read before this handoff and is unchanged (7 comments).
- **Workspace:**
  - worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime`;
  - branch `codex/autobyteus-778-delegation-runtime`;
  - base `origin/personal` at a8d348cd22;
  - finalization target `personal`. No release without the founder's word.
- **What changed since ARCH-REV-001 (which reviewed SR-004):**
  1. **The founder changed the requirements in this conversation** (SR-005, DEC-009):
     - The swap rule is removed: he found it hard to understand.
     - The input is named `runtime_model`: a whole-team (or agent) runtime/model/settings, plus optional `members[]` by name.
     - Precedence: a member entry wins, otherwise the whole value, and with no parameter today's behavior. A passed value wins over the configured defaults.
     - His words are quoted in requirements-doc.md's Document status; the requirements are approved by him at SR-005.
  2. **Every finding AR-001..009, and the `ownLaunch` suggestion, is resolved in design-spec.md.** See its final section, "Review Findings Resolution (ARCH-REV-001)", for each resolution and the sections it touches. In short:
     - AR-001: call-time lookup of the runtime service, with a loud refusal where it is absent.
     - AR-002: the checker owns "offered for new runs".
     - AR-003: the choice is a required placement input, applied after `placementInFolder`, with one check call per context.
     - AR-004: the team read uses the same in-run lookup as delegation.
     - AR-005: glossary entries and `ChosenLaunchRequest`.
     - AR-006: the statistics, Overview and colors.
     - AR-007: the frozen-copy reason.
     - AR-008: one `chooseOnSnapshot` name.
     - AR-009: the dist files, and the transport check as step 0.
- **Approval basis:**
  - Requirements: SR-005, approved by the founder.
  - Design: the founder's standing rule is that an architecture-review Pass counts as design approval. He shaped the input himself in this conversation.
- **Constraints:**
  - Keep it simple. DESIGN.md and TESTING.md apply: isolated instances and test data, never the founder's live nodes, the test vault only per AGENTS.md.
  - No secrets printed or sent.
  - No release.

## Documents

All are in `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-778-delegation-runtime/tickets/in-progress/autobyteus-778-delegation-runtime/`:

- `requirements-doc.md`: Approved, SR-005. In scope: UC-001, 002, 004, 005, 007..011, 013 (UC-006 removed). REQ-001..010, AC-001..009, DEC-001..009 (DEC-005 superseded).
- `investigation-notes.md`: E1–E12, P1/P2, A1–A16 (SR-004) and A17–A22 (SR-005: your claims verified in code, and the prototype rerun).
- `design-spec.md`: the SR-005 design. The data contract comes first and is rerun-validated.
- `solution-revision-record.md`: SR-001..SR-005.
- `evidence/contract-prototype.mjs` and `.log`: rerun without swaps; 19 cases, all as intended.
- `design-review-report.md`, `architecture-review-revision-record.md`: your ARCH-REV-001 artifacts (not edited).
- `follow-ups.md`: FU-001 and FU-002, both Pending. No new follow-ups.

## Design in short (SR-005)

`delegate_task` gains one optional `runtime_model` object: `{runtime?, model?, settings?, members?:[{name, runtime, model, settings?}]}`. Members are only for a team target.

1. **Parse** at the tool edge. It is refused with `node` or a run ID.
2. **Carry** it as a required argument, beside the work, to the sender root's placement.
3. **Match:** `matchRuntimeChoice(choiceTargetOf…, choice)` decides member > whole.
4. **Check:** `RuntimeChoiceCheck` checks all chosen launches as one batch.
   - It owns "offered for new runs", from the facts it always reads through a call-time port.
   - It compares settings keys strictly.
   - It calls `LaunchUsabilityCheck` once per distinct context.
   - It checks exhaustion only while routing is on.
5. **Apply** as the top layer: in the resolver on the catalog path, and in `CollaboratorAdmission.chooseOnSnapshot` on the in-run path, after `placementInFolder`.
6. **Refuse:** a `RuntimeChoiceError` returns as a refusal before anything is created, and never becomes not-found.
7. **Record:** a new `delegator` source with `chooser`; no migration.
8. **Result:** `launches` in every successful result, shown on the conversation card.
9. **Reads:** `list_available_agent_runtimes{runtime}` (with model settings) and `list_available_agents{team}` (members as delegation would see them).

## Open risks for review

- Whether both MCP clients accept the nested free-form `settings`. This is sequence step 0 and an escalation trigger.
- The delegation latency added by the per-runtime facts read.
- The resolver's size target is ≤ 480 lines.
- On the standalone application host, a `runtime_model` is refused, because there is no runtime report there. This is deliberate and stated.

## Expected next action

ARCH-REV-002 of design-spec.md (SR-005) against the approved requirements. A Pass goes on to implementation per your rules; findings come back to the Solution Designer.

## Route record

`get_handoff_rules` was called on 2026-12-12. The matching rule is "Large or High risk" → `/architecture_reviewer`. The handoff was sent with `send_message_to`.
