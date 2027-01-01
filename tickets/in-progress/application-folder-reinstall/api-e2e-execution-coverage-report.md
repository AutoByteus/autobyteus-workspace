# API/E2E Execution Coverage Report — autobyteus-162

The plan is [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md); the history is [api-e2e-revision-record.md](api-e2e-revision-record.md).

**Result: Pass** on `df63240059`, final confidence 95%. The trial merge with today's `origin/personal` has one conflict and one break git does not report; see "Merge With Today's `origin/personal`".

## Round

- Coverage investigation (the plan; it lists the upstream documents): `api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `api-e2e-revision-record.md` / `API-REV-001`
- Test progress log (when used): `api-e2e-test-progress.md`
- Round and trigger: 1; code review Pass `CRR-002`
- Prior round reviewed: `N/A`
- Base merged since the prior round: `No`
- Deviations from the investigation's plan, and why:
  - Added while running: API-09, REPO-03, REPO-04 (each in Planned Cases). API-07 and API-08 failed their reality check and were never run.
  - Probe mistakes of mine, corrected and rerun: API-02 (an assertion compared member lists that differ by version), API-04 (I expected a source error to leave a half-written folder), API-05 (a replaced application is stopped until it is opened).
  - REL-01 stopped twice on my own setup; the result is from a complete rerun in a new clone.
  - The turn was cut off on 2026-12-30 at 11:48 UTC, between cases, and resumed on 2027-01-01. `HEAD`'s code did not change.
- Evidence folder (absolute path; the handoff message gives the commit that holds it): `/home/autobyteus/workspace/.codex/worktrees/application-folder-reinstall/tickets/in-progress/application-folder-reinstall/evidence/`

## Routing Classification

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architectural risk (`Low`/`High`): `Low`
- Input route (`Reviewed`/`Direct Low-Risk`): `Direct Low-Risk`
- Successful-output route (`Code Review`/`Delivery`): `Delivery`
- Proportional test-code review decision: `Not Required — direct low-risk route`

## Tested Builds And Environments

The old-code control ("base") is the built server with the 10 changed server files compiled from `9e355bd872`.

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings That Matter (data, identity, locale, viewport) |
| --- | --- | --- | --- | --- |
| ENV-1 | `df63240059` | Linux aarch64 container | Node v22.23.5, server `dist` built from the worktree | uid 0; scratch data roots and `HOME`; `env -i` or the sanitized test environment; no provider, no user data |
| ENV-2 | `df63240059`, base | as ENV-1 | as ENV-1 | built server run as uid 65534 (`setpriv`) |
| ENV-3 | `df63240059` | as ENV-1 | ENV-1 server, Nuxt dev server, headless `/usr/bin/chromium` | throwaway data root; en-US and zh-CN; 1280x1000 and 760x900 |
| ENV-4 | `df63240059` | Linux aarch64 container, no Docker | fresh clone, Node v22.23.5, pnpm 10.28.2, Go 1.27.4 | empty `HOME` and pnpm store |

## Cases

| Case ID | Use Case And Criteria (UC / AC / Requirement IDs) | Boundary / Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| REU-01 | AC-001, 002, 004–008; UC-007 | server suites | `IMP-07`, `IMP-11`, `IMP-12`, `IMP-17` | | `Pass` | | | Reused. Server source is unchanged since `b55fc6459c`; `IMP-17` ran after it. What that commit touched and `IMP-17` did not reach was rerun: REPO-01, REPO-03, REPO-04 (which includes `IMP-11`'s suite) |
| REU-02 | AC-003 | web specs, architecture, iOS demo | `IMP-08`, `18`, `21`, `25`, `29`, `32`, `33` | | `Pass` | | | Reused. Web source changed after `IMP-08` only in what `IMP-18`, `21`, `25`, `29`, `32`, `33` then ran; the application web specs were also rerun (REPO-03) |
| REU-03 | AC-010 | typecheck, cycles, gates | `IMP-30`, `31`, `34` | | `Pass` | | | Reused. Only documents changed since `52eb9d7ce4` |
| REU-04 | AC-001–009 "fails before" | the old source | `SD-03` | | `Pass` | | | Reused. The base `9e355bd872` is unchanged: 10 new or changed tests fail on it (an 11th failure, `API-24`, comes from the test filter), the container suite skips all 4 |
| REPO-01 | UC-007, UC-008 · AC-009 | built server, standalone host | the container suite and five standalone-host suites, one worker, gates on | ENV-1 | `Pass` | `REPO-01-container-and-standalone-suites.log` | `Test Files  6 passed (6)`, `Tests  18 passed (18)` | `/.dockerenv` present |
| REPO-02 | UC-007 · AC-003 | browser | `pnpm -C autobyteus-web test:e2e:application-listing` | ENV-3 | `Pass` | `REPO-02-application-listing-probe.log` | `result: Pass`, P01–P14, `productFindings: []` | the 6 console errors are in P14, the node restart |
| REPO-03 | UC-001–UC-007 | server application E2E, web specs | `vitest run tests/e2e/applications`; web `components/applications`, `stores/__tests__/app-catalog` | ENV-1 | `Pass` | `REPO-03-application-e2e-and-web-specs.log` | `Tests  145 passed \| 19 skipped (164)`; web `Tests  282 passed (282)` | the 4 skipped files are live-provider or Docker suites; the native tool search one ran gated in REPO-01 |
| REPO-04 | UC-005–UC-007 | server unit, integration, architecture, memory-search E2E | `vitest run --maxWorkers=2` on 19 files that import the three modules `b55fc6459c` touched, plus `search-memory-owners.e2e.test.ts` (`RUN_AGY_FAILURE_E2E=1`, scripted CLI) | ENV-1 | `Pass` | `REPO-04-tests-of-touched-modules.log` | `Test Files  20 passed (20)`, `Tests  167 passed \| 2 skipped (169)` | the 2 skips are the files' own "not as root" guards for unreadable agent packages |
| API-01 | UC-001, UC-007 · AC-001, 002, 004, 005, 008 | built server, head against base | one packages journey: list, file, folder; install again with and without a trailing slash; Replace; move; restart; remove | ENV-1 | `Pass` | `API-01-journey-head.log`, `API-01-journey-base.log`, `API-01-journey-head-vs-base.diff` | head `12a`: `APPLICATION_ALREADY_INSTALLED` (base: `Application package already exists.`); head `17`: `There is no file or folder at …/folder-a`; `18 removed the moved folder \| vault entries`: head 1, base 2 | the diff holds only the changed behaviour |
| API-02 | UC-001, UC-003 · AC-002, AC-005 | built server, real application workers and agent runs, stand-in model | the autobyteus-87 suite with one folder rebuilt per version: ask, Replace while running and during a turn, move while running, remove | ENV-1 | `Pass` | `API-02-replace-while-running.log` | `Tests  9 passed (9)`; `AC-003 replaced while a turn is held open, the turn is stopped and another application is not touched` | first run 7 of 9 on my own assertion, kept in the file |
| API-03 | UC-003–UC-005 · AC-005–AC-008 | built server as a user who is not root | `chmod 000` on `applications/` and on the folder: Reload, `backend/reload`, install again, restart, Remove | ENV-2 | `Pass` | `API-03-nonroot-permissions.log` | head `"2 Reload"`: `AutoByteus is not allowed to read <FX>/dev/my-app/applications.`, `vault":1`; base: `ok`, `vault":0` | two clean runs |
| API-04 | UC-002 · AC-004 | real devkit `pack` output, built server | break a source file, then make bundling fail; install again, Replace, Reload; fix, `pack`, Replace | ENV-1 | `Pass` | `API-04-devkit-failed-pack.log` | `4 after Replace: still installed, secret kept`; `"done"`: `failedChecks":0` | a source error stops `pack` before it writes; only a bundling failure leaves a half-written folder |
| API-05 | UC-001 · AC-002, data continuity | built server, base then head on one data root | base installs a folder and saves a value, a key and a note; head asks, replaces | ENV-1 | `Pass` | `API-05-upgrade-same-data.log` | `3 install again asks`: `APPLICATION_ALREADY_INSTALLED`; `4 one install, value, secret and note kept` | |
| API-06 | all | repository gates | hygiene, licensing, `check_secrets.sh origin/personal..HEAD`, `check:test-catalog` on `4c3553c2c7` | ENV-1 | `Pass` | `API-06-repository-gates.log` | `secret gate: PASS (no secrets found)`, `OK`, `Licensing is consistent.` | later commits add ticket documents and evidence only |
| API-09 | UC-001, UC-003 · REQ-003 | built server as not root, two linked folders | the other folder becomes unreadable; Reload and Replace the first; permission back | ENV-2 | `Pass` | `API-09-other-folder-unreadable.log` | `7 a failed Replace does not remove the install (REQ-003)`: `installed":true`, `vault":1`; `6 ensure-ready`: `status":503` on head and base | the install and key stay. The application is quarantined until its `backend/reload` or a restart: old behaviour, FU-004 and FU-005 |
| BRW-01 | UC-001–UC-003 · AC-003 | browser on the built server | Replace question for one and two applications, running sentence, Cancel, Replaced, broken folder, Reload of a moved folder, zh-CN | ENV-3 | `Pass` | `BRW-01-browser-journey.log`, `BRW-01-s2…s8*.png` | `"step":"S6 broken folder"`, `"step":"S7 reload moved folder"`; `"result":"Pass","browserErrors":0`; `s3-question-running.png` shows the stop sentence, `s4-replaced.png` the Replaced mark | screenshots looked at |
| REL-01 | all (changed build input `generated/graphql.ts`) | fresh clone, release job "Build Linux ARM64" | frozen install, then the job's commands in order | ENV-4 | `Pass` | `REL-01-fresh-start-build.log` | `== ALL STEPS PASSED`; `Verified signed desktop release 1.5.22-beta.8 arm64`; `# pass 84` | the job's clean-image smoke step is `Not Tested` (needs Docker); it does not depend on the changed file |

