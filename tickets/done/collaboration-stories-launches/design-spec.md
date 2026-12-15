# Design Spec · autobyteus-119 · The contract model states a new delegation's `launches`

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–002, REQ-001–004, AC-001–003, DEC-001–004). Task autobyteus-119.
- Evidence: investigation-notes.md E1–E8. Design: SR-002, 2026-12-15 UTC, Solution Designer.
- Authorities read: design-principles.md, repository `DESIGN.md` (this conversation, same day); `TESTING.md` is the implementer's and validator's gate.

## Current-State Read

- The acceptance test compares the built server's results with states the contract's model generates (E2). The model's new-run delegation result (M/`model.py:528–533`) lacks the `launches` key that the product has returned since ad23a1cde5 (E1). The full run shows this is the only drift (E3).

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** One model line and a regenerated fixture.
- **architectural_risk: Low.** Test oracle only; no production, contract-text, persistence or runtime change.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then an independent code review.

## Data Contract

- Not changed by this ticket. The delegation result contract is the product's (`task-delegation-result-contract.ts`, ad23a1cde5); this ticket makes the model state it.

## Intended Change

### 1. `tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model/model.py`

After `if role == "assigned" and not task_key: res["task_id"] = task["taskId"]` (:532), add:

```python
        res["launches"] = ELL  # what each started run launched with (ad23a1cde5); its values are the launch's, not the contract's
```

Nothing else in the model. `delegate_existing` (:535) stays without it.

Editing the 461 archive's model follows the project's practice (E6): later tickets keep the model current there and leave the contract text as 461's record.

### 2. `autobyteus-server-ts/tests/fixtures/collaboration-contract/contract-states.json`

Regenerate, from the repository root:

```bash
python3 -I autobyteus-server-ts/tests/fixtures/collaboration-contract/export_contract_states.py \
  tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model \
  autobyteus-server-ts/tests/fixtures/collaboration-contract/contract-states.json
python3 -I … same args … --check     # exits 0
```

Expected diff: `"launches": "…"` added to the results of S1, S5, S6, S13, S15, S17, S20, S25, U3, U5, U8, O5, O8, nothing else (SD-02).

### 2b. Dead code in the touched model module (SR-003, REQ-005), its own commit after 1–2

- `model.py`: drop `json` from `import copy, json` (:7); delete `agent_dir` (:62), `agents_of` (:114), `run_by_key` (:156), `handoff_rules` (:425–427).
- `stories.py`: drop the unused `Refused` and `addr_of_def` from its import (:3).
- Proof: regenerate to a scratch path and compare with the committed fixture (byte-identical; `--check` passes); render `walkthrough.py` in memory (`render_index()`/`render()`) before and after and compare (byte-identical). Never run `walkthrough.py --write` (AR-001).

### 3. No other change

The test file, its KNOWN_DIFFERENCES and production code are unchanged.

## Change Scope (Mandatory)

| File | Change | Requirement |
| --- | --- | --- |
| `tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model/model.py` | One line | REQ-001 |
| `autobyteus-server-ts/tests/fixtures/collaboration-contract/contract-states.json` | Regenerated | REQ-002 |
| `tickets/done/…/collaboration-model/model.py`, `stories.py` | Dead code removed, own commit (2b) | REQ-005 |

Deliberately left alone: `target-collaboration-contract.md` (461's record, E6), the test, production code. Follow-ups found: none.

## Use Cases And Production Paths (Mandatory)

- UC-002: agent `delegate_task` (the delegation tool, which serializes its result in `task-delegation-tool-serialization.ts:35`) → new run started → result `{ delegated, target_kind, target_*_run_id, …, launches }` → the agent. Unchanged.
- UC-001: the test drives that call on the built server → compares the result with the model's state → match (`launches` key present, any value).

## Task Design Health Assessment (Mandatory)

- Change posture: test-oracle drift. Root cause: a deliberate product change (ad23a1cde5) made outside a ticket did not update the contract's model. No design issue in the product.

## Spines, Ownership, Dependencies

- Unchanged. The model owns the expected states; the product owns the result. No import changes.

## Ownership Overlap Check (Principle 10)

- One fact, the shape of a new-delegation result, has the product contract as its owner; the model restates it as a test oracle, as it does every result (the project's design for this test, 461 DS-10). Nothing new.

## Legacy Removal Policy / Removal Plan (Mandatory)

- Dead code in the touched module removed (2b, E9), found by implementation (DI-001). My SR-002 check looked at the touched function only, not the whole module: the same miss as Round 21's DI-001, whose lesson I had recorded but not applied here.

## Backward-Compatibility Rejection Log (Mandatory)

| Candidate | Rejected because |
| --- | --- |
| (b) A KNOWN_DIFFERENCES entry | Hides the field from the test; the project keeps the model current instead (DEC-002) |
| Model writes the launches' contents | Launch values, not contract; unit tests pin them (DEC-003) |
| Edit the contract text | 461's record; later tickets update the model only (E6) |

## Change / Refactor Sequence

1. Model line; regenerate; `--check`.
2. Build the server from the branch (`pnpm -C autobyteus-server-ts build`); run the gated command (AC-002) once, `--maxWorkers=1`, `CONTRACT_STORIES_EVIDENCE_DIR` set for the report. About 20 minutes; one heavy job at a time.
3. Typecheck at baseline (production is unchanged, so this is a formality).

## DESIGN.md Rule 12 Obligations

- Not triggered (no gate input changes; the fixture is read by an already-gated test).

## Key Tradeoffs / Risks

- None material.

## Design Walk (Mandatory)

- New-run delegations (11 compared steps): model `launches: …` matches the product's array.
- Delegations to existing runs, messages, refusals: the model has no `launches`; the product returns none (E1, E3: no such difference appeared).
- §5.3 O5, O8: driven, not compared.

## Guidance For Implementation

- Run the gated test exactly as the test's header says (`env -i … HOME=$(mktemp -d)`), never against a running node; it starts its own nodes on scratch data.
- Do not commit the evidence directory's run IDs in bulk (the secret scan); keep summaries.
- No release, publish, version or tag. Do not touch `codex/user-file-stale-etag` or its worktree.
