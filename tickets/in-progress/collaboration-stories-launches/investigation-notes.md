# Investigation Notes · autobyteus-119 (part of Task 98) · collaboration-stories-launches

## Investigation Meta

- Date: 2026-12-15 UTC. Investigator: Solution Designer.
- Worktree `/home/autobyteus/workspace/.codex/worktrees/collaboration-stories-launches`, branch `codex/collaboration-stories-launches`, created right after `git fetch origin personal` from origin/personal `7fa69d388fd3cdbe894ec5790d7ec017acac0139` (includes Round 21, autobyteus-118).
- S = `autobyteus-server-ts`. M = `tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model` (the contract's executable model).
- Authorities read: solution-designer SKILL.md, requirements-engineering.md, design-principles.md, repository `DESIGN.md` (this conversation, same day), finding-the-cause.md, ticket-scope.md.

## Initial Request And Clarifications

- Origin: Round 21's urgent FU-001 (code reviewer CRR-002), sent to the Project Task Manager 2026-12-15; it became **autobyteus-119** (part of 98, IN_PROGRESS), to be done before the next dependency round, under the user's rule "if there's a bug of course we fix it". My run cannot read part Tasks; the text is as the Project Task Manager pasted it.
- **DIRECTION, as saved:** bring the stories in line with the `launches` field; decide with the evidence between (a) the contract, its model and contract-states.json say what a new delegation returns now, and (b) a recorded known difference (KNOWN_DIFFERENCES, test :209 on). The code change by ad23a1cde5 was on purpose; removing it from the code is a product change for the user. If the contract text or model must change and its owner is the user, or a rule file is touched, bring the exact wording to the user first (the contract, `target-collaboration-contract.md` rev. 8, is a ticket document, not a rule file). After the fix the gated test must run past S1 and U3; report every further difference with its cause (a product defect gets its own Task; test-only drift is fixed or recorded here).
- **CONSTRAINTS, as saved:** standing rules for 98 (architecture and code review, finalization without asking, no release); re-fetch before the merge and tell the Project Task Manager the merge commit; no rule-file change without the user's yes on exact wording; no publish, version or tag; no node touched, nothing against the user's node or real data (the test starts its own nodes on scratch data); bounded testing (`--maxWorkers=1`), no wait loops; no pausing without the founder's permission; do not disturb `codex/user-file-stale-etag` or its worktree.
- **DONE WHEN, as saved:** (1) the (a)/(b) decision made with evidence and recorded, the fixture, model or test changed accordingly; (2) the gated command on a built server shows §5.1–§5.3 passing with no unexpected difference (or each remaining difference reported with cause and own Task, or recorded as a known difference with a reason); (3) production code unchanged unless a defect is shown (then its own Task); typecheck at baseline, affected suites pass; (4) merged, cleaned up, follow-ups recorded, the Project Task Manager told the merge commit.

## Source Log And Findings

| ID | Finding | How established |
| --- | --- | --- |
| E1 | ad23a1cde5 (2026-12-12, by the user, "Validate and apply explicit runtime choices before delegation, expose launches and team details", 64 files) added `launches` to a successful new delegation's result: `S/src/agent-team-execution/task-delegation/task-delegation-result-contract.ts` (`launches: LaunchesSchema.optional()` in both success shapes; doc: "`launches` is present for new runs only"). Each entry: `{ name, runtime, model, chosen_by }`. | Read, `git show` |
| E2 | The acceptance test `S/tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts` compares every step with `S/tests/fixtures/collaboration-contract/contract-states.json`, which `S/tests/fixtures/collaboration-contract/export_contract_states.py` generates from M ("the contract's executable model is the authority"). It stops at the first unexpected difference unless `CONTRACT_STORIES_CONTINUE=1` (:203). A model value `…` matches anything (:141); a key the model has but the product omits is a difference. | Read |
| E3 | **Reproduced on the base, all steps** (evidence/SD-01-base-all-differences.log): built server (`pnpm build`), gated command with `CONTRACT_STORIES_CONTINUE=1`, `--maxWorkers=1`, 1,289 s. The **only** unexpected difference in all 50 steps is `result[0].launches: not in the contract`, on the 11 steps that start a new run: §5.1 S1, S5, S6, S13, S15, S17, S20, S25; §5.2 U3, U5, U8. §5.3: 0. Every other step matches (674 + 109 known differences matched by the existing KNOWN_DIFFERENCES with their reasons). So S2–S27 and U4–U11, unchecked while the gate stopped at S1/U3, show no further drift and no product defect. | Reproduced |
| E4 | The model writes a new-run delegation's result in one place (M/`model.py:528–533`); a delegation to an existing run (`delegate_existing`, :535) is a different result, for which the product returns no `launches` (E1). | Read |
| E5 | **Prototype of option (a)** (evidence/SD-02-model-prototype.log; scratch copy, not committed): adding `res["launches"] = ELL` at M/`model.py:533` and regenerating with `export_contract_states.py` changes exactly the expected results of S1, S5, S6, S13, S15, S17, S20, S25, U3, U5, U8 (the 11 of E3) and §5.3 O5, O8, which the test drives but does not compare with the model (`compareModel: false` since autobyteus-685 B-4). First, the committed fixture equals the unmodified model's export (byte-identical). | Measured |
| E6 | **Precedent for (a):** the model in the 461 archive and the fixture have been kept current by later tickets: 033e5dc227 (autobyteus-587, by the user: "The 461 collaboration model now states autobyteus-565's counterpart …, autobyteus-22's copiedFrom …; contract-states.json is regenerated"), 71be9e9e8e (587), 5f89ecbdf5 and ec66ee7d01 (autobyteus-492). The contract text `target-collaboration-contract.md` was last changed at the 461 archive (5a46581b3f); later tickets left it as the record of 461 and updated the model only (for example it still says a saved Task to a peer is refused, which 587 DEC-009 changed and the model states, M/`model.py:30`). | `git log` |
| E7 | The existing KNOWN_DIFFERENCES record product fields the contract's examples omit with a reason (for example `launchSource`, test :238). Option (b) would add one more and leave the model unaware that new delegations return `launches`. | Read |
| E9 | **Dead code in the touched model module** (found by implementation, DI-001, evidence/IMP-01-oracle.log, IMP-02-refs.log; confirmed by the Solution Designer with grep): `model.py:7` imports `json` and never uses it (`walkthrough.py` imports its own); `World.agent_dir` (:62), `agents_of` (:114), `run_by_key` (:156) and `handoff_rules` (:425–427) are defined and never called (the `get_handoff_rules()` hits in `stories.py` and the fixture are prose in step descriptions); `stories.py:3` imports `Refused` and `addr_of_def` and uses neither. Removing them leaves the generated fixture and `walkthrough.py`'s rendered text byte-identical, at the base and after the `launches` line (IMP-01). | Read, grep, Measured (IMP-01) |
| E8 | The secret-scan rule for the fixture pins one value (`.gitleaks.toml:86–88`, `^upscaler_55b2$`), not the file; regenerating keeps that value. | Read |

## Persisted Data And State Facts

None (test oracle and fixture only).

## Supplemental Artifact Inventory

| Artifact | Purpose | Status |
| --- | --- | --- |
| `evidence/SD-01-base-all-differences.log` | Every unexpected difference on the base, all steps | Evidence |
| `evidence/SD-02-model-prototype.log` | The model change and the states it changes | Evidence |

## Assumptions, Unknowns And Risks

- None. The full run shows the one difference; the prototype shows the exact change.

## Requirement Implications

- No product defect (E3). The fix is in the test oracle: the model and its generated fixture.

## Notes For Architecture Design

- One model line, a regenerated fixture, no test-code or production change.
