# Implementation Handoff · autobyteus-152 (Round 35) · dead-exports-sweep-4

T = `/home/autobyteus/workspace/.codex/worktrees/dead-exports-sweep-4/tickets/in-progress/dead-exports-sweep-4`, S = `autobyteus-server-ts`.

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected by the user's standing rule; Pass. Code review is also the user's standing rule.
- Requirements doc: `T/requirements-doc.md` (Approved SR-001, revised by SR-003; figures follow the base since SR-004)
- Investigation notes: `T/investigation-notes.md` (E1–E16)
- Solution revision record: `T/solution-revision-record.md`
- Design spec (required on every route): `T/design-spec.md`
- Supplemental task artifacts: `T/solution-handoff.md`, `T/follow-ups.md`, `T/evidence/SD-01` to `SD-06`, `AR-01-probe-fix.diff` (contained in SD-01)
- Design review report: `T/design-review-report.md`
- Architecture review revision record: `T/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A

## Current Implementation Summary

1. `ba097ec5c5`: `evidence/SD-01-trial.diff`, unmodified (28 files, +176/−218). 22 `export` keywords dropped, one never-called function deleted, unread fields, unset and test-only options and one dead branch removed.
2. `51170bb4f2`: beyond SD-01, test files only (3 files, +17/−16). Six things in the sweep's own test files that nothing used, all older than the round: five defaulted parameters no call passed (`waitFor`'s `timeoutMs` in two files, `until`'s `boundMs`, `writeAgent`'s `instructions`, `writeTeam`'s `members`) and the fake parent watch's `onError`, stored and never read. The design's test-file check let them pass as "defaults"; Core Principle 17 counts an option with one value in use, and autobyteus-153's CR-001 was that class. No assertion changes; the files the writers produce are byte-for-byte the same.

`origin/personal` was merged in twice by the Solution Designer, last `7c1708ef9f` (`d90c7f040b`), with no conflict. Total against it: 28 files, +193/−234; source 20 files, +33/−94, the lines of SD-01.

- Implementation cycle: `Initial`
- Implementation revision record: `T/implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`–`SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review / API-E2E / delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: design-spec "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 20 source files that only lose lines nothing uses; emitted JavaScript differs only as AC-002 says (IMP-02); no stored data, contract, build input or folder pair changes.
- Selected route: `Code Review`. Small/Low would go directly to API/E2E; the user's standing rule requires an independent code review first.
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Interfaces show only what production uses | the 20 source files | Done. In the two folders only the 10 test-only export names remain (DEC-002) |
| UC-002 | Loading, reloading and reading definitions unchanged | reloader, store, folder readers | Same emitted statements; reloader uses its two constants and its own folder check directly |
| UC-003 | File events and the 300 ms catch-up unchanged | folder watcher, feed composition | The watcher keeps its own `ready` and `error` listeners; only the two that settled the removed promise went |
| UC-004 | A broken AgentOrg is refused or listed as before | `org-md-parser.ts`, config parser | Messages, `code` and `name` unchanged; every caller passes the path |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. The six test-only removals are in files the ticket already edits.

## Key Files Or Areas

- `S/src/agent-package-definitions/`: `monitor/agent-package-folder-watcher.ts`, `services/agent-package-definition-reloader.ts`, `services/agent-package-definition-store.ts`
- `S/src/agent-org-definition/utils/org-md-parser.ts`; `S/src/compositions/agent-package-definition-feed-composition.ts`
- Tests with more than a one-line change: `package-auto-refresh.integration.test.ts` (`watchesReady`), `agent-package-definition-reloader.test.ts` (fake clock, real folder), `agent-package-folder-watcher.test.ts`

## Important Assumptions

- The merge's suites, gate, scans, unused names, cycle pairs and server build were measured by the Solution Designer on `d90c7f040b`; `f6f5405ba5` adds ticket documents only, so they hold (E16, SD-02, SD-04).

## Known Risks

