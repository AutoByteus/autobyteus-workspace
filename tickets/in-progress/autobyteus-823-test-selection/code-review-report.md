# Code Review Report: autobyteus-823

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-011: REQ-005, AC-004, DEC-016)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (R19)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-010, SR-011)
- Design Spec Reviewed As Context: `design-spec.md` (SR-011): the 20-row `layerOf` table, "SR-010 delta", run declaration, AC-004 proof
- Supplemental Task Artifacts Reviewed As Context: `handoff-sr-010.md`; `testing-md-proposal.md` section 2; `evidence/IMP-20-cr007-comment-paths.txt`, `IMP-21-ac004-per-key-proof.txt`, `IMP-22-ir003-mutation.txt`, `IMP-23-ir003-reach-checks.txt`
- Relevant Solution Revision IDs: SR-010, SR-011 (earlier: SR-007 to SR-009)
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-007 Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-006 (AR-014), ARCH-REV-007
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003: summary, Known Risks, "IR-003 plan", Checks Run IMP-20 to IMP-23)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003 (earlier: IR-001, IR-002)
- API/E2E records reviewed: `api-e2e-execution-coverage-report.md` (API-REV-001: F-1, F-2, O-1, O-2)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: implementation review round 3 (the fourth review result, after failure-origin CRR-003)
- Review Scope: `Full Re-Audit` of the catalog tool; carried from CRR-001/CRR-002 for everything IR-003 did not touch
- Review Scope Evidence: `layerOf`'s signature changed (`layerOf(path, hasPackageJson)` → `layerOf(path, runners)`), `packageJsonIn` was removed and `runnersIn` added (a shared interface of `check.mjs` and `files.mjs`), and the fix layers on the IR-002 rule. IR-003 does not touch the moves, the services owner, the phone case-ID guard, the Nuxt ignore or the role templates: carried
- Trigger: implementation handoff IR-003 (SR-010/SR-011 for CR-004; Local Fixes CR-005, CR-006, CR-007)
- Prior Review Round Reviewed: CRR-003 (failure origin), CRR-002 (source)
- Reviewed commits: superrepo `1e83e051c8..292600ae1f` (code: `2ccbc00848`, `8720c31f0d`, `292600ae1f`) and `443d15196e` (handoff, evidence). Checks re-run at HEAD `443d15196e`; no tracked change in the working tree (five untracked `dist/` build folders from other stages)
- Delivery Revision Record Reviewed: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed.

## Review Scope

- Round 3: `scripts/test-catalog/catalog.mjs` (`listTestFiles` CR-006, `runnersIn`, `caseImportsOf`, `runLinesOf`, `scriptNames`, `layerOf` rows 3/9/19/20, `caseModuleKey`, `packageKey`), `check.mjs` (`caseModuleProblems`), `files.mjs`, both test files; the 13 run lines; TEST-CATALOG.md `Code:` fields (CR-005); comment text in 25 server E2E files (CR-007); TESTING.md layer keys.
- Carried: the 1,155 moves and their references, the services owner, the phone case-ID guard, the Nuxt ignore, TESTING.md's catalog sections, the role templates (CRR-001); the DEC-015 definition (CRR-002).
- Exclusions: running the gated desktop modules (handoff Known Risks; their gates were read, below); iOS/Android runs; FU-001/002/006/007/008/009/010.

## Use Cases And Behavior Basis

