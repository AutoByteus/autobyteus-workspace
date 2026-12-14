# Delivery report — autobyteus-792

## DR-006 · Closing records after FU-792-11 · 2026-12-14

- **Records.** `2098e20ab0`, `cec5fe7bf3` and `3fc68eab53` merged as `5bf59f2519`, pushed to `personal` with `9f6359f1f8`. Every file changed on the branch is identical in the merge; `personal`'s later delivery records are kept.
- **Checked before publishing** (the repository is public): Secret Gate passed; the 32 new pictures opened, because the gate does not read images: no key, pairing code, QR code, email address or tailnet name. The JPEGs carry no location (one camera photo names the phone model). The PC and Windows account names they show were already in published ticket files.
- **Beta.2 notes.** One line was added on 2026-12-14 under "Known gap in this beta", approved by the Solution Designer: "On Windows, if Restart now shows an error during the first start, restart the PC yourself from the Start menu." Notes only; tag and files unchanged.
- **Cleanup.** The ticket worktree (only build and test leftovers in it), the local branch and the remote branch `codex/autobyteus-792-windows-computer-engine` (at `f42083a36b`, contained in `personal`) are removed.
- **Open from the run**, tracked in autobyteus-840 (requirements, Phasing): 840-V1 to V3 and 840-F5.

## DR-005 · Part B final delivery · 2026-12-14

Large / High, reviewed route. Candidate: ticket branch after IR-014
(`7def4fb3e0`), API-REV-011, CRR-017 and CRR-018. Release guide: `RELEASE.md`
at the root (as this branch changes it, merged as `b6882cd23a`). Deviations:
none.

### Integration refresh

- origin/personal checked at `a3492e07f0`; it had advanced (6 commits since the
  validated base). Merged into the ticket branch as `7e3e4b2a23`; no conflict.
  No checkpoint needed: the candidate was already committed.
- Rerun plan, by what the incoming commits touch (TESTING.md one line, the
  server's `tsconfig.tests.json` paths, ticket files):
  `pnpm -C autobyteus-server-ts typecheck` passed (production 0, tests 848 in
  275 files, equal to the baseline; load average about 38-44);
  `pnpm check:test-catalog` passed (3588 files, 65 groups);
  `python3 scripts/check_licensing.py` and
  `python3 scripts/check_repository_artifact_hygiene.py` passed. All web,
  Electron, starter, WSL and CI results of API-REV-011 stand.

### Verification

Evidence judged **sufficient**. Relied on: the execution report's proof tables
for API-REV-010 (real Windows 11 PC) and API-REV-011 (the merged tree), the
final confidence 95.1%, and these files, opened and read:
`B-NET-010-clean.log`, `-reopen.log`, `-switch.log`, `-switch-note.png`,
`B-PC-010-ready.log`, `-first-holder.png`, `B-PC-007-isolation.log`,
`B-PC-009-idle.log`, `B-ART-010-cleanup.log`, `B-UI-011-card-en.png`.

| AC | Judgement | Basis and limit |
| --- | --- | --- |
| B1 | Proven (DEC-022) | First install to ready on D: with a test artifact; the real release retrieval is checked at the beta |
| B2 | Accepted Risk (DEC-023(c)) | WSL was already on; FU-792-11 |
| B3, B8 | Proven, reused | Only loopback server listeners, uid vncuser, only the shared mount; mount code unchanged |
| B4 | Proven | The app chose D: |
| B5 | Proven for reopen and restart | 4 to 14 s; the version switch waits for a newer beta (DEC-022) |
| B6 | Proven | Quit exits 0 and the Linux stops; the nested part waits for 800 |
| B7 | Proven | The PC's other distributions unchanged; no rule or `.wslconfig` left |
| B9 | Proven | Port holder shown and recovered on the real PC; the newer button text only with a stubbed bridge |
| B10 | Accepted Risk (DEC-023(c)) | FU-792-11 |
| B11 | Proven; Linux x64 app not run | All platforms build; the Mac and Linux arm64 apps and the arm64 server container run (API-REV-012); x64 Linux only built, its packaged server starting in CI |
| B12 | Proven | Installer 144,280,580 B, no `resources/server` |
| B13 | Proven (DEC-025) | Reused |
| B14 | Proven (DEC-022) | Archive check on the runner; completing a provider sign-in untested |
| B15 | Proven | Saved, restarted, unpaired Mac refused 403, back to NAT; Docker, Tailscale, automount accepted (DEC-024/025) |

No user check needed. More evidence requested: none.

### Release decision

**Beta.** The founder, DEC-016: "for this ticket, we need to do a beta release".
Stable release, the devkit's npm publication and the engine's catalog entry are
separate decisions and are not taken here.

### Finalization and release

**Repository finalization: completed.** Ticket archived to
`tickets/done/autobyteus-792-windows-computer-engine/`; ticket branch pushed at
`f42083a36b`; merged `--no-ff` from `finalize/autobyteus-792-windows-computer-engine`
as `b6882cd23aeb8a0b4349c6494e119f317cfdb5fb` and pushed to `personal`. Secret
gate passed on `origin/personal..HEAD` before both pushes.

**Release: held before tagging at first** by the Codex rows below; tagged and
published afterwards (*Tag, pipelines and published files*). Version:
`v1.5.17-beta.2`.

Checks before tagging on `b6882cd23a`:

| Check | Result |
| --- | --- |
| Licensing, artifact hygiene | Passed |
| Secret gate `v1.5.17-beta.1..HEAD` | Passed (278 commits) |
| Extensions catalog | Passed: keys equal, `catalog` release complete, lists `voice-input` |
| Applications listing | Passed: keys equal, built node prints `status: verified`, 2 entries |
| Desktop signing readiness | Passed (witness v1.5.17-beta.1, run 49203681762) |
| Release smoke | **Failed**: Claude 3/3, Grok 3/3, Antigravity 2/2, AutoByteus 2/2 passed; Codex 0/3 |

[Summary](evidence/DEL-B-release-smoke-b6882cd23a.txt). The three Codex cases
were refused with the account's usage limit, reset 2026-12-19 11:26. A plain
`codex exec` in an empty folder was refused the same way, so the failure is the
platform's (quota), not ours. Since v1.5.17-beta.1 the only server change on the
path of an agent run is the external runtimes' memory writer (autobyteus-98
round 4); Claude and Grok passed through it.

