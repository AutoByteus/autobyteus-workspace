# API/E2E Coverage Investigation — autobyteus-98 module-dependency-analysis

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision are in `api-e2e-execution-coverage-report.md`.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (approved; DEC-005/007 user approval, SR-008 approved `63326280a3`; DEC-010 added in SR-010)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md` (SR-010 is the latest)
- Design Spec (required on every route): `design-spec.md` (SR-009 design `79f238e500`; DS-6a/6b stage contract, DS-7 refusals, DS-8 findings, DS-9..12 Round 1)
- Supplemental Task Artifacts: `analysis.md`, `structure-register.md`, `follow-ups.md`, `solution-handoff.md`; `evidence-decision-010.md` (DEC-010)
- Design Review Report: `design-review-report.md` (ARCH-REV-002 Pass)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (IR-002; checks IMP-01..IMP-12)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-002 Pass 10/10, CR-001 resolved; CRR-003 failure-origin review, FU-009 unrelated)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record: `N/A — not applicable` (no delivery re-entry)
- Relevant Delivery Revision IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-002`
- Current Investigation Round: 2
- Trigger: CRR-003 at 646978f38d returns the baseline failures for out-of-scope disposition. Initial trigger: `/code_reviewer` "Code review Pass" for CRR-002 (reviewed Medium/High route), then `/solution_designer` evidence decision DEC-010 (Option 3).
- Prior Investigation Reviewed: API-REV-001 at 5d6048ca90, including Cases, AC proof, API-08b controls and IMP-08 baseline.
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

The ticket adds two things and changes nothing else.

1. **A repository gate** `pnpm check:module-cycles [--ticket | --base <commit-ish>]` (root `package.json:11` → `scripts/module-cycles/check.mjs` plus six helper modules and six test files, 89 tests). It reads committed Git trees only (never the working tree, never fetches, never writes), builds the folder-import graph of 17 source scopes at depths 1, 2 and 3 for a base and a candidate revision, and blocks (exit 1) on any reciprocal folder pair in the candidate that the base does not have. It exits 2 for every case it cannot compare. Group, flip, computed-site, asset and package-direction changes are review findings that never change the exit code.
   - Stage contract: ticket stage = the single `merge-base --all` of `origin/personal` and HEAD, valid for pre-integration ticket evidence only; strict (default) = the fetched `origin/personal` must be an ancestor of HEAD (for any base refresh and at delivery); `--base` = diagnostic only.
   - CR-001 fix: an `@/ @@/ ~/ ~~/` alias outside `autobyteus-web` exits 2 instead of silently dropping the edge.
2. **Round 1 product change** (`10898b3806`): three `import type { ApplicationExecutionContext }` specifiers in `autobyteus-server-ts/src` now name `@autobyteus/application-sdk-contracts`. Server depth-1 pairs 79 → 77 (total 97 → 95); depth 2 and 3 unchanged; emitted JavaScript identical.

DEC-010 (Option 3): the build-only hosted release run needs a push of the unmerged ticket branch and a CI dispatch. The user has not authorized either. No push, no dispatch, no waiver here: my local proof stands on a fresh frozen-install clone, the Linux ARM64 job's commands, repository hygiene and licensing, workflow-scope inspection, and IMP-05/IMP-10. The hosted five-target run is `Not Tested here — required at Delivery, DEC-010`, carried through code review to Delivery before the merge.

