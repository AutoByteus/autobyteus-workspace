# Delivery / Release / Deployment Report — application-configuration-follow-ups (autobyteus-39), Round A

## Release / Publication / Deployment Scope

- Ticket `application-configuration-follow-ups` (Project Task `autobyteus-39`), **Round A**: REQ-001…REQ-007, AC-001…AC-008 (isolate application pages from the node). `task_size: Medium`, `architectural_risk: High`, route `Reviewed`.
- Scope of this delivery: latest-base integration, docs sync, verification from the evidence, finalization of Round A onto `origin/personal`, bringing the user's checkout up to date, cleanup. **No release.** The ticket is not archived: Rounds B and C are open.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` at the repository root, read from `origin/personal` @ `ccf47662c3` (it carries the autobyteus-661 rules). The ticket did not change it.
- Deviations from the guide and why: `None`. Two choices are not in the guide and are stated here: the ticket folder stays in `tickets/in-progress/` and its worktree and local branch are kept (see Ticket State Transition and Post-Finalization Cleanup); delivery's own documents reach `personal` in two commits (the ticket branch carries them up to the merge, a record commit on the `finalize/` branch carries the finalization facts), as for `application-configuration-vault`.
- Proposed guide fixes, and whether the user agreed: `None`. The one guide step this delivery had to take, a narrow `.gitleaks.toml` entry for a confirmed false positive, is the guide's own prescription (Secret Gate, False positives).

## Handoff Summary