`RELEASE.md`, Release smoke check: no tag while a runtime cannot run; wait for
the reset, or the user waives that runtime and the waiver is recorded. No waiver
exists. The founder's decision is needed:

1. waive Codex for this beta (recorded here, listed in the release notes as a
   known gap), then tag at once; or
2. wait for the reset on 2026-12-19, or buy Codex credits, then rerun the check.

**Codex waiver (2026-12-14).** The founder, asked in the delivery run: "Waive for
codex of course but wait API e2e provide the evidence for Linux". Codex is waived
for this beta: only its three rows failed, every other row passed, and the notes
name it as a known gap.

**Linux evidence, which the founder asked for before the tag: received and
judged sufficient.** API-REV-012, Pass 95.0% (API/E2E commit `1bb43a9660`,
merged as `26e7c7b236`). Opened: `B-LINUX-012-desktop.log`, `-upgrade-new.log`,
`-docker.log`, `-env.log`, and the screens `-desktop-1-first-start.png` and
`-desktop-4-port-conflict.png`. They show the CI ARM64 AppImage starting with no
data, restarting, naming the program that holds port 29695 and recovering, and
quitting with exit 0; the v1.5.17-beta.1 data kept after the upgrade; and the new
arm64 server image started by the public launcher, healthy again after
`docker restart`, its 20 starter files equal to the merged commit. Not shown:
the x64 Linux app and image running, a GNOME desktop, the first-run dialog's
Install path (unchanged code), any provider or agent run on Linux.

The release smoke result for `b6882cd23a` stands for the tagged commit: only
files under this ticket's folder differ.

### Tag, pipelines and published files

**Release: completed.** `v1.5.17-beta.2` (annotated) at release commit
`c1610584f068378db92d18791448a48ca588f413`, made by the release script (only
`autobyteus-web/package.json` changed). Published as a
[pre-release](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.17-beta.2);
Stable is still v1.5.16.

