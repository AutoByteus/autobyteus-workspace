# Delivery / Release / Deployment Report — autobyteus-830

DR-001 · `task_size` Small · `architectural_risk` Low · direct route (code review `N/A — not applicable`).

## Release / Publication / Deployment Scope

REQ-006 / DEC-005 (the founder, 2026-12-14: "This ticket should release thanks"), in the design's Release Plan order:
AutoByteus beta, application SDK 0.4.2, Lead Radar 1.2.1, listing entry `autobyteus/lead-radar` 1.2.1 (SR-003: minimum
stays `1.5.16-beta.9`; AC-007 first). No stable AutoByteus release. No change to any user's node.

## Project Release Guide

- AutoByteus `RELEASE.md` and Lead Radar `RELEASE.md`, at the integrated state of this ticket.
- Deviations from the guide and why: see "Release / Publication / Deployment".

## Initial Delivery Integration Refresh

- Bootstrap base reference: AutoByteus `origin/personal` @ `cc354be40b`; Lead Radar `origin/main` @ `245a813`.
- Latest tracked remote base checked: `origin/personal` @ `a6116f224e`; `origin/main` @ `245a813`.
- Base advanced: AutoByteus `Yes` (40 commits: autobyteus-823 test catalog, autobyteus-98 records); Lead Radar `No`.
- Checkpoint commit: `Not needed` (clean, committed). Method: `Merge`, `--no-ff`, `b5e54a5f91`, no conflicts.
- Rerun plan (TESTING.md, rerun by impact), own = 7 non-ticket files (SDK chat panel, its tests, devkit test, the
  guide), incoming = test moves, catalog, `package.json` scripts; no file on both sides, no SDK package, lockfile or
  `.github` change:
  - cheap whole-tree checks: `node scripts/test-catalog/check.mjs` (new with 823) → `3573 test files in 65 groups … OK`.
    Licensing, hygiene and the Secret Gate run at finalization; the SDK `verify` run on the pushed branch builds and
    tests the four packages on the merged tip.
  - hand-resolved files: none.
  - the ticket's tests whose code or fixtures the base changed: none.
  - incoming tests exercising the ticket's code: none new. One moved architecture test
    (`application-agent-addressing-boundaries`) scans the frontend SDK source; its forbidden patterns do not occur in
    the three changed files (searched by hand; the test was not run).
- Delivery edits started only after the integrated state was current: `Yes`.

## Verification

- Evidence judged: `Sufficient` for AC-001..AC-005 (API-REV-001, 95.7%, lowest category 95%).

| Acceptance-Criteria ID | Cases And Files Checked | What You Saw | Judgement |
| --- | --- | --- | --- |
| AC-001 | API-04 (`API-04-06-ui-final-9-of-9.log`, `API-04-UI-830-01-launcher-idle.png`), API-05 (`-02-results.png`, `-03-sheet-half.png`) | 9/9 and 1/1; round blue icon button bottom right; title bar shows "Lead Radar" only, desktop and phone; chat opens | `Proven` |
| AC-002 | `API-06-facts.log`, `API-07-facts.log`, `IMP-02-sdk-build-test.log` | Name and title in all three states, `words ""`; SDK `ok 4`, `ok 5`, 48/48 | `Proven` |
| AC-003 | `API-04-UI-830-02-launcher-working.png`, `-03-launcher-new-reply.png`, `API-07-android-working.png` | White button with spinner; icon back with the dot after the turn | `Proven` |
| AC-004 | `-03-sheet-half.png`, `API-05-phone.log`, `API-06-ios-overflow.png`, `API-07-facts.log` | "Ask about these leads" on one line (160 ≤ 280); a 516 px hint stays one line with "…" on iOS; Android `scrollHeight` = `clientHeight` = 45 | `Proven` |
| AC-005 | `API-04`, `API-05`, `API-03-fresh-start.log`, `IMP-02`, `IMP-09` | ui 9/9, phone 1/1, Lead Radar 255 passed / 42 gated; SDK 15, 48, 14, 116 | `Proven` |
| AC-006, AC-007 | Release stage, proven by delivery | See "Release / Publication / Deployment" | pending |

- More evidence requested: `None`. User check needed: `No`.

## Release Decision

`Beta` AutoByteus release, SDK, application and listing releases — decided by the founder (DEC-005).

## Docs Sync Result

`docs-sync-report.md`: `Updated` (by implementation; version lines at the release steps).

## Repository Finalization (before the releases)

- Gates on the ticket tip: licensing and hygiene passed; Secret Gate passed (13 commits).
- Ticket branch pushed; SDK `verify` run `49201835353` passed (publish skipped on a branch).
- Merged into `personal`: `49738e5299` (`--no-ff`, tree equal to the ticket branch); Secret Gate passed (14 commits);
  pushed `a6116f224e..49738e5299`. SDK `verify` run `49202272777` on `personal` passed.
- The user's checkout: fast-forwarded to `49738e5299`; its uncommitted entries were not touched.
- The ticket folder stays in `tickets/in-progress/` until the releases are done.

## Release / Publication / Deployment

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
- Waiting on this: every release in the chain (beta, SDK 0.4.2, Lead Radar 1.2.1, listing entry). SDK 0.4.2 needs an
  AutoByteus release that carries the SDK sources.
- Done while waiting: the isolated stable `v1.5.16` node for AC-007 is seeded with Lead Radar 1.2.0 from the live
  listing (2 searches, 6 drafts, stored key) and snapshotted.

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