- `package-auto-refresh.integration.test.ts` depends on production opening its watches with `chokidar.watch`; it fails if no real watch is open.
- The reloader's cap case waits in real time for the announcement (10 of 10 repeats in SD-04).
- Left in the test files on purpose: helper parameters that always get the same literal (`teamId(org, local)` in the correlation test, `team(name)` in the store test), which name a fixture value at the call; and the processors test's partial file-store fake, whose methods some cases never call.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: removal of unused code, no behaviour change
- Reviewed root-cause classification: code that production does not use
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: the whole-file scans give the hits the design rules on (SD-02, IMP-01).

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: FU-001 and FU-004 (from design); none new
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied during implementation: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Size guardrails: `Yes`; the largest changed source file is the watcher at about 400 non-blank lines, and every source file only shrank
- Notes: DEC-005's three options that only tests set (`createWatcher`, `createParentFolderWatch`, `logger`) stay.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected`
- Design-spec decision reference: "Data Contract"
- Implementation follows the approved decision: `Yes`

## Environment Or Dependency Notes

- `PATH=/tmp/pnpmbin:$PATH` (`corepack enable --install-directory /tmp/pnpmbin pnpm`); `gitleaks` is in `/root/.local/bin`.
- `origin/personal` is now 2 commits past the merged base (`4e280e8809`, the application SDK 0.10.0 release: SDK packages and one doc). Not merged here; delivery re-fetches.

## Test Impact Plan

First written at `caa4f53225`, before changing code, on base `989c02b4ef`. Updated 2026-12-29 at `f6f5405ba5` for base `7c1708ef9f`: 44 suites (`definition-nonmutation-startup` went with the old migrations, `github-private-repository-graphql` moved to `tests/e2e/github-connection/`) and the reorganized catalog, where the Org definition tests are now `team-org-definitions` and `orgs` holds runs only.

**Change.** `SD-01` unmodified plus the test-only commit above: 20 source files and 8 test files. No behaviour change.

Picked groups (`TEST-CATALOG.md`):

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `team-org-definitions` | changes in `agent-org-definition`; one of its tests changes | — |
| `agent-packages` | changes in `agent-package-definitions` and its feed composition; six of its tests change | — |
| `agent-definitions` | one of its tests changes; the agent definition service reads through the changed store | — |
| `others` | every ticket | — |

Also required by TESTING.md ("Choosing the path"): `pnpm test:conversation-order`, because `test-support/conversation-order` imports 16 of the 20 changed source files; and both typechecks.

Kind 9 ("the server composition") was considered and not picked: the one composition edit removes an input no caller passes, so the composed objects and the startup order are unchanged. The suites that compose the feed are in `agent-packages`.

Unaffected areas: the groups not picked.

- Their suites that import a changed file are among the 44 suites of `evidence/SD-03-test-files.txt`, which ran; their other tests import no changed file, and nothing they can execute differs: `orgs`, `github-connection`, `memory`, `agent-runs`, `server-lifecycle`, `skills`.
- No changed file, name, value or input of theirs: every other group.

Search. Every name the change removes or renames, in test, spec and `test-support/` files of the whole repository (run on `989c02b4ef`; E16 covers what came in since):

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| the 23 un-exported or deleted names | `git grep -lw <name>` | none |
| `isFolderRoot`, `parseOrgMd` | `git grep -cE` | none |
| store `getDefinition` | `git grep -E 'store\??\.getDefinition\('` | the 5 files SD-01 updates |
| `orgDir` of a source-paths object | `git grep -E '(source\|sources\[n\]\|paths\|owned)\.orgDir'` | no property read; one whole-object `toEqual` (the correlation test, updated) |
| `whenReady` | `git grep -cw` | the watcher unit test and `package-auto-refresh` (both updated); web specs use Electron's or their own `whenReady` |
| `catchUpDelayMs`, `isRootPresent`, the reloader's `settle*Ms` | `git grep -cE` | the watcher and reloader unit tests (updated); the `skill-update-notices` tests name that owner's own options (FU-004) |
| Org service `reloadAgentPackageDefinitions` | `git grep -E` for an Org-service receiver | none; the other hits call the agent service or the GraphQL mutation |
| store entry `kind`, `folder` | `git grep -E` on the store's four read methods | none |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| reloader, store, `definition-avatar-readers`, `definition-folder-readers` unit tests; `agent-definition-service-processors.test.ts` | `agent-packages`, `agent-definitions` | `Needs Update` (done) | AC-001, REQ-003 | `getDefinition` goes |
| `agent-package-definition-reloader.test.ts` (also) | `agent-packages` | `Needs Update` (done) | AC-004 | the three test-only options go: fake clock, real folder |
| `agent-package-folder-watcher.test.ts` | `agent-packages` | `Needs Update` (done) | AC-001, AC-004 | `whenReady`, `catchUpDelayMs` go |
| `package-auto-refresh.integration.test.ts` | `agent-packages` | `Needs Update` (done) | AC-004 | `whenReady` goes; waits for the real chokidar watches |
| `agent-org-owned-definition-correlation.test.ts` | `team-org-definitions` | `Needs Update` (done) | AC-001 | `orgDir` goes |
| the other 36 of the 44 suites | several | `Still Valid`; ran (IMP-07) | AC-003 | they import a touched module or reach this code |
| the 78 server files of the picked groups that are not among the 44 | the four picked | `Still Valid`, run (IMP-08) | REQ-002 | picked groups; `RUN_AGY_FAILURE_E2E=1` so the gated team- and personal-tool suites run; the live GitHub import suite stays off |
| `pnpm test:conversation-order` | `others` | `Still Valid`, run (IMP-09) | UC-002 | imports 16 changed files |
| `pnpm test:native-input-history` | `others` | `Still Valid`, run once (IMP-10) | every ticket | did not load on the old base (autobyteus-827, FU-912-06) |
| `others`: web specs, `scripts/` tests, `autobyteus-ts` files | `others` | `Still Valid`, run (IMP-12 to IMP-14) | every ticket | picked group |
| web specs and browser probes of the three feature groups | `team-org-definitions`, `agent-packages`, `agent-definitions` | `Still Valid`, not run | — | no web spec among them imports server code and no GraphQL or wire shape changes; the web typecheck runs |
| new tests | — | none to `Add` | — | no new behaviour |

