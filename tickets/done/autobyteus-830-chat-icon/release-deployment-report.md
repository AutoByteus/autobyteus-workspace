# Delivery / Release / Deployment Report — autobyteus-830

DR-001 · `task_size` Small · `architectural_risk` Low · direct route (code review `N/A — not applicable`).
Final: 2026-12-14. Repository finalization and all four releases are complete.

## Release / Publication / Deployment Scope

REQ-006 / DEC-005 (the founder, 2026-12-14: "This ticket should release thanks"), in the design's Release Plan order:
AutoByteus beta, application SDK 0.4.2, Lead Radar 1.2.1, listing entry `autobyteus/lead-radar` 1.2.1 (SR-003: minimum
stays `1.5.16-beta.9`; AC-007 first). No stable AutoByteus release. No delivery action touched any user's node.

## Project Release Guide

- AutoByteus `RELEASE.md` and Lead Radar `RELEASE.md`, at the integrated state of this ticket (`2102e534b9`,
  `3725266`).
- Deviations from the guide and why:
  1. Codex was waived in the release smoke check, on the founder's words (a path the guide allows).
  2. Lead Radar's one real search with a real Tavily key was not run for 1.2.1. DEC-006 (Solution Designer, founder
     informed) reuses the founder's 1.2.0 confirmation and requires the ui and phone e2e on the release file, AC-006 and
     AC-007 instead; all four were done.
  3. The beta's generated notes were edited by hand to add the waiver's known gap (the guide asks for the known gap; its
     beta-notes steps only describe a user-action section).
  4. `verify-packed --registry` ran with a plain pnpm 10.28.2 first on `PATH`, because this machine's `pnpm` is a
     corepack shim (FU-004).
  5. AC-007's first proof ran before the Lead Radar release existed, with the checked file served by a test-signed
     listing; both criteria were run again from the published listing.
- Proposed guide fixes, and whether the user agreed: one small one, not made and not yet put to the user: AutoByteus
  `RELEASE.md`, "Beta notes with a user action", could say that a smoke waiver's known gap is added by the same edit.

## Handoff Summary

- Handoff summary artifact: `tickets/done/autobyteus-830-chat-icon/handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`, current revision `DR-001`.

## Initial Delivery Integration Refresh

- Bootstrap base reference: AutoByteus `origin/personal` @ `cc354be40b`; Lead Radar `origin/main` @ `245a813`.
- Latest tracked remote base checked: `origin/personal` @ `a6116f224e`; `origin/main` @ `245a813`.
- Base advanced: AutoByteus `Yes` (40 commits: autobyteus-823 test catalog, autobyteus-98 records); Lead Radar `No`.
- New base commits integrated into the ticket branch: `Yes` (AutoByteus).
- Checkpoint commit: `Not needed` (clean, committed). Method: `Merge`, `--no-ff`, `b5e54a5f91`, no conflicts.
- Integration result: `Completed`.
- Rerun plan (TESTING.md, rerun by impact), own = 7 non-ticket files (SDK chat panel, its tests, devkit test, the
  guide), incoming = test moves, catalog, `package.json` scripts; no file on both sides, no SDK package, lockfile or
  `.github` change:
  - cheap whole-tree checks: `node scripts/test-catalog/check.mjs` (new with 823) → `3573 test files in 65 groups … OK`.
    Licensing, hygiene and the Secret Gate ran at finalization; the SDK `verify` run on the pushed branch built and
    tested the four packages on the merged tip.
  - hand-resolved files: none. Ticket tests whose code or fixtures the base changed: none.
  - incoming tests exercising the ticket's code: none new. One moved architecture test
    (`application-agent-addressing-boundaries`) scans the frontend SDK source; its forbidden patterns do not occur in
    the three changed files (searched by hand; the test was not run).
- Post-integration verification result: `Passed`.
- Delivery edits started only after the integrated state was current: `Yes`.
- Handoff state current with the latest tracked remote base: `Yes`.

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on: API-REV-001 (95.7%, lowest category 95%), API-REV-002 (95.8%), API-REV-003 (95.9%), the
  integrated-state checks above, and delivery's own release-stage runs (`evidence/delivery/`).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-04 (`API-04-06-ui-final-9-of-9.log`, `API-04-UI-830-01-launcher-idle.png`), API-05 (`-02-results.png`, `-03-sheet-half.png`) | 9/9 and 1/1; round blue icon button bottom right; title bar shows "Lead Radar" only, desktop and phone; chat opens | `Proven` |
