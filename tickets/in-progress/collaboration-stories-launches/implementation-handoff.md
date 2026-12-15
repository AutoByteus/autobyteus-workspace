# Implementation handoff · autobyteus-119 · collaboration-stories-launches

## Test Impact Plan

Before edits, 2026-12-15 at `bfe50f5ed9` (only ticket records since base `7fa69d388f`). S = autobyteus-server-ts; M = tickets/done/delegated-copies-outlive-delegator-461/evidence/collaboration-model. Read the repo DESIGN.md, TESTING.md, AGENTS.md, S/AGENTS.md and TEST-CATALOG.md (unchanged since Round 21). Inspected the model, both generators, the test's gate, comparison and evidence collection, the result contract, serialization and consumers. Used `pnpm test-catalog:files collaboration projects others` and searched across layers including gated cases for the fixture, model, exporter, delegation results and launches.

- **collaboration · UC-001/002 · AC-001:** update only the new-run expectation in M/model.py and regenerate S/tests/fixtures/collaboration-contract/contract-states.json per SR-002. Keep the exporter, validate its --check, and compare all states structurally with base. Reuse SD-01 as the base reproduction: 11 unexpected result[0].launches fields, no other mismatch. First confirm those steps lack the key in the old oracle. Expect only those 11 plus O5 and O8 to change, for results[0] only, with the exact ellipsis wildcard. Verify the pinned fixture value remains. No change to existing assignments, refusals, headers, disk or trees.
- **collaboration · UC-001 · AC-002:** keep S/tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts, the only fixture reader. Build the server on this branch. API/E2E owns the single gated run on that build, one worker, clean scratch environment and scripted AGY CLI, no continue mode. Require 3 passes and zero unexpected differences; §5.1 and §5.2 compare, §5.3 drives steps without model comparison. Summaries only, not raw bindings or IDs.
- **collaboration · UC-002 · AC-001/003:** keep S/tests/unit/agent-collaboration/delegation/task-delegation.test.ts. Run it for the value-level guarantee (especially :185 and :195), local and peer launches and refusals. The stories must check key presence, not pin the launch-specific values. No new test or KNOWN_DIFFERENCES entry. Other collaboration cases, including delegation-runtime-choice and collaboration-model-contract, neither read this fixture nor import the model.
- **projects and other features:** task-existing-copy-assignment independently asserts launch keys. Peer/runtime, routing, tool-card and application cases use separate inputs. No change to producers, contracts, fixtures they read, tool registrations, requests, persisted state, UI, live runtimes, provider or migration behavior. Keep unchanged; no broad suites.
- **others · AC-003:** inspect whole-file references and generator consumers. Verify exact scope against base. On the committed change check module cycles in ticket mode, server and web typechecks, catalog, licensing, artifact hygiene and secret scan. No gate inputs, cross-package imports, package contracts, GraphQL operations or tracked generated web files changed; no fresh-clone or release build. API/E2E owns web guards. Scratch paths only. One heavy job at a time; --maxWorkers=1.
- **AR-001 (Low), addressed:** the other generator, M/walkthrough.py, writes the generated part of target-collaboration-contract.md §5.1–§5.3 and collaboration-walkthrough.md. Its --check **already exits 1 on the base** (ARCH-REV-001, E6): 492 and 587 updated the model and left those two documents as 461's record. This is not a new regression. **Do not run walkthrough.py --write.** The archived text is out of scope (REQ-004).

### IR-002 impact update · SR-003

Before branch edits, at `24a0c496c6`. Only ticket records changed since IMP-01/02. Keep those diagnostics and the plan above. SR-003 resolves DI-001 and absorbs this ticket's FU-001: model.py, stories.py and walkthrough.py are one test module. Remove the seven unused items in a separate commit after the launches change. For REQ-005/AC-003, compare the export bytes and both in-memory renders across those two commits, check the final exporter against the fixture, compile the Python modules and verify no other changes. The two unused stories.py imports have no readers, and neither generator needs them. Run the server build and implementation checks once on the final candidate. Reserve AC-002 for API/E2E after independent code review.

## Upstream artifact package