## Acceptance-Criteria Proof

| Acceptance-Criteria ID | Critical | Proven By Case IDs | Result | User-only or accepted-risk part |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | REPO-03 (`ALL-162-01`), API-01, API-05; old code: REU-04, API-01 base | `Proven` | — |
| AC-002 | Yes | REPO-03 (`ALL-162-01`), API-01, API-02, API-05, BRW-01 | `Proven` | — |
| AC-003 | Yes | BRW-01, REPO-03 (web specs) | `Proven` | — |
| AC-004 | Yes | REPO-03 (`ALL-162-01`), API-04, BRW-01 | `Proven` | — |
| AC-005 | Yes | REPO-03 (`ALL-162-02`), API-01, API-02, API-05, BRW-01 | `Proven` | — |
| AC-006 | Yes | REPO-03 (`ALL-162-02`), API-02, API-03 | `Proven` | — |
| AC-007 | Yes | API-03, REPO-03 (`ALL-162-02`), REU-01 (`IMP-12`) | `Proven` | — |
| AC-008 | Yes | REPO-03 (`ALL-162-02`, `API-31`), API-01, API-03, REU-01 | `Proven` | — |
| AC-009 | Yes | REPO-01; before: REU-04 | `Proven` | — |
| AC-010 | No | REU-03 (`84 in 34 files`, `711 in 242 files`, totals 75/217/248, `new reciprocal folder pairs: 0`) | `Proven` | — |

