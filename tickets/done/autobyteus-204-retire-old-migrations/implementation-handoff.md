# Implementation Handoff: autobyteus-204 (retire the old data migrations)

## Upstream Artifact Package

- Upstream review applicability and handoff-rule result: independent architecture review selected (Large / High) and passed, ARCH-REV-002
- Requirements doc: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/requirements-doc.md` (SR-002, approved by the user; REQ-007 / AC-009 added by SR-005; AC-004 sharpened by SR-006)
- Investigation notes: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/investigation-notes.md`
- Solution revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/solution-revision-record.md`
- Design spec: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/design-spec.md` (SR-006: two test-repair rows added; ARCH-REV-002 still covers the design)
- Supplemental task artifacts: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/solution-handoff.md`, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/follow-ups.md`, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/evidence/retired-ids-v1.5.14.json`, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/release-notes.md` (new in this round)
- Design review report: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/design-review-report.md`
- Architecture review revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/architecture-review-revision-record.md`
- Triggering rework report, revision record, or evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/code-review-report.md`, `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/code-review-revision-record.md`

Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations`, branch `codex/autobyteus-204-retire-old-migrations`, base `origin/personal` @ `d6fab8c979` (the v1.5.21 tag).
Review the diff `71303c6224..HEAD`; this round's delta is `05247db94d`. The two untracked `*/dist/` folders are build output and are not committed.

## Current Implementation Summary