- Selected to run: IMP-01 to IMP-15.

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `agent-packages` | 29 → 29 | Still one feature | Importing, reloading and listing agent packages and the definitions they bring; six files change what they read through, none is added or moved |
| `team-org-definitions` | 44 → 44 | Still one feature | autobyteus-987 formed it on 2026-12-28; its two team-tool e2e suites prove a setting of a team definition; my change drops one expected field |
| `agent-definitions` | 55 → 55 | Still one feature | The description names personal settings with an "and", TESTING.md's warning sign; autobyteus-987 and -1001 judged it one feature ("agents and the user's own changes to them"), and one changed expression here gives no new reason to split |

## Checks Run

2026-12-29, Linux aarch64, Node v22.23.5, uid 0. "iso" = `env -i`, empty `HOME`, scratch `TMPDIR`. One heavy step at a time, `--maxWorkers=2`. IMP-04 to IMP-07 are the Solution Designer's runs on the merged tree, reused: `f6f5405ba5` differs from `d90c7f040b` in ticket documents only.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | AC-001 greps; unused-name scan of the 20 source and 8 test files (own script); the designer's test-file scan | `f6f5405ba5` | iso (greps: plain shell) | the 28 files | AC-001 | Pass | [greps](evidence/IMP-01-greps.log), [src](evidence/IMP-01-unused-scan-src.log), [tests](evidence/IMP-01-unused-scan-tests.log), [test scan](evidence/IMP-01-test-scan.log) | five greps `(no hit)`; source leads are the DEC-002 exports, DEC-005 options and E9 members; only 3 `PARAM` lines left, all same-literal fixture values |
| IMP-02 | emitted JavaScript, `7c1708ef9f` against HEAD (`emit-cmp.cjs`) | `f6f5405ba5` | plain | 20 source files | AC-002 | Pass | [IMP-02](evidence/IMP-02-emitted-js.log) | 4 `(identical)` of 20; other lines are dropped `export`, the removals, and `SETTLE_*`/`isRootPresent` |
| IMP-03 | `pnpm check:module-cycles --ticket` | `f6f5405ba5` | iso | module graph | AC-003 | Pass | [IMP-03](evidence/IMP-03-cycles.log) | `depth 1 75; depth 2 217; depth 3 248`; `new reciprocal folder pairs: 0`; `review: no finding` |
| IMP-04 (reused) | `pnpm -C S typecheck` | `d90c7f040b` | designer | S src and tests | AC-003 | Pass | [SD-02](evidence/SD-02-measure.log), last section | production 0; `tests 712 in 242 (baseline 712 in 242)` |
| IMP-05 (reused) | unused names, build and tests configs | `d90c7f040b` | designer | the 28 files | AC-001 | Pass | SD-02, last section | `Unused names in the 28 files: none` |
| IMP-06 (reused) | server build | `d90c7f040b` | designer | server build | AC-003 | Pass | SD-02, last section | `server build: ok` |
| IMP-07 (reused) | the 44 suites of `SD-03-test-files.txt`, server built | `d90c7f040b` | designer, iso | suites reaching the change | UC-002 to UC-004, AC-003 | Pass | [SD-04](evidence/SD-04-suites.log), last section | `43 passed (43)`, `432 passed \| 4 skipped` (chmod cases, root); the moved suite among `Test Files 7 passed (7)` |
| IMP-08 | the 78 server files of the picked groups not among the 44, `RUN_AGY_FAILURE_E2E=1` with the scripted AGY CLI | `f6f5405ba5` | iso | definitions, packages, team and org definitions, architecture checks, e2e helpers | REQ-002 | Pass | [IMP-08](evidence/IMP-08-picked-groups-server.log) | `77 passed \| 1 skipped (78)`; `484 passed \| 1 skipped (485)` |
| IMP-09 | `pnpm test:conversation-order --maxWorkers=2` | `f6f5405ba5` | iso | changed server modules through the run stream | UC-002 | Pass | [IMP-09](evidence/IMP-09-conversation-order.log) | `Tests 85 passed (85)` |
| IMP-10 | `pnpm test:native-input-history --maxWorkers=2` | `f6f5405ba5` | iso | native input to web hydration | every ticket | Pass | [IMP-10](evidence/IMP-10-native-input-history.log) | `Tests 2 passed (2)`; it loads again on this base |
| IMP-11 | `pnpm -C autobyteus-web typecheck` | `f6f5405ba5` | iso | web, which compiles server src and fixtures | AC-003 | Pass | [IMP-11](evidence/IMP-11-web-typecheck.log) | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-12 | the 6 web specs of `others` | `f6f5405ba5` | iso | web guards and audits | every ticket | Pass | [IMP-12](evidence/IMP-12-web-others.log) | `Test Files 6 passed (6)`; `Tests 18 passed (18)` |
| IMP-13 | `node --test` on the 8 `scripts/` test files of `others` | `f6f5405ba5` | iso | repository scripts | every ticket | Pass | [IMP-13](evidence/IMP-13-scripts.log) | `# pass 116`, `# fail 0` |
| IMP-14 | the 2 `autobyteus-ts` files of `others` | `f6f5405ba5` | iso | core test setup | every ticket | Pass | [IMP-14](evidence/IMP-14-ts-others.log) | `Tests 4 passed (4)` |
| IMP-15 | test catalog, contract dist, licensing, artifact hygiene, secrets (`origin/personal..HEAD`), web-boundary, localization-boundary and literals guards | `f6f5405ba5` | iso | repository | every ticket | Pass | [IMP-15](evidence/IMP-15-gates.log) | `3779 test files in 80 groups`; `secret gate: PASS`; each guard `Passed` |

