# Design Spec · autobyteus-153 · red-and-gated-tests

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–007, REQ-001–009, AC-001–008). Evidence: investigation-notes.md E1–E19. Design: SR-003 (SR-002 revised after ARCH-REV-001), 2026-12-23, Solution Designer.
- The exact change was built and checked in this worktree, then reverted. It is `evidence/SD-01-trial.diff` and then `evidence/AR-01-probe-fix.diff` (the reviewer's repair, taken over whole); this spec explains them and wins where they differ. Implementation applies both, in that order.
- Authorities read: design-principles.md, DESIGN.md, TESTING.md. No conflict found.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Medium.** 44 files, +340/−241, all test code except corrections in two module documents. Many small repairs in separate suites, no new file.
- **architectural_risk: Low.** No production file. One shared rule for started servers reaches about 130 test files, so the checks cover every one of them that runs without a live gate.
- **Route:** the direct rule fits. The user requires the Architecture Reviewer first, then code review.
- **Escalation:** a repaired test that shows a product fault comes back as Unclear with its evidence.

## Current State And Decision

Each failure has its own cause (E1–E6, E15–E18), and all lie in the tests: an expectation, a stand-in or a computer that differs from what the test assumed. So each is repaired where the wrong assumption is written. Only two things are shared and get one owner: the address of a member's own stream (E3, eight suites) and what every started test server gets (E7, E8).

## Intended Change

### 1. The red integration case (REQ-001)

The stand-in backend answers `processAccount: () => null`, "this process has no known account", which the real interface allows. The 46 other files with a partial stand-in stay: none of them reaches the call (E1).

### 2. Tests of older behavior (REQ-002, REQ-003)

| Suite | Now expects | Still proves |
| --- | --- | --- |
| BTS-02 | `lastTurnFailed` in the exact rows | The exact row |
| NAT-1, NAT-2 | Exactly the agent's own tool, first, and `search_memory` | The sibling agent's tool is not found. The names are now compared exactly, before only their count |
| C14-01 | The web's own query text, read from its source, and delegated runs counted in each root's tree | The time of the lists the web asks for. The count must now equal the number of delegations; before, any truthy value passed |
| `deepseek-harness-standalone-host` | dsh is available, and a launch without a DeepSeek key is refused before dsh starts | A launch that cannot work is refused before a process starts |
| RF-01 | A scripted model with a window of 4,194,304 tokens | All of `read_file`'s parts, each line once |
| CPW-R2, CPW-H1 | The header in what the agent was given to read (its trace), through the harness's `inputTextsOf` | The header's exact wording and which address it names |
| The eight suites of E3 | A member's turn on the member's own stream; commands and their answers on the root's stream | The same frames, and in `agy-failure-transport` also that the root's stream carries no error |

`memberStreamPath(agentRunId, rootKind, rootRunId)` in `tests/e2e/helpers/agent-stream-frames.ts` writes that address once. `AgyRuntimeErrorFixture.connect()` returns `agentFrames` (the agent's own stream) beside `frames` (the root's), and its translation of old Org events goes. `agy-interrupt-resend-transport` drops its own copy of `contentTextOf`.

`stored-router-launch` needs no change: the scripted CLI answers `login` with an error, as a CLI that knows no account does.

`token-meter-tps-transport`: the suite reserves the page's port, lists that address in the server's settings, and gives the probe the credential. The probe opens the page through the Nuxt dev proxy, which adds it. This is the way TESTING.md describes. In its default mode, without a server, the probe now also answers the two requests that every window makes by now (E16).

### 3. Failures only on this computer (REQ-004)

- A write fails for root too when a **file** stands where the folder belongs. The two computer suites share `withoutComputersFolder` in their harness and expect the real error, `EEXIST`. EC-04 moves `episodic/` aside, puts a file there and restores it; the stale catalog is compared after it is back.
- `server-package-contents`: `maxBuffer` of 16 MiB.
- `node-vocabulary-stored-names-startup` reads its databases with `node:sqlite`, as about 30 other test files do, instead of the `sqlite3` program (E15).
- `busy-run-stop-now-fixture.mjs` waits up to 2 s for the killed processes to leave the process table before it looks for survivors. Its first step already waits like this. A process that was not killed runs for minutes, so it still fails the test (E18).
- Not repaired: the two root-only cases of E17. They pass on this computer when an ordinary user runs them (DEC-004).

### 4. What every started test server gets (REQ-005, REQ-006)

`builtTestServerProcessEnvironment(nodeOptions?)` in `test-support/live-e2e/test-runtime-bootstrap.mjs`:

- `NODE_OPTIONS`: the preload `tests/setup/user-install-node.mjs` of autobyteus-151, then the suite's own options. The server then is an ordinary computer's node on every computer.
- `CHECKPOINT_DISABLE=1`: Prisma does not ask its version service.

Its two users are the two starters all suites go through: `startBuiltTestServer` and `builtServerLaunchEnvironment()` in `tests/e2e/helpers/built-server-launch-credential.ts`, which also adds the credential. Every suite spreads the second one last, so a suite with its own `NODE_OPTIONS` passes them in; `startBuiltStudio` is the only such place. `runtime-account-switch-restart-built-server` drops its own preload and its own `CHECKPOINT_DISABLE`. `prisma-global-setup.ts` sets the same variable for its `migrate reset`.

**What is not covered,** on purpose: suites that start a real image container, the shutdown fixture with its own start, and the web probes (follow-ups.md FU-002).

### 5. Small cleanups (REQ-007)

- FU-006: both files use `isLoopbackHost`.
- FU-011: `initializeLiveServerVault` returns nothing, its type is not exported, its comment names `openOwnVault`.
- FU-012, the rest: follow-ups.md FU-001. FU-013: explained in requirements-doc.md DEC-003.
- Unused names that were in edited files before (AR-001): `CATALOG_TIME` in `episodic-catalog`, `readJson` in `read-file-large-built-server`, `database` with its import in `lost-session-renewal-built-server` and `runtime-switch-members-extended`, and the parameter `address` of `conversationOf` in `collaboration-root-harness.ts`. Its callers in five suites drop the argument; four of them are changed only for this.
- EX-01 in `runtime-switch-members-extended`: `attempt()` also opens the member's own stream, so "no turn completed" can fail again (E3).
- Two module documents say the standalone host has no credential proxy; they now say what the code does (E2f).

## Change Scope (Mandatory)

- In scope: the 44 files of the two diffs. Deliberately left: `src/`, rule files, live suites' own code, the 46 stand-ins of §1, the 13 suites that write a member stream's address themselves and pass (FU-004).
- Follow-ups: FU-001–FU-004.

## Use Cases And Production Paths (Mandatory)

- No production path changes. UC-002: suite → command on the root's stream → server → member's own stream → suite. UC-004: suite → starter → Node preload → server's node policy reads "no image marker" → ordinary computer. UC-006: a live suite passes through the same starters; its vault, keys and provider requests are untouched.

## Task Design Health Assessment (Mandatory)

- **Posture:** cleanup of tests. **Root cause:** Local Implementation Defect per test. For E7 and E8, a rule repeated or missing per suite; one owner now.
- **Triggers:** Repeated coordination (the starters' environment): one owner. Empty indirection: `memberStreamPath` holds a format that the eight repaired suites need. It is not yet the only place: 13 other server test files write the address themselves, so a change of the protocol still reaches them one by one (FU-004).
- **Data contract, persisted data:** Not Affected.
- **Rejected: give all 46 stand-in backends `processAccount`.** It would add code to tests that never call it.
- **Rejected: one shared stand-in backend.** The suites' stand-ins differ in what they script; a merge would be a refactor of its own for no failure.
- **Rejected: skip the root-only cases when root runs them.** The Task forbids a skip, and the case can really happen.
- **Rejected: change the message of `cannot_fit` or the limit in RF-01's product path.** autobyteus-90 decided it.
- **Rejected: set the two listing addresses for every started server.** Suites that test the listings would need an exception each (FU-001).

## Ownership Overlap Check

| Item | Owners before | After |
| --- | --- | --- |
| What a started test server's process gets | One suite's own lines, and nobody for the rest | `builtTestServerProcessEnvironment` |
| The address of a member's own stream | Each suite that needs it | `memberStreamPath`. Suites that already build it themselves and pass stay as they are |
| Which hosts are this computer | Three lists | `isLoopbackHost` |
| The web's list query texts | The web and C14-01's copy | The web |

## Dependency Rules

- `tests/e2e/helpers` → `test-support/live-e2e` and `test-support/node-access`: allowed, as today. `test-support` → `tests/setup/user-install-node.mjs`: by path only, as a preload. No import from `src/` into `test-support` is added.

## Legacy Removal / Backward-Compatibility (Mandatory)

- Removed: the unused names of §5, `projected()`, `contentDeltas`, `rowsIn`, two query copies, two local-host lists, one suite's preload lines, an unused return value and an unused export. No compatibility path.

## DESIGN.md Rule 12 Obligations

- Not triggered: no `package.json`, `tsconfig`, codegen, workflow or build input, and no new import across packages in a file a build compiles. C14-01 reads two web source files as text at run time.

## Risks

- On an image host, live suites now start ordinary nodes, so they use the runtimes on `PATH` instead of the image's own. That is the same rule as in the test process since autobyteus-151. Live suites were not run.
- One server start in run 8 failed for a reason nobody can see (E19). It did not come back in 8 repeats with this change.
- C14-01 finds a query by the name of its constant. If the web renames it, the test fails and names what it did not find.

## Design Walk (Mandatory)

| Step | Evidence |
| --- | --- |
| UC-001: base fails, after passes; the whole integration run | E1, evidence/SD-04 |
| UC-002: each repair alone, then all files behind the gates | evidence/SD-04 |
| UC-003: as root with a built package | evidence/SD-04 |
| UC-004: every suite that starts a built server and needs no live gate | evidence/SD-04 |
| UC-005: lookups before and after | evidence/SD-03 |
| UC-006: typecheck of the live suites; their code is unchanged except `isLoopbackHost` | E14 |
| No assertion weakened | the table in §2; every changed `expect` read once more in the diff |

## Guidance For Implementation

- `git apply` first `evidence/SD-01-trial.diff`, then `evidence/AR-01-probe-fix.diff` (both in `tickets/in-progress/red-and-gated-tests/`).
- The worktree is installed and built, with `node-pty`, the application packages of `test:integration:prepare` and `.nuxt`. Use `PATH=/tmp/pnpmbin:$PATH`. Never commit `dist/`, never `git stash -u`.
- **Every e2e run under `env -i`** (TESTING.md) with an empty HOME, `--maxWorkers=2`, one run at a time in this worktree: the global setup resets a database that two runs would share.
- Reuse evidence/SD-04 when the applied change is SD-01 plus AR-01 (shared/reusing-test-results.md). The run behind the Antigravity gate takes about 95 minutes.
- No release, publish, version or tag. Do not touch `codex/user-file-stale-etag` or any running node.
