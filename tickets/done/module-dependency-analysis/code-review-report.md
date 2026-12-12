# Code Review Report — autobyteus-98 `module-dependency-analysis`

## CRR-003: Failure-Origin Review of API-REV-001 (latest authoritative result)

- Review Entry Point: `API/E2E Failure-Origin Review`. Review Scope: `N/A` (failure-origin round). No scorecard.
- Trigger: API-REV-001 `Fail`, API-08 (UC-004 / AC-010).
  - Failed tests: 4 of 1682 (NAS-07/11, NAS-29, E-002, E-004). Also the IMP-08 unit baseline: 11 failures in 6 files.
  - Branch head `5d6048ca90`. Product and tool code are as reviewed in CRR-002; only documents changed since.
- Classification: Medium / High (unchanged). Independent source review was required, and this round is the failure-origin exception.
- Reviewed:
  - `api-e2e-execution-coverage-report.md` (Cases, AC proof, Preliminary Classification), `api-e2e-coverage-investigation.md`, `api-e2e-revision-record.md`
  - `follow-ups.md` (FU-009), `evidence-decision-010.md`
  - evidence: `API-08-server.log`, `API-08-environment.log`, `API-08b-controls.log`, `IMP-08-server-unit.log`, `API-10-parity.log`

### Origin: pre-existing problems, unrelated to this change (FU-009)

**1. The change has no causal path to these failures.**

I checked `git diff a8d348cd22 HEAD` outside `tickets/`. The only server change is three `import type { ApplicationExecutionContext }` specifiers. A type-only import is erased by `tsc` and by vitest's transform, so it loads no module either before or after the change.

- API-10 / IMP-05 found the emitted JavaScript identical for all 3 files.
- The other changes do not touch the test runs:
  - `scripts/module-cycles/*`: nothing in `test:e2e` (`pnpm --filter autobyteus-server-ts test --run tests/e2e`) invokes it.
  - One added root script, `check:module-cycles`.
  - `TESTING.md` and `docs/design-cases.md`: documents only.
- No test, fixture, configuration, lockfile or tsconfig changed.
- Both failing E2E files were last changed long before this branch: `e180c02607` (autobyteus-739) and earlier.

**2. The E2E failures come from the test environment.**

- **NAS-07/11 and NAS-29.** `runs-in-container.ts:10` returns `fs.existsSync("/.dockerenv")`, and `/.dockerenv` exists on this host. So the admission rule for a node running in a container (`network-admission.ts:111`, NA-4) applies instead of the non-container rule the test expects (NA-3). The test does not pin this fact; it has no `vi.mock` of `runsInContainer`.
  - The unmodified file fails the same way (2 of 23 tests).
  - A copy whose only change is mocking `runsInContainer()` to false passes 23/23 (API-08b).
- **E-002 and E-004.** The runner is root (`id -u` = 0), and root ignores `chmod 0555`, so the removal the test means to make fail succeeds. With the root permission override dropped (`setpriv --bounding-set=-dac_override,-dac_read_search`), both tests pass (API-08b).

**3. The IMP-08 unit failures (11 in 6 files) are the same kind.**

- 7 fail identically with the three product files restored to their base text: root permissions (unreadable-package-root ×2, app-config ×1), the known NAS-08 environment failure (private-network-resolver ×2) and the macOS-only allow-list (computer-manager ×2).
- 3 are an ETag timing flake (user-file-routes F3, F10, F11). Different tests fail on each run, and the code is identical JavaScript that never reaches the changed type.
- 1 is caused by the run's own flags: the hook-timeout test asserts the default timeout, and the run passed `--hookTimeout=180000`. It passes alone without the flag.

**4. The AC is not blocked.**

- AC-010 asks for identical emitted JavaScript plus the affected cases passing within the mandated suites.
  - The emit is proven identical (API-10).
  - The affected cases pass: handle 44, session 14, publication 18, relay 2, architecture, IMP-09 integration and API-10b.
- UC-004's "preserve existing test outcomes" holds by construction: the same tests run against identical JavaScript.
- None of the failing tests is an affected case. So this is not this ticket's problem or a prerequisite (ticket-scope). It is a follow-up.

**5. Review gap: none.**

The failures depend on the runner (Docker marker, root, a timing flake, command flags), not on source the review could have caught. CRR-001/CRR-002 stand. No finding or score changes.

### Follow-up