| AC-002 | `API-06-facts.log`, `API-07-facts.log`, `IMP-02-sdk-build-test.log`, API-14 | Name and title in all three states, `words ""`; SDK `ok 4`, `ok 5`, 48/48; ", new reply" with the dot on the phone | `Proven` |
| AC-003 | `API-04-UI-830-02-launcher-working.png`, `-03-launcher-new-reply.png`, `API-07-android-working.png` | White button with spinner; icon back with the dot after the turn | `Proven` |
| AC-004 | `-03-sheet-half.png`, `API-05-phone.log`, `API-06-ios-overflow.png`, `API-07-facts.log` | "Ask about these leads" on one line (160 ≤ 280); a 516 px hint stays one line with "…" on iOS; Android `scrollHeight` = `clientHeight` = 45 | `Proven` |
| AC-005 | `API-04`, `API-05`, `API-03`, `IMP-02`, `IMP-09`; after the releases' changes `API-10`, `API-14`, `lead-radar-1.2.1-release-checks.txt`, run `49209292963` | Lead Radar 255 passed / 42 gated; ui 9/9 and phone 3/3 on the 1.2.1 release file; SDK suites green on the runner | `Proven` |
| AC-006 | `evidence/delivery/journeys/b17-update-live.log`, `b17-update-live-*.png` | On a released `v1.5.17-beta.1` server, from the published listing: "Update to 1.2.1"; after it a 48 px round icon with no words, title bar "Lead Radar", no grey line, app ID, 2 searches, settings and stored key unchanged | `Proven` |
| AC-007 | `journeys/s1516-update-live.log`, `s1516-fresh-live.log`, their screenshots, `published-state.txt` | On a released stable `v1.5.16` server, from the published listing: update keeps all data; fresh install runs a search; same page checks; the published entry's minimum is `1.5.16-beta.9` | `Proven` |

- More evidence requested: two release-check failures went to API/E2E (below); both answered with passing evidence.
- User check needed: `No`.
- Re-verification after later re-integration: `personal` advanced by autobyteus-98 round 4 (server memory writer, no
  file in common with this ticket) before the SDK merge; the SDK `verify` run on the merge passed.

