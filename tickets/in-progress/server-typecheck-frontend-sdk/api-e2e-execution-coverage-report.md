# API/E2E Execution Coverage Report

The run record and the result: what ran, what it proves, how confident I am, and the outcome. The coverage investigation is the plan; `api-e2e-revision-record.md` is the history across rounds.

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md`, `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: round 1; implementation handoff IR-001 from `/implementation_engineer` (direct route, Small / Low). The code review CRR-001 (Pass 9.5/10, CR-001 Low) arrived while I ran; it is the user's DEC-004 review and does not change my route.
- Prior round reviewed: `None` (first round of this ticket)
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - API-10 and API-11 each needed environment reruns. They are recorded as their own evidence files and are not changes of plan: API-10a (one test needs an offline pnpm shim, `API-10a2`), API-10c (the web tests need `nuxt prepare`, `API-10c1`/`API-10c2`), API-11 (one python test needs a process without my sandbox's capabilities, `API-11a`/`API-11b`).
  - API-07: my cleanup trap removed the temporary probe file with a relative path from a subdirectory, so the file stayed; I removed it by hand, and `API-14` shows no probe leftover. The recorded line "probe removed; untracked probe files: 1" in the API-07 log is that mistake. No later case ran with the file present (the gate and tsc runs came before).
  - API-13 (secrets) runs on the final commit range after my reports are committed (below).
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/server-typecheck-frontend-sdk/tickets/in-progress/server-typecheck-frontend-sdk/evidence/` (files `API-*.log`; the scripts that produced them are in `evidence/API-scripts/`)

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): Small
- Architectural risk (`Low`/`High`): Low
- Input route (`Reviewed`/`Direct Low-Risk`): Direct Low-Risk (architecture review ARCH-REV-001 Pass 10/10 and code review CRR-001 Pass 9.5/10 ran because of the standing DEC-004 rule, not because of a reclassification)
- Successful-output route (`Code Review`/`Delivery`): Delivery
- Proportional test-code review decision: `Not Required — direct low-risk route` (no durable test code was added, updated or removed)

## Tested Builds And Environments

Each case names the environment it ran in.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `f38743e5da8cdd386a698d589f84b7c4432f5d3b` (fresh `git clone --no-local --single-branch` of the worktree, detached; no `node_modules`, no `dist` of core, server or SDK, no `.nuxt`; `git status --porcelain --ignored` empty) | Linux aarch64 (linuxkit 6.12), unprivileged uid 65534, private network namespace with loopback only | Node v22.23.5, pnpm 10.28.2, TypeScript 5.9.3, vitest 3.2.7, Prisma 5.22.0 | `env -i` allowlist, disposable HOME with offline caches (pnpm store, corepack, Prisma engines checked by sha256), `CI=true`, no real provider, `AUTOBYTEUS_TEST_VAULT` unset, no user node (port 8000/8001 never touched). The user namespace gives the process the namespace's full capabilities (CapEff `000001ffffffffff`), which one python test cannot tolerate (API-11a/b). The code reviewer's later commit `24cddebf53` adds only the review reports; the commit I tested has the same product tree. |
| ENV-2 | `f38743e5da8cdd386a698d589f84b7c4432f5d3b` | same machine, plain uid 65534 without the user namespace (no network namespace; the test uses only a fake docker and local files) | python3 unittest | used only for API-11b |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-01 | UC-001, AC-001 (start state), fresh-start build proof | fresh clone | `bin/clone gate <worktree> f38743e5da…` then `bash probes/state.sh` in the clone | ENV-1 | Pass | `evidence/API-01-fresh-clone-state.log` | `HEAD=f38743e5da8cdd386a698d589f84b7c4432f5d3b`; `git status --porcelain --ignored lines: 0`; `absent  autobyteus-application-frontend-sdk/dist`; `absent  node_modules`; the candidate `tsconfig.tests.json` with the three `paths`; the TESTING.md sentence | The three contract packages track their `dist/` (44/36/40 files) as on the base. |
| API-02 | UC-001, AC-001, REQ-001 | server type gate in a fresh clone | (a) `pnpm install --frozen-lockfile`; (b) `bash probes/gate.sh` = `pnpm -C autobyteus-server-ts typecheck` with the SDK dist checked before and after | ENV-1 | Pass | `evidence/API-02a-frozen-install.log`, `evidence/API-02b-fresh-typecheck.log` | (a) `Lockfile is up to date, resolution step is skipped`, `Done in 6s`; (b) `SDK dist before the gate: absent`; `[typecheck] server src (tsconfig.build.json): 0 errors, exit 0, 24.3s`; `[typecheck] server tests (tsconfig.tests.json): 848 errors, exit 2, 72.1s`; `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS`; `gate exit code: 0`; `SDK dist after the gate: absent` | Install is offline from the local store (no network in the namespace); the same frozen install as the release runner. `prepare:source` builds only core, SDK contracts, backend SDK and Prisma (log lines "Scope: 3 of 14 workspace projects"). |
| API-03 | UC-003, AC-003, REQ-003 | server type gate, Brief Studio client as a production file | `bash probes/misuse.sh`: `sed` changes `applicationClient.backend.graphql(` to `applicationClient.backend.graphqlTypo(` in `applications/brief-studio/frontend-src/generated/graphql-client.ts`, runs the gate, reverts by `git checkout` (trap) | ENV-1 | Pass | `evidence/API-03-misuse-probe.log` | `../applications/brief-studio/frontend-src/generated/graphql-client.ts(143,33): error TS2339: Property 'graphqlTypo' does not exist on type 'ApplicationBackendClient<ApplicationBackendCalls>'.`; `[typecheck] production errors: 1; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] FAIL`; `gate exit code with the misuse: 1`; after the probe `reverted: … 0` | A different misuse from the implementer's IMP-03 (a non-existent method of `backend`, not of the client), the same outcome. The script returns exit 1 on purpose: the gate must fail. |
| API-04 | UC-001 / AC-001 (negative control) | server type gate with the base tests config | `bash probes/control.sh`: `git show b8485fcf1b:autobyteus-server-ts/tsconfig.tests.json` over the file, the gate with SDK dist absent, restore by `git checkout` (trap) | ENV-1 | Pass | `evidence/API-04-negative-control.log` | `../applications/brief-studio/frontend-src/generated/graphql-client.ts(1,40): error TS2307: Cannot find module '@autobyteus/application-frontend-sdk' or its corresponding type declarations.`; `[typecheck] production errors: 1; …`; `[typecheck] FAIL`; `restored: tracked changes now: 0` | Pass means the control behaved as expected: the same clean clone fails on the base config, passes on the candidate. The change, and not something else in the clone, makes API-02 pass. |
| API-05 | UC-002, AC-002, REQ-001/002 | server type gate with the SDK built | (a) `pnpm --filter @autobyteus/application-frontend-sdk build`; (b) `bash probes/gate.sh` | ENV-1 | Pass | `evidence/API-05a-sdk-build.log`, `evidence/API-05b-built-typecheck.log` | (a) `# exit 0` after `tsc -p tsconfig.build.json`; (b) `SDK dist before the gate: PRESENT (116 files)`; `[typecheck] production errors: 0; test-file errors: 848 in 275 files (baseline 848 in 275 files)`; `[typecheck] PASS`; `SDK dist after the gate: PRESENT (116 files)` | Same counts as API-02. |
| API-06 | UC-002 (stale `dist`) | server type gate, a stale SDK build | `bash probes/stale.sh`: with the built dist, line 57 of `autobyteus-application-frontend-sdk/src/application-client.ts` is renamed (`getApplicationInfo:` to `getApplicationInfoStaleProbe:`) without rebuilding; gate; revert (trap) | ENV-1 | Pass | `evidence/API-06-stale-dist-probe.log` | `dist declaration after the src change (must be unchanged = stale): 26:    getApplicationInfo: () => {`; `../applications/brief-studio/frontend-src/generated/graphql-client.ts(148,43): error TS2339: Property 'getApplicationInfo' does not exist on type 'ApplicationClient'.`; `../autobyteus-application-frontend-sdk/src/application-client.ts(108,5): error TS2353 …`; `[typecheck] production errors: 2`; `[typecheck] FAIL`; `restored: tracked changes now: 0` | If the gate had read the stale `dist`, it would have passed. It failed from the source: a stale build cannot give a false pass. |
| API-07 | UC-002, REQ-002, DEC-003 | module resolution of all three public entries | `bash probes/resolve.sh`: temporary `tests/zz-api07-probe.ts` imports the three entries (types); `tsc -p tsconfig.tests.json --traceResolution --listFiles` filtered | ENV-1 (dist present) | Pass | `evidence/API-07-resolution-probe.log` | `Module name '@autobyteus/application-frontend-sdk' was successfully resolved to '…/autobyteus-application-frontend-sdk/src/index.ts'`; the same for `/computer-screen` → `src/computer-screen.ts` and `/agent-chat` → `src/agent-chat/index.ts`; `under src: 29; under dist: 0`; `any resolution to a dist path: 0`; one SDK/probe error: `../autobyteus-application-frontend-sdk/src/computer-screen.ts(1,17): error TS7016: Could not find a declaration file for module '@novnc/novnc'` | The TS7016 is the known latent cost of reaching `/computer-screen` (the SDK's ambient `novnc.d.ts` is outside the project): no server test reaches that entry today, and `/agent-chat` costs nothing. Same as IMP-06 and the architecture reviewer's note. My cleanup trap bug (probe file left in the clone) is described under Round; the file was removed by hand and API-14 shows it gone. |
| API-08 | AC-004, REQ-003/004 | scope | `bash probes/scope.sh` in the clone | ENV-1 | Pass | `evidence/API-08-scope-oracle.log` | `files in that diff: 2` (`M TESTING.md`, `M autobyteus-server-ts/tsconfig.tests.json`); `git grep -n 'tsconfig\.tests' -- ':!tickets'` → only `autobyteus-server-ts/scripts/typecheck.mjs:23`; `paths == the three public entries of exports, no wildcard: true`; each entry `matches exports (dist->src): true | file exists: true`; empty `git diff --stat` for the files that must stay unchanged | The diff adds exactly one key (`paths`) to `compilerOptions`. |
| API-09 | web typecheck (cheap gate, `**/tsconfig*.json` is a build input) | web type gate | Reused `IMP-07` | n/a (IMP-07's own environment) | Pass | `evidence/IMP-07-web-typecheck.log` | `[typecheck] production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`; `[typecheck] PASS`; `# exit 0`; header `IMP-07-web-typecheck \| 13bcadd85f` | Still holds: `git diff --name-only 13bcadd85f f38743e5da -- ':!tickets'` is empty, and the product diff (API-08) touches no web path. The web tests project does not read the server config. |
| API-10 | `others` group (always run) | repository guards, helpers, catalog, module cycles, licensing, hygiene | per layer key from `pnpm test-catalog:files others`; sub-cases a, a2, b, c, c1, c2, d | ENV-1 | Pass for every file of the group except one pre-existing failure (see Notes) | `evidence/API-10a-others-server-unit.log`, `API-10a2-others-graphql-offline-shim.log`, `API-10b-others-scripts-ts-integration.log`, `API-10c-others-web-harness.log`, `API-10c1-nuxt-prepare.log`, `API-10c2-others-web-harness.log`, `API-10d-catalog-cycles-licensing-hygiene.log` | **a** server-unit 34 files: `Test Files  1 failed \| 33 passed (34)`, the one failure is `web-generated-graphql-current.test.ts` (`Corepack is about to download https://registry.npmjs.org/pnpm/-/pnpm-10.28.1.tgz … getaddrinfo EAI_AGAIN`: the test spawns pnpm with a scratch HOME, and my sandbox has no network); **a2** the same file with an offline pnpm 10.28.2 on PATH: `Test Files  1 passed (1)`; **b** scripts-node 8 files `# tests 116 … # pass 116 # fail 0`; autobyteus-ts 2 files `Tests  4 passed (4)`; server-integration 1 file `Tests  1 passed (1)`; **c** first run: `autobyteus-web/.nuxt` missing (my setup gap), **c1** `Types generated in .nuxt.`, **c2** web-nuxt 6 files `Test Files  6 passed (6)`, `Tests  18 passed (18)`; harness `pnpm test:native-input-history`: `Failed to resolve import "~/services/agentCollaboration/agentRunCollaborationChildHydration"` (pre-existing); **d** `check:test-catalog: 3574 test files in 65 groups, 715 folder lines; OK`; `new reciprocal folder pairs: 0`; `result: no new reciprocal folder pair (exit 0)`; `Licensing is consistent.`; `Repository artifact hygiene check passed.` | `native-input-history` fails on the base too (the test imports a module commit `c17a11f2ef` deleted; neither file is in this diff). Already known: autobyteus-823 FU-001, Task autobyteus-827; cited as FU-002 in `follow-ups.md`. `web-probe` `native-video-node.mjs` (1 file of the group) is a fixture node for native phone UI tests (needs a built node, ffmpeg and a phone): `Not Tested`, no connection to the type gate. |
| API-11 | `build-release` subset | release checks that read the gate, the tsconfig files, the package contents, the Docker context | `bash probes/buildrelease.sh` (server-unit 3 files, `scripts/tests` 23 python files, web-nuxt `scripts/__tests__/build-release/` 9 files); sub-cases a, b | ENV-1; b ENV-2 | Pass | `evidence/API-11-build-release-subset.log`, `API-11a-shared-workspace-rerun.log`, `API-11b-shared-workspace-no-userns.log` | server-unit `Test Files  3 passed (3)`, `Tests  19 passed (19)` (includes `server-package-contents.test.ts`); python: 22 of 23 files `OK` (`test_docker_build_context_sources.py` Ran 9 tests OK); `test_public_docker_launcher_shared_workspace.py` 1 of 42 failed in ENV-1 (`test_targeted_destroy_reports_partial_cleanup_when_state_delete_fails`, `AssertionError: 0 == 0`), and in ENV-2 `Ran 42 tests … OK (skipped=1)`; web-nuxt `Test Files  9 passed (9)`, `Tests  79 passed (79)` (`typecheckGate.spec.ts` 29 tests) | The one python failure is my sandbox: the test makes a delete fail with `chmod 0o500`, and my user namespace holds all capabilities (`CapEff: 000001ffffffffff`, `API-11b` last line) so the delete succeeds; plain uid 65534 holds none (`CapEff: 0000000000000000`) and the test passes. Not run: desktop-package, electron-*, isolated-app, linux-install (Go), server-starter, application-sdk release, web `tests/integration/build-release/` (none reads the server tests config; the desktop-package units need their own provisioned non-root environment). |
| API-12 | runtime unchanged (Passing through); `app-runtime` one file | server integration, real host, packaged Brief Studio, SDK source | (a) `pnpm -C autobyteus-server-ts test:integration:prepare`; (b) `vitest run tests/integration/application-backend/brief-studio-imported-package.integration.test.ts --no-watch` | ENV-1 | Pass | `evidence/API-12a-integration-prepare.log`, `evidence/API-12b-brief-studio-integration.log` | (a) `Integration test prerequisites are present.`; (b) `Test Files  1 passed (1)`, `Tests  3 passed (3)`; the test names include `preserves same-binding early final projection when the packaged Brief Studio GraphQL client launches through the hosted backend mount` | The runtime path uses the SDK source through vitest (`tsconfig.json`, unchanged), and the integration prerequisites build the SDK `dist` (the point of CR-001). |
| API-13 | secrets | commit range | `PATH=/root/.local/bin:$PATH scripts/check_secrets.sh b8485fcf1b..HEAD` and `gitleaks dir tickets/in-progress/server-typecheck-frontend-sdk --config .gitleaks.toml --redact` | host (root, no network use) | Pass | `evidence/API-13-secrets.log` | `secret gate: scanning 11 commit(s) in b8485fcf1b..HEAD`; `secret gate: PASS (no secrets found)`; `check_secrets exit: 0`; `no leaks found` | Range includes the implementer's, reviewers' and my reports commit `56ba103f41`; the log itself is added by the commit after it. |
| API-14 | cleanliness | clone state after all cases | `bash probes/final-state.sh` | ENV-1 | Pass | `evidence/API-14-clone-final-state.log` | `tracked changes after all cases: 0`; `probe leftovers: 0`; `git diff b8485fcf1b..HEAD --name-only outside tickets: TESTING.md autobyteus-server-ts/tsconfig.tests.json` | The untracked entries are the case builds (`dist/` of the SDK, devkit, contracts and Brief Studio package); nothing in the repository's commit changed. |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | For A User-Only Or Accepted-Risk Part |
| --- | --- | --- | --- | --- |
| AC-001 (fresh clone, frozen install alone, gate PASS, counts = baseline, SDK dist absent before and after) | Yes | API-01, API-02, API-04 (control) | Proven | n/a |
| AC-002 (SDK built, same PASS and counts; the result does not depend on `dist`, including a stale one) | Yes | API-05, API-06, API-07 | Proven | n/a |
| AC-003 (misuse of `ApplicationClient` in the Brief Studio client reported as a production error, gate fails, probe reverted) | Yes | API-03, API-06 (second misuse path through the SDK source), API-14 | Proven | n/a |
| AC-004 (product diff exactly two files; `tsconfig.tests.json` read only by `typecheck.mjs`) | Yes | API-08, API-14 | Proven | n/a |
| REQ-004 / scope (nothing else changed; no weakening: no exclusion, suppression, baseline change) | Yes | API-08 (diff content; no exclude, `@ts-ignore`, `skipLibCheck`, baseline or other-key change) | Proven | n/a |
| Runtime unchanged (design: vitest and the server build never read the tests config) | No | API-12, API-10, API-11 | Proven | n/a |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository Score | Final Score | What Supports It (Case IDs) | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 97% | 97% | AC-001..AC-004 each run by me on the final commit in a fresh clone, with a control that fails on the base config (API-01..08) | none material | nothing needed |
| Changed-boundary execution directness | 98% | 98% | the real gate (`pnpm -C autobyteus-server-ts typecheck`, real `tsc` over 275 test files) in a clone with no build output; resolution trace to `src` with 0 `dist` files | none | nothing needed |
| Cross-boundary integration realism and mock gap | 95% | 95% | no mocks or fakes in the gate cases; the runtime consumer (Brief Studio client with SDK source in a real host) passes (API-12); the shared runner's own unit spec passes (API-11) | no release workflow runs this gate, so no job can fail on it; the `/computer-screen` entry has a known latent cost (TS7016 for `@novnc/novnc`) that no test reaches today | a server test that reaches `/computer-screen` or `/agent-chat` (none exists; cost shown by API-07) |
| Environment, configuration, identity, and fixture fidelity | 94% | 94% | fresh clone, frozen install alone, `env -i` allowlist, disposable HOME, unprivileged uid, no network (API-01/02) | one platform (Linux aarch64); offline install from the local store, not a network install; my sandbox needed three environment workarounds for non-gate cases (offline pnpm shim, `nuxt prepare`, a plain-uid rerun), each shown as its own rerun | a run on the release runner's platforms, which no release job needs for this gate |
| Failure, edge-case, lifecycle, and recovery evidence | 95% | 95% | misuse (API-03), base-config control (API-04), stale `dist` (API-06), three-entry resolution (API-07), revert checks (API-03/04/06/14) | a newly added public SDK entry without a mapping line fails visibly only on a tree without the SDK `dist` (design risk R1); with a built `dist` the name would still resolve through the package `exports` to `dist`, as it did before this change (reasoning from the module-resolution rules, not probed) | a durable check that every `exports` entry has a `paths` line (outside this ticket's scope, REQ-004) |
| User-surface, browser, and desktop-shell confidence | N/A | N/A | no user surface, no browser, no desktop shell: the change is a type-gate configuration and one docs sentence | n/a | n/a |
| Durable regression coverage quality and relevance | 92% | 92% | the gate is the durable check (production 0, test errors ≤ baseline); no durable test was needed or added; the catalog, module-cycle, package-content and gate-runner checks pass (API-10/11) | AC-003/AC-004 and the stale-`dist` and control behaviors exist only as the temporary probes in this evidence folder, not as a repository test; design REQ-004 excludes a new fixture | a repository check for the `exports`-to-`paths` agreement (follow-up candidate; see Latest Authoritative Result) |

- Overall post-repository confidence: 95.2%
- Overall final confidence: 95.2%
- Calculation method: simple average of the six applicable categories: (97 + 98 + 95 + 94 + 95 + 92) / 6 = 95.17%. The user-surface category is `N/A`.
- Every critical acceptance criterion directly proven, apart from parts only the user can check or accepted as unverified risk: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes` (95.2%, no category below 92%)
- Confidence-limiting residual risks: (1) the `exports`-to-`paths` agreement is checked only by the gate's TS2307 on a tree without the SDK `dist` (design R1; accepted by the architecture review); (2) the `/computer-screen` entry would fail with TS7016 for `@novnc/novnc` if a server test ever reached it; (3) single platform and an offline install.

## Broader Validation Decision (Mandatory)

- Decision: `Not Required`
- Execution mode: `None`
- Confidence gap or residual risk it addresses, and the expected gain: none identified. The changed boundary is the type gate's module resolution; the realistic surface is the gate itself in a fresh clone, which ran (API-02, API-05). No browser, API server, desktop shell or live provider is involved.
- Browser validation needed, and why or why not: No. Nothing renders or runs: the Brief Studio client is compiled only.
- If `Not Required`: the cases that already exercise the real changed boundary: API-02, API-03, API-04, API-05, API-06, API-07 (the real gate and the real compiler on the real files), plus API-12 for the runtime consumer of the same files.
- If `Blocked`: n/a

## Desktop Application Validation (When Applicable)

Omitted: not applicable (no desktop shell or renderer behavior changed).

## Persisted-Data Transition Checks (When Applicable)

Omitted: `Not Affected`. The design spec and the implementation handoff agree: no persisted data.

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- If compatibility-related invalid scope was observed, reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, or removed this round: `No`

| Path / Test | Change | Case IDs | For A Removal |
| --- | --- | --- | --- |
| None | n/a | n/a | n/a |

- Added or updated paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: `Not Applicable`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Network (npm registry, GitHub) | private network namespace with loopback only; offline install from the local pnpm store | the gate must not depend on network; the install is the frozen lockfile from the store | an offline install does not prove the registry still serves the lockfile's versions; no gate case needs it |
| `pnpm` download by corepack in one test's scratch HOME | an offline PATH shim that runs the cached pnpm 10.28.2 (API-10a2 only) | the sandbox has no network | affects only that one `others` test, not a gate case |
| `docker` in the public launcher python tests | the tests' own fake docker (repository fixture) | no docker needed for those tests | none for this ticket |

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Misuse edit in `graphql-client.ts` (API-03) | Yes | `git checkout` by trap, verified `0` tracked changes | reverted, never committed |
| Base `tsconfig.tests.json` over the candidate (API-04) | Yes | `git checkout` by trap | restored, verified |
| SDK source rename (API-06) | Yes | `git checkout` by trap | restored, verified |
| Probe file `autobyteus-server-ts/tests/zz-api07-probe.ts` (API-07) | Yes | the trap failed to remove it (relative path from a subdirectory), removed by hand | gone (API-14: `probe leftovers: 0`) |
| `/tmp/api98fu1` (clone about 11 GB, disposable HOME, scripts) | Yes | `rm -rf /tmp/api98fu1` after the secrets check; no process of it left | removed |
| The user's node (port 8000) and `/home/autobyteus/server-packages` | No | not touched | untouched |
| Sandbox scripts and probes | Yes | copied to `evidence/API-scripts/` | kept as evidence |

## Preliminary Classification (On `Fail`)

Not applicable: result is `Pass`.

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk (IDs, with `DEC-*`): `None`
- Evidence decisions requested (criterion, date sent, `DEC-*` once decided): `None`
- Preliminary classification and recommended owner (on `Fail`): n/a
- Next recipient from `get_handoff_rules` (`Blocked`: none): `/delivery_engineer` (direct Small / Low route)
- Notes:
  - Pre-existing failure outside this ticket: `pnpm test:native-input-history` (`others` group, API-10c) fails at load because the test imports a module deleted by `c17a11f2ef`. Already known and sent (autobyteus-823 FU-001, Task autobyteus-827); recorded as FU-002 in `follow-ups.md`, not a result of this change and not needed for this ticket's Pass.
  - The code reviewer's CR-001 (Low, optional, implementation-owned: the reasons in the `tsconfig.tests.json` comment lines 4 and 5 are inaccurate: the integration prerequisites do build the SDK, and four integration tests import SDK source) is confirmed by my own cases (API-12a builds the SDK for the integration runtime). It changes nothing about behavior or about the gate; a comment-only edit later needs only a rerun of API-02 and API-08 on the new commit.
  - For delivery: the strict module-cycles check on the integrated commit, then finalize under DEC-005 (no release). The Delivery FU-001 (DESIGN.md rule 12 wording) remains for the Solution Designer.
  - A possible follow-up (not added, because it is a design decision about future SDK entries and outside REQ-004): a repository check that every `exports` entry of the frontend SDK has a `paths` line, so that the design's risk R1 does not rely on a clean tree.