- FU-009 is already recorded (API/E2E, urgent, sent to `/project_task_manager` 2026-12-12, linked to autobyteus-16). It covers this.
- Its row names the NAS cases. E-002/E-004 fall under its "non-root runner" action, and the unit failures under its IMP-08 reference. I added no new follow-up.

### Classification and route

- Not a source defect and no `Local Fix` in this ticket: no implementation or test-code change is required.
- Returned to `/api_e2e_engineer` with FU-009, to record API-08 and the IMP-08 baseline failures as out of scope.
- API/E2E does not need to rerun the affected suites for this.
- The pre-merge holds API/E2E carries are unchanged:
  - DEC-010 hosted five-target build at Delivery
  - the strict check against a freshly fetched `origin/personal`
  - user approval of the TESTING.md wording

### Note on the working tree

`git status` shows `autobyteus-web/docker-compose.yml` and one `tickets/done/.../electron-mac-build-latest.log` as modified. Neither has a content diff (`git diff --stat` is empty), and the compose file is a symlink whose target is unchanged. Only its file metadata changed, which matches API/E2E's note. Nothing to act on.

---

## CRR-002 — Targeted Delta Review of IR-002

- Review Entry Point: `Implementation Review`, round 2. Scope: `Targeted Delta Review` of `a0f15e2a44..0e0ce86738`.
  - It touches only CR-001's files: `source-index.mjs` (+5 net) and the two tests.
  - No product file, interface or report contract changed.
- Trigger: `IR-002` (Local Fix for CR-001). Head `b5dddcd189`, tool digest `44a3c7001612a0df`.
- Classification: Medium / High (unchanged). Result: **`Pass`, 10/10**, with no `Low` findings.

### CR-001: resolved

- `createResolver().resolve` now tests `WEB_ALIAS` before the package-name lookup (`source-index.mjs:149-155`).
  - Inside `autobyteus-web` it resolves as before.
  - In any other scope it throws `unsupported alias '<specifier>' outside autobyteus-web: a new alias convention needs a reviewed update of scripts/module-cycles/source-index.mjs`. `resolveImports` prefixes that with `path:line`, and `main` ends it as exit 2 with the side and commit named.
- No false refusal of a real package: `WEB_ALIAS` (`/^(?:@{1,2}|~{1,2})\//`) requires `/` right after `@` or `~`, so a scoped name such as `@scope/pkg` does not match and stays external (asserted). No workspace package name can start with `@/`.
- Tests:
  - `source-index.test.mjs:179-192` expects the refusal for all four aliases.
  - `check.test.mjs:227-230` proves the end-to-end exit 2 with the message, from a committed file.
  - IMP-12 shows that disabling the rule fails exactly these two tests.
- The pin is unaffected. IMP-02 still reconciles exactly (595/595 pair identities, 8,164 edges, 85 group views, 23 package directions, 8 computed sites, 4 assets), so no scope outside web uses these aliases. IMP-04a still shows only the Round 1 reduction.
- I did not rerun the checks. They ran on this tool digest (IMP-01 89/89, IMP-02, IMP-03a-d, IMP-04a, IMP-12). Reusing IMP-05..IMP-10 holds, because no product file changed.

### Scorecard

Every category is 10 (category 1 is back from 8). Overall 10/10.

### Recipient

- `/api_e2e_engineer`, with an informational notice to `/implementation_engineer`.
- API/E2E owns:
  - the TESTING.md cheap-gates entry (its own `docs(testing)` commit, wording in the design's file table)
  - the isolated whole server E2E
  - the fresh-clone frozen-install run of the gate
  - the build-only release run
  - the strict run on the integrated commit against a freshly fetched `origin/personal`

### CRR-001 status

CR-001 is resolved. CRR-001's sections below are kept as the round-1 full review, and they still hold for everything CR-001 did not touch.

---

## Review Round Meta (CRR-001)

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-008 basis; UC-001..UC-012, REQ-001..REQ-010, AC-001..AC-010, DEC-001..DEC-009)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as cited by the design)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (SR-009)
- Supplemental Task Artifacts Reviewed As Context: `analysis.md`, `structure-register.md` (historical evidence, not gate input); no normative supplement
- Relevant Solution Revision IDs: `SR-009` (on SR-008)
- Design Review Report Reviewed As Context: `design-review-report.md` (`ARCH-REV-002` Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001, Checks Run IMP-01..IMP-11)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Trigger: implementation handoff `IR-001`. Head `b25142906c` (docs); gate commit `1498f18f65`; Round 1 product commit `10898b3806`; base and target `origin/personal` `a8d348cd22`.
- Latest Authoritative Round: `1`

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, selected route `Implementation Review`.
- Independent source review is required.
- The classification holds: a bounded tool plus three type-import lines, but it adds a new blocking verdict to a shared review contract, where a false pass hides regressions and a false refusal blocks unrelated work.

