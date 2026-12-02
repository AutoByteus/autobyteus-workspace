# Code Review Report — application-sdk-npm-publishing (autobyteus-45)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004; REQ-001..REQ-013, AC-001..AC-011, QR-001..QR-003)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (probe rows for the runner, Linux executable name, version read)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-005)
- Design Spec Reviewed As Context: `design-spec.md` (SR-005: data contract R1–R4, stop rule AR-001, DS-001..DS-007)
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-001, FU-002), `handoff.md`
- Relevant Solution Revision IDs: `SR-005`
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: `ARCH-REV-001`, `ARCH-REV-002`, `ARCH-REV-003` (Pass)
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-001)
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: `1`
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: implementation complete, IR-001, code commit `70ff73b05e`
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Coverage Investigation / Execution Coverage / API/E2E records: N/A (implementation review)
- Failing Scenario IDs / Commands / Evidence: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. There is a new process boundary with a lifecycle and stop rule, a cross-version contract (R2, DESIGN.md rule 9 exception), and a credential-handling publish workflow, across about 36 files in two subsystems. No correction.

## Review Scope

- Changed implementation and behavior reviewed: `git diff fc9bbd793f 70ff73b05e`, 36 files. The devkit `src/engine/` (5 new files), `validate`/`start`/`dev`/standalone session/`pack`/`cli.ts`, the four `package.json`s, lockfile, in-repo sample scripts, `scripts/application-sdk/*`, `.github/workflows/release-application-sdk.yml`, root scripts, RELEASE.md, docs, devkit and starter READMEs, GLOSSARY, the one-hunk server comment, and the new or changed tests.
- Files / areas reviewed: all of the above, plus the reused `development-process-lifetime.ts`, `application-standalone-package-validator.ts` (server, for test coverage), `codex-app-server-client.ts` l.106 (detached spawn), and the in-repo callers of the changed devkit functions.
- Explicit exclusions: macOS and Windows runs (DEC-006). Released-AppImage, GitHub-run and registry criteria are left to API/E2E (AC-003/005/007 real install, AC-006, AC-009 run, AC-010, AC-011). I did not rerun the recorded checks IMP-01..IMP-12; the code they exercise has not changed since they ran.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: `Yes`
- Design-spec behavior map verified against the implementation: `Yes`, traced from each command's entry (`cli.ts` → command → locator → controller → runner → R2)
- Design review report and round confirmed: ARCH-REV-003 Pass on SR-005
- Behavior-basis status: `Confirmed` (with the defects below in the confirmed paths)
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| Behavior ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| BEH-001, BEH-002 | Confirmed | four `package.json`s (repository/directory, publishConfig public, engines); devkit drops the server dep; `verify-packed-packages.mjs` inspects tarballs (no `workspace:`, no server dep/import, allowed files, license) and installs with npm and pnpm (IMP-05) | — |
| BEH-003 | Confirmed | `package-assembler.ts`: server import and standalone check removed; test `pack needs no AutoByteus installation` | — |
| BEH-004 | Confirmed | `validate.ts`: `target !== 'package' && (standalone.enabled \|\| target === 'standalone')` → `resolveAutoByteusInstallation` → `validateWithEngine` → runner `validateStandaloneApplicationPackage` → `valid`/`failed` | negative engine coverage lost, CR-002 |
| BEH-005, BEH-007 | Confirmed with defects | `start.ts` / `standalone-development-session.ts` → `startEngineHost` → `ready`; stop by IPC; `exited` for crash | CR-001 (dev Ctrl-C force-kill unreachable), CR-003 (terminal close skips `close()`) |
| BEH-006 | Confirmed | Studio client untouched; `dev --host studio` does not resolve an installation (`dev.ts`) | — |
| BEH-008 | Confirmed | sample scripts add `--autobyteus ../../autobyteus-server-ts`; locator `serverFolder` → `process.execPath` (IMP-07) | — |
| BEH-009, BEH-010 | Confirmed | workflow `verify` on every run, `publish` only on an `application-sdk-v*` tag push in environment `npm-publish`, `NODE_AUTH_TOKEN` in one step; release script `version`/`verify [--tag]` | — |
| BEH-011 | Confirmed | controller `announceAndCheck` on the `engine` event before `run`; refusal → `stop` → runner exits without importing R2 | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Behavior / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-004a | BEH-005, REQ-006, QR-003, design stop rule (AR-001) | User | Developer | Stop `dev` with Ctrl-C | terminal Ctrl-C → SIGINT to the foreground group | Normal | devkit `waitForDevelopmentShutdown(closeSession)` → watcher close → browser close → `host.stop()` (IPC stop, 15 s, then SIGKILL); runner SIGINT → `closeOnce` | no engine process survives; design DS-002: "wait for exit (15 s, then force-kill) → command ends" | REQ-006, QR-003, design-spec l.131, 152, 185 | Supported Normal Scenario | Use |
| SCN-004b | BEH-005/007, REQ-006, QR-003 | User | Developer | Stop `dev`/`start` by closing the terminal | terminal hang-up → SIGHUP to the foreground group | Normal | runner has no SIGHUP handler → default action kills it before `close()` | REQ-006: "Stopping the command (Ctrl-C, terminal close) stops the host; no host process is left running"; QR-003 lists terminal close | REQ-006, QR-003 text | Supported Normal Scenario | Use |
| SCN-003 | BEH-004, AC-003 alternate | User / CI | Developer, CI | A package the engine refuses fails `validate` | `autobyteus-app validate` | Normal | runner → R2 rejects → `failed` → exit 1 | engine diagnostic, exit 1 | AC-003 | Supported Normal Scenario | Use |
| SCN-007 | BEH-009 | Operational | Release owner | Compute the minimum and publish | `application-sdk:version`, tag push | Normal | release script; workflow | correct minimum, credential confined | DEC-008, REQ-009 | Supported Normal Scenario | Use |
| SCN-x1 | — | User | Developer | Pass `<install>/resources/server` directly as a server folder | `--autobyteus` | — | treated as a server folder and run with the developer's Node (wrong native ABI) | engine fails to load | Docs tell developers to pass the installation, not its inner folder | Technically Possible but Unsupported/Contrived | Reject |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Independent Trigger | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | On `dev` Ctrl-C/SIGTERM, the outer `waitForDevelopmentShutdown` 15 s budget fires before the controller's 15 s force-kill, so the devkit exits 1 and leaves an engine that did not finish closing | SCN-004a; design stop rule "wait 15 s, then force-kill" | Ctrl-C on `dev` while the engine's close does not finish (the case the force-kill exists for: data-contract row "runner does not finish closing → force-kill") | `closeSession` starts the outer timer, awaits `watcher.close()`, then `host.stop()` starts the inner timer → outer fires first → `process.exit(1)`; SIGKILL never sent → engine re-parented to PID 1 | Scratch run (engine `close()` blocks its event loop): `dev` Ctrl-C to the group and SIGTERM both gave `devkit exit code 1 after 15.0–15.6 s`, `Application process did not close within 15000ms.`, no "force-stopped", `engine alive after devkit exit: true`, PPID 1. The same probe on the `start` path shows the force-kill does run there, but only because the inner timer is created first inside `Promise.race([close(), …])`. Controller test uses `stopTimeoutMs: 400` directly, never through a command | Promote | This ticket | CR-001 |
| C-02 | The only test of the engine's rejection of incomplete Team-scope defaults was rewritten to assert that `pack` skips it; no test now shows that the engine (through `validate`) rejects it | SCN-003, BEH-004 preserved "same pass/fail result" | `validate` of a Team package with incomplete Team-scope defaults | server `application-standalone-package-validator.ts` l.117-121 → message → `failed` | `git grep "unknown package runtime" autobyteus-server-ts/tests` finds nothing. The server tests call the validator only with valid packages (`standalone-package-portable-defaults…`, `brief-package-team-prompt…`) or mock it. The base devkit test asserted `/slot 'team' has unknown package runtime 'null'/` | Promote | This ticket (the change removed the coverage) | CR-002 |
| C-03 | Terminal close (SIGHUP) kills the runner by default action; the host's `close()` never runs, so the host's detached descendants (Codex app-server, `detached: true` on POSIX) are left running | SCN-004b, REQ-006, QR-003 | the developer closes the terminal running `dev`/`start` | kernel/shell SIGHUP to the foreground group → runner has handlers only for SIGINT/SIGTERM/disconnect → dies → `close()` skipped | Scratch run: SIGHUP to the `dev` group → `devkit exit signal SIGHUP after 10 ms`, engine log has no `close` line. `codex-app-server-client.ts` l.106 `detached: true`. Design stop rule lists IPC stop, SIGINT, SIGTERM and disconnect; no row for terminal close, although REQ-006 names it and the design's risk note says "the stop rule now guarantees close() runs on every stop" | Promote | This ticket (the ticket's stop rule and QR-003; the in-process predecessor had the same gap) | CR-003, `Design Impact` (the design's trigger list omits an approved trigger) |
| C-04 | `AutoByteusInstallation.kind` redeclares the literal union `'installation' \| 'serverFolder'` that `engine-protocol.ts` exports as `EngineKind` | Principle 11 (one representation per concept); R1 `kind` = R3 `--kind` | — | Two declarations of the R1/R3 kind; adding a kind changes both, and the controller passes `installation.kind` to the runner, which parses against `EngineKind` | `autobyteus-installation.ts` l.12; `engine-protocol.ts` l.5 | Promote | This ticket | CR-004 (minor) |
| C-05 | Minimum computation via "tags containing the last SDK-source commit" may pick a tag that misses a concurrent branch change in a merge history | SCN-007 | release owner runs `version` after merged concurrent SDK changes | — | Throwaway repo with a main-line change, a tag, then a `--no-ff` merge of an older-dated branch change: `git log -1 -- <dirs>` returns the merge commit and `computeMinimumAutobyteusVersion` returns the later tag (1.2.0), as it should. The `git diff <tag> HEAD` guard backs it up | Reject | — | Not reachable |
| C-06 | `npm view name@version` might exit 0 for a missing version of an existing package, so publish would skip it | SCN-007 | rerun or new version publish | — | `npm view semver@99.0.0 version` → `E404 No match found`, exit 1 | Reject | — | Not reachable |
| C-07 | Wedged engine on the `start` path | SCN-004a | — | the inner timer is created first, so the force-kill runs (measured) | scratch `start`-shaped run: "force-stopped", engine gone | Reject (as its own finding) | — | Covered by CR-001's fix, which must make the order explicit rather than rely on timer creation order |
| C-08 | Release script hand-rolls semver precedence instead of using `semver` | Principle 4 | — | No defect: implements semver §11 correctly (tested), root has no `semver` dependency | `compareVersions` l.62-89 | Reject | — | Suggestion only |
| C-09 | `<install>/resources/server` passed as a server folder | SCN-x1 | — | — | — | Reject | — | Unsupported |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment is present, evidence-backed, and preserved | Pass | Handoff "Task Design Health Assessment Implementation Check" matches the code: one controller, one runner close path, reused lifetime helpers | — |
| Implementation matches approved behavior-defining supplemental artifacts | Pass | No supplements; follows the R1–R4 contract (message shapes in `engine-protocol.ts` match the design table) | — |
| Data-flow spine inventory clarity and preservation | Pass | DS-001..DS-007 traced in code in call order (Basis table) | — |
| Ownership boundary preservation and clarity | Pass | Only the controller spawns or messages the runner (`grep spawn src` → controller only); only the runner imports `<serverRoot>/dist/index.js` | — |
| Off-spine concern clarity | Pass | Locator, minimum constant and process lifetime serve their owners | — |
| Existing capability/subsystem reuse check | Pass | `closeWithinTimeout`/`waitForDevelopmentShutdown` reused; `semver` in the devkit. Their composition has a timing defect (CR-001); that is a correctness issue, not reuse | CR-001 |
| Reusable owned structures check | Fail | `EngineKind` and `AutoByteusInstallation.kind` are the same union, declared twice | CR-004 |
| Shared-structure/data-model tightness check | Fail | As above (overlapping parallel representation of R1 `kind`) | CR-004 |
| Repeated coordination ownership check | Pass | validate/start/dev call only `validateWithEngine`/`startEngineHost`; no spawn or stop logic repeated | — |
| Empty indirection check | Pass | No new interface, port or wrapper; the controller owns a real process boundary | — |
| Scope-appropriate separation of concerns and file responsibility clarity | Pass | Five engine files, one concern each; release script versus packed check split | — |
| Ownership-driven dependency check | Pass | Devkit has no server import (`git grep "from 'autobyteus-server-ts'"` → none); runner imports Node built-ins plus type-only protocol imports | — |
| Visible dependencies check | Pass | Installation and options passed as arguments; no new process-wide lookups; `MINIMUM_AUTOBYTEUS_VERSION` is a read-only constant | — |
| Authoritative Boundary Rule check | Pass | Commands depend on the controller and the locator, never on runner or protocol internals | — |
| File placement check | Pass | `src/engine/` beside `development/`, `package/`; `scripts/application-sdk/` like `scripts/server-package/` | — |
| Flat-vs-over-split layout judgment | Pass | — | — |
| Interface/API/query/command/service-method boundary clarity | Pass | `validateWithEngine(installation, {packageRoot, localApplicationId})`, `startEngineHost(...) → EngineHost {url, autobyteusVersion, stop, exited}` as designed | — |
| Naming quality and naming-to-responsibility alignment | Pass | GLOSSARY entries match code (installation, engine, engine entry, engine process, engine controller, runner) | — |
| No unjustified duplication of code / repeated structures in changed scope | Fail | CR-004 | CR-004 |
| Patch-on-patch complexity control | Pass | — | — |
| Dead code removed in the touched files and modules | Pass | Server imports and the standalone check in `pack` removed; unused `closeWithinTimeout` import removed from the session; the server comment corrected | — |
| Relevant test scenarios and assertions are clear and requirement-aligned | Fail | The rewritten Team-scope test now asserts only the `pack` side, and nothing covers the engine rejection it used to prove (CR-002). The stop-path tests miss a CLI-level wedge case (CR-001) and terminal close (CR-003) | CR-001, CR-002, CR-003 |
| Test fixtures/helpers are reasonably reusable and test structure remains coherent | Pass | `fake-autobyteus.mjs` (real process boundary, fake `.app` with `resourcesPath`), `engine-host-parent.mjs` | — |
| No stale, duplicated, or compatibility-only tests retained | Pass | The old `pack`-rejects test was rewritten to approved behavior | — |
| API/E2E readiness for the next workflow stage | Fail | Stop-rule defects CR-001/CR-003 sit on AC-005/QR-003, which API/E2E validates | Fix first |

## Source File Size And Structure Audit (If Applicable)

| Source File | Effective Non-Empty Lines Before (base) | After (raw `wc -l`) | `>500` Hard-Limit Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `devkit/src/engine/autobyteus-engine-controller.ts` | 0 (new) | 258 (274) | Pass | Assessed: one class + two entry functions + minimum check, one reason to change (engine-process lifecycle) | Pass | Pass | OK | — |
| `devkit/src/engine/autobyteus-engine-runner.ts` | 0 | 202 (220) | Pass | Pass | Pass | Pass | OK | CR-003 adds a trigger |
| `devkit/src/engine/autobyteus-installation.ts` | 0 | 183 (198) | Pass | Pass | Pass | Pass | OK | CR-004 |
| `devkit/src/engine/engine-protocol.ts` | 0 | 29 (36) | Pass | Pass | Pass | Pass | OK | — |
| `devkit/src/engine/minimum-autobyteus-version.ts` | 0 | 5 | Pass | Pass | Pass | Pass | OK | — |
| `devkit/src/commands/{validate,start,dev}.ts` | 34 / 49 / 33 | 39 / 57 / 34 | Pass | Pass | Pass | Pass | OK | — |
| `devkit/src/development/standalone-development-session.ts` | 85 | 91 | Pass | Pass | Pass | Pass | OK | CR-001 |
| `devkit/src/package/package-assembler.ts` | 101 | 94 | Pass | Pass | Pass | Pass | OK | — |
| `devkit/src/cli.ts` | 51 | 59 | Pass | Pass | Pass | Pass | OK | — |
| `scripts/application-sdk/application-sdk-release.mjs` | 0 | 228 (248) | Pass | Assessed: one script, one job (versions and minimum) | Pass | Pass | OK | — |
| `scripts/application-sdk/verify-packed-packages.mjs` | 0 | 247 (263) | Pass | Assessed: one script, one job (packed-package check) | Pass | Pass | OK | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | No in-process mode; the repository case uses the same process path |
| No legacy old-behavior retention in changed scope | Pass | — |
| Dead code removed in the touched files and modules | Pass | See the structural row |
| Approved persisted-data transition decision is followed without unnecessary migration work | Pass | `Not Affected`; same data dirs |
| No version-specific dual reads/writes or request-time old-shape fallback exists | Pass | The minimum check refuses; it does not negotiate |
| Approved transition mechanics match the reviewed design | Pass | N/A (no migration) |

## Dead / Obsolete / Legacy Items Requiring Removal (Mandatory If Any Exist)

None.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: a new outside-repository path, a publishing process and new terms. The docs, READMEs, RELEASE.md and GLOSSARY are updated in this change. The docs guide says "Ctrl-C (or closing the terminal) stops the host", which CR-003 makes untrue today.
- Files or areas likely affected: `docs/custom-application-development.md` (only if CR-003 changes the wording), the design spec's stop rule (CR-003), and `TESTING.md` (owned by API/E2E, per the design).

## Additional Material Premise Validation (When Required)

### Upstream Design-Review Material-Premise Decisions

| Premise ID | Current Status | Changed Evidence / Reason |
| --- | --- | --- |
| Data-contract row "runner does not finish closing → controller timeout 15 s > runner 10 s → force-kill" | Reclassified (for `dev`) | The design orders two budgets, but the implementation's command path has three: the reused `waitForDevelopmentShutdown` 15 s wraps the controller's 15 s. Measured as CR-001 |

### `PRM-CR-01` — Terminal close reaches the engine process as SIGHUP

- Origin: `New`
- Related approved requirement: REQ-006 ("Ctrl-C, terminal close"), QR-003
- Relevant behavior IDs: BEH-005, BEH-007
- Coherent product goal: a developer closes the terminal window that runs `dev` or `start`
- Scenario validity: `Supported Normal Scenario` (named in REQ-006)
- Initiating basis kind: `User`
- Independent trigger: closing the terminal; the shell or kernel sends SIGHUP to the foreground process group (devkit + engine process, which is spawned not detached)
- Support evidence: REQ-006 text. On Windows, Node emits `SIGHUP` when the console window closes
- Forward path: runner `main()` registers only `message`/`disconnect`/`SIGINT`/`SIGTERM`. SIGHUP's default action kills it, `closeOnce()` never runs, and neither does R2 `close()`
- Lifecycle and material consequence: the host's ordered close (runs, workers, MCP host, Prisma, vault) is skipped. The Codex app-server, spawned `detached: true`, survives as an orphan
- Reachability: `Reachable` (measured: SIGHUP to the `dev` group, no `close` line in the engine log)
- Review consequence: CR-003

## Review Scorecard (Mandatory)

- Overall score: `9.3 / 10` (simple average, for trend only)

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | DS-001..DS-007 are present in the code in call order; validate, host and stop are easy to follow | The dev stop spine has a hidden extra budget (CR-001) | Make the budget order explicit on the stop spine |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | One owner spawns and stops engine processes; one file imports R2; commands use only the controller | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | `validateWithEngine`, `startEngineHost` → `EngineHost`; R3/R4 typed in one file | `exited` is a never-settling promise on a normal stop (documented) | — |
| 4 | Separation of Concerns and File Placement | 9.4 | Five focused engine files; release script versus packed check | Controller at 258 lines, coherent | — |
| 5 | Shared-Structure / Data-Model Tightness and Reusable Owned Structures | 9.0 | R1/R3/R4 shapes are tight and match the design | `kind` union declared twice (CR-004) | One `EngineKind` used by R1 |
| 6 | Naming Quality and Local Readability | 9.4 | Names match GLOSSARY; comments explain the stop rule | — | — |
| 7 | API/E2E Readiness | 8.9 | Strong local evidence (IMP-01..12, mutation checks) | AC-005/QR-003 stop defects (CR-001, CR-003); engine negative coverage lost (CR-002) | Fix, then hand to API/E2E |
| 8 | Runtime Correctness And Behavioral Fidelity | 8.7 | Validate, host, crash and minimum paths are correct; release script and workflow correct (C-05, C-06 rejected after checks) | `dev` Ctrl-C leaves an engine that did not close (CR-001); terminal close skips `close()` (CR-003) | As CR-001, CR-003 |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | Clean cut; no in-process path | — | — |
| 10 | Cleanup Completeness | 9.5 | Server imports and dependency removed; stale server comment corrected | — | — |

## Findings

### CR-001 — `dev` Ctrl-C/SIGTERM never reaches the controller's force-kill; an engine that does not finish closing is left running (Local Fix, implementation)

- Contract: design stop rule (AR-001) and DS-002: "on Ctrl-C … host.stop (IPC stop, ignored or skipped) → wait for exit (15 s, then force-kill) → command ends"; data-contract row "runner does not finish closing → controller timeout 15 s > runner 10 s → force-kill"; QR-003.
- Where: `standalone-development-session.ts` l.32-41 and l.87 (`waitForDevelopmentShutdown(closeSession)`), `development-process-lifetime.ts` l.29-44 (outer `closeWithinTimeout(close, 'Application process')`, 15 s default, then `process.exit(1)`), `autobyteus-engine-controller.ts` l.195-217 (inner 15 s, then SIGKILL).
- Problem: the outer timer starts first (before `watcher.close()` and the browser close), so it fires before the inner one. The devkit calls `process.exit(1)` without sending SIGKILL, and the engine is re-parented to PID 1. `start` happens to work only because the inner timer is created first inside `Promise.race([close(), …])`, so the ordering there is accidental.
- Evidence: scratch run with a server folder whose `close()` blocks its event loop. Ctrl-C to the group, and SIGTERM, on `dev --no-open` → `devkit exit {"code":1} after 15589 ms`, `Application process did not close within 15000ms.`, no "force-stopped", `engine alive after devkit exit: true`, `PPID 1`.
- Required action: make the order explicit: runner budget (10 s) < controller force-kill deadline < the command's outer shutdown budget. One option is a longer outer budget for engine commands; another is a controller stop timeout clearly inside the outer budget. Add a CLI-level test: `dev` (and `start`) with an engine whose `close()` never returns control, Ctrl-C to the group, no engine process left.

### CR-002 — The engine's rejection of incomplete Team-scope defaults lost its only test (Local Fix, implementation)

- Contract: BEH-004 preserved ("same checks … same pass/fail result"); AC-003 alternate outcome.
- Where: `autobyteus-application-devkit/tests/application-devkit.test.mjs` l.97-171 (rewritten). The server check is at `application-standalone-package-validator.ts` l.110-121.
- Problem: the old test proved that the standalone check rejects a Team package with incomplete Team-scope defaults (`/slot 'team' has unknown package runtime 'null'/`). The rewrite asserts only that `pack` skips it, and its name says "validate runs it", but nothing tests that. No server test exercises any rejection of `validateStandaloneApplicationPackage` (`git grep "unknown package runtime" autobyteus-server-ts/tests` → none; the two integration tests pass only valid packages, the unit tests mock it).
- Required action: move the negative case to where the check lives, as a server integration case beside `standalone-package-portable-defaults.integration.test.ts`. It should cover incomplete Team-scope defaults rejected, then completed defaults accepted. This is a test-only addition with no server code change, so R2 stays frozen. Alternatively, rename the devkit test so it no longer claims coverage it lacks; the server case is still needed.

### CR-003 — Terminal close (SIGHUP) skips the host's `close()` (Design Impact, Solution Designer)

- Requirement: REQ-006 "Stopping the command (Ctrl-C, terminal close) stops the host; no host process is left running"; QR-003 ("Ctrl-C, terminal close, host crash").
- Where: design stop rule (design-spec l.131-132) lists IPC `stop`, SIGINT, SIGTERM and disconnect, with no terminal-close row in the data-contract validation. The implementation follows it (`autobyteus-engine-runner.ts` l.194-204).
- Problem: a terminal hang-up sends SIGHUP to the foreground group. The runner has no handler, so the default action kills it before `closeOnce()`. The host's ordered close never runs, and its detached Codex app-server (`codex-app-server-client.ts` l.106, `detached: true` on POSIX) survives. The design's risk note ("the stop rule now guarantees close() runs on every stop") does not hold for terminal close. The in-process predecessor had the same gap, but this ticket owns the stop rule and QR-003 names terminal close.
- Evidence: SIGHUP to the `dev` group → `devkit exit signal SIGHUP after 10 ms`; the engine log has no `close` line.
- Required action (designer): add terminal close to the stop rule, most likely SIGHUP as a fifth `closeOnce()` trigger in the runner. On Windows, Node emits SIGHUP on console close and the OS ends the process about 10 s later, which fits the 10 s budget. Then implementation adds the trigger and a test (SIGHUP to the group: one `close`, no process left).

### CR-004 — R1 `kind` declared twice (Local Fix, implementation, minor)

- Contract: Principle 11; R1 `kind` is the value the controller passes as R3 `--kind`.
- Where: `autobyteus-installation.ts` l.12 `kind: 'installation' | 'serverFolder'`; `engine-protocol.ts` l.5 `export type EngineKind = 'installation' | 'serverFolder'`.
- Required action: declare it once (for example, `kind: EngineKind` in `AutoByteusInstallation`).

## Follow-ups

- Follow-ups this review added: None

## Classification

- CR-001, CR-002, CR-004: `Local Fix` (implementation).
- CR-003: `Design Impact` (the design's stop-rule triggers omit terminal close, which REQ-006 names). The fix is small and can join the same implementation round once the design records it.

## Recommended Recipient

- `/implementation_engineer` for CR-001, CR-002, CR-004 (rule: implementation-owned Local Fix before executable coverage).
- `/solution_designer` for CR-003 (rule: Design Impact). Each is told about the other so the fixes land in one implementation round.

Routing note: after the fixes, the change returns to code review (a targeted delta review of CR-001..CR-004), then API/E2E.

## Residual Risks

- DEC-006: macOS and Windows discovery and run-as-node are unit-tested only.
- The real-installation, GitHub-run and registry criteria remain for API/E2E and delivery (AC-003/005/007 on an extracted AppImage, AC-006, AC-009 run, AC-010, AC-011).
- The `workflow_dispatch` `dry_run` input was dropped (recorded deviation): a dispatch never publishes, so the input would be dead. The reason holds.
- The one-hunk server comment edit corrects a statement the change made false; no behavior changed. Accepted.
- Suggestion, not a finding: `compareVersions` in the release script re-implements semver precedence correctly; a root `semver` devDependency would remove it.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass` (PRM-CR-01 reachable; the "timeouts ordered" premise reclassified for `dev`)
- Score Summary: 9.3 average; below the 9.4 bar: Shared-Structure 9.0, API/E2E Readiness 8.9, Runtime Correctness 8.7
- Failure Origin: N/A
- Recommended Recipient: `/implementation_engineer` (CR-001, CR-002, CR-004) and `/solution_designer` (CR-003)
- Notes: The engine boundary, the ownership and the publishing workflow are sound. The credential is confined to one step of the tag-gated publish job; the minimum computation was checked on a merge history; and `npm view` behaves as the skip logic assumes. The defects are in the stop rule's edge paths and in one lost test.
