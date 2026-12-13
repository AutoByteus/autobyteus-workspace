# Implementation handoff · autobyteus-98 Round 2

Worktree `/home/autobyteus/workspace/.codex/worktrees/module-dependency-r2-apollo`, branch `codex/module-dependency-r2-apollo`. Paths for records relative to `tickets/in-progress/module-dependency-r2-apollo`; source paths relative to `autobyteus-web`.

## Upstream artifact package

Solution Designer, `solution-handoff.md` at 02a38cff35. Approved `requirements-doc.md` SR-001 (e29838d7cf), `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` SR-002 (e07b6b9da5). No normative supplements or rework trigger. Direct implementation under Small / Low. User-requested architecture review during validation (SR-003, `architecture-review-request.md`): ARCH-REV-001 Pass at 5345dfaae6, no findings or scope change (outcome noted at 5c8a14e97e; `design-review-report.md`, `architecture-review-revision-record.md`). No duplicate implementation or test round. SR-004 (3188de9556) adds the network isolation requirement to the solution handoff; no scope or classification change.

## Current implementation summary

Initial, `implementation-revision-record.md` IR-001. SR-001/002/003/004, ARCH-REV-001; CRR, API-REV, DR and triggering findings: N/A. **f625bc712c** moves only the typed field definition out of the startup plugin. Nuxt still holds the client, the plugin installs it, and callers use the same getter. The test-only constant URI input is gone. No other product change. 9a3726c7d9 and 3188de9556 record the separate follow-ups.

## Routing classification

**task_size=Small; architectural_risk=Low — Confirmed. Direct API/E2E.** Design spec “Task size and architectural risk”: one internal field, three small source files, one test. No public, security, lifecycle, stored data, dependency package or setup order change. Lightweight self-review: yes (diff, consumer search, parsed dependencies, generated imports, real reader round trip, tests below). No design escalation.

## Reviewed behavior implementation trace

| UC | Change or preserved outcome | Production path and key files | Result |
| --- | --- | --- | --- |
| UC-001 / AC-001 | One name and type, no access dependency on startup | `utils/apolloClient.ts:3` and `plugins/30.apollo.client.ts:7` → `utils/apollo/clientBinding.ts:1–9`; leaf imports only Apollo types | 84 direct readers unchanged. Getter reaches one local file in either graph, down from 134 including types and 131 excluding them. Neither plugin nor reader was in a nontrivial file cycle. |
| UC-002 / AC-002 | Per-app binding, fail if missing | Same numbered plugin after window and phone bootstrap. `30.apollo.client.ts:94–108` constructs on client, registers at :87–92. Getter :6–12 reads the current app each call. | Real registration and lookup A→A→B→A, distinct clients, fresh unbound app throws the exact original error. No cached selection. |
| UC-003 / AC-003 | Current endpoint, credentials, query and mutation rules | `stores/runHistoryLoadActions.ts:115–126` and `stores/projectStore.ts:73–110,164–189` → getter → unchanged link order. HttpLink now takes the resolver directly; it still reads the current endpoint per request. | No-cache requests on one client reached two different stub URLs. Projects exercises store results, errors and binding changes using doubles. No operation, policy, cache default or header changes. Renderer paths need independent proof. |
| UC-004 / AC-003 | Preserve GraphQL and network reporting and desktop refusal distinction | Link handlers in `30.apollo.client.ts:19–53` → existing error and node access stores | Controlled GraphQL/network failures reached UI error store; remote INVALID checked the node, REQUIRED did not. Approved text retained; embedded/browser/phone controls passed. |

Scope Guardrail followed: yes. No other caller, direct-node client, test setup, gate or rule edited.

## Important assumptions and known risks

The Nuxt Plugin callback supplies _NuxtApp rather than the augmented NuxtApp. The only assertion is to the local Pick of that one field on registration; the accessor still checks the optional field. Nuxt owns startup order and current-app selection. `plugins/__tests__/apollo.client.spec.ts` uses vi.importActual to bypass the global getter double in `tests/setup/websocket.ts`, spies on app selection only for identity checks and restores mocks and globals. This checks both ends, not Nuxt startup. A bad runtime binding could affect many consumers; real app selection is the outstanding validation. See also `follow-ups.md` FU-001 and FU-002.

## Design health, removal and persisted data

