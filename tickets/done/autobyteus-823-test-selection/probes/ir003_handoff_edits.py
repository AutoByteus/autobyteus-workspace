"""IR-003 edits to implementation-handoff.md: each replacement must match exactly once, or nothing is written."""
import sys

path = sys.argv[1]
s = open(path, encoding="utf-8").read()

R = []
R.append(("→ architecture review ARCH-REV-005 (Pass, 10/10) → implementation (IR-002) → code review.",
          "→ architecture review ARCH-REV-005 (Pass, 10/10) → implementation (IR-002) → code review CRR-002 (Pass) → API/E2E API-REV-001 (Fail: F-1, F-2) → code review CRR-003 (Fail: CR-004 Design Impact; CR-005, CR-006, CR-007 Local Fixes) → Solution Designer SR-010 → ARCH-REV-006 (Fail: AR-014) → SR-011 → ARCH-REV-007 (Pass, 10/10) → implementation (IR-003) → code review."))
R.append(("- Requirements doc: `requirements-doc.md` (REQ-001–010, AC-001–012, UC-001–009)",
          "- Requirements doc: `requirements-doc.md` (REQ-001–010, AC-001–012, UC-001–009; AC-004 and DEC-016 at SR-010/SR-011)"))
R.append(("- Solution revision record: `solution-revision-record.md` (SR-009)",
          "- Solution revision record: `solution-revision-record.md` (SR-011)"))
R.append(("- Design spec (required on every route): `design-spec.md` (SR-009; this round: \"SR-008 delta\" and the `layerOf` table)",
          "- Design spec (required on every route): `design-spec.md` (SR-011; this round: \"SR-010 delta\" and the 20-row `layerOf` table)"))
R.append(("- Design review report: `design-review-report.md` (ARCH-REV-005)",
          "- Design review report: `design-review-report.md` (ARCH-REV-007)"))
R.append(("- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md` (CRR-001: CR-002, CR-003 Local Fixes; CR-001 resolved upstream by DEC-015); `handoff-sr-008.md` (SR-008, SR-009)",
          "- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md` (CRR-003: CR-004 resolved upstream by DEC-016; CR-005, CR-006, CR-007 Local Fixes); `api-e2e-execution-coverage-report.md` (API-REV-001: API-04, API-05, API-07, API-08); `handoff-sr-010.md` (SR-010, SR-011). Earlier: CRR-001 and `handoff-sr-008.md` (IR-002)."))
R.append(("and the three skills and their templates (autobyteus-agents) have the Test Impact Plan, the Independent Group Pick, and Test Plan And Placement.\n",
          "and the three skills and their templates (autobyteus-agents) have the Test Impact Plan, the Independent Group Pick, and Test Plan And Placement.\n\n"
          "IR-003 (DEC-016): every file's layer key now names a command that runs it. `layerOf(path, runners)` reads the runner where the path does not decide it: a case module takes the probe that imports it (`web-phone-case`, or `web-probe-case:<probe> <arguments>` from the module's one `// test-catalog-run:` line), and a package file that only a non-`test` script names takes `package-script:<dir>#<script>`; the release recording tool and the devkit template's test get their own keys. `check:test-catalog` refuses a case module that no probe imports and a desktop case module without exactly one run line. Over all 46 keys, 0 of 3,573 files are listed under a command that does not run them (IMP-21).\n"))
R.append(("- Implementation cycle: `Rework` (IR-002: the SR-009 delta and CR-002, CR-003)",
          "- Implementation cycle: `Rework` (IR-003: the SR-010/SR-011 delta and CR-005, CR-006, CR-007)"))
R.append(("- Current implementation revision ID: `IR-002`", "- Current implementation revision ID: `IR-003`"))
R.append(("- Related solution revision IDs: SR-007 (IR-001), SR-008 and SR-009 (IR-002)",
          "- Related solution revision IDs: SR-007 (IR-001), SR-008 and SR-009 (IR-002), SR-010 and SR-011 (IR-003)"))
R.append(("- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-005",
          "- Related architecture-review revision IDs: ARCH-REV-003, ARCH-REV-005, ARCH-REV-007"))
R.append(("- Related code-review revision IDs: CRR-001\n- Related API/E2E revision IDs: N/A",
          "- Related code-review revision IDs: CRR-001, CRR-002 (Pass), CRR-003\n- Related API/E2E revision IDs: API-REV-001"))
