# Delivery / Release / Deployment Report — autobyteus-840

## DR-001 · Part 1, "Restart now" (FU-792-14) · 2026-12-14

Scope: merge part 1 into `personal`, then a new beta (requirements DEC-1).
Small / Low, direct route; independent reviews not applicable.

### Release guide

`RELEASE.md` at the repository root, unchanged since `960f5cdd2f`.
Deviations: none. Proposed guide fixes: none.

### Integration refresh

- Bootstrap base `960f5cdd2f`; `origin/personal` checked at `64ff07346d`
  (advanced). Merged into `delivery/autobyteus-840-part-1` as `b98555daca`; no
  conflict; no checkpoint needed (the candidate was committed).
- Rerun plan: the incoming commits change files under `tickets/` only
  (`git diff --name-only 960f5cdd2f origin/personal -- . ':!tickets'` is empty),
  and `git diff 0a1df2b7b1 b98555daca -- . ':!tickets'` is empty. No group
  reaches anything: no code rerun; API/E2E's and implementation's results stand.
- Run on the merged tree: `pnpm install --frozen-lockfile --offline`,
  `check_licensing.py`, `check_repository_artifact_hygiene.py`,
  `pnpm check:test-catalog` (3588 files, 65 groups), Secret Gate on
  `origin/personal..HEAD`: all passed.

### Verification

Evidence judged **sufficient**. Relied on the execution report's proof table
(API-REV-001, 95.7%, no category under 90%) and these files, opened:
`API-840-06-real-restart.log`, `-reopened-after-restart.png`,
`API-840-01-real-pc-shutdown.log`, `API-840-03-electron-ipc.log`, and the source
diff against `origin/personal`.

| AC | Cases and files | What I saw | Judgement |
| --- | --- | --- | --- |
| AC-1 | API-840-06, -01 | On the founder's PC, unelevated: the installed beta.2 `run()` exits 203, the fix's is accepted; the real `/r /t 0` logged event 1074 at 09:56:11, boot 09:56:23, AutoByteus reopened 09:57:03 with `--resume-wsl=D`; the screen reads "Welcome back. Setup continues." and downloads | Proven |
| AC-2 | API-840-02, -03, -04 | A real Windows refusal (1190) kept `RESTART_PENDING` with Windows's text; two clicks through real Electron IPC did not reject and the window stayed | Proven |
| AC-3 | API-840-05 | No spec line removed; head adds only `tickets/` to the validated source | Proven |

Not tested: the button press and the new line on an installed build with the
fix (none exists). More evidence requested: none. User check: not needed.

### Release decision

**Beta.** The founder, 2026-12-14 (requirements DEC-1): "after it's fixed though
then we can release a new beta they are no user for the beta".

The range since v1.5.17-beta.2 holds this fix, module-dependency-r5-trace-types
(literals replaced by constants of the same values) and ticket files of
autobyteus-830. No ticket in it has a "What you need to do" section.

**Codex.** A plain `codex exec` on 2026-12-14 was refused: usage limit, reset
2026-12-19 11:26. The beta.2 waiver covered that release only. A waiver for this
beta was asked of the founder through the Solution Designer.

### Repository finalization

