# API/E2E Coverage Investigation

The plan: what must be proven, how, the decisions about existing tests, and the planned cases. Results, confidence scores and the broader-validation decision go in the execution coverage report (`api-e2e-execution-coverage-report.md`).

## Investigation Meta

- Requirements Doc: `requirements-doc.md`
- Investigation Notes: `investigation-notes.md`
- Solution Revision Record: `solution-revision-record.md`
- Design Spec: `design-spec.md`
- Supplemental Task Artifacts: `solution-handoff.md`, `evidence/SD-01-node-visibility-experiment-cycle-check.log`
- Design Review Report: `design-review-report.md` (ARCH-REV-001, Pass 10.0/10, no findings)
- Architecture Review Revision Record: `architecture-review-revision-record.md`
- Implementation Handoff: `implementation-handoff.md` (+ `evidence/IMP-*`)
- Implementation Revision Record: `implementation-revision-record.md` (IR-001)
- Code Review Report: `code-review-report.md` (CRR-001, Pass 10/10 in all 11 categories, no findings; it arrived while I was planning, review commit `7e539c2497`, documents only)
- Code Review Revision Record: `code-review-revision-record.md`
- Delivery Revision Record / Relevant Delivery Revision IDs: `N/A — not applicable` (first validation round)
- API/E2E Revision Record (created after the first completed result): `api-e2e-revision-record.md`
- Current API/E2E Revision ID: `N/A` until the first result is recorded
- Current Investigation Round: Round 1 of ticket `module-dependency-r11-node-visibility-settings` (Task autobyteus-106 / Task 98 Round 11)
- Trigger: implementation handoff, direct route (Small / Low), from `/implementation_engineer`
- Prior Investigation Reviewed: `None` for this ticket. The implementer's `implementation-coverage-investigation.md` was read only after the Independent Group Pick below was written and saved. (Round 10, ticket `module-dependency-r10-gemini-helper-endpoint`, is the model for the method; its lessons are in my semantic memory.)
- Latest Authoritative Investigation: this file
- Project testing guideline read: `TESTING.md` (rows "Server E2E", "Server unit", "Server integration", the layer-key table, "Both typechecks, whatever the change touches", "Fresh-start build", "Using the test catalog", Rules 2, 5, 6, 9); `TEST-CATALOG.md` (groups `remote-collaboration`, `settings`, "Changes that reach other features"); `AGENTS.md`; `DESIGN.md`; no closer `TESTING*.md` in `autobyteus-server-ts/`.
- Commit validated: `7e539c2497a35d77621f97bcebb1eb90098c54c0` (the code review's documents commit on top of the implementer's documents and its last product commit `e846f0ec03`). The product tree equals `e846f0ec03`: `git diff --name-only e846f0ec03 HEAD -- . ':!tickets'` is empty (run at the start; repeated in the fresh clone, case API-01). Base `origin/personal` `5b7bc71aea5e5fc3f53bec5aeca6b758890b8aa2` (re-fetched at the start: the tip).

## Independent Group Pick