R.append(("- Triggering finding IDs: CR-001 (via SR-008/SR-009, DEC-015), CR-002, CR-003; ARCH-REV-004 AR-012, AR-013 (via SR-009)",
          "- Triggering finding IDs: IR-003: CR-004 (via SR-010/SR-011, DEC-016; ARCH-REV-006 AR-014 at SR-011), CR-005, CR-006, CR-007; API-REV-001 F-1 (the key rule), F-2 (the `Code:` paths). IR-002: CR-001 (via DEC-015), CR-002, CR-003; AR-012, AR-013"))
R.append(("  - the last commit on the branch: this handoff, the revision record, the IR-002 probe and evidence.",
          "  - the IR-002 handoff, probe and evidence (`ec3b3cf68b`); then the reviews and the SR-010/SR-011 package, committed as received at `1e83e051c8`;\n"
          "  - IR-003: `2ccbc00848` `layerOf(path, runners)`, `runnersIn`, the check's case-module refusals, CR-006, their tests and the 13 run lines; `8720c31f0d` CR-005 (`TEST-CATALOG.md` `Code:` paths) and CR-007 (comment paths in 25 server E2E files); `292600ae1f` TESTING.md layer keys (`docs(testing)`);\n"
          "  - the last commit on the branch: this handoff, the revision record, the IR-003 probes and evidence."))
R.append(("each refusal tested (IMP-09). IR-002: every test the repository has, iOS, Android, `node:test` and type tests included: 3,573 files, OK (IMP-19) |",
          "each refusal tested (IMP-09). IR-002: every test the repository has, iOS, Android, `node:test` and type tests included: 3,573 files, OK (IMP-19). IR-003: refuses a case module no probe imports and a desktop case module without exactly one run line (`caseModuleProblems`); a file deleted from disk but not from the index is not counted (CR-006); OK in 2 s (IMP-22, IMP-23) |"))
R.append(("| IMP-10; IR-002 keys `node-test`, `android-unit`, `android-device`, `ios` and the type tests' `package:` key: IMP-19 |",
          "| IMP-10; IR-002 keys `node-test`, `android-unit`, `android-device`, `ios` and the type tests' `package:` key: IMP-19. IR-003: `layerOf(path, runners)` (20 rows) and `runnersIn`; every key's command runs every file under it (IMP-21); listings of the groups with new keys (IMP-23) |"))
R.append(("- `autobyteus-server-ts/tests/helpers/studio-services.ts` (new;",
          "- IR-003: `scripts/test-catalog/catalog.mjs` `runnersIn(root, files)` (`probeOf` through static, dynamic and case-to-case imports; `runArgsOf` from the run line; `scriptsOf`; `hasPackageJson`; `packageJsonIn` removed), `scriptNames`, `layerOf(path, runners)` rows 3 `server-release-record`, 9 (`caseModuleKey`), 19 `devkit-template`, 20 (`packageKey`); `listTestFiles` keeps only files on disk. `check.mjs` `caseModuleProblems`; `files.mjs` builds the runners. The 13 desktop case modules each gained one `// test-catalog-run:` line (values in `IMP-21`).\n"
          "- `autobyteus-server-ts/tests/helpers/studio-services.ts` (new;"))
R.append(("- **`tests/release` gets layer key `server-unit`** (design residual risk): harmless, unchanged.",
          "- **`tests/release` gets layer key `server-unit`** (design residual risk): resolved at IR-003; its key is `server-release-record`, whose command (`migrations:record-released`) runs it (IMP-21)."))
R.append(("- **The new keys' commands were not run for iOS and Android**",
          "- **A run line is kept true by the module's author (SR-011).** The check enforces one `// test-catalog-run:` line per desktop case module, not its effect. The 13 values were read from each probe's parser and the module's ids (IMP-21 prints each module's ids, its key and the probe lines read); no gated desktop module was run here (each needs the desktop app stack; the 13 gates were read, as the design allows).\n"
          "- **Untracked `dist/` folders in the worktree, not mine:** `applications/brief-studio/dist`, `autobyteus-application-{backend-sdk,devkit,frontend-sdk,sdk-contracts}/dist`, created at 10:02 and 12:45 today, before this round's runs (built by another stage's checks). Left in place and kept out of the commits.\n"
          "- **IR-003 base check:** `origin/personal` is `fba99dbaf6` (the autobyteus-98 merge and the 1.5.16 release). Outside `tickets/` it changes 7 files (`agent-turn-runner.ts`, `non-tool-record-lines.ts`, three docs, release notes, the web version) and adds, moves or deletes no test file, so the catalog and the keys are unaffected. Not merged in this round; delivery's merge runs `check:test-catalog` (design step 13).\n"
          "- **The new keys' commands were not run for iOS and Android**"))