## Validation Confidence Scorecard (Mandatory)

| Confidence Category | Post-Repository | Final | What Supports It | Residual Uncertainty | What Could Improve It |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 90% | 95% | REU-01–04, REPO-01–04; then API-01–05, BRW-01 | Linux only | a macOS or Windows run |
| Changed-boundary execution directness | 90% | 95% | REPO-01, REPO-03; API-01–03 | the folder journeys were not driven inside the packaged app (the shell is unchanged) | — |
| Cross-boundary integration realism and mock gap | 90% | 95% | API-02, API-04, BRW-01 | stand-in model and local publisher; no changed path is specific to a provider | live providers |
| Environment, configuration, identity, and fixture fidelity | 85% | 95% | API-03, API-05, REL-01 | `chmod 000` stands for a changed owner. Other systems' error codes end in a refusal too (`application-import-path.ts` refuses on every read error) | a macOS or Windows run |
| Failure, edge-case, lifecycle, and recovery evidence | 90% | 95% | `ALL-162-01/02`, API-01–04, API-09 | the old unreadable-neighbour failure (FU-004) can reach the new folder Replace | fix FU-004 |
| User-surface, browser, and desktop-shell confidence | 90% | 95% | REPO-02, BRW-01 | the card of a quarantined application was not looked at (FU-005) | — |
| Durable regression coverage quality and relevance | 95% | 95% | `ALL-162-01`, `ALL-162-02`, `API-31`, unit cases, dialog spec, container suite | Replace while running, the unreadable folder on a built server and old data are proven by temporary probes only | durable cases for them |

- Overall post-repository confidence: 90%
- Overall final confidence: 95%
- Calculation method: simple average of the seven categories
- Every critical acceptance criterion directly proven: `Yes`
- Any final applicable category below `90%`: `No`
- Default final confidence target of `95%` met: `Yes`
- Confidence-limiting residual risks: Linux only; the merged state is not validated (below).

## Broader Validation Decision (Mandatory)

- Decision: `Required`, and run
- Execution mode: `Live API` (built server), `Lifecycle` (restart, non-root, old data), `Browser`, `CLI` (devkit `pack`), fresh-start build
- Gap it addressed: Replace while the application runs, an unreadable folder on a real server, data stored by the old code, the page itself, a release runner's clone
- Browser validation needed: yes; AC-003 asks for the page

## Persisted-Data Transition Checks