| Workflow | Run | Result |
| --- | --- | --- |
| Desktop Release | 49235763400 | Success on attempt 2 |
| Android APK Release | 49235763413 | Success on attempt 2 |
| iOS App Store Connect Release | 49235763446 | Success, attempt 1; uploaded to TestFlight |
| Server Docker Release | 49235763397 | Success, attempt 1 |

Failed jobs, triaged:

| Job | Log line | Classification, action, result |
| --- | --- | --- |
| Android, Build Android APK (151471133524) | `Could not GET 'https://repo.maven.apache.org/maven2/org/jetbrains/kotlin/kotlin-stdlib/2.0.21/kotlin-stdlib-2.0.21.pom'. Received status code 429 from server: Too Many Requests` | Platform (Maven Central rate limit). Failed job rerun; passed, APK published |
| Desktop, Publish GitHub Release (151483858844) | `##[error]Upload body timed out due to inactivity` | Platform (upload to GitHub). Failed job rerun once to decide; passed, the half-uploaded arm64 DMG replaced, updater files published |

Observation: that publish job uploads every binary at once, from this release
also the 2.4 GB Windows Linux archive (one part 1.9 GB). Nothing was changed; a
second such timeout is ours.

Published files checked:

- 30 of 30 expected, all `uploaded`. The four `latest*.yml` (08:08:30Z) are
  newer than all six server files (07:46Z).
- **Windows Linux archive, from the published release with the app's own
  `WslArchive`** (bundled from `electron/windows/wslArchive.ts`, run by Node on
  this Mac): 2,433,237,263 bytes,
  `875d3bb83ceafd6bdfc5103b55c04685924fa8b892c5d5b12d2670415a00a592`; part 001
  1,900,000,000 bytes, `dae54c914469dd1061d8efc2146ff9fb375c0c7ea31517a52dcd0ee686faa0d7`;
  part 002 533,237,263 bytes,
  `62d4a1f3f75b58bee87f638d4ca6bce1dad5c72d5dd6ebe0b1089542e041854a`. Every part
  and the joined file passed (391 s). This is the retrieval AC-B1 left to the
  beta; it is not an install on Windows.
- The arm64 DMG and the Windows `.exe` downloaded: SHA-512 equal to
  `latest-mac.yml` and `latest.yml`. The sizes in the updater files equal the
  uploaded files.
- Docker Hub: `autobyteus/autobyteus-server:1.5.17-beta.2` for amd64 and arm64
  (`sha256:9bbd50c1…`), `:beta` moved to it, `:latest` unchanged (1.5.16).
- Notes: "What you need to do" and "Known gap in this beta" (autobyteus-792
  only) put above the generated notes. Each publish step had appended the same
  "Full Changelog" line (three copies); one is kept.
- Seen on a real desktop: this Mac's installed AutoByteus updated to
  1.5.17-beta.2 and restarted at 08:13 UTC (platform notice; its `Info.plist`),
  and this delivery run resumed afterwards. The restart cut off the first
  archive download, which was repeated from empty.

### After the release

- **User's checkout** (`autobyteus-workspace-superrepo`, `personal`):
  fast-forwarded `b8485fcf1b` to `3ffdc89654` after the merge, then to
  `90f0c0c3df`, its 50 uncommitted entries unchanged. It is fast-forwarded once
  more after this record is pushed.
- **Ticket worktree and branch: kept, in use.** From 08:19 UTC API/E2E has been
  working there (FU-792-11, a clean-machine run on the founder's Windows PC set
  up by the Solution Designer): `api-e2e-test-progress.md` and
  `evidence/FU-792-11-CM-0-state.log` are uncommitted. Removing the worktree
  would destroy that work. **Open:** when that run is reported, bring its
  records into `personal`, then remove the worktree, the local branch and the
  remote branch `codex/autobyteus-792-windows-computer-engine`.
- The finalize worktree and its local branch, the scratch and download folders:
  removed after this record is pushed.

**Final status: Delivery Completed**, with the one cleanup item above open.

---

## Part B · DEC-023(a) IR-014 branch checks · 2026-12-14