- Handoff summary artifact: `tickets/in-progress/application-configuration-follow-ups/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `tickets/in-progress/application-configuration-follow-ups/delivery-revision-record.md`
- Current delivery revision ID: `DR-001`
- Notes: written after the integration refresh and the checks below.

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `a337db18e7`
- Latest tracked remote base reference checked: `origin/personal` @ `ccf47662c3` (fetched at the start; fetched again before the ticket-branch push, before the merge and before the push to `personal`: unchanged each time)
- Base advanced since bootstrap or previous refresh: `Yes`, 150 commits (autobyteus-661 private network, followups-685 Rounds C, D1, D2, conversation-order-688 Part A, a beta version bump)
- New base commits integrated into the ticket branch: `Yes`, merge `84e2ff83e2`
- Local checkpoint commit result: `Not needed` (clean worktree; only untracked, git-ignored build outputs)
- Integration method: `Merge`
- Integration result: `Completed`, after two conflicts and one semantic collision, all resolved by delivery:
  - `autobyteus-server-ts/src/compositions/build-studio-server.ts`: the ticket's `ApplicationPageTokens` import and `pageTokens` argument kept next to the base's `privateNetwork` option; the base's three removed imports stay removed (checked: unused on both sides).
  - `autobyteus-server-ts/docs/design/node_access_model.md`: three hunks (see below).
  - **Scenario-ID collision:** the base took NAS-47…NAS-55 (autobyteus-661) while this ticket used NAS-47…NAS-50 for four application-page scenarios. The base keeps its IDs; the ticket's rows, the NA-8 sentence, the "Application pages" status row and the four labels in `tests/unit/api/rest/application-pages.test.ts` became **NAS-56…NAS-59** (labels only, no assertion changed). NAS-18 keeps the ticket's wording; NAS-19/20/45/46 and NA-4/5/9/10 take the base's. The architecture test that requires every table ID to be named by a test passes on the result. The ticket's own earlier documents still say NAS-47…NAS-50 as history.
  - Auto-merged files checked by reading: `rest/index.ts` (both option sets present), `electronApplication.ts` (the base's private-network start-up on top of the ticket's wiring), `generated/graphql.ts` (`codegen:check` current), `GLOSSARY.md`, `TESTING.md`.
- Post-integration executable checks rerun: `Yes`. All on merge `84e2ff83e2` (the tree of the finalized merge `14776d702b` is identical to the ticket branch's, checked with `git diff --exit-code`):

  | Check | Result |
  | --- | --- |
  | `pnpm install --frozen-lockfile` (the base added `bonjour-service`, `undici`) | done, 5 packages added |
  | `pnpm -C autobyteus-server-ts typecheck` | PASS: 0 production errors; 969 test-file errors in 298 files (baseline 969 / 298) |
  | `pnpm -C autobyteus-web typecheck` | PASS: 0 production errors; 85 in 35 files (baseline 85 / 35) |
  | server rebuilt (`test:integration:prepare`) | exit 0 |
  | unit + node-access + private-network + architecture (`application-pages`, `api/security`, `redact-sensitive-url`, `application-backends-prefix`, `private-network`, `node-access`, `tests/architecture`) | 33 files, 171 tests passed; `node-access-boundaries` (4/4, with the scenario-ID check) re-run verbosely |
  | built-server E2E `tests/e2e/applications` (clean env) | 3 files, 21 tests passed (isolation 8, configuration 12, standalone 1); the isolation receipt equals API/E2E's (403/404 matrix, token length 43, 0 occurrences in server output across 38 redacted refusal lines, rotation, removal) |
  | built-server E2E `request-origin-and-phone-routes`, `node-access-model`, `application-reload-repair` (the gate and origin rule against the base's reworked gate; run after the push, on the identical tree) | 37 of 39 tests pass; `request-origin-and-phone-routes` and `application-reload-repair` pass whole. The two failures are `NAS-07` and `NAS-29` in `node-access-model.e2e.test.ts`: they expect 403 `NODE_NETWORK_REFUSED` and get 200, because this Docker container admits every network (`network-admission.ts` line 93, `return snapshot.runsInContainer;`, identical on `a337db18e7`, `ccf47662c3` and the merged tree). The same two failed in `API-05` and `IMP-09` before the merge; they exercise network admission, not `Origin: null` or the page routes |
  | web guards, localization audit, `codegen:check` | pass; `generated/graphql.ts is current` |
  | Electron specs (`electron/application`, `rendererConsoleDiagnostics`) | 5 files, 54 tests passed |
  | web specs (`components/applications`, `utils/application`, `applicationStore`, `pages`, `mobileBuildChecks`) | 24 of 25 files pass. The 25th, `mobileBuildChecks.spec.ts`, fails on five operation names that only API/E2E's pre-merge desktop build output (git-ignored `autobyteus-web/resources/server/mobile-web/_nuxt/BBiNmMjX.js`) contains; with that folder moved aside it passes 8 of 8 (`follow-ups.md` FU-005). Not a defect of the tracked state |
  | browser isolation probe `test:e2e:application-page-isolation` (headless Chromium, built merged node, Nuxt dev, owner credential attached) | `"result": "Pass"` |

- **Rerun-by-impact plan** (TESTING.md; validated commit `578523e59c`, product code `8bc8a19c1f`; the base changed 342 files outside `tickets/`): the base changed **no file** in the application platform, engine, bundles or orchestration, the SDKs, the devkit, the sample applications, `autobyteus-web/components/applications`, `utils/application`, `stores/applicationStore.ts`, the credential attacher (`nodeCredentialAttacher.ts`) or `rendererConsoleDiagnostics.ts`. It did change a shared foundation (lockfile and dependencies, app-data migrations) and the node gate, REST/WebSocket composition and desktop start-up that this ticket's origin rule sits beside. Per `RELEASE.md` delivery audits and reruns what the integration could have changed:
  - **Rerun** (table above): both typechecks, the server build, the unit/architecture suites for the gate and the page routes, the built-server E2E that exercises the page paths and the gate, the web and Electron specs and guards, `codegen:check`, the browser isolation probe.
  - **Still valid, not rerun** (nothing they exercise changed): the real-Electron desktop run `API-20…API-24` (the base's Electron changes are the private-network proxy, node connect and update code; the credential lookup and `nodeCredentialAttacher.ts` that put the owner credential on the frame's requests are unchanged), the devkit's Studio mode `API-25` (devkit unchanged), the configuration probe `API-12` (its backend path is the one `tests/e2e/applications/application-configuration.e2e.test.ts` passes on the merged state), the maintained applications' runs `API-22`.
  - **Not rerun, by the guide's audit-not-redo rule:** the whole `test:integration` suite (`API-04`: 96 files, 549 tests) and the whole server E2E suite (`IMP-09`); the clean-clone fresh-start build. The ticket's own integration tests (`tests/integration/application-backend/*`) were changed by the ticket and ran on the pre-merge state; nothing in the files they exercise changed on the base.
- Delivery edits started only after integrated state was current: `Yes` (merge `84e2ff83e2` first; the docs edits came after the typechecks and the server build)
- Handoff state current with latest tracked remote base: `Yes` (`ccf47662c3`)
- Blocker: `None`

## Verification

- Evidence judged: `Sufficient`
- Evidence relied on: `api-e2e-execution-coverage-report.md` (`API-REV-001`, final confidence 95 %, seven categories 93–97 %, none below 90 %; the Acceptance-Criteria Proof; Cases `API-01`…`API-26`), the evidence files named below, which delivery opened, `code-review-report.md` (`CRR-002` Pass after `CRR-001` Fail, Local Fix `IR-002`), `api-e2e-test-review-report.md` (`CRR-003` Pass), `design-review-report.md` (`ARCH-REV-001` Pass), and the integrated-state rerun above.

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 (critical) | `API-10` + `API-10-application-page-isolation-receipt.log`; `API-10m1` mutation log; `API-20-24-desktop-result.log` (`API-20`, `API-21`); `API-11` result; delivery's merged-state receipt | `API-10`: 8 passed; `Origin: null` + owner credential: `/graphql`, Studio REST read and write, owner action, old backend route, the page prefix without a route and Studio sockets all 403 `REMOTE_ACCESS_ORIGIN_REFUSED`, and the page's own routes are admitted (preflight 204 with `Access-Control-Allow-Origin: null`, query 200, three sockets open). Mutation: with the origin rule short-circuited the suite fails (`API-10a`, `API-10c`). Real Electron: `iframe.sandbox` `allow-scripts allow-forms allow-modals`, `"pageOrigin": "null"`, every frame request has `"origin": "null"` and `"authorizationIsTheDesktopsOwnerCredential": true`; the node's own log shows `Node request refused REMOTE_ACCESS_ORIGIN_REFUSED /graphql … origin null`; `directToTheNode` 403 ×6, sockets 403 ×2, `directWithoutOrigin` 200 | Proven |
| AC-002 (critical) | `API-22` + screenshots `API-22-brief-studio-run.png`, `API-22-socratic-tutor-reply.png`; `API-12` result; `API-10b` | Brief Studio: brief created, `[BriefStudio] notification received topic=brief.created`, a run reached the model; Socratic Math Teacher: lesson Active, `"liveTutor": "Tutor response complete …"`; bundles byte-identical to the maintained build; configuration probe `API-30a`…`API-30f` Pass. Screenshots opened: both apps rendered inside the sandboxed frame | Proven |
| AC-003 (critical) | `API-10d`, `API-10m2` mutation log, `API-21` (`fromThePage.appAtoB`, `guessedToken`) | crossed and guessed tokens: 404 `APPLICATION_PAGE_NOT_FOUND` on the REST families, the assets and the three WebSockets, with no handler run; from a page in Electron app A to app B's path: 404; with the token check short-circuited the suite fails (`API-10d`, `API-10g`) | Proven |
| AC-004 (critical) | `API-23`, `API-23-extension`, `API-10` | a previewed HTML file in the real desktop: `origin: null`, `/graphql`, Studio REST and owner action `Failed to fetch`, an app route without the token 404, sockets refused; an extension page: its own CSP (`connect-src 'none'`) refuses all calls before a request leaves (`noRequestReachedTheNode: true`); the node refuses the same shape with 403/404 | Proven |
| AC-005 (critical) | `API-21-top-level`, `API-11` result, `API-11-application-page-isolation-entered.png`; delivery's merged-state browser probe | top-level open of the entry URL: origin `null`, storage `SecurityError`, `graphql` and `studioRest` blocked; the probe passes on the merged state | Proven |
| AC-006 (not critical) | `API-25`; `follow-ups.md` FU-002 | with the owner credential attached below the devkit, `autobyteus-app dev --host studio` imports, reloads and the apps run in Studio (REQ-006, owner access unchanged). The command as written (no credential) stops at HTTP 401 against any node, on the base too (`devkit.withoutCredential` exit code 1). The devkit and the gate are unchanged by the ticket | Proven for REQ-006; the AC's literal wording is not met by the shipped devkit and was not before (FU-002). No `DEC-*` accepts it: reported to the Solution Designer |
| AC-007 (critical) | `API-24` (`afterReload`, `afterInAppReload`, `afterRemoval`, `afterReimport`, `oldPagePathAfterRestart`, `tokenRotated`, `afterRestartReentry`, `logSearch`), `API-10g`, `API-10h`; screenshots `API-24-after-*.png` | reload, in-app reload, re-import and re-entry all work with origin `null`; removal: descriptor 404 and the page's query fails; node restart: old path 404 `APPLICATION_PAGE_NOT_FOUND`, `tokenRotated: true`, re-entry works; log search: 5 tokens, 116 files, `filesHoldingAToken: []`, 14 of 14 persisted Brief Studio lines redacted | Proven |
| AC-008 | the docs themselves, read against the behavior above | the author guide's isolation section matches what was observed (no storage, no cookies, path changes on restart); `node_access_model.md` holds NAS-18 and NAS-56…NAS-59 (renumbered by delivery); the iframe contract doc links to the single copy | Proven |

- More evidence requested (from whom, what, result): `None`
- User check needed: `No`
- User check reference, when needed: not applicable
- Re-verification after later re-integration: `Not needed` (the base did not move after the integration; `14776d702b` has the verified tree)

## Release Decision

- Decision: `No release`
- Decided by: the release guide's default (`RELEASE.md`, Release Decision: "No release … is the default when the user does not ask for one"); no document of the ticket and no message asks for one. A release is available: the change is urgent security work, and `release-notes.md` is ready for the next beta or stable (its "What you need to do" section is for authors of custom applications).

## Docs Sync Result

- Docs sync artifact: `tickets/in-progress/application-configuration-follow-ups/docs-sync-report.md`
- Docs sync result: `Updated`
- Docs updated: `node_access_model.md` (merge resolution, NAS-56…NAS-59), `application-bundle-iframe-contract.md` (de-duplicated), `TESTING.md` (Xvnc command moved out of the rule), `docs/isolated-app-instances.md` (Xvnc recipe), and the ticket's own docs audited and left as they were (author guide, web and server `applications.md`, gateway doc, `remote_access.md`, `GLOSSARY.md`)
- No-impact rationale (if applicable): not applicable

## Ticket State Transition

- Ticket moved to `tickets/done/application-configuration-follow-ups`: `No`, deliberately. Round B (REQ-008) is approved and staged and Round C (REQ-009…REQ-011) waits on Ryan's decisions DEC-005…DEC-007. The folder stays at `tickets/in-progress/application-configuration-follow-ups` on `personal` with Round A's documents, as `followups-685` does; the last round archives it.
- Archived ticket path: none yet.

## Version / Tag / Release Commit

- None: no release, no version bump, no tag. `origin/personal`'s version at finalization: `1.5.15-beta.7`.

## Repository Finalization

- Bootstrap context source: `handoff.md` (base `origin/personal` @ `a337db18e7`, target `origin/personal`) and `RELEASE.md` ("Finalization Target")
- Ticket branch: `codex/application-configuration-follow-ups` in `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups`
- Ticket branch commit result: `Completed`: `84e2ff83e2` (integration merge), `5e5e186511` (docs sync, handoff summary, release notes, follow-ups FU-004 and FU-005), `6e0b74f815` (the narrow `.gitleaks.toml` entry)
- Ticket branch push result: `Completed`: `5d63351e48..6e0b74f815` (fast-forward of the existing remote ticket branch), after the Secret Gate over `origin/personal..HEAD` (15 commits) passed
- Finalization target remote: `origin`
- Finalization target branch: `personal`
- Target advanced after verification / acceptance: `No` (`ccf47662c3` at every fetch)
- Delivery-owned edits protected before re-integration: `Not needed`
- Re-integration before final merge result: `Not needed`
- Target branch update result: `Completed`: `finalize/application-configuration-follow-ups` created from `origin/personal` @ `ccf47662c3`
- Merge into target result: `Completed`: `git merge --no-ff codex/application-configuration-follow-ups` → `14776d702b031a59928eaa66f28578d162a4d30d`; `git diff --exit-code` against the ticket branch: identical tree; Secret Gate on the merged state (16 commits): pass
- Push target branch result: `Completed`: `ccf47662c3..14776d702b  HEAD -> personal`; this record's commit follows
- User's checkout of the target branch (`/home/autobyteus/workspace/autobyteus-workspace`): **`Not updated`**: it is on `personal` at `a07767f4d0` with no commit the remote lacks and no tracked change, so the update is allowed, but `git merge --ff-only origin/personal` was refused by git: `Unable to create '/home/autobyteus/workspace/autobyteus-workspace/.git/index.lock': File exists`. The lock is a 0-byte file dated 2026-11-21 06:48 (ten days old), no git process is running, and nothing holds it; it looks left behind by a crashed git command. It also blocked the same update after `application-configuration-vault`. The skill says to leave the checkout untouched when git refuses, so delivery did not remove the file. To bring the checkout current, the user (or an agent the user approves) removes that one file and runs `git -C /home/autobyteus/workspace/autobyteus-workspace merge --ff-only origin/personal`; nothing else in that checkout needs to change
- Repository finalization status: `Completed` (the target branch holds the change; the user's checkout is the one item not updated, with its reason above)
- Blocker (if applicable): `None` for finalization. The stale lock is reported to the Solution Designer

## Release / Publication / Deployment

- Applicable: `No`
- Method: not applicable
- Method reference / command: not applicable
- Pipelines triggered and their results: none (no tag pushed; the push to `personal` triggers no release workflow)

| Failed Run And Job | Classification (`Platform`/`Ours`) | Log Lines That Show The Cause | Action (rerun, or handed to whom) | Result |
| --- | --- | --- | --- | --- |
| none | | | | |

- Published artifacts checked against what the release should produce: not applicable
- Release/publication/deployment result: `Not required`
- Release notes handoff result: `Not required` (no release)
- Blocker (if applicable): `None`

## Post-Finalization Cleanup

- Dedicated ticket worktree path: `/home/autobyteus/workspace/.codex/worktrees/application-configuration-follow-ups`
- Worktree cleanup result: `Not required`, deliberately: Rounds B and C continue in this worktree and on this branch. It holds untracked, git-ignored build outputs of API/E2E's desktop build (`autobyteus-web/electron-dist`, `autobyteus-web/resources`, `*/dist`); delivery left them, and the stale `resources/server/mobile-web` makes `mobileBuildChecks.spec.ts` fail until the next desktop build replaces it (FU-005)
- Worktree prune result: `Not required`
- Local ticket branch cleanup result: `Not required` (kept for the next round); the local `finalize/application-configuration-follow-ups` branch is deleted after this record's push
- Remote branch cleanup result: `Not required` (the remote ticket branch is kept, as the next round continues on it)
- Temporary files of this delivery: `/tmp/ac39-merge` (logs and scripts), `/tmp/RELEASE.personal.md`; the delivery's throwaway gitleaks test repository was removed. Nothing of the user's was touched
- Blocker (if applicable): `None`

## Escalation / Reroute (Use Only If Final Handoff Cannot Complete)

Not used: final handoff is eligible.

## Release Notes Summary

- Release notes artifact created before verification / acceptance: `tickets/in-progress/application-configuration-follow-ups/release-notes.md` (a "What you need to do" section for authors of custom applications, "What's New", "Improvements")
- Archived release notes artifact used for release/publication: not applicable (no release; the file stays in the in-progress folder until the last round archives the ticket)
- Release notes status: `Updated`

## Deployment Steps

None: no deployment.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Not Affected` (design spec; API/E2E: page tokens live in memory and change at every node start; nothing is stored)
- Delivery action required: `None`
- Result and evidence: `API-10g`, `API-24` (a restart makes new tokens; nothing was stored or migrated)
- Migration completion, validation, recovery, and rollout evidence, only when `Migration Required`: not applicable