- Approved persisted-data decision: `Not Affected`
- Representative existing data used: a folder application installed by the base build with a saved value, a secret and a note (API-05)
- Approved transition followed without an unnecessary migration: `Yes`
- Cases proving the direct-use outcome: API-05
- Version-specific runtime branch, dual read/write, or compatibility fallback observed: `No`
- Residual untested persisted-data risk: none identified

## Compatibility / Legacy Scope Check

- Reviewed requirements/design introduce, tolerate, or ambiguously describe backward compatibility in scope: `No`
- Compatibility-only or legacy-retention behavior observed in implementation: `No`
- Durable coverage added or retained only for compatibility-only behavior: `No`
- Reroute classification used: `N/A`
- Upstream recipient notified: `N/A`

## Durable Coverage Changed In The Codebase

- Repository-resident durable coverage added, updated, moved, or removed this round: `No`. The tests the implementer added or changed are listed in the implementation handoff.
- Added, updated or moved paths attached for proportional test-code review: `Not Applicable`
- Diff or repository evidence supplied for removed paths: `N/A`

## Dependencies Mocked Or Emulated

| Dependency | Method | Why Real Dependency Was Not Used | Confidence Limitation |
| --- | --- | --- | --- |
| Language model | stand-in model server (API-02, REPO suites) | no key needed for the changed paths | none for install, replace or reload |
| Application list publisher | local HTTPS publisher with its own signing key (API-01, REPO-02) | the probe must not depend on the public list | none for folders |
| Antigravity CLI | scripted fake (REPO-01, REPO-04) | the suites' documented gate | none |
| A folder whose owner changed | `chmod 000` | same effect on reading | small |
| A host that is no container | `tests/fixtures/outside-container-node.mjs`, part of the ticket (DEC-007) | the suite checks behaviour outside a container | accepted by the requirements |

## Merge With Today's `origin/personal` (Not Validated)

I validated the branch, not a merge. A read-only trial merge (`git merge-tree`) of the branch with `02fd3a1d79` (merge base `9e355bd872`), read on 2027-01-01 and not compiled or run, shows:

1. **One conflict:** `application-orchestration/services/application-catalog-transition-service.ts`, the `commitAndRecover` call in `runPackageTransitionExclusive`. Ours renamed the argument to `oldUnlistedApplicationIds`; upstream `beb8d879c4` added the `recoverPreviouslyInactive` option. The resolution needs both.
2. **One break git does not report:** upstream's new `installOrReloadFolder` (a folder installed over the node's local control socket) calls `this.importFolderPackage`, which this branch replaced with `installFolder(rootPath, replace)`. The merged tree calls it and does not define it. It also decides "already installed" by `findRegistryEntryById(buildLocalApplicationPackageId(path))`, while this branch matches by root path (`findRegistryEntryByRootPath`).
3. Upstream's `recoverPreviouslyInactive: true` merges into the private `reload` that Reload and this branch's folder Replace share. That looks like a fix of FU-005; not tested.
4. Changed on both sides besides the above: `application-package-command-service.ts`, its unit test and the transition service's unit test, `generated/graphql.ts`, `GLOSSARY.md`, three documents.

**After the merge the affected tests must run again.** At least: both typechecks and `tests/architecture` (it holds the generated-types check); `tests/unit/application-{orchestration,bundles,packages}`, `tests/unit/application-platform`, `tests/unit/node-access`, `tests/integration/application-configuration`, `tests/e2e/applications`; the web `components/applications` and `stores/__tests__/app-catalog` specs.

## Temporary Methods And Cleanup

| Item | Owned By This Run | Cleanup Action | Result |
| --- | --- | --- | --- |
| Data roots, fixtures, scratch `HOME`s, the fresh clone and its test signing key (`/var/tmp/api162`) | Yes | removed | done |
| Old-code control and probe copies (`autobyteus-server-ts/tests/.tmp/api162-*`) | Yes | removed | done |
| Probe scripts and raw logs | Yes | removed after this report; the base-control script is kept in the agent's memory | done |
| Servers, dev servers, headless browsers | Yes | stopped by each probe | none left running |
| Untracked `dist/` folders in the worktree (5) | build output of the ticket's builds | left, not committed | — |

## Preliminary Classification (On `Fail`)

`N/A`

## Latest Authoritative Result

- Result: `Pass`
- Criteria not proven, parts only the user can check, or accepted as unverified risk: `None`
- Evidence decisions requested: `None`
- Preliminary classification and recommended owner: `N/A`
- Next recipient from `get_handoff_rules`: the delivery engineer (direct low-risk route)
- Notes: follow-ups FU-004 and FU-005 are new from this run ([follow-ups.md](follow-ups.md)); both are old behaviour.
