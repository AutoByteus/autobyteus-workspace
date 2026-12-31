# Implementation Handoff

Paths without a root are under `tickets/in-progress/evaluation-instance-sandbox-1050/` or, for code, `autobyteus-server-ts/`,
in the worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/evaluation-instance-sandbox-1050`
(branch `codex/autobyteus-1050-evaluation-instance-sandbox`, base and target `origin/personal`, start `7ef7b6757b`).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Medium / High) and passed (ARCH-REV-003, round 3, SR-005, 9.95/10)
- Requirements doc: `requirements-doc.md`
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec: `design-spec.md`
- Supplemental task artifacts: `probes/`, `solution-handoff.md`, `follow-ups.md`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report: `code-review-report.md`, round 1 (`CRR-001`)

## Current Implementation Summary

`start_evaluation_instance` starts the whole instance (server, agents, all their commands) through a launch file that puts it
into `sandbox-exec` on the Mac and `bwrap` on Linux. A shell that does nothing is tried first, at most 5 s; when that fails the
instance starts as before and the answer says why (`withoutSandbox`). The answer also names `workFolder`. Closed are the home
folder's visible entries, AutoByteus data, registered workspaces outside home and other instances; opened again, by name, is
what this instance needs. On the Mac, own small `ps`, `pgrep`, `pkill`, `top` show only the instance's own programs, and a
small `mktemp` leads to the instance's own temporary folder.

**Round 2 (`IR-002`), the change for CR-001:** `af02bc57a0`. The Mac's `mktemp` passes over `TMPDIR` when a call has no
template of its own, so those calls used the user's shared temporary folder. The new stand-in `macos-commands/mktemp` adds
`--tmpdir` to them and to no other call.

- Implementation cycle: `Rework` (round 2, `Local Fix`)
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-005` (built), `SR-006` (adds evidence only)
- Related architecture-review revision IDs: `ARCH-REV-003`
- Related code-review, API/E2E, delivery revision IDs: `CRR-001`; `N/A`; `N/A`
- Triggering finding IDs: `CR-001` (round 2); round 1 had none, and `AR-006` (Low) is handled: the two name patterns are declared once, in `evaluation-instance-folder.ts`, and `sandbox-folders.ts` imports them

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section: `design-spec.md`, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: one area of the server, four new source files and four shell programs, small changes in nine
  existing source files (the design counted eight; the ninth exports one constant) and one build script. It decides what an
  instance's programs may see and reach.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | Start gives a sandboxed instance; answer adds `workFolder` | `evaluation-instances.ts` `bringUp` -> `EvaluationInstanceSandbox.prepare` -> `EvaluationInstanceProcess.start` through `launcher` | Done; E2E EVI-1, EVI-6 |
| UC-002 | A tested agent's `ps` lists its own programs | Mac: `macos-sandbox.ts`, `macos-commands/`; Linux: own process list (`linux-sandbox.ts`) | Done; unit "inside the sandbox", EVI-6 |
| UC-003, UC-004 | No reach into other instances, projects, node data | `sandbox-folders.ts`, the two forms; `macos-commands/mktemp` | Done; unit, EVI-6, IMP-21, IMP-29. Own temporary folder on the Mac (CR-001): IMP-41, 42, 44, 45 |
| UC-005 | Evaluator reads the instance folder; stop removes it | `evaluation-instance-folder.ts` (`workFolder`, `temporaryFolder`, removal of both) | Done; EVI-1, EVI-6 |
| UC-006 | No sandbox possible: start anyway, say why | `evaluation-instance-sandbox.ts` | Done; unit cases with a fake `bwrap` (refused, silent, unreadable list, other system) |
| UC-007 | Sweep, close, next start remove both folders | `evaluation-instance-folder.ts` `remove` | Done; EVI-3 |
| UC-008 | Keys, settings and added accounts as before | accounts opened again by point 6; `RUNTIME_ACCOUNTS_FOLDER` | Done with stand-ins; a real added account is not tried (R-2) |
| UC-009 | Refusals as before | unchanged | EVI-5 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New, `src/evaluation-instances/`: `evaluation-instance-sandbox.ts` (the owner: prepare and check), `sandbox-folders.ts` (the folders rule), `macos-sandbox.ts`, `linux-sandbox.ts`, `macos-commands/{mktemp,ps,pgrep,top}`
- Changed: `evaluation-instances.ts`, `evaluation-instance-folder.ts`, `evaluation-instance-process.ts`, `evaluation-instance-model-access.ts`, `evaluation-instance-calls.ts`, `src/compositions/evaluation-instance-composition.ts`, `src/compositions/build-studio-server.ts` (one line, still 500), `src/agent-tools/evaluation-instances/evaluation-instance-tool-contract.ts`, `src/runtime-management/runtime-accounts/runtime-accounts.ts` (one export), `scripts/copy-build-assets.mjs`
- Docs: `docs/modules/evaluation_instances.md` ("Sandbox", "Known Limits"), `docs/design/node_access_model.md` (NA-8), `GLOSSARY.md`, `TEST-CATALOG.md`

