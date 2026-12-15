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
- [Approved requirements](requirements-doc.md) SR-001 and [design](design-spec.md) SR-002 at `f07200bf8e`, revised by **SR-003** at `a7d8ce5dc8` (REQ-005, DEC-005, AC-003). [Investigation](investigation-notes.md) E1–E9, [history](solution-revision-record.md), [solution handoff](solution-handoff.md) at `0bf70566cf`, [SD-01](evidence/SD-01-base-all-differences.log) and [SD-02](evidence/SD-02-model-prototype.log).
- [Architecture report](design-review-report.md) and [revision record](architecture-review-revision-record.md). ARCH-REV-001 at `bfe50f5ed9` passed (9.95, AR-001 Low). ARCH-REV-002 at `24a0c496c6` passed (10.0, AR-001 resolved).

## Current implementation summary

Rework [IR-002](implementation-revision-record.md) after DI-001. SR-001/002/003 and ARCH-REV-001/002. CRR, API-REV and DR: N/A. Plans `e04a1fad8e` and `1f33dfb9a4`. Two implementation commits:

1. `04f3ea3660`: added the single approved expectation to World._delegate. Regenerated the fixture, preserving the existing comparison logic and the list of known differences.
2. `91cc05c2c1`: removed seven unused items in the same model module. No generated output changed in this commit.

## Routing classification

**task_size: Small; architectural_risk: Low — confirmed** (design § Task Size And Architectural Risk). Test model and generated expectations only. No product interface, data, runtime or deployment change. Lightweight self-review complete. DI-001 resolved; no new escalation or material uncertainty. **Independent Code Review** required under DEC-004 even for Small/Low, then API/E2E validation.

## Reviewed behavior implementation trace

| Use case | Actual path and result | Evidence |
| --- | --- | --- |
| UC-001 · REQ-001–003 | M/model.py:527 adds `res["launches"] = ELL` to the result after optional task_id. export_contract_states.py serializes the states. collaboration-contract-stories.e2e.test.ts:44 reads the fixture; :140–178 checks key presence before matching any value. S1, S5, S6, S13, S15, S17, S20, S25, U3, U5 and U8 now expect the key. §5.3 O5/O8 do too but the test drives that story without model comparison. AC-002 is pending API/E2E. | SD-01, IMP-03–07 |
| UC-002 · REQ-001/004 | Product unchanged: task-delegation.ts:203 (peer), :320 (local) → task-delegation-tool-serialization.ts:35. New results include launches. M/model.py:530,554 keeps delegate_existing independent. S12/U11 still omit the key. No changes to refusals, headers, disk or trees. The unit test covers launch contents separately. | E1, IMP-06, IMP-08 |
| Both · REQ-005 | M/model.py and M/stories.py cleanup → exporter and in-memory walkthrough each unchanged from the launches commit. | IMP-01/02, IMP-04–06 |

Scope Guardrail: **Yes**. Outside this ticket's records, the complete delta is M/model.py, M/stories.py and S/tests/fixtures/collaboration-contract/contract-states.json (+29/−21). No production code, test harness, KNOWN_DIFFERENCES, archived text, rules, gates or exporter changed.

## Design health and removal check

- **No Refactor Needed** in the product. Local test-oracle drift after ad23a1cde5. The existing model owns the expected results; the change neither suppresses a difference nor duplicates launch selection logic. No compatibility branch, new shared structure or legacy path. Persisted state: **Not Affected**. Both Python files and the generated JSON are test evidence, not production implementation files.
- **DI-001 resolved.** Principle 17 applies to the whole module. Removed the unused json import and World.agent_dir, agents_of, run_by_key and handoff_rules in model.py; dropped only Refused and addr_of_def from stories.py's import. E9 and IMP-02 cover callers. IMP-06 checks the final AST, compiles both snapshots, verifies the exact approved edits and compares outputs. No unused candidates remain in this check. [FU-001](follow-ups.md) was absorbed by SR-003: no new task needed. No deviations.
- **AR-001 resolved.** See the plan above. The archived text remains 461's record. We compared the two raw Python return values separately, without joining them or adding print delimiters: render_index() 4,187 bytes and render() 209,729 bytes, identical across the two commits. No walkthrough --write.

## Checks run

I = Linux aarch64, Node 22.23.5, Python 3.13.18, pnpm 10.28.2, clean environment, scratch HOME and TMPDIR, offline Corepack, private loopback. Full logs in `/tmp/imp-119-UUt01D`. Heavy checks serialized. No user node, user data or real provider used. IMP-01/02 committed at `89446a8f24`, IMP-03–12 at `6709b7f14e`.