**Build-only passed.** [Detailed receipt and digests](evidence/DEL-B-CI-r8.md)
at `7def4fb3e0`, reviewed in CRR-017, with `origin/personal` `b8485fcf1b`
merged. Desktop 49225904656, Server Docker 49225908790 and the verify-only
SDK run 49225895207 passed on their first attempts. Chromium opened the local
sign-in page and all three loopback listeners belonged to the server. Sent
API/E2E the fresh Windows 16723711963 and WSL 16723344143 pair. This checks CI
only. No separate signing, tag, publication, release or merge into `personal`.

The earlier delivery round on this day is also recorded here: the base refresh
after CRR-016 was blocked by test-only merge conflicts (Local Fix, sent to
`/implementation_engineer`), which IR-014 resolved in `17e97c25ce`.

## Part B · DEC-023(a) IR-013 branch checks · 2026-12-14

**Build-only passed.** [Detailed receipt and digests](evidence/DEL-B-CI-r7.md)
at `ab74281aeb`, reviewed in CRR-015. Desktop 49205296751 and Server
Docker 49205299916 passed on their first attempts. Chromium opened the
local sign-in page and all three loopback listeners belonged to the server.
Sent API/E2E the fresh Windows 16715340040 and WSL 16715017259
pair. Retained the unchanged SDK result. This checks CI only; Windows
runtime testing is separate. No separate signing, tag, publication, release
or merge.

## Part B · DEC-023(a) IR-011 branch checks · 2026-12-13

**Build-only passed.** [Detailed receipt and digests](evidence/DEL-B-CI-r6.md)
at `110d507787`, reviewed in CRR-012. Desktop 49147711947 and Server
Docker 49147715603 passed on their first attempts. Chromium opened
the local sign-in page and all three loopback listeners belonged to
the server. Sent API/E2E the fresh Windows 16691196377 and WSL 16690862324
pair. Retained the unchanged SDK result. This checks CI only; Windows
runtime testing is separate. No separate signing, tag, publication,
release or merge.

## Part B · DEC-023(a) IR-010 branch checks · 2026-12-13

**Build-only passed.** [Detailed receipt and digests](evidence/DEL-B-CI-r5.md)
at `c1d87651fd`, reviewed in CRR-010. Desktop 49138647100 and Server
Docker 49138649896 passed on their first attempts. Chromium opened
the local sign-in page and all three loopback listeners belonged to
the server. Sent API/E2E the fresh Windows 16686579720 and WSL 16686623106
pair. Retained the unchanged SDK result. This checks CI only; Windows
runtime testing is separate. No separate signing, tag, publication,
release or merge.

## Part B · DEC-023(a) IR-009 branch checks · 2026-12-13

**Build-only passed.** [Detailed receipt and digests](evidence/DEL-B-CI-r4.md)
at `05604f6fe0`, reviewed in CRR-008. Desktop 49128267056 and Server
Docker 49128269929 passed. The previous WSL archive blocker is resolved
in this run: Chromium opened the local sign-in page and all three
loopback listeners belonged to the server. Sent API/E2E the fresh
Windows 16682561634 and WSL 16682292622 pair. Retained the unchanged
SDK result. This checks CI only; Windows runtime testing is separate.
No separate signing, tag, publication, release or merge.

## Part B · DEC-023(a) IR-008 branch checks · 2026-12-13

**Build-only blocked.** [Detailed receipt](evidence/DEL-B-CI-r3.md) at
`cee95ba020`. Desktop 49124166445, [WSL job 151112487998](evidence/DEL-B-CI-r3-wsl.md)
lines 1585–1586, 1600–1601: six-program check passed, then Chromium
reported “No usable sandbox!”; the sign-in check timed out. Ours:
archive-check environment. Sent to API/E2E for reproduction and routing.
No same-SHA retry. No WSL upload and **no matched pair**. A corrected
build is needed; do not substitute the prior image. Server Docker
49124169120 passed. Retained SDK verification. No tag, release,
publication or integration into `personal`.

## Part B · DEC-023(a) corrected Desktop check · 2026-12-13