## Important Assumptions

Where the implementation differs from or adds to the design:

1. **The rule's result has three more lists** than `{ closed, links, openedAgain }`: `closedAgain`, `openedOnceMore`, `hidden`.
   Point 5 reopens a source-run node's checkout, and that node keeps its data inside it. The data is closed once more (the
   requirements close it), and the added accounts inside it are opened once more.
2. **Point 5 opens less around the server than the design's climb**, "the outermost folder below the closed one that holds
   a `node_modules`". That rule reopened more than the instance needs, and in one layout too little:
   - A packaged app holds its server in its program's folder, so nothing more is opened. By the climb, an app built inside a
     checkout reopened the whole checkout; the first packaged join showed it (IMP-23), fixed in `9debbd0313` (IMP-24, 25, 31).
   - A source checkout (the folder above the server's package holds `pnpm-workspace.yaml`) is taken as it is, and nothing
     around it, also when it lies directly in the home folder (by the design only the package would open, whose modules link
     into the closed root).
   - Other layouts keep the design's climb.

   **My first version of the second point was a defect:** it also took the closed folder itself whenever that was a pnpm
   workspace. On this Mac `~/autobyteus_org` is one, so a node run from this worktree reopened all of it. My tests did not
   see it (their closed folders were in an invented home). Found by running the rule on the real home before this handoff;
   fixed in `29337b6daa` with a case that failed first (IMP-11), and checked with the real home (IMP-29, 30).
3. **A folder that holds a temporary folder the sandbox replaces is never reopened** (e.g. `PATH=/tmp` on Linux).
4. **Imports the design's Dependency Rules do not list:** `sandbox-folders.ts` imports `RUNTIME_ACCOUNTS_FOLDER` from
   `runtime-accounts.ts`; `macos-sandbox.ts` imports `inside` from `sandbox-folders.ts`.
5. **One document beyond the design's list:** NA-8 in `docs/design/node_access_model.md` said a tested agent works with the
   user's rights; it now names the sandbox (`42a5530953`).
6. **One program beyond the design's file list:** `macos-commands/mktemp` (CR-001). The design sets `TMPDIR` for the
   instance, and the Mac's `mktemp` does not ask it first. A call with an empty `TMPDIR` is left to the system's program,
   because `--tmpdir` would make it fail.

## Known Risks

- **On the Mac, any command run by `dash` reaches the real `ps`, `pgrep` and `top` and sees every program of the computer**
  (IMP-39: `sh`, `bash`, `zsh` and Node are refused; signals stay refused). This is the approved profile's rule, which lets
  the `dash` stand-ins out of the sandbox and cannot tell them from another `dash` script. AC-004 names `sh`, `bash`, `zsh`,
  login shells and Node, not `dash`. The module document's Known Limits say it.
- **On the Mac, a program that asks the system itself for the temporary folder still gets the user's shared one:** Java,
  Swift's `NSTemporaryDirectory()` and `/usr/bin/mktemp` by its full path (IMP-45: inside and, as control, outside).
  `mktemp` by name, Node, Python, Ruby and Perl get the instance's own. The module document's Known Limits say it.
- The check only proves that the sandbox runs a shell. A layout whose files the rule misses fails to start ("The instance's
  server ended while starting"); there is no fallback for that.
- The packaged app was the instance's program from a build output inside this worktree (IMP-31). No check ran an installed
  app, or started an instance from inside the running desktop app.
- The real Linux app image (R-1, AC-010) is not tried.
- No real added account ran a real runtime inside the sandbox (R-2, AC-006); the account's folders are checked with the real sandbox and stand-in files.
- A node run by hand without `--data-dir` keeps its data open (module document, Known Limits).
- `autobyteus-927` changes three of the same texts: whoever merges second keeps both.
- `sandbox-exec` is marked deprecated by Apple (FU-003).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Feature`
- Reviewed root-cause classification: `No Design Issue Found`
- Reviewed refactor decision: `No Refactor Needed`
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: `bringUp` gained one step and no sandbox knowledge; the process owner knows only a launcher.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No` (starting without a sandbox is REQ-008, not a legacy path)
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`
- Dead code found elsewhere, added to `follow-ups.md`: FU-004
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle: `None`
- Size-pressure guardrails: `Yes` (no file over 500 effective lines; `build-studio-server.ts` stays at 500; the largest new file is `sandbox-folders.ts`)

## Persisted Data Transition Check

- Approved decision: `Not Affected`
- Design-spec decision reference: "Persisted Data / State Transition Decision"
- Implementation follows the approved decision: `Yes`
- Direct-use evidence, migration: `N/A`
- Deviation: `None`

## Environment Or Dependency Notes

- No new package. Linux needs `bwrap` (the released server image has bubblewrap 0.9.0; our Docker launcher already gives `SYS_ADMIN` and `seccomp=unconfined`). The Mac uses the system's `sandbox-exec`.
- `scripts/copy-build-assets.mjs` copies `macos-commands/` into `dist/`.

## Test Impact Plan

Written before the first source change; `server-lifecycle` and `runtime-accounts` joined when `src/compositions/` and
`runtime-accounts.ts` entered the diff.

Picked groups:

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `evaluation-instances` | The changed feature | 1: `EvaluationInstances` gets a required input (`sandbox`) |
| `server-lifecycle` | `src/compositions/` changed (one line of wiring and the composition) | — |
| `runtime-accounts` | `runtime-accounts.ts` changed (one export) | — |
| `others` | Reads the whole code base; runs on every ticket | — |

Unaffected areas: the groups not picked.

- No test outside `evaluation-instances` constructs `EvaluationInstances`, `EvaluationInstanceProcess`,
  `EvaluationInstanceFolder` or `EvaluationInstanceModelAccess` (searched), and only `build-studio-server.ts` calls
  `composeEvaluationInstances`: every other group.
- The tools a run gets do not change (same two names, same exposure; only the start tool's text and answer): the
  runtime groups, `agent-tools`, `mcp-and-tool-lists`.
- `scripts/copy-build-assets.mjs` belongs to no group; the builds prove it (IMP-21, IMP-22, IMP-27; in round 2 IMP-43, IMP-49).

Search: every name the change removes or renames (none) and every owner it changes.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `EvaluationInstances`, `composeEvaluationInstances`, `evaluation-instance`, `start_evaluation_instance`, `copy-build-assets`, `locked box` | Grep over the repository without `tickets`, `node_modules`, `dist` | `tests/unit/evaluation-instances/*`, `tests/unit/agent-tools/evaluation-instances/evaluation-instance-tools.test.ts`, `tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts`; `tests/architecture/others/application-framework-boundaries.test.ts` (names the tool registration only), `tests/unit/startup/server-lifecycle/agent-tool-loader.test.ts` (tool registration only), two `memory-sync` E2E files (their own word "instance") |
| `antigravityScript` (the answer of `environment` gets a field), `StartedEvaluationInstance` | `grep -rn` over `src`, `tests`, `autobyteus-web/tests`, `test-support` | `evaluation-instances.test.ts`, `evaluation-instance-model-access.test.ts` |

Coverage decisions:

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/evaluation-instances/evaluation-instances.test.ts` | evaluation-instances | Needs Update, Add | UC-001, 005, 006; AC-007, 008, 009 | Required `sandbox`; `workFolder`, `withoutSandbox`; launcher and names joined; temporary folder removed |
| `tests/unit/evaluation-instances/evaluation-instance-process.test.ts` | evaluation-instances | Add | UC-001, 007 | Start through a launcher keeps pid, channel, log, stop |
| `tests/unit/evaluation-instances/evaluation-instance-model-access.test.ts` | evaluation-instances | Needs Update | UC-008 | `antigravityCommand` |
| `tests/unit/evaluation-instances/sandbox-folders.test.ts` | evaluation-instances | Add | AC-005, 006 | The folders rule, each numbered point, and no folder around the server's checkout |
| `tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts` | evaluation-instances | Add | AC-004, 005, 009 | Both forms' text; every way to `withoutSandbox`; where the real sandbox can be made: the shipped commands and the closed folders |
| `tests/unit/agent-tools/evaluation-instances/evaluation-instance-tools.test.ts` | evaluation-instances | Add | AC-007 | The start tool's text names the work folder and what to do without a sandbox |
| `tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts` EVI-1 to EVI-3 | evaluation-instances | Needs Update | AC-007, 008 | `workFolder`; the temporary folder goes too |
| same file, EVI-4, EVI-5 | evaluation-instances | Still Valid | UC-008, 009 | Keys and refusal |
| same file, EVI-6 | evaluation-instances | Add | AC-004, 005, 006, 009 | A tested agent inside a real instance in the real sandbox |
| `evaluation-instance-caller.test.ts`, `evaluation-instance-run-records.test.ts` | evaluation-instances | Still Valid | — | Nothing they drive changes |
| the server files of `server-lifecycle`, `runtime-accounts` and `others` | as named | Still Valid | — | No assertion depends on a changed value |

- Selected to run: IMP-10, IMP-21, IMP-25, IMP-28, IMP-32 to IMP-36, IMP-38

### Group Evaluation

| Group | Test Files Before → After | Answer | Reason |
| --- | --- | --- | --- |
| `evaluation-instances` | 7 → 9 | Still one feature | Both new files test the sandbox of these instances |

### Round 2 (CR-001)

Written before the first source change of the round. Groups: `evaluation-instances` (a new stand-in and its list of
commands) and `others` (always). No name is removed or renamed. No test file is added or moved.

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/unit/evaluation-instances/evaluation-instance-sandbox.test.ts`, "inside the sandbox" | evaluation-instances | Add | REQ-006, UC-003 | The usual ways to ask for a temporary folder: `mktemp`, `-d`, `-t`, `-dt`, `-d -t` in `sh` and `bash`/`zsh` login shells, and Node; a call with a place of its own stays; an empty `TMPDIR` still works |
| same file, the Mac's list of commands | evaluation-instances | Needs Update | REQ-006 | `mktemp` joins it |
| `tests/e2e/evaluation-instances/evaluation-instance-lifecycle.e2e.test.ts`, EVI-6 | evaluation-instances | Add | REQ-006 | `mktemp -d` from a tested agent's own shell |
| every other test of the two groups | as named | Still Valid | — | No assertion depends on where `mktemp` leads |

- Selected to run in round 2: IMP-42, 44, 47, 49

## Checks Run

"Mac": macOS (Darwin 25.6.0, arm64), Node 22.23.1, `env -i` with `PATH HOME TMPDIR`. "Linux": the released server image
(`autobyteus/autobyteus-server:beta`, arm64, bubblewrap 0.9.0, Node 22.23.5) in Docker on this Mac, with the rights our
launcher gives (`SYS_ADMIN`, `seccomp=unconfined`). Evidence paths are under `evidence/`. Full logs stay outside the
repository (`/tmp/check-logs/1050/` on this Mac, gone at a restart).

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-06c | EVI-6 with the built sandbox switched off (`dist` patched, restored after) | `22d0e8286b` | Mac | the E2E itself | control for AC-005, 006 | `Fail`, as it must | `IMP-06c-control-without-sandbox.log` | `not to contain 'SECRET'` |
| IMP-10 | `vitest run` on the server folders of `others`, `server-lifecycle`, `runtime-accounts`, both shutdown gates on | `d45c913213` | Mac | wiring, shutdown, accounts, source rules | UC-008 | `Pass` | `IMP-10-others-lifecycle-accounts.log` | `101 passed \| 1 skipped`, `617 passed \| 2 skipped` (a Windows-only case, a live download) |
| IMP-11 | the folders rule's tests with the outer-workspace case, before its fix | `d45c913213` + the case | Mac | `sandbox-folders.ts` | AC-005 | `Fail`, as it must | `IMP-11-folders-before-fix.log` | `1 failed \| 13 passed` |
| IMP-21 | checkout inside a home folder of projects: install, build, unit tests, lifecycle E2E, real-home join | `2b1977d6f2` | Linux, real `bwrap` | the Linux form | AC-004, 005, 009 | `Pass` | `IMP-21-linux-container.log`, `IMP-21-linux-inside.sh` | `78 passed \| 1 skipped` (a Mac-only case), `6 passed (6)`, `otherProject=refused … underProjects=worktrees` |
| IMP-22 | fresh clone: hygiene, licensing, frozen install, desktop macOS arm64 build with its typechecks, the job's verify steps | `2b1977d6f2` | Mac | build inputs (`copy-build-assets.mjs`), web gate | — | `Pass` | `IMP-22-fresh-start.log`, `IMP-22-fresh-start.sh` | `the packaged commands equal the sources`, `production errors: 0` |
| IMP-23 | the app of IMP-22, copied into a closed folder, as the instance's program | the app of `2b1977d6f2` | Mac | point 5 for a packaged app | AC-005 | `Pass`, with a finding | `IMP-23-packaged-join.log` | `openedAgain` holds the whole worktree |
| IMP-24 | the folders rule's tests with the packaged-app case, before its fix | `afb5225935` + the case | Mac | `sandbox-folders.ts` | AC-005 | `Fail`, as it must | `IMP-24-folders-packaged-before-fix.log` | `1 failed \| 14 passed` |
| IMP-25 | `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances` | the fix, then committed as `9debbd0313` | Mac, real `sandbox-exec` | `src/evaluation-instances/` | AC-004, 005, 006, 009 | `Pass` | `IMP-25-unit-evaluation.log` | `80 passed (80)` |
| IMP-26 | `pnpm -C autobyteus-server-ts typecheck` | `9debbd0313` | Mac | server gate, tests included | — | `Pass` | `IMP-26-server-typecheck.log` | `production errors: 0; test-file errors: 711 … (baseline 711 …)` |
| IMP-27 | `pnpm build` (server) | `9debbd0313` | Mac | build, asset copy | — | `Pass` | `IMP-27-server-build.log` | `exit 0` |
| IMP-28 | `vitest run tests/e2e/evaluation-instances` | `9debbd0313` | Mac | built server, real sandbox, an instance inside an instance | AC-004 to AC-009 | `Pass` | `IMP-28-e2e-lifecycle.log` | `6 passed (6)` |
| IMP-29 | built modules with the real home: prepare, start the server, try folders inside and, as control, outside | `9debbd0313` | Mac | sandbox of a node run from source | AC-005, QR-001 | `Pass` | `IMP-29-real-home-join-source.log`, `IMP-29-real-home-join.mjs` | `"ms":468`; `projectsFolder=refused otherProject=refused … ownServer=open`, control all `open` |
| IMP-30 | the folders rule with the real home and an agent shell's environment | `9debbd0313` | Mac | `sandbox-folders.ts` | AC-005 | `Pass` | `IMP-30-rule-real-env.log`, `IMP-30-rule-real-env.mjs` | `"closedFoldersOpenedWhole":0` (1 before the first fix) |
| IMP-31 | as IMP-23, with the rebuilt `sandbox-folders.js` put into the copied app | `9debbd0313` | Mac | point 5 for a packaged app | AC-005 | `Pass` | `IMP-31-packaged-join.log`, `IMP-31-rule-packaged.mjs` | `"runsAsElectron":true`; `openedAgain`: the app's `Contents` and the accounts only |
| IMP-32 | `node --test` on the `scripts-node` files of `others` | `9debbd0313` | Mac | catalog and cycle tools | — | `Pass` | `IMP-32-others-scripts-node.log` | `# pass 116`, `# fail 0` |
| IMP-33 | `autobyteus-ts`: `vitest run tests/unit/others` | `9debbd0313` | Mac | core test setup | — | `Pass` | `IMP-33-others-core.log` | `4 passed (4)` |
| IMP-34 | web specs of `others` | `9debbd0313` | Mac | web guards | — | `Pass` | `IMP-34-others-web.log` | `18 passed (18)` |
| IMP-35 | `pnpm test:conversation-order` | `9debbd0313` | Mac | conversation order across server and web | — | `Pass` | `IMP-35-others-conversation-order.log` | `85 passed (85)` |
| IMP-36 | `pnpm test:native-input-history` | `9debbd0313` | Mac | input history across server and web | — | `Pass` | `IMP-36-others-native-input-history.log` | `2 passed (2)` |
| IMP-37 | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket` | `9debbd0313` | Mac | the repository (ticket documents staged) | — | `Pass` | `IMP-37-final-gates.log` | each `exit 0`; `no new reciprocal folder pair`, `review: no finding` |
| IMP-38 | `vitest run tests/architecture/others` | `9debbd0313` | Mac | source rules | — | `Pass` | `IMP-38-architecture-others.log` | `85 passed (85)` |
| IMP-39 | under the Mac profile's program rules: which shells, and Node, reach the real `ps` | `9debbd0313` | Mac, real `sandbox-exec` | the rules in `macos-sandbox.ts` | AC-004 | `Pass` for the shells AC-004 names; `dash` reaches it | `IMP-39-shells-and-real-ps.log`, `IMP-39-shells-and-real-ps.sh` | `/bin/dash: lines= 764`, `outside, as the control: lines= 763` |
| IMP-40 | `vitest run tests/architecture/others/node-access-boundaries.test.ts` | `42a5530953` | Mac | the one test that reads `node_access_model.md` | — | `Pass` | `IMP-40-node-access-boundaries.log` | `5 passed (5)` |
| IMP-41 | the sandbox unit file with the `mktemp` case, before the fix | `71505af026` + the case | Mac, real `sandbox-exec` | the Mac's stand-ins | REQ-006 | `Fail`, as it must | `IMP-41-mktemp-before-fix.log` | `2 failed \| 10 passed`, `expected [ …(17) ] to deeply equal []` |
| IMP-42 | `vitest run tests/unit/evaluation-instances tests/unit/agent-tools/evaluation-instances` | the fix, then committed as `af02bc57a0` | Mac, real `sandbox-exec` | `src/evaluation-instances/` | AC-004, 005, 006, 009; REQ-006 | `Pass` | `IMP-42-unit-evaluation.log` | `81 passed (81)` |
| IMP-43 | `pnpm build` (server) | the fix, then committed as `af02bc57a0` | Mac | build, asset copy | — | `Pass` | `IMP-43-server-build.log` | `exit 0` |
| IMP-44 | `vitest run tests/e2e/evaluation-instances` | the fix, then committed as `af02bc57a0` | Mac | built server, real sandbox, `mktemp -d` from a tested agent's shell | AC-004 to AC-009; REQ-006 | `Pass` | `IMP-44-e2e-lifecycle.log` | `6 passed (6)` |
| IMP-45 | built modules with the real home: where each way to ask for a temporary folder leads, inside and, as control, without the sandbox | the fix, then committed as `af02bc57a0` | Mac, real `sandbox-exec` | the built stand-in, login shells with the user's profile | REQ-006 | `Pass`; Java, Swift and the full path stay shared | `IMP-45-temporary-folder-ways.log`, `IMP-45-temporary-folder-ways.mjs` | inside `mktemp=own … zsh-login-finds=commands/mktemp … java=shared`, control `mktemp=shared` |
| IMP-46 | `pnpm -C autobyteus-server-ts typecheck` | the fix, then committed as `af02bc57a0` | Mac | server gate, tests included | — | `Pass` | `IMP-46-server-typecheck.log` | `production errors: 0; test-file errors: 711 … (baseline 711 …)` |
| IMP-47 | `vitest run tests/architecture/others` | the fix, then committed as `af02bc57a0` | Mac | source rules | — | `Pass` | `IMP-47-architecture-others.log` | `18 passed (18)`, `85 passed (85)` |
| IMP-48 | `check:test-catalog`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `check:module-cycles --ticket` | `af02bc57a0` | Mac | the repository | — | `Pass` | `IMP-48-final-gates.log` | each `exit 0`; `no new reciprocal folder pair`, `review: no finding` |
| IMP-49 | install, build, unit tests and lifecycle E2E in a fresh copy | `af02bc57a0` | Linux, real `bwrap` | the Linux form, the new case with the system's own `mktemp` | AC-004, 005, 009; REQ-006 | `Pass` | `IMP-49-linux-container.log`, `IMP-49-linux-inside.sh` | `80 passed \| 1 skipped` (a Mac-only case), `6 passed (6)` |

- Base merged this round: `No`. `origin/personal` moved by one documentation commit (`ccaac1c5e4`), no file in common
  with this ticket; `autobyteus-927` was not merged (fetched 2026-12-31, last at 16:33).
- Reused after a later change: IMP-21 ran before `9debbd0313`, whose new branch is taken only when the server lies in the
  program's folder, never for that check's source-run node. IMP-22 ran before it too; it changes no build input. `42a5530953`
  changes two documents only, so no result before it was rerun apart from IMP-40.
- Round 2 changed the Mac's stand-ins, their list, a comment in the build script, the module document and two test files.
  IMP-42 to 44 and 46 to 49 replace IMP-25 to 28, 37, 38 and the unit and E2E results of IMP-21. The rest stands, because
  the change does not reach what it exercises: the folders rule, the profile's rules, the composition, runtime accounts, web
  and core (IMP-10, 11, 23, 24, 29 to 36, 39, 40). IMP-22 (fresh-start build) stands too: the build script changed in a
  comment, IMP-43 ran it, and the new program lies in the folder IMP-22 showed to be packaged; a packaged app with it was
  not built.
- Not run, and why:
  - Live runs with real agent runtimes and providers, and the real Linux app image (R-1, AC-010): API/E2E.
  - Windows (the app's Linux environment): needs a runner; the user's PC stays untouched.
  - An installed desktop app, and a start from inside the running desktop app.
  - Desktop builds for Linux, Windows and macOS x64, signing and notarization: they need the release runner.
  - The build-only release run (`pnpm release:test --ref <branch>`), which TESTING.md "Fresh-start build" asks for before
    the merge when a build step a release runs has changed (here `copy-build-assets.mjs`): it needs the pushed branch.
  - The web spec and probe case of `runtime-accounts` (they read no server source; the change there is one `export`), and
    `autobyteus-web/tests/e2e/others/native-video-node.mjs` (a node for a phone UI test, not a test of its own).

## Frontend Rendered-Result Check

`Not Applicable`: server code only; no rendered surface changes.

## Downstream Coverage Hints / Suggested Scenarios

- Real agents of each runtime inside an instance (AC-001 to AC-003). The sandbox decides what a runtime can read of its own
  install and sign-in; everything here ran with stand-in runtimes.
- A node run from source on this Mac (its worktree lies in `~/autobyteus_org`, itself a pnpm workspace) with real agents:
  the tested agent must not reach the other projects. IMP-29 proves it with shell commands and the server's health only.
- The instance inside an instance, live (AC-006), and an added runtime account with a real runtime (R-2).
- The real Linux app image (AC-010, R-1): its program lies in a mounted folder under `/tmp`, which the Linux form replaces,
  so only point 5 brings it back.
- The desktop app as a user runs it, installed and as a worktree build: an agent starts an instance with the tool.
- On the Mac, `ps` and `mktemp` from each real runtime's own shell tool: a runtime that builds its own `PATH` would miss
  `commands/`.

## API / E2E / Executable Coverage Investigation And Execution Still Required

All of API/E2E: AC-001 to AC-003, AC-006 (live), AC-007, AC-010 and QR-001 on real runtimes and on the places DEC-007
names, the Windows app's Linux environment among them (not the user's PC until he releases it).
