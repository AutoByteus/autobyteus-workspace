# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report (`api-e2e-execution-coverage-report.md`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Investigation Notes: `investigation-notes.md` (E1–E5)
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `evidence/SD-01-harness-path-feasibility.log`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 10.0/10, no findings)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (+ `evidence/IMP-*`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10 in all 11 categories, no findings and no Lows; it arrived while I was setting up, review commit `a59fca8395`, documents only)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A — not applicable` (first validation round)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001` (first result recorded in `api-e2e-revision-record.md`)
- Current Investigation Round: Round 1 of ticket `agent-runtime-node-installs-tests` (Task autobyteus-108 / Task 98 Round 13, urgent)
- Trigger: implementation handoff, direct route (Small / Low), from `/implementation_engineer` (run id `implementation_engineer_81aab3b5e4b34125bf19dda3a3414e5c`)
- Prior Investigation Reviewed: `None` for this ticket. I read the implementation handoff's message and its Known Risks when it arrived, but I wrote the Independent Group Pick below from the diff, `TEST-CATALOG.md` and my own searches, before I read `implementation-coverage-investigation.md`. (Rounds 10, 11 and 12 are the model for the method; their lessons are in my semantic memory.)
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (rows "Server unit / integration", "Server E2E", "Using the test catalog", "Cheap gates and whole suites", "One run per case per round", "Expand only for a stated reason", Rules 2, 5, 6, 9, "Clean environment elsewhere"); `TEST-CATALOG.md` (group `runtime-management`, "Changes that reach other features"); `AGENTS.md`; `DESIGN.md`; no closer `TESTING*.md` in `autobyteus-server-ts/`.
- Commit validated: `a59fca83958b2e001a290ffc61d51dbad4cdd49d` (the code review's documents commit on top of the implementer's documents `d875776dd1` and its only product commit `a73084b7e9`). `git diff --name-only a73084b7e9 HEAD -- . ':!tickets'` is empty (run at the start; repeated in the fresh clone, case API-01). The code review's documents commit `a59fca8395` landed during setup: `git diff --name-only d875776dd1 a59fca8395 -- . ':!tickets'` is empty, so the product tree is the same; my fresh clone is moved to `a59fca8395` (case API-01). Base `origin/personal` `e6a31694c938ad2eb11b6416fc85313342c0f71c` (re-fetched at the start: still the tip).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the product diff, `TEST-CATALOG.md`, and my own searches.