Still mine per the code review and design: the `TESTING.md` cheap-gates entry (own `docs(testing)` commit), the isolated whole server E2E from the repository root, the fresh-clone frozen-install run of the gate, and the strict run on a scratch integrated commit against the freshly fetched `origin/personal` (Delivery reruns it on the real integrated commit).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-006 (stage runs and reading exact new/removed pairs), UC-007 (cannot-compare refusals), UC-008 (findings that never fail), UC-001/002/005 (measurement reconciles with the pinned analysis), UC-009 (three consumers), UC-010/011/012 (unchanged behavior), UC-004 (existing contributors build and test).
- Real-use scenarios added from the implemented behavior, each entering through the real trigger (`node <tool>/check.mjs` or `pnpm check:module-cycles` with cwd in the repository):
  - A contributor adds one import that closes a reciprocal pair at depth 1, at depth 3 only, as a type-only edge, as a web `@/` alias import, inside the 17-file server cycle group (UC-006) on the real 4,676-file repository.
  - A contributor swaps one pair for another (exchange) or removes a pair then adds it back (UC-006).
  - A contributor adds a three-way loop or a computed `import(expr)` or a tracked asset: findings, exit 0 (UC-008).
  - Two ticket branches each add one direction of a loop: each passes its ticket stage, the integrated commit fails the strict stage (UC-006 combined-only walk, DS-6b).
  - A fetch moved the target past the ticket: ticket stage still compares against the unique shared base and passes; strict refuses (exit 2) until the base is refreshed (UC-006/007).
  - A reviewer runs the gate on a dirty checkout, a shallow or unrelated history, a missing target or an unresolved import, then fixes it and reruns (UC-007).
  - A fresh clone with only `pnpm install --frozen-lockfile` runs the gate (UC-006; DESIGN rule 12).
  - Existing contributors build and test (UC-004): the whole server E2E suite and the desktop Linux ARM64 job in a fresh clone.
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None` so far.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): editing the tool inside the candidate to grant itself an allowance is covered by the design as a designed refusal (the report file or a baseline file cannot allow); the tool reads its own code from the checkout and does not read allowances from the candidate. Hand-forging Git refs is not a supported use.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-006 stage gate | New | design DS-6a/6b, AC-006 | Own reruns on the real repo and scratch clones (API-02, API-04x, API-05, API-09); tool suite (API-01) |
| UC-007 refusals | New | DS-7, AC-007 | API-04f refusals with recovery; API-01 |
| UC-008 findings | New | DS-8, AC-008 | API-04d, API-04e; API-01 |
| UC-001/002/005 measurement | New | AC-001/002/005 | Pin reconcile (API-03), repeat/determinism (API-02) |
| UC-009 three consumers | Changed | AC-009 | `git show 10898b3806` diff review, gate delta on the real commits (API-02c), reuse IMP-04a for the exact pre-change base |
| UC-010/011/012 | Passing through | AC-010 | Emit parity (API-10), typechecks (reuse IMP-06), whole server E2E (API-08), reuse IMP-08/IMP-09 for the named unit and integration files |
| UC-004 build and test | Passing through | TESTING.md | Fresh-start Linux ARM64 job (API-07), hygiene/licensing (API-11) |
| Root `package.json` script and `scripts/**` (build inputs) | Changed | TESTING.md "Fresh-start build" | Fresh-clone frozen install (API-06) and the Linux ARM64 job (API-07) |
| `TESTING.md` cheap-gates entry | Changed (mine) | design file table | Edit and verify the documented command works literally (API-12) |
| Hosted five-target build-only run | New obligation | DEC-010 | `Not Tested here — required at Delivery, DEC-010` |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes | three erased type specifiers in `autobyteus-server-ts/src` | emit parity IMP-05, typechecks IMP-06, server unit and integration IMP-08/09, whole E2E | none at runtime (type-only, same JS) | whole server E2E (API-08) |
| API / transport / contract | No | none; no wire, GraphQL, REST or SDK change | n/a | n/a | n/a |
| Frontend component / state | No | web scope is read by the gate only | web guards IMP-07, web typecheck IMP-06b | none | none |
| Browser integration / user journey | No | no UI | n/a | n/a | Not Required |
| Authentication / session / permissions | No | none | n/a | n/a | n/a |
| Desktop renderer / web-equivalent UI | No | none | n/a | n/a | n/a |
| Desktop shell / Electron-specific integration | No | only the packaging inputs (`package.json`, `scripts/**`) | fresh-start build | runner-specific macOS/Windows/x64 conditions | Linux ARM64 job locally (API-07); hosted run is Delivery's (DEC-010) |
| Process / lifecycle | Yes | a new offline CLI gate (child `git` processes, one Node process) | tool suite, real-repo runs | repeated-run determinism, runtime and memory on the real repo | API-02, API-04g |
| Persisted-data transition | No | none | n/a | n/a | n/a |
| Worker / queue / distributed coordination | No | none | n/a | n/a | n/a |
| External integration | No | Git only; no network, no fetch | tool suite | strict stage against a real fetched target | API-09 (fetched, scratch merge) |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-analysis`, branch `codex/module-dependency-analysis`, HEAD `972ad19e5c` (docs-only on the reviewed `5e9c82c2cd`; the tool, product and `package.json` files are identical to `0e0ce86738`/`b5dddcd189`, checked with `git diff --name-only 5e9c82c2cd HEAD`: three ticket documents only).
- Project type and runtime stack: pnpm monorepo, Node 22.23.5 (the repository's version), TypeScript, Nuxt/Electron web, Fastify/GraphQL server, Go installer unit; pnpm 10.28.2 through corepack.
- Project testing guideline path(s): `/home/autobyteus/workspace/.codex/worktrees/module-dependency-analysis/TESTING.md` (root; no closer `TESTING*.md` applies to `scripts/` or the three server files).
- Conflicting, missing, or unclear project instructions: (1) the TESTING.md cheap-gates paragraph has no entry for the new gate (my work, API-12). (2) The fresh-start section names the Linux job steps; the clone's local-path origin is not authoritative for `origin/personal` (set `refs/remotes/origin/personal` explicitly; recorded in API-06). (3) The checker's six test files have no package script; their command is in each file header (`node --test scripts/module-cycles/*.test.mjs`); recorded as a residual risk, not a defect.
- Changed build-input paths (`git diff --name-only origin/personal...HEAD`, non-ticket paths): root `package.json` (new `check:module-cycles` script, not a `test:*` line), `scripts/module-cycles/**` (matches `scripts/**`), the three server `src` files (a new import of the workspace package `@autobyteus/application-sdk-contracts` in files the server build type-checks), `docs/design-cases.md` (not a build input). Fresh-start build cases: API-06 (frozen install and gate in a fresh clone) and API-07 (the Linux ARM64 job's steps in order). Hosted release workflow: `Not Tested here`, DEC-010.
- Required environment variables or secrets available: `N/A` (no provider key needed; no secret read). The build-only trust step writes a disposable key pair into a temporary directory; `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace` is set for the build as the guideline says.

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `AGENTS.md` (repo root) | project rules | read DESIGN.md/TESTING.md/RELEASE.md; no provider keys needed; never read keys from `.env` |
| `TESTING.md` "Cheap gates and whole suites", "Fresh-start build", "Environments", Rules 12, 14 | validation layers | cheap gates first; one heavy run at a time; whole server E2E is root `pnpm test:e2e`; Linux ARM64 job recipe; commit TESTING.md changes as `docs(testing): …` |
| `DESIGN.md` rule 12 | a gate change needs a clean-clone run and the build-only release run before merge | clean-clone run is mine; hosted run is Delivery's (DEC-010) |
| `RELEASE.md` "Build-only release run" | `pnpm release:test --ref <branch>` | needs a pushed ref and a dispatch: not done here (DEC-010) |
| `.github/workflows/release-desktop.yml` | job order | `prepare-release` runs hygiene and licensing repo-wide; `build-linux-arm64` steps: frozen install, trust, `node --test scripts/desktop-package/*.test.mjs`, `go test ./...`, `pnpm build:electron:linux:arm64`, sign/verify build-only, verify layout/file/metadata, clean-image (needs Docker), Prisma engines, packaged server startup. No job reads `scripts/module-cycles`. |
| root `package.json` | scripts | `check:module-cycles`; `test:e2e` = `pnpm --filter autobyteus-server-ts test --run tests/e2e` |
| `scripts/module-cycles/*.test.mjs` headers | tool tests | `node --test scripts/module-cycles/*.test.mjs` |
| `implementation-handoff.md` Checks Run, `code-review-report.md` CRR-002 | reusable results | see Existing Durable Coverage Inventory and the Reused cases |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Checker CLI | worktree or scratch clone (cwd = repository under test) | `node <wt>/scripts/module-cycles/check.mjs [...]` or `pnpm check:module-cycles` | one process, offline, child `git` | exit code and the first lines of the report | none (no daemon) |
| Scratch clones | `/tmp/api98/…` | `git clone --no-local <wt> <dir>` + `git update-ref refs/remotes/origin/personal a8d348cd22` | full history, no install needed for scenarios (tool loads its parsers from the tool checkout) | `git rev-parse HEAD` | `rm -rf /tmp/api98/…` after the evidence commit |
| Fresh-start clone | `/tmp/api98/fresh/clone`, owned by uid 65534 | clone as root, `chown`, then `setpriv --reuid=65534 --regid=65534 --clear-groups` runs the recipe | non-root as the guideline requires (27 of 84 desktop-package units fail as root); `HOME=/tmp/api98/fresh/home`; Go 1.27.4 from the module cache with `GOTOOLCHAIN=local` | the recipe's own step lines | `rm -rf /tmp/api98/fresh` |
| Whole server E2E | worktree root | `env -i PATH="$PATH" HOME=<temp> TMPDIR=/tmp USER=root pnpm test:e2e` | started in the background; `uptime` checked first | vitest summary | in-suite temp dirs; none left |
| Docker | none | n/a | not installed here | n/a | the clean-image step is `Not Tested` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Real repository graph at `a8d348cd22` and `972ad19e5c` | the repository itself | read-only; edits happen only in scratch clones | scratch clones removed; evidence logs kept |
| Probe commits (one added import line in a source file) | the scenario driver writes and commits them in a scratch clone | never in the ticket worktree; no push | removed with the clone |
| Disposable build trust key pair | `prepare-build-trust.mjs build-only <dir>` | temporary directory, never committed | removed with `/tmp/api98/fresh` |
| Server E2E data | the suite's own temp dirs under a temp `HOME` | `env -i`; the user's server on ports 8000/8001 and its data are not touched | removed with the temp HOME |

## Persisted Data Transition Coverage Basis (When Applicable)

`N/A — not applicable`: no stored data, schema or file format changes (REQ-010; design `Not Affected`). The checker writes nothing (proved in API-04f by `git status` before and after, and by the tool's own test).

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `scripts/module-cycles/check.test.mjs` (14 tests) | stage contract, refusals, no writes, no run of source, report determinism, exit mapping | AC-006/007/008, DS-6a/6b/7 | Still Valid | read test names; rerun in API-01 | Rerun; no change |
| `scripts/module-cycles/compare.test.mjs` (22) | new pair at every depth, exchange, returning, rename, type-only, groups by membership, findings never fail | AC-006/008 | Still Valid | API-01 | Rerun |
| `scripts/module-cycles/dependency-graph.test.mjs` (11) | pair identity, SCC, scopes, witnesses | AC-001/002 | Still Valid | API-01 | Rerun |
| `scripts/module-cycles/git-snapshot.test.mjs` (14) | strict ancestry, ticket unique merge base, shallow/unrelated/multi-base refusals, dirty/unmerged, no option injection | AC-006/007 | Still Valid | API-01 | Rerun |
| `scripts/module-cycles/imports.test.mjs` (12) | T/V/D classification, re-exports, import-equals, computed sites, `.vue` | AC-006/008 | Still Valid | API-01 | Rerun |
| `scripts/module-cycles/source-index.test.mjs` (16) | path policy, 17-scope inventory, alias refusal (CR-001), manifests | AC-007 | Still Valid | API-01, IMP-12 | Rerun; no change |
| `autobyteus-server-ts/tests/unit/agent-collaboration/configured-agent-execution-handle.test.ts`, `…/agent-tools/mcp/agent-tool-mcp-session-service.test.ts`, `…/services/published-artifacts/published-artifact-publication-service.test.ts`, `…/application-orchestration/application-published-artifact-relay-service.test.ts` | the three consumers' behavior | UC-010/011/012, AC-010 | Still Valid (no assertion touches the import source) | IMP-08 | Reused (IMP-08) and complemented by API-10b; unit files are not E2E |
| `autobyteus-server-ts/tests/integration/agent-team-execution/agent-team-run-manager.integration.test.ts`, `…/agent-tools/mcp/application-agent-tools-mcp-routes.integration.test.ts` | Team activation callback wiring, application tool routes | UC-010/011, AC-010 | Still Valid | IMP-09 | Reused |
| `autobyteus-server-ts/tests/architecture/**` | import-direction guards | UC-004 | Still Valid | IMP-08 | Reused |
| `autobyteus-server-ts/tests/e2e/**` (whole suite) | built-server user journeys | UC-004, AC-010 | Still Valid | runs in API-08 | Run |
| `scripts/desktop-package/*.test.mjs`, `autobyteus-web/linux-install` Go tests | release job's units | UC-004 | Still Valid | API-07 | Run |

## Planned Cases

All runs `env -u NODE_ENV` (the container sets `NODE_ENV=production`) or `env -i`, Node v22.23.5, offline unless stated, from the ticket worktree unless the case says a scratch clone. Evidence goes to `evidence/API-*` with a header.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | UC-006/007/008; AC-006, AC-007, AC-008 | tool suite | Existing Test | `node --test scripts/module-cycles/*.test.mjs` | own rerun at HEAD (89 tests) |
| API-02 | UC-006; AC-006, AC-001 | real repo, three gate modes | Existing Test (the real command) | `pnpm check:module-cycles --ticket`; `pnpm check:module-cycles`; `pnpm check:module-cycles --base 10898b3806^` (Round 1 delta); repeat each once and `diff` the two outputs | exact report scope/target/base/candidate/counts; deterministic repeat; the Round 1 79 → 77 delta on the real commits |
| API-03 | UC-001/002/005; AC-001, AC-002, AC-005 | tool vs pinned analysis | Temporary Probe (ticket's own reconcile) | `node tickets/in-progress/module-dependency-analysis/evidence/reconcile-pin.mjs a8d348cd22` | independent rerun at HEAD of the pin reconcile (595 pair identities, 8,164 folder edges, 85 group views) |
| API-03b | UC-001–005; AC-001–005 | existing analysis | Temporary audit | derive reciprocal keys independently from the directed edges TSV, verify classification counts and witnesses, recount register sizes against pin, trace ranked example and decision | reconciler checks the graph but not editorial crosswalk or size rows |
| API-04a | UC-006; AC-006 | scratch clone of the real repo | Temporary Probe | scenario driver: add one value import that closes a depth-1 pair between two real server folders; commit; `--ticket` → exit 1, `NEW … depth 1` with both directions' source lines | one new pair at real scale |
| API-04b | UC-006; AC-006 | same | Temporary Probe | pair at depth 3 only; a type-only closing edge; a closing edge inside the 17-file server cyclic group; an exchange (remove one pair's edge, add another); a returning pair; a renamed folder carrying a removed pair's edges | each must exit 1 (the removed side listed only) |
| API-04c | UC-006; AC-006, REQ-006 | same, web scope | Temporary Probe | closing edge written with an `@/` alias in `autobyteus-web` → exit 1 on the web scope | alias-resolved edge counts |
| API-04d | UC-008; AC-008 | same | Temporary Probe | a three-way loop with no pair; a new computed `import(expr)`; a new tracked asset import; an equal-size group member swap; a type-to-value flip: exit 0 with findings printed | warnings never block |
| API-04e | UC-006/007; AC-006, AC-007, DS-6b | two scratch branches | Temporary Probe | branch X adds A→B, branch Y adds B→A (each from the ticket base). `--ticket` on X and on Y → exit 0 each; the merged commit `--ticket` → exit 1 (it contains both); target moved: advance a scratch `origin/personal` past the base: `--ticket` on X still exit 0 and compares against the shared base; strict on X → exit 2 (target not contained) | combined-only regression and moved-target walk |
| API-04f | UC-007; AC-007 | same | Temporary Probe | modified tracked source; untracked source; unresolved relative import; alias outside web; missing target ref; unrelated history; shallow clone; malformed TypeScript; unsupported package layout; each exit 2 with an actionable stderr line and empty stdout; fix the cause and rerun → exit 0; `git status --porcelain` and file list unchanged before/after (no writes); a candidate report/baseline file grants nothing | refusals and recovery |
| API-04g | UC-006; AC-006 | real repo | Temporary Probe | wall time and peak RSS (via `/proc` sampling or `node --max-old-space-size`) of strict and ticket runs on the 4,676 files; ten repeated runs identical | operability |
| API-05 | UC-006/009; AC-009 | Round 1 diff | Temporary Probe | `git show 10898b3806 --stat -p` → three specifiers; `git diff --name-only 10898b3806^ 10898b3806` = three files; `rg` the new imports are `import type` and the package is the declared dependency | isolated commit |
| API-06 | UC-006; AC-006, DESIGN rule 12 | fresh clone | Journey (clean-clone gate) | `git clone --no-local <wt>`; `git checkout 972ad19e5c`; `git update-ref refs/remotes/origin/personal a8d348cd22`; `pnpm install --frozen-lockfile` alone; then `pnpm check:module-cycles --ticket`, strict, `--base HEAD`; then again after the build (API-07) | the gate runs from a runner-like start |
| API-07 | UC-004; build input | Linux ARM64 desktop job, fresh clone | Journey | the job's steps in order (recipe from the autobyteus-83 API-42 scripts at `51558b35a8`): hygiene, licensing, frozen install, trust build-only, `node --test scripts/desktop-package/*.test.mjs`, `go test ./...`, `AUTOBYTEUS_BUILD_FLAVOR=personal pnpm build:electron:linux:arm64`, build-only sign and verify, layout, `file`, updater metadata, Prisma engines, packaged server startup; run as uid 65534 | build inputs matched; clean-image step needs Docker → `Not Tested` |
| API-08 | UC-004, UC-010/011/012; AC-010 | whole server E2E | Existing Test | `env -i PATH="$PATH" HOME=<temp> TMPDIR=/tmp USER=root pnpm test:e2e` from the worktree root, background | TESTING.md whole-suite rule; unchanged behavior |
| API-09 | UC-006; AC-006 | integrated commit | Journey | `git fetch origin personal` (done: `a8d348cd22`), then in a scratch clone `git merge --no-ff origin/personal` (a no-op or a trivial merge: the target is already an ancestor), strict `pnpm check:module-cycles` → exit 0; plus a simulated moved target in API-04e | strict stage on the integrated commit; Delivery repeats it on the real one |
| API-10 | UC-009..012; AC-010 | emitted JavaScript | Temporary Probe (ticket's own) | `node tickets/in-progress/module-dependency-analysis/evidence/emit-parity.mjs 10898b3806^ 10898b3806` | confirms identical emit myself |
| API-10b | UC-010/011/012; AC-010 | actual handle, MCP service, publication | Temporary focused probe | use the existing server unit fixture builders in a scratch copy; exercise configured bound/unbound activation plus session snapshot and publication precedence | IMP-08/09 assert adjacent behavior but not all passed context fields. Design excludes changes to product tests; no durable edits. |
| API-11 | UC-004; hygiene | repository | Existing Test | `python3 scripts/check_repository_artifact_hygiene.py`; `python3 scripts/check_licensing.py`; `PATH=/root/.local/bin:$PATH scripts/check_secrets.sh origin/personal..HEAD` if present; workflow grep for `module-cycles` | the release workflow's repo-wide steps |
| API-12 | UC-006; REQ-006 | `TESTING.md` | Durable (doc) | edit the cheap-gates paragraph with the design's wording; run the documented commands literally | project document owned by me |
| IMP-06a/06b, IMP-07, IMP-08, IMP-09, IMP-10 | UC-009..012; AC-009, AC-010 | typechecks, guards, unit and integration suites, SDK resolution | Reused | implementation check IDs | run on `10898b3806`/`0e0ce86738`; `git diff --name-only` since then touches only `scripts/module-cycles/**` and ticket documents (`scripts/` is outside all those suites); the product tree is unchanged |
| API-13 | AC-006; DEC-010 | hosted build-only release run | (not run) | `pnpm release:test --ref codex/module-dependency-analysis` | `Not Tested here — required at Delivery, DEC-010` |

- Test progress log needed: `Yes` (more than one case and several long runs): `api-e2e-test-progress.md`.

## Durable Coverage To Add

`None` planned. The tool already has 89 durable tests over temporary Git repositories for every contract in AC-006..AC-008. My real-repository scenarios are temporary probes: their value is scale and the real command, and committing a scenario driver as a test would add a 4,676-file clone to the project's suites, which the design rejected (the pin reconcile is "never a test dependency"). If a probe finds a gap the 89 tests do not catch, I add a focused durable test to the matching `*.test.mjs` and record it here.

## Durable Coverage To Update

`None` planned. (`TESTING.md` is a project document, not test code: API-12.)

## Durable Coverage To Remove

`None`. No existing test asserts the old import path of the three consumers (verified with a search for the three file names and `application-orchestration/application-execution-context` in tests).

## Desktop Application Validation Plan (When Applicable)

`N/A — not applicable`: no shell or renderer change. The packaging build-input rule is met by API-07 only.

## Live Environment And Fixture Plan (When Broader Validation Is Likely)

- Startup order and commands: no live service is started except the whole server E2E suite's own in-process or built servers (API-08) under a temp `HOME` and its own ports.
- Environment choices that materially affect the run: `env -i` with a temp `HOME`; `NODE_ENV` unset; `GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace` for the build.
- Health / readiness checks: the suites' own signals.
- Seed data / fixtures: none beyond the suite's.
- Test identities, authentication, permissions, or session state: none.
- Requirement-linked journeys or scenarios: see Planned Cases.
- Evidence to capture: command output with headers under `evidence/`.
- Owned processes and temporary state to clean up: `/tmp/api98`, `/tmp/api98-bin`, the scratch clones and the E2E temp `HOME`. The user's server on port 8000 and port 8001, and other users' processes, are never touched.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| Hosted five-target build-only release run (`pnpm release:test --ref codex/module-dependency-analysis`) | needs a push of an unmerged branch and a shared-CI dispatch; the user has not authorized either (DEC-010) | Low: no workflow, packaging or dependency change; no release job reads the gate; three erased type specifiers; local Linux ARM64 run covers the build | No (needs the user's authorization; Delivery runs it) | `Not Tested here — required at Delivery, DEC-010`; Delivery holds before merge if it is missing or fails |
| macOS ARM64/x64, Windows x64 and Linux x64 desktop jobs | other operating systems/architecture or runner secrets | Low (same reason) | No | covered by the hosted run at Delivery |
| Linux ARM64 "runs in a clean Ubuntu image" step | needs Docker; not installed | Low | No | covered by the hosted run at Delivery |
| Real `git fetch` against GitHub by the gate | the gate never fetches by design; the fetch is the operator's step (done once by me, read-only) | none | No | Delivery fetches before its strict run |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| None found so far | — | — | — |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No` (except the `TESTING.md` project document, API-12)
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: DEC-010 decides the hosted run (Option 3, Delivery owns it); API-13 stays `Not Tested here`, which is not an accepted risk and is not a waiver.

### Execution refinements

Use a shared object store with sparse checkout for disposable API-04 trees (ordinary independent index and refs; full committed trees still scanned); reserve the independent full clone for API-06/07/09. Use the same reviewed checker throughout. Targeted type/value, membership and Git stage fixtures do not load or start product code. API-03b and API-10b added to check the register and the exact context fields that IMP tests do not assert directly; product tests stay unchanged per DS-9–12.

Fresh-start candidate is 866d1a5c07 (exact verified W plus the separate TESTING.md change, no other files); keep checkout pinned even if further reports follow. Use the actual workflow commands via PyYAML rather than relying on an earlier ticket recipe. Tool and download caches only (pnpm, Electron, Go, Prisma, Node headers); no project outputs. Use the signed Ubuntu package libarchive-tools extracted under /tmp, no host install.

### API-08 control plan (FU-009)

The whole-server run reached the known NAS-07/11 and NAS-29 Docker mismatch. Add **API-08b**: repeat just the failing server files unmodified under isolated env and, where needed, do a matched control with only the documented host fact varied. For NAS use a temporary sibling test with Vitest returning noncontainer from the host detector; never alter the host marker or running node. Use an unprivileged user for permission controls. Compare with NA-3/NA-4, earlier autobyteus-55 FU-012, 90 FU-006 and 83 FU-017. This is diagnostic, not replacement of observed whole-suite failures; FU-009 linked by Solution Designer to autobyteus-16.

API-08 also showed E-002/E-004 in remove-built-in-project-task-manager-startup (autobyteus-83 FU-017). API-08b permission control: keep uid, paths and fixtures identical; remove only the process's discretionary-access override capability with setpriv so the test's chmod actually takes effect. No privileged change to the host. For other causes narrow further after the suite.

### API-REV-002 — disposition following CRR-003

Rechecked the four API-08 failures against API-08b, the eleven IMP-08 failures against the original baseline evidence and CRR-003, and FU-009 (autobyteus-16). Out of scope; neither a prerequisite nor an unverified risk in this ticket. No new or removed scenarios. Only code-review-report.md and code-review-revision-record.md differ from 5d6048ca90; only ticket documents differ from the frozen-install candidate 866d1a5c07. All recorded checks, including Linux ARM64, stand on the same product, tool, fixture, configuration and package inputs. No suite or build rerun, no changes to test code. Keep the ticket-stage gate on the disposition commit and the separate strict and hosted pre-merge requirements.