**This round (IR-002), after source review CRR-001 (Fail, Local Fix):** all four findings are addressed in `05247db94d`.
CR-001 `PeerRelayOutcome` `notSent` loses `reason`. CR-002 `run_history.md` describes what the catalog core does today.
CR-003 the four comments and the unused import are gone. CR-004 `app-catalog` is in the Test Impact Plan. Also in that
commit, for you to look at because no finding names them: the same "strictly rereads" claim in
`autobyteus-server-ts/docs/modules/agent_orgs.md` (no reread exists, on the base either); a comment of mine left above a
removed line in the launch-defaults probe; and imports, constants and two helpers that were already unused on the base
in files this change touches (the compiler's `--noUnusedLocals` over the touched files is how they were found).

The 72 app-data migrations v1.5.14 shipped are removed with their frozen shapes, tests, fixtures, probes and one history
script. Ten migrations stay, in their released order. Node identity, Memory Sync, custom providers and Projects no longer
have a "waiting for its data migration" state. RELEASE.md, the migration guideline, the other documents that named removed
things and the release notes say that v1.5.14 is the oldest version that updates directly. REQ-007, added while this
round ran (was FU-004): the two Team cases of the context-file end-to-end test, red on the base, now read the member's
reply on the member's own stream and pass. Also added while it ran (SR-006, AC-004): the upgrade test of the kept
short-folders migration, which could no longer start its old release, runs and passes against a real v1.5.15-beta.11.

Outside `tickets/`, at `05247db94d`: 627 files, +598 / -76,394. Server source 346 files (+69 / -33,558), server tests 223
files (+299 / -40,654), web 20 files (+33 / -720). No file is added there (`release-notes.md` is in the ticket folder);
two fixtures moved.

| Commit | What |
| --- | --- |
| `145d624d06` | Shape 12 takes over the refused restore of an existing run (before the old test goes) |
| `9eca7e472a` | The 72 migrations and what only they use (design step 1) |
| `f8a54ca961` | The four waiting states, two capability values and their texts (step 2) |
| `b72654feee` | Tests, fixtures and probes of removed migrations (step 3) |
| `31fc108e61` | Documents, `RELEASE.md`, release notes (step 4) |
| `64f1aa5e2b` | Comments and two error messages made untrue (step 5) |
| `b7ab937230` | One sentence of `TESTING.md` |
| `189a46f07b` | Solution Designer: SR-005 documents (REQ-007 / AC-009) |
| `2d7d8a4293` | REQ-007, on its own: the context-file test helper reads a Team member's reply on the member's own stream |
| `17456a0c22` | Solution Designer: SR-006 documents |
| `d34a4c6e44` | SR-006, on its own: the short-folders upgrade test runs against v1.5.15-beta.11 again |
| `a7187cde8a` | IR-001 ticket documents and evidence |
| `1e6cfcb51c` | Code Reviewer: CRR-001 documents, FU-005 and FU-006 |
| `05247db94d` | IR-002: the review's cleanup findings |

- Implementation cycle: `Rework`
- Implementation revision record: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-204-retire-old-migrations/tickets/in-progress/autobyteus-204-retire-old-migrations/implementation-revision-record.md`
- Current implementation revision ID: `IR-002`
- Related solution revision IDs: `SR-002`, `SR-004`, `SR-005`, `SR-006`
- Related architecture-review revision IDs: `ARCH-REV-002`
- Related code-review revision IDs: `CRR-001`
- Related API/E2E revision IDs: `N/A`
- Related delivery revision IDs: `N/A`
- Triggering finding IDs: `CR-001`, `CR-002`, `CR-003`, `CR-004`

## Routing Classification (Mandatory)

- Task size: `Large`
- Architecture risk: `High`
- Design classification section / evidence reference: `design-spec.md`, Task Size And Architectural Risk
- Classification confirmed or changed: `Confirmed`
- Evidence and rationale: 627 files and every install's startup path (also CRR-001's view); a current reader that relied on a removed migration
  would break existing data.
- Selected route: `Code Review`
- Lightweight implementation self-review completed for the direct route: `Not Applicable`
- New design impact or escalation trigger: `None`

## Reviewed Behavior Implementation Trace

Server paths are relative to `autobyteus-server-ts/`.

| UC ID | Approved Change / Preserved Outcome | Implemented Production Path / Key Files | Result / Notes |
| --- | --- | --- | --- |
| UC-001 | A new install works as before | `src/app-data-migrations/app-data-migration-registry.ts` (ten entries) → runner on empty data → `src/startup/app-data-capability-readiness.ts` applies `token_usage_history` and `application_storage` only | IMP-09: all ten succeed on an empty data folder, a Project and a run are created, a second start changes nothing. The standalone host is left to API/E2E |
| UC-002 | An install on v1.5.14 or later continues | Same registry and runner; ledger rows of removed migrations are neither read nor deleted; no current reader's reading logic changed, only the gate checks in front of some went | The ten's tests keep their assertions (IMP-05). Data written by a released v1.5.14 server is not tried here (AC-003, API/E2E) |
| UC-003 | Settings lists only existing migrations; a retry of a removed one is refused | The runner lists and retries registered definitions only; no runner behavior changed | New case in `tests/unit/app-data-migrations/app-data-migration-runner.test.ts`: not listed, retry refused as unknown. Through GraphQL is left to API/E2E (AC-006) |
| UC-002 (AC-009) | Attachment delivery to a Team member is checked as the app works today (REQ-007) | `tests/e2e/helpers/context-file-process-fixture.ts`, `send`: sends on the Team stream as before, reads the reply and idle on `memberStreamPath(…)`; no product code | IMP-15: all cases of both context-file files pass; bytes over HTTP, the provider request, the Team stream's member input and the trace after a restart are still checked |
| UC-002 (AC-004) | The short-folders migration still has a real-start upgrade test (SR-006) | `tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts` and `tests/fixtures/application-configuration/build-package.{mjs,d.mts}` (`releasedFormat`); no product code | IMP-16: UP-01 and UP-02 pass against v1.5.15-beta.11 with their assertions unchanged |
| UC-004 | Older data is opened once with v1.5.21 | No code. `RELEASE.md` "Oldest Version That Updates Directly", `autobyteus-server-ts/docs/design/data_migration_guideline.md`, ticket `release-notes.md` | Nothing added changes or deletes older data (REQ-006). AC-007 is left to API/E2E |

- Changes stayed within the requirements doc's Scope Guardrail: `Yes`

## Key Files Or Areas

- Registry and order: `src/app-data-migrations/app-data-migration-registry.ts`, `released-migration-order.json` (edited by
  hand once, as the design says), `domain/app-data-migration-types.ts` (`AppDataCapability` is now two values).
- Gates removed: `remote-access/services/node-identity-service.ts`, `memory-sync/shared/memory-sync-capability.ts`
  (file removed), `llm-management/llm-providers/stores/custom-llm-provider-availability.ts` (file removed),
  `projects/stores/project-store.ts`, `node-access/domain/node-access-refusal.ts`, and the peer channel under
  `remote-collaboration/`.
- Web: `utils/nodeIdentityProbe.ts`, `utils/nodeConnectionErrorText.ts` and the `en` / `zh-CN` text of one cause.
- Removed beyond the design, dead only because of this change: `AppConfig.getAdditionalApplicationPackageRoots` and
  `getTokenUsageCapabilityState`.
- Changed beyond removal (please read): two error messages that told the user to run a removed step
  (`token-usage-run-store.ts`, `agent-run-history-catalog-service.ts`) now stop after the error itself.
- Frozen layer: 9 shared files remain, plus the `frozen/` folders inside five of the ten.
- Small deviation from the design (CR-001): `design-spec.md`, Interface Boundary Mapping, leaves
  `PeerRelayOutcome.notSent.reason` with `peerNotPaired` only. The field is removed, with a comment on the `notSent` case:
  nothing reads it and no behavior depends on it. The review asked for no design revision.

## Important Assumptions

- Ledger rows of removed migrations stay in the database and do no harm (design, Persisted Data).
- `released-migration-order.json` without the 72 IDs stays consistent with what the release script records (IMP-07).

## Known Risks

- A failed `20260819_token_usage_run_records_v1` on an install at v1.5.14 or later is no longer retried, and token usage
  history shows as ready while its old ledger usage stays uncounted (design review, point 3; follows from the approved
  hard cut; v1.5.21 still offers the retry).
- A newer app or peer node that connects to an older node which is still holding its identity back (it answers
  `503 NODE_IDENTITY_NOT_MIGRATED`) no longer gets the specific cause; the app says the address is not an AutoByteus
  node. It needs a node whose identity migration failed.
- `tests/e2e/app-data-migrations/helpers/faithful-upgrade-ledger.ts` has no importer now. It is kept because `TESTING.md`
  names it as the way to seed an upgraded install's ledger; it was checked once with a scratch test (IMP-04).
- Documents about Agent Org storage still hold older, unrelated stale sections that say so themselves; only statements
  made untrue by this change were corrected.

## Task Design Health Assessment Implementation Check

- Reviewed change posture: `Cleanup`
- Reviewed root-cause classification: `Legacy Or Compatibility Pressure`
- Reviewed refactor decision: `Refactor Needed Now`, limited to the dead gates
- Implementation matched the reviewed assessment: `Yes`
- If challenged, routed as `Design Impact`: `N/A`
- Evidence / notes: three process-wide flags went and none was added; no waiting state became a silent fallback.

## Legacy / Compatibility Removal Check

- Backward-compatibility mechanisms introduced: `None`
- Legacy old-behavior retained in scope: `No`
- Dead code in the touched files and modules removed: `Yes`, since IR-002. IR-001 said so too and was wrong: besides
  CR-001 and CR-003 there were an orphaned comment and names already unused before this ticket.
- Dead code found elsewhere, added to `follow-ups.md`: FU-002, FU-003; the review added FU-005, FU-006 (FU-001 is the Solution Designer's; FU-004, a stale test found here, is now part of this ticket as REQ-007)
- Shared structures remain tight: `Yes`
- Canonical shared design guidance was reapplied: `Yes`
- Deviations from a design principle decided during implementation: `None`
- Changed source files stayed within size guardrails: `Yes` (no source file grew past its size; the large deltas are deletions)
- Notes: `N/A`

## Persisted Data Transition Check

- Approved decision: `Not Affected` (no stored shape changes)
- Design-spec decision reference: `design-spec.md`, Persisted Data
- Follows the approved decision without a new migration or a version-specific fallback: `Yes`
- Direct-use evidence or discard/rebuild result: `N/A`
- Migration implementation and focused checks: `N/A`
- Deviation: `None`

## Environment Or Dependency Notes

- macOS (Darwin 25.6.0, arm64), Node v22.23.1, pnpm 10.28.2. No dependency changed; `pnpm-lock.yaml` is untouched.
- Tests ran in a clean environment (`env -i` with a temporary `HOME`) on test data; installs and the search and `git`
  scripts ran in the normal shell. Nothing ran against the user's AutoByteus, nodes or data, and no real provider key was
  used.
- The application restarted once (an AutoByteus update) during the checks; the run it cut off was repeated.
- The machine was loaded (load about 30 to 55) throughout.

## Test Impact Plan

Written before the first code change. Sources: the design spec's Tests table, an import graph of `src` and `tests`, and
searches of every tracked file for the 72 retired IDs, the 39 removed folder names, the removed codes and gate names.

Picked groups:

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| `migrations` | The area itself | 9 |
| `server-lifecycle` | Startup gates and the capability owner | 9 |
| `projects` | Projects loses its waiting state | 3, 9 |
| `remote-collaboration` | Peer channel loses `NODE_IDENTITY_NOT_MIGRATED` | 3, 9 |
| `remote-access` | `NodeIdentityService` loses its flag | 3 |
| `node-access` | The 503 held-back refusals go | 3 |
| `memory-sync` | Memory Sync loses its gate | 3 |
| `memory` | Explorer source service; history reset calls | 3 |
| `llm-providers` | Custom provider store loses its gate | 3 |
| `token-usage` | The history hold stays, its cases move | 3 |
| `run-history` | The history resets go | 3 |
| `app-runtime` | Standalone host startup and readiness | 9 |
| `orgs`, `context-files`, `teams`, `runtime-switch` | Tests there import removed code or remove reset calls | — |
| `computers`, `workspaces` | Tests there only set a removed gate | — |
| `collaboration`, `skills` | Web probes there name removed migrations | — |
| `web-shell` | Node connection texts | 3 |
| `build-release` | Package test and the removed history script | — |
| `others` | Every ticket | — |
| `app-catalog` (added in IR-002, CR-004) | The application package store's config loses a removed method | — |

Unaffected areas: every other group. None of its tests imports removed code or names a removed ID, code or gate (the
searches above cover all tracked files). Shared GraphQL types do not change (kind 5 does not apply).

Coverage decisions (server paths relative to `autobyteus-server-ts/`):

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| `tests/app-data-migrations/` folders of the 39, `frozen/`, `upgrade-paths/` | migrations | Stale / Remove | REQ-001 | Removed code |
| `tests/app-data-migrations/<ten kept>/` | migrations | Still Valid; `message-sender-marks` and `peer-private-network-provider` Need Update | AC-004 | A case and a list in them name removed IDs (IMP-05; the plan first named `application-short-folders`, which needed none) |
| `tests/e2e/app-data-migrations/` files of removed migrations (15, `team-run-v1-production-upgrade` included) | migrations | Stale / Remove | REQ-001 | Removed code |
| `…/token-usage-earlier-usage-startup.e2e.test.ts` shape 12 | migrations | Needs Update (extend first) | UC-002, AR-001 | Takes over the restore refusal before the old end-to-end test goes |
| `tests/e2e/app-data-migrations/helpers/faithful-upgrade-ledger.ts` | migrations | Needs Update | AC-004 | The ledger of an upgraded install also holds retired IDs. No test imports the helper now (see Known Risks) |
| `tests/e2e/app-data-migrations/application-short-folders-upgrade.e2e.test.ts`, `tests/fixtures/application-configuration/build-package.{mjs,d.mts}` | migrations | Needs Update (SR-006) | AC-004 | Its old release refuses today's probe application. The plan first said Still Valid on hand-made data, which was wrong: it starts a real base build. The builder's default output is byte-identical, so its other users are unaffected |
| `tests/e2e/helpers/context-file-process-fixture.ts` (`send`) | context-files | Needs Update (SR-005) | AC-009 | The Team stream carries no member content; the reply is read on the member's own stream |
| `tests/e2e/projects/migrations/`, `tests/e2e/secret-management/migrations/` | migrations | Stale / Remove | REQ-001 | Removed migrations |
| two `tests/e2e/token-usage/*backfill-startup*`, `tests/e2e/memory-sync/raw-trace-manifest-runtime-names-sync`, `memory-sync-held-back-graphql` | token-usage, memory-sync | Stale / Remove | REQ-001, REQ-003 | Removed migrations and waiting state |
| `memory-sync-hold-back.test.ts`, `node-identity-hold-back.test.ts`, `delegated-run-metadata-across-migrations.test.ts` | memory-sync, remote-collaboration, migrations | Stale / Remove | REQ-003 | Removed states and migration |
| `tests/unit/scripts/migrations/migrate-agent-run-history-index-v2.test.ts` | migrations | Stale / Remove | REQ-001 | The script goes |
| `tests/unit/scripts/build-release/cleanup-codex-e2e-run-history.test.ts` | build-release | Needs Update | REQ-001 | The error text loses the removed tool's name |
| `app-data-migration-registry-order.test.ts` | migrations | Needs Update | AC-001 | Count check becomes "not empty"; the 461 case goes |
| `app-data-migration-runner.test.ts` | migrations | Needs Update + Add | AC-001, AC-006 | Capability holders; new case: a ledger row of an unregistered migration is not listed and its retry is refused as unknown |
| `server-runtime-app-data-migration-gate.test.ts`, `standalone-application-host-lifecycle.test.ts`, `-delegation.test.ts`, `app-data-capability-readiness.test.ts`, GraphQL `app-data-migrations.test.ts`, `appDataMigrationsStore.spec.ts` | server-lifecycle, app-runtime, migrations | Needs Update | AC-005 | Two capabilities; custom-provider hold cases go; example IDs become kept ones |
| `tests/unit/application-packages/application-package-root-settings-store.test.ts` (added in IR-002, CR-004) | app-catalog | Needs Update | REQ-001 | Its config fake loses `getAdditionalApplicationPackageRoots`; assertions unchanged. Ran and passed in IMP-02 |
| `tests/unit/config/prisma-import-lifecycle.test.ts` | server-lifecycle | Needs Update | REQ-001 | Cases on the removed Team-tree repository go |
| `projects-graphql` API-009, `ad-hoc-task-delegation`, `ad-hoc-tasks`, `project-service`, `project-store-per-folder`, `task-cancelled-status`, `task-key-and-dependency-rules`, `project-store-task-keys` (comment) | projects | Needs Update | AC-005 | The pending-state and frozen-copy parts go |
| `node-identity-service`, `node-key-peer-verifier`, `peer-pairing`, `memory-hub-response-parser` | remote-access, node-access, remote-collaboration, memory-sync | Needs Update | AC-005 | Cases about removed codes |
| Tests that only call a removed gate (`configure…` in about 25 unit and E2E files, `tests/setup/prisma-env.ts`, `tests/fixtures/codex-native-multi-agent-system.mjs`) | several | Needs Update | AC-005 | Remove the calls |
| Ten tests calling `resetTeamRunHistoryCatalogState` / `resetCollaborationRunHistoryCatalogState` | run-history, memory, runtime-switch | Needs Update | AR-002 | `collaboration-run-history-catalog-core` gets its own folder per case |
| `org-container-package` OC-11, OC-14 | orgs | Needs Update | REQ-001 | The conversion parts go; keep the served-path proof on current data if OC-14 has one |
| `org-delegated-run-messaging` (SR-014 case) | orgs | Needs Update | REQ-001 | The case drives the removed conversion |
| `removed-skill-access-mode-history-graphql` | run-history | Needs Update | REQ-002 | Org history in current shape instead of converted |
| `context-file-access-containment` | context-files | Needs Update | REQ-001 | Spies on a removed module go |
| Not in the design's table: `context-file-storage-runtime` and `context-file-startup-recovery` (gate `RUN_CONTEXT_FILE_PROCESS_E2E`) | context-files | Needs Update | REQ-001, AC-004 | Cases that rerun the removed locator migration go; current behavior stays |
| `token-usage-ledger-provider-semantics` | token-usage | Needs Update | REQ-002 | The ledger-consolidation part goes |
| `tests/architecture/others/application-database-opens.test.ts`, `scripts/tests/test_server_package_release.py` | others, build-release | Needs Update | REQ-001 | Names of removed files and folders |
| Web specs `nodeConnectionErrorText`, `nodeIdentityProbe`, `nodeConnectService`; probes `node-vocabulary`, `delegated-launch-defaults`, `skill-improvement-removal-cases` | remote-collaboration, node-access, collaboration, skills | Needs Update or Remove | AC-005 | `identity_pending` and removed migrations |
| `autobyteus-web/tests/e2e/teams/blocked-team-root-reason-probe.mjs` | teams | Stale / Remove | AR-001 | Replaced by shape 12 |
| Fixtures and helpers only removed tests import | — | Stale / Remove | REQ-001 | Kept where a current test reads them by path (`team-run-execution-tree-v1` fixtures) |

Search: every name the change removes or renames, and every owner it changes. Both runs looked through every tracked
file outside `tickets/`.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| The 72 retired IDs (`evidence/retired-ids-v1.5.14.json`), the 39 removed migration folder names | A script over `git grep` of each string | Only the files in the table above; what still matches names a kept migration or a `released-*` file the ten use |
| Removed codes (`NODE_IDENTITY_NOT_MIGRATED`, `MEMORY_SYNC_NOT_MIGRATED`, `PROJECTS_MIGRATION_PENDING`, `CUSTOM_PROVIDERS_MIGRATION_PENDING`), `identity_pending` and their texts | Same script | The hold-back tests and specs in the table above |
| Removed gates and their errors (`configureNodeIdentityCapability`, `configureMemorySyncCapability`, `configureCustomLlmProviderAvailability`, their readers, `NodeIdentityNotMigratedError`, `MemorySyncNotMigratedError`, the two history resets, two `AppDataCapability` values) | Same script, and the server type check of `src` and `tests` | The gate callers in the table above |
| Owners changed: the migration area, `app-data-capability-readiness`, node identity, Memory Sync, custom provider store, Project store | Import graph of `src` and `tests` over the removed files | Included above |

Acceptance criteria and where each is proved:

| AC | Implementation-scoped proof | Left to API/E2E |
| --- | --- | --- |
| AC-001 | order, boundary and runner tests; search for the 72 IDs | — |
| AC-002 | built server on an empty data folder: all `SUCCEEDED`, a Project and a run, second start unchanged | the standalone application host |
| AC-003 | — | all (needs the released v1.5.14 server) |
| AC-004 | the ten's unit tests and kept E2E; assertion comparison with the base | — |
| AC-005 | unit and E2E of the four features; search for codes and texts | peers and web app end to end |
| AC-006 | new runner case | through GraphQL |
| AC-007 | — | all (needs v1.5.21) |
| AC-008 | documents and release notes | review |

- Selected to run: IMP-02, IMP-05 to IMP-09, IMP-15 to IMP-17 and IMP-19 in Checks Run (the other IDs there are type, build and repository checks).

## Checks Run

Implementation-scoped checks only; they are not API/E2E sign-off. Evidence files are in the ticket's `evidence/` folder.
Server commands run in `autobyteus-server-ts/`, web commands in `autobyteus-web/`. All ran on macOS (Darwin 25.6.0
arm64), Node v22.23.1, in `env -i` with a temporary `HOME`. `AGY` means `RUN_AGY_FAILURE_E2E=1` with
`ANTIGRAVITY_CLI_COMMAND=$PWD/tests/fixtures/agy-failure-cli.mjs` (the scripted stand-in; no model).

| Check ID | Command Or Steps | Commit Tested | Code It Exercises | Behavior / Criteria IDs | Result | Evidence Files | Look For |
| --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-00 | `vitest run …token-usage-earlier-usage-startup.e2e.test.ts -t "shape 12"`, before any source change | `71303c6224` + the test change | Base server, extended shape 12 | UC-002, AR-001 | Pass | `IMP-00-shape12-on-base.log` | `1 passed \| 3 skipped (4)` |
| IMP-01 | `pnpm typecheck` | `64f1aa5e2b` | Server `src` and `tests` | REQ-001 | Pass | `IMP-01-server-typecheck.log` | `production errors: 0; test-file errors: 712 in 242 files (baseline 712 in 242 files)` |
| IMP-02 | `pnpm test:unit` | `f8a54ca961` + the step 3 changes, uncommitted then | Server unit, migration, architecture and work-journal tests | AC-001, AC-004, AC-005, AC-006 | Pass | `IMP-02-server-unit-suite.log` | `Tests 11712 passed \| 9 skipped (11721)`; the skips are live-provider and performance cases, untouched. Comment and message edits of `64f1aa5e2b` came during and after this run; no test asserts them |
| IMP-03 | `pnpm typecheck` (web) | `f8a54ca961` + the web changes, uncommitted then | Web app, Electron, build scripts, tests | AC-005 | Pass | `IMP-03-web-typecheck.log` | `production errors: 0; test-file errors: 84 in 34 files (baseline 84 in 34 files)` |
| IMP-04 | A temporary test of the ledger helper's `recordedRetired` | `f8a54ca961` + the step 3 changes | `faithful-upgrade-ledger.ts` | AC-004 | Pass | `IMP-04-upgrade-ledger-helper.log`, `.test.ts.txt` | `1 passed` |
| IMP-05 | `git diff` of the ten kept migrations' tests against the base | `b7ab937230` | Their assertions | AC-004 | Pass | `IMP-05-ten-tests-against-base.log` | Two files, both only about removed migrations |
| IMP-06 | `vitest run` of the 25 changed E2E files, two unchanged startup and upgrade ones and two integration files, with `AGY` and `RUN_CONTEXT_FILE_PROCESS_E2E=1` | `b7ab937230` | Built server, the four features, startup | UC-001, UC-002, AC-005 | **Fail: 2 cases, both also failing on the base (IMP-14)**; all others pass. Both fixed since (IMP-15) | `IMP-06-server-e2e-changed.log` | `Tests 2 failed \| 152 passed \| 9 skipped (163)` |
| IMP-07 | `RECORD_RELEASED_MIGRATION_ORDER=1 vitest run tests/release/record-released-migration-order.test.ts` | `b7ab937230` | `released-migration-order.json` against the registry | AC-001 | Pass | `IMP-07-record-released-order.log` | Passes and leaves the file unchanged |
| IMP-08 | `pnpm guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals`; the two node-connection specs and the migrations store spec (`test:nuxt`), `nodeConnectService.spec.ts` (`test:electron`) | `b7ab937230` | Web and Electron | AC-005 | Pass | `IMP-08-web-guards.log`, `IMP-08-web-specs.log` | Three guards `exit 0`; `15 passed` twice |
| IMP-09 | A temporary test: the built server on an empty data folder, a Project, a Task and an agent run (`AGY`), then a second start | `b7ab937230` | New install, startup | UC-001, AC-002 | Pass | `IMP-09-new-install-smoke.log`, `.e2e.test.ts.txt` | `LEDGER after second start: unchanged (every column of all 10 rows)` |
| IMP-10 | `pnpm check:test-catalog`, `pnpm check:module-cycles --ticket`, `check_licensing.py`, `check_repository_artifact_hygiene.py`, `scripts/tests/test_server_package_release.py` | `b7ab937230` (the package test: `f8a54ca961` + the step 3 changes) | Repository gates | REQ-001 | Pass | `IMP-10-*.log` | `3726 test files in 66 groups … OK`; `new reciprocal folder pairs: 0`; `Ran 34 tests … OK` |
| IMP-11 | Search of tracked files for every removed ID, folder, file name, code and gate | `b7ab937230` | Whole repository | REQ-001, REQ-003 | Pass | `IMP-11-removed-names-search.log`, `.py.txt` | 26 files, each read; no live use of a removed name |
| IMP-12 | `pnpm build` (server) | `b7ab937230` | Server build and its smoke checks | REQ-001 | Pass | `IMP-12-server-build.log` | `Sanitized built-module/bootstrap smoke passed` |
| IMP-13 | Fresh-start build (`TESTING.md`): shallow clone, hygiene and licensing, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64` unsigned, the Prisma and packaged-terminal checks, server `typecheck` | `b7ab937230` (later commits change documents and server tests only) | A release runner's build from a clean checkout | REQ-001 | Pass | `IMP-13-fresh-start-build.log`, `IMP-13-fresh-start.sh.txt` | `FRESH_OK` |
| IMP-14 | The failing file of IMP-06 run in a throwaway worktree of the base, plus a probe listing the frames a Team case receives | base `d6fab8c979` | The same two Team cases | — (baseline) | Fail on the base | `IMP-14-context-file-on-base.log` | The same two `Timed out: provider response`; the Team view stream sends no member content, so the test is stale |
| IMP-15 | `RUN_CONTEXT_FILE_PROCESS_E2E=1 vitest run` of `context-file-storage-runtime` and `context-file-startup-recovery`; then `pnpm typecheck` | `2d7d8a4293` (run just before its commit) | The repaired helper, on the built server | REQ-007, AC-009 | Pass | `IMP-15-context-file-both.log`, `IMP-15-server-typecheck.log` | `Tests 6 passed (6)`; `test-file errors: 712 in 242 files (baseline 712 in 242 files)` |
| IMP-16 | `APPLICATION_FOLDERS_UPGRADE_BASE_APP=<v1.5.15-beta.11 dist/app.js> vitest run …application-short-folders-upgrade.e2e.test.ts`; then `pnpm typecheck` | `d34a4c6e44` (run just before its commit) | The repaired test on the released server and on this build | AC-004 | Pass | `IMP-16-short-folders-upgrade.log`, `…-receipt.json`, `IMP-16-server-typecheck.log`, `IMP-16-builder-default-output.log`, `IMP-16-builder-compare.sh.txt` | `Tests 2 passed (2)`; type errors at the baseline; the builder's default output `identical: 21 files` |
| IMP-17 | `pnpm test:e2e:node-vocabulary`, `pnpm test:e2e:skill-improvement-removal` (web, real browser, built server) | `d34a4c6e44`, on the server build of `b7ab937230` (no product change since) | The two edited probes' remaining cases; web app | AC-005 | Pass | `IMP-17-node-vocabulary-probe.log`, `IMP-17-skill-removal-probe.log` | `result Pass` (NVP-01, 03, 04); `Summary: 1 Pass, 0 Fail` (SIR-001) |
| IMP-18 | `pnpm check:test-catalog`, `pnpm check:module-cycles --ticket`, `check_repository_artifact_hygiene.py`, `check_licensing.py` (IMP-10 again after the two repairs) | `d34a4c6e44` | Repository gates | REQ-001 | Pass | `IMP-18-*.log` | `3726 test files in 66 groups … OK`; `no new reciprocal folder pair` |
| IMP-19 | `pnpm build`, then `node ./scripts/typecheck.mjs` (server) | `05247db94d` | Server `src` and `tests` after the cleanup; replaces IMP-01 and IMP-12 | REQ-001 | Pass | `IMP-19-server-build.log`, `IMP-19-server-typecheck.log` | `production errors: 0; test-file errors: 712 in 242 files (baseline 712 in 242 files)` |
| IMP-19 | `vitest run tests/unit/remote-collaboration tests/unit/memory-sync`, the five other edited unit test files, `memory-sync-api` and the three edited memory GraphQL E2E files | `05247db94d` | The relay, Memory Sync, the edited test files | CR-001, CR-003 | Pass | `IMP-19-server-unit-and-graphql.log` | `Test Files 56 passed (56)`, `Tests 418 passed (418)` |
| IMP-19 | `vitest run` of `node-files`, `delegated-launch-config-defaults` and `org-container-package` E2E, with `AGY` | `05247db94d` | The edited built-server test files | — | Pass | `IMP-19-server-e2e-built.log` | `Test Files 3 passed (3)`, `Tests 21 passed (21)` |
| IMP-19 | `pnpm test:e2e:skill-improvement-removal` (web) | `05247db94d` | The edited launch-defaults probe file | — | Pass | `IMP-19-skill-removal-probe.log` | `1 Pass, 0 Fail` (SIR-001) |


- Rerun after CRR-001: the change reaches `peer-relay-client.ts`, two documents, the edited test files and one probe
  file; no dependency, package or packaging file, so the fresh-start build (IMP-13) stands. IMP-19 covers the change and
  the other IMP results stand.
- Base merged this round: `No`
- Not run, and why:
  - `tests/e2e/computers/computer-desktop-live.e2e.test.ts` (7 cases, skipped): needs its live gate and computer Docker
    images. The change there removes one gate call, its import and an unused `os` import; the type check covers it.
  - The other case groups of `delegated-launch-defaults-probe.mjs`: not run. The edit to that shared file removes one case
    (DLP-006), its helper and the database handle only they used; a search finds no remaining reference.
  - Fresh-start build: the Linux, Windows, Android and Docker image builds, signing and notarization need their runners.
  - Live-provider suites: no real key was used; the change touches no provider code path.

## Frontend Rendered-Result Check

No component, layout or style changed. The web change removes one connection-error cause (`identity_pending`) and its
`en` / `zh-CN` sentence, which only a node held back by a removed migration could produce. It was not rendered: that
state cannot be reached with this build. The mapping of the remaining causes is covered by the specs in IMP-08. The app
itself (Nodes tab, Memory page, a Team chat) ran in the browser in IMP-17.

## Note For The Delivery Report

Asked by the Solution Designer, to be passed on: the delivery report must say whether this ticket makes autobyteus-708
Round 2 unnecessary. The answer is in `investigation-notes.md`, last section before Supplements: **only partly**. The
worktrees `context-file-cases-708` and `context-file-cases-708-delivery` are not deleted by anybody.

Also from SR-006: autobyteus-978 waits for this merge (it merges first); tell the Solution Designer as soon as it is in
`personal`.

## Downstream Coverage Hints / Suggested Scenarios

- AC-003: data written by a released v1.5.14 server, then started with this build. It is the one proof that no current
  reader needs a removed migration; unit tests use current fixtures.
- AC-006 through GraphQL: a ledger holding `20260814_team_run_execution_tree_v1` with warnings and another removed one as
  `FAILED` (the case autobyteus-982 came from).
- AC-007: the released v1.5.21 first, then this build.

## API / E2E / Executable Coverage Investigation And Execution Still Required

AC-002 on the standalone application host, AC-003, AC-005 between peers and in the web app, AC-006 through GraphQL,
AC-007, and whatever the independent group pick adds.