R.append(("- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (`catalog.mjs` 196 effective lines; `check.mjs`, `files.mjs` under 80; the other changes are tests, configs and docs).",
          "- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (`catalog.mjs` 257 effective lines at IR-003, was 196; `check.mjs` 50, `files.mjs` 53; the other changes are tests, configs and docs)."))
R.append(("- Selected to run: IMP-19 (catalog tests on the new and the previous `catalog.mjs`, the check, the listing, the 13 `node-test` files, the CR-002 test, the server typecheck).\n",
          "- Selected to run: IMP-19 (catalog tests on the new and the previous `catalog.mjs`, the check, the listing, the 13 `node-test` files, the CR-002 test, the server typecheck).\n\n"
          "**IR-003 plan** (the SR-010/SR-011 delta, CR-005, CR-006, CR-007). Picked groups:\n\n"
          "| Group | Reason | Cross-cutting kind (or `—`) |\n| --- | --- | --- |\n"
          "| `others` | `scripts/test-catalog/` changes (`layerOf`, `runnersIn`, the check, `listTestFiles`) | — |\n"
          "| `settings`, `projects`, `collaboration`, `run-settings`, `run-history`, `skills`, `mcp-and-tool-lists`, `workspaces` (the groups of the 13 desktop case modules) | One comment line added to each module; their keys change | — |\n"
          "| `migrations`, `app-sdks` | The release recording tool's, the devkit template's and the 4 `test:engine-config` files' keys change | — |\n"
          "| the groups of the 25 server E2E files (`runtime/*`, `applications/computers` folders) | CR-007 edits comments only | — |\n"
          "| `user-files`, `terminal`, `app-runtime`, `app-config`, `settings` | CR-005 edits their `Code:` text only; no file of theirs | — |\n\n"
          "Unaffected: every other group. No test file moves; no product file changes.\n\n"
          "| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |\n| --- | --- | --- | --- | --- |\n"
          "| `catalog.test.mjs` \"layerOf\" | `others` | `Needs Update` | AC-004 | Takes `runners`; `tests/release/…` is `server-release-record`; adds `devkit-template` |\n"
          "| `catalog.test.mjs` row 9, row 20, `scriptNames`, `runnersIn` on a temporary tree | `others` | `Add` | AC-004, DEC-016 | Phone, desktop with arguments, `(none)`, through a case module, undeclared, orphan; `test` names the file, another script does, none does; static, `../` and dynamic imports, run lines |\n"
          "| `commands.test.mjs` files listing; the CR-006 case; both refusals; the phone module needing no line | `others` | `Needs Update` + `Add` | AC-002, AC-004, CR-006 | The listing shows `web-probe-case:…`; a plain `rm`; the check's exit 1 messages |\n\n"
          "- Selected to run: IMP-21 (the AC-004 proof over every key), IMP-22 (the new tests against the previous sources and two reversions), IMP-23 (the case modules' syntax, the server typecheck for CR-007, the check, the tests, the listings); IMP-20 (CR-007's tool).\n"))
R.append(("- Base merged this round: `No` (the step 1 refresh was a fast-forward to 0c5c22e231 before any change; IMP-01). IR-002: `No` (see Known Risks, \"IR-002 base check\").",
          "- Base merged this round: `No` (the step 1 refresh was a fast-forward to 0c5c22e231 before any change; IMP-01). IR-002 and IR-003: `No` (see Known Risks, \"IR-002 base check\" and \"IR-003 base check\")."))
R.append(("  - `codegen:check`: no GraphQL document or schema changes.\n",
          "  - `codegen:check`: no GraphQL document or schema changes.\n"
          "- IR-003 reruns, and why only these: the changes reach the catalog tool, `TEST-CATALOG.md` text, one comment line in each of 13 case modules and comment text in 25 server E2E files. IMP-21 to IMP-23 cover them. Not rerun: the suites of IMP-03/IMP-08 and the typecheck of the web (no executable line of a test, product file or config changed: IMP-23 shows the case modules' only added lines are run lines and the server files' changed lines are comments; the server typecheck ran anyway, 0 errors); the probes IMP-11, IMP-15, IMP-16 (a comment line changes no import or case; `node --check` passes on the 13); the replay IMP-12 (the catalog's groups and lines are unchanged; only keys and `Code:` text changed); the gated desktop modules under their run arguments (read, not run: see Known Risks).\n"))