## Review Scope

- Gate, commit `1498f18f65`:
  - root `package.json` (+1 script line)
  - `scripts/module-cycles/{check,git-snapshot,source-index,imports,dependency-graph,compare}.mjs`
  - `test-support.mjs` and the six `*.test.mjs` files
- Round 1, commit `10898b3806`: the three import lines.
- The evidence in `evidence/IMP-*`.
- Explicit exclusions:
  - the historical SR-003 probes and tables in `evidence/` (pinned evidence, not code the gate runs)
  - TESTING.md, which by design is the API/E2E owner's edit

## Use Cases And Behavior Basis

- Behavior-basis status: `Confirmed`. The approved basis is SR-008 / SR-009 with ARCH-REV-002 Pass. Changed or newly discovered behavior: none.

| UC ID | Status | Implementation path and evidence | Contradicting evidence |
| --- | --- | --- | --- |
| UC-006 (DS-6a/b) | Confirmed | `check.mjs` `main` → `parseArguments` → `loadParsers` → `dirtyInputs` → `selectComparison` (strict: target must be an ancestor of HEAD; ticket: exactly one `merge-base --all`, shallow clones refused; base: named ancestor) → `analyzeRevision` for base and candidate with one reader → `compareRevisions` → report. Exit 1 only when `addedPairs` is non-empty (`compare.mjs:111`). The contract-walk test (`check.test.mjs:42-84`) covers: ticket pass, strict refusal before integration, the combined-only pair after the merge (exit 1 with both witnesses), the fix, a target that moves again (exit 2) and re-integration | — |
| UC-007 (DS-7) | Confirmed, with one gap | These all end in exit 2, with the side and commit named: missing ref, non-ancestor, several or no merge bases, shallow clone, dirty input, conflict, unknown or combined argument, manifest or coverage error, syntax error, unresolved local import, missing object or short read, a missing parser. **Gap:** an `@/`/`~/` alias outside the web scope is classified `external` and silently dropped instead of stopped (CR-001) | CR-001 |
| UC-008 (DS-8) | Confirmed | Review findings (`compare.mjs`): components judged by membership (new / enlarged or merged / unchanged with a new internal edge), T-only→V/D flips, package directions, computed sites and assets by identity and multiplicity, inventory changes. None of them changes the exit | — |
| UC-004 | Confirmed | No existing check, build or test file changed. One script line was added | — |
| UC-009..UC-012 (Round 1) | Confirmed | `git show 10898b3806`: three `import type` lines now name `@autobyteus/application-sdk-contracts`; the re-export at `models.ts:12` stays. IMP-04a: server depth 1 79→77 and total 97→95, exactly the two pairs the design names removed, depths 2/3 unchanged, no new pair. IMP-05: identical emitted JS. The frozen migrations' imports were left alone, as the scope says | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Initiator | Goal | Entry surface | Path | Expected outcome | Validity | Review use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-006, AC-006 | Operational | contributor or reviewer | check a ticket or an integrated commit | `pnpm check:module-cycles [--ticket]` | DS-6 | exit 0/1 with identities and witnesses | Supported Normal | Use (passes) |
| SC-2 | UC-007, AC-007, design "Inventory and supported syntax" ("a new convention … ambiguous local mapping must stop with a coverage diagnostic"; "Unresolved local code fails") | Operational, explicit edge | contributor adds a package under `applications/` (a reviewed layout becomes a scope with no rule change, `source-index.test.mjs:119`) using the common Vite/Nuxt `@/` or `~/` alias | the gate measures the new package's local imports or stops | the same command | `createResolver.resolve` | exit 2 with a coverage diagnostic, never a smaller graph | Supported Explicit Edge | Use (fails: CR-001) |
| SC-3 | UC-008, AC-008 | Operational | reviewer | see warnings that pair counts miss | report | DS-8 | listed, exit unchanged | Supported Normal | Use (passes) |
| SC-4 | UC-009..UC-012, AC-009, AC-010 | Contract | maintainer | the type from its owner | — | DS-9..DS-12 | two pairs removed, no new pair, identical emit | Contract | Use (passes) |

### Candidate Finding And Mechanism Gate