Ticket branch pushed at `912763fb8c`; merged `--no-ff` from
`finalize/autobyteus-840-windows-follow-ups` as `f46baa9511` and pushed to
`personal` (tree equal to the ticket branch's). Secret Gate passed before both
pushes. The ticket folder stays in `tickets/in-progress/` (parts 2 to 5).

### Checks before tagging, on `f46baa9511`

| Check | Result |
| --- | --- |
| Licensing, artifact hygiene | Passed |
| Secret Gate `v1.5.17-beta.2..HEAD` | Passed (37 commits) |
| Desktop signing readiness | Passed (witness v1.5.17-beta.2, run 49235763400) |
| Extensions catalog | Passed: keys equal, release `catalog` complete, lists `voice-input` |
| Applications listing | Passed: keys equal, built node prints `status: verified`, 2 entries |
| Release smoke | **Only Codex failed** (3 of 3, usage limit until 2026-12-19); Claude 3/3, Grok 3/3, Antigravity 2/2, AutoByteus 2/2 passed |

[Smoke summary](evidence/DEL-01-release-smoke-f46baa9511.txt).

**Release: held before tagging** until the founder waives Codex for this beta.
Nothing is tagged.

### Codex waiver

The founder, 2026-12-14, relayed by the Solution Designer (requirements DEC-3):
"of course I waive codex". Only the three Codex rows failed; every other row
passed, and the beta's notes name the gap. Four later docs-only commits of the
Solution Designer (`8ccd43e5c5`, `09880195b8`, `e9d3eb18ad`, `6b662fb43d`: DEC-3,
DEC-4, the FU-792-11 findings and FU-840-01) were merged as `383c36b29c`. The
tagged commit differs from the smoke-tested `f46baa9511` only in `tickets/` and
the version in `autobyteus-web/package.json`.

### Tag, pipelines and published files

**Release: completed.** `v1.5.17-beta.3` (annotated) at release commit
`f386c171d3309e7760da1848fb05b5db63853d22`, a
[pre-release](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.17-beta.3).
Stable is still v1.5.16. Tickets in the range: this one (part 1),
module-dependency-r5-trace-types and autobyteus-830 (ticket files only); none has
a "What you need to do" section.

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 49262025321 | Success, attempt 1 |
| Android APK Release | 49262025289 | Success, attempt 1 |
| iOS App Store Connect Release | 49262025280 | Success, attempt 1; uploaded to TestFlight |
| Server Docker Release | 49262025303 | Success, attempt 1 |

No failed job. Published files checked:

- 30 of 30 expected, all `uploaded`. The four `latest*.yml` (10:40:03Z) are
  newer than all six server files (10:19Z to 10:20Z).
- Windows Linux archive, from the published release with the app's own
  `WslArchive` (run by Node on this Mac): 2,433,233,172 bytes, `767b071b…`; part
  001 1,900,000,000 bytes, `5b75719d…`; part 002 533,233,172 bytes, `a6c90e0d…`.
  Every part and the joined file passed. Not an install on Windows.
- The Windows `.exe` downloaded: SHA-512 equal to `latest.yml`. The macOS sizes
  in `latest-mac.yml` equal the uploaded files.
- Docker Hub: `autobyteus/autobyteus-server:1.5.17-beta.3` for amd64 and arm64
  (`sha256:9821536e…`), `:beta` moved to it, `:latest` unchanged.
- Notes: "Known gap in this beta" (Codex) put above the generated notes; the
  repeated "Full Changelog" line kept once.

### After the release

- User's checkout (`autobyteus-workspace-superrepo`, `personal`): fast-forwarded
  to `1471c10a08` after the merge, and once more after this record is pushed.
- Ticket worktree and ticket branch (local and remote): kept for parts 2 to 5.
  The remote branch holds this delivery's commits, which the local one lacks:
  merge `origin/personal` into the ticket branch before its next push.
- Delivery worktree, `delivery/` and `finalize/` branches, scratch and downloads:
  removed after this record is pushed.

**Final status: Delivery Completed for part 1.** The ticket stays open.

## DR-002 · Parts 2 to 4 (840-F3, Linux layer update, 840-F4) · 2026-12-14

Scope: merge parts 2 to 4 into `personal`. A release only on the founder's word
(code review: "No release without the founder's approval"). Medium / High,
reviewed route: source review CRR-001 (Pass 9.95), test-code review CRR-002 (not
applicable, no durable test changed).

### Release guide

`RELEASE.md` at the repository root, last changed `e66d99f7f4`, the same as for
DR-001. Deviations: none. Proposed guide fixes: none.

### Integration refresh

- `origin/personal` checked at `76002e753d` (merge base `6b662fb43d`): incoming
  module-dependency-r6-interrupt-event, the 1.5.17-beta.3 version, one packaging
  doc change and tickets. No file changed on both sides.
- Merged into `delivery/autobyteus-840-parts-2-4` as `5465e547c6`; no conflict.
- Rerun plan: the merged product files equal the tree API/E2E built and tested
  (`git diff 51c036ad56 5465e547c6 -- . ':!tickets'` is empty). No code rerun;
  API/E2E's build runs and PC results stand.
- Run on the merged tree: `pnpm install --frozen-lockfile --offline`,
  `check_licensing.py`, `check_repository_artifact_hygiene.py`,
  `pnpm check:test-catalog` (3595 files, 65 groups), Secret Gate on
  `origin/personal..HEAD` (22 commits): all passed.
- Afterwards only documents: this delivery's docs commit `38682bb8d6` and the
  Solution Designer's `94b5ccadc1`, merged as `5ac05bc94e`.

### Verification

Evidence judged **sufficient**. Relied on the execution report's proof table
(API-REV-002, 94.6%) and these files, opened: the API-840-10, -11 (both logs and
the screenshot), -09, -12 (all-users and declined), -07 and -15 files, and
implementation's IMP-16, -18 and -23.

| AC | Cases | What I saw | Judgement |
| --- | --- | --- | --- |
| AC-4 | API-840-11 | Before: `xfce4-panel` after 134 s, `xrdb` waiting on `127.0.0.1:6099`. After, mirrored: 1, 1, 2 s; NAT: 1 s; the screenshot shows the desktop under Computers | Proven |
| AC-5 | API-840-13, -14 | Tests | Proven |
| AC-6 | API-840-07, -08, -13 | Build-only runs succeeded; no file under `docker/` outside `wsl/` differs | Proven |
| AC-7 | API-840-10 | Layer mark none, then `76c7a5d9…`; 26 of 27 data files identical, the 27th is the server's running-runs list | Proven, on a setup made from beta.3's archive |
| AC-8 | API-840-10, -14 | "unchanged" on both later starts | Proven |
| AC-9 | API-840-13, -14 | Tests, the method the criterion names | Proven |
| AC-10 | API-840-09, -07 | The installer's layer id equals the checkout's; 0 CR bytes | Proven, on build-only artifacts |
| AC-11 | API-840-12 | Per user: no window, back in 17 s. All users: the permission prompt, back 20 s later with normal rights. Declined: result 1223, app unchanged and closed | Proven except "the in-place server update follows" |
| AC-12 | API-840-13, -07 | Suites passed | Proven |

API-840-15 also closes DR-001's untested item: the founder pressed "Restart now"
on the released beta.3 and the PC restarted and reopened AutoByteus.

Not tested: AC-11's server update after the app update (needs a published newer
version; the code is unchanged and worked from beta.2 to beta.3 on the founder's
PC). More evidence requested: none. User check: not needed. Accepted unverified
risks: none.

