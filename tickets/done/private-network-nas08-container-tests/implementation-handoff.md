# Implementation Handoff · autobyteus-107 (Task 98 Round 12) · private-network-nas08-container-tests

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Architecture review ARCH-REV-001 passed 9.9/10 (design SR-002, `task_size` Small, `architectural_risk` Low, reviewed under the user's standing rule DEC-004; one Low finding AR-001, the comment wording, applied below). `get_handoff_rules`: Small/Low is the direct API/E2E route; DEC-004 adds an independent code review before merge, so this handoff goes to `/api_e2e_engineer` and `/code_reviewer`.
- Requirements doc: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/requirements-doc.md
- Investigation notes: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/investigation-notes.md
- Solution revision record: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/solution-revision-record.md
- Design spec (required on every route): /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/design-spec.md
- Supplemental task artifacts: None (the designer's feasibility run `evidence/SD-01-stand-in-feasibility.log` is its evidence)
- Design review report: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/design-review-report.md
- Architecture review revision record: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/architecture-review-revision-record.md
- Triggering rework report, revision record, or evidence, when applicable: N/A (initial implementation)
- Implementation coverage investigation (written before any check): /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/implementation-coverage-investigation.md (§8 execution notes added after)
- Follow-ups: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/follow-ups.md (FU-001, urgent by the rule, already sent to the Solution Designer by message)

## Current Implementation Summary

Two cases in `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` ("NAS-08 the private network's overview is the owner's…" and "NAS-08 REQ-017 joined…") composed the real private network, whose VPN overview asks the real machine whether it runs in a container (`runs-in-container.ts` reads `/.dockerenv` once per process). In a container the overview reads `container` where the cases expect `notRouted`, so they failed on the base in every container. The file now stands in for that one machine fact: after the imports, a comment and `vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }))`. Nothing else changes: no src file, no other test, no docs or rule file. In this container (marker present) all 6 cases of the file pass; removing the stand-in makes exactly the two NAS-08 cases fail again; with `/.dockerenv` really absent for the process the file passes with and without the stand-in; the `container` state keeps its own, untouched test (`private-network-role.test.ts:95`).

- Implementation cycle: `Initial`
- Implementation revision record: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests/tickets/in-progress/private-network-nas08-container-tests/implementation-revision-record.md
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review revision IDs: `ARCH-REV-001`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A` (AR-001 of ARCH-REV-001, a Low wording finding, is applied in the first implementation commit)
- Worktree: /home/autobyteus/workspace/.codex/worktrees/private-network-nas08-container-tests; branch `codex/private-network-nas08-container-tests`; base `origin/personal` `81bc988980` (re-fetched at the end: the tip is still the base; `git merge-base HEAD origin/personal` = `81bc988980`). Commits since the base: `d908aca489`, `87ebd5570c` (designer, reviewer), `c8acf93153` (coverage investigation), `0529a7fe98` (the stand-in: the only commit that changes a product file), `196b01001b` (evidence logs, scripts, FU-001, coverage notes), then the commit that adds this handoff, the revision record and the secret-gate log (the head commit named in the handoff message).

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): Small
- Architecture risk (`Low`/`High`): Low
- Design classification section / evidence reference: `design-spec.md` "Task Size And Architectural Risk (Mandatory)"; `design-review-report.md` (Pass); `evidence/SD-01-stand-in-feasibility.log`
- Classification confirmed or changed: Confirmed
- Evidence and rationale for confirmation or change: one test file changes by 5 added lines and none removed; no src, build, gate or data change; the module cycle check is unchanged (tests are outside its `src` scope: IMP-12); both typechecks stay at baseline with 0 production errors; the stand-in is local to the file (vitest's `vi.mock` is per test file), and the full server unit suite differs from the base only by the two fixed cases and one known flake (IMP-11).
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): Direct API/E2E (`/api_e2e_engineer`), plus an independent code review (`/code_reviewer`) by the user's standing rule DEC-004
- Lightweight implementation self-review completed for the direct route: Yes (a single stand-in at the one boundary the file crosses; the composition's real wiring stays under test; no skip, no `vpnOverview` spy, no new case duplicating the role test; the comment names where the container state is tested; no dead code)
- New design impact or escalation trigger: None

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Changed (test): a role runs the server unit tests in a container; the two NAS-08 cases pass | `tests/unit/private-network/private-network-resolver.test.ts` (the stand-in) → `composePrivateNetwork` → `PrivateNetworkRole.vpnOverview` (`private-network-role.ts:229`) now asks the stand-in | Done. `/.dockerenv` present; the file `2 failed \| 4 passed` at the base (IMP-03b), `6 passed` after (IMP-05); mutants M1 and M2 fail exactly the two cases (IMP-06); the whole unit suite: the two cases fixed (IMP-11) |
| UC-002 | Preserved (test): an ordinary machine | the same file with the marker absent | Done. In a private mount namespace where `/.dockerenv does not exist`: 6 of 6 with the stand-in and 6 of 6 without it (the base's file), so the stand-in reproduces the ordinary machine (IMP-08) |
| UC-003 | Preserved (test): the container state is checked | `tests/unit/private-network/private-network-role.test.ts:93–95` (builds the role with `runsInContainer: () => true`, asserts `{ state: "container", … }`) | Unchanged and passing: `0 changed file(s)`, `Tests  9 passed (9)` (IMP-09); no second case in the resolver file (DEC-003) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes` (IMP-15: the diff outside `tickets/` is exactly the resolver test file, 5 lines added, 0 removed; no src, other test, docs, `package.json` or rule file)

## Key Files Or Areas

- `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` (+5 −0), after the last import: a three-line comment (ARCH-REV-001 AR-001: worded for the whole file; the module's consumers the stand-in answers are the VPN overview, the admission facts and the peer directory; the container state has its own test), the `vi.mock(...)` line (the module exports only `runsInContainer`), and one blank line. Nothing else in the file changes (IMP-15 asserts the exact added lines).

Review focus: the one `vi.mock` line and its comment; that the other four cases are untouched; that `private-network-role.test.ts` is untouched; the unit-suite comparison (IMP-11) and the marker-absent run (IMP-08).

## Important Assumptions

- The comment says what the module is asked for, not that every case of the file reaches all three consumers. The caller probe (IMP-07) showed that in the six cases today only the VPN overview asks (two calls, both by `private-network-role.ts:229` through the resolver `private-network.ts:173`); the admission facts and the PeerDirectory hint are reachable and covered by the same stand-in for any later case.
- The stand-in is file-wide (design: E3 shows the other cases do not depend on the container state, and SD-01 and IMP-05 show all six pass).

## Known Risks

1. **The server unit suite is red on the base for 21 more cases in 7 other files (FU-001, urgent by the rule, already known).** They fail identically before and after (IMP-11: `## failing in both (the known-red list at the base): 21`): `agent-runtime-node-installs` (14), `unreadable-package-root` (2), `computer-folder-refusals`, `app-config`, `update-notifications-schema`, `user-file-routes` (one each), and `web-generated-graphql-current` (corepack cannot download pnpm 10.28.1 in the offline isolated run). They are the container family the design names as 98 FU-009, outside this Task; I recorded `follow-ups.md` FU-001 and sent it to the Solution Designer.
2. **One case failed after and not before: `user-file-routes` F15 (same-size, same-mtime ETag).** It is the file's known flake (autobyteus-55 FU-009): run alone four times at the same commit it fails 5, 3, 4 and 3 cases, a different set each time (IMP-11b). Nothing in this change touches that file or what it imports. A reviewer or API/E2E running the whole suite should expect 3 to 5 of those ETag cases to come and go.
3. **A future case in this file that needs the container state** would have to override the stand-in; the comment points to the role test (the design's recorded risk).
4. **The composition's wiring of the real `runsInContainer` into the role (`private-network-composition.ts:136`) is asserted nowhere** (the architecture reviewer's note; 98 FU-009). Before the change a laptop run asserted `notRouted` and a container run failed; no coverage was lost.
5. Untracked build output (`autobyteus-application-backend-sdk/dist/`, `autobyteus-application-sdk-contracts/dist/`) appears after the server typecheck; never stage it (`git add` by path).
6. Not run here: the two-server e2e `tests/e2e/private-network/private-network-two-server.e2e.test.ts`, the gated mDNS integration test (API/E2E's), and `check:module-cycles --strict` on the integrated merge (delivery's). The change is one unit-test file; no built server is involved.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: stand in the machine fact at the test's boundary (root cause: a test read a fact of the machine it runs on)
- Reviewed root-cause classification: a unit test reads the machine through the real composition
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): No Refactor Needed (a stand-in in the test)
- Implementation matched the reviewed assessment (`Yes`/`No`): Yes
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): N/A
- Evidence / notes: the code path matched the design (E1–E6 re-checked by IMP-01 and the caller probe IMP-07). The design's rejected alternatives (inject `runsInContainer` into the composition: a src change; spy `role.vpnOverview`: hides the real path; skip in containers: loses coverage) were not revisited.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched file removed (Core Principle 17): `Yes` (nothing dead found in the touched file; the stand-in is used by the module's importers in this file's graph)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes` (not applicable: no structure added)
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation, each with the principle and why the reason holds for this case: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (no source file changed; the test file is outside the limit)
- Notes: the comment text is the reviewer's suggestion (AR-001) with the sentence order of the design.

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (test-only)
- Design-spec decision reference: `design-spec.md` "Persisted Data / State Transition Decision" (None)
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result, when applicable: Not Applicable
- Migration implementation and focused checks, only when `Migration Required`: Not Applicable
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Linux aarch64 container (`/.dockerenv` present, kept untouched), Node v22.23.5, pnpm 10.28.2. Every check ran under `env -i` with a scratch HOME and TMPDIR in a private loopback-only network namespace (`unshare --user --map-root-user --net`); the marker-absent run adds a private mount namespace (`--mount`) with a tmpfs root (`evidence/IMP-scripts/hide-marker.sh`). The Prisma engines were copied into the scratch HOME so `prepare:source` (run by the server typecheck) works offline. Synthetic data only; no user node, no real data, no port 8000 or 8001, no real provider call; the test vault was not needed. I did not rename, delete or write `/.dockerenv` or any file outside the worktree and my scratch folder.
- The worktree was already installed; no install was run. The server unit tests that import the settings service need the Prisma client that the server typecheck generates (it existed from the designer's run; I ran the typecheck first anyway). The scripts behind the logs are in `evidence/IMP-scripts/`.

## Checks Run

Environment string for the rows (E): Linux aarch64 container with `/.dockerenv` present, Node v22.23.5, pnpm 10.28.2, `env -i` with a scratch HOME and TMPDIR in a private loopback-only network namespace (`unshare --user --map-root-user --net`); synthetic data only; no user node, no real data, no port 8000 or 8001, no real provider.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | `ls -la /.dockerenv` and a `git grep` inventory of the importers of `runs-in-container.js`, the module's exports, where the three consumers ask, the role test's `container` assertion, and the file under change (`evidence/IMP-scripts/imp-inventory.sh`) | `c8acf93153` (documents only; the code is the base `81bc988980`) | E | `autobyteus-server-ts/src/server-addressing/runs-in-container.ts`, `src/private-network/private-network-role.ts`, `src/remote-access/services/node-network-service.ts`, `src/remote-collaboration/remote-collaboration-services.ts` | UC-001 trigger, E1–E5, AR-001 | Pass | `IMP-01-inventory-before.log` | `-rwxr-xr-x 1 root root 0 Dec  8 15:07 /.dockerenv`; `autobyteus-server-ts/src/private-network/private-network-role.ts:229:    if (this.dependencies.runsInContainer?.()) return overview("container");`; `autobyteus-server-ts/src/server-addressing/runs-in-container.ts:9:export const runsInContainer = (): boolean => {` |
| IMP-02 | `pnpm check:module-cycles --ticket` at the base | `c8acf93153` (code = base) | E | the repository import graph (17 scopes) | AC-004 baseline | Pass | `IMP-02-cycles-before.log` | `autobyteus-server-ts/src: files 2378; depth 1 83/672/76; depth 2 306/1943/113; depth 3 397/2484/133`; `result: no new reciprocal folder pair (exit 0)` |
| IMP-03a | `pnpm -C autobyteus-server-ts typecheck` (runs `prepare:source` first; TESTING.md:206) | `c8acf93153` (code = base) | E | `autobyteus-server-ts` src and tests, the shared packages | AC-004 baseline | Pass | `IMP-03-server-typecheck-before.log` | `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)` |
| IMP-03b | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-resolver.test.ts --no-watch --reporter=verbose` at the base file | `c8acf93153` (code = base) | E | the resolver test file as it was | AC-001 base (the two cases fail here) | Pass (reproduces the two known failures) | `IMP-03-file-at-base.log` | `Tests  2 failed \| 4 passed (6)`; `-     "state": "notRouted",`; `+     "state": "container",` |
| IMP-04 | `pnpm -C autobyteus-server-ts test:unit` at the base code (console log; 1.6 MB, kept as an excerpt: failing cases, failing files, summary) | `c8acf93153` (code = base) | E | the whole server unit suite (1259 files, 10870 tests) | AC-004 baseline (the known-red list) | Pass (23 known failures) | `IMP-04-unit-suite-before.excerpt.log` | `Test Files  8 failed \| 1246 passed \| 5 skipped (1259)`; `Tests  23 failed \| 10832 passed \| 15 skipped (10870)` |
| IMP-05 | the same file after the change, in this container (marker present) | `0529a7fe98` | E | the resolver test file with the stand-in | AC-001, UC-001 | Pass | `IMP-05-file-in-container.log` | `Test Files  1 passed (1)`; `Tests  6 passed (6)` |
| IMP-06 | `python3 evidence/IMP-scripts/imp-mutations.py`: M1 removes the stand-in; M2 makes it answer `true`; each run against the file, the file restored by `git checkout --` | `0529a7fe98` | E | the stand-in line | AC-001 (the stand-in is what fixes it) | Pass | `IMP-06-mutations.log` | `## control (unmutated): exit 0; passed 6 of 6; failed: []`; `## M1 the stand-in is removed (the real /.dockerenv check answers): exit 1; passed 4 of 6`; `## M2 the stand-in answers true (a container): exit 1; passed 4 of 6`; `## mutants whose failing set is not exactly the two NAS-08 cases: none (of 2 )` |
| IMP-07 | `python3 evidence/IMP-scripts/imp-probe.py`: a recording stand-in (stack of every call) plus a log of `fs.existsSync('/.dockerenv')`; then a positive control without the stand-in; file restored | `c8acf93153` (the probe is applied to the base file, then restored) | E | the stand-in's callers; `runs-in-container.ts` | AR-001 (who asks), AC-002 cheap method | Pass | `IMP-07-caller-probe.log` | `the stand-in was asked 2 time(s); callers (innermost two frames), by count:`; `2  autobyteus-server-ts/src/private-network/private-network-role.ts:229:27) <- autobyteus-server-ts/src/api/graphql/types/private-network.ts:173:70)`; `fs.existsSync('/.dockerenv') calls: 0`; `fs.existsSync('/.dockerenv') calls: 1` |
| IMP-08 | `bash evidence/IMP-scripts/imp-hidden-marker.sh`: the file in a private mount namespace in which `/.dockerenv` does not exist (tmpfs root, `hide-marker.sh`), A with the stand-in, B without it (the mock line removed = the base's file) | `0529a7fe98` | E plus a private mount namespace; the machine's own marker is untouched | the resolver test file, both versions | AC-002 (the strong method), UC-002 | Pass | `IMP-08-marker-absent.log` | `/.dockerenv does not exist`; `## A: the file with the stand-in (as committed), marker absent`; `## B: the file without the stand-in (the mock line removed = the base's file), marker absent`; `Tests  6 passed (6)`; `## restored: tree clean`; `## machine marker after (unchanged): -rwxr-xr-x 1 root root 0 Dec  8 15:07 /.dockerenv` |
| IMP-09 | `bash evidence/IMP-scripts/imp-role-test.sh`: the role test file against the base, its `container` assertion, and its run | `0529a7fe98` | E | `tests/unit/private-network/private-network-role.test.ts` | AC-003, UC-003 | Pass | `IMP-09-role-test.log` | `## the role test file against the base: 0 changed file(s) (0 = unchanged)`; `95:      await expect(vpnState({ container: true, status: IN_USE })).resolves.toEqual({ state: "container", vpns: [], inUse: null, previous: null });`; `Tests  9 passed (9)` |
| IMP-10 | `pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network --no-watch` | `0529a7fe98` | E | the nine files of the private-network unit folder | AC-004 | Pass | `IMP-10-private-network-folder.log` | `Test Files  9 passed (9)`; `Tests  58 passed (58)` |
| IMP-11a | `pnpm -C autobyteus-server-ts test:unit` after the change (console log, kept as an excerpt), then `python3 evidence/IMP-scripts/imp-unit-compare.py` (by case, against IMP-04) | `0529a7fe98` | E | the whole server unit suite | AC-004 (results equal the base's apart from the two fixed cases, with a recorded known-red list) | Pass (the two cases fixed; 21 known failures remain; one known flake) | `IMP-11-unit-suite-after.excerpt.log`, `IMP-11-unit-suite-compare.log` | `Tests  22 failed \| 10833 passed \| 15 skipped (10870)`; `## failing before and not after (fixed): 2`; `## failing in both (the known-red list at the base): 21`; `tests/unit/private-network/private-network-resolver.test.ts ('❯', 6) -> ('✓', 6)`; `## result: the two NAS-08 cases fixed: True \| newly failing cases: 1` |
| IMP-11b | `bash evidence/IMP-scripts/imp-flaky-user-file-routes.sh`: `user-file-routes.test.ts` alone, four runs | `0529a7fe98` | E | `tests/unit/api/rest/user-files/user-file-routes.test.ts` | AC-004 (explains the one case that failed after and not before) | Pass (it is a flake: a different set of 3 to 5 cases fails per run) | `IMP-11b-user-file-routes-flaky.log` | `Tests  5 failed \| 19 passed (24)`; `Tests  3 failed \| 21 passed (24)`; `Tests  4 failed \| 20 passed (24)` |
| IMP-12 | `pnpm check:module-cycles --ticket` after, and the text after `counts` compared with IMP-02 | `0529a7fe98` | E | the repository import graph (17 scopes) | AC-004 (tests are outside the checker's `src` scope) | Pass | `IMP-12-cycles-after.log`, `IMP-12-counts-before-after.log` | `counts, totals, new pairs and result identical before and after: yes`; `new reciprocal folder pairs: 0`; `review: no finding` |
| IMP-13a | `pnpm -C autobyteus-server-ts typecheck` after (TESTING.md:206) | `0529a7fe98` | E | `autobyteus-server-ts` src and tests | AC-004 (the `vi.mock` line adds no error) | Pass | `IMP-13-server-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS` |
| IMP-13b | `pnpm -C autobyteus-web typecheck` after (TESTING.md:206: it compiles the server's source and test fixtures through its cross-package tests) | `0529a7fe98` | E | `autobyteus-web` and the cross-package tests | AC-004 | Pass | `IMP-13-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS` |
| IMP-14a | `pnpm check:test-catalog` | `0529a7fe98` | E | `TEST-CATALOG.md` and the test folders | gates (no test file added or moved) | Pass | `IMP-14-test-catalog.log` | `check:test-catalog: 3614 test files in 65 groups, 718 folder lines; OK` |
| IMP-14b | `python3 scripts/check_licensing.py` | `0529a7fe98` | E | tracked files | gates | Pass | `IMP-14-licensing.log` | `Licensing is consistent.` |
| IMP-14c | `python3 scripts/check_repository_artifact_hygiene.py` | `0529a7fe98` | E | tracked files and paths | gates | Pass | `IMP-14-artifact-hygiene.log` | `Repository artifact hygiene check passed.` |
| IMP-15 | `bash evidence/IMP-scripts/imp-scope-oracle.sh`: the diff against the base is exactly the resolver test file and exactly the expected added lines; no src, other test, docs, manifest or rule-file change; the role test unchanged; `origin/personal` still the base | `0529a7fe98` | E | the whole diff against `81bc988980` | AC-004, Scope Guardrail | Pass | `IMP-15-scope-oracle.log` | `PASS  the diff outside tickets/ is exactly the resolver test file`; `PASS  no path under autobyteus-server-ts/src changed`; `PASS  numstat is 5 added, 0 removed`; `PASS  the added lines are exactly the three comment lines, the one vi.mock line and one blank line`; `RESULT all checks pass` |
| IMP-16 | `bash scripts/check_secrets.sh 81bc988980..HEAD`, run after the evidence commit `196b01001b` (it scanned the five commits up to there; the later commit adds only this handoff, the revision record and this log) | `196b01001b` | E | the branch commits | gates | Pass | `IMP-16-secret-gate.log` | `secret gate: scanning 5 commit(s) in 81bc988980..HEAD`; `secret gate: PASS (no secrets found)` |

- Base merged this round: `No` (`origin/personal` is still `81bc988980`, the base; nothing was merged into the branch). Delivery re-fetches before the merge (DEC-005, Task 107) and decides what to rerun.
- Reuse: IMP-05 to IMP-15 ran at `0529a7fe98`, the only commit that changes a product file; the later commits add only ticket documents and evidence. IMP-01 to IMP-04 and IMP-07 ran at `c8acf93153` with the code of the base. The first run of IMP-15 reported one failure of my own oracle (a `describe` pattern that matched the import line); the corrected oracle was rerun at the same commit and its log replaces the first. The first run of IMP-08's helper lost its working directory inside the `chroot`; it was fixed and rerun, and the first log was not kept (coverage notes §8).
- Not run, and why (left to API/E2E, gated, or delivery): the two-server e2e `tests/e2e/private-network/private-network-two-server.e2e.test.ts` (built server) and the gated `tests/integration/private-network/local-network-mdns.integration.test.ts` (real network); `check:module-cycles --strict` on the integrated merge (delivery's); web tests; release, publish, version or tag (not part of this ticket).

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: no rendered frontend or user interaction changes (a server unit-test file).

## Downstream Coverage Hints / Suggested Scenarios

- To see the ordinary-machine run yourself in a container: `D` any scratch folder holding `hide-marker.sh` (copy `evidence/IMP-scripts/hide-marker.sh`), then `unshare --user --map-root-user --net --mount -- sh -c '<path>/hide-marker.sh pnpm -C autobyteus-server-ts exec vitest run tests/unit/private-network/private-network-resolver.test.ts --no-watch'` from the worktree; `/.dockerenv` does not exist there and the machine's own file is untouched. A laptop run needs nothing special.
- The full server unit suite has a known-red list (FU-001) and a flake family (`user-file-routes`, autobyteus-55 FU-009); compare against `evidence/IMP-11-unit-suite-compare.log` rather than expecting a green suite.
- Edge worth a look: the stand-in answers `false` for every importer of the module in this file's graph. A case added later that reaches the admission facts or the peer directory sees an ordinary machine too; it needs its own override if it must see a container.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes (the direct route): `/api_e2e_engineer` owns the independent coverage investigation, any durable test it adds, and the executable validation; an independent code review (`/code_reviewer`) follows the user's standing rule DEC-004. Delivery re-fetches `origin/personal` before the merge, runs `pnpm check:module-cycles` strictly on the integrated result, and tells the Project Task Manager the merge commit (Task 107: so that autobyteus-16 can mark the item done); no release, publish, version or tag.
