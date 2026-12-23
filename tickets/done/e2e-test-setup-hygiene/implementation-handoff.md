# Implementation Handoff · autobyteus-151 · e2e-test-setup-hygiene

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: architecture review selected by the user's standing rule and passed (ARCH-REV-002, 10/10). The size/risk rule would send Small/Low straight to `/api_e2e_engineer`; the user's standing rule requires an independent code review before merge, so this goes to `/code_reviewer`.
- Requirements doc: `requirements-doc.md` (Approved, SR-001)
- Investigation notes: `investigation-notes.md`
- Solution revision record: `solution-revision-record.md`
- Design spec (required on every route): `design-spec.md` (SR-003)
- Supplemental task artifacts: `solution-handoff.md`, `follow-ups.md`, `evidence/SD-01`–`SD-05`, `evidence/AR-01`, `AR-02`
- Design review report: `design-review-report.md`
- Architecture review revision record: `architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence, when applicable: N/A

All paths are in this ticket folder. S = `autobyteus-server-ts`.

## Current Implementation Summary

`evidence/SD-05-revised.diff` applied unchanged in commit `3a4c4fe40c` (28 files, +256/−191, test code only; IMP-01). An e2e test process without a live gate refuses a `fetch` to any host outside this computer, names it and fails the test file. Every server test process sees a computer without the AutoByteus image marker. `openOwnVault()` opens a node's own vault for the suites that repeated that setup. The two failing suites pass. I wrote no code of my own.

- Implementation cycle: `Initial`
- Implementation revision record: `implementation-revision-record.md`
- Current implementation revision ID: `IR-001`
- Related solution revision IDs: `SR-001`–`SR-003`
- Related architecture-review revision IDs: `ARCH-REV-001`, `ARCH-REV-002`
- Related code-review revision IDs: `N/A`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `N/A`

## Routing Classification (Mandatory)

- Task size (`Small`/`Medium`/`Large`): `Small`
- Architecture risk (`Low`/`High`): `Low`
- Design classification section / evidence reference: design-spec.md, "Task Size And Architectural Risk"
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale for confirmation or change: the committed diff is the reviewed one; no `src/` file. The one wider effect is that the shared setup runs before every server test file, which the checks below cover with the unit, integration and e2e layers.
- Selected route (`Direct API/E2E`/`Code Review`/`Solution Designer`): `Code Review` (standing user rule)
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | A run without a live gate stays on this computer and says which host it tried | `S/vitest.config.ts` → `tests/setup/outside-requests.ts` → `tests/helpers/outside-request-guard.ts` → credential attachment | Done. AC-001 run again on this commit (IMP-06) |
| UC-002 | The same on an AutoByteus image host: the node is an ordinary one | `tests/setup/user-install-node.mjs` (setup file; `--import` in the built-server restart suite) | Done |
| UC-003 | Live suites unchanged | `isLiveRun` and `SCRIPTED_GATES` in the guard helper | Preserved. No live suite was run |
| UC-004 | One call opens the node's own vault, one closes it | `openOwnVault` in `tests/e2e/helpers/test-keyrings.ts` | Done |
| UC-005 | The two failing suites pass | `standalone-error-termination-lifecycle`, `model-metadata-provenance-graphql` | Done; reused results (SD-03, reviewer) |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- New: `tests/helpers/outside-request-guard.ts`, `tests/setup/outside-requests.ts`, `tests/setup/user-install-node.mjs`, `tests/unit/setup/outside-request-guard.test.ts` (all under S).
- Deleted: `S/tests/helpers/user-install-node-facts.ts`.
- Shared: `S/vitest.config.ts`, `S/tests/e2e/helpers/test-keyrings.ts`, `test-support/node-access/owner-credential-attachment.{mjs,d.mts}`.

## Important Assumptions

- The designer's whole-suite results hold for this tree: SD-01 and SD-05 have the same setup files, and `85b4d80282..5167648835` changes only ticket documents.

## Known Risks

- A new scripted gate is unguarded until it is added to `SCRIPTED_GATES` (accepted in review).
- One live gate turns the guard off for every file of that run (follows from the accepted rule).
- Six scripted gates are listed from reading only (SD-04). A mistake there is loud.
- Requests from started programs and from clients without `fetch` are not guarded (out of scope; FU-003).

## Task Design Health Assessment Implementation Check

- Reviewed change posture: test-setup cleanup and two suite repairs
- Reviewed root-cause classification: both faults are facts of the test process, owned by the shared setup
- Reviewed refactor decision (`Refactor Needed Now`/`No Refactor Needed`/`Deferred`): `Refactor Needed Now` (the repeated setup moves to one owner)
- Implementation matched the reviewed assessment (`Yes`/`No`): `Yes`
- If challenged, routed as `Design Impact` (`Yes`/`No`/`N/A`): `N/A`
- Evidence / notes: IMP-01

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed (Core Principle 17): `Yes`. Checks: unused names by `tsc --noUnusedLocals --noUnusedParameters` on the same tree (SD-04 and the review); users of each new export and guard member searched by name; no tracked document names a removed helper.
- Dead code found elsewhere, added to `follow-ups.md`: FU-010
- Shared structures remain tight (no one-for-all base or overlapping parallel shapes introduced): `Yes`
- Canonical shared design guidance was reapplied during implementation, and file-level design weaknesses were routed upstream when needed: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source implementation files stayed within proactive size-pressure guardrails: `Yes` (no source implementation file changes)
- Notes: none

## Persisted Data Transition Check (When Applicable)

- Approved decision: `Not Affected` (the design review records it as `N/A`: nothing stored changes)
- Design-spec decision reference: N/A
- Implementation follows the approved decision without an unapproved migration or version-specific runtime fallback: `Yes`
- Direct-use evidence or discard/rebuild result: N/A
- Migration implementation and focused checks: N/A
- Deviation from the reviewed transition decision: `None`

## Environment Or Dependency Notes

- Linux arm64 container that is an AutoByteus image, running as root; Node 22.23.5, pnpm 10.28.2.
- No dependency change.
- `TESTING.md` says to keep `test:integration` passing; it is red on the base (FU-009).
- The design asks for a proposed `TESTING.md` text (follow-ups.md). It is not applied: rule files need the user's yes.

## Test Impact Plan

Written and committed on `40f98784c6`, before the diff was applied. The plan was followed.

**What the change touches:** the shared server test setup (`vitest.config.ts` `setupFiles` and two new setup files), one new helper, the e2e vault helper, one exported check in `test-support/`, the suites that repeat the setup, two failing suites, one new unit test. No `src/` file.

**Picked groups**

| Pick | Why |
| --- | --- |
| Every group with server tests: unit, integration and e2e layers | `setupFiles` runs before every server test file. That is a shared test bootstrap, so a narrower pick cannot bound it (TESTING.md, "Expand only for a stated reason"; catalog rule 7) |
| `others` | Every ticket |

**Unaffected**

| Area | Reason |
| --- | --- |
| Web unit groups and browser probes | No web file or server source changes, and web tests use their own config. The probes import `owner-credential-attachment.mjs`, where `isLoopbackHost` only names the condition that was inline |
| `autobyteus-ts` and stream contract groups | No change there, and their own Vitest config |
| Phone, iOS, Android, desktop shell, build and release | No source or build input changes |

**Search** (all tracked tests, gated files included), for every removed, renamed or added name: `user-install-node-facts` / `withUserInstallNodeFacts`, `initializeTestKeyrings`, `openFixtureKeyrings`, `captureTestVaultSelection`, `LOOPBACK_HOSTS`, `agent-runtime-node-policy`, `system-level`. Every user of the removed names is in the diff. The other users of `openFixtureKeyrings` are inside the e2e layer above. `test-support/test-vault` keeps its own users of `captureTestVaultSelection`.

**Test decisions**

| Tests | Decision |
| --- | --- |
| The suites in the diff | Update: setup only, assertions unchanged |
| `tests/unit/setup/outside-request-guard.test.ts` | Add (`others` group folder) |
| `tests/helpers/user-install-node-facts.ts` | Remove: the shared setup replaces it (a helper, not a test) |
| All other tests | Keep |

**Gap the plan found:** neither the design nor the review ran the server integration suite, which the image-marker setup also reaches. It was run (IMP-05).

## Checks Run

Run by me. Evidence is in `evidence/`.

| Check ID | Command Or Steps | Commit Tested | Environment | Code It Exercises | Behavior / Criteria IDs | Result (`Pass`/`Fail`) | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | diff of the commit against SD-05, `index` lines aside | `3a4c4fe40c` | git | the whole change | all | Pass | IMP-01-identity.log | `IDENTICAL (index lines aside)` |
| IMP-02 | licensing, hygiene, `check:test-catalog`, secrets, AC greps, `check:module-cycles --ticket`, web guards | `3a4c4fe40c` | env -i | tracked tree | AC-004, AC-005, AC-007 | Pass | IMP-02-gates.log | `src files changed: 0`; `new reciprocal folder pairs: 0` |
| IMP-03 | `pnpm typecheck`, server and web | `3a4c4fe40c` | env -i | all TypeScript | AC-007 | Pass | IMP-03-typecheck.log | `773 in 265 files (baseline 773 in 265 files)`; web `85 in 35 files` |
| IMP-04 | the `others` group, every layer but `web-probe` | `3a4c4fe40c` | env -i | architecture rules, test helpers, guard unit test, harnesses | AC-001 (unit part), AC-003 (cases) | Server Fail 1 of 182 (NAS-86); native input history does not load; rest Pass | IMP-04-others.log | `expected [ 'NAS-86' ]`; web `18 passed`, conversation order `85 passed`, scripts `# pass 116`, ts `4 passed` |
| IMP-05 | `pnpm -C autobyteus-server-ts test:integration` | `3a4c4fe40c` | env -i | every integration test with the marker setup | REQ-004, REQ-008 | Fail 1 of 691, the same with base's `vitest.config.ts` (FU-009) | IMP-05-integration.log | `1 failed \| 106 passed \| 21 skipped (128)`; `processAccount is not a function` |
| IMP-06 | AC-001: Grok answer removed from `installVendorSourceStub`, `agent-runtimes-graphql`, restored | `3a4c4fe40c` plus the removal | env -i | the guard in a real suite | AC-001 | Pass (fails as intended) | IMP-06-ac-001.log | `Requests to hosts this test file does not answer: GET https://x.ai/cli/unified/latest` |