**Not tested, or accepted risk:**
- Codex run start on the state the beta was cut from (founder's waiver, `codex-waiver.md`; no `DEC-*` row yet).
- No real-key Tavily search for 1.2.1 (DEC-006). No real model provider: the change does not reach it.
- No physical phone, and not the packaged desktop app's window: AC-006/AC-007 used the released servers with Studio's
  web run from source at the matching tag or release commit.

## Release Decision

`Beta` AutoByteus release, plus the SDK, application and listing releases — decided by the founder (DEC-005: "This
ticket should release thanks"). No stable release.

## Docs Sync Result

- Artifact: `docs-sync-report.md`; result `Updated`.
- Docs: the custom application guide (launcher text, 0.4.2 row), `TESTING.md` rule 15, Lead Radar `README.md`, the
  listing `README.md`.

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-830-chat-icon`: `Yes`, in the records commit that holds this report (after
  the releases, because requirements and release evidence were still changing until then).

## Version / Tag / Release Commit

| Repository | What | Commit |
| --- | --- | --- |
| AutoByteus | tag `v1.5.17-beta.1` (release commit) | `6ae9c73e53` |
| AutoByteus | tag `application-sdk-v0.4.2` (SDK merge) | `2102e534b9` |
| Lead Radar | tag `v1.2.1` | `3725266` |
| autobyteus-applications | entry for 1.2.1 (PR #8) | `e5044dd` |

## Repository Finalization

- Ticket branches: `codex/autobyteus-830-chat-icon` in both repositories.
- Finalization targets: AutoByteus `origin/personal`; Lead Radar `origin/main`.
- AutoByteus: `49738e5299` (ticket), `6ae9c73e53` (beta), `2102e534b9` (SDK), then the records commit with this report.
  Lead Radar: `245a813..3725266`, fast-forward.
- Target advanced after verification: `Yes` (autobyteus-98 round 4); re-integration `Completed`.
- User's checkout `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` (`personal`): fast-forwarded after each
  push, its uncommitted entries untouched; updated to the records commit after it is pushed.
- Lead Radar: no checkout on `main` (its main working tree is on the autobyteus-789 branch); left untouched.
- Repository finalization status: `Completed`.

## Release / Publication / Deployment

### Gates and merge before the releases

- Gates on the ticket tip: licensing and hygiene passed; Secret Gate passed (13 commits).
- Ticket branch pushed; SDK `verify` run `49201835353` passed (publish skipped on a branch).
- Merged into `personal`: `49738e5299` (`--no-ff`, tree equal to the ticket branch); Secret Gate passed (14 commits);
  pushed `a6116f224e..49738e5299`. SDK `verify` run `49202272777` on `personal` passed.
- The user's checkout: fast-forwarded to `49738e5299`; its uncommitted entries were not touched.

The smoke check failed on Codex at 04:08 CET and blocked the tag until the founder's waiver (below).

### Pre-tag checks for `v1.5.17-beta.1` on `49738e5299`

| Check | Result |
| --- | --- |
| Secret Gate `v1.5.16..HEAD` (69 commits) | Passed |
| Extensions catalog key and assets | Passed |
| Applications listing key and assets; built-node probe (`verified`, 2 entries) | Passed |
| Server `prebuild` and `build` | Passed |
| Desktop signing readiness (`check-release-trust.mjs`) | Passed (witness `v1.5.16`, run `49120892109`) |
| Release smoke check (`release_smoke.py`) | **Failed: Codex, 3 of 3 rows.** Claude, Grok, Antigravity, AutoByteus: 11 of 11 passed |

- Smoke evidence: `evidence/delivery/release-smoke-v1.5.17-beta.1-attempt-1.txt`. Every failing row is the Codex usage-limit
  refusal ("try again at Dec 19th, 2026 11:26 AM").
- Classification: the platform's (account quota). A rerun before the reset fails the same way.
- Guide rule (`RELEASE.md`, Release smoke check): no tag; wait for the reset, or the user waives that runtime for this
  release and the waiver is recorded.
- What the beta changes in product source since `v1.5.16`: the three frontend SDK agent-chat files, one constant in the
  AutoByteus runtime and the work-journal renderer, one test path in a comment, and web build configuration from the
  test move. No Codex-named source file changed.
- Blocked by it: every release in the chain, until the waiver. Meanwhile the isolated stable `v1.5.16` node for AC-007
  was seeded with Lead Radar 1.2.0 from the live listing (2 searches, 6 drafts, stored key) and snapshotted.

### Codex waiver (2026-12-14)

The founder, verbatim: "Waive codex please". Applied to `v1.5.17-beta.1` only, usage-limit failures only
(`codex-waiver.md`). `personal` was still the smoke-tested `49738e5299`, so the smoke stands: 11 of 14 rows passed, the
three failures are Codex's usage limit. Known gap: Codex run start was not exercised for this beta.

### AutoByteus beta `v1.5.17-beta.1`

- `bash scripts/desktop-release.sh beta --branch finalize/autobyteus-830-chat-icon --no-push`: release commit
  `6ae9c73e53` (version only), annotated tag; the script's signing-trust check passed again.
- Secret Gate on the pushed commit passed; `personal` fast-forwarded `49738e5299..6ae9c73e53`; tag pushed.
- The user's checkout: fast-forwarded to `6ae9c73e53`; its uncommitted entries were not touched.
- Workflow runs: Desktop `49203681762`, Android `49203681743`, iOS `49203681805`, Server Docker `49203681810`. All
  four succeeded on their first attempt.
- Published: pre-release, 27 assets, `latest*.yml` uploaded after the six server package files; GitHub Latest is still
  `v1.5.16`. Docker `:1.5.17-beta.1` = `:beta` (`sha256:030ff15e…`, amd64 and arm64); `:latest` = `:1.5.16`
  (`sha256:f4b4ddb9…`), unchanged. iOS 1.5.17 (395) uploaded to App Store Connect.
- Notes: the generated body had the Full Changelog line twice; edited to one, under a `## Known gap` section naming the
  Codex waiver. No user action section (no ticket in the release has one).
- macOS arm64 zip downloaded into an empty folder: digest matches GitHub (`9510b1ca…`), `codesign` and Gatekeeper
  accept it, version `1.5.17-beta.1`. Its server is the node for AC-006.

### Application SDK 0.4.2

- Branch `codex/autobyteus-830-sdk-0.4.2` from `6ae9c73e53`: `pnpm application-sdk:version 0.4.2` (minimum
  `1.5.17-beta.1`) and the compatibility-table row, `78c7186c83`; pushed for the dry run.
- Dry run `49203775253`: **failed** in "Test the four packages" (devkit 114 of 116); publish skipped.
  - Classification: ours (the same commit fails again). Two devkit tests use a fake installation hard-coded to
    `1.5.16`, below the new minimum. Log: `evidence/delivery/sdk-verify-49203775253-failure.txt`.
  - Action: sent to `/api_e2e_engineer` to reproduce and turn into a durable check; the fix follows its failure route.
  - Result: fixed. API/E2E round 2 (API-REV-002) passed at 95.8%: reproduced on `78c7186c83` (114 of 116), test code
    changed only, the devkit suites now run with the recorded minimum raised above every release
    (`aff2407224`), `TESTING.md` rule 15 (`8387649a94`), all seven `verify` steps green on a fresh clone (API-10).
    Judged from API-08..API-12 and the diff: sufficient. The runner itself is proven by the next dry run.
- Fast-forwarded the SDK branch to `0f88a33a89`; licensing, hygiene and Secret Gate (6 commits) passed; pushed.
- `personal` had moved to `f074d0c795` (autobyteus-98 round 4: server memory writer), no file in common.
- Dry run `49207575858` on `0f88a33a89`: passed.
- Merged into `personal`: `2102e534b9` (`--no-ff`); licensing, hygiene, Secret Gate (7 commits) passed; pushed
  `f074d0c795..2102e534b9`; the user's checkout fast-forwarded to it. `verify` run `49208162753` on `personal` passed.
- Tag `application-sdk-v0.4.2` (annotated) on `2102e534b9`, pushed after the four beta runs succeeded. Run
  `49209292963`: `verify` and `publish` succeeded.
- npm: all four packages at `0.4.2` (`latest`), each `dist.integrity` equal to the sha512 of the tarball the run
  uploaded. From the tagged commit, `application-sdk:verify-packed --registry` passed with pnpm 10.28.2, 11.29.1 and
  12.29.0 (a plain pnpm 10.28.2 put first on `PATH`; see FU-004).

### Lead Radar 1.2.1

- Ticket branch: ranges `^0.4.2` and the lockfile from npm (only the four SDK entries changed), README install line;
  commit `1f3d0c3`.
- An application restart (update to `v1.5.17-beta.1`, 04:10 UTC) stopped the first fresh-clone check run during
  `npm ci`; no process was left; rerun from a new clone.
- Fresh clone of `1f3d0c3`: `npm ci --include=dev`, typecheck, tests (255 passed, 42 gated), build, validate,
  `package:release` with `COPYFILE_DISABLE=1`, secret gate, file-name checks, checksum and tar listing (22 members, no
  AppleDouble) passed. Release file sha256 `d963f01ec30e513c32faa5241977117893dc0cb093fab98e42269b9f0e2ae2cf`.
- UI and phone e2e on that file (DEC-006), attempt 1: UI 9 of 9; **phone failed** (`PHONE-789-01`): the launcher's name
  was "Chat with the agent, new reply" (unseen-reply dot shown) where the test expects "Chat with the agent"; its
  other facts matched. Ours (test code, timing); sent to `/api_e2e_engineer`; not rerun, not tagged. Log:
  `evidence/delivery/lead-radar-e2e-attempt-1-phone-failure.txt`.
- API/E2E round 3 (API-REV-003): Pass, 95.9%. The dot was correct; the test assumed it would not appear. Only
  `tests/e2e/lead-radar.phone.e2e.test.ts` changed (`3725266`): the search's last reply is held until the panel is
  connected, then the dot is asserted. Phone suite 3 of 3 on the same release file with a `v1.5.17-beta.1` server and
  phone bundle (API-13 reproduces, API-14 passes). With attempt 1's UI 9 of 9 on that file, DEC-006's e2e is met.
  Judged from the diff and the three run logs: sufficient.
- On `3725266`: typecheck, tests (255 passed, 42 gated) and the secret gate passed again.
- Pushed `245a813..3725266` to `main` (fast-forward); `check` run `49212288323` passed. Tag `v1.2.1` (lightweight).
- GitHub release `v1.2.1` with the checked file and its `.sha256` and the ticket's notes; the downloaded file is
  byte-identical (`d963f01e…`). Its `README.md` carries the build folder path, as 1.2.0's did (FU-005).

### AC-007 before the listing (the release file's bytes, served by a test-signed listing)

| Node (released server, isolated data) | Result |
| --- | --- |
| Stable `v1.5.16`, update 1.2.0 → 1.2.1 | Passed: card button "Update to 1.2.1"; app ID, searches, leads, drafts, settings, configuration and stored key unchanged; 48 px round icon with no words; title bar "Lead Radar" only; hint "Ask about these leads" |
| Stable `v1.5.16`, fresh install and one search | Passed, same page checks |
| Beta `v1.5.17-beta.1`, update 1.2.0 → 1.2.1 | Passed, same checks |

Logs, scripts and screenshots: `evidence/delivery/journeys/`.

### Listing `autobyteus/lead-radar` 1.2.1

- PR `AutoByteus/autobyteus-applications#8`: the entry's version, `packageUrl` and `sha256` (contracts and minimum
  `1.5.16-beta.9` unchanged), and the README's `minimumAutoByteus` line. `node --test` 16 of 16, `check-listing.mjs`
  and the PR's `check` passed. Squash-merged `e5044dd` (tree equal to the PR head).
- "Release the listing" dispatched once, run `49212495345`: passed. The published JSON is byte-identical to the merged
  file, its signature verifies with `listing-public-key.pem`, and a built node reports `verified` with Proofline 0.3.0
  and Lead Radar 1.2.1. The signing key stayed in GitHub Actions.

## Release Results

- Applicable: `Yes`. Method: `Project Release Guide`.
- Published artifacts checked: beta 27 assets, Docker `:beta`, `latest*.yml` order; npm integrity of the four packages;
  Lead Radar asset byte-identical; listing bytes and signature (`evidence/delivery/published-state.txt`).
- Result: `Completed`. Release notes: `Used` (Lead Radar `v1.2.1`); the beta uses generated notes by the guide.

| Failed Run And Job | Classification | Log Lines That Show The Cause | Action | Result |
| --- | --- | --- | --- | --- |
| Release smoke check, Codex rows (before the beta tag) | Platform (account quota) | "You've hit your usage limit ... try again at Dec 19th, 2026 11:26 AM" | Blocked; founder waived | Tagged |
| `49203775253`, "Test the four packages" (SDK dry run) | Ours (test code) | "This devkit needs AutoByteus 1.5.17-beta.1 or later; ... is 1.5.16" | API/E2E | Fixed; run `49207575858` passed |
| Lead Radar phone e2e on the release file (before the tag) | Ours (test code) | `name` "Chat with the agent, new reply", expected without ", new reply" | API/E2E | Fixed (`3725266`), 3/3 |

## Post-Finalization Cleanup

- Removed: the ticket, API/E2E round-2 (`autobyteus-830-sdk-fix`), v1.5.16-web and Lead Radar worktrees; local branches
  `codex/autobyteus-830-chat-icon` (both repositories), `codex/autobyteus-830-sdk-0.4.2`,
  `codex/autobyteus-830-sdk-0.4.2-test-fix`, `codex/autobyteus-830-api-e2e-round3`, each after checking it was merged;
  delivery's scratch `/private/tmp/del830`, its two logs and the smoke temp folder. No process was left.
- The finalize worktree and branch are removed right after this report's commit is pushed.
- Remote branches: kept (`codex/autobyteus-830-chat-icon`, `codex/autobyteus-830-sdk-0.4.2`, the listing's
  `codex/lead-radar-1.2.1`).
- Not delivery's, left alone: the autobyteus-789 Lead Radar worktree.
- Result: `Completed`.

## Release Notes Summary

- `release-notes.md` (AutoByteus, for a later stable) and `lead-radar-release-notes.md` (used for `v1.2.1`).

## Environment Or Persisted-Data Transition Notes

- No stored data changes (requirements, "Data Continuity"). Action required: `None`. The 1.2.0 → 1.2.1 update kept
  searches, leads, drafts, settings, configuration and the stored key on both released servers.

## Rollback Criteria

- A fault in Lead Radar 1.2.1: publish 1.2.2; meanwhile a user can install the 1.2.0 file over it (no schema change).
  Restoring the 1.2.0 listing entry does not downgrade installed copies.
- A fault in SDK 0.4.2 or the beta: fix forward (0.4.3, `v1.5.17-beta.2`); never move a published tag.

## Final Status

- Verification complete: `Yes`
- Repository finalization complete: `Yes`
- Applicable release and rollout complete: `Yes`
- Applicable safe cleanup complete: `Yes` (the finalize worktree goes after the last push)
- Unresolved blocker: `None`
- Successful terminal package eligible for return: `Yes`
- Terminal package sent to the Solution Designer: after this commit is pushed.