## Verification Checks

- Delivery's own, on `84e2ff83e2` (tree identical to `14776d702b`): the table under "Initial Delivery Integration Refresh"; the Secret Gate (gitleaks 8.30.1) over the ticket branch (15 commits) and over the merged state (16 commits); `check_repository_artifact_hygiene.py` (109,230 tracked files, longest path 200 characters, no name Windows cannot check out); `check_licensing.py` (9,167 files). Opened by delivery: the evidence files named in the Verification table, six screenshots (no credential or page token in any; application IDs are identifiers).
- **The Secret Gate's one finding, and its resolution:** `generic-api-key` in `tickets/in-progress/application-configuration-follow-ups/probes/API-desktop-probe.mjs` line 258 (commit `5246d7c53a`): the `'sec-websocket-key'` header of a hand-built WebSocket upgrade request. The value is the public sample nonce of RFC 6455 section 1.3 (compared by equality, not echoed), and the request's credential on that line is the variable `credential`. Not a secret, so nothing to rotate. The guide's remedy was applied: a `.gitleaks.toml` entry for that exact value, for the generic rule only (`6e0b74f815`), checked in a throwaway repository: the RFC value is not flagged, the same line with a different random nonce still is.
- Verification does not rely on the user's machine or accounts.

## Rollback Criteria