- Boundary Or Ownership Issue, refactor needed now: confirmed. Field identity, not transport, is shared. No compromise to the design or deviation from shared principles. Design Impact: N/A.
- One field and optional type only. No compatibility or fallback, re-export, singleton or parallel structure. Removed plugin-local definition, exported NuxtAppLike and string endpoint normalization; A1 and usage search showed only tests supplied strings. Shared guidance reapplied; no remaining dead code in scope or new dead-code follow-ups. Source nonblank lines: binding 7, getter 11, plugin 98, each delta below 220.
- Persisted data: Not Affected per design current-state assessment. No storage changes, migration, fallback or deviation.
- IMP-03 removed only `autobyteus-web plugins ↔ utils` at depths 1, 2 and 3. Web pairs 12/73/82 → 11/72/81. Two imports of the extracted owner replace one backward import; the additional directed edge at each deeper level is expected, not a new pair. 23 package directions unchanged; no review findings. No performance or broader cycle claim.

## Environment and checks run

L = Linux aarch64, Node 22.23.5, pnpm 10.28.2 via Corepack. `clean` in logs = env -i with PATH (including /tmp/pnpmbin), private HOME, TMPDIR=/tmp, COREPACK_HOME=/root/.cache/node/corepack, COREPACK_ENABLE_NETWORK=0, NO_COLOR=1, NUXT_TELEMETRY_DISABLED=1. No user instance targeted, no user data used as a fixture, no live provider, paid service or release work. Initial runs did not block host loopback. See FU-002 below. Evidence below under `evidence/`; full setup and Nuxt logs outside Git in /tmp/98r2-imp-8cJY9e (install: /tmp/98r2-imp-install.log). Default devkit bin and Nuxt duplicate store auto-import warnings unrelated to binding. Untracked SDK build outputs are not source.

| Check ID | Command or steps | Commit tested | Env | Exercised | Criteria | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-00 | env -u NODE_ENV pnpm install --frozen-lockfile --offline; pnpm -C autobyteus-server-ts prebuild; pnpm -C autobyteus-web exec nuxt prepare | 02a38cff35 then working tree of f625bc712c | L | Install, Prisma, Nuxt | Setup | Pass | IMP-00-setup.log | 3 exits 0 |
| IMP-01 | investigation-notes.md diagnostic REF=ef4ec629c4 | ef4ec629c4 | L | Before | AC-001 | Pass (reproduced) | IMP-01-before.log | 131 plugin true |
| IMP-02 | same diagnostic REF=HEAD | f625bc712c | L | After | AC-001 | Pass | IMP-02-after.log | 1 plugin false |
| IMP-03 | pnpm check:module-cycles --ticket | f625bc712c | L | Whole committed graph, target/base origin/personal ef4ec629c4 | AC-001 | Pass | IMP-03-ticket.log | 3 gone, 0 new, review: no finding |
| IMP-04 | pnpm -C autobyteus-web typecheck | f625bc712c | L | Web and cross-package projects | AC-002/003 | Pass | IMP-04-web.log | Production 0; tests 85/35 at baseline |
| IMP-05 | pnpm -C autobyteus-server-ts typecheck | f625bc712c | L | Server tests project | Gate | Fail (FU-001) | IMP-05-server.log | TS2307, one production error |
| IMP-05b | Same after frozen install in scratch clone, removed after check | ef4ec629c4 | L | Clean base | Gate | Fail (FU-001) | IMP-05b-base.log | Same TS2307 |
| IMP-05c | pnpm -C autobyteus-application-frontend-sdk build | f625bc712c | L | Supply missing local build | Gate | Pass | IMP-05c-sdk.log | exit 0 |
| IMP-05d | pnpm -C autobyteus-server-ts typecheck | f625bc712c | L | Server with SDK built | Gate | Pass | IMP-05d-server.log | Production 0; tests 860/278 at baseline |
| IMP-06 | python3 scripts/check_licensing.py | f625bc712c | L | Licensing | Gate | Pass | IMP-06-licenses.log | Licensing is consistent. |
| IMP-07 | python3 scripts/check_repository_artifact_hygiene.py | f625bc712c | L | Paths/imports | Gate | Pass | IMP-07-hygiene.log | Repository artifact hygiene check passed. |
| IMP-08 | pnpm -C autobyteus-web guard:web-boundary | f625bc712c | L | Boundary | Gate | Pass | IMP-08-boundary.log | Passed. |
| IMP-09 | pnpm -C autobyteus-web guard:localization-boundary | f625bc712c | L | Localization | Gate | Pass | IMP-09-localization.log | Passed. |
| IMP-10 | pnpm -C autobyteus-web audit:localization-literals | f625bc712c | L | Localization | Gate | Pass | IMP-10-literals.log | zero unresolved findings |
| IMP-11 | Git diff and grep, checker parseSource on changed production files, grep .nuxt imports declarations | f625bc712c | L | Dependency directions, auto-imports | AC-001 | Pass | IMP-11-scope.log | No auto-import of the internal field key. |
| IMP-12 | pnpm -C autobyteus-web test:nuxt plugins/__tests__/apollo.client.spec.ts --run --maxWorkers=2 --reporter=verbose | Working tree committed as f625bc712c | L | Actual getter + client/link controls | AC-002/003 | Pass (initial only; rely on IMP-16) | IMP-12-focus.log | 6 passed |
| IMP-13 | pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2 | 9a3726c7d9 | L, clean | Nuxt | AC-003 | Fail, interrupted. Not acceptance evidence | IMP-13-incomplete.log | 218 files before stop; unrelated spec got 4 calls instead of 2 |
| IMP-14 | iso pnpm -C autobyteus-web test:nuxt stores/__tests__/projectRunsStore.spec.ts --run --maxWorkers=2; private health fixture then diagnostic traces b–d described in log | ef4ec629c4 | L, iso | Clean base and scratch diagnostic only | FU-002 | Fail on base; reproduced timing dependence | IMP-14-isolation.log | Expected 2, got 4; controlled run 2 Project + 4 background reads |
| IMP-15 | Fresh scratch clone: IMP-00 commands plus IMP-05c on base; pristine checkout of candidate, iso pnpm -C autobyteus-web exec nuxt prepare | ef4ec629c4 → 5c8a14e97e | L | Both scratch checkouts for IMP-14/16 | Setup | Pass | IMP-15-prep.log | 5 exits 0 |
| IMP-16 | iso pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2 | 5c8a14e97e (product code f625bc712c) | L, iso | Whole Nuxt suite including Apollo, projectStore and projectRunsStore | AC-002/003 | Pass | IMP-16-nuxt.log | 7028 passed, 3 skipped. Apollo 6, Projects 13 and 11 passed. |

