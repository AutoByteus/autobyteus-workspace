# API/E2E Coverage Investigation: autobyteus-823 (test catalog and organized test library)

Order of writing: in both rounds the Independent Group Pick was recorded before I read the implementation handoff's
plan. The round 1 text was written after its cases had run, not before them as the process asks; the round 2 plan
below was written before any round 2 case ran. No durable test was added, updated or removed by API/E2E.

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (SR-011, Approved)
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md` (SR-011)
- Supplemental Task Artifacts: `catalog/`, `testing-md-proposal.md`, `test-selection-report.md`, `follow-ups.md`
- Design Review Report: `design-review-report.md`
- Architecture Review Revision Record: `architecture-review-revision-record.md` (ARCH-REV-007 Pass)
- Implementation Handoff: `implementation-handoff.md` (IR-003)
- Implementation Revision Record: `implementation-revision-record.md`
- Code Review Report: `code-review-report.md` (CRR-004 Pass)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / IDs: `N/A`
- API/E2E Revision Record: `api-e2e-revision-record.md`; current ID `API-REV-001`
- Current Investigation Round: 2
- Trigger: code review CRR-004 passed (IR-003: SR-010/SR-011 for F-1; CR-005, CR-006, CR-007)
- Prior Investigation Reviewed: round 1 (this file) and `API-REV-001`
- Latest Authoritative Investigation: this file

## Current Requirement And Design Basis

- `TEST-CATALOG.md` places every test file in exactly one of 65 groups through folder lines (REQ-001, REQ-002).
- `pnpm check:test-catalog` refuses a tree that disagrees with it (REQ-004).
- `pnpm test-catalog:files` prints a group's files with a layer key, and TESTING.md gives each key's command
  (REQ-005, UC-006: "one command gives the exact set and how to run each file").
- About 1,150 test files moved into group folders with no change of behavior (REQ-006).
- One owner builds the Studio API services object in tests (REQ-007).
- TESTING.md, three skills and three templates carry the method (REQ-008, REQ-009); a replay proves it (REQ-010).

## Supported Scenarios And Real Usage

- Designer use cases covered: UC-001 to UC-008. UC-009 is removed upstream.
- Real-use scenarios added from the implemented behavior:
  - UC-004: a librarian deletes or moves a test with plain `rm`/`mv` (not staged) and then runs the check.
  - UC-006: an engineer passes the case IDs of a group's `web-phone-case` files to the phone probe, as the key's row says.
  - UC-008: an open branch is merged after the moves (four real unmerged branches).
- Scenarios that fit no listed use case: none.
- Contrived scenarios tested: none.

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001, UC-002 (pick groups) | New | REQ-001, REQ-010 | Catalog content and the replay |
| UC-003 (record the plan) | New | REQ-008, REQ-009 | Read the documents |
| UC-004, UC-005 (add a test; check) | New | REQ-004 | Run the real commands on a scratch tree |
| UC-006 (run a group) | New | REQ-005 | Every key's command must run the files given that key |
| UC-007 (suites, probes, gates) | Refactored | REQ-006 | Same tests, same results; paths reach the same targets |
| UC-008 (merges) | Changed | design step 13 | Trial merges |
| Nuxt `ignore` widened | Changed (not in the design's file list) | handoff "Known risks" | Compare generated registrations |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | No | One comment in `person-profile-service.ts` | IMP-08 | none | none |
| API / transport / contract | No | — | IMP-08 | none | none |
| Frontend component / state | No | Nuxt `ignore` only | build, `nuxi prepare` diff | none found | CLI |
| Browser integration / user journey | No product change; probes moved | probe imports and paths | static equivalence | a moved probe or case fails at runtime | run probes |
| Authentication / session / permissions | No | — | — | none | none |
| Desktop renderer / web-equivalent UI | No | — | — | none | none |
| Desktop shell / Electron | No product change | Electron tests moved | vitest, fresh build | packaging breaks on a moved path | fresh-start build |
| Process / lifecycle | No | — | — | none | none |
| Persisted-data transition | No (`Not Affected`) | — | — | none | none |
| Worker / queue / distributed | No | — | — | none | none |
| External integration | No | live suites moved | resolution, skip counts | a moved live suite fails only when its gate is on | live (blocked by FU-008) |
| Developer tooling (the change itself) | Yes | catalog, check, files command, layer keys, test paths | tool tests, IMP checks | the tool agrees with itself but not with the real runners | CLI against each runner |

## Project Execution Discovery

- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection`; validation ran in my own
  shallow clone of `ebd6b9df3a`, not in the worktree.
- Stack: pnpm monorepo (TypeScript server, Nuxt/Electron web, libraries), Python and Go scripts, Android, iOS.
- Testing guideline: `TESTING.md` (also `DESIGN.md`, `RELEASE.md`, `AGENTS.md`).
- Conflicting or unclear instructions: the Layer keys table and the main test table disagree for the devkit (the main
  table adds `test:engine-config`; the key row does not). See API-05.