The two failures in IMP-04 are not from this change: NAS-86 is unnamed on the base (FU-912-06; SD-03 ran it with base's config), and the diff adds or removes no `NAS-` ID; `test:native-input-history` imports a module that does not exist on `5167648835`.

Reused, not run again (the tree is the one they ran on, IMP-01):

| Result | By | Behavior / Criteria IDs | Where |
| --- | --- | --- | --- |
| Every e2e file without gates: no refused request, no new failure | Designer, on SD-01, `85b4d80282` | AC-002 | SD-03 |
| Server unit suite: 1,290 files pass; 5 fail, four of them the same on base and `tracked-imports` for files not yet in git (it passed on the commit, IMP-04) | Designer, on SD-01 | AC-007 | SD-03 |
| Gate classification, scripted-gate runs, vault users | Designer and reviewer, on SD-05 | AC-003, AC-005 | SD-04, design-review-report.md |
| Touched suites: 21 files passed, 6 skipped (148 tests passed, 89 skipped) | Reviewer, on SD-05 | AC-004, AC-006 | design-review-report.md, "Design Walk Verdict" |

- Base merged this round: `No`. `origin/personal` was still `5167648835` when I fetched after the checks.
- Not run, and why (left to API/E2E, gated, needs a live system):
  - every live suite;
  - `github-credential-proxy-runtime-shells` (test vault and real GitHub; typecheck only);
  - `grok-build-real-versions` (downloads real CLIs; only a comment changed);
  - `tests/e2e/others/native-video-node.mjs` (a node served to a phone or emulator by hand; nothing it uses changes in behavior);
  - AGY scripted-gate suites again (reused above), and the 13 tests of FU-008, which already fail on base.

## Frontend Rendered-Result Check (When Applicable)

Not Applicable: server test code only.

## Downstream Coverage Hints / Suggested Scenarios

- On an image host, start any e2e suite that reads runtime versions and confirm nothing is installed into its data folder.
- A stub answer removed in any other suite should fail that file and name the host.
- FU-008's gated suites are red before this change; compare with base before reading them as a regression.

## API / E2E / Executable Coverage Investigation And Execution Still Required

Yes. The checks above are implementation-scoped, and most of the e2e evidence is reused from design and review.
