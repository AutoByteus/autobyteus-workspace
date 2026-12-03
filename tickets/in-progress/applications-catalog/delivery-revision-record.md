# Delivery Revision Record

The latest docs sync report, handoff summary, and release/publication/deployment report remain authoritative. This record holds the delivery delta of each round.

## Revision Index

| Revision ID | Entry Point / Trigger | Prior Result | Current Result | Affected Canonical Artifacts |
| --- | --- | --- | --- | --- |
| DR-001 | Code reviewer handoff "autobyteus-46 ready for delivery" (CRR-006 Pass, API-REV-002 Pass, CRR-007 Pass) | N/A | `Blocked` (Local Fix for implementation: the base's new test-runtime API breaks the ticket's E2E harness) | this record; evidence `DEL-*`; docs draft (see below) |

## Revision Entries

### DR-001 — Base refresh integrated; the rerun plan found the E2E harness broken by the base

- Delivery round and trigger: round 1. The Code Reviewer sent the validated package: task size `Large`, architectural risk `High`, route `Reviewed` (source review CRR-006 `Pass`, API/E2E round 2 API-REV-002 `Pass` at 95.4%, test-code review CRR-007 `Pass`). Branch `autobyteus-46-applications-catalog`, worktree `/home/autobyteus/workspace/.codex/worktrees/applications-catalog`, base at bootstrap `5dd41fbd33`, code head `3c29decadd`, ticket head `4bb0e32f5f`.
- Triggering upstream report, verification, or evidence: `code-review-revision-record.md` CRR-007; `api-e2e-test-review-report.md`; `api-e2e-execution-coverage-report.md` (round 2).
- Prior authoritative result (`N/A` for `DR-001`): N/A
- Current authoritative result: `Blocked`. Nothing was pushed, merged into `personal`, released or cleaned up.
- Docs sync report: not written yet. Docs edits made so far (docs only; they stay valid whatever the fix is, and are re-checked when delivery resumes): see "Docs edits so far".
- Handoff summary: not written yet (written only on a checked, integrated state).
- Release/publication/deployment report: not written yet.

#### Integration