### Release decision

**Not decided.** Asked of the founder through the Solution Designer: a beta
(v1.5.17-beta.4) now, and a Codex waiver for it (usage limit until 2026-12-19
11:26). Nothing is tagged.

### Repository finalization

- Ticket branch pushed at `7cdd9a225e`.
- `origin/personal` had moved to `6089fe93b0` (autobyteus-839 ticket records only; no product file, no overlap): nothing reruns.
- On `finalize/autobyteus-840-windows-follow-ups` from it: autobyteus-792's closing records merged as `5bf59f2519`, this delivery `--no-ff` as `9f6359f1f8`.
- Gates on that state: hygiene, licensing, test catalog (3595 files), Secret Gate (31 commits): passed. Pushed to `personal`; no workflow run was triggered.
- The ticket folder stays in `tickets/in-progress/`.

### After the merge

- User's checkout: fast-forwarded after this record is pushed (result in the terminal message).
- Ticket worktree and ticket branch (local and remote): kept. The remote branch holds this delivery's commits, which the local one lacks: merge `origin/personal` into the ticket branch before its next push.
- Delivery worktree, `delivery/` and `finalize/` branches and scratch: removed after this record is pushed.

**Status: merged; not released.** The beta waits for the founder's word.

### Release (the founder's word, 2026-12-14)

This replaces "Not decided" and "not released" above. Requirements DEC-10: the
founder, directly to delivery: "Release beta please waive codex", then "And possibly grok". Read as:
release v1.5.17-beta.4, waive Codex, and waive Grok only if it refuses on its
usage limit; this release only. **Grok passed, so no Grok waiver was used.**

Tickets in the range since v1.5.17-beta.3: this one (parts 2 to 4) and
module-dependency-r6-interrupt-event; autobyteus-792 and -839 are ticket files
only. None has a "What you need to do" section.

#### Checks before tagging, on `eb703e6295`

