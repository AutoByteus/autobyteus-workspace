# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report (`api-e2e-execution-coverage-report.md`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md` (Approved, SR-001)
- Investigation Notes: `investigation-notes.md` (E1–E6)
- Solution Revision Record: `solution-revision-record.md` (SR-001, SR-002)
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `evidence/SD-01-stand-in-feasibility.log`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 9.9/10, one Low finding AR-001 applied)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (+ `evidence/IMP-*`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10 in all 11 categories, no findings; it arrived while I was setting up, review commit `070d4f121e`, documents only)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A — not applicable` (first validation round)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `API-REV-001`
- Current Investigation Round: Round 1 of ticket `private-network-nas08-container-tests` (Task autobyteus-107 / Task 98 Round 12, urgent)
- Trigger: implementation handoff, direct route (Small / Low), from `/implementation_engineer` (run id `implementation_engineer_81aab3b5e4b34125bf19dda3a3414e5c`)
- Prior Investigation Reviewed: `None` for this ticket. I read the implementation handoff's text (summary, Checks Run) when it arrived, but I wrote the Independent Group Pick below from the diff, `TEST-CATALOG.md` and my own searches, before I read `implementation-coverage-investigation.md`. (Rounds 10 and 11, tickets `module-dependency-r10-gemini-helper-endpoint` and `module-dependency-r11-node-visibility-settings`, are the model for the method; their lessons are in my semantic memory.)
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (rows "Server unit / integration", "Server E2E", "Using the test catalog", "Cheap gates and whole suites", "One run per case per round", "Expand only for a stated reason", Rules 2, 5, 6, 9, "Clean environment elsewhere"); `TEST-CATALOG.md` (group `remote-collaboration`, "Changes that reach other features"); `AGENTS.md`; `DESIGN.md`; no closer `TESTING*.md` in `autobyteus-server-ts/`.
- Commit validated: `070d4f121e367cdfc4735fc2bb9739aaf8015bb3` (the code review's documents commit on top of the implementer's documents and its only product commit `0529a7fe98`). `git diff --name-only 0529a7fe98 HEAD -- . ':!tickets'` is empty (run at the start; repeated in the fresh clone, case API-01). Base `origin/personal` `81bc988980ce46447d3f459b7851a5b041da470b` (re-fetched at the start: still the tip).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the product diff, `TEST-CATALOG.md`, and my own searches.

- **The changed paths (`git diff --name-status 81bc988980 HEAD -- . ':!tickets'`):** one file, `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts` (M, +5 −0): a three-line comment and `vi.mock("../../../src/server-addressing/runs-in-container.js", () => ({ runsInContainer: () => false }))` after the imports. No source file, no other test, no docs, manifest or rule file.
- **What the code under mock decides.** `src/server-addressing/runs-in-container.ts` exports one function: `runsInContainer()` = `fs.existsSync("/.dockerenv")`, cached per process (`cached ??= …`). Its importers in `src/`: `compositions/private-network-composition.ts:19` (gives it to `PrivateNetworkRole`), `compositions/node-access-composition.ts:23`, `compositions/extensions-composition.ts:14`, `remote-access/services/node-network-service.ts:10`, `remote-collaboration/remote-collaboration-services.ts:30` (`processRunsInContainer`, for the PeerDirectory). `PrivateNetworkRole.vpnOverview()` answers state `container` first when the function says so (`private-network-role.ts:229`).
- **What the change claims.** Before: two cases (`NAS-08 the private network's overview is the owner's…` and `NAS-08 REQ-017 joined…`) read `container` where they expect `notRouted` in any container (`/.dockerenv` present) and passed only on an ordinary machine. After: the file runs as on an ordinary machine; the `container` state keeps its own test (`private-network-role.test.ts:93–95`, which injects `runsInContainer: () => true`).
- **Users by name** (`git grep -n -i -E "dockerenv|runsInContainer|runs-in-container|processRunsInContainer"` over server and web tests): only the changed file mocks the module. Tests that touch the container fact do so by injecting it (`private-network-role.test.ts`, `provider-switch.test.ts`, `node-network-service.test.ts`, `network-admission.test.ts`, `peer-directory.test.ts`, `peer-pairing.test.ts`, `node-identity-hold-back.test.ts`, `extension-availability.test.ts`, `extension-manager.test.ts`, `peers-to-node-keys-migration.test.ts`); two non-unit files import the real function to compute their expectation (`tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts:26,326`, `tests/integration/api/server-lifecycle/studio-server-http-contract.integration.test.ts:22,125`); the web probe `autobyteus-web/tests/e2e/computers/nodes-docker-address-probe.mjs:174` runs `docker exec … test -f /.dockerenv` (needs Docker; unrelated).
- **Groups picked (`node scripts/test-catalog/files.mjs`):**
  - `remote-collaboration` (owns `tests/unit/private-network/`, `tests/e2e/private-network/`, `tests/integration/private-network/`, `tests/unit/remote-collaboration/`): server-unit layer is the changed file's layer. Files by name: the nine `tests/unit/private-network/*.test.ts` (the changed file, `private-network-role.test.ts` for the container state, `provider-switch.test.ts`, `found-nodes.test.ts`, `local-network.test.ts`, `node-info.test.ts`, `private-network-gate.test.ts`, `private-network-listener.test.ts`, `vpn-scanner.test.ts`), `tests/unit/remote-collaboration/remote-collaboration/private-network-reachability.test.ts` and its siblings (the importer `remote-collaboration-services.ts` is bound by the changed test), the two-server e2e `tests/e2e/private-network/private-network-two-server.e2e.test.ts` and the gated `tests/integration/private-network/local-network-mdns.integration.test.ts`.
  - `others` (runs on every ticket): the project's gates and architecture tests; cycle check, test-catalog, licensing, hygiene, both typechecks.
  - Not picked: `settings` and every other feature group: nothing of theirs imports the changed file or the mocked module (no hit above outside `remote-collaboration` except tests that inject the fact and live in `remote-access`, `extensions`, `node-access`, `app-data-migrations`; they are covered by the whole-suite run below, not by a group pick).
- **The one risk a module mock carries, and how I will check it myself:** a `vi.mock` is per test file only when the runner isolates files. `autobyteus-server-ts/vitest.config.ts` sets `pool: "forks"`, `fileParallelism: false` and no `isolate: false`, and `pnpm test:unit` adds no isolation flag, so every file runs in a fresh process with a fresh module registry. I will read the config in the clone, show it in the log, run the changed file together with the consumers' tests in ONE invocation, and run the whole unit suite once at HEAD and compare by case with the base (AC-004 names the unit suite explicitly).
- **Environment-dependent failures are not caused by the change:** the base is red in this container for the two NAS-08 cases and for more files (implementer FU-001). My sandbox runs as an unprivileged user without capabilities, so root-only cases differ; I must therefore compare base and HEAD in MY sandbox, not against the implementer's lists.

### Union After Reading The Implementer's Plan

`implementation-coverage-investigation.md` (IMP-01..IMP-16) was read after the pick above was saved. Its plan matches my pick (the same file group, the whole unit suite by case, the cheap gates, both typechecks). What it adds, and what I add:

| Item | From | Decision |
| --- | --- | --- |
| the caller probe (who asks the stand-in: only the VPN overview, 2 calls, `private-network-role.ts:229` via the resolver) | implementer | not reused as evidence; my own mutants M3 (stand-in throws) and M2 (answers `true`) show who depends on the answer, by failing case |
| mutants M1 (stand-in removed) and M2 (answers `true`) | implementer | **not reused**: I write my own set (API-07), extended with a throwing stand-in, a mistyped module path, a stand-in answering `undefined`, a mock path without `.js`, and two edits of the source (container state dropped in the role; the composition no longer passes `runsInContainer` to the role) |
| the marker-absent run in a private mount namespace (`hide-marker.sh`) | implementer | rerun by me, with the same method on my own namespace plus a second, different method (a preload that makes `fs.existsSync('/.dockerenv')` answer false), each for the HEAD file and for the base file (API-08) |
| the whole unit suite before and after, by case (`imp-unit-compare.py`) | implementer | **not reused**: my sandbox is unprivileged without capabilities, so root-only cases differ from the implementer's root-mapped run; I run the whole suite once at HEAD, and rerun every failing file at the base in the same sandbox (API-11) |
| the role test unchanged and passing (IMP-09) | implementer | rerun (API-09), with a source mutant that breaks the container state to show the test still guards it |
| the cycle result unchanged (IMP-12), both typechecks, test-catalog, licensing, hygiene | implementer | rerun by me (API-04, API-05) |
| the two-server e2e and the gated mDNS integration test (left to me) | implementer | API-12, API-13 |
| a check that the module mock cannot leak into other files | me | API-10: the vitest configuration, then the changed file together with the consumers' tests in one invocation and a probe test of my own that reads the real module |
| the rest of the `others` group | me | API-14 (server-unit is inside the whole-suite run) |

Nothing from the implementation handoff is planned as `Reused`: every implementer result is rerun first-hand at the validated commit in a fresh clone.

## Current Requirement And Design Basis

- Requirements (Approved SR-001): REQ-001 the resolver test file stands in for `runsInContainer` (returning `false`), so the two NAS-08 tests do not read the machine; no src file changes. REQ-002 the `container` state keeps its own test (`private-network-role.test.ts:93–95`). AC-001 (in this container the file passes all cases; on the base the two NAS-08 cases fail; removing the stand-in makes exactly those two fail again), AC-002 (with the marker absent the file passes too; record the method), AC-003 (the role test passes unchanged and still asserts `state: "container"`), AC-004 (the diff against the base lists only the resolver test file plus ticket records; `tests/unit/private-network` passes; the server unit suite equals the base's apart from the two fixed cases or a recorded known-red list; no new module-cycle pair).
- Design (SR-002, ARCH-REV-001 Pass 9.9/10): one `vi.mock` of `src/server-addressing/runs-in-container.js` returning `false` after the imports, with a comment worded for the whole file (AR-001); no other change. Rejected: injecting `runsInContainer` into `composePrivateNetwork` (a src change), spying `role.vpnOverview` (hides the real overview path), skipping in containers (loses coverage). DEC-004 (architecture and code review no matter how small), DEC-005 (delivery re-fetches `origin/personal`, finalizes, tells the Project Task Manager the merge commit; no release, publish, version or tag).
- Persisted data: `Not Affected` (a test-only change). Compatibility: none introduced.

## Supported Scenarios And Real Usage

| UC | Status | Real trigger and actor | What I run | Notes |
| --- | --- | --- | --- | --- |
| UC-001 | Changed (test) | a role runs the server unit tests in a container (`/.dockerenv` present): the way the team and the build container run them | the file in this container at the base (2 fail) and at HEAD (6 pass); the whole unit suite at HEAD | the container the sandbox runs in has `/.dockerenv` (recorded in API-06) |
| UC-002 | Preserved (test) | a role runs them on an ordinary machine (no marker) | the file with `/.dockerenv` really absent for the test process, two methods, with and without the stand-in | the machine's own marker is never touched (Rule 2) |
| UC-003 | Preserved (test) | the `container` state of the VPN overview is checked | `private-network-role.test.ts` unchanged and passing; a source mutant that breaks the state fails it | no second case in the resolver file (DEC-003) |

Not tested because contrived: a test run with `vi.mock` hoisting disabled, or another runner. Not a supported scenario.

## Changed Behavior Summary

The behavior of the product is unchanged (no src file). What changes is the test: the file's six cases no longer read the machine's container marker; the two NAS-08 cases go from machine-dependent to deterministic. Expected: in a container, base `2 failed | 4 passed`, HEAD `6 passed`; on an ordinary machine, 6 passed at both; no other file's result changes.

## Changed Surface And Boundary Classification

| Surface | Changed? | Evidence plan |
| --- | --- | --- |
| domain/backend logic, API/transport, persisted data, authentication/session, worker/queue, distributed coordination, external integration | No | no src change (API-03) |
| a server unit-test file and its module stand-in (test infrastructure boundary: the vitest module registry and its isolation across files) | Yes | API-05..API-11 |
| frontend, browser, web-equivalent renderer, desktop shell, process lifecycle | No | none; web typecheck only, as TESTING.md requires |

## Project Execution Discovery

- Read: `TESTING.md` (above), `TEST-CATALOG.md` (group `remote-collaboration`; "Changes that reach other features"), `autobyteus-server-ts/package.json` (`test:unit` = `vitest run tests/unit tests/app-data-migrations tests/architecture tests/agent-work-journal --exclude "**/*.integration.test.ts"`; `test:integration:prepare`; `build` = `build:full`), `autobyteus-server-ts/vitest.config.ts` (`pool: "forks"`, `fileParallelism: false`, setup files `tests/setup/test-environment-isolation.ts`, `prisma-env.ts`, `test-launch-credential.ts`, global setup `prisma-global-setup.ts`; `include: tests/**/*.test.ts`), `AGENTS.md` (the test vault note: no keys needed or used here).
- Commands (from the fresh clone, `env -i`, unprivileged, loopback-only): `pnpm install --frozen-lockfile`; `pnpm check:module-cycles --ticket` (needs `git update-ref refs/remotes/origin/personal <base>`; reads committed trees only); `pnpm check:test-catalog`; `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py`; `pnpm -C autobyteus-server-ts typecheck` and `pnpm -C autobyteus-web typecheck`; `pnpm -C autobyteus-server-ts exec vitest run <path> --no-watch`; `pnpm -C autobyteus-server-ts test:unit`; `pnpm -C autobyteus-server-ts build` and the e2e with `RUN_AGY_FAILURE_E2E=1` and the repository's scripted AGY fixture (as in Round 11).
- Environment: the sandbox of Round 11 (`bin/fresh2` = unprivileged uid 65534 in a private loopback-only network namespace, capabilities dropped, `env -i`, disposable HOME with offline caches), renamed `/tmp/api107r12`; `bin/fresh` (capabilities kept) only for the mount-namespace case API-08, which needs them. The machine's `/.dockerenv` is present and is never renamed, deleted or written.
- No testing-guideline conflict: TESTING.md exists; none created. No user node (never 8000/8001), no real data, no provider key, test vault unused.