**Build-only passed.** [Run 49116622140 and artifact receipt](evidence/DEL-B-CI-r2.md)
at `ace5b3d1dd` (IR-007 / CRR-004) supersedes the earlier Linux CI
failure. Both architectures passed 84/84, including the reviewed
workflow check. All six build jobs succeeded. Sent the corrected
Windows and WSL pair to API/E2E for API-REV-005. Retained the unchanged
Server Docker and SDK results. No publication, tag, merge or delivery.
The CI result does not establish Windows PC behavior.

## Part B · DEC-023(a) branch checks · 2026-12-13

**Build-only, blocked before delivery.** [Detailed receipt, job links and
artifact IDs](evidence/DEL-B-CI.md) at the committed branch revision
`ae327b1f13`. Desktop 49112241661: both Linux jobs 151074880880 and
151074880941 failed the repository drift check at
`desktop-signing-witness.test.mjs:81` (83/84 each):
“Signing code at the commit to tag is not the latest reviewed version:
.github/workflows/release-desktop.yml.” Ours: reproduced on this revision,
not the base. Routed to API/E2E; pre-CI local gate recorded in `29c4a1db2d`.
No retry or change to the trust record by Delivery. Review and correct
the workflow witness before a fresh desktop build-only run.
Windows and WSL artifacts supplied for isolated testing. Server Docker
49112254036 and SDK 49112239201 passed. No tag, release, publication or
integration into `personal`; ticket stays active.

## DR-003 · Part A2 only — Ubuntu boot (SR-003)

**Completed: independent extensions main integration.** Small / Low, direct;
architecture, code and post-test reviews Not Applicable. REQ-A3, AC-A5,
SR-003 and DEC-010. IR-003 on codex/autobyteus-792-netplan at
8b1482dc2be817ffb62d5efb911100964f44d036. API-REV-003 evidence at
90604e9f614adb241d7985f388d8f9f8b44571b9 on the active workspace branch.
No Part B approval or Windows work in this round.

### Integration and verification from evidence

Both worktrees clean at entry. Fetched extensions origin/main 331725ecd9
and workspace origin/personal 631ac539d6. Both were ancestors; zero
incoming commits. No merge conflicts, checkpoint, base-impact reruns or
fresh VM exercise by delivery. Inspected the two-file change, boot probe
and receipts below (relative to evidence/), not just the review score.
API-REV-003 72.5% repository → 95% final. The repository alone cannot
prove guest behavior. Required broader validation completed; **AC-A5
proven**, no outstanding evidence gap or manual acceptance required.

- IMP-10 reproduced the prior YAML omission, not a Mac boot failure.
  IMP-11: pinned Lima 2.3.1 validated both vm.yaml and the instance
  lima.yaml. The string `"true"` is under param. Containerd system/user
  remain disabled and containerd still follows mounts. Same writer at
  setup, in-place update and normal start.
- A-PINS.log verifies all five archives. A-BOOT-pair.log shows contract 4,
  server SHA-256 2f70509f8931a1f2c2b7632f52a1da3e6cc90729df7d412d4571b7b498b5cffc,
  matching the reviewed source. Apple silicon, vz, Ubuntu 26.04, no
  shared folders, isolated test data. Same disk device 16777233, inode
  914826723 and birth time; same image. First setup transferred four
  files; only Docker Engine changed on update. Guest Docker answered
  29.10.1 then 29.10.2. Both hooks returned ready and stopped.