- Changed build inputs: `package.json`, `autobyteus-web/package.json`, `nuxt.config.ts`, `tsconfig.cross-package-tests.json`.
  Fresh-start build case: API-02.
- Secrets needed: none for what ran. The test vault was not used (live preflight is broken, FU-008).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` | layers, gates, E2E rules | `env -i`, temporary HOME, `--maxWorkers=2`; Layer keys table |
| `.github/workflows/release-desktop.yml` | fresh-start order | install, then `build:electron:mac`, then Prisma and terminal checks |
| `package.json` files, vitest configs | what each command selects | `test:unit` folders; devkit `test` lists files by name |
| `autobyteus-ios/project.yml` | iOS targets | the scheme holds all three test targets |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| Clone and install | scratch folder | `pnpm install --frozen-lockfile` | Node 22.21.1 | exit 0 | delete the scratch folder |
| Phone bundle + server dist | clone | `pnpm -C autobyteus-web build:mobile-web` (server built by the desktop build) | ports chosen by the probe | probe output | the probe stops its processes |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| Probe nodes and runs | the probes' own scripted runtimes | temporary HOME and data root; the user's app and `~/.autobyteus` untouched | removed by the probes and with the scratch folder |

## Persisted Data Transition Coverage Basis

`N/A` — approved decision `Not Affected`; only a comment changed in product source.

## Round 2 Plan (IR-003)

Written before any round 2 case ran. Validated commit: `240a5b098d` (code `292600ae1f`).

- What changed since `ebd6b9df3a`: `scripts/test-catalog/` (`layerOf(path, runners)`, `runnersIn`, two new refusals,
  `listTestFiles` skips deleted files), seven `Code:` paths in `TEST-CATALOG.md`, the layer-key rows of `TESTING.md`,
  one `// test-catalog-run:` line in each of 13 case modules, comment paths in 25 server E2E files. No manifest,
  lockfile, build configuration, workflow or product file.
- AC-004 now says a key's command must run the file, and that the proof for a case module is a run (its case ids in
  the probe's results) or a read gate. The 13 gates were read by implementation and review; nobody ran them. I run all
  13 modules: a run is the direct proof.
- The `web-phone-case` key is now derived from the probe's imports. I run every case of the 38 modules through the
  key's command (my pick; the implementation's plan does not pick `phone`, because no phone module changed).
- `origin/personal` is `fba99dbaf6`, not merged. Trial merge it, and the four branches again: the check's two new
  refusals can change what a later merge needs.
- Planned durable coverage from round 1 (pin each key to a command that runs the file): now covered by the
  implementation's `runnersIn` and row cases in `catalog.test.mjs`, because the key is derived from the imports and
  scripts themselves. A durable test over the real tree would restate the tool. No durable test planned.

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 (rerun) | AC-001, 002, 004 | catalog and tools | Temporary Probe | own resolver and own import-graph reader against `test-catalog:files` for every group | the tool changed |
| API-04 (part) | CR-007 | comment paths | Temporary Probe | every relative `.ts`/`.mjs` path in moved files' comments resolves | O-2 |
| API-05 (rerun) | UC-006; REQ-005, AC-004 | every key against its command | Temporary Probe + Existing Test | `vitest list` per Vitest key; devkit `test`, `test:engine-config`, `verify-packed`; `migrations:record-released` in my clone | prior failure F-1 |
| API-06 (rerun) | UC-006; REQ-005 | phone probe | Journey | `test:e2e:mobile-shell --cases=<every id of the 38 modules>` | prior failure F-1 |
| API-07 (rerun) | UC-004–006; AC-002, 003 | real commands | Journey | plain `rm` (J6); orphaned, undeclared and twice-declared case modules; a disabled import | CR-006 and new refusals |
| API-08 (rerun) | REQ-001 | catalog content | Temporary Probe | every `Code:` location exists | prior failure F-2 |
| API-10 (part) | AC-003 | tool tests | Existing Test | `node --test scripts/test-catalog/*.test.mjs` | tool changed |
| API-14 (rerun) | UC-008 | merges | Temporary Probe | `origin/personal` and four branches into head, then the check | new refusals |
| API-15 (part) | AC-009 | TESTING.md | Temporary Probe | only the layer-key block changed; steps 1–4 still unchanged | document changed |
| API-24 (new) | UC-007; AC-006 | edited test files | Temporary Probe | token streams of the 38 edited test files equal at `ebd6b9df3a` and head | proves comment-only, so suite results can be reused |
| API-25 (new) | UC-006; AC-004 | desktop probes, live | Journey | the key's command for each of the 13 modules, exactly, from the repository root | nobody ran them |