- Worktree `/home/autobyteus/workspace/.codex/worktrees/collaboration-stories-launches`, branch `codex/collaboration-stories-launches`, base origin/personal `7fa69d388f`. Ticket: `tickets/in-progress/collaboration-stories-launches`.
- At `f07200bf8e`: [approved requirements](requirements-doc.md) SR-001, [design](design-spec.md) SR-002, [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [handoff](solution-handoff.md), [SD-01](evidence/SD-01-base-all-differences.log) and [SD-02](evidence/SD-02-model-prototype.log).
- At `bfe50f5ed9`: [architecture report](design-review-report.md) and [revision record](architecture-review-revision-record.md), ARCH-REV-001 Pass 9.95. AR-001 (Low) addressed in the plan above.

## Current implementation summary

Initial [IR-001](implementation-revision-record.md). Related SR-001/002 and ARCH-REV-001; CRR, API-REV, DR: N/A. Test Impact Plan `e04a1fad8e`. **Design Impact DI-001** identified in the whole-file check before source edits. Only ticket records committed. The proposed change and the removal control were exercised in scratch, not applied to the worktree.

## Routing classification

**task_size: Small; architectural_risk: Low — confirmed** (design § Task Size And Architectural Risk). Test oracle and generated content only; no runtime, public contract or persistence change. **Solution Designer** for DI-001 before continuing. Independent code review under DEC-004 still required after implementation.

## Design health and removal check

- Local test-oracle drift after ad23a1cde5; no production refactor needed. The existing model owns the expected results. A separate KNOWN_DIFFERENCES entry would mask the missing key. No compatibility branch or duplicate owner proposed. Persisted state: **Not Affected**. No UI change; frontend rendered-result check: **Not Applicable**. These are test evidence files, not production implementation files.
- **DI-001 · Principle 17 versus exact Change Scope.** SR-002 specifies one addition and nothing else in M/model.py. REQ-004/AC-003 permit only the model line and regenerated JSON outside the current ticket. The removal check in the design covers just the function, but Principle 17 requires the entire touched file. M/model.py also has an unused `json` import (:7) and four unused World methods: `agent_dir` (:62), `agents_of` (:114), `run_by_key` (:156), `handoff_rules` (:425–427). No member references, reflective dispatch, public package entry point or other consumer found. The `get_handoff_rules()` strings in stories.py are prose; the operations there send messages instead.
- IMP-01 compares both generators with and without those five items, at base and with the launch change: identical within each pair. The scratch launch change is exactly SD-02. **Request**: reconcile the one-line-only constraint with Principle 17. Suggested separate removal commit in M/model.py, retaining the exact 13-state fixture diff and proving that cleanup alone changes neither generated output. No change to the executable test, production, contract text or rules. Separate, untouched stories.py imports are [FU-001](follow-ups.md), not part of this proposal.
- Scope Guardrail respected: **Yes**. No unauthorized cleanup. The implementation and approvals are not complete for this conflict.

## Reviewed behavior implementation trace

| Use case | Path and current outcome | Evidence |
| --- | --- | --- |
| UC-001 · REQ-001–003 | M/World._delegate → export_contract_states.py → contract-states.json → collaboration-contract-stories.e2e.test.ts:44,140–178,292–308. In scratch only, add launches = ELL to the result after optional task_id. The key must exist and its value is unrestricted. 13 additions, 11 compared plus O5/O8 driven only. The gated test has not run on a fixed branch. | SD-01, IMP-01 |
| UC-002 · REQ-001/004 | task-delegation.ts:203 (peer), :320 (local) → task-delegation-tool-serialization.ts:35. New results include launches; delegate_existing is a separate model path. No product, test code, refusal or existing-run expectation changed. | E1, IMP-01 |

## Checks run

I = Linux aarch64, Node 22.23.5, Python 3.13.18, clean environment, scratch HOME and TMPDIR, private loopback. Full scratch records: `/tmp/imp-119-UUt01D`.

| ID | Command / steps | Commit | Env | Exercises | Criteria | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Compare base with SD-01, inspect AST, in scratch export base and SD-02 each with and without unused model items; compare JSON bytes and in-memory walkthrough.render_index()/render() | e04a1fad8e | I | All 50 states and both generators | AC-001, DI-001 | Pass (diagnostic) | [Outputs](evidence/IMP-01-oracle.log) | 11 missing keys reproduced from SD-01, 13 additions in scratch; both pairs byte-identical across cleanup |
| IMP-02 | git grep import sites, member references and dynamic dispatch across tracked code and probes | e04a1fad8e | I | Model reachability | DI-001 | Pass (diagnostic) | [References](evidence/IMP-02-refs.log) | No member reference (grep exit 1) |

No base merge. No branch fixture, build, typecheck or case result claimed yet. After the scope decision: apply the approved change, validate the fixture and scope, build from the branch and complete the plan above. API/E2E owns the AC-002 gated run after independent code review. No user nodes or real data; no release, publish, version or tag. Do not disturb the parked stale-ETag branch/worktree or commit the two untracked SDK dist/ folders.
