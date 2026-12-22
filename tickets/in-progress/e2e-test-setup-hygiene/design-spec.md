# Design Spec · autobyteus-151 · e2e-test-setup-hygiene

## Solution And Approval Basis

- Requirements: requirements-doc.md, **Approved** SR-001 (UC-001–005, REQ-001–008, AC-001–007). Evidence: investigation-notes.md E1–E16. Design: SR-002, 2026-12-22, Solution Designer.
- The exact change was built and checked in this worktree, then reverted. It is `evidence/SD-01-trial.diff`; this spec explains it and wins where they differ. Implementation applies it.

## Task Size And Architectural Risk (Mandatory)

- **task_size: Small.** 24 files, +210/−159: four new (126 lines more than half of them the guard's unit test), one deleted, 19 changed. Existing files shrink by 75 lines. No production file.
- **architectural_risk: Low** for the product. For the tests it is a shared-setup change that every server test file runs through, so the checks cover the whole unit suite and every e2e file without gates.
- **Route:** Small/Low matches the direct rule. The user requires the Architecture Reviewer first, then code review.

## Current State And Decision

The stubs answer what they know and pass the rest to the `fetch` they found (E1). The shared setup runs before them and already replaces that `fetch` once, for the owner credential (E2). So the place that can say "this computer only" for every stub at once is the shared setup, one layer below them. The same holds for "is this computer an AutoByteus image": it is a fact of the test process, and only one production line reads it (E4).

## Intended Change

### 1. The guard (REQ-001–003)

| File | Owns |
| --- | --- |
| `tests/helpers/outside-request-guard.ts` (new) | The rule: `createOutsideRequestGuard()` with `guard(realFetch)`, `allow(hostname)` and `assertNothingRefused()`; the process's instance `outsideRequests`; `isLiveRun(environment)` |
| `tests/setup/outside-requests.ts` (new) | Installing it: for a file under `tests/e2e/`, unless the run is live, replaces `globalThis.fetch` and registers `afterAll(outsideRequests.assertNothingRefused)` |
| `vitest.config.ts` | Runs it after the launch credential, so local requests go on to the `fetch` that attaches the credential |
| `test-support/node-access/owner-credential-attachment.mjs` and `.d.mts` | Exports `isLoopbackHost`; its two existing checks use it, so there is one list of local names |
| `tests/unit/setup/outside-request-guard.test.ts` (new) | The guard's behavior, the gate rule, and that a test process sees no image marker |

- A refused request throws a `TypeError` that starts with `fetch failed`, as a failed `fetch` does, so product code takes its normal offline path. The message names the host, method and path, never the query: a query can carry a key.
- `afterAll` in a setup file is registered before the test file's own hooks, and Vitest runs these in reverse order. So it runs last, after the suite has closed its server.
- Without `assertNothingRefused` the guard would not be enough: the product catches many failed requests, and most suites would stay green (E12).
- **Live runs.** `isLiveRun` is true when any `RUN_*` gate is set, or `SEARCH_MEMORY_LIVE_E2E` (E15), except the two gates whose providers are scripted here: `RUN_AGY_FAILURE_E2E` and `RUN_CLAUDE_RESTORE_LOOPBACK`. Both were run with the guard on. A new gate therefore counts as live until someone lists it as scripted: a live suite cannot break, at the price that a new scripted gate is not guarded until it is listed.
- **Stated outside hosts.** `autobyteus-anthropic-stored-config-edit-launch`: its stub answers the usage check with "offline" (E5). `peer-host-refused`: `outsideRequests.allow("lvh.me")` (E6).

### 2. An ordinary computer (REQ-004)

`tests/setup/user-install-node.mjs` (new) makes `fs.existsSync('/opt/autobyteus/system-level')` answer false and passes every other path on. It runs:

- as a setup file, before every server test file;
- in a started server, as `NODE_OPTIONS: --import <file>`. `runtime-account-switch-restart-built-server` adds it beside its vendor stub.

It replaces the three suites' `vi.mock` blocks, `update-notifications-schema.test.ts`'s own pin (item B) and `tests/helpers/user-install-node-facts.ts`, which are deleted. The temporary-computer flag needs nothing: the environment isolation already removes it (`AUTOBYTEUS_*`).

### 3. The vault (REQ-005)

`openOwnVault()` in `tests/e2e/helpers/test-keyrings.ts`, beside `openFixtureKeyrings`. It initializes the config when needed, binds Prisma to a migrated copy in the data folder, opens the node's own vault and returns the close. A failure while opening closes what was opened. The seven suites (E8) call it once before their server starts, as a real server does, and call its close where they reset the vault and the database. Four of them opened the vault after the server start; they now follow the product's order.

`openFixtureKeyrings` stays: it uses the live vault selection and refuses the shared test vault, a different promise.

### 4. The two failing suites (REQ-006, REQ-007)

- `standalone-error-termination-lifecycle`: the stale fake lifecycle service becomes the real `StandaloneAgentRunLifecycleService` over the suite's own run manager and catalog. The suite then also covers the step that broke it. Collaborators that termination does not use are the stand-ins its other tests use (`OFFERED_STORED_MODEL_CHECKS`, a validator double).
- `model-metadata-provenance-graphql`: the two synthetic Gemini keys are added with `ownKeyrings.add(providerSecretId(…))`, as the app saves keys. The keyring index exists already, because the built server that made the database ran its startup.

## Change Scope (Mandatory)

- The files above. No `src/`, no assertion, no rule file, no other suite.

## Use Cases And Production Paths (Mandatory)

- No production path changes. UC-001: product or test code → suite stub (if any) → guard → credential attachment → network. UC-003: the guard is not installed. UC-002: node policy → `fs.existsSync` → absent → user installs. UC-004: `openOwnVault` → server start → tests → server close → vault close → Prisma back on the shared test database.

## Task Design Health Assessment (Mandatory)

- **Root cause handled at its owner:** both faults are facts of the test process, so the shared setup owns them. A new suite is covered without knowing about them.
- **Rejected: a helper each stub calls around its real `fetch`** (this ticket's first draft). Twelve edits, nothing for suites without a stub, and the thirteenth stub is open again.
- **Rejected: blocking at the socket.** It would also catch clients that do not use `fetch`, but every socket of the test process would pass through it, for a problem that is about `fetch` stubs.
- **Rejected: `vi.mock` of the node policy in the setup.** It works in this process only, so the built server would need a second mechanism, and the policy's own unit test would have to opt out.
- **What the marker change hides:** on an image host, `agent-runtime-node-policy.test.ts:37–39` used to see the real marker and now sees "absent", as it does on every other computer. The image rules stay covered with facts passed in by that file, `agent-runtime-node-installs.test.ts`, `update-automation-settings-service.test.ts` and `update-notifications-composition.test.ts`, and by the real image in `agent-runtime-node-installs-container.e2e.test.ts`, which reads the marker inside the container.
- **Limits, on purpose:** started programs and clients without `fetch` are not guarded (requirements, Out Of Scope; FU-003).

## Legacy Removal Policy / Backward-Compatibility (Mandatory)

- Deleted: `user-install-node-facts.ts`, four policy pins, seven vault setups, the stale fake. No compatibility path.

## DESIGN.md Rule 12 Obligations

- Not triggered: no build input.

## Design Walk (Mandatory)

| Step | Evidence |
| --- | --- |
| Base: where requests go out, and which suites fail on this host | E3, E4, evidence/SD-02 |
| Trial: every touched suite passes, nothing goes outside | E12, evidence/SD-03 |
| A stub answer removed: the file fails and names the host | E12 |
| Scripted gates with the guard on: base results | E9, evidence/SD-03 |
| Unit suite, typecheck, unused names | E13, E14 |
| Every other e2e file without gates | evidence/SD-03 |

## Guidance For Implementation

- `git apply tickets/in-progress/e2e-test-setup-hygiene/evidence/SD-01-trial.diff`. Commit the new files before running `tracked-imports.test.ts`: it reports files that git does not know.
- The worktree is installed, built, and has `node-pty` built (E16). Use `PATH=/tmp/pnpmbin:$PATH`. Never `git stash -u`: the SDK `dist/` folders are untracked. Never commit `dist/`.
- **Every e2e run under `env -i`** (TESTING.md): `env -i PATH="$PATH" HOME="$(cd "$(mktemp -d)" && pwd -P)" TMPDIR=/tmp pnpm exec vitest run <files> --no-watch --maxWorkers=2`. One heavy run at a time.
- Scripted gates: `RUN_AGY_FAILURE_E2E=1 ANTIGRAVITY_CLI_COMMAND=<abs>/tests/fixtures/agy-failure-cli.mjs`; for `agy-skill-definition-changes-transport`, `agy-shell-env-probe-cli.mjs`. `github-credential-proxy-runtime-shells` needs the test vault and real GitHub, so it is checked by typecheck and by the two suites with the same vault lines.
- For AC-001, delete the `GROK_UNIFIED_URL` line in `installVendorSourceStub`, run `agent-runtimes-graphql`, restore the line and check with `git diff`.
- Reuse evidence/SD-03 for the whole-suite runs when the applied diff is the same (shared/reusing-test-results.md).
- No release, publish, version or tag. Do not touch `codex/user-file-stale-etag` or any running node.
