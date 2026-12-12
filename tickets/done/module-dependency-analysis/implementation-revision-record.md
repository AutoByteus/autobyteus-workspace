# Implementation Revision Record

The current code and `implementation-handoff.md` remain authoritative. This record locates and explains each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, ARCH-REV-002 Pass on SR-009 (`design-review-report.md`, round 2); first implementation round | N/A | `Initial Baseline` | `SR-009`, `ARCH-REV-002`; `CRR-*`, `API-REV-*`, `DR-*`: N/A | The module-cycles gate and Round 1 are implemented as two separate commits; checker tests, pin reconciliation, Round 1 delta, emit parity, both typechecks and the suites below pass; Code Review next |
| IR-002 | Code Reviewer, `code-review-report.md` (CRR-001, Fail 9.8, Full Review round 1) | CR-001 | `Local Fix` | `CRR-001`; `SR-009`, `ARCH-REV-002`; `API-REV-*`, `DR-*`: N/A | An alias outside the web scope now stops the check (exit 2) instead of leaving the graph; tests, pin reconciliation and real-command runs rerun; Code Review Targeted Delta next |

## Revision Entries

### IR-001 — The module-cycles gate (`pnpm check:module-cycles`) and Round 1 (execution-context type source)

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md` (ARCH-REV-002, Pass 10/10, "one cumulative implementation route"); implementation round 1 (initial).
- Triggering finding IDs: N/A (initial baseline; AR-001 was resolved upstream in SR-009).
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: product commits `1498f18f65` (gate) and `10898b3806` (Round 1) on `codex/module-dependency-analysis`, on top of the design head `f4c38da414`; ticket evidence and these two documents in the docs commit named in `implementation-handoff.md`.
- Related solution revision IDs: SR-009 (design head), SR-008 (stage-specific evidence), SR-007 (Round 1), SR-005/SR-003 (gate scope, pinned measurement)
- Related architecture-review revision IDs: ARCH-REV-002 (AR-001 resolved)
- Related code-review revision IDs: N/A
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: first implementation of the approved package; later feedback appends entries here instead of rewriting this one.
- Approved behavior or requirement IDs affected: UC-006, UC-007, UC-008 (the gate; DS-6a, DS-6b, DS-7, DS-8), UC-009 (Round 1; DS-9), UC-010, UC-011, UC-012 (preserved; DS-10–12). UC-001–005 are the pinned historical measurement and are untouched.
- Implementation delta:
  - **Gate, commit `1498f18f65`** (14 files, tooling only): root `package.json` gains one script line `check:module-cycles`; `scripts/module-cycles/` holds the six modules named by the design (`check`, `git-snapshot`, `source-index`, `imports`, `dependency-graph`, `compare`; 99–174 non-empty lines each), their Node built-in tests (89 tests) and `test-support.mjs` (temporary-repository and graph-builder helpers used by the tests).
  - **Round 1, commit `10898b3806`** (3 files, product): the module specifier of one `import type { ApplicationExecutionContext }` line in each of `agent-collaboration/execution/backends/configured-agent-execution-handle.ts:5`, `agent-tools/mcp/agent-tool-mcp-session.ts:3` and `services/published-artifacts/published-artifact-publisher.ts:1` changes from the `application-orchestration/domain/models.js` re-export to `@autobyteus/application-sdk-contracts`. The re-export at `application-orchestration/domain/models.ts:12` stays.
  - **Evidence and documents** (`evidence/IMP-*`, `evidence/reconcile-pin.mjs`, `evidence/emit-parity.mjs`, this record and the handoff): ticket folder only; no product or tooling file.
- Changed files or areas: see the delta; nothing else is touched (no TESTING.md, DESIGN.md, AGENTS.md, RELEASE.md, CI, hooks, lockfile or other product file).
- Local validation and result: see `implementation-handoff.md` Checks Run (IMP-01 to IMP-10). In short: 89 of 89 checker tests; the checker reconciles with the pinned measurement at `a8d348cd22` (595 pair identities, 8,164 folder edges, 85 cyclic-group views, 23 package directions, 8 computed sites, 4 asset references); Round 1 delta on `--base HEAD^` is server depth 1 79 to 77, overall 97 to 95, depths 2 and 3 unchanged, the two removed pairs named; reverting Round 1 in an isolated clone makes the gate exit 1 with the same two pairs and the design's witnesses; emitted JavaScript identical for the three files; both typechecks at baseline; guards, the whole server unit suite and integration as listed there.
- Next recipient or routing: Code Reviewer (Medium + High takes the source-review route); TESTING.md cheap-gates entry is left to API/E2E (design file table, own `docs(testing)` commit).
- Remaining limitations or risks: see `implementation-handoff.md` Known Risks. Highlights: a branch with several merge bases cannot use `--ticket` (refresh the base, then strict); server changes can produce many "new edge inside a cyclic group" findings; the checker's tests have no package script (their command is in each test file's header); the dirty-input refusal still treats an uncommitted asset-suffix file (for example a `.md` under a package) as an input.

### IR-002 — CR-001: an alias outside the web scope stops the check

- Triggering role, report path, and round: Code Reviewer, `tickets/in-progress/module-dependency-analysis/code-review-report.md` (CRR-001, committed `a0f15e2a44`), Full Review round 1.
- Triggering finding IDs: CR-001 (Medium, runtime correctness, `Local Fix`).
- Classification: `Local Fix`
- Prior authoritative result: IR-001 — `source-index.mjs` classified `@/x`, `@@/x`, `~/x` and `~~/x` as external for an importer outside `autobyteus-web`, so the import left the graph and a new pair in such a scope would have passed.
- Current authoritative result: product-neutral tooling commit `0e0ce86738` on top of the Code Review documents `a0f15e2a44`; the resolver throws `unsupported alias '<specifier>' outside autobyteus-web: a new alias convention needs a reviewed update of scripts/module-cycles/source-index.mjs`, wrapped by `resolveImports` with the file and line and ended at the entry boundary as exit 2.
- Related solution revision IDs: SR-009
- Related architecture-review revision IDs: ARCH-REV-002
- Related code-review revision IDs: CRR-001
- Related API/E2E revision IDs: N/A
- Related delivery revision IDs: N/A
- Why this baseline or implementation revision is recorded: the finding is valid. No npm package name can start with `@/`, `@@/`, `~/` or `~~/` (a scope name cannot be empty), so each is a local alias; the design requires an unknown convention or ambiguous local mapping to stop with a coverage diagnostic (UC-007, AC-007). Applications and `autobyteus-*` packages become scopes without a rule change, so the gap was reachable.
- Approved behavior or requirement IDs affected: UC-007 (coverage refusal), AC-007; UC-006 and UC-008 unchanged.
- Implementation delta: `source-index.mjs` `createResolver.resolve`: the `WEB_ALIAS` test now comes before the package-name lookup; in the web scope it resolves as before, in any other scope it throws. Tests: the two assertions of the resolver test that pinned the external classification now expect the refusal for all four aliases (and keep `@scope/pkg` external); the coverage-failure test in `check.test.mjs` gains a committed-alias case that exits 2 naming `autobyteus-ts/src/a/x.ts:1`.
- Changed files or areas: `scripts/module-cycles/source-index.mjs`, `scripts/module-cycles/source-index.test.mjs`, `scripts/module-cycles/check.test.mjs`. No product file, TESTING.md or other tool file.
- Local validation and result: 89 of 89 tests (IMP-01); disabling the new rule fails 2 tests (IMP-12); the pin and the gate commit still reconcile exactly with the fixed tool, so no scope outside the web app uses these aliases today (IMP-02); the real command reruns in the three stages and its refusals exit as before, build output still not an input (IMP-03a–d); the Round 1 delta is unchanged (IMP-04a).
- Next recipient or routing: Code Reviewer for the Targeted Delta Review of CR-001, then API/E2E (which also owns the TESTING.md cheap-gates entry).
- Remaining limitations or risks: unchanged from IR-001; a new alias convention in another scope now needs a reviewed rule instead of being measured silently.