- Revert the merge on `personal` (`git revert -m 1 14776d702b031a59928eaa66f28578d162a4d30d`) and finalize the revert as any change. Effect: application pages return to the node's own origin with the node's full API access (the urgent security finding reopens), and the old unscoped backend routes and the `entryHtmlAssetPath` GraphQL field return. No data step: nothing is stored (tokens are in memory) and no schema changed. Prefer a fix-forward unless the sandbox itself breaks a maintained application: criteria for a rollback are a maintained application (Brief Studio, Socratic Math Teacher, or an author's) that cannot start in the desktop, or a node that refuses its own pages' legitimate calls.

## Final Status

- Verification complete (from the evidence, or the user's check where needed): `Yes`
- Repository finalization complete: `Yes` (`14776d702b` on `origin/personal`; the user's checkout is not updated because of a stale lock file, see above)
- Applicable release/deployment/rollout complete or not required: `Yes` (not required)
- Applicable safe cleanup complete or not required: `Yes` (worktree and ticket branch kept on purpose; the local `finalize/` branch is deleted after this record's push)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes` (after this record's push)
- Terminal package sent to the Solution Designer: `Yes` (sent after this record's push)
- Terminal message/reference: `send_message_to` `/solution_designer`, `Delivery Completed` (`DR-001`)

---

# Round B (REQ-008…REQ-010, AC-009…AC-013) — delivery `DR-002`: **Blocked at the base integration**

Round A above is delivered and unchanged. This section is Round B's, and it is not finished: delivery stopped at the integration refresh and handed a `Design Impact` to the Solution Designer. The facts and the proof are in `delivery-base-integration-findings-round-b.md`; the evidence is in `evidence/delivery/DR-002-*.log`.

## Release / Publication / Deployment Scope (Round B)

- Round B of ticket `application-configuration-follow-ups` (Project Task `autobyteus-39`): the standalone `autobyteus-app config` command, the secrets of gone applications, the setup header by declared kind, the bounded wait on application databases. `task_size: Medium`, `architectural_risk: High`, route `Reviewed` (`ARCH-REV-004` Pass, `CRR-009` Pass, `API-REV-005` Pass at 93 %, `CRR-011` Pass).
- Planned: integration, docs sync, verification, finalization of Round B, no release. Nothing past the integration refresh ran.

## Project Release Guide (Round B)

- `RELEASE.md` at `origin/personal` @ `76049d5fe1` (not yet read for finalization: delivery stopped before it). Deviations: `None`. Proposed fixes: `None`.

## Initial Delivery Integration Refresh (Round B)

- Bootstrap base reference: `origin/personal` @ `fb5ee68322` (the Round A finalization, which is the merge-base; Round B's design commit `9cd1281f13` sits on it).
- Latest tracked remote base reference checked: `origin/personal` @ `76049d5fe1` (526 commits ahead; 1,182 files outside `tickets/`; Round B changed 52; 15 overlap).
- Base advanced since bootstrap or previous refresh: `Yes`
- New base commits integrated into the ticket branch: `No`: the merge was started, six conflicts and one semantic collision were found, and it was **aborted**; the ticket branch is unchanged.
- Local checkpoint commit result: `Completed`: `dd7efaaa5f`, the architecture reviewer's finished `ARCH-REV-004` documents (`design-review-report.md`, `architecture-review-revision-record.md`), which had been left uncommitted in the worktree; committed verbatim before merging. `git diff a1cfb6c25c dd7efaaa5f` is exactly those two files.
- Integration method: `Merge` (attempted)
- Integration result: `Blocked`
- Rerun plan for the integrated base commits ([reusing-test-results.md](../references/reusing-test-results.md#after-a-merge-or-rebase-of-the-base)): made, and partly run on a **probe tree** (the six conflicting files taken from the base's side so that the rest could be checked; the probe was then discarded). Merged commit: the merge of `76049d5fe1` into `dd7efaaa5f`; validated before: `4e01528789` (`API-REV-005`, product code `421cc837a6`). The four groups, what each ran and what stands are in the findings document. In short:
  - Group 1 (whole-tree checks): `pnpm install --frozen-lockfile` pass; server typecheck pass (0 production errors; 925 test-file errors in 291 files = the base's baseline); web typecheck pass (0; 85 in 35 = baseline); **the devkit build fails** (`src/commands/config.ts`: `Cannot find module 'autobyteus-server-ts'`, three places) and with it `pnpm -C autobyteus-server-ts test:integration:prepare`.
  - Group 2 (hand-resolved files' tests): not runnable until the design question is decided.
  - Group 3 (this ticket's tests over base-changed code): pass: server unit and architecture 49 of 50 files (the one red is the base's, below), integration 27 of 27, built-server E2E for configuration, standalone configuration, page isolation and listing, web 164 of 164, guards and `codegen:check`.
  - Group 4 (incoming tests over ticket-changed code): pass: autobyteus-46's package tests, the listing E2E (one start-up flake under load, passing alone 10 of 10), localization.
  - What stands: the recorded Round B results for code the base did not touch (no change in `application-platform`, `application-engine`, `application-bundles`, `application-storage`, `utils/application` or the two `applications.ts` message files).
- **A failure the change did not cause (the team rule, run on the base):** `tests/architecture/application-framework-boundaries.test.ts` ("guards the exact SR-011 host definition and public/general run authority") fails identically on `origin/personal` @ `76049d5fe1`, in a detached worktree with no ticket code (`1 failed | 19 passed`; the extra entry is `…/agent-run-follower.ts:getAgentRunService`, added by autobyteus-688). Recorded as the urgent follow-up `FU-013` and the Solution Designer told its ID; delivery continued.
- Post-integration verification result: `Blocked`
- Delivery edits started only after integrated state was current: `Yes`, none made: no docs-sync or other delivery edit was started, because the state was never current.
- Handoff state current with latest tracked remote base: `No`
- Blocker: the devkit design collision below.

## Escalation / Reroute (Round B)

- Classification: **`Design Impact`**
- Recommended recipient: `/solution_designer`
- Why final handoff could not complete: the base's autobyteus-45 (`70ff73b05e`, now on `personal`) moved the devkit behind an engine boundary: the devkit "no longer imports `autobyteus-server-ts`", runs the engine of an installed AutoByteus in a separate process over an IPC protocol with two operations (`validate`, `host`), and `DESIGN.md` rule 9's third exception freezes what the engine entry exports. Round B's `autobyteus-app config` command (REQ-008) was designed and built to open the standalone data dir in the devkit's own process through `autobyteus-server-ts`. After the merge the devkit does not build. Making `config` work again needs decisions that are not a conflict resolution or a Local Fix: how `config` reaches the configuration code (a third engine operation and a third frozen export, which changes rule 9's exception), how a secret travels to the engine process without argv, print or log, which installations can serve it (a minimum version for `config` alone, and which runtime's Node ≥ 22.16 the busy-wait now needs), how `config` finds the installation, and how the pty and lock-wait tests reach a real engine. The other four devkit conflicts and the design-case numbering collision (Round B's Case 37 → 39, cited in one source comment and one test title) are mechanical once that is decided.
- Not blocked: the server and web halves of Round B integrate (typechecks and suites above). The code reviewer's and API/E2E's later rounds will have to rerun only what the redesign reaches.

## Final Status (Round B)

- Verification complete: `No` for the integrated state (Round B's own evidence is unchanged and is not re-judged until the integration is done)
- Repository finalization complete: `No`
- Applicable release/deployment/rollout complete or not required: not reached (no release asked; none by default)
- Applicable safe cleanup complete or not required: `Yes`: delivery's own probe worktree (`/tmp/ac39-base-wt`) is removed and pruned; the ticket worktree and branch are kept
- Unresolved blocker: the `Design Impact` above
- Successful terminal package eligible for return: `No`
- Terminal package sent to the Solution Designer: `No` (a `Blocked` result with the classification is sent instead)
- Terminal message/reference: `send_message_to` `/solution_designer`, `Blocked` (`DR-002`)