- Approved requirements basis understood: Yes, at SR-011 (DEC-016: a key's command runs every file listed under it).
- Design spec's use cases and production paths verified against the implementation: Yes; `layerOf` follows the 20-row table in order, `runnersIn` gives `probeOf`/`runArgsOf`/`scriptsOf`/`hasPackageJson` as specified.
- Design review report and round confirmed: ARCH-REV-007 Pass.
- Behavior-basis status: `Confirmed`. Changed or newly discovered behavior: none. Remaining material ambiguity: none.

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | Carried (CRR-002) | — |
| UC-004 | Confirmed | CR-006: `listTestFiles` keeps only paths that exist on disk (`catalog.mjs`, `existsSync(join(root, p))`); `commands.test.mjs` "a plain rm" case; IMP-22 C shows it fails with the fix reverted | — |
| UC-005 | Confirmed | Re-run at HEAD: `3573 test files in 65 groups, 715 folder lines; OK` in 0.9 s; `node --test scripts/test-catalog/*.test.mjs` 27 pass, 0 fail. Both new refusals tested; IMP-22 D shows those cases fail with the refusals removed | — |
| UC-006 | Confirmed | Independently: `runnersIn` over the real tree gives 51 case modules, 38 with the phone probe, 13 with a desktop probe, 0 orphaned; 46 keys. Every key's command read against its files (below) | — |
| UC-007 | Confirmed | Carried: no executable test line changed (IR-003 changes in test files are comments and run lines only; verified below) | — |
| UC-002, UC-003, UC-008 | Confirmed | Carried | — |

### Key-by-key check (CR-004, AC-004)

I reused IMP-21 for the Vitest and package keys (its tool ran `vitest list --filesOnly` and read each package's scripts; 0 not run over 3,573 files) and checked independently the parts where CRR-001/CRR-002 went wrong:

- **Desktop case modules (13).** Each run line read against its probe's argument parser and gate:
  - `delegated-launch-defaults-probe.mjs` (9 modules): `arg('cases')` takes `--cases <ids>` (`:134-137`, `:145`); SSR, RXM and WVC register only when an id of theirs is selected; with `--cases` the selected cases are exactly the named ids, an unknown id fails (`assert(found, 'Unknown case …')`). The ids each module defines equal its run line (AFS-001..003, DCR-001..003, G5-001..003, LRL-001..005, RXM-001..003, SIR-001..002, SSR-001..004, TLU-001, WVC-001..004).
  - `turn-failure-desktop-probe.mjs`: `arg('settings')` reads the inline `--settings=` form; `if (settings)` imports `switch-settings-cases.mjs`; `'all'` runs every kind (`switch-settings-cases.mjs`, `settings !== 'all'` loop). Run line `--settings=all`.
  - `projects-feature-probe.mjs`: `--voice-input` (`process.argv.includes`) runs `runProjectVoiceCases`. Run line `--voice-input`.
  - `stopped-delegator-views-probe.mjs`: `getArg('cases')` selects from `ALL_CASES`; SDV-08 is `orgLookupsCase`. Run line `--cases SDV-08`.
  - `project-manager-ux-probe.mjs`: `ALL_CASES` includes PMU-020..025, which the task-locator module defines (spread into the case table). Run line `--cases PMU-020,…,PMU-025`.
- **Imports the regex could miss.** No `-cases.mjs` reference in a probe outside a `from './…'`/`import('./…')` specifier except comments; the helpers/fixtures that mention `-cases.mjs` import none (they are excluded from the test files `runnersIn` reads, correctly).
- **Devkit.** `test` names 9 files, `test:engine-config` names the other 4 → `package-script:autobyteus-application-devkit#test:engine-config`. The template has its own `package.json` (`"test": "vitest run"`) but no install, so row 19 must come before the package walk, and does; `verify-packed-packages.mjs:304` runs `run test` in the starter, `--installed-pnpm-only` is a real option (`:337`).
- **Release record.** `migrations:record-released` (`autobyteus-server-ts/package.json:27`) runs exactly `tests/release/record-released-migration-order.test.ts`.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Entry Surface | Shape | Forward Path / Lifecycle | Expected Outcome | Independent Evidence | Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-006, REQ-005, AC-004 | Operational | Implementation engineer | Run a picked group's files | `pnpm test-catalog:files`, TESTING.md "Test layers" | Normal | Files listed per key → key's command | Every listed file runs | DEC-016 | Supported Normal Scenario | Use |
| S-2 | UC-005, REQ-004 | Operational | Any engineer | Keep the library organized | `pnpm check:test-catalog` | Normal | List → resolve → case-module refusals | A misplaced or unrunnable test is refused | AC-002/003, SR-010 | Supported Normal Scenario | Use |
| S-5 | UC-004 | Operational | Librarian | Remove a test | plain `rm`, then the check | Normal | `listTestFiles` before staging | The check sees the removal | CRR-003 CR-006 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-10 | `check.mjs` re-types the case-module predicate that `catalog.mjs` owns | Engineering contract: `catalog.mjs` owns the rules (`check.mjs:2`); Principle 10 | A change to the case-module definition (e.g. the `E2E` folder) in `catalog.mjs` | `layerOf` follows it, `caseModuleProblems` keeps the old literal and stops refusing silently | `check.mjs:41` `f.startsWith('autobyteus-web/tests/e2e/') && f.endsWith('-cases.mjs')`; `catalog.mjs:48-49` `E2E`, `isCaseModule` (not exported) | Promote | This ticket | CR-008, Low |
| C-11 | `probeOf` takes "the first by path" when several non-phone probes import one module | S-1 | — | — | `runnersIn` over the tree: no module has two probes (R19 too) | Reject | — | No supported scenario today; the rule is the design's and is documented |
| C-12 | `layerOf` returns descriptive pseudo-keys for an orphaned or undeclared case module | S-2 | — | `files.mjs` would list it under that key | The check refuses both (tested) | Reject | — | The key says what is wrong; the check is the gate |
| C-13 | `scriptNames` does not match `./tests/x` or a folder argument | S-1 | — | A file a script reaches that way would fall to `package:` | IMP-21: every `package:` and `package-script:` file is named or selected by its command, 0 not run | Reject | — | No such script today; the AC-004 proof is the guard |
| C-1 to C-9 | (rounds 1–2) | — | — | — | — | as CRR-002 | — | Carried |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each use case's changed path | 1 | Pass | Key-by-key check above; CR-006 traced and tested; check exit 0 at HEAD | — |
| Implementation matches approved behavior-defining supplemental artifacts | 1 | Pass | `layerOf` rows in the design's order (3 `server-release-record`, 9, 19 `devkit-template`, 20); TESTING.md key rows in `layerOf` order with the design's commands; the 13 run-line values match `design-spec.md` "run declaration" | — |
| Data contract followed | 2 | Pass | CR-005: the 7 `Code:` paths replaced with existing locations (`media-storage-service.ts`, `services/terminal-streaming`, `api/websocket/terminal.ts`, `application-platform/configuration`; removed `src/application-backend`, `src/server-settings`); every backticked `Code:` path in TEST-CATALOG.md exists or matches (120 checked) | — |
| Persisted-data transition | 2 | N/A | `Not Affected` | — |
| Data-flow spine preserved | 3 | Pass | list → `runnersIn` (built once per CLI run) → resolve → `layerOf`; one pass over the e2e `.mjs` files | — |
| Ownership, duplication, Authoritative Boundary Rule | 4 | Pass with CR-008 | Key decisions only in `catalog.mjs`; commands only in TESTING.md. The case-module predicate is duplicated in `check.mjs:41` (CR-008) | CR-008 |
| Dependency graph check | 5 | Pass | Import lines: `catalog.mjs` → `node:child_process`, `node:fs`, `node:path` only; `check.mjs`, `files.mjs` → `catalog.mjs` + builtins. No cycle, no new edge beyond `check.mjs` → `PHONE_PROBE`/`runnersIn` | — |
| Interface clarity | 6 | Pass | `runners` is one object with four named functions; `read` is injectable for tests; `packageJsonIn` removed with no caller left (`git grep packageJsonIn` outside `tickets/`: 0) | — |
| Separation of concerns, placement | 7 | Pass | `catalog.mjs` 257 non-empty lines (166 at `1e83e051c8`; the handoff's "was 196" is off, not material). Delta from base >220 (new file): assessed below | — |
| Naming quality | 8 | Pass | `runnersIn`, `probeOf`, `runArgsOf`, `scriptNames`, `caseModuleKey`, `packageKey` say what they decide | — |
| Patch-on-patch complexity | 9 | Pass | The rule is replaced, not special-cased: two helper functions behind `layerOf`, no per-file exceptions | — |
| Cleanup completeness | 10 | Pass | CR-007: 29 comment paths in 25 files; only comment text changed (one diff pair is a trailing `//` comment); every relative `.ts` path in `autobyteus-server-ts/tests/**` now resolves (my scan: 0 stale) | — |
| Test scenarios and assertions | 11 | Pass | A case per new/changed row and each runner path; `runnersIn` on a real temporary tree (static, dynamic, `../`, case-to-case, orphan, two run lines); exact-output refusal tests; IMP-22 mutations fail them | — |
| Test Plan And Placement: tests changed outside the union of picked groups | 11 | Pass | 40 test files changed in `1e83e051c8..292600ae1f` (2 catalog tests, 13 case modules, 25 server E2E); all resolve to groups in the IR-003 plan | — |
| Test Plan And Placement: added, moved or renamed tests | 11 | Pass | None in IR-003 | — |
| Test Plan And Placement: catalog entries and the check | 11 | Pass | Groups and lines unchanged (65/715); check exit 0 | — |
| API/E2E readiness | 11 | Pass | The gated desktop modules are read, not run; the handoff names the command for API/E2E | — |

## Source File Size And Structure Audit

Counting method: non-empty lines (`grep -cv '^\s*$'`) at the commit.

| Source File | Before (0c5c22e231) | After (443d15196e) | `>500` | `>220` Delta | SoC | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `scripts/test-catalog/catalog.mjs` | — | 257 | Pass | Over (new file); assessed: Pass | Pass | Pass | — | — |
| `scripts/test-catalog/check.mjs` | — | 50 | Pass | Pass | Pass | Pass | — | — |
| `scripts/test-catalog/files.mjs` | — | 53 | Pass | Pass | Pass | Pass | — | — |

`catalog.mjs` assessment: it is the design's single owner of the catalog's rules (format, definition, resolution, layer key). The layer-key half (`runnersIn`, `scriptNames`, `layerOf` and its two helpers, about 110 lines) is the natural seam if it grows again; at 257 lines one reader stays navigable and the design placed `runnersIn` here. No action.

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | `layerOf`'s old signature is gone, not wrapped |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed | Pass | `packageJsonIn` removed |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done: TESTING.md "Layer keys" states that a key's command runs every file under it and lists the four new keys; TEST-CATALOG.md `Code:` fields fixed.
- Files likely affected for delivery's doc sync: none beyond these.

## Additional Material Premise Validation

None.

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | — (CR-004, CR-006 resolved) |
| 2 | Data Contract And Data-Model Tightness | 10 | — (CR-005 resolved) |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | — |
| 4 | Ownership Clarity And Boundary Encapsulation | 9.5 | CR-008 (Low) |
| 5 | Dependency Graph And Direction | 10 | — |
| 6 | API / Interface / Query / Command Clarity | 10 | — |
| 7 | Separation Of Concerns And File Placement | 10 | — |
| 8 | Naming Quality And Local Readability | 10 | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | — |
| 10 | Cleanup Completeness | 10 | — (CR-007 resolved) |
| 11 | Tests And API/E2E Readiness | 10 | — |

- Overall: 9.95 / 10 (lowest 9.5). Pass bar met in every category.

## Findings

- **CR-008 — Low, category 4 — Local Fix (implementation).** `check.mjs:41` decides which files are case modules with its own literals (`'autobyteus-web/tests/e2e/'`, `'-cases.mjs'`), while `catalog.mjs:48-49` owns that predicate (`E2E`, `isCaseModule`, not exported) and `check.mjs:2` says `catalog.mjs` owns the rules. If the definition changes in `catalog.mjs`, the check's refusals stop matching it without a failing test. Proportionate fix: export `isCaseModule` and use it in `caseModuleProblems`. It does not block this pass; take it in the next implementation round if there is one, else at delivery's discretion.

CR-004 (via DEC-016), CR-005, CR-006 and CR-007 are resolved (see `code-review-revision-record.md`, CRR-004).

## Follow-ups

- None added. FU-009 and FU-010 stand.

## Classification

- N/A (Pass, with one Low).

## Recommended Recipient

- `/api_e2e_engineer` (implementation review pass); then `/implementation_engineer`, informational.

## Residual Risks

- The 13 gated desktop modules were not run under their arguments; their gates were read (above). API/E2E can run one, e.g. `node autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs --cases RXM-001,RXM-002,RXM-003`.
- A run line is kept true by its module's author; the check enforces only its presence (SR-011's decision).
- `origin/personal` is at `fba99dbaf6` (no test change), not merged; delivery's merge reruns `check:test-catalog`.
- Carried: no iOS/Android runs; FU-006, FU-008 (live preflight), `release:test` is delivery's.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: 9.95 / 10; category 4 at 9.5 (CR-008 Low); all others 10
- Recommended Recipient: `/api_e2e_engineer`
- Notes: CRR-003's review gap was in comparing commands with files; this round checked every key's command against its files and every run line against its probe's gate.