Written before I read `implementation-coverage-investigation.md`, as TESTING.md ("Using the test catalog") requires. Basis: the product diff, `TEST-CATALOG.md` ("Changes that reach other features" and each group's folders), and my own searches.

- **The changed paths (`git diff --name-status 5b7bc71aea HEAD -- . ':!tickets'`):** `autobyteus-server-ts/src/private-network/node-visibility.ts` (M, +7 −3) and `autobyteus-server-ts/tests/unit/private-network/node-info.test.ts` (M, +48 −3). In the source: the `import type { ServerSettingsService } from "../services/server-settings-service.js"` line is removed; the constructor's `settings` input changes from `Pick<ServerSettingsService, "getBooleanSetting" | "setBooleanSetting">` to a local, non-exported `VisibilitySettings` (`getBooleanSetting(key: string): boolean | null; setBooleanSetting(key: string, enabled: boolean): void`). The implementer says the emitted JavaScript is identical: I prove it myself by hashing the emitted files of a base build and a HEAD build, not by trusting it.
- **Users by name** (`git grep` for `NodeVisibility`, `node-visibility`, `PRIVATE_NETWORK_VISIBLE`, `LOCAL_NETWORK_VISIBLE`, outside `tickets/` and `*.md`):
  - the composition `src/compositions/private-network-composition.ts:142` builds `new NodeVisibility({ settings: getServerSettingsService(), localNetworkAllowed, changed })`: the only production construction, unedited;
  - `src/api/graphql/types/private-network.ts` imports only `NodeVisibilityError` and answers `nodeVisibility` / `setNodeVisibility`;
  - `src/private-network/{node-info-responder,provider-switch,local-network-announcer}.ts` take `Pick<NodeVisibility, "state" | "set">`-style narrow views;
  - `src/services/server-settings-service.ts:12` imports the two setting keys from `private-network/node-visibility.js` (the direction `services → private-network` stays; the removed edge was `private-network → services`);
  - tests: `tests/unit/private-network/node-info.test.ts` (cases `NodeVisibility`), `local-network.test.ts` (settings store at :52, `NodeVisibility` at :167), `private-network-resolver.test.ts` (a `NodeVisibility`-shaped stub at :35), the two-server e2e `tests/e2e/private-network/private-network-two-server.e2e.test.ts` (PN-03 switches and refuses the local switch over real GraphQL), the gated `tests/integration/private-network/local-network-mdns.integration.test.ts`;
  - the doc `autobyteus-server-ts/docs/modules/private_network.md` (rows `NodeVisibility`, GraphQL `nodeVisibility` / `setNodeVisibility`); the web only sees the unchanged GraphQL schema (`NodeVisibilityGql`).
- **What the code decides, and who sees it:** (1) `state()`: each switch is on only when the stored setting is exactly `true` (absent, `null` and `false` read as off), and the returned object is frozen; (2) `set()`: turning the local switch on is refused with `NodeVisibilityError("LOCAL_NETWORK_NOT_ALLOWED")` while this node does not accept its local network, BEFORE any write (a private switch given in the same call is not written either) and without telling `changed`; (3) only booleans are written (`null` / absent write nothing); (4) `changed` is told the resulting state after every accepted call, also when nothing was written; (5) `localNetworkAllowed` is asked only when the local switch is being turned on. Owners see this through GraphQL `nodeVisibility` / `setNodeVisibility` (and the web settings UI), the other nodes through `POST /rest/remote/info` and FoundNodes.
- **Catalog groups:** `remote-collaboration` ("Changes to working with other nodes"; code `autobyteus-server-ts/src/private-network`; 89 files, layers `server-e2e (8)`, `server-integration (1)`, `server-unit (43)` and web layers; folders `tests/{e2e,integration,unit}/private-network/` among others) — the whole server part. `settings` (server settings: `autobyteus-server-ts/src/services/server-settings*`): the settings service imports the two keys from the changed module, so its unit and integration tests (and `tests/e2e/server-settings/`) load the module through the service; I pick its server layers, which are small. `others` (always run).
- **Catalog rules of "Changes that reach other features":** rule 3 ("the shape of a field … every group with a test that asserts the old behavior") applies to the narrowed `settings` input type: I search every test that constructs a `NodeVisibility` or a settings stand-in (above). Rules 1, 2, 4–8 and 10 do not apply (no owner input, tool, run status, GraphQL type, storage, test infrastructure or availability change). Rule 9 (server composition) does not apply by the diff (the composition is untouched), but the two-server e2e starts the real composition anyway and is in the pick.
- **Build inputs (TESTING.md "Fresh-start build"):** none of the two paths is a manifest, tsconfig, script, workflow, contract package or SDK package; no `package.json` changes; the fresh-start proof is not triggered. I still use a fresh clone, a frozen install and the server build (the e2e needs a build of this worktree: `autobyteus-server-ts/dist/app.js`).
- **Module graph and typechecks:** `pnpm check:module-cycles --ticket` (AC-002: `private-network <-> services` gone at depths 1–3, 0 new; compared with the designer's `evidence/SD-01-node-visibility-experiment-cycle-check.log`); both workspace typechecks (TESTING.md "whatever the change touches"; the server one is the proof that the composition and the tests still fit the narrowed type); the server build.

Picked groups, with what I run from each:

| Group / layer | Why picked | Files / checks I run |
| --- | --- | --- |
| `remote-collaboration` → `server-unit` | the changed module, its tests and its users live here | the 43 server-unit files, in one vitest run in a fresh clone, at HEAD; the private-network folder files also at the base for parity |
| `remote-collaboration` → `server-e2e` (`private-network-two-server.e2e.test.ts`) | the one test that drives `NodeVisibility` through real GraphQL on two real built servers (PN-03) | the server build, then the file under `env -i` as its header says; the other seven e2e files of the group by judgment (see Planned Cases) |
| `remote-collaboration` → `server-integration` (mDNS) | gated local-network announcement test | run as far as its prerequisite and gate allow; otherwise `Not Tested` with the reason |
| `settings` → server layers | the settings service imports the keys from the changed module | the 7 server-unit files, the integration file, `server-settings-graphql.e2e` |
| `others` (always) | every ticket | `pnpm check:test-catalog`, licensing, hygiene, `pnpm check:module-cycles --ticket`, the `others` layer keys by their commands |
| A journey beyond the unit tests: the built server over real GraphQL, the way an owner uses it | the unit tests use plain stores; only PN-03 uses the real settings service | what PN-03 does not cover, by a small driver of my own against one built server on a loopback port in the sandbox: `setNodeVisibility(privateNetwork: true)` persists and survives a restart (the `<data>/.env` is the storage), `null` arguments write nothing, the refusal leaves the switch off, `nodeVisibility` answers the stored state; HEAD vs base |

Not picked, one line each:

| Group | Reason |
| --- | --- |
| web groups, including `remote-collaboration`'s web layers | no web file changed; the GraphQL schema is unchanged |
| `agent-runs`, `teams`, `orgs`, `collaboration`, `app-runtime`, `run-history` and the `*-runtime` groups | catalog rule 1 and 4 do not apply: no owner input and no run behavior changed |
| `server-lifecycle`, `migrations` | the composition and startup order are untouched (rule 9 does not apply by the diff) |
| the gated live mDNS test on the real local network of the sandbox host | publishes the production service type `_autobyteus._tcp` where other nodes browse; the sandbox is loopback-only; see Not Tested |

Files to run are the "Files / checks" column; `pnpm test-catalog:files <group>…` supplies the exact list per layer key.

### Union After Reading The Implementer's Plan

`implementation-coverage-investigation.md` (IMP-01..IMP-12) was read after the pick above was saved. Its plan matches my pick (same groups, same module-graph and typecheck checks, same two settings tests as a side check). What it adds, and what I add:

| Item | From | Decision |
| --- | --- | --- |
| `tests/unit/services/settings/server-settings-service.test.ts` and `tests/unit/api/graphql/types/settings/server-settings.test.ts` as a side check of the settings service the composition passes in | implementer | included (API-05e runs the whole `settings` server-unit layer, API-06 the two files at the base) |
| the 11 implementer mutants (IMP-06), the 3 type-drift probes (IMP-07) | implementer | **not reused**: I write my own 25 mutants of `node-visibility.ts` (API-07) and 5 drifts of both sides of the type, two of which edit the service instead of the type (API-07b) |
| the emitted-output hash of `tsc -p tsconfig.build.json` (IMP-03c, IMP-05b) | implementer | **not reused**: I rebuild both sides myself (API-08), and add the comparison of the full `build:full` output against the base's emit (API-09b) |
| the two baseline failures in `private-network-resolver.test.ts` (FU-001, "already sent") | implementer | I establish the cause first-hand (Rule 9) and add a control that hides the container marker (API-05f) |
| the HEAD tests against the base module (IMP-04) | implementer | rerun by me at the final tree (API-06) |
| the two-server e2e and the gated mDNS test (left to me by the implementer) | implementer | API-10 (PN-01..PN-10 with the scripted AGY fixture), API-12b (the whole `remote-collaboration` server-e2e layer), API-13c/d (mDNS attempt and its control) |
| real-server evidence beyond the e2e: my own journey over one built server, HEAD output only (the built JavaScript is byte-identical to the base's, API-09b), with negative controls on the built module | me | API-11, API-11b; negative controls of the e2e itself API-10b |
| the rest of the `others` group, both typechecks, the secret gate, a trial merge on the moved base with the strict cycles check | me | API-14, API-15a..g, API-05a, API-17, API-18 |

Nothing from the implementation handoff is planned as `Reused`: every implementer result is rerun first-hand at the validated commit in a fresh clone.

*Order note:* the Independent Group Pick above was written first, as required. The cases and probes were fixed one by one in the progress log and in `evidence/API-scripts/probes/` before each ran; the sections below were completed after the run, with the cases as executed. No durable test was changed by me, so no durable-coverage edit preceded this plan.

## Current Requirement And Design Basis

A behavior-preserving, type-only change (Round 11, Task autobyteus-106): `autobyteus-server-ts/src/private-network/node-visibility.ts` stops importing `ServerSettingsService` from `services/`. Its `settings` input becomes a local, non-exported type `VisibilitySettings` that lists only the two calls it makes (`getBooleanSetting(key: string): boolean | null`, `setBooleanSetting(key: string, enabled: boolean): void`); the composition keeps passing the server settings service unedited. Required proofs, from `requirements-doc.md` and `design-spec.md`:

- **AC-001 / REQ-001 / UC-001:** `git grep -n -E "from ['\"](\.\./)+services/" -- autobyteus-server-ts/src/private-network` finds nothing; the `src` diff touches only `private-network/node-visibility.ts`, only the import and the `settings` type; the server typecheck passes (production 0 errors, tests at the baseline 848 in 275 files).
- **AC-002 / REQ-002:** `pnpm check:module-cycles --ticket`: `private-network <-> services` gone at depths 1, 2 and 3, no pair added; equal to the designer's SD-01 experiment (server `src` 83/673/77 → 83/672/76, 306/1944/114 → 306/1943/113, 397/2485/134 → 397/2484/133; totals 91/226/260 → 90/225/259). Strict mode on the integrated merge is delivery's.
- **AC-003 / REQ-003 / UC-002, UC-003:** the existing private-network unit tests pass unchanged (`node-info.test.ts` :33 and :42, `local-network.test.ts` :168, the rest of `tests/unit/private-network`); four new direct `NodeVisibility` tests in `node-info.test.ts` ((a) a stored `null` reads as off on its own and `state()` is frozen, (b) `set({ privateNetwork: null, localNetwork: undefined })` writes nothing and still calls `changed` with the unchanged state, (c) a refused local switch writes nothing, not even a private switch in the same call, and does not call `changed`, (d) turning only the private switch on does not call `localNetworkAllowed`); each also passes against the base module, recorded.
- **AC-004:** no `package.json` version, publish or tag change; `autobyteus-server-ts/docs/modules/private_network.md` stays true with no edit; nothing against the user's node or real data.
- **Persisted data:** `Not Affected` (the stored keys `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE` and their values are unchanged). Data continuity: stored switches stay as they are. No legacy or compatibility retention is allowed: the old `Pick<ServerSettingsService, …>` and its import must be gone with no alias (I check the source and the emitted `.d.ts`).
- **Decisions in force:** DEC-001 (no release, publish, version or tag), DEC-002 (narrow the input rather than move the keys), DEC-003 (tests in `node-info.test.ts`), DEC-004 (review no matter how small: ARCH-REV-001 and CRR-001 done), DEC-005 (delivery finalizes after reviews and validation pass, re-fetching before the merge, and tells the Project Task Manager the merge commit, Task 106).

## Supported Scenarios And Real Usage

- Designer use cases covered (`UC-*`): UC-001 (structure: `private-network` imports nothing from `services`), UC-002 (the owner reads the visibility: both off unless the stored setting is `true`), UC-003 (the owner changes the visibility: the local switch is refused with `LOCAL_NETWORK_NOT_ALLOWED` while the node does not accept its local network, only booleans are written, `changed` is told the new state).
- Real-use scenarios added from investigating the implemented behavior, each with its real trigger:
  - A fresh node: the owner reads `nodeVisibility` over GraphQL (both off, nothing stored) and turns the private switch on and off (UC-002, UC-003; trigger: the owner's GraphQL calls, as the web app makes them).
  - The web app sends `null` for a switch it does not change (GraphQL arguments are nullable) or omits the arguments: nothing is written, the unchanged state is answered and announced (UC-003; the implementer's suggested case).
  - The owner asks for the local switch while the node does not accept its local network, alone and together with a private switch: refused, nothing written (UC-003).
  - The owner turns the local switch off: always allowed, stored as `false` (UC-003).
  - A node restarted on the same data folder reads the stored switches the same; an existing data folder with stored `true`, `TRUE`, `yes` or an empty value reads as before through the real settings service (UC-002, data continuity).
  - Another node finds this node only while it is visible on the network (PN-03 of the two-server e2e; UC-002 as seen by a peer).
- Scenarios that fit no listed use case (recorded under Ambiguities Or Reroute Triggers): `None`.
- Scenarios the designer rejected as `Technically Possible but Unsupported/Contrived` (not tested): none recorded; I do not test a second `NodeVisibility` constructed with a settings object that has more methods (structurally allowed, no caller does it).

## Changed Behavior Summary

| UC ID / Boundary | Status | Upstream Evidence | Coverage Consequence |
| --- | --- | --- | --- |
| UC-001 | `Refactored` (structure) | REQ-001, REQ-002, AC-001, AC-002, SD-01 | prove no `services` import in `private-network` and the diff limits (API-03), the pair is gone with no new pair and equals SD-01 (API-04, API-04b), and the same on the moved base (API-17) |
| UC-002 | `Passing through` | REQ-003, AC-003, design E1–E4 | prove reads are unchanged: unit (API-05d, API-06), mutants A1–A6 (API-07), emitted `.js` identical (API-08, API-09b), the real settings service on stored values (API-11 J1, J9–J11) |
| UC-003 | `Passing through` | REQ-003, AC-003 | prove writes, refusal and announcement are unchanged: unit, mutants B, C, D (API-07), PN-03 over two real servers (API-10), journey J2–J8 (API-11) |
| The `settings` input type of `NodeVisibility` | `Changed` (type) | REQ-001, AC-001, DEC-002 | prove the composition and the test fakes still fit (API-05a), drift is caught on both sides (API-07b), no alias or `Pick` remains (API-03, API-08 `.d.ts` diff), the web typecheck is unchanged (API-14) |
| Stored keys `PRIVATE_NETWORK_VISIBLE`, `LOCAL_NETWORK_VISIBLE` | `Passing through` (persisted data `Not Affected`) | design, AC-004 | prove names and values read and written as before: the keys appear in `<data>/.env` (API-11 J2, J6, J8), existing folders read as stored (J9–J11), key-name edits break the journey (API-11b Y4, Y5) |

## Changed Surface And Boundary Classification

| Surface / Boundary | Affected? | Actual Changed Boundary | Repository Evidence Available | Material Risk Not Exercised By That Evidence | Candidate Broader Validation Mode |
| --- | --- | --- | --- | --- | --- |
| Domain / backend logic | Yes (a type only) | `NodeVisibility`'s constructor parameter type | unit tests with plain stores; the server production typecheck | the unit tests use plain objects; only the composition and PN-03 use the real settings service | the built-server journey and the two-server e2e (selected) |
| API / transport / contract | No (GraphQL schema unchanged) | none | `web-generated-graphql-current` (the web's generated schema equals the server's), PN-03 over real GraphQL | none | none beyond what ran |
| Frontend component / state | No | none | none needed | none | none |
| Browser integration / user journey | No | none | none | none | none |
| Authentication / session / permissions | No | `requireOwner` on both operations is untouched | PN-03 / PN-02 phone refusals; the resolver unit test | none | none |
| Desktop renderer / web-equivalent UI | No | none | none | none | none |
| Desktop shell / Electron-specific integration | No | none | none | none | none |
| Process / lifecycle | No | the composition builds `NodeVisibility` once at start | built-server start in the e2e and my journey, restart on the same data folder (J7) | none | covered |
| Persisted-data transition | No (`Not Affected`) | none | existing-data readings (J9–J11) | none | covered |
| Worker / queue / distributed coordination | No | the announcer sync on `changed` | unit tests (announce on a null argument, none on refusal) | the real local-network announcement (mDNS) cannot run in a loopback-only namespace | `Not Tested`, see below |
| External integration | Yes, only the gated mDNS test | none changed | gated integration test (it builds the announcer with a plain `{ state }` stub, not `NodeVisibility`) | needs multicast on a real network | `Not Tested`, see below |

## Project Execution Discovery

- Assigned task worktree / workspace: `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r11-node-visibility-settings` (branch `codex/module-dependency-r11-node-visibility-settings`); the validation ran in a fresh clone of the commit under test (sandbox `/tmp/api106r11`, removed afterwards).
- Project type and runtime stack: pnpm monorepo, TypeScript; server `autobyteus-server-ts` (vitest 4.1.12, `tsc`), web `autobyteus-web` (vitest 3.2.7, Nuxt); Node v22.23.5, pnpm 10.28.2, Linux aarch64.
- Project testing guideline path(s): `TESTING.md` (root), `TEST-CATALOG.md`; no closer `TESTING*.md`. `AGENTS.md`, `DESIGN.md`, `RELEASE.md` read for scope.
- Conflicting, missing, or unclear project instructions: none. (TESTING.md's server e2e command is `pnpm test:e2e` or one file under `env -i`; I ran the catalog's layer lists as one vitest command per layer, with the scripted AGY fixture env the two-server file's header names.)
- Changed build-input paths (TESTING.md list compared with `git diff --name-only 5b7bc71aea HEAD -- . ':!tickets'`): `None` (two paths: one `autobyteus-server-ts/src` file and one test); the fresh-start build proof is not triggered, and I still used a fresh clone, a frozen install and the server build.
- Required environment variables or secrets available: `N/A` (none needed; the test vault is deliberately unset; no key was read from any `.env` file or the environment; the journey uses a random synthetic launch credential created at run time and never printed).

| Instruction / Configuration Path | Authority / Purpose | Commands, Setup, Or Constraints Learned |
| --- | --- | --- |
| `TESTING.md` ("Server E2E", "Server unit", "Server integration", "Both typechecks, whatever the change touches", "Using the test catalog", Rules 2, 5, 6, 9) | the project's test layers and rules | catalog groups by `node scripts/test-catalog/files.mjs <group>`; both typechecks; never test against the user's running AutoByteus; stop what I start; assertions first; no failure closed as pre-existing without its cause |
| `TEST-CATALOG.md` | groups `remote-collaboration`, `settings`, `others` | file lists per layer key; "Changes that reach other features" rule 3 |
| `autobyteus-server-ts/package.json` | scripts | `build` = `build:full` = clean, `tsc -p tsconfig.build.json`, copy assets, release identity, sanitized bootstrap smoke; `typecheck` runs `prepare:source` first (shared packages + Prisma client): the unit tests need it; `test:integration:prepare` builds the server, application frontend SDK, devkit and the Brief Studio package (the whole `remote-collaboration` e2e layer needs the last one) |
| `scripts/module-cycles` (`pnpm check:module-cycles --ticket`, strict default) | AC-002 | needs the base ref in the clone (`git update-ref refs/remotes/origin/personal <base>`); refuses uncommitted changes in files it reads (my own build debris counts); run before any build |
| the two-server e2e header (`tests/e2e/private-network/private-network-two-server.e2e.test.ts`) | how to run PN-01..PN-10 | prerequisite `pnpm -C autobyteus-server-ts build`; PN-08 and PN-10 need `RUN_AGY_FAILURE_E2E=1` and `ANTIGRAVITY_CLI_COMMAND=<repo>/autobyteus-server-ts/tests/fixtures/agy-failure-cli.mjs` (a scripted fixture in the repo, no real provider) |
| `AGENTS.md` (real provider keys) | keys only through the test vault | none used |

| Component / Dependency | Working Directory | Start / Setup Command | Runtime / Resource Notes | Readiness Check | Stop / Cleanup Method |
| --- | --- | --- | --- | --- | --- |
| fresh clone, unprivileged uid 65534, private loopback-only network namespace, `env -i`, disposable HOME with offline caches; two variants (`bin/fresh` keeps the namespace's capabilities, `bin/fresh2` drops them: see API-05c) | `/tmp/api106r11` | `bin/prepare gate`, `bin/clone gate <worktree> <sha>`, `bin/run <case> <command…>` | one heavy run at a time; `uptime` checked | `git status` clean, HEAD equals the commit under test | `rm -rf /tmp/api106r11`; scripts archived in `evidence/API-scripts/` |
| built server `dist/app.js` of HEAD (built in the clone) | `autobyteus-server-ts/` | `pnpm -C autobyteus-server-ts build`, later `test:integration:prepare` | the e2e and my journey spawn it on free loopback ports (never 8000 or 8001) | `/rest/health` answers | the spawning script stops it (SIGTERM), the process scan after each run shows none left |
| two real servers, stand-in extension and stand-in relay per node | created by the e2e helper in a temp folder under the sandbox's `TMPDIR` | started by `startPrivateTestNetwork` | fake addresses 100.64.0.x are reached only through the relay | each node's `/rest/health` | the test's `afterAll` |

| Data / Fixture / Identity Need | Existing Project Mechanism Or Creation Method | Environment / Data-Safety Notes | Cleanup / Retention |
| --- | --- | --- | --- |
| a fresh data folder per node and per journey case, with the `.env` the e2e helper writes (host, `APP_ENV=test`, log level) | the helper's own `Node.start`, mirrored in my journey | disposable HOME and TMPDIR inside the sandbox; no data of the user | removed with the sandbox |
| existing-data folders for J9–J11 (`.env` with `PRIVATE_NETWORK_VISIBLE` and `LOCAL_NETWORK_VISIBLE` set to `true`, `TRUE`, `yes`, empty, `false`) | written by the journey before the node starts | synthetic values | removed after each case |
| a synthetic owner launch credential (`own_` + 32 random bytes), different per run | the node access model's launch credential, as the desktop app hands it to its own node | never printed (the journey replaces it in any error text); no `own_` token appears in the API logs | in-process only |

## Persisted Data Transition Coverage Basis (When Applicable)

- Approved decision: `Not Affected` (design spec: the stored switches and their values are untouched).
- Design-spec and implementation-handoff references: `design-spec.md` ("Persisted Data / State Transition Decision"), `implementation-handoff.md` (Persisted Data Transition Check).
- Representative existing-data setup and required behavior: existing data folders with each stored form read as before through the real settings service (J9: `true`/`true`; J10: `TRUE`/`yes`; J11: empty/`false`), and a restart on the same folder (J7).
- Evidence planned for the approved outcome: the diff contains no storage path (API-03: two paths, `private-network/node-visibility.ts` and a test), the emitted JavaScript is byte-identical (API-08, API-09b), the journey's stored lines (`.env`) show the unchanged key names.
- Migration-specific completion/recovery scenarios: `N/A`.
- Upstream ambiguity or reroute required: `No`.

## Existing Durable Coverage Inventory

| Path / Test | Current Assertion Or Intent | Related Requirement / Acceptance Criteria / Design | Validity Decision | Evidence | Action |
| --- | --- | --- | --- | --- | --- |
| `autobyteus-server-ts/tests/unit/private-network/node-info.test.ts`, describe `NodeVisibility` (2 existing + 4 new cases) | both switches off by default and set one at a time; the local switch turns on only while the node accepts its local network, off is always allowed; new: a stored `null` reads as off per switch and the state is frozen; a `null` or missing switch is not written and the change is still announced; a refused local switch writes nothing and announces nothing; the check is asked only when the local switch is being turned on | AC-003, UC-002, UC-003, REQ-005, REQ-018 | `Still Valid` | API-05d (all six pass), API-06 (the four new pass at the base module too), API-07 (23 of 25 mutants killed, the two survivors are unchanged key-name lines) | none |
| `node-info.test.ts`, the rest (`NodeInfoResponder`, `POST /rest/remote/info`, `GET /rest/private-network/relay`, `provider-switch`) | each user of the visibility state, with a stand-in | AC-003 | `Still Valid` | API-05d, API-06 | none |
| `tests/unit/private-network/local-network.test.ts` (`NodeVisibility` "tells its listener after each change" at :168; announcer, browser) | the announcement follows the switch | AC-003 | `Still Valid` | API-05d | none |
| `tests/unit/private-network/private-network-resolver.test.ts`, four cases | the GraphQL resolver with phone refusal, switch changes, Found, Use/Stop | UC-003 | `Still Valid` | API-05d, API-06 | none |
| `private-network-resolver.test.ts`, "NAS-08 the private network's overview is the owner's…" and "NAS-08 REQ-017 joined…" | overview `vpn.state` `notRouted` | not this ticket | `Still Valid` as an assertion; environment-coupled: the test composes the real private network with the real container detection (`/.dockerenv`), so it fails in any container | API-05f (cause and control: hidden marker → 6 of 6 pass), API-06 P1 (the same two fail at the base) | none; already `follow-ups.md` FU-001 (urgent class: fails on the base commit; already sent by the implementer) |
| the other six files of `tests/unit/private-network/` (found-nodes, private-network-gate, private-network-listener, private-network-role, provider-switch, vpn-scanner) | the private network's other parts | passing through | `Still Valid` | API-05d | none |
| `tests/unit/services/settings/server-settings-service.test.ts`, `tests/unit/api/graphql/types/settings/server-settings.test.ts`, and the rest of the `settings` server-unit layer | the settings service the composition passes in | UC-002, UC-003 (the real provider of the narrow type) | `Still Valid` | API-05e (7 files, 122 tests) | none |
| `tests/e2e/private-network/private-network-two-server.e2e.test.ts` PN-01..PN-10 | the private network between two real servers; PN-03: Found lists a node only while visible, info answers only on the network the node is visible on, the local switch is refused while the node does not accept its local network | UC-002, UC-003, AC-003 | `Still Valid` | API-10 (10 of 10), API-10b (four edits of the built module each fail PN-03), API-12b | none |
| the other seven server-e2e files of `remote-collaboration` and the four of `settings` | pairing, delegation, node files, runtime switch, server settings GraphQL, personal settings, avatar | passing through | `Still Valid` | API-12b, API-13a | none |
| `tests/integration/services/settings/server-settings-service.integration.test.ts` | persisted AppConfig round trip | passing through | `Still Valid` | API-13b | none |
| `tests/integration/private-network/local-network-mdns.integration.test.ts` (gated) | real multicast DNS with the test-only type `_autobyteus-test._tcp`; builds the announcer with a plain `{ state }` stub, never `NodeVisibility` | AC-013 of an earlier ticket | `Still Valid`, not runnable here | API-13c (attempt), API-13d (control) | `Not Tested`, see below |
| `tests/architecture/others/web-generated-graphql-current.test.ts` | the web's generated GraphQL equals the server's current schema | AC-004 (schema unchanged) | `Still Valid` | API-15b (with a direct pnpm; API-15a fails only in the sandbox's offline corepack) | none |
| `tests/unit/node-files/node-file-reader.test.ts` ("answers a path the operating system refuses…") | a chmod-000 folder is refused | not this ticket | `Still Valid` | API-05b fails only under my capability-keeping sandbox variant; API-05c shows it passes without capabilities | none |

## Planned Cases

| Case ID | Use Case And Criteria | Boundary / Surface | Kind | Planned Command Or Steps | Why |
| --- | --- | --- | --- | --- | --- |
| API-01 | AC-001 scope, base | repository state | `Existing Test` | `probes/state.sh` in the fresh clone: HEAD, base present, product diff 2 paths +55/−6, product tree = `e846f0ec03` | proves what is validated |
| API-02a | AC-004 | install | `Existing Test` | `pnpm install --frozen-lockfile` alone | the release job's own install order |
| API-03 | AC-001, AC-004, UC-001 | static inventory | `Temporary Probe` | `probes/inventory.sh`: no `services` import in `private-network`, the one-file source diff with its hunks, the type not exported, only two methods called, the reverse edge, users by name, manifests and docs | an oracle of my own, independent of the implementer's |
| API-04 | AC-002, AC-004 | module graph, catalog, licensing, hygiene | `Existing Test` | `probes/cheap.sh`: `pnpm check:module-cycles --ticket` first, then `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py` | cycles before any build |
| API-04b | AC-002 | module graph | `Temporary Probe` | diff of my count/result block with SD-01's | the designer's experiment is the reference |
| API-05a | AC-001, AC-004 | server typecheck (runs `prepare:source`) | `Existing Test` | `pnpm -C autobyteus-server-ts typecheck` | TESTING.md: both typechecks; the composition and the test fakes must fit the narrow type |
| API-05b..d | AC-003, UC-002, UC-003 | catalog `remote-collaboration` server-unit (43 files) | `Existing Test` | `probes/group-layer.sh remote-collaboration server-unit` (b: first run, c: cause of one sandbox-only failure, d: rerun in the no-capability variant) | the changed module, its tests and its users |
| API-05e | AC-003 | catalog `settings` server-unit (7 files) | `Existing Test` | `probes/group-layer.sh settings server-unit` | the settings service is the real provider of the narrow type |
| API-05f | Rule 9 | the two NAS-08 failures | `Temporary Probe` | `probes/nas08-cause.sh`: marker, detection, rule; the file as is vs with `fs.existsSync('/.dockerenv')` hidden | the cause of a base failure, first-hand |
| API-06, 06b, 06c | AC-003, REQ-003 | base parity | `Temporary Probe` | `probes/base-parity.sh`: the 11-file set at the base (control), HEAD's `node-info.test.ts` against the base module; the same set at HEAD; names diff with `LC_ALL=C` | "the new tests run against the base module" |
| API-07 | REQ-003, AC-003 | mutation | `Temporary Probe` | `probes/mutations.sh`: 25 one-edit mutants of `node-visibility.ts` (reads, writes, refusal, announcement, result, key names) against `tests/unit/private-network` + `server-settings-service.test.ts` | proves the durable tests discriminate |
| API-07b | AC-001 | type drift | `Temporary Probe` | `probes/drift.sh`: five drifts, three on the service side, two on the type side, `tsc -p tsconfig.build.json --noEmit` | the narrow type must not drift unnoticed from the service |
| API-08 | UC-001, REQ-001, AC-004 | emitted output | `Temporary Probe` | `probes/emit-compare.sh`: `tsc --outDir` at HEAD and at the base, sha256 of every file, the module diffs | proves the rest of the server is byte-identical and the changed module differs only in its declaration |
| API-09a, 09b | AC-004 | server build | `Existing Test` | `pnpm -C autobyteus-server-ts build`; then `probes/build-vs-base.sh` | the e2e and the journey run this build; its JavaScript equals the base's |
| API-10 | UC-002, UC-003, AC-003 | two real servers | `Existing Test` | the two-server e2e with the scripted AGY fixture, verbose | the one test that drives `NodeVisibility` through real GraphQL on two real built servers |
| API-10b | the e2e's own sensitivity | e2e | `Temporary Probe` | `probes/e2e-controls.sh`: four edits of the built module, the e2e each time | an e2e that cannot fail proves nothing |
| API-11 | UC-002, UC-003, persisted data | one real built server | `Journey` | `probes/journey.mjs` via `journey-run.sh`: J1..J11 | what PN-03 does not cover: persistence, null and omitted arguments, refusal with a private switch, restart, existing data |
| API-11b | the journey's own sensitivity | journey | `Temporary Probe` | `probes/journey-controls.sh`: six edits of the built module | a journey that cannot fail proves nothing |
| API-12a, 12-prepare, 12b | AC-003, passing through | catalog `remote-collaboration` server-e2e (8 files) | `Existing Test` | `probes/group-layer-env.sh remote-collaboration server-e2e`; a: blocked by my missing prerequisite, `test:integration:prepare`, b: rerun | the whole server part of the group |
| API-13a, 13b | passing through | catalog `settings` server-e2e (4 files) and server-integration (1 file) | `Existing Test` | `group-layer(-env).sh settings server-e2e`, `settings server-integration` | the settings service is the real provider |
| API-13c, 13d | AC-013 (earlier ticket) | gated mDNS test | `Existing Test` | `RUN_LOCAL_NETWORK_MDNS=1 … vitest run local-network-mdns.integration.test.ts` in the namespace; a control of the interface flags | run as far as the environment allows, then say why not |
| API-14 | AC-001, AC-004 | web typecheck | `Existing Test` | `pnpm -C autobyteus-web typecheck` | TESTING.md: both typechecks |
| API-15a..g | `others` always run | catalog `others` | `Existing Test` | server-unit (+ the GraphQL control with a direct pnpm), scripts-node, `package:autobyteus-ts`, server-integration, web-nuxt, `conversation-order`, `native-input-history` (+ cause by git queries), web-probe | the catalog's always-run group |
| API-16 | cleanliness | the clone | `Temporary Probe` | `probes/final-state.sh` | what the run leaves behind |
| API-17 | AC-002 | trial merge on the moved base | `Temporary Probe` | `probes/trial-merge.sh`, `probes/strict-cycles.sh` in the disposable clone | `origin/personal` moved while I validated; the strict check is delivery's, this is information for it |
| API-18 | secrets | repository | `Existing Test` | gitleaks over the ticket folder before the evidence commit, `scripts/check_secrets.sh 5b7bc71aea..HEAD` after (host) | the project's secret gate |
| API-19 | cleanliness | the sandbox | `Temporary Probe` | copy `bin` and `probes` to `evidence/API-scripts/`, remove the sandbox, scan `/proc/<pid>/cwd` | stop what I started |

- Test progress log needed (more than one case, or a long case): `Yes` (`api-e2e-test-progress.md`)

## Durable Coverage To Add

None. The implementer's four tests cover every behavior of `NodeVisibility` this ticket might disturb (reads, writes, refusal order, announcement); my 23 killed mutants confirm it. The two survivors (the stored key names, which the ticket does not touch) are pinned by my temporary journey and by nothing durable: recorded as a follow-up row (FU-002) instead of a test added after the independent code review, which DEC-004 would send back to review for a pin on lines this ticket does not change.

## Durable Coverage To Update

None.

## Durable Coverage To Remove

None. (`git diff` of the tests shows the only deleted lines are the three of the `settingsStore` helper the implementer extended; API-03.)

## Not Tested / Infeasible / Deferred

| Behavior / Boundary | Reason | Risk | Only The User Can Check? | Required Follow-Up Or Escalation |
| --- | --- | --- | --- | --- |
| the gated mDNS integration test on a real multicast network, and the real announcement of a node (`_autobyteus._tcp`) on a local network | the sandbox network namespace has only `lo` (no multicast flag, no route to 224.0.0.251: API-13d), so the attempt finds nothing (API-13c); running it on the host's real network is outside the safety rules; the test builds its announcer with a plain `{ state }` stub and never constructs `NodeVisibility`, so it does not reach this change; the announcer's reaction to `changed` is covered by unit tests (b, c) | very low: the change is type-only and the emitted JavaScript is byte-identical (API-08, API-09b) | `No` (no criterion needs it) | none; delivery may run it on a real network if the user wants live proof |
| `tests/e2e/remote-collaboration/peer-background-task-status.e2e.test.ts` (PBS-01) | gated by `RUN_PEER_BACKGROUND_STATUS_E2E=1`; a peer run's background-task count; no code of this ticket is on its path | none | `No` | none |
| `tests/e2e/remote-collaboration/peer-host-refused.e2e.test.ts` | skips itself unless `lvh.me` resolves to loopback (public DNS); the sandbox has no network beyond loopback | none | `No` | none |
| `autobyteus-web/tests/e2e/others/native-video-node.mjs` (web-probe layer) | needs `ffmpeg` and a phone or simulator; no code of this ticket is on its path | none | `No` | none (same decision in earlier rounds) |
| `pnpm check:module-cycles` strict on the merge delivery makes | the merge does not exist yet; I ran the strict check on a trial merge of the moved `origin/personal` (`f8e276e709`) into HEAD in my disposable clone (API-17): equal counts and no new pair | the ticket-scope check equals SD-01 (API-04b), the trial merge equals it on the new base | `No` | delivery runs it on its own merge (expect server `src` 83/672/76, 306/1943/113, 397/2484/133; totals 90/225/259) |
| other operating systems and CPU architectures; Node versions other than v22.23.5; Windows (the two-server suite is skipped on `win32`) | one environment | very low: a type-only change in portable TypeScript | `No` | none |
| the whole server and web suites | the `remote-collaboration` and `settings` server layers, the `others` group and both typechecks ran; no web file changed | very low | `No` | none |
| the user's own running node and data | never touched (rules); every server ran on a free loopback port in the namespace, never 8000 or 8001 | none | `No` | none |

## Ambiguities Or Reroute Triggers

| Issue | Classification | Evidence | Recommended Owner |
| --- | --- | --- | --- |
| Two NAS-08 tests in `private-network-resolver.test.ts` fail in any container (`/.dockerenv` makes the real container detection answer `container` where they expect `notRouted`). The cause is first-hand: API-05f (the same file passes 6 of 6 with the marker hidden). They fail identically at the base (API-06 P1). `follow-ups.md` FU-001 records them (urgent class: red on the base commit) and says the implementer sent it; I checked the row and added my cause evidence to it. | none for this ticket (out of scope, existing follow-up) | API-05f, API-06, `follow-ups.md` FU-001 | Solution Designer (the row's recipient), already informed |
| The two key-name literals (`PRIVATE_NETWORK_VISIBLE`, `LOCAL_NETWORK_VISIBLE`) are pinned by no durable test: unit tests use the exported constants, and PN-03 only switches and finds. Mutants E1 and E2 survive in the unit set; my journey (Y4, Y5) catches them. A rename would silently orphan stored switches. | none for this ticket (the lines are unchanged); a follow-up | API-07, API-11b | Solution Designer: `follow-ups.md` FU-002, not urgent |
| `tests/unit/node-files/node-file-reader.test.ts` fails when run as uid 65534 with all capabilities kept (my first sandbox variant); the test's own guard checks only `getuid() !== 0`. It passes without capabilities. This is a property of my sandbox, not of the project or this ticket. | none | API-05b, API-05c | none (recorded in my notes; no row) |
| `origin/personal` moved from `5b7bc71aea` to `f8e276e709` during the validation (a merged ticket `anthropic-thinking-prefix-binding`: `autobyteus-ts` agent loop, LLM renderers and memory, the server's `memory-sync-path-policy.ts` and tests, docs; no file under `private-network`, `services`, `compositions` or `tests/unit/private-network`). A clean merge exists (`git merge-tree`), and the strict cycles check on a trial merge equals the ticket-scope result. | none: the two sides do not meet in code; delivery re-fetches and decides its rerun plan (DEC-005) | API-17 | Delivery Engineer |

## Investigation Decision

- Proceed To API/E2E Execution: `Yes` (executed; see the report)
- Repository-Resident Durable Coverage Will Be Added / Updated / Removed: `No`
- Reroute Required Before Validation Execution: `No`
- Recommended Owner If Reroute Required: `N/A`
- Notes: the validation's value beyond the implementer's is first-hand reruns at the final tree in a fresh clone, 25 own mutants and 5 own type drifts, an emitted-output byte comparison (also of the full build), the two-server e2e on the built server with its negative controls, a journey over one built server with negative controls (persistence, null and omitted arguments, refusal, restart, existing data), the whole `remote-collaboration` and `settings` server layers, the cause of the base failures, and a trial merge on the moved base.