| Candidate | Observation | Scenario / contract | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- |
| C-1 | `resolve()` returns `{ type: 'external' }` for `@/x`, `@@/x`, `~/x`, `~~/x` when the importer is outside `autobyteus-web` (`source-index.mjs:149-152`), and a test pins it (`source-index.test.mjs:187-188`) | SC-2 | Such a specifier can never be an npm package (a scope name cannot be empty, and a name containing `/` must be scoped), so it is always a local alias. Today no scope outside web uses one (`git grep` finds only a Markdown file), but `applications/*` packages become scopes automatically (`source-index.mjs:73`), and `@/` is the usual Vite alias | Promote | CR-001 |
| C-2 | An import of a local `.d.ts`-only module (`./types` with only `types.d.ts`) is refused as "unresolved local import" | UC-007 | Declarations are excluded from the source set by design (`DECLARATION_OR_TEST`). It fails closed (exit 2), and none exists at the pin | Reject | Fails closed with a diagnostic; the design accepts "a reviewed scanner update" for new conventions |
| C-3 | `import.meta.glob` and other bundler forms are not measured | UC-008 non-goal | Outside the design's list of supported import forms | Reject | Design limit, stated |
| C-4 | A removed package direction is counted among the review items that "need a recorded disposition" | UC-008 | `compare.mjs:99` | Reject | Harmless: it lists a structural change the design asks to report |
| C-5 | Product source under folders named `scripts`, `build` or `test`, or named `*.config.*`, is outside the source set | UC-007 | `source-index.mjs:13-17`; an import into such a file is refused (exit 2) | Reject | Fails closed. The pin's inventory of 4,676 files reconciles exactly (IMP-03) |

## Structural / Design Checks

| Check | Category | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness | 1 | Fail (CR-001) | Paths above. Verdict rule: only new folder pairs block (`compare.mjs:111`). Every exception at `main` ends in exit 2 with an empty stdout (`check.mjs:180-183`; `check.test.mjs:193-251`) |
| Data contract (report, exit) | 2 | Pass | The design's report contract: scope, target, base, candidate as full IDs, tool digest and parser identity, counts, new pairs with both witnesses (never capped), removed pairs capped and listed, review sections. No persisted state |
| Persisted data | 2 | Pass | `Not Affected`: nothing is written (`check.test.mjs:150`) |
| Spine | 3 | Pass | DS-6: runner → Git snapshot → inventory → syntax → resolution → projection → verdict → report. Each step is one call in `main` |
| Ownership | 4 | Pass | Git is only in `git-snapshot.mjs`. One path rule (`isCheckInput`) serves both the inventory and the dirty check. Kinds are tagged once in `imports.mjs`. Keys, witnesses and SCCs are only in `dependency-graph.mjs`. The verdict is only in `compare.mjs`. The CLI decides nothing beyond rendering. No overlap with `workspace-package-roots.mjs`, `check-declared-imports.mjs` or the vault graph, which the design keeps separate |
| Dependency graph | 5 | Pass | Parsed with TypeScript: `check → {compare, dependency-graph, git-snapshot, imports, source-index}`, `compare → dependency-graph`, the rest are leaves (Node built-ins only). No cycle, no product import. Product: IMP-04a with the gate itself: two pairs removed, none added. No `scripts → product` or `product → scripts` edge |
| Visible dependencies | 5 | Pass | Plain arguments. Parsers are loaded once through `createRequire` rooted at the tool checkout's `autobyteus-web/package.json`, as designed, and a missing one is exit 2 |
| Interfaces | 6 | Pass | `selectComparison(repo, { mode, ref })` returns full IDs. `compareRevisions(base, candidate)`. `main(argv, { cwd, stdout, stderr })` makes it testable |
| Files / placement | 7 | Pass | One flat tool folder with one owner per file, as the design table says. The deviations (test-support, two exports, evidence scripts in the ticket folder) are listed and harmless |
| Naming | 8 | Pass | `selectComparison`, `dirtyInputs`, `isCheckInput`, `buildInventory`, `createResolver`, `projectRevision`, `compareRevisions` |
| Legacy / compatibility | 9 | Pass | No allowance, baseline, suppress flag or fallback mode. "A candidate cannot allow itself" is tested (`check.test.mjs:137`) |
| Dead code / cleanup | 10 | Pass | No unused exports beyond the two test-used exports the handoff lists. No dead product path. The re-export at `models.ts:12` is still used (relay, frozen migrations) |
| Tests | 11 | Pass | 89 tests over real temporary Git repositories. Every walk in the design's table has a test (contract walk, exchange, returning pair, rename, depth-3-only, three-way loop, same-size swap, merge, internal edge, flip, sites/assets, refusals, no writes and no execution). Six policy mutations caught (IMP-03). Only `source-index.test.mjs:187-188` pins the CR-001 behavior and changes with it |