Reused unchanged: API-02 (no build input changed), API-03, API-09, API-11, API-12, API-13, API-16 to API-21.
Not Tested as before: API-22, API-23.

Changed while running:

- API-06 ran one case id from each of the 38 modules (machine load 400 to 600; no phone module changed; AC-004 asks
  for a run or a read gate per module), then reran only the unproven ids.
- API-06 needs the four application SDK packages built (the 781 stack); the probe header does not say so (FU-016).

## Independent Group Pick

Recorded before reading the Test Impact Plan (`evidence/api-e2e/API-00-independent-pick.txt`, with per-group counts).
This ticket moves the whole test library and changes the tooling every group is picked with.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `autobyteus-runtime`, `codex-runtime`, `claude-runtime`, `antigravity-runtime`, `grok-runtime`, `deepseek-runtime`, `runtime-management`, `runtime-switch`, `agent-runs`, `streaming`, `conversation-view`, `composer`, `run-settings`, `background-tasks`, `compaction`, `token-usage`, `agent-tools`, `mcp-and-tool-lists`, `skills`, `memory`, `work-journal`, `agent-definitions`, `agent-packages`, `teams`, `orgs`, `collaboration`, `run-history`, `restart-resume`, `context-files`, `user-files`, `file-explorer`, `workspaces`, `terminal`, `projects`, `app-catalog`, `app-runtime`, `app-config`, `app-pages`, `computers`, `node-access`, `remote-access`, `remote-collaboration`, `extensions`, `llm-providers`, `settings`, `updates`, `migrations`, `server-lifecycle`, `phone`, `ios-app`, `desktop-shell`, `web-shell`, `ts-other`, `build-release`, `others` (55 groups) | their test files were moved or edited | 7 (shared test infrastructure) for helpers; `others` always runs |
| `acp-runtime`, `memory-sync`, `app-sdks`, `android-app`, `message-gateway`, `ts-llm`, `ts-tools`, `ts-agent`, `ts-memory`, `stream-contracts` (10 groups) | new catalog entry and layer key; no test file of theirs changed | 7 |

Union, after reading the Test Impact Plan:

| Group | In Which Pick | What API/E2E Does With It |
| --- | --- | --- |
| all 65 | `Both` (the implementation's IR-001 picked the then 63; IR-002 added `ios-app`, `android-app` and picked `others`, `build-release`, `app-sdks`, `app-pages`) | Checks every group's files through the catalog and key tools; reuses IMP-08 for suite results; no group is in only one pick |

### Round 2 pick (IR-003)

Recorded from `git diff b5733333c7..240a5b098d` before reading the revised Test Impact Plan.

| Group | Reason | What It Needs |
| --- | --- | --- |
| `others` | the catalog tool and its tests changed | run the tool, its tests and the librarian journeys |
| `collaboration`, `mcp-and-tool-lists`, `projects`, `run-history`, `run-settings`, `settings`, `skills`, `workspaces` | 13 desktop-probe case modules have a new key and command | run every module under its declared arguments |
| `phone` | the `web-phone-case` key now covers only the phone probe's modules | run at least one case of each of the 38 modules |
| `app-sdks` | `package-script` and `devkit-template` keys | run both commands |
| `migrations` | `server-release-record` key | run its command in my own clone |
| `user-files`, `terminal`, `app-runtime`, `app-config`, `settings` | `Code:` paths changed | every path exists |
| `agent-runs`, `agent-tools`, `antigravity-runtime`, `autobyteus-runtime`, `claude-runtime`, `collaboration`, `computers`, `memory`, `runtime-management`, `runtime-switch`, `token-usage`, `work-journal` | comment-only edits in their tests | the diff is comments only and the files still load |

Union with the implementation's IR-003 plan: the same groups, except `phone`, which only my pick has (finding
resolved: no phone module changed; I run them because their key's derivation changed). No group is only in the plan.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / AC | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `scripts/test-catalog/catalog.test.mjs` (14) | definition, refusals, layer rule rows | AC-003, AC-004 | `Still Valid` for what it asserts; it checks `layerOf` against the design's rows, not against what each command runs | API-10, API-05 | after the fix, add a case that pins key to command |
| `scripts/test-catalog/commands.test.mjs` (7) | exit codes of both commands | AC-002, AC-003 | `Still Valid` | API-10 | keep |
| `autobyteus-web/tests/e2e/__tests__/phone/mobile-shell-case-ids.spec.ts` | duplicate case IDs, any folder | AC-012 | `Still Valid` | API-09, API-11 | keep |
| moved suites (server, web, libraries, scripts) | unchanged behavior | AC-006 | `Still Valid` | IMP-08, API-10, API-11 | reuse |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-00 | — | pick | Temporary Probe | diff-driven pick | process record |
| API-01 | UC-004–006; AC-001, 002, 004, 005 | catalog and tools | Temporary Probe | own resolver from REQ-002; compare with `test-catalog:files` | a second oracle; a durable copy would restate the tool |
| API-02 | UC-007; AC-007 | release build path | Journey | release workflow order on a fresh clone | build inputs changed |
| API-03 | UC-007; AC-012 | moved files | Temporary Probe | evaluate location-derived paths and specifiers at base and head | move proof is one-time |
| API-04 | UC-007; AC-007 | references | Temporary Probe | search old paths; check script paths | one-time |
| API-05 | UC-006; REQ-005, AC-004 | key to command | Temporary Probe | each runner's own file list against the key's files | nothing checks this today |
| API-06 | UC-006; REQ-005 | phone probe | Journey | the key's command with case IDs of `web-phone-case` files | prove the real behavior |
| API-07 | UC-004–006; AC-002, 003 | real commands | Journey | librarian actions on a scratch clone | tool tests use a small fixture tree |
| API-08 | UC-001, 002; AC-001, REQ-001 | catalog content | Temporary Probe | every `Code:` location exists | content check |
| API-09 | UC-007; AC-012 | phone guard | Temporary Probe | duplicate ID in a module outside `phone/` | the spec covers the helper; this covers the probe's start |
| API-10 | UC-007; AC-003, AC-006 | node, Python, starter tests | Existing Test | each key's command from the fresh clone | cheap direct run |
| API-11 | UC-007; AC-006 | location-sensitive suites | Existing Test | server architecture; web guard specs | they could pass vacuously after a move |
| API-12 | UC-007; AC-007 | release smoke script | Existing Test | its two scripted steps | the script names moved suites |
| API-13 | UC-007 | Nuxt `ignore` | Temporary Probe | `nuxi prepare` with old and new list | one-time |
| API-14 | UC-008 | merges | Temporary Probe | four real branches into head and into base | one-time |
| API-15 | UC-001–003; AC-009, AC-010 | documents | Temporary Probe | diff and read | documents |
| API-16 | AC-006 | all suites | Reused | IMP-08 | later changes outside tickets touch only the catalog, its tool and test, TESTING.md, one unit-test line, one comment |
| API-17 | AC-008 | services owner | Reused | IMP-07 | `tests/helpers/studio-services.ts` and `src/` unchanged since |
| API-18 | AC-011 | replay | Reused | IMP-12 | the catalog has since only gained groups and lines |
| API-19 | AC-012 | moved probes of three groups | Reused | IMP-16 | probes unchanged since |
| API-20 | AC-007 | server typecheck | Reused | IMP-17 | fails identically on base (FU-007) |
| API-21 | AC-007 | live preflight | Reused | IMP-18 | unchanged; still fails on base (FU-008) |
| API-22 | UC-007 | live provider suites in new folders | Not Tested | — | the preflight is not repaired on any branch |
| API-23 | UC-007 | iOS, Android, Linux Go tests | Not Tested | — | files only placed or unchanged; Go needs Linux |

- Test progress log needed: `Yes`

## Durable Coverage To Add

| Case ID | Planned Test Path | Why Durable Coverage Is Needed |
| --- | --- | --- |
| API-05 (next round, after the fix) | `scripts/test-catalog/catalog.test.mjs` or a sibling | pins that each file's key names a command that runs it (at least: every `web-phone-case` file is imported by the phone probe). Its form depends on the fix, so it is not written now |

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Desktop Application Validation Plan

- Electron (Nuxt renderer). No shell or product behavior changed, so the packaged app is built (API-02) and not launched.

## Live Environment And Fixture Plan

- Probes start their own servers on free ports with temporary data, `env -i`, temporary HOME; Docker CLI off `PATH`.
- Evidence: probe JSON results, console lines, logs.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up |
| --- | --- | --- | --- | --- |
| Live provider suites in their new folders | the live preflight fails on the base (FU-008, autobyteus-829); no repair on any branch | low: imports and paths proven statically (API-03) | No | autobyteus-829 |
| iOS and Android test runs | this ticket places those files and changes nothing in them | low | No | none |
| Linux installer Go tests | need Linux; files unchanged | low | No | none |
| `release:test --ref <branch>` | delivery's gate (design step 9) | — | No | delivery |
| The other moved browser probes | proven by path equivalence (DEC-012); a sample ran (IMP-16, API-06) | low | No | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| The layer rule gives 13 desktop-probe case modules the phone probe's key; `package:<dir>` names a command that skips 5 files | `Design Impact` (preliminary) | API-05, API-06 | Solution Designer, after failure-origin review |
| Seven `Code:` locations in the catalog do not exist | `Local Fix` | API-08 | Implementation engineer |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the result is a `Fail`, routed to failure-origin review.