| Check | Result |
| --- | --- |
| Licensing, artifact hygiene | Passed |
| Secret Gate `v1.5.17-beta.3..HEAD` | Passed (61 commits) |
| Desktop signing readiness | Passed (witness run 49262025321) |
| Extensions catalog | Passed: keys equal, release `catalog` complete, lists `voice-input` |
| Applications listing | Passed: keys equal, built node prints `status: verified`, 2 entries |
| Release smoke | **Only Codex failed** (3 of 3, usage limit, waived). Claude 3/3, Grok 3/3, Antigravity 2/2, AutoByteus 2/2 passed |

[Smoke summary](evidence/DEL-02-release-smoke-eb703e6295.txt).

#### Tag, pipelines and published files

`v1.5.17-beta.4` (annotated) at release commit
`86b9de4161942a96b6085bc472e8c4d4271ec715`, pushed 2026-12-14 13:46 CET; it
differs from `eb703e6295` only in the version in `autobyteus-web/package.json`. A
[pre-release](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.17-beta.4);
stable is still v1.5.16.

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 49289568497 | Success, attempt 2 |
| Android APK Release | 49289568453 | Success, attempt 2 |
| iOS App Store Connect Release | 49289568696 | Success, attempt 3; uploaded to TestFlight ("UPLOAD SUCCEEDED with no errors") |
| Server Docker Release | 49289568345 | Success, attempt 1 |

Failed jobs, all the platform's; nothing in the repository was changed:

| Job | Log | Action |
| --- | --- | --- |
| Android, Build APK | `repo.maven.apache.org … Received status code 429 from server: Too Many Requests` | `rerun --failed`: success |
| Desktop, Build macOS ARM64 (cancelled after 15 min, no step run) | `The job was not acquired by Runner of type hosted even after multiple attempts` | Rerun of the job once the run had ended, as the founder also asked: success, and the release was published |
| iOS, Archive And Upload (cancelled after 15 min, no step run) | the same message | Rerun of the job; still queued after 9 minutes, so on the founder's request ("Maybe you can retrigger the iOS archive and upload?") cancelled before any machine had it and triggered again: success |

Published files checked:

- 30 of 30 expected, all `uploaded`. The four `latest*.yml` (13:41:35Z or later)
  are newer than all six server files (13:02:04Z or earlier).
- The Windows `.exe`: SHA-512 equal to `latest.yml`. The macOS sizes in
  `latest-mac.yml` equal the uploaded files.
- Windows Linux archive, downloaded with the app's own `WslArchive`:
  2,433,241,542 bytes, `29ceb7c2…`; part 001 1,900,000,000 bytes, `9faf057f…`;
  part 002 533,241,542 bytes, `32a35470…`. Every part and the joined file passed.
- **AC-10 on the published files:** the layer in the installer and the mark in
  the archive are both `76c7a5d939e586fdd78188da69b357324ec9ae13728b62ebf350cd0ea25484d2`,
  the validated id; the installer's layer files equal the tagged source, with no
  carriage return.
- Docker Hub: `autobyteus/autobyteus-server:1.5.17-beta.4` for amd64 and arm64
  (`sha256:c89eecfd974b…`), `:beta` on the same digest, `:latest` unchanged.
- Notes: "Known gap in this beta" (Codex) added; one "Full Changelog" line kept.

Not tested: the update from beta.3 to beta.4 on a real PC (AC-11's last clause).
The founder's PC is the first place it can be seen.

After publishing, the founder's Mac updated itself to v1.5.17-beta.4 and restarted
(platform notice, 14:17 UTC). That shows the macOS update, not the Windows one.

**Status: merged and released as a beta.** The ticket stays open.

## DR-003 · Task closed (DEC-13) · 2026-12-14

- **Scope.** Merge the closing documents, archive the ticket, remove its worktree and branches. No release (the founder asked for none). `RELEASE.md` unchanged.
- **Integration.** `origin/personal` `2bd95c6998` (autobyteus-101, devkit and ticket files) and the ticket branch `c2889aa0cd` (documents only) share no file: nothing reruns. Merged `--no-ff` as `fad7f28867` on `finalize/close-840`; the ticket moved to `tickets/done/`.
- **Verification.** AC-11's last clause is proven on the founder's PC (investigation-notes P-11, receipt-verification-parts2-4.md addendum). Nothing else about the delivered code changed.
- **Cleanup**, done right after this record is pushed: the ticket worktree (ignored build and test leftovers only), the local and remote `codex/autobyteus-840-windows-follow-ups` and the `finalize/` branch.
- **Final status: Delivery Completed; the Task is closed.**