## Source File Size And Structure Audit

All files are new. Non-empty lines are well under 220: `check.mjs` 186 (raw), `git-snapshot.mjs` 131, `source-index.mjs` 163, `imports.mjs` 104, `dependency-graph.mjs` 166, `compare.mjs` 113. Each holds one concern. Round 1: three one-line edits.

## Legacy / Backward-Compatibility Verdict

Pass. No compatibility mechanism, no retained legacy path. The SR-003 probes stay as pinned evidence and are imported by nothing.

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- TESTING.md: the cheap-gates entry is the API/E2E owner's edit, with the wording in the design's file table. It must land before delivery.
- Each tool file's header documents its owner and how to run the tests. No other doc changes.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 8 | CR-001 (Medium) |
| 2 | Data Contract And Data-Model Tightness | 10 | — |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | — |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — |
| 11 | Tests And API/E2E Readiness | 10 | — (the pinned test changes with CR-001) |

Overall: 9.8 / 10 (108 / 11). The review fails on one `Medium`.

## Findings

### CR-001 — An alias import outside the web scope is dropped as external instead of stopping the check (Medium, category 1; Local Fix, implementation)

- Protects: AC-007 ("unresolvable local code … give actionable non-success, not a smaller passing graph"), REQ-007, and the design's rule "A new convention, … or ambiguous local mapping must stop with a coverage diagnostic" and "Unresolved local code fails".
- Problem:
  - `createResolver().resolve` applies `WEB_ALIAS` only when the importer's scope is `autobyteus-web` (`source-index.mjs:149`). Any other specifier that is not a workspace package name becomes `{ type: 'external' }` (`:151-152`) and leaves the graph.
  - For `@/x`, `@@/x`, `~/x` and `~~/x` that is never right: none can be an npm package, so each is a local alias the tool does not know.
  - `applications/*` and `autobyteus-*` packages become scopes with no rule change (`source-index.mjs:73`; test `source-index.test.mjs:119`), and `@/` is the default alias of Vite and Nuxt apps. So the first such package would have its local imports silently left out. A new reciprocal pair inside it would pass with exit 0: a false pass of the mandatory gate, the risk that made this ticket `High`.
  - The test at `source-index.test.mjs:187-188` pins the wrong behavior.
- Required action:
  - Outside the web scope, a specifier matching `WEB_ALIAS` throws the same coverage diagnostic as other unresolved local code. Name the alias and say that a new alias convention needs a reviewed update of `source-index.mjs`.
  - Change the two assertions to expect the refusal.
  - The pin is unaffected: no scope outside web uses these aliases (`git grep` finds only `autobyteus-ts/tickets/…/MIGRATION_STRATEGY.md`, which is not a source).
  - Proportionate: a few lines and a test change. No change to what the gate measures today.

## Follow-ups

- None added.

## Classification And Recipient

- `Local Fix`, implementation-owned (CR-001). Recipient: `/implementation_engineer`.
- After the fix: a Targeted Delta Review of CR-001, then API/E2E.

## Residual Risks

- Recorded by the implementer and judged acceptable:
  - `--ticket` refuses several merge bases, and the remedy is printed.
  - Warning volume on server changes.
  - The checker's tests have no package script; the command is in each file header.
  - An uncommitted asset under a package refuses the run.
- Left downstream by design: TESTING.md's cheap-gates entry, the isolated whole server E2E, the fresh-clone frozen-install run, the RELEASE.md / DESIGN rule 12 build-only run, and the strict run against a freshly fetched `origin/personal` at delivery.
- Limits of the design, not defects: declaration-only modules, bundler globs, template auto-imports.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass` (SC-2 fails as a finding, not a basis gap)
- Material-Premise Gate: `Pass`
- Score: overall `9.8/10`; category 1 = 8 (CR-001); every other category 10.
- Recommended Recipient: `/implementation_engineer`
- Notes:
  - The checker is well owned and well tested, and Round 1 is exactly the approved three-line change with the expected two-pair reduction.
  - The one finding is a fail-open path for alias imports outside the web scope.
