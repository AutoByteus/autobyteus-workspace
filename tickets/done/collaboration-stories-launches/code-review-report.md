# Code Review Report — autobyteus-119 / Task 98 Round 21 FU-001 `collaboration-stories-launches`

## CRR-001: Implementation Review of IR-001 / IR-002 (latest authoritative result)

### Review Round Meta

- **Review entry point:** `Implementation Review`, round 1.
- **Scope:** `Full Review` of `7fa69d388f..67e939911a` outside this ticket's folder: three paths, +29 −21. The work is in two commits:
  - `04f3ea3660`: one model line, plus the regenerated `contract-states.json`
  - `91cc05c2c1`: unused model helpers and imports removed (SR-003, DI-001)
- **Trigger:** the user's standing rule DEC-004 requires an independent code review before merge. The user chose this review; it is not a reclassification. The ticket is urgent: it is Round 21's FU-001.
- **What I read:**
  - Ticket documents: `requirements-doc.md`, `design-spec.md` (SR-002/003), `design-review-report.md` (ARCH-REV-001/002 Pass), `implementation-handoff.md` (IR-002).
  - Evidence: IMP-03 (stale fixture rejected, then regenerated), IMP-06 (proof for both commits), IMP-07 (build), IMP-08 (delegation unit cases), SD-01 (all differences on the base).
  - Code:
    - both diffs
    - `_delegate` / `delegate_existing` in the 461 model
    - how the story test compares values: `…` accepts any value (`:141`), a missing key is reported (`:173`), and an extra key is reported (`:176`)
    - where the product sets `launches` for local and peer new runs (`task-delegation.ts:203, :320`, serializer `:35`)
    - every user of the removed names
- **Classification:** Small / Low. Confirmed: test-fixture and archived-model change only, with no product, harness or rule change.

### Use Cases And Behavior Basis

- **The model line.** `_delegate` ends with `res["launches"] = ELL`. Every `_delegate` call starts a new run (`new_run` is required), and that covers both local and peer runs. The product does the same: `launches` comes from `delegatedLaunchList.local(placement)` (`:320`) and `ofPeer(started.launches)` (`:203`). `delegate_existing` is untouched, so S12 and U11 still have no `launches`, matching "present for new runs only" (`task-delegation-result-contract.ts:21`).
  - `…` makes the contract require the key without fixing its value, which belongs to launch resolution.
  - The comment says exactly that and cites `ad23a1cde5`.
- **The fixture.**
  - The generated JSON differs only by 13 `"launches": "…"` insertions and the commas they need, across 50 states (IMP-06).
  - O5 and O8 are only driven, not compared, so they are unchanged.
  - I ran `export_contract_states.py … --check` myself: "matches the model", exit 0. The stale fixture was rejected before regeneration (IMP-03).
- **The cleanup.** Four `World` methods (`agent_dir`, `agents_of`, `run_by_key`, `handoff_rules`) and three imported names (`json`; `Refused` and `addr_of_def` in `stories.py`) had no user.
  - `Refused` is still imported where it is used (`walkthrough.py:7`).
  - An AST reference check found no other unused names.
  - Compiling both snapshots gives byte-identical `render_index()` and `render()`, and the fixture is the same 843,603 bytes after the cleanup.
- **Untouched:** no product code, test harness, `KNOWN_DIFFERENCES`, rules or archived Markdown changed. The archived walkthrough's `--check` was already stale on the base. It is a historical record, and it is correctly not rewritten (no `--write`).

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | The model under `tickets/done/…461…/evidence` is edited even though it belongs to an archived ticket | Reject | It is the live source the fixture is generated from (`export_contract_states.py`). The design chose to change the model, not the harness or `KNOWN_DIFFERENCES`, because `launches` is part of the result contract. The archived Markdown text stays as it is |
| C-2 | `…` accepts any `launches` value | Reject | This is deliberate: the contract requires the key, and launch tests own the values (`task-delegation.test.ts`, 36/36 in IMP-08). A missing key on a new run is still reported (`:173`) |
| C-3 | Removing dead code from an archived model | Reject | DI-001 under SR-003, reviewed by ARCH-REV-002. It is in its own commit, and the output is byte-identical |

### Structural Checks

- **Runtime correctness (category 1): Pass.** The fixture now expects what the product returns for new runs, local and peer, and still expects no `launches` for existing runs.
- **Data contract (category 2): Pass.** `launches` becomes a required key with an open value, which matches the result schema.
- **Spines (category 3): N/A.** No product code changed.
- **Ownership (category 4): Pass.** The model owns the contract states, and the fixture is generated from it rather than edited by hand.
- **Dependencies (category 5): Pass.** No `src` edges. The graph is unchanged at 86/224/258, with 0 new edges.
- **Interfaces, files and naming (categories 6–8): Pass.** One line, with a comment that says why.
- **Legacy and cleanup (categories 9–10): Pass.** The dead helpers and imports are removed, and nothing they relied on is left behind.
- **Tests and readiness (category 11): Pass.**
  - The server build and smoke test pass (IMP-07), so its `dist/app.js` can be reused.
  - The delegation unit tests pass 36 of 36.
  - Both typechecks are at baseline. The catalog, licensing, hygiene and secret gates pass.
  - AC-002 (the gated run) is left to API/E2E, as the handoff asks.

Source size: no implementation source changed.

### Review Scorecard

All 11 categories score 10. Overall **10/10**, `Pass`. No findings, no Low.

### Follow-ups

None added.

### Recipient

`/api_e2e_engineer` (primary). `/implementation_engineer` (informational).