- Base merged this round: yes, by the Solution Designer (`d90c7f040b`, merged `7c1708ef9f`, E16). Rerun plan: (1) cheap checks: server typecheck and build (IMP-04, IMP-06), web typecheck (IMP-11), codegen check (`web-generated-graphql-current` in IMP-08), contract dist and the gates (IMP-15), cycles (IMP-03); (2) files resolved by hand: none; (3) this ticket's tests on incoming code: the 44 suites (IMP-07); (4) incoming tests of this ticket's files: the designer's further suites that import the two folders (SD-04) and IMP-08. Nothing else reruns.
- No failure in any run, so none to record as predating.
- Not run, and why:
  - API/E2E validation: downstream.
  - `github-agent-package-import.integration.test.ts` (the one skipped suite in IMP-08): needs live GitHub; this change does not edit it.
  - The 4 cases root skips (`chmod`): not repeated as another user on this base.
  - SD-05's mutants and SD-06's error probe: the designer's one-time checks; the lines they exercise have not changed since. The helper cleanup keeps every wait limit and fixture value.
  - Web specs and browser probes of the three picked feature groups: no web code or wire shape changes.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: server and server tests only.

## Downstream Coverage Hints / Suggested Scenarios

- Change a definition file in a registered package on a running node and read it again: the store, reloader and watcher are the changed path (REQ-002).
- Save an AgentOrg whose `org.md` or config is broken: it is refused with the same message and code (AC-002).

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes, after code review.