## Persisted Data Transition Coverage Basis (When Applicable)

`Not Affected` (a test-only change): no case needed beyond API-03's no-storage-path check.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/private-network/private-network-resolver.test.ts`, "NAS-08 the private network's overview is the owner's…" (:70) and "NAS-08 REQ-017 joined…" (:81) | the owner reads the overview; `vpn` equals `NOT_ROUTED` | UC-001, AC-001 | `Still Valid` (assertions unchanged); now deterministic | API-06 (2 fail at the base here, 6 pass at HEAD), API-07 (mutants), API-08 | none |
| `private-network-resolver.test.ts`, the other four cases (switches with phone refusal and local refusal; Found; Use/Stop; removal) | the GraphQL resolver over the real composition with spies | UC-001, AC-001 | `Still Valid` | API-06, API-07 (no mutant makes them fail), API-08 | none |
| `tests/unit/private-network/private-network-role.test.ts` (:93–95) | `vpnOverview` with `container: true` → `{ state: "container", vpns: [], inUse: null, previous: null }` | UC-003, REQ-002, AC-003 | `Still Valid` (the one owner of the `container` state) | API-09 (unchanged, passes, source mutant S1 fails it) | none |
| the other seven files of `tests/unit/private-network/` | gate, listener, found nodes, local network, node info, provider switch, VPN scanner | AC-004 | `Still Valid` | API-09 (folder), API-12 layer | none |
| unit tests that inject `runsInContainer` (`node-network-service`, `peer-directory`, `network-admission`, `provider-switch`, `extension-*`, `node-identity-hold-back`, `peer-pairing`, `peers-to-node-keys-migration`) | the owners' behavior with an explicit answer | AC-004 | `Still Valid`, not touched | API-10 (together with the changed file in one run), API-11 (whole suite) | none |
| `tests/e2e/private-network/private-network-two-server.e2e.test.ts` PN-01..PN-10 | two real built servers on a private network | passing through | `Still Valid` | API-12 | none |
| `tests/integration/private-network/local-network-mdns.integration.test.ts` (gated) | real multicast DNS | passing through | `Still Valid`, not runnable here | API-13 (attempt and control) | `Not Tested` |
| `tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts`, `tests/integration/api/server-lifecycle/studio-server-http-contract.integration.test.ts` | read the real `runsInContainer()` to choose their expectation | out of scope (E5) | `Out Of Scope` | not run (not unit tests; they adapt to the machine by design) | none |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-004 scope | repository state | `Existing Test` | `probes/state.sh` in the fresh clone: HEAD, base present, product diff 1 path +5/−0, product tree = `0529a7fe98` | proves what is validated |
| API-02 | AC-004 | install | `Existing Test` | `pnpm install --frozen-lockfile` alone | the release job's install order |
| API-03 | AC-004, REQ-001 | static inventory | `Temporary Probe` | `probes/inventory.sh`: the diff and its exact added lines, no src path, the module's one export, its importers, the mock path resolves to the module the composition imports, the vitest isolation settings, the role test untouched | my own oracle |
| API-04 | AC-004 | module graph and gates | `Existing Test` | `pnpm check:module-cycles --ticket` first (before any build), then `check:test-catalog`, licensing, hygiene | cheap gates; the cycle check is expected unchanged (tests are outside its scope) |
| API-05 | AC-004 | typechecks | `Existing Test` | server and web typecheck (TESTING.md "Both typechecks"); the `vi.mock` line adds no error | baselines 848 in 275 and 85 in 35 |
| API-06 | AC-001, UC-001 | the changed file in a container: base and HEAD | `Existing Test` | `ls -la /.dockerenv`; the file at the base (detached) with its verbose cases, then at HEAD | the claim: 2 failed / 4 passed → 6 passed |
| API-07 | AC-001 | mutation of the stand-in and of the source | `Temporary Probe` | `probes/mutations.sh`: M1 removed, M2 `true`, M3 throws, M4 mistyped path, M5 answers `undefined`, M6 path without `.js`; S1 role drops the container state; S2 composition stops passing `runsInContainer` to the role; each reverted | the stand-in is what fixes it; who depends on the answer; what the guard catches |
| API-08 | AC-002, UC-002 | the file with the marker really absent | `Temporary Probe` | (a) a private mount namespace without `/.dockerenv` (the implementer's method), (b) a preload that makes `fs.existsSync('/.dockerenv')` answer false; each for the HEAD file and the base file; control `ls /.dockerenv` | the stand-in reproduces the ordinary machine |
| API-09 | AC-003, AC-004, UC-003 | the role test and the folder | `Existing Test` | `private-network-role.test.ts` alone; `tests/unit/private-network` (9 files) | the container state keeps its own test |
| API-10 | AC-004 | no leak of the stand-in into other files | `Temporary Probe` | read the vitest configuration; one invocation of the changed file with the consumers' tests and a probe test of mine that reads the real module; a control with `--no-isolate` | a module mock is per file only when files are isolated |
| API-11 | AC-004 | the whole server unit suite | `Existing Test` | `pnpm -C autobyteus-server-ts test:unit` at HEAD (~20 min), then every failing file at the base in the same sandbox | results equal the base's apart from the two fixed cases |
| API-12 | passing through | two real built servers | `Existing Test` | `pnpm -C autobyteus-server-ts build`, then `tests/e2e/private-network/private-network-two-server.e2e.test.ts` with the scripted AGY fixture | left to me; no code of the product changed |
| API-13 | passing through | the gated mDNS test | `Existing Test` | `RUN_LOCAL_NETWORK_MDNS=1 … vitest run …local-network-mdns…` in the loopback namespace and its multicast control | `Not Tested` if the environment cannot carry multicast |
| API-14 | `others` | the rest of the `others` group | `Existing Test` | scripts-node, `package:autobyteus-ts`, server-integration, web-nuxt, harness `conversation-order` and `native-input-history` (known red); the corepack-offline control | the always-run group |
| API-15 | cleanliness | the clone and the sandbox | `Temporary Probe` | tracked changes 0; product diff 1 path; strict cycles on HEAD (the base is the tip: `origin/personal` is contained in HEAD) | |
| API-16 | secrets | repository | `Existing Test` | `gitleaks dir` on the ticket folder; `scripts/check_secrets.sh 81bc988980..HEAD` | |
| API-17 | cleanliness | the sandbox | `Temporary Probe` | scripts archived to `evidence/API-scripts`, `/tmp/api107r12` removed, `/proc` scan | Rule 5 |

## Durable Coverage To Add

None planned. The change is one stand-in; behavior of the product does not change, and the implementer's file already holds the six cases. If the checks show a gap, I record it as a follow-up row (a new test after an independent code review would reopen it, DEC-004).

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None.

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| the gated mDNS integration test on a real multicast network | the sandbox has only `lo`; the test builds its announcer with a plain `{ state }` stub and never reaches the changed file | none for this change | `No` | none |
| `peer-background-task-status` (gate `RUN_PEER_BACKGROUND_STATUS_E2E=1`), `peer-host-refused` (needs `lvh.me` DNS), `autobyteus-web/tests/e2e/others/native-video-node.mjs` (ffmpeg and a phone) | environment; no code of this ticket is on their path | none | `No` | none |
| other operating systems and CPU architectures; Windows (the file's `describe` is skipped on `win32`) | one environment | very low: a mock in a portable test file | `No` | none |
| `pnpm check:module-cycles` strict on the merge delivery makes | the merge does not exist yet; I run strict on HEAD (the base is the tip) | the ticket-scope result equals the base's (tests outside the tool's `src` scope) | `No` | delivery runs it on its own merge |
| the user's own running node and data | never touched (Rule 2); the machine's `/.dockerenv` never renamed or written | none | `No` | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| The container family and the other known-red cases of the server unit suite (21 cases in five files in my unprivileged sandbox; the implementer's root-mapped run also saw `unreadable-package-root` and `app-config`) are red on the base too and are not touched by this ticket. | none for this ticket (out of scope, existing follow-up) | API-11a/11b/11c, `follow-ups.md` FU-001 (the implementer's row; my first-hand evidence is added to it) | Solution Designer (already sent by the implementer) |
| No test asserts that the private-network composition gives the role the real container detection (`private-network-composition.ts:136`): the dropped-wiring mutant S3 survives the whole private-network unit folder, `peer-connector.test.ts` and, in a container, the base's resolver file as well. Not a loss of this ticket. | none for this ticket; a follow-up | API-07 (S3, S3b), API-07b | Solution Designer: `follow-ups.md` FU-002, not urgent |
| The stand-in works only because vitest isolates each file: with `--no-isolate` the real module is already loaded and the two NAS-08 cases fail again in a container. The project's config and scripts do not disable isolation. | none (informational) | API-10 control Z, API-03 | none |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes`
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the plan was complete before any case ran (the Planned Cases above); the cases ran as API-01 … API-17 with sub-IDs where a case split in two (API-05a/b, API-08a/b, API-09a/b/c, API-11a/b/c, API-12a/b, API-13a/b/c, API-14a–f, API-15a/b); API-07b and API-13c were added during the run (mutant details, mDNS relevance). Order and results are in the progress log and the execution report.