- These are the two boot intervals on the **same replacement disk**,
  timed between VM start and Docker installation/update progress events,
  not whole-hook durations. Both compared to 180 s per AC-A5 (first
  creation's internal deadline is 600 s). Load figures are one-minute
  averages at the beginning and end of each interval.

| Phase and receipt | Boot | Load | Boot ID prefix | Guest observation |
| --- | ---: | --- | --- | --- |
| First, A-BOOT-pair-first.log | 15.2278 s | 26.55 → 23.14 | 1bc8fc879ffc | optional: true; wait-online skipped at 3.551841 s |
| Update, A-BOOT-pair-update.log | 6.1062 s | 21.93 → 20.81 | c5b2e30c42fa | optional: true; wait-online skipped at 3.046712 s |

Both serial streams contained 618 new bytes, distinct hashes, one Ubuntu
banner each and zero failure matches. The sparse streams alone do not
explain the absence of a wait. Each boot-specific journal explicitly
shows the skip; Result=success and the service start timestamp was zero.

A-BOOT-preflight.log records a process-matcher error before Node.
A-BOOT.log: an earlier install succeeded, then the observer looked for
diffdisk and got ENOENT. No update on that fixture; no mixing results.
DEC-010 authorized one heavy run at a time without a load wait, including
a fresh pair after the observer correction. This was not an evidence
waiver. Both test machines and exact scratch roots removed, no remaining
VM/client processes. This proves one pair, not the cause of SKL-11 or
Linux/Windows performance.

AC-A1…4 stand by impact: IMP-12 51/51 including #4 and 21 nested
cases, none skipped. Count the validator case once. #14–17 cover the
770 exception, refusals and selective update; #18–20 cover start and
mounts. Retain DR-002's packed record proof and IMP-02's unaffected 37
non-engine tests. IMP-13 corrected 500 effective / 586 nonblank lines
unchanged. No migration, ownership or contract change. A-ART-r3 passed.

### Scope and release decision

Independent extensions main only per SR-003. Workspace RELEASE.md at
631ac539d6, AutoByteus Extensions section and extensions README, no
deviation. No tag, release, signing, production catalog change,
publication, rollout or deployment. No rollout to reverse. If needed,
correct the isolated YAML change on main rather than undoing Part A's
record protections. Linux must rebase and test its own x64 description.
Leave codex/autobyteus-792-windows-computer-engine active for Part B;
no workspace target change, archive, checkout update or cleanup due.

### DR-003 results — 2026-12-13

- After verification, refreshed both bases again. No incoming changes.
  The only delta after 8b1482dc2b was README.md. Confirmed the three
  changed names portable, git diff --check clean, no manifest or catalog
  changes. Gitleaks on origin/main..HEAD with the workspace .gitleaks.toml
  and --redact passed before both branch and target pushes.
- Pushed codex/autobyteus-792-netplan, re-fetched main, checked ancestry
  and remote SHA, then pushed the linear fast-forward of 331725ecd9 to
  **c279b6aa56a791280c6424fb7d74684b047e7d0b**. Confirmed by git ls-remote.
  Use this extensions main hash for the Linux rebase and 801. No workflow
  for the SHA at check, no tag or dispatch.
- /Users/normy/autobyteus_org/autobyteus-extensions on main updated
  with git merge --ff-only origin/main to the same SHA, clean before and
  after. Package and tests match 8b1482dc2b. After exact SHA and clean
  tree checks, removed the merged netplan branch remotely and locally
  and its temporary worktree. No active background work. The workspace
  ticket and its branch remain open; only local ticket records changed.

---

## DR-002 · Part A corrective delivery (SR-002)

**Completed: corrected independent merge. DR-001 / d46741823d is
not clearance for Linux or 801.** Linux SR-014 showed that the previous
design matched any pins object without a top-level image, exposing kept
machines to deletion. SR-002 supersedes that rule; no reverting to it.

Small / Low, direct; independent reviews Not Applicable. IR-002:
b6c7c1d558428de8822fea1313fa40e18e2e548c and test-only
5b097d97b5347cc5144d03ff65b84545239997be. API-REV-002 records:
f2a7795ef60879d684d3d36e19f6548bda452147. Both worktrees clean at entry.
Fetched origin/main d46741823d and workspace origin/personal 631ac539d6;
both already ancestors of their respective branches. No new base commits,
conflicts, checkpoint or impact rerun. README only after tested candidate.

### Evidence judgment

Inspected the code and tests, linux-sr014/finding.md and the following
receipts under evidence/. **All Part A criteria proven.** API-REV-002
93.3% repository → 95% final, required broader packed validation completed.
No accepted gap or remaining owner check.

| Criterion | Evidence and result |
| --- | --- |
| AC-A1 | IMP-05-incomplete.log reproduces the prior missing rejection. IMP-08-record.log: all 21 subcases of #14 passed, including injected EIO on engine.json, real EACCES as uid 501, EISDIR, malformed and incomplete records. Identical message for install, status not ready and start. Checked assertions on bytes, disk, image, installed files, zero calls, log and progress. |
| AC-A2 | IMP-08 #11–16 and A-REC-r2.log cover all six reported shapes: three pins missing top-level image with and without replacing, empty pins, wrong key, null image pin, extra pin. No cleanup or transfer on status, start, update or same-version install. #17–21 also reject replacing for a hash, uppercase, short or array hash, and extra top-level field. IMP-06 #5 and #13 and packed ac4ed3d control confirm missing and genuine four-hash 770 still rebuild. |
| AC-A3 | IMP-06 #6–12, #16 and A-REC-r2: no download when unchanged. An interrupted update's actual marker with image removed refused; restoring complete bytes allowed engine-only retry with only engine-2.tgz available. Restart and stop preserved disk sentinel, image, CLI and Lima inode/hash. |
| AC-A4 | IMP-07: 500 effective / 586 nonblank lines, below 600. Only the server module and its tests changed in IR-002. A-REC-r2 SHA-256 58aed841c1c30190da5fdee922e54e00ded94c1b45a0c8a622fb8cb5694d5b91 matches local source. Contract 4 and existing C-2/C-D shapes unchanged. |

IMP-06 passed 29 engine tests; substitute IMP-08 for #14 on the final
test-only delta, not a second run of all 29. The other 37 package tests
stand from IMP-02 by impact. A-ART-r2 licensing and path hygiene passed.
Scripted Lima/Docker, real files and archive handling, not a VM, Windows
or Linux signoff. ENOENT and the exact legacy record intentionally still
allow destructive setup. This fix does not recover lost data or repair a
damaged record. No migration needed.

### Delivery scope

Workspace RELEASE.md at 631ac539d6, independent extensions README and
SR-002, no deviation. Extensions main only, linear as before. No catalog
change, release, signing, publication, deployment or rollout. No app or
Windows PC action. Keep the ticket, branch and worktree in progress for
Part B; no workspace merge, update of personal, or archive in this round.

### DR-002 results — 2026-12-13

- Re-fetched both targets unchanged after verification. Delivery added
  only README on 5b097d97b5. Verified checkout-safe names, git diff
  --check, no manifest or catalog delta, and a clean gitleaks scan of
  origin/main..HEAD with the workspace .gitleaks.toml and --redact
  before each push.
- Pushed codex/autobyteus-792-stamp-read; refreshed main, confirmed
  ancestry and remote SHA, fast-forwarded main from d46741823d to
  **331725ecd9e386cb82401c234de3f1ec026bae31**. Confirmed by
  git ls-remote. This supersedes DR-001 for Linux and 801. No
  workflow for this SHA when checked. No tag or publication.
- /Users/normy/autobyteus_org/autobyteus-extensions on main was clean,
  fast-forwarded with git merge --ff-only origin/main to the same hash,
  status unchanged. Confirmed package and tests equal 5b097d97b5.
  Removed the clean extensions stamp-read worktree and merged branch
  locally and on the remote after verifying identity and ancestry.
  No background tasks. The workspace ticket and worktree remain active
  on codex/autobyteus-792-windows-computer-engine for Part B.

---

## DR-001 · Part A — Computer Engine setup record (former 819)

**Completed: independent extensions main integration.** Small /
Low, direct route. Independent design, source and test reviews: Not
Applicable. SR-001 approved Part A; IR-001 9784eb741cf048fd11589029e6c7c284486cfa9d
and API-REV-001 ae7235e76e02c5f15c7d6442e989c1431de00205 passed.
Part B is separate and draft. Keep the ticket at
tickets/in-progress/autobyteus-792-windows-computer-engine on
codex/autobyteus-792-windows-computer-engine. No archive or personal
merge for this part (implementation-handoff-request.md, design-spec.md).

### Integration and evidence judgment

Fetched origin/main in autobyteus-792-stamp-read (43c5911aff) and
origin/personal in the ticket (631ac539d6). Both worktrees clean at
entry, both targets ancestors, zero incoming commits. No integration
merge, checkpoint or rerun needed. Delivery README is documentation
outside the package. The package code and tests remain byte-identical
to IR-001. No other workspace changes by delivery outside this ticket.

Inspected the source and tests and the following receipts under evidence/.
API-REV-001 93.3% after repository checks, 95% final. The broader
packed-module recovery probe was required and completed.

| Criterion | What the evidence shows | Judgment |
| --- | --- | --- |
| AC-A1 | IMP-01-reproduce.log shows the previous EISDIR deletion attempt. IMP-02-package.log #14–15 and tests/computer-engine.test.mjs:382–422 cover EISDIR, mode 000 at uid 501, invalid JSON, malformed pins and invalid present image. Install and start fail and status reports not ready with the same reason. A valid-record machine query failure still propagates. A-REC.log and A-REC.mjs: EACCES, zero commands or progress, partial file and four identities unchanged. Permission restoration alone returns ready. | Proven before any destructive cleanup. |
| AC-A2 | IMP-02 #3, #5 and #13 exercise setup with all files, interrupted setup with missing record, and a 770 pins object lacking image. #14 distinguishes invalid records. | Proven. Missing or 770 still permits a destructive rebuild by design. Never delete an unreadable record as a recovery measure. |
| AC-A3 | IMP-01 reproduced an unnecessary Lima fetch. IMP-02 #6–12, #16: no unchanged download; Docker Engine 2 only. A-REC: only engine-2.tgz available, interruption marked only engine, retry after eviction fetched that one file. Start/stop succeeded with the disk sentinel, image, CLI and Lima inode/hash unchanged. | Proven for update, no-op and retry. |
| AC-A4 | IMP-03-review.log: only index.mjs and its test at IR-001, 500 effective / 587 nonblank lines under 600. IMP-02 #1–3, #17; A-REC packed server SHA-256 f2cbc79d632f2f56a4fb173442b82cad144d6a465ff2a0598f7c9fd2d5583289 matches local source. | Proven. No C-2/C-D, version, manifest or catalog change. |

IMP-02 passed 66/66, none skipped. A-ART licensing and path hygiene
passed. Real filesystem, permissions, archive extraction and child
processes; scripted machine commands, simulated disk. Not a real VM,
Windows, desktop, hardware I/O fault or publication test. These are not
needed for Part A. No accepted evidence gap or owner check outstanding.
No prior data repair or migration. The old unreadable-record behavior
risks data loss; fix forward rather than restore that behavior.

### Finalization scope

Workspace RELEASE.md at 631ac539d6, AutoByteus Extensions section and
extensions README; follow the existing independent linear main flow as in
808. No release requested or authorized. No tag, version bump, signing,
catalog change, publication, deployment or rollout. No deviation. Leave
the active workspace branch, its worktree and all Part B work in place.

### DR-001 results — 2026-12-13

- After verification, re-fetched both targets unchanged. README-only
  commit on 9784eb741c; confirmed no other delta from tested code and
  checked all three changed paths for checkout portability.
  `git diff --check 43c5911aff HEAD` passed. `gitleaks git` with the
  workspace .gitleaks.toml, --redact and --log-opts=origin/main..HEAD
  passed before the ticket and target pushes.
- Pushed codex/autobyteus-792-stamp-read, fetched main, confirmed
  ancestry and remote hash, fast-forwarded main from 43c5911aff to
  **d46741823de5342f2dc45d77b7072347654e91a3**. Verified main by
  `git ls-remote`. Linux and 801 should use this commit. No workflow
  for the SHA at check; the extension workflows require a package tag
  or manual dispatch. No release or publication.
- /Users/normy/autobyteus_org/autobyteus-extensions on main was clean,
  fast-forwarded with `git merge --ff-only origin/main` to that exact
  hash, still clean. Confirmed no package/test delta from 9784eb741c.
  Removed the clean stamp-read worktree and merged local and remote
  stamp-read branches, verifying the expected SHA before deletion.
- Only Part A complete. All Part A cleanup done; no test tasks left.
  No Windows PC, app or real machine used. Ticket docs remain local
  on the workspace ticket branch. No superrepo push, checkout update
  or cleanup is due from this independent merge.
