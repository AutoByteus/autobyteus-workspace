# Implementation Handoff — autobyteus-22 small follow-ups (A, B, C, D.1, D.2, E; SR-004)

Worktree `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-22-small-follow-ups`, branch
`fix/autobyteus-22-small-follow-ups`. Nothing is pushed or merged (merge hold until the Project Task Manager confirms).
D.3 is not implemented (it waits for the user's DEC-005).

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: Medium / High → architecture review selected; ARCH-REV-002 Pass (SR-002), ARCH-REV-003 Pass (SR-003 delta, DEC-009), ARCH-REV-004 Pass (SR-004 delta: CR-001/DEC-010, DEC-011). After implementation, High → Code Review.
- Requirements doc: `tickets/in-progress/autobyteus-22-small-follow-ups/requirements-doc.md` (SR-002..SR-004)
- Investigation notes: `.../investigation-notes.md`
- Solution revision record: `.../solution-revision-record.md` (SR-001..SR-004)
- Design spec (required on every route): `.../design-spec.md` (SR-004, commit `c5aa98f673`)
- Supplemental task artifacts: `handoff-SR-001.md`, `handoff-SR-002.md`, `handoff-SR-003.md`, `handoff-SR-004.md`, `follow-ups.md`, `evidence/SD-*`
- Design review report: `.../design-review-report.md` (ARCH-REV-004)
- Architecture review revision record: `.../architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: `code-review-report.md` CRR-002 (CR-001, failure origin of API-07b), `api-e2e-execution-coverage-report.md` (API/E2E round 1, API-07b Fail), then SR-004 / ARCH-REV-004

## Current Implementation Summary

Commits, in the Change Sequence order (one per step). The branch's ticket commits start at `162e9680ea`; A and B-Codex precede the SR-003 design commit `ba27a95bfb`, so review diffs start at `162e9680ea`:

| Step | Commit | What |
| --- | --- | --- |
| 1 A | `bbdfa40194` | The two relay login-token settings save from Settings, checked when saved; the secret-name rule moves to `server-setting-secret-names.ts` |
| 2 B | `642ccda7d8` | Shared `RUNTIME_NOT_SIGNED_IN` error owner; Codex: `CodexSignInFailure` (one error for a turn that meets a 401 while Codex is signed out) |
| — | `a640108fd7` | ARCH-REV-003 review record, as handed over (reviewer's documents) |
| 3 B | `dc47365179` | Claude, Grok, Antigravity (incl. DEC-009 availability check); module doc; Claude live e2e expectation |
| 4 C | `51463a12ee` | Watcher test waits on conditions; mutation-check evidence |
| 5 D | `88c2cfd8c3` | D.1 hint text with the port (en, zh-CN); D.2 kind rule with this computer's addresses |
| 6 E | `9139303080` | `CHROME_DEVEL_SANDBOX` in the isolated baseline; doc section |
| — | `a9c4ef5d5a` | ARCH-REV-004 review record, as handed over |
| SR-004 | `e59cd3e6b5` | Launch-check signed-out verdict (S-B5, DEC-010); `RuntimeAvailability.signedOut` (Antigravity CLI); glossary names in the shared texts (DEC-011); module doc; tests (IR-002) |

The documents and the remaining evidence are committed after this file (see the final commit in the handoff message).

- Implementation cycle: `Rework` (IR-002, design-driven by SR-004)
- Implementation revision record: `.../implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-002`, `SR-003`, `SR-004`
- Related architecture-review revision IDs: `ARCH-REV-002`, `ARCH-REV-003`, `ARCH-REV-004`
- Related code-review revision IDs: `CRR-001` (Pass), `CRR-002` (CR-001)
- Related API/E2E revision IDs: `API-REV-001` (round 1, API-07b Fail)
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001` (via SR-004 / DEC-010); DEC-011

## Routing Classification (Mandatory)

- Task size: `Medium`
- Architecture risk: `High`
- Design classification section / evidence reference: design-spec "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: about 21 source files with small deltas (largest new file 94 lines; largest delta 57 lines); no new subsystem, no persistence or wire-shape change (the ERROR `details` field already existed on the wire). Risk stays High: A changes which setting names count as secrets; B changes failure handling in four backends and interrupts a Codex turn. No escalation trigger fired: Codex's `codexErrorInfo` matched the recorded shape (SD-B1); no wire change beyond `details`.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None` open. One was raised and resolved during implementation: the Antigravity availability-check path (E-B12) → DEC-009 / SR-003, ARCH-REV-003 Pass.

## Reviewed Behavior Implementation Trace

| Behavior ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| BEH-A1 (REQ-A1, A2) | The two relay settings save and list; bad values refused at save with the startup message; other secret names still refused | `src/services/server-setting-secret-names.ts` (new: pattern + exact exemptions built from imported constants; `ACTIVE_CONTEXT_TOKENS_OVERRIDE_KEY` moved here); `credential-proxy/provider-relays/provider-relay-settings.ts` (`normalizeLoginTokenRuntimesForPersistence`, `normalizeLoginTokensForPersistence`, `unknownLoginTokenRuntimeMessage` shared with `parseRelayedNodeSettings`); `services/server-settings-service.ts` registers both with `normalizeForPersistence` | Done. Runtimes: trimmed, empties dropped, comma-joined; empty accepted. Tokens: true/false any case, stored lowercase |
| BEH-B1 (Codex) | One terminal `RUNTIME_NOT_SIGNED_IN` turn error, Codex's 401 text as `details`; Codex's retry notices, own error and turn end for that turn not shown | `backends/codex/thread/codex-sign-in-failure.ts` (new); `codex-thread-notification-handler.ts` (drops the three producers for a reported turn; holds 401 retry notices while checking); `codex-thread.ts` (`signInFailure`; startup wait moved to `codex-thread-startup-gate.ts`, file 497 → 475 non-empty lines); `runtime-management/codex/codex-account-sign-in.ts` (new, shared with the Agent Runtimes strategy); `codex-thread-lifecycle-event-converter.ts` passes `details` | Done. Order kept (S-B1): record `reported` synchronously → `await interrupt` (rejection logged) → emit the one ERROR → `markTurnFailed`. Any other reading (signedIn, notRequired, failed read, turn ended) leaves Codex's own errors; later retry notices show again |
| BEH-B2 (Claude) | One `RUNTIME_NOT_SIGNED_IN` error, Claude's redacted text as `details`; the CLI's API-error message is not shown as agent text; "Invalid API key" stays `CLAUDE_RUNTIME_AUTHENTICATION_FAILED` | `backends/claude/session/claude-session-output-events.ts` (`isClaudeNoCredential`, `resolveClaudeTurnTerminalError` returns a `ClaudeTurnFailure`, `buildClaudeTurnTerminalErrorEvent(turnId, failure)`); `claude-turn-tracker.ts` (`details?`); `claude-session.ts`; `claude-session-content-block-processor.ts` (no projection for a no-credential API-error message); `events/claude-session-event-converter.ts` passes `details` | Done. Deviation D-1 below |
| BEH-B3 (Grok) | Start fails with the shared text + "(Grok said: …)"; no `code` | `backends/acp/acp-agent-session-profile.ts` (optional `notSignedInStartError?`); `backends/grok/grok-build-session-profile.ts` (`RequestError` -32000 `Authentication required…`); `backends/acp/session/acp-session-launcher.ts` (outer catch, after the missing-session rethrow) | Done for `session/new` and `session/load`. Deviations D-2, D-3 |
| BEH-B4 (Antigravity) | Start fails with the shared text (availability check: no "said" clause; start refusal: "(Antigravity said: <result.error>)"); never stderr; no URL | `backends/antigravity/backend/agy-agent-run-backend-factory.ts` (`assertAvailable` maps `AgyDiscoveryError` `AGY_SIGN_IN_REQUIRED` → `RuntimeNotSignedInStartError("antigravity", null)`, DEC-009; start `.catch` → `startRefusal`); `runtime-management/antigravity-cli-capability.ts` (one matcher `isAgySignInRefusal`, extended with `authentication (?:required\|failed)`) | Done. Capability DIAGNOSTICS texts and its no-agy-output rule unchanged |
| AC-B6 delegated forms (SR-004, S-B5, DEC-010) | Before a run exists, a signed-out runtime is refused as `signed_out` with one shared sentence that every frame embeds; Settings keeps the runtime's own reason | `domain/runtime-not-signed-in-error.ts` `runtimeSignedOutDetail(kind)`; `runtime-management/runtime-availability-service.ts` (`RuntimeAvailability.signedOut?: true`, set by the Antigravity CLI provider for `AGY_SIGN_IN_REQUIRED`; `reason` unchanged); `launch-preferences/launch-usability-check.ts` (`unavailableRuntimes` keeps `{reason, signedOut}`; `runtimeVerdict`: signed out (availability or `facts.signedOutRuntimes`) → `signed_out`, else unavailable → `runtime_unavailable`, else null) | Done. Frames unchanged (`remote-refusals.ts`, collaborator add, fallback notes, `routing-request-text.ts` per AR-008). GraphQL availability and the application launch validator read `reason` only |
| DEC-011 names | The shared texts name runtimes by `agentRuntimeName`; no own name list | `runtime-not-signed-in-error.ts` takes `RuntimeKind` (`runtimeNotSignedInText`, `runtimeSignedOutDetail`, `RuntimeNotSignedInStartError`); callers pass `RuntimeKind.*` | Done. The start error no longer keeps an unused `runtime` field (CRR-001's optional nit) |
| AC-B5 (REQ-B4) | Start failures reach the user as the composed message, unchanged (no code prefix) | `domain/runtime-not-signed-in-error.ts` (`RuntimeNotSignedInStartError extends AgentCreationError`, no `code`); unchanged carriers `AgentRunCommandCoordinator`, `describeActivationFailure` | Done; coordinator test added |
| BEH-C1 | Watcher test waits on conditions | `tests/unit/agent-package-definitions/agent-package-folder-watcher.test.ts` | Done. Counted waits removed (50/20/200 turns); 20/20 HDD, tmpfs see Checks; mutation check fails with labels |
| BEH-C2 | Claude race test unchanged (DEC-004) | — | Unchanged; included in the 20+20 runs |
| BEH-D1 | Hint names `autobyteus-docker status` (node with this port) and `access-code --name <node>` | `components/settings/nodes/NodeAccessNotice.vue` (`port` from the row's address via `portOfBaseUrl`); `localization/messages/{en,zh-CN}/privateNetworkNodes.ts` `nodes.nodeCode.needsText` | Done; en text is the design's exact text |
| BEH-D2 | A container node at this computer's own address is `local_container`; others unchanged (AC-D2b) | `utils/phoneAccess/phoneConnectionWays.ts` (`thisComputerAddressesOf`, `recognizeNodeKind({…, thisComputerAddresses})`); `stores/phoneAccessStore.ts` (`readNetworkFacts` reads the embedded node's network first when the target runs in a container and the window is not the embedded one) | Done. Note N-3 |
| BEH-E1 (REQ-E1, E2) | `CHROME_DEVEL_SANDBOX` reaches an isolated launch; doc section | `autobyteus-web/electron/server/isolatedBaselineEnv.json`; `docs/isolated-app-instances.md` "Linux: keep the sandbox without changing the host" | Done. Note N-4 |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`. Nothing under `scripts/public/docker/`; no change to TESTING.md, RELEASE.md or DESIGN.md (CON-001..005).

### Deviations from the design's letter (behaviour as designed)

- **D-1 Claude marker.** The design names "not logged in"/"please run /login" as the no-login markers. "Please run /login" also ends Claude's *invalid API key* text ("Invalid API key · Please run /login"), which AC-B2 keeps as `CLAUDE_RUNTIME_AUTHENTICATION_FAILED`. The not-signed-in test is therefore `api_error === "no_credential"` or the text "not logged in". The older SDK frames (0.3.280 fixture) carry no `api_error`, so the same predicate also reads the text. Both fixtures are tested.
- **D-2 Grok hook shape.** The design names `isSignInRequired?(error): boolean` on the session profile. The hook is `notSignedInStartError?(error): RuntimeNotSignedInStartError | null`: the profile builds the error, so the generic ACP launcher names no runtime ("grok" stays in the Grok profile). Same decision point and behaviour.
- **D-3 Grok on restore.** The launcher's mapping sits in its outer catch, so a `session/load` refused for authentication also gives the shared error (after the existing missing-session rethrow). The design described `session/new`.
- **D-4 Codex plain "unauthorized".** `isCodexUnauthorizedError` also accepts `codexErrorInfo: "unauthorized"` (the plain variant of the protocol), besides any object variant with `httpStatusCode: 401`. Either still only starts the account check.

## Key Files Or Areas

Server: the files in the trace; tests: `tests/unit/services/server-setting-secret-names.test.ts`, `tests/unit/agent-execution/backends/codex/thread/codex-sign-in-failure.test.ts` (new), the Claude, ACP, Antigravity, capability and coordinator tests, fixture `tests/fixtures/claude-result-frames/claude-auth-marker-result-frames.ts` (`CLAUDE_NO_CREDENTIAL_FRAMES`, SD-B2), `tests/e2e/runtime/claude-agent-auth-marker-reply.e2e.test.ts`, `docs/modules/agent_execution.md`. Web: the D files and their specs; `scripts/electron-launch/__tests__/launchEnvironment.node-test.mjs`.

## Important Assumptions

- N-1 The Codex check uses the thread's own app-server client, so it reads the same account (relayed or not) as the failing turn.
- N-2 Emitting the ERROR before `markTurnFailed` is safe: status snapshots are read through the dispatch queue after both.
- N-3 D.2 reads this computer's addresses from the embedded node's `/remote-access/network` (`tailscale.address`, `localNetwork.addresses`, `vpnAddresses`, as the design lists; the Tailscale DNS name is not included). A container node on another computer now costs the same one extra local request the design accepted; a failure of that request fails Phone Setup's load as the `local_container` read did before.
- N-4 `isolatedBaselineEnv.json` is also read by `electron/server/serverRuntimeEnv.ts`, so the isolated embedded server inherits `CHROME_DEVEL_SANDBOX` too (harmless; the list is shared by design).

## Known Risks

- Claude/agy/Grok wording can change: an unrecognised wording keeps today's errors (no regression).
- The Codex check reads once per turn; a transient signed-in 401 shows Codex's own errors after the reading (tested).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: Bug Fix (A–D), Cleanup/docs (E)
- Reviewed root-cause classification: A Missing Invariant; B Duplicated Policy Or Coordination; C, D.1, D.2, E Local Implementation Defect
- Reviewed refactor decision: `Refactor Needed Now`, limited (secret-name rule out of `server-settings-service.ts`; timed startup wait out of `codex-thread.ts`)
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `Yes` once (E-B12, resolved by SR-003/DEC-009)
- Evidence / notes: `server-settings-service.ts` 469 non-empty lines (unchanged size); `codex-thread.ts` 497 → 475.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes` (`STARTUP_READY_TIMEOUT_MS` and the inline rule moved, not duplicated; the counted test waits removed)
- Dead code found elsewhere, added to `follow-ups.md`: None
- Shared structures remain tight: `Yes` (`ClaudeTurnFailure` gains one optional `details`; the start error is its own class)
- Canonical shared design guidance reapplied: `Yes`
- Deviations from a design principle: `None` (D-1..D-4 are design-letter deviations with the same behaviour, above)
- Changed source files within size guardrails: `Yes`. Largest: `claude-session.ts` 484 (unchanged), `codex-thread.ts` 475, `claude-session-event-converter.ts` 468, `server-settings-service.ts` 469; largest delta 57 lines (`claude-session-output-events.ts`).

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (A stores two plain settings through the existing settings path).

## Environment Or Dependency Notes

- Every command: `export PATH=/tmp/ab22-bin:$HOME/.nvm/versions/node/v22.23.2/bin:$PATH COREPACK_ENABLE_DOWNLOAD_PROMPT=0` (`/tmp/ab22-bin/pnpm` = `exec corepack pnpm "$@"`).
- The web specs need `pnpm -C autobyteus-web exec nuxi prepare` once in a fresh worktree (`.nuxt/tsconfig.json`).
- The tmpfs runs use a throwaway worktree `/tmp/ab22-tmpfs-wt` (detached at `9139303080`, own `pnpm install` + server prebuild); removed after the runs.
- Untracked SDK/application `dist/` folders from prebuild are not committed.

## Checks Run

All on Linux 7.0.0-44 (Ubuntu), Node 22.23.2, the HDD worktree (ext4, `/dev/sdb1`) unless stated. Evidence under `tickets/in-progress/autobyteus-22-small-follow-ups/evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Focused unit runs before each of the A and B-Codex commits (secret names, relay settings, Codex folder) | `bbdfa40194`, `642ccda7d8` trees | HDD | A, B Codex | AC-A1, AC-A2, AC-B1 | Pass | (not kept as files; superseded by IMP-02 for Codex and IMP-05 for everything) | — |
| IMP-02 | `vitest run tests/unit/agent-execution/backends/{claude,acp,grok,codex}`, agy factory, antigravity capability, command coordinator | `dc47365179` tree | HDD | B (all four) + carriers | AC-B1..B5 | Pass | `IMP-02-server-step3-unit-batch.log` | `Tests  927 passed (927)` |
| IMP-03 | `RUN_CLAUDE_E2E=1 vitest run tests/e2e/runtime/claude-agent-auth-marker-reply.e2e.test.ts -t "without credentials"` | `dc47365179` tree | HDD, real Claude CLIs, empty `CLAUDE_CONFIG_DIR`, no provider call | Claude no-credential path end to end (AgentRun, backend, websocket) | AC-B2 | Pass | `IMP-03-claude-live-no-credential.log` | `Tests  2 passed \| 2 skipped (4)` |
| IMP-04 | `pnpm -C autobyteus-server-ts typecheck` | `dc47365179` tree | HDD | server src + tests | — | Pass | `IMP-04-server-typecheck.log` | `production errors: 0; test-file errors: 965 in 296 files (baseline 965 in 296 files)` |
| IMP-C1a | Mutation: `repairCoverage` without its close + re-arm | `51463a12ee` test + mutated source (restored) | HDD | watcher test's sensitivity | AC-C1 (mutation) | Fails as expected (3 cases, labelled) | `IMP-C1-mutation-check.log` | `Error: Timed out after 4000 ms waiting for: the re-armed watch.` |
| IMP-C1b | 20 consecutive runs of the watcher test + Claude race test | `51463a12ee` | HDD worktree, TMPDIR /tmp, load 1.31–3.48 | C | AC-C1, AC-C2 | Pass 20/20 | `IMP-C1-hdd-20-runs.log` | 20× `Test Files  2 passed (2)`, no `×` |
| IMP-C1c | Same 20 runs in a tmpfs worktree | `9139303080` (test file identical to `51463a12ee`) | `/tmp/ab22-tmpfs-wt` (tmpfs), load 1.34–1.79 | C | AC-C1, AC-C2 | Pass 20/20 | `IMP-C1-tmpfs-20-runs.log` | 20× `Test Files  2 passed (2)`, no `×` |
| IMP-05 | `pnpm -C autobyteus-server-ts test:unit` | `9139303080` | HDD, load ~3 | whole server unit suite | all server | Pass except 1 pre-existing | `IMP-05-server-unit-suite.log` | `Tests  1 failed \| 9749 passed`; the failure `TURN_STARTED has no valid turn origin` (base issue, fixed on origin/personal `056f117a23`) |
| IMP-06 | `test:integration:prepare`, `test:integration` | `9139303080` | HDD | whole server integration suite | all server | Pass except 1 file (HDD timing, unrelated) | `IMP-06-server-integration-suite.log` | `Tests  2 failed \| 551 passed`; the file passes with `--testTimeout=60000` (FU-004, urgent: fails on the base too) |
| IMP-07 | `pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2` | `9139303080` | HDD | whole web unit suite | BEH-D1, BEH-D2 | Pass | `IMP-07-web-test-nuxt.log` | `Tests  6686 passed \| 3 skipped (6689)` |
| IMP-08 | `pnpm -C autobyteus-web test:electron --run --maxWorkers=2` | `9139303080` | HDD, graphical session | electron main (baseline list reader) | AC-E2 | Pass except 1 environment file | `IMP-08-web-test-electron.log` | `Tests  5 failed \| 575 passed`; the 5 are `browser-screenshot-capture.electron.spec.ts` "no answer within 8 s (harness guard)", identical with the pre-E baseline JSON |
| IMP-09 | `pnpm -C autobyteus-web typecheck`; `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | `9139303080` tree | HDD | web | — | Pass | `IMP-09-web-typecheck-guards.log` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; three `Passed` lines |
| IMP-10 | D specs: NodeAccessNotice, NodeRow, phoneConnectionWays, phoneAccessStore | `88c2cfd8c3` tree | HDD | D.1, D.2 | AC-D1 (text en/zh-CN), AC-D2a, AC-D2b (unit) | Pass | `IMP-10-web-d-specs.log` | `Tests  9 passed (9)` (notice) and 9/12/23 |
| IMP-12 | SR-004 affected unit batch: launch-preferences, availability service (+ new Antigravity signed-out test), remote-collaboration, agent-collaboration, model-routing, the four backends, coordinator, application-platform | `e59cd3e6b5` tree | HDD, load 0.34 | launch check, availability, frames, texts | AC-B6 (delegated), DEC-011 | Pass (after one test-mock fix) | `IMP-12-sr004-affected-unit-batch.log` | `Tests  1 failed \| 2259 passed`, the failing new test then `Tests  2 passed (2)` |
| IMP-13 | `pnpm -C autobyteus-server-ts typecheck` | `e59cd3e6b5` tree | HDD | server | — | Pass | `IMP-13-server-typecheck-sr004.log` | `production errors: 0; test-file errors: 965 in 296 files (baseline 965 in 296 files)` |
| IMP-14 | `pnpm -C autobyteus-server-ts test:unit` | `e59cd3e6b5` | HDD, load 1.75 | whole server unit suite | all server | Pass except the IMP-05 pre-existing failure | `IMP-14-server-unit-suite-sr004.log` | `Tests  1 failed \| 9756 passed`; `work-journal-run-updater.test.ts` only |
| IMP-15 | `test:integration:prepare`, `test:integration` | `e59cd3e6b5` | HDD, load 1.53 | whole server integration suite | all server | Pass except the FU-004 file | `IMP-15-server-integration-suite-sr004.log` | `Tests  1 failed \| 552 passed`; `token-usage-record-repository.integration.test.ts` only |
| IMP-11 | `node --test autobyteus-web/scripts/electron-launch/__tests__/launchEnvironment.node-test.mjs` | `9139303080` tree | HDD | `buildIsolatedLaunchEnvironment` | AC-E2 | Pass | `IMP-11-launch-environment-node-test.log` | `# pass 2` |

- SR-004 round: IMP-02..IMP-04 and IMP-05/06 are superseded for the server by IMP-12..IMP-15 at `e59cd3e6b5`; web checks (IMP-07..IMP-11) and IMP-C1 stand: SR-004 changes no web file and no watcher code. IMP-03 (live Claude) asserted the old short name; its test file now expects "Claude Agent SDK" and was not rerun live (API/E2E).
- Base merged this round: `No`. `origin/personal` is ahead (merge-base `4a8c53c0f4`); delivery's merge brings the fix for IMP-05's failure.
- Not run, and why:
  - AC-B1/B3/B4/B6 live (Codex signed out on a throwaway `CODEX_HOME`, Grok and Antigravity in a disposable container, team member on another node): API/E2E. Antigravity must never be probed on the host.
  - AC-D1 live command against a disposable launcher node; AC-D2a on a disposable Docker node: API/E2E (never docker-8001/8002).
  - AC-E1 (documented steps with a disposable isolated instance): API/E2E; the designer's SD-E3/E4 probes show the method.
  - The server E2E suite and the phone probe (`test:e2e:mobile-shell`): API/E2E per TESTING.md.

## Frontend Rendered-Result Check (When Applicable)

- Affected surfaces: Manage Nodes "Needs connecting" notice (D.1 text only); Phone Setup kind/ways (D.2, existing states).
- References: design-spec "D.1 text (en)"; REQ-D1/DEC-007; REQ-D2.
- Reviewed: the notice component and its NodeRow host; the phone ways util and store.
- Surface used: component mounts in `test:nuxt` (the notice's rendered paragraph text in en and zh-CN; the store's kind and readiness).
- Inspected: en and zh-CN hint text with the port (8002) and the scheme default (443); a Docker node at this computer's Tailscale address → `local_container`, Tailscale ready, no blocked reason; a container node on another computer → `remote`.
- Corrected: none visually; one spec assertion normalised whitespace.
- Not verified: the live app rendering (no layout change: same element, longer sentence) and a disposable Docker node in Phone Setup: left to API/E2E (AC-D1, AC-D2a live rows).

## Downstream Coverage Hints / Suggested Scenarios

- Codex: throwaway `CODEX_HOME` (signed out) → send a message → exactly one ERROR `RUNTIME_NOT_SIGNED_IN`, no "Reconnecting… n/5" segments, run returns to idle; repeat signed in with a transient 401 if reproducible (SD-B1 probe).
- Claude: covered live by IMP-03; also check the web segment shows message + details.
- Grok: container without login → start fails with "… (Grok said: Authentication required…)"; restore of a saved Grok run → same text.
- Antigravity (container only): signed out → start fails with the shared text, no "said" clause, no URL.
- Settings (A): save `…_LOGIN_TOKEN_RUNTIMES=codex_app_server,claude_agent_sdk` and `…_LOGIN_TOKENS=TRUE` from Settings and GraphQL; list shows them; `codex` / `yes` refused with the startup messages.
- D.1/D.2/E as listed under "Not run".

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-B1, AC-B3, AC-B4, AC-B6, AC-D1 (live), AC-D2a (live), AC-E1, the server E2E suite, and the release-note lines for the visible texts (CON-004).