R.append(("- Evidence over 1 MB in `IMP-03-before/`",
          "| IMP-20 | `python3 -I probes/fix_comment_paths.py <repo>` (dry run), then `--apply`: the API-04 list of relative paths in comments, mapped through the rename map `0c5c22e231..c699a1095a`, each target checked to exist and to occur once on its line | 8720c31f0d (run on the uncommitted tree of the same content) | macOS | Comments of the 25 moved server E2E files | CR-007, API-04 | Pass | `IMP-20-cr007-comment-paths.txt` | `references 29; files 25; problems 0`; `applied to 25 file(s)`; diff `29+/29-`; the note on `agy-capsule-tool-registry.e2e.test.ts:122` |\n"
          "| IMP-21 | `probes/key_command_proof.sh <repo> <file>` (`key_command_proof.mjs` under `env -i`, temporary HOME): per key, `vitest list --filesOnly` with the key's selection; each `package:`/`package-script:` file named, globbed, selected by its vitest or compiled by its `tsc`; per-file, glob, `unittest` load, `go list`, Gradle source set, `project.yml` target and template reads; each case module's ids against its run arguments and its probe's gate | 2ccbc00848 … 292600ae1f (run on the uncommitted tree of the same content, on 1e83e051c8) | macOS, `env -i`, temp HOME, load 55 | `layerOf`, `runnersIn`, the run lines, every key's command | AC-004, REQ-005, DEC-016 | Pass | `IMP-21-ac004-per-key-proof.txt` | summary table: `not run` 0 on every row; `keys 46; files 3573; files checked 3573; not run 0`; `keys without a check: none`; `selected-but-keyed-elsewhere 0` on each Vitest key; each case module's `ids …; --cases names exactly them: true` and its `gate:` line |\n"
          "| IMP-22 | `probes/mutation_ir003.sh <repo>`: the IR-003 tests against `ec3b3cf68b`'s `catalog.mjs`/`check.mjs`/`files.mjs`; against the IR-003 sources (control); with CR-006 reverted; with the case-module refusals removed | as IMP-21 | macOS, node 22 | The new test cases | AC-002, AC-004, CR-006 | Pass (each mutation fails its cases) | `IMP-22-ir003-mutation.txt` | A: `not ok` on `catalog.test.mjs` (load: the new exports), the plain-`rm` case, both refusal cases and the listing; B: `# pass 27`, `# fail 0`; C: `not ok 20 … (a plain rm)`; D: `not ok 21`, `not ok 22` |\n"
          "| IMP-23 | `probes/ir003_reach_checks.sh <repo>`: `node --check` on the 13 modules; their added lines; CR-007's changed lines; `pnpm -C autobyteus-server-ts typecheck`; `pnpm check:test-catalog`; catalog tests; `pnpm test-catalog:files` for 8 groups (key headers) | as IMP-21 | macOS, load 55 | The case modules, the server test files, the check and the listing | AC-002, AC-004, CR-005, CR-007 | Pass | `IMP-23-ir003-reach-checks.txt` | `modules 13; failed 0`; `added 13; deleted 0`; `added lines other than a run line: 0`; `changed lines not led by a comment marker: 2` (the note at the end); typecheck `exit 0`, `error lines 0`; `3573 test files in 65 groups, 715 folder lines; OK`; `# pass 27`; the new keys under `settings`, `projects`, `collaboration`, `run-settings`, `app-sdks` |\n\n"
          "- Evidence over 1 MB in `IMP-03-before/`"))
R.append(("- Use the catalog on this ticket: the Independent Group Pick is \"all groups\" for the same reason as the Test Impact Plan.",
          "- Use the catalog on this ticket: the Independent Group Pick is \"all groups\" for the same reason as the Test Impact Plan.\n"
          "- IR-003: rerun API-05's comparison with your own tool against IMP-21; API-07 J6 (a plain `rm`) and API-08 (the `Code:` paths) against CR-006 and CR-005. A gated desktop module can be run under its key's command (`node <probe> <arguments>` from the repository root, e.g. `--cases RXM-001,RXM-002,RXM-003` of `delegated-launch-defaults-probe.mjs`); none was run here."))

for old, new in R:
    n = s.count(old)
    if n != 1:
        sys.exit(f"expected 1 match, found {n}: {old[:90]!r}")
    s = s.replace(old, new)
open(path, "w", encoding="utf-8").write(s)
print(f"applied {len(R)} replacements")