- Checkpoint commit first: `67655c637c` (the architecture reviewer's two uncommitted ticket documents, `architecture-review-revision-record.md` and `design-review-report.md`; committed before the merge, as my notes say).
- `git fetch origin personal`: `origin/personal` was at `d3205f3ec9` (242 commits ahead of the bootstrap base) and moved to `d05a365fff` during the merge. Merge method: merge (`git merge --no-ff origin/personal`), merge commit `e1434a8883`. First attempt failed with `fatal: stash failed` (two stat-only ` M` entries, cleared by `git update-index --refresh`; nothing merged); the retry merged.
- Conflicts: two, both documents, resolved in delivery: `DESIGN.md` rule 9 (the base's autobyteus-45 took the "third exception", the devkit's engine entry; the application listing contract is now the **fourth exception**; the base's text kept unchanged) and `GLOSSARY.md` (both Applications blocks kept). No source file conflicted. Numbered rules of `DESIGN.md` and `TESTING.md` have no duplicate numbers after the merge (the base's own order, 10 before 9, is its own).
- Product behavior decided by the conflict resolution: none (documents only).

#### Rerun plan (TESTING.md, "Rerun by impact", after a base refresh)

- Merge commit: `e1434a8883`. Validated before it: ticket head `67655c637c` (code `3c29decadd`, API/E2E `Pass` at `e389447f84`).
- Sets (non-ticket paths; `/tmp` lists in the evidence script's header): **own** = `git diff --name-only 5dd41fbd33 67655c637c -- . ':!tickets'` (129 files); **incoming** = `git diff --name-only 67655c637c e1434a8883 -- . ':!tickets'` (412 files); **both** = `autobyteus-server-ts/docs/modules/applications.md`, `autobyteus-web/docs/settings.md`, `autobyteus-web/package.json` (the ticket added one script line, the base bumped the version to 1.5.15-beta.8), `DESIGN.md`, `docs/custom-application-development.md`, `GLOSSARY.md`, `TESTING.md`; the conflict-resolved files are `DESIGN.md` and `GLOSSARY.md`. No test reads these documents.
- Step 5 triggers (the incoming change alters how a layer runs): `autobyteus-server-ts/tests/setup/*` (prisma env, global setup, test config, test-environment isolation) and `tests/e2e/helpers/*` changed, so all of the ticket's own server tests in the unit, integration and E2E layers were planned. `pnpm-lock.yaml` changed only the devkit importer (adds `semver`, drops the `autobyteus-server-ts` link): no dependency version of the server or web changed, so it does not trigger step 5 for them.
- What the incoming change reaches of the ticket's cases (step 3): the whole server (`src/config/app-config.ts`, `server-settings-service.ts`: every built-node E2E); `test-support/live-e2e/test-runtime-bootstrap.mjs` (the E2E harness, see the failure); `autobyteus-web/electron/*` (embedded server environment, node connect and removal: DSK-01, DSK-02); the devkit's commands, engine and starter template (the real devkit output of REL-01).
- Commands and results (one log per step: `evidence/DEL-NN-*.log`, each with its command, commit and date; script `evidence/DEL-00-rerun-plan-script.sh`):

| Step | Check | Result |
| --- | --- | --- |
| 01 | `pnpm install --frozen-lockfile` | pass |
| 02 | `pnpm -C autobyteus-server-ts typecheck` | **FAIL**: production 0 errors; test files 968 in 297 files (baseline 965 in 296): 3 new errors, all in `tests/e2e/applications/helpers/listing-harness.ts` |
| 03 | `pnpm -C autobyteus-web typecheck` | pass: production 0; test files 85 in 35 (baseline 85 in 35) |
| 04, 05, 06 | `pnpm check:contract-dist`; `pnpm -C autobyteus-web codegen:check`; the three web guards | pass, pass, pass |
| 07, 08 | `pnpm -C autobyteus-server-ts build`; `test:integration:prepare` | pass |
| 09 | server unit, the folders the ticket changed (`tests/unit/{api,application-bundles,application-packages,compositions,distribution,extensions,node-access,personal-settings}`) | 547 pass, 4 fail: `tests/unit/api/rest/user-file-routes.test.ts` F9, F11, F13, F14 ("same-size, same-mtime rewrite gets a new ETag"): the root-container failure of FU-004, identical on the base (`5dd41fbd33`), not this change |
| 10 | `tests/architecture` (`--testTimeout=60000`) | 14 files, 73 tests pass |
| 11 | own integration files (3) plus the incoming `standalone-package-portable-defaults` | 4 files, 21 tests pass |
| 12, 13, 14 | built-node E2E: `application-listing`, `application-listing-lifecycle`, `extensions/extension-signed-catalog` | **FAIL, all three, before any test ran**: `TypeError: resolveTestDatabaseLocation is not a function` at `listing-harness.ts:236` (9 tests skipped in the first file; the same import is shared by the other two) |
| 15, 16 | incoming `application-configuration.e2e` and `application-page-isolation.e2e` (they install packages) | 12 and 8 tests pass |
| 17 | own web specs (`components/applications`, `components/settings`, the stores, `pages/settings`, `services/applications`, `types`, `utils/ownerRefusal`, `localization/messages`) | 99 files, 618 tests pass |
| 18 | `scripts/__tests__/mobileBuildChecks.spec.ts` | 8 tests pass |
| 19 | browser probe `pnpm -C autobyteus-web test:e2e:application-listing` | `Pass`, 13 checks, evidence `DEL-19-browser-probe/` (the probe still writes `DATABASE_URL` and `DB_TYPE`, which the node no longer reads: see below) |
| — | Secret Gate `scripts/check_secrets.sh origin/personal..HEAD` (gitleaks 8.30.1 at `~/.local/bin`), 62 commits | PASS, `DEL-20-secret-gate-ticket-range.log` (to be run again on the merged state before the push) |

- Not run, because the harness break blocks them or they need the fix first: REL-01 (the ticket's release emulation) and the desktop cases DSK-01 and DSK-02 on a fresh-start build of the merged state (the incoming Electron and devkit changes reach them); `MUT-01` (it drives API-46-10 and API-46-13 through the same harness).
- Everything not listed stands with its recorded commit: the server unit specs of the other folders, all web results above, the lifecycle and journey cases' own assertions (unchanged, never reached the node), the round 1 and 2 evidence.

#### Why it is blocked

Commit `1b7be45124` (autobyteus-623 SR-004, "a server's data folder is the single source of its database, memory and logs") and `ec52666872` changed the shared test runtime in `test-support/live-e2e/test-runtime-bootstrap.mjs` (typings in `test-runtime-bootstrap.d.mts`): `resolveTestDatabaseLocation(databaseUrl)` and the `databaseUrlOverride` option are removed (a built test server's database is always `<runtimeRoot>/db/test.db`, read through the new `testRuntimeDatabase(runtimeRoot)`), `removeOwnedTestRuntime(runtimeRoot, database)` takes only the runtime root, and `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_MEMORY_DIR` and `AUTOBYTEUS_LOG_DIR` are no longer node inputs (old lines leave a data folder's `.env` at startup). The ticket's shared E2E harness was written against the old API. This is a Local Fix in test code and ticket probes; no source file of the ticket changes. The base's own `application-configuration.e2e.test.ts` shows the new pattern.

Files that use the removed API (found by search, not only by the typecheck):

1. `autobyteus-server-ts/tests/e2e/applications/helpers/listing-harness.ts`: import lines 22 and 24; the `owned` type at line 220; `Studio.start` line 236 (`resolveTestDatabaseLocation(...)`); `Studio.spawn` line 245 (`databaseUrlOverride`); `disposeHarness` line 361 (`removeOwnedTestRuntime(root, database)`); the harness reads `runtime.database.databasePath` at line 342 (the vault rows). Used by the three E2E files above.
2. `autobyteus-web/tests/e2e/application-listing-probe.mjs` lines 160 and 170: the probe's node gets `DATABASE_URL`/`DB_TYPE` in its environment and in the data folder's `.env`. The probe passes on the merged state (they are ignored and stripped), but they are dead settings that a reader will take for inputs.
3. Ticket-owned probes `probes/api-release-emulation.mjs` (lines 55, 178, 181, 246; REL-01) and `probes/api-second-node.mjs` (lines 34, 69, 72, 95; DSK-02): not product tests, but the evidence rerun of REL-01 and DSK-02 needs them.

#### Docs edits so far (docs only)

Committed in the docs draft commit that follows this record: `DESIGN.md` and `GLOSSARY.md` (merge resolution, above); `docs/custom-application-development.md` and the Glossary/Design entries (DOC-01: a released package file holds one `applications/<id>/` folder and may also hold plain files at its root, such as the devkit's `README.md`; design C-2); `autobyteus-server-ts/docs/modules/application_listing.md` ("fourth exception"); `RELEASE.md` (a new "Applications listing check" before every beta and stable tag, and a new "AutoByteus applications listing" section in the Workflow Reference). The `RELEASE.md` sentence "The first release … was run on 2026-12-03" is written ahead of the fact and is corrected when the listing release has run (OA-002). These are re-checked against the final code when delivery resumes.

#### Open items carried (not blockers of this round)

- OA-002: the first listing release (Ryan's word, `requirements-doc.md` Owner actions and `solution-revision-record.md`, note 2026-12-03). Delivery runs "Release the listing" after the merge to `personal`, then `api-post-release-check.mjs --expect-entries 0` (must print `status: verified entries: 0` and `PASS`). The AutoByteus app release (beta) is not requested: no release of the app unless the user asks; one is available.
- Secret Gate: PASS on this machine (gitleaks 8.30.1); the two `.gitleaks.toml` allowlists were reviewed in CRR-003.
- FU-004, FU-005, FU-006, FU-007: the Solution Designer sends them on; FU-004's four `user-file-routes` failures reappeared in step 09 as expected.
- `origin/personal` moves every few minutes: the base is refreshed once more when delivery resumes, and only the newly integrated commits are replanned.

- Integration and post-integration verification: merge integrated; post-integration checks as the table; one failure (Local Fix), see above.
- Verification (evidence judgement or user check) and finalization state: not started (not done before the integrated state is checked). Finalization not started. No push, no merge, no tag, no release, no cleanup.
- Terminal return to the Solution Designer: `Not yet eligible`
- Terminal return message/reference: none
- Why this baseline or delivery revision was recorded: the first delivery round ended at a failed post-integration check that is a Local Fix owned by implementation.
- Next recipient/action: `/implementation_engineer`: adapt the files above to the base's test-runtime API (no source change), run the E2E files on a rebuilt `dist/`, then the usual route for a test-code-only change; API/E2E reruns REL-01, DSK-01, DSK-02 and MUT-01 for the merged state; delivery resumes.
- Remaining blockers, rollback concerns, or untested scope: as above. Untested here and in all earlier rounds: macOS, Windows, x64, Docker, the native file dialog; two host-limited steps of the fresh-start release job; the real signed listing until OA-002.