| ID | Command / steps | Commit | Env | Exercises | Criteria | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Compare base with SD-01, inspect AST, in scratch export base and SD-02 each with and without unused model items; compare JSON bytes and in-memory walkthrough.render_index()/render() | e04a1fad8e | I | All 50 states and both generators | AC-001, DI-001 | Pass (diagnostic) | [Outputs](evidence/IMP-01-oracle.log) | 11 missing keys reproduced from SD-01, 13 additions in scratch; both pairs byte-identical across cleanup |
| IMP-02 | git grep import sites, member references and dynamic dispatch across tracked code and probes | e04a1fad8e | I | Model reachability | DI-001 | Pass (diagnostic) | [References](evidence/IMP-02-refs.log) | No member reference (grep exit 1) |
| IMP-03 | Apply model line, python3 -I export_contract_states.py M fixture --check, regenerate, --check (full paths in log) | 1f33dfb9a4 + edits committed as 04f3ea3660 | I | Stale fixture control and generation | AC-001 | Pass | [Regeneration](evidence/IMP-03-generate.log) | stale exit 1, regenerated exit 0 |
| IMP-04 | python3 -I export_contract_states.py M fixture --check | 91cc05c2c1 | I | Final model vs committed JSON | AC-001/003 | Pass | [Check](evidence/IMP-04-check.log) | matches the model |
| IMP-05 | python3 -I export_contract_states.py M scratch/after-cleanup.json | 91cc05c2c1 | I | Final independent export | AC-003 | Pass | [Export](evidence/IMP-05-export.log) | written; see IMP-06 |
| IMP-06 | Compare git snapshots with design §§1–2b, scratch export, exact JSON and byte deltas, compile and AST checks, render each snapshot in an isolated Python process | 91cc05c2c1 | I | Both generators, 50 states, exclusions | AC-001/003 | Pass | [Proof](evidence/IMP-06-proof.log) | 13 keys with required commas only; 843,603 bytes; both renders identical |
| IMP-07 | pnpm -C autobyteus-server-ts build | 91cc05c2c1 | I | Worktree dist/app.js for the stories | AC-002 prerequisite | Pass | [Build](evidence/IMP-07-build.log) | Sanitized built-module/bootstrap smoke passed without DATABASE_URL. |
| IMP-08 | pnpm -C autobyteus-server-ts exec vitest run tests/unit/agent-collaboration/delegation/task-delegation.test.ts --no-watch --maxWorkers=1 --reporter=verbose | 91cc05c2c1 | I | Local, peer, existing-run, refusal and launch value checks | UC-002, AC-003 | Pass | [Cases](evidence/IMP-08-delegation.excerpt.log) | 36 passed |
| IMP-09 | pnpm check:module-cycles --ticket | 91cc05c2c1 | I | Committed folder graph | AC-003 | Pass | [Graph](evidence/IMP-09-cycles.log) | 0 new, 0 removed, no review finding |
| IMP-10 | pnpm -C autobyteus-server-ts typecheck | 91cc05c2c1 | I | Server and tests | AC-003 | Pass | [Server](evidence/IMP-10-server.log) | production 0; tests 848 in 275 files, baseline |
| IMP-11 | pnpm -C autobyteus-web typecheck | 91cc05c2c1 | I | Web prerequisite | Environment | Fail (setup only) | [Cache](evidence/IMP-11-web.log) | Corepack could not fetch pnpm-10.28.1.tgz; compiler not started |
| IMP-11b | pnpm -C autobyteus-web typecheck after scratch cache correction | 91cc05c2c1 | I | Web and cross-package imports | AC-003 | Pass | [Web](evidence/IMP-11b-web.log) | production 0; tests 85 in 35 files, baseline |
| IMP-12a | pnpm check:test-catalog | 91cc05c2c1 | I | Test map | AC-003 | Pass | [Catalog](evidence/IMP-12a-catalog.log) | 3637 test files in 65 groups |
| IMP-12b | python3 scripts/check_licensing.py | 91cc05c2c1 | I | Licensing | AC-003 | Pass | [Licenses](evidence/IMP-12b-license.log) | Licensing is consistent. |
| IMP-12c | python3 scripts/check_repository_artifact_hygiene.py | 91cc05c2c1 | I | Tracked files | AC-003 | Pass | [Artifacts](evidence/IMP-12c-hygiene.log) | Repository artifact hygiene check passed. |
| IMP-13 | bash scripts/check_secrets.sh 7fa69d388f..HEAD | 6709b7f14e | I | Ticket through IMP-12 | Hygiene | Pass | [Secrets](evidence/IMP-13-secret.log) | 11 commits, no secrets found |

IMP-11: the scratch Corepack cache initially held only the root package's pnpm 10.28.2. The nested invocation from autobyteus-web/package.json:4 needs pnpm 10.28.1. Copied that version from the local Corepack cache into the scratch cache, confirmed offline pnpm --version in autobyteus-web was 10.28.1, then resumed at IMP-11b without a repo, dependency or network setting change.

IMP-09: ticket mode, target origin/personal and merge base `7fa69d388f`, candidate `91cc05c2c1`. Totals remain 86/224/258. No new or removed pairs and no warning to dispose. No base merge. Node's SQLite warning and Nuxt's duplicate-import warnings do not affect these checks.

## Frontend rendered-result check

Not Applicable: test data only. No frontend or interaction change.

## Downstream coverage and limits

**AC-002 remains for API/E2E after independent code review.** IMP-07 built this worktree's server; reuse that build while its inputs are unchanged. Implementation did not run the gated E2E or the web guards. The base failure was reproduced by the designer (SD-01); do not repeat it or set CONTRACT_STORIES_CONTINUE. Run once from the worktree root with the pinned pnpm available on PATH even under a fresh HOME, a fresh scratch TMPDIR and an empty scratch evidence directory:

```bash
scratch="$(cd "$(mktemp -d)" && pwd -P)"
evidence="$scratch/evidence"
mkdir "$scratch/home" "$scratch/tmp" "$evidence"
env -i PATH="$PATH" HOME="$scratch/home" TMPDIR="$scratch/tmp" \
  RUN_AGY_FAILURE_E2E=1 CONTRACT_STORIES_EVIDENCE_DIR="$evidence" \
  ANTIGRAVITY_CLI_COMMAND="$PWD/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs" \
  pnpm -C autobyteus-server-ts exec vitest run \
  tests/e2e/projects/collaboration/collaboration-contract-stories.e2e.test.ts --no-watch --maxWorkers=1
```

Require 3 passes, no failures or skips. Check all 28/12/10 report entries and zero unexpected differences. Record a summary by section, not bulk IDs or raw bindings. Test-owned scratch nodes only. No contract-text edits. Re-fetch before merge and report the merge SHA via Solution Designer to the Project Task Manager. No release, publish, version or tag. Do not disturb the parked stale-ETag branch/worktree or commit either untracked SDK dist/ folder.