- **The changed path (`git diff --name-status e6a31694c9 HEAD -- . ':!tickets'`):** one file, `autobyteus-server-ts/tests/unit/runtime-management/agent-runtime-installs/node-installs-fixtures.ts` (M, +4 −1): in `harness()` a new empty folder `systemBin = <root>/system-bin` (a comment says it stands in for the machine's `/usr/bin` and `/bin`) and `startPath: [imageBin, systemBin]` instead of `[imageBin, "/usr/bin", "/bin"]`. No source file, no case, no other test.
- **What the code under test does with that path.** `AgentRuntimeNodeInstalls.open()` (`src/runtime-management/agent-runtime-installs/agent-runtime-node-installs.ts:96`) calls `findCommandOnPath(command, startPath, layout.binDir)` for each of the five catalog commands and records every hit as an `image` copy. `findCommandOnPath` (`runtime-shim.ts:39`) returns the first executable file named `command` in a folder of the colon-separated search path, skipping relative folders and the store's own `bin`. In production `prepare-agent-runtime-node-installs.ts:18` passes `process.env.PATH`. So with `/usr/bin` and `/bin` on the harness path, this machine's real agent runtimes (`/usr/bin/codex`, `claude`, `grok`; `/bin` is a symlink to `usr/bin`) enter the test's state as image copies. The five runtimes the catalog knows: `codex`, `claude`, `grok`, `dsh`, `agy`.
- **What the change claims.** Before: 14 of the 26 cases of `agent-runtime-node-installs.test.ts` fail in any image or container that has those runtimes (state contains copies no case created). After: 26 pass; the real lookup keeps its own tests (`node-installs-files.test.ts` `findCommandOnPath` cases, the gated container e2e) and the production path order keeps its test (`agent-runtime-node-policy.test.ts`).
- **Users by name** (`git grep -n -E "node-installs-fixtures|AgentRuntimeNodeInstalls|prepareAgentRuntimeNodeInstalls|runtime-shim|agent-runtime-install-catalog" -- autobyteus-server-ts/tests`): the fixtures file is imported by exactly two test files, `agent-runtime-node-installs.test.ts` (`harness`, `versionProgram`, `Harness`) and `node-installs-files.test.ts` (`fakeNodeTarball`, `script` only: it never calls `harness()`). `agent-runtime-node-policy.test.ts` uses `prepareAgentRuntimeNodeInstalls` directly with its own strings. Other `harness()` functions in unrelated tests (collaboration, run-history, codex runtime) are different functions of the same name.
- **Group picked (`node scripts/test-catalog/files.mjs runtime-management`):** `runtime-management` (folders `tests/unit/runtime-management/`, `tests/e2e/runtime/runtime-management/`, `tests/integration/runtime-management/`, GraphQL and web folders). The server-unit layer holds the three files of `tests/unit/runtime-management/agent-runtime-installs/` and the rest of the folder; the gated container e2e `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (`RUN_NODE_INSTALLS_CONTAINER_E2E=1`) is the only test that runs the real image-copy lookup on a real image node. Plus `others` (runs on every ticket). Not picked: every other feature group (nothing of theirs imports the fixtures file or the node-installs classes).
- **The risks a PATH stand-in carries, and how I will check each myself:** (1) the stand-in could leave the real machine in some other place (a store built outside the temporary root, another path entry): probe the `startPath` every store of the file receives; (2) it could hide a case that should read a PATH (the real lookup): the lookup keeps its tests (`node-installs-files.test.ts`), mutate `findCommandOnPath` and see which test fails; (3) the 14 failures could have had a second cause that the empty folder masks: put each system folder back and see exactly the 14 fail; (4) a machine without the runtimes could behave differently: run with the five runtimes really absent (a view of `/usr/bin` without them) — never touching the machine's folder; (5) the whole unit suite must not change apart from the 14 cases.
- **Environment note.** My sandbox runs as an unprivileged user without capabilities; the machine's runtimes are world-executable (`-rwxr-xr-x`), so the base failure reproduces for me.

### Union After Reading The Implementer's Plan

`implementation-coverage-investigation.md` (IMP-01..IMP-16) was read after the pick above was saved. Its plan matches my pick (the same group and files, the whole unit suite by case, the cheap gates, both typechecks). What it adds, and what I add:

| Item | From | Decision |
| --- | --- | --- |
| mutations M1..M4 of the harness PATH (base's PATH, `/usr/bin` only, `/bin` only, `[imageBin]` alone) and M5 (`findCommandOnPath` reads only the first folder) | implementer | **not reused**: I write my own set (API-07): the same four PATH variants, plus a populated `system-bin` (shows the folder is searched), an empty-string and a relative path entry, the machine's real `PATH` (what production passes), and three source edits (first folder only, store `bin` not excluded, `open()` not using `startPath`) |
| the recording probe of every `startPath` (35 stores, 28 roots, control 70) | implementer | rerun by me in my own way (API-08): a recording expression in the harness, classified by folder, and the control with the base's PATH |
| the runtime-less `/usr/bin` view in a private mount namespace (1171 of 1174 entries) | implementer | rerun by me with my own view (API-09: a tmpfs `/usr/bin` of symlinks, the five runtimes left out), for the HEAD file and the base's fixtures |
| the whole unit suite before and after by case (`imp-unit-compare.py`) | implementer | **not reused**: my sandbox is unprivileged and capability-free, so root-only cases differ from the implementer's; I run the whole suite once at HEAD and rerun every failing file at the base in the same sandbox (API-11) |
| the flaky `application-framework-boundaries` whole-tree case (FU-001) and the `user-file-routes` ETag family | implementer | I characterize both first hand where they appear (API-11) |
| the gated container e2e (left to me) | implementer | `Not Tested` unless it can run safely: it needs Docker, a buildx-built server package, an image and the network (npm, nodejs.org, the vendors); the sandbox has none of them and no Docker CLI on PATH exists here (API-12 records the check) |
| the rest of the `runtime-management` server-unit layer, the `others` group, strict cycles on HEAD | me | API-10, API-13, API-14 |

Nothing from the implementation handoff is planned as `Reused`: every implementer result is rerun first-hand at the validated commit in a fresh clone.

## Current Requirement And Design Basis

- Requirements (Approved SR-001): REQ-001 the harness's `startPath` lists only folders the test creates (its image folder first, then an empty test-owned folder standing in for the system folders); no src file changes; no case's assertions change. REQ-002 the real lookup keeps its own tests, unchanged. AC-001 (here, with real runtimes in `/usr/bin` and `/bin`: `agent-runtime-node-installs.test.ts` 26/26, the base 14 failed / 12 passed; putting `/usr/bin` back makes the same 14 fail), AC-002 (no agent runtime on any harness PATH folder, shown by a probe of the harness PATH or a run where the machine's runtimes are absent; record the method), AC-003 (`node-installs-files.test.ts` 12/12 and `agent-runtime-node-policy.test.ts` pass unchanged; the `findCommandOnPath` cases still assert the multi-folder lookup), AC-004 (the diff lists only the fixtures file; 0 src paths; the unit suite equals the base's apart from the 14 fixed cases, other known reds recorded by name; 0 new cycle pairs).
- Design (SR-002, ARCH-REV-001 Pass 10.0/10): in `harness()` an empty test-owned `systemBin` next to `imageBin`, `startPath: [imageBin, systemBin]`. Rejected: hiding or renaming the machine's runtimes (touches the machine), changing `AgentRuntimeNodeInstalls` (a src change). DEC-003: no added case for the real lookup (`findCommandOnPath`'s own tests and the gated container e2e cover it). DEC-004 (architecture and code review), DEC-005 (delivery re-fetches `origin/personal`, finalizes, tells the Project Task Manager the merge commit; no release, publish, version or tag).
- Persisted data: `Not Affected` (test support only). Compatibility: none introduced.

## Supported Scenarios And Real Usage

| UC | Status | Real trigger and actor | What I run | Notes |
| --- | --- | --- | --- | --- |
| UC-001 | Changed (test) | a role runs the server unit suite in an AutoByteus image or the build container, where `codex`, `claude`, `grok` sit in `/usr/bin` and `/bin` | the target file at the base (14 fail) and at HEAD (26 pass) on this machine, which is such an image; the whole unit suite | the five runtimes the catalog knows: `codex`, `claude`, `grok`, `dsh`, `agy`; this machine holds three |
| UC-002 | Preserved (test) | a role runs it on a machine without those runtimes | the file with the runtimes really absent from `/usr/bin` (a private tmpfs view; the machine's folder untouched), with the base's fixtures and the HEAD fixtures; a recording of every folder the harness hands the store | |
| UC-003 | Preserved (test) | the real image-copy lookup is checked | `node-installs-files.test.ts` and `agent-runtime-node-policy.test.ts` unchanged and passing; source mutants of the lookup fail the lookup's own case | the gated container e2e is the only real-node check: `Not Tested` here |

Not tested because contrived: a store opened with a relative or empty `startPath` in production (production passes `process.env.PATH`).

## Changed Behavior Summary

The product's behavior is unchanged (no src file). What changes is the harness: the store the cases open searches only test-owned folders for image copies, so the 14 cases that assert the exact state (copies they created) no longer see the machine's. Expected: in an image, base 14 failed / 12 passed (target file), HEAD 26 passed; on a machine without the runtimes, 26 passed at both; no other file's result changes.

## Changed Surface And Boundary Classification

| Surface | Changed? | Evidence plan |
| --- | --- | --- |
| domain/backend logic, API/transport, persisted data, authentication/session, worker/queue, distributed coordination, external integration | No | no src change (API-03) |
| a server unit-test support file (the harness's start PATH: the boundary between the test and the machine's installed programs) | Yes | API-06..API-11 |
| frontend, browser, web-equivalent renderer, desktop shell, process lifecycle | No | none; web typecheck only, as TESTING.md requires |

## Project Execution Discovery

- Read: `TESTING.md` (above), `TEST-CATALOG.md` (group `runtime-management`; "Changes that reach other features"), `autobyteus-server-ts/package.json` (`test:unit` = `vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal --exclude "**/*.integration.test.ts"`), `autobyteus-server-ts/vitest.config.ts` (`pool: "forks"`, `fileParallelism: false`), the gate comment of the container e2e (Docker, buildx, image, network), `AGENTS.md` (no keys needed or used).
- Commands (from the fresh clone, `env -i`, unprivileged, loopback-only): `pnpm install --frozen-lockfile`; `pnpm check:module-cycles --ticket` (needs `git update-ref refs/remotes/origin/personal <base>`; reads committed trees only; refuses with uncommitted source-like files); `pnpm check:test-catalog`; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; both typechecks; `pnpm -C autobyteus-server-ts exec vitest run <path> --no-watch`; `pnpm -C autobyteus-server-ts test:unit`.
- Environment: the sandbox of Rounds 11 and 12 (`bin/fresh2`: unprivileged uid 65534, private loopback-only network namespace, capabilities dropped, `env -i`, disposable HOME with offline caches) renamed `/tmp/api108r13`; `bin/fresh` (capabilities kept) only where a private mount namespace is needed (API-09). The machine's `/usr/bin`, `/bin`, `/usr/lib/node_modules` are only read, never moved, renamed or written.
- No testing-guideline conflict: TESTING.md exists; none created. No user node (never 8000/8001), no real data, no provider key, test vault unused.

## Persisted Data Transition Coverage Basis (When Applicable)

`Not Affected` (test support only): no case needed beyond API-03's no-storage-path check.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `tests/unit/runtime-management/agent-runtime-installs/agent-runtime-node-installs.test.ts`, all 26 cases (start, update, use previous, install a missing runtime, the private Node pin) | the store over the harness with only the copies a case created (exact state, shims, versions) | UC-001, AC-001 | `Still Valid` (assertions unchanged); now deterministic | API-06 (14 fail at the base here, 26 pass at HEAD), API-07 (mutants), API-09 | none |
| `node-installs-fixtures.ts` (the changed harness) | one temporary root per `harness()` with `image-bin`, `system-bin`, the store, a fake tarball | REQ-001 | `Still Valid` | API-03, API-08 | none |
| `node-installs-files.test.ts` (12 cases incl. `findCommandOnPath`) | files, shims, the real multi-folder lookup; uses `fakeNodeTarball` and `script` only | UC-003, AC-003 | `Still Valid`, unchanged | API-06 (12/12 at both), API-07 (S1, S2 mutants fail its lookup case) | none |
| `agent-runtime-node-policy.test.ts` (3 cases) | the production PATH order: the store's `bin` first; `/usr/bin` and `/bin` are strings it compares | UC-003, AC-003 | `Still Valid`, unchanged | API-06 | none |
| the rest of `tests/unit/runtime-management/` and the `runtime-management` server-unit layer | availability, capabilities, runtimes | AC-004 | `Still Valid`, not touched | API-10 | none |
| `tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts` (gated) | a real image node, its real image copies, GraphQL | UC-003 | `Still Valid`, not runnable here | API-12 (the check that it cannot run) | `Not Tested` |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-004 scope | repository state | `Existing Test` | `probes/state.sh` in the fresh clone: HEAD `a59fca8395`, base present, product diff 1 path +4 −1, product tree = `a73084b7e9` | proves what is validated |
| API-02 | AC-004 | install | `Existing Test` | `pnpm install --frozen-lockfile` alone | the release job's install order |
| API-03 | AC-004, REQ-001 | static inventory | `Temporary Probe` | `probes/inventory.sh`: the diff and its exact lines, 0 src, the importers of the fixtures, every place the harness or src reads a PATH, which of the five runtimes the machine holds and in which folder, the two other files unchanged | my own oracle |
| API-04 | AC-004 | module graph and gates | `Existing Test` | `pnpm check:module-cycles --ticket` first, then `check:test-catalog`, licensing, hygiene | cheap gates |
| API-05 | AC-004 | typechecks | `Existing Test` | server and web typecheck | baselines 848 in 275 and 85 in 35 |
| API-06 | AC-001, AC-003, UC-001 | the three files of the folder, base and HEAD, in this image | `Existing Test` | the three files at the base (detached) and at HEAD, verbose, compared by case | 14 failed → 0; the other two files identical |
| API-07 | AC-001, AC-003, REQ-001 | mutation of the harness PATH and of the lookup | `Temporary Probe` | `probes/mutations.sh`: M1..M8 of `startPath`, S1..S3 in src | which variants fail and exactly which cases |
| API-08 | AC-002 | what the harness hands the store | `Temporary Probe` | a recording expression in the harness: every folder of every store; control with the base's PATH | no machine folder reaches the store |
| API-09 | AC-002, UC-002 | runtimes really absent from `/usr/bin` | `Temporary Probe` | a private mount namespace with a tmpfs `/usr/bin` of symlinks without the five runtimes: the HEAD file, and the file with the base's fixtures; the machine's folder untouched | the second method for AC-002 |
| API-10 | AC-004, passing through | catalog `runtime-management` server-unit layer and the folder | `Existing Test` | `probes/group-layer.sh runtime-management server-unit`; `tests/unit/runtime-management` | AC-004 |
| API-11 | AC-004 | the whole server unit suite | `Existing Test` | `pnpm -C autobyteus-server-ts test:unit` at HEAD (~13 min), then every failing file at the base in the same sandbox, flakes characterized | results equal the base's apart from the 14 fixed cases |
| API-12 | passing through | the gated container e2e | `Existing Test` | check Docker, the server package, the image and the network: record what is missing | `Not Tested` if it cannot run safely |
| API-13 | `others` | the rest of the `others` group | `Existing Test` | scripts-node, `package:autobyteus-ts`, server-integration, web-nuxt, harness `conversation-order` and `native-input-history` (known red), the corepack-offline control | the always-run group |
| API-14 | AC-004 | strict module-cycle check on HEAD and final clone state | `Temporary Probe` | `pnpm check:module-cycles` strict (`origin/personal` is an ancestor of HEAD); tracked changes 0, product diff 1 path | |
| API-15 | secrets | repository | `Existing Test` | `gitleaks dir` on the ticket folder; `scripts/check_secrets.sh e6a31694c9..HEAD` | |
| API-16 | cleanliness | the sandbox | `Temporary Probe` | scripts archived to `evidence/API-scripts`, `/tmp/api108r13` removed, `/proc` scan | Rule 5 |

## Durable Coverage To Add

None planned. The change is one stand-in folder in a harness; behavior of the product does not change. If the checks show a gap, I record it as a follow-up row (a new test after an independent code review would reopen it, DEC-004).

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| the gated container e2e `agent-runtime-node-installs-container.e2e.test.ts` (real image node, real image copies, real installers) | gated (`RUN_NODE_INSTALLS_CONTAINER_E2E=1`); needs Docker, a buildx-built server package, an image and the network (npm, nodejs.org, the vendors); none of them is available or safe in the loopback-only sandbox, and starting containers on the user's host is outside the safety rules; no acceptance criterion needs it (AC-003 is proven by the unit tests and the source mutants) | none for this change: it is unchanged and does not import the fixtures | `No` | none |
| `peer-*` and other gated suites; `native-video-node.mjs` (ffmpeg and a phone) | environment; no code of this ticket on their path | none | `No` | none |
| other operating systems and CPU architectures; Windows | one environment | very low: a folder in a harness | `No` | none |
| `pnpm check:module-cycles` strict on the merge delivery makes | the merge does not exist yet; I run strict on HEAD (the base is the tip) | tests are outside the tool's `src` scope | `No` | delivery runs it on its own merge |
| the user's own running node and data, `/home/autobyteus/server-packages` | never touched (Rule 2) | none | `No` | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| The policy test `agent-runtime-node-policy.test.ts:48-60` puts the real `/usr/bin:/bin` on `process.env.PATH` and calls `prepareAgentRuntimeNodeInstalls` and `reconcile()`; on a machine with runtimes it starts their `--version` (6 child processes, API-08b). It passes either way and is outside REQ-001 | not a requirement or design gap of this ticket (the design limits the change to the harness); a follow-up of the same family | `evidence/API-08b-spawn-recording.log` (`head-policy`), `evidence/API-09-runtimes-absent-view.log` (D: none in the view); recorded as FU-002 (not urgent) | Solution Designer (delivery forwards it when the ticket leaves the team) |
| The `relative/bin` folder in the real lookup's case holds nothing, so the guard that skips relative PATH folders is unpinned (mutant S3 survives) | existing weakness of coverage the ticket keeps unchanged (REQ-002); not a defect of the change | `evidence/API-07-mutants.log` S3 (`Tests  51 passed (51)`); FU-003 (not urgent) | Solution Designer (same) |
| Known reds of the whole unit suite on the base (5 cases in 4 files in this sandbox) and the AFB whole-tree timeout (FU-001, did not occur in this run) | pre-existing, unrelated to this change; each has a cause recorded first hand | `evidence/API-11a-unit-suite-head.log`, `API-11b-failing-files-at-base.log`, `API-11c-etag-flake-base-vs-head.log`, `API-13e` (corepack control) | none (already sent by earlier rounds: Round 12 FU-001 and Tasks 109 to 112) |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the plan is complete before any case ran; order and results are in the progress log and the execution report.
