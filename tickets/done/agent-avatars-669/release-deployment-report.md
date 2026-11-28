# Delivery / Release / Deployment Report — autobyteus-669 (agent-avatars-669)

Delivery ran in three rounds. DR-001 asked API/E2E for a fresh-start build (a gap in the proof of a build-input change); DR-002 resumed on its evidence and was `Blocked` on one failing existing test that the change caused (a Local Fix, sent to implementation); DR-003 verified the fix and finalized. This report is the DR-003 report.

## Release / Publication / Deployment Scope

Finalize the verified ticket on `origin/personal`, without a release. The code reviewer's handoff reads "docs sync, finalization and release per RELEASE.md"; no document of the ticket and no message from the user or the Solution Designer asks for a release, and `RELEASE.md` makes none the default, so none was made. A release is available: `release-notes.md` holds the user-facing notes. **A release from this base needs FU-001 fixed first** (Release Decision below).

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, read from the branch (`origin/personal` `ea787a37b1`; the ticket never changed it). Not created by this delivery.
- Deviations from the guide and why: `None`. The branch was already current with the base, so the guide asks for no rerun; delivery reran both typechecks, the contract packages' suites, both whole unit suites, the whole server integration suite, the ticket's own probes and the rebuilds, and ran the demo build, because the ticket changes two contract packages' tracked `src/` and `dist/`, the generated GraphQL types, every avatar renderer and the run-tree contract, and is Large / High.
- Proposed guide fixes, and whether the user agreed: `None`.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-003`
- Notes: `docs-sync-report.md` is current.

## Delivery Round History

- **DR-001 (evidence requested).** The ticket changes build inputs named in TESTING.md "Fresh-start build" (`autobyteus-collaboration-stream-contracts` `src/` and `dist/`, `autobyteus-team-stream-contracts` `dist/`, `autobyteus-web/generated/graphql.ts`), and no fresh-start build existed (implementation ran `check:contract-dist` and a worktree build; API/E2E's installed app was a worktree build on round 1's code). Delivery asked API/E2E for the fresh-start build of the final head and the installed-window case E-001 on its app. API-REV-003 (96 %): `pnpm install --frozen-lockfile` and `build:electron:mac -- --arm64` from a fresh clone exit 0 (guards, literal audit, typecheck production 0 and tests at baseline), the Prisma and terminal-runtime verify steps exit 0, no tracked file changed by the build, the packaged server holds IR-002's check, and E-001 on that app shows 26 pictures all from `http://127.0.0.1:<port>/rest/definition-avatars/…`.
- **DR-002 (`Blocked`).** Delivery's reruns found one failure in the whole server integration suite: `org-container-stored.integration.test.ts` F-1 expected the run-tree member entries exactly as `{ address, agentRunId[, leaving] }`, and the ticket (design S-4) adds `definitionId` to them. Neither implementation (unit and web suites) nor API/E2E (unit and e2e suites) had run `test:integration`. `Local Fix` to implementation.
- **DR-003.** IR-003 (`893fd31d9c`, test only) rewrote the case to S-4's member shape; CRR-005 `Pass`. Delivery reran the server typecheck and the whole integration suite, ran the demo build, finished the docs and finalized.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` `ea787a37b1`
- Latest tracked remote base reference checked: `origin/personal` `ea787a37b1` (`git fetch origin personal`, 2026-11-28, at the start of each round and again before the final merge)
- Base advanced since bootstrap or previous refresh: `No` (`git merge-base HEAD origin/personal` is `ea787a37b1`)
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Completed` (`53db7709af`): the Architecture Reviewer's `design-review-report.md` and `architecture-review-revision-record.md` were untracked in the ticket folder
- Integration method: `Already current`
- Integration result: `Completed`
- Post-integration executable checks rerun: `Yes` (commands and results below; evidence in `evidence/delivery/`)

| Check | Command | Result |
| --- | --- | --- |
| `DEL-01` server typecheck | `pnpm -C autobyteus-server-ts typecheck` | `production errors: 0; test-file errors: 972 in 299 files (baseline 972 in 299 files)`, `PASS` (again after IR-003, `DEL-09`) |
| `DEL-01` web typecheck | `pnpm -C autobyteus-web typecheck` | `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `PASS` |
| `DEL-02` contract `dist/` | `pnpm check:contract-dist` | `PASS`; no change in the tree after it |
| `DEL-02` the three contract packages' own suites | `pnpm -C <package> test` | `# pass 24 / # fail 0` (agent-presentation), `# pass 40 / # fail 0` (collaboration-stream), `# pass 14 / # fail 0` (team-stream) |
| `DEL-03` demo operation coverage (source) | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/mobileBuildChecks.spec.ts` | `1 failed \| 7 passed`: `unanswered: ["SetUsageLimitSwitchEnabled"]` (autobyteus-646, the base; FU-001), `stale: []`, `unexplained: []` |
| `DEL-04` whole server unit suite | `pnpm -C autobyteus-server-ts test:unit` | `Test Files 1117 passed \| 5 skipped (1122)`, `Tests 9309 passed \| 9 skipped (9318)` (API/E2E's API-022: the same) |
| `DEL-04` whole web suite | `NUXT_TEST=true pnpm -C autobyteus-web test:nuxt --run` | `Test Files 2 failed \| 819 passed (821)`, `Tests 2 failed \| 6399 passed`: the same two base failures as API/E2E's API-002: the demo coverage above and the fixed-px font audit at `NodeRow.vue:39` (autobyteus-541's FU-001) |
| `DEL-BLOCK` / `DEL-09` whole server integration suite | `test:integration:prepare`; `test:integration` | DR-002: `1 failed \| 92 passed`, `533 passed` (the F-1 case above). **DR-003 after IR-003: `Test Files 93 passed \| 21 skipped (114)`, `Tests 534 passed \| 71 skipped (605)`** |
| `DEL-05` server e2e `agent-definitions` folder | `vitest run tests/e2e/agent-definitions` | `Test Files 8 passed \| 1 skipped (9)`, `Tests 37 passed \| 14 skipped` (the ticket's GitHub import and update spec among them) |
| `DEL-05` rebuilds | `pnpm -C autobyteus-server-ts build`; `pnpm -C autobyteus-web build:mobile-web` | `exit 0` each |
| `DEL-06` the ticket's rendered probe | `node autobyteus-web/tests/e2e/definition-avatars-probe.mjs --output-dir <dir>` | `10 passed, 0 failed` (A-001 to A-003, D-001 to D-003, P-001 to P-003, R-001) |
| `DEL-07` the phone's peer-row case | `pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-121` | `Pass`; a peer's row shows the fallback on phone and desktop |
| `DEL-08` the demo build | `pnpm -C autobyteus-web build:mobile-web --demo` | **exit 1**: `compiled but neither answered nor listed as unreachable: SetUsageLimitSwitchEnabled` (FU-001; not this ticket's). Output removed |
| Fresh-start build (TESTING.md; build inputs matched) | API/E2E's API-023 (see Delivery Round History) | `Pass` (read by delivery; `evidence/api-e2e/API-023-fresh-start/`) |
| Secret Gate | `scripts/check_secrets.sh origin/personal..HEAD` | `PASS` before the first push; repeated on the merged state in the Finalization Record |

- Post-integration verification result: `Passed` (the web suite's two failures and the demo build's failure are the base's: FU-001 and autobyteus-541's FU-001)
- No-rerun rationale: the base had not moved. Not rerun by delivery after IR-003: the DR-002 checks above other than the typecheck and the integration suite, because IR-003 is one test-file edit and the product code equals `da2500e220`.
- Delivery edits started only after integrated state was current: `Yes` (it was current at the start)
- Handoff state current with latest tracked remote base: `Yes` at `ea787a37b1`; checked again before the final merge (Repository Finalization).
- Blocker (if applicable): None

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (API-REV-003: Acceptance-Criteria Proof, 96 % final confidence, no category below 90 %, every critical criterion `Proven`), the evidence files its Cases table names (opened below), `code-review-report.md` (CRR-001 to CRR-003), `api-e2e-test-review-report.md` (CRR-004, CRR-005), and the integrated-state reruns above.
- What was mocked or not tested: synthetic pictures only (a one-colour 96×96 PNG with one block letter), no realistic person; the node behind the probe is a worktree build with a scripted agent runtime; GitHub is a fake GitHub; the phone is headless Chrome at 390×844 on the production bundle, not a device or an app; the packaged window ran on macOS arm64 only (signing, notarization, macOS x64, Windows, Linux and the server Docker image need the release runners); the peer case uses a paired probe node pair, and the 403 is proven in the route's unit spec because the probe's loopback requests carry the owner credential.
- Accepted unverified risk (`DEC-*`): none. DEC-001 to DEC-007 are design decisions with no untested part.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (a package picture, from a local folder and a GitHub import and update, for agent, team and org; a replaced picture gives a new version and shows) | API-004 (AV-01, AV-02), API-005, API-006, API-019 to API-021, API-024; `API-023-fresh-start/definition-avatars-probe-fresh-app.json`; delivery's probe run | PNG, WebP and JPEG addresses `?v=<12 hex>` with the exact bytes and types; the same-size, same-whole-second replace (F-1) now gives a new version: AV-02 pinned 10 of 10, and rendered R-001 `?v=6978db30d5b2` → `?v=665fd6c71713` on the open desktop and phone, failing on IR-001's cache (`"after": null`), so the case tells the fix apart; the packaged app's own bundled server serves Hub Manager at `?v=665fd6c71713`; delivery's run of the probe: R-001 `Pass` | Proven |
| AC-002 (an invalid picture is ignored with one log line; the definition loads; the fallback shows) | API-001, API-004; the route and reader unit specs in delivery's whole server unit run | a 2 MiB PNG and a text file named `avatar.png` or `avatar.jpg`: one log line each, the definition loads; two candidates and a text `avatar.webp`: the reader's unit spec | Proven |
| AC-003 (the order; upload, reset, remove; the user's own definition) | API-007, API-011, API-012; delivery's probe run (D-002, D-003) | upload then save shows the user's picture; a description-only save keeps it; Remove then save gives `null` and the package's picture shows, captioned "From the package", with no Remove; the package's own address saved as the user's picture clears it (nothing personal is stored) | Proven |
| AC-004 (every listed surface shows the picture in its slot; ten copies show one; a peer row shows the fallback) | API-008 to API-010, API-015, MSP-121; the phone and installed screenshots (delivery opened `phone-390x844-run-list.png` and `API-023-fresh-start/installed-1440x900-workspaces-tree.png`); delivery's probe and MSP-121 runs | desktop 1440×900: catalogs, team detail, Workspaces tree, conversation, Runs view and editors, 20 copies from one source; phone 390×844: 25 rows all pictured, 20 copies of the "crew" team showing the one picture (the screenshot shows six of them); the installed `file://` window: 26 pictures, every source `http://127.0.0.1:<port>/rest/definition-avatars/…`, none `file:///rest/…`; a peer's run row `fallback` with its chip, phone and desktop | Proven |
| AC-005 (the phone sends `Authorization`, no key in the address; a peer gets 403; 20 rows make one fetch) | API-009, API-016; the route's unit spec in delivery's whole server unit run | phone: `distinctObjectUrls: 3`, one fetch per address (hub 1, writer 1, crew 1) for 20 rows, `"authorization": "Bearer <phone credential>"` and no key in any address; `definition-avatars.test.ts` "refuses a peer node's credential (403) and a request without one (401)" | Proven |
| AC-006 (the personal setting and its reset behave as before; no row's structure changes) | API-001, API-002, API-011, API-012; the whole suites | saving other fields keeps the user's picture; the whole server unit and web suites pass apart from the base's failures | Proven |
| AC-007 (the docs state the convention and the order) | API-017; delivery's docs sync | the four names, 1 MiB, signature, one candidate, `DEFINITION_AVATAR_IGNORED`, the route and its access, `avatarUrl` and `userAvatarUrl`, the order and the fallback; delivery corrected the cache identity and added the route's access and the phone's rows | Proven |

- More evidence requested (from whom, what, result): DR-001's request to API/E2E (the fresh-start build and E-001 on its app): done, `Pass` (API-REV-003). DR-002's Local Fix to implementation: done (IR-003, CRR-005 `Pass`).
- User check needed: `No`
- User check reference, when needed: `N/A`
- Re-verification after later re-integration: see Repository Finalization.

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default (no release was asked for in the handoff or the ticket). A release is available.
- **For whoever releases: FU-001 first.** The iOS release job's "Build the bundled demo" step (`autobyteus-ios/scripts/prepare-demo-web.sh --build`, `release-ios.yml` lines 168 and 467) runs the demo build, which fails on `SetUsageLimitSwitchEnabled` (autobyteus-646, on this base, not in `v1.5.15-beta.3`). Delivery ran the demo build and saw exit 1 (`DEL-08`). Answer the operation in the demo or list it in `unreachable-operations.json` before a release or a build-only iOS run from this base. It is not this ticket's change: the ticket's own operations are answered.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `autobyteus-server-ts/docs/modules/agent_packages.md` (the cache identity), `features/remote_access.md` (the route's access), `modules/agent_team_definition.md` and `agent_orgs.md` (a null `avatarUrl`), `autobyteus-web/docs/agent_execution_architecture.md` (the team glyph is the fallback), `remote_access.md` (the phone's rows), `agent_management.md` (a failed read); kept from the ticket: `agent_definition.md`, `agent_package_definitions.md`, `personal_settings.md`, `agent_teams.md`, `agent_orgs.md`, `docs/design-cases.md` (case 34)
- No-impact rationale (if applicable): n/a

## Ticket State Transition

- Ticket moved to `tickets/done/agent-avatars-669`: `Yes` (before the first push of the final commit)
- Archived ticket path: `tickets/done/agent-avatars-669`

## Version / Tag / Release Commit

None (no release).

## Repository Finalization

- Bootstrap context source: the Solution Designer's bootstrap (worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669`, branch `codex/agent-avatars-669`, base `origin/personal`) and `RELEASE.md` "Finalization Target".
- Ticket branch: `codex/agent-avatars-669` (delivery pushes with the explicit refspec; the remote copy was at implementation's `fd7cf43cea`).
- Finalization target remote / branch: `origin` / `personal`, `--no-ff` merge from a `finalize/agent-avatars-669` branch (RELEASE.md).
- The outcome (commits, push, the user's checkout, cleanup) is in the "Finalization Record" at the end of this report, written after the push.

## Release / Publication / Deployment

- Applicable: `No`
- Method: `None` (no release was asked for)
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` for this finalization; `release-notes.md` is archived with the ticket for the next release (no `## What you need to do`).

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (no stored field, no migration: the picture is read with the definition and never copied; the personal setting keeps its shape; `RunTreeRowDto.definitionId` is an optional contract field, DESIGN.md rule 9)
- Delivery action required: `None`
- Result and evidence: a node of an earlier release sends no `definitionId`, so the rows of its runs show the fallback (graceful: the field is optional).

## Verification Checks

See "Initial Delivery Integration Refresh" and "Verification" above.

## Rollback Criteria

Revert the finalization merge on `personal`. Nothing persisted changes shape: definitions return to their configured picture only, rows to their earlier renderers. The contract change is one optional field with its `dist/` regenerated, which a revert restores with it.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes` (Finalization Record below)
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: run after the record commit's push (Finalization Record, last two bullets); its result is in the terminal message
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: by `send_message_to` after the record commit's push and the cleanup
- Terminal message/reference: the `send_message_to` message to the Solution Designer, address from `get_handoff_rules`

## Finalization Record

Written after the push of the merge, the way earlier tickets recorded theirs.

- Ticket branch `codex/agent-avatars-669`: committed (tip `ebb4e57587`) and pushed to `origin` with the explicit refspec `HEAD:refs/heads/codex/agent-avatars-669` (`fd7cf43cea..ebb4e57587`; the remote copy was at implementation's `fd7cf43cea`, and API/E2E's, the code reviewer's and delivery's earlier local commits went up with this push). Secret Gate on `origin/personal..HEAD` before the push: `PASS`, 25 commits.
- Target refreshed before the merge: `git fetch origin personal` showed `ea787a37b1`, which the ticket branch already contained (the base never moved); no re-integration and no re-verification were needed.
- Merge: on `finalize/agent-avatars-669` (from `origin/personal` `ea787a37b1`), `git merge --no-ff codex/agent-avatars-669` = `54208c82c4` (parents `ea787a37b1` and `ebb4e57587`; the merged tree equals the ticket branch's tree, `20f89f4216`). Secret Gate on the merged state: `PASS`, 26 commits. Hygiene check (`scripts/check_repository_artifact_hygiene.py`) on the archived tree: passed (106 708 tracked files).
- Push: `git push origin HEAD:personal` `ea787a37b1..54208c82c4`; `origin/personal` = `54208c82c4` afterwards.
- Release: none (no tag, no version bump, no pipeline).
- This record: committed on `finalize/agent-avatars-669` and pushed to `origin/personal` as the commit that follows `54208c82c4`.
- The user's checkout (`/Users/normy/autobyteus_org/autobyteus-workspace-superrepo`, on `personal`): `git fetch`, then `git merge --ff-only origin/personal` after this record's push, only if it is on `personal` with no local commits and git accepts it; nothing is stashed, reset or checked out there. The result (commit, or why not) is in the terminal message.
- Cleanup, after this record's push: `git worktree remove --force /Users/normy/autobyteus_org/autobyteus-worktrees/agent-avatars-669` (only git-ignored and untracked build output remains), `git worktree prune`, delete the local branches `finalize/agent-avatars-669` and `codex/agent-avatars-669`, and delete delivery's own `/tmp/del669` and `/tmp/del669b` and `/tmp/del669-*.txt`. Remote branch: `Not required` (the repository keeps pushed `codex/*` branches). API/E2E keeps `/tmp/api669` (including the fresh clone `/tmp/api669/fresh`) until the Solution Designer asks. The result is in the terminal message.
