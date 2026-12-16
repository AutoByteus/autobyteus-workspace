# Design Review Report

## Review Round Meta

- Upstream Requirements Doc: `tickets/in-progress/collaboration-stories-launches/requirements-doc.md` (SR-001, Approved)
- Upstream Investigation Notes: `tickets/in-progress/collaboration-stories-launches/investigation-notes.md` (E1–E9)
- Upstream Solution Revision Record: `tickets/in-progress/collaboration-stories-launches/solution-revision-record.md`
- Reviewed Design Spec: `tickets/in-progress/collaboration-stories-launches/design-spec.md` (SR-002 at `f07200bf8e`; SR-003 at `a7d8ce5dc8`, handoff `0bf70566cf`)
- Supplemental Task Artifacts Reviewed: `solution-handoff.md`, `follow-ups.md` (empty), `evidence/SD-01-base-all-differences.log`, `evidence/SD-02-model-prototype.log`; round 2: `implementation-handoff.md` (DI-001), `evidence/IMP-01-oracle.log`, `evidence/IMP-02-refs.log`
- Relevant Solution Revision IDs: SR-001, SR-002, SR-003
- Architecture Review Revision Record: `tickets/in-progress/collaboration-stories-launches/architecture-review-revision-record.md`
- Current Architecture Review Revision ID: `ARCH-REV-002`
- Current Review Round: 2 (SR-003, resolving implementation's DI-001: dead code in the touched model module)
- Trigger: Architecture Design Complete. Task autobyteus-119 (part of Task 98; Round 21's urgent FU-001), Small/Low, reviewed under the standing user rule.
- Prior Review Round Reviewed: 1 (ARCH-REV-001, Pass 9.95, SR-002)
- Latest Authoritative Round: 2
- Current-State Evidence Basis:
  - base `origin/personal` `7fa69d388f`;
  - worktree `/home/autobyteus/workspace/.codex/worktrees/collaboration-stories-launches`, HEAD `f07200bf8e` (ticket documents only);
  - my own reproduction of SD-02 in a scratch copy (`/tmp`, removed);
  - S = `autobyteus-server-ts`;
  - M = `tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model`.

## Routing Classification Review

- Task size: `Small`
- Architectural risk: `Low`
- Classification rationale reviewed: one line in the model and a regenerated fixture. This is the test oracle only, with no production, persistence or runtime change.
- Independent Architecture Review required by the classification: `No` by size and risk, `Yes` by the standing rule. This is not a routing inconsistency.
- Classification evidence or correction required: none.

## Use Cases And Behavior Basis

- Overall Basis Status: `Confirmed`

### The product (verified)

- The result contract says "`launches` is present for new runs only" (`task-delegation-result-contract.ts:21`, `:31`, `:42`).
- Both kinds of new run return it:
  - a local new run at `task-delegation.ts:320` (`delegatedLaunchList.local(placement)`);
  - a peer new run at `:203` (`delegatedLaunchList.ofPeer(started.launches)`).
- Both return an array, and the serializer writes it whenever it is defined (`task-delegation-tool-serialization.ts:35`).
- So every new-run delegation, local or peer, carries `launches`. A delegation to an existing run does not: SD-01 shows no `launches` difference on any such step.

### The model (verified)

- The model's new-run result is written in one place, `model.py:528–533`. This covers the local and the peer case, since `res["node"]` is set at `:529`.
- `delegate_existing` (`:535`) writes its own result.
- `ELL = "…"` (`:9`).

### The comparison (verified, test `:140–178`)

- A model value `…` returns immediately, so any array matches.
- A key the model has but the product lacks is reported as `missing`.
- A key the product has but the model lacks is reported as `not in the contract`, unless the model object is open.

So option (a) keeps checking both directions: `launches` must be present on new-run results and absent elsewhere.

### The fixture's reader (verified)

The fixture is read only by `collaboration-contract-stories.e2e.test.ts:44`. The many "collaboration-model-contract" mentions in other tests name a ticket, not this fixture.

| UC ID | UC Status | Design Alignment | Trigger / Evidence | Spines Coherent | Review Status | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| UC-001 (the gated stories pass) | Changed | Pass | Pass (E3 / SD-01: the only difference, 11 steps) | Pass | Confirmed | None |
| UC-002 (new delegation returns `launches`) | Passing through | Pass | Pass (E1; product lines above) | Pass | Confirmed | None |

## Supplemental Artifact Coherence Verdict

| Artifact | Purpose/Scope | Linked | Complete | Consistent | Status/Approval | Required Action |
| --- | --- | --- | --- | --- | --- | --- |
| `evidence/SD-01-base-all-differences.log` | Pass | Pass (E3) | Pass (all 50 steps with CONTINUE; per-section counts) | Pass | Pass | None |
| `evidence/SD-02-model-prototype.log` | Pass | Pass (E5) | Pass | Pass, reproduced (below) | Pass | None |

**My reproduction of SD-02:**
- `export_contract_states.py … --check` on the committed fixture and the unmodified model reports "matches the model" (exit 0).
- With the one line added, the regenerated fixture differs only by 13 `"launches": "…"` lines, plus the commas that JSON then needs on the line before.
- With `launches` removed, the two fixtures are structurally equal.
- The changed states are S1, S5, S6, S13, S15, S17, S20, S25, U3, U5, U8, O5 and O8.
- The gitleaks-pinned value `upscaler_55b2` stays.

## Task Design Health Assessment Verdict

| Assessment Area | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Assessment present | Pass | design-spec | None |
| Root cause explicit | Pass | A deliberate product change (ad23a1cde5) did not update the test oracle | None |
| Decision explicit | Pass | DEC-002 (a), DEC-003 (`…`) | None |
| Decision supported | Pass | E1–E7, reproduced | None |

## Data Contract Verdict

`Pass`.
- The product's result contract owns the shape and is unchanged.
- The model restates it as the oracle: the key is present on new-run results, and the value is a wildcard.
- DEC-003 holds. The values belong to the launch, not the contract; the unit tests pin them (`task-delegation.test.ts:185`, `:195`); and the model already treats a run's runtime and model this way.

## Persisted-Data Transition Verdict

`N/A`.

## Spine Inventory Verdict

| Spine ID | Readable | Narrative | Facade vs Owner | Naming | One Owner Per Node | Off-Spine Off Main | Secondary Attached | Verdict |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `model.py` (authority) → `export_contract_states.py` → `contract-states.json` → the stories test → compare with the built server's `delegate_task` result | Pass | Pass | N/A | Pass | Pass | Pass | N/A | Pass |

## Boundary Encapsulation Verdict

`Pass`. Production is untouched. The test's comparison rules and `KNOWN_DIFFERENCES` are untouched.

## Existing Capability / Subsystem Reuse Verdict

`Pass`. The existing generator and its `--check` are reused, and the model is kept current as in autobyteus-492 and -587 (E6, verified in `git log` of `model.py`).

## Ownership Overlap Verdict

| Item | Owners | Design's Verdict | Holds Against The Code? | Problem It Causes, If Any |
| --- | --- | --- | --- | --- |
| The new-delegation result shape | Product contract; the model restates it as the oracle (461 DS-10) | Same | Pass | None |
| The expected states | The model; the fixture is generated | Same | Pass | None |
| The model's other generated outputs: the contract's §5.1–§5.3 and `collaboration-walkthrough.md` (`walkthrough.py`) | The model | Not mentioned | See AR-001 | Writing only |

**DEC-002 (a) holds.**
- Option (b) would stop the test checking presence and absence of `launches`.
- Option (a) changes no product, contract text or test code.

## Dependency Graph Verdict

`Pass`.
- No source import changes.
- The only dependency touched is the generation chain model → exporter → fixture. Its direction is unchanged, and its `--check` guards it.
- Rule 12 is not triggered, because no gate input changes.

## Interface Boundary Verdict

`Pass`. The comparison's wildcard and its missing-key rules are used as designed.

## Subsystem / Capability-Area Allocation Verdict

`N/A`.

## Reusable Owned Structures Verdict

`Pass`. `ELL` is reused.

## Shared Structure Tightness Verdict

`Pass`.

## File Responsibility Mapping Verdict

| File | Singular | Matches Owner | Re-tightened | Verdict | Notes |
| --- | --- | --- | --- | --- | --- |
| `M/model.py` (one line, with its comment naming ad23a1cde5) | Pass | Pass | Pass | Pass | |
| `S/tests/fixtures/collaboration-contract/contract-states.json` (generated) | Pass | Pass | N/A | Pass | |

## Subsystem / Folder / File Placement Verdict

`N/A`.

## Removal / Decommission Completeness Verdict

`Pass` (Round 2, SR-003).

**My Round 1 miss.** Round 1 said "no dead code in the touched function". Like SR-002, I had checked the function, not the module. Implementation caught the dead code (DI-001).

**Whole-module check, Round 2.** I parsed `model.py`, `stories.py` and `walkthrough.py` with Python's `ast` module. I counted every top-level definition, class method, module variable and import against every name and attribute reference in the three files and in `export_contract_states.py`. None of them uses `getattr`, `__dict__` or `globals()`. The unused items are exactly E9's seven:
- `model.py:7`: `json`;
- `World.agent_dir` (`:62`), `agents_of` (`:114`), `run_by_key` (`:156`) and `handoff_rules` (`:425–427`);
- `stories.py:3`: `Refused` and `addr_of_def`.

`walkthrough.py` has none.

**Equality proof reproduced** (scratch copies, removed):
- I took the model with the `launches` line, then removed the seven, cutting the methods by their AST line spans.
- The `export_contract_states.py` output is byte-identical: 843,603 bytes.
- The `walkthrough.py` in-memory render (`render_index()` and `render()`) is byte-identical: 213,923 bytes, including 13 `launches` lines.
- Both files compile.
- No `--write` was run.

**DEC-005 holds:**
- The model folder is one module, so `stories.py`'s two imports belong to this ticket.
- The separate commit keeps the one-line `launches` change easy to review.
- Neither generator's output changes.

## Legacy / Backward-Compatibility Verdict

`Pass`. No known-difference workaround is added.

## Change / Refactor Safety Verdict

| Area | Realistic | Temporary Seams | Cleanup | Verdict |
| --- | --- | --- | --- | --- |
| Model line → regenerate → `--check` → build the server → one gated run (`--maxWorkers=1`, about 20 min) → typecheck | Pass | Pass (none) | Pass | Pass |

## Example Adequacy Verdict

`Pass`. The exact line and commands are given, with the expected diff.

## Design Walk Verdict

`Pass`. My walk:
- **New-run delegations:** the 11 compared steps, local and peer. The model has `launches: …`, and the product returns an array, so they match.
- **Existing-run delegations, messages and refusals:** the model has no `launches`, and the product returns none, so they match. SD-01 shows no such difference.
- **O5 and O8:** driven, not compared.
- **A future product regression that drops `launches`:** reported as `missing`.

## Material Premise Validation

None.

## Unresolved Approved-Behavior Or Current-State Gaps

None.

## Review Decision

`Pass` (ARCH-REV-002, SR-003).

## Findings

### AR-001 — Low (writing): the model's other generated outputs are not mentioned — Resolved in Round 2

SR-003 names `walkthrough.py`, compares its in-memory render, and says "never run `walkthrough.py --write`" (design-spec §2b; AC-003).


- **Protects:** REQ-004 (no contract-text change) and AC-003 (the diff is only the model line and the fixture).
- **What is missing.** The model has a second generator. `M/walkthrough.py --write FILE` rewrites the generated part of `target-collaboration-contract.md` (§5.1–§5.3) and `collaboration-walkthrough.md`. `--check` compares them with the model.
- **Current state.** On the base, `python3 -I walkthrough.py --check ../../target-collaboration-contract.md` already exits 1 ("MISMATCH: the contract's §5.1 … §5.3 differ from the model"; "MISMATCH: collaboration-walkthrough.md differs from the model"). The reason is E6's precedent: 492 and 587 changed the model and left the text as 461's record. No tool outside `tickets/` runs it.
- **Why it matters.** The design's decision, leaving the contract text as 461's record, is right and covers this. But neither the design nor the guidance says that `walkthrough.py` exists, that its check already fails, or that this ticket must not run `--write`. An implementer or code reviewer who finds the second generator could "fix" the mismatch by regenerating the archived contract text, which is out of scope (REQ-004).
- **Proportionate response, in passing:** the implementation handoff states that `walkthrough.py --check` fails at the base, why it fails, and that it is not run with `--write`. No design change and no re-review are needed.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Use Cases And Behavior Basis | 10 | — |
| 2 | Data Contract And Persisted Data | 10 | — |
| 3 | Data-Flow Spines | 10 | — |
| 4 | Boundary Encapsulation | 10 | — |
| 5 | Ownership Overlap And Reuse | 10 | — (AR-001 resolved) |
| 6 | Dependency Graph | 10 | — |
| 7 | Interface Boundaries | 10 | — |
| 8 | Shared Structures | 10 | — |
| 9 | Owner-To-File Mapping | 10 | — |
| 10 | Removal And Legacy | 10 | — |
| 11 | Design Walk | 10 | — |

Overall: **10.0 / 10** (11 applicable categories). Round 1 was 9.95 (AR-001).

## Classification

N/A (Pass).

## Recommended Recipient

`/implementation_engineer`, continuing with the `launches` commit, then the separate dead-code commit (2b), then an independent code review before merge. An informational note goes to `/solution_designer`.

## Residual Risks

- None material.
- The archived contract text and walkthrough stay stale against the model, as they have been since 492 and 587. That is the project's recorded practice (E6), not this ticket's to change.

## Latest Authoritative Result

- Review Decision: `Pass` (ARCH-REV-002, SR-003)
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10 (AR-001 resolved)
- Notes:
  - DEC-002 (a) holds: the product returns `launches` on every local and peer new run, and the wildcard keeps checking presence and absence.
  - DEC-003 holds.
  - SD-02 is reproduced: 13 `launches` lines and nothing else.
  - DEC-005 holds: exactly the seven dead items, removed in their own commit, with both generators' output byte-identical (reproduced).