- Base merged this round: **No**. Product and test code identical from f625bc712c through 5c8a14e97e. Later records do not affect these checks.
- See follow-ups.md FU-001 for the pre-existing SDK build requirement. No script or baseline edited.
- FU-002 / SR-004: initial Nuxt tests could have reached localhost:8000 (receipt unknown, no writes evidenced). I stopped IMP-13 and reported this; see investigation-notes.md and IMP-14. For IMP-14–16 `iso` = `clean unshare --user --map-root-user --net -- sh -ec 'ip link set lo up; exec "$@"' sh ...` with private loopback. IMP-16 has no added responder, instrumentation or host networking. Only rely on the isolated run, not the initial focused or interrupted runs.
- Three existing skips in IMP-16: no packaged output for license and isolated launch marker checks; RUN_PRIVATE_NETWORK_E2E not selected for one-click pair.
- Not run: real desktop browser/phone validation belongs to API/E2E. No Electron main, native shell, server functionality, conversation ordering, schema, build inputs, generated operations, packaging or live-provider work; corresponding suites, builds, hosted runs and release checks not selected. No integrated strict graph comparison yet (delivery).

## Frontend rendered result

Not Applicable: internal dependency direction only. No UI, interaction, layout or rendering changes. Runtime bootstrap still needs the real-stack proof below.

## Downstream coverage and executable validation remaining

Use `pnpm -C autobyteus-web test:e2e:mobile-shell` in a test-owned isolated stack per TESTING.md. SR-004: all further Nuxt runs require a private network namespace or equivalent verified isolation, no host services, user nodes or real data. If unavailable, stop the affected check and request a safe evidence decision, never retry on shared networking. Identify MSP-01 evidence that both desktop browser and production phone initialize Nuxt and render Runs data using the actual bound client after readiness (workspace and collaboration history). Reuse focused current-endpoint, store and refusal/error evidence; do not infer native shell behavior. Assess remaining coverage independently. Confirm graph on integration against the actual target by identity. No push, merge, release or deploy action by Implementation.
