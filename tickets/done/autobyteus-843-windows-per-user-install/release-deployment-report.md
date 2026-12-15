# Delivery and beta report — autobyteus-843 · DR-002

## Verification and release decision · 2026-12-15

Small / High, reviewed. SR-006 → ARCH-REV-006 Pass 9.95 (AR-005
corrected in 983d2d3585) → IR-004 0ffa2532f8 → CRR-005 Pass 10
8a56e6876f → API-REV-002 5c238c0c69 Pass 95% → CRR-006 fc1daf200c
N/A (no durable test diff from API). See [handoff](handoff-summary.md),
[docs](docs-sync-report.md), [execution](api-e2e-execution-coverage-report.md)
and [review](api-e2e-test-review-report.md).

**Evidence judgement: sufficient for finalization and beta publication.**
Opened the underlying evidence, not just the scores. AC-1–8 stand for
unchanged installer and server behavior per DR-001, including the testing
deviation, the equivalent beta.1 upgrade source and DEC-6. The beta.2
desktop outcome required additional proof:

- AC-9: IMP-15 red 5/67 then green 67/67; IMP-16 checks those specs in
  611 green tests and 116 scripts; IMP-17-panel.log shows the synthetic
  HTTPS switch and IP request. Store and resolver cover wrong identity,
  missing marks, non-mirrored and other node kinds. HTTPS success here
  is fixture evidence, not a change to the founder’s Serve configuration.
- AC-10: API-843-19 run 49556066528 on 8a56e6876f (build only; beta.2
  version string), payload and hash chain into 20, isolated profile and
  WSL2 alongside the original under DEC-8. Viewed 21-panel.png and log:
  green, Recommended, enabled action, one HTTPS status query, zero IP
  self-probes. 22-pair.log and probe: QR independently decoded; direct
  tailnet socket from the Mac to 100.94.167.5:42817, anonymous 401,
  exchange 201, authenticated GraphQL 200, revoked 403. 23-WiFi.png and
  log: separate LAN consent, QR and cleanup; no LAN exchange claimed.
  24-restore.log vs 20 shows guest/task/profile removed, same original
  PID, version and EXE/ASAR hashes. No Serve or firewall change.
- Agree with 95% (665/7, floor 90%): real PC and peer; phone protocol
  on a Mac, not native hardware, no permanent two-machine fixture. AC-11
  follows publication and update; Solution Designer obtains read-only
  observation. No terminal receipt on test-build evidence alone.

## Integrated-state rerun plan and results

Fetched origin/personal 0c6fd3a63b. Checkpoint 3e75732438 preserved two
architecture records. Merged --no-ff; confirmed 44c3c5f8e5 parents separately.
Compared git diff --name-only f16a53a1cc to each parent. Only overlap:
autobyteus-web/docs/remote_access.md, automatically combined; verified
both hunks. No behavior conflict. Tested phoneConnectionWays.ts identical
to 8a56e6876f. Incoming 112 changes test tooling; 848 adds paired
dictation, not setup or QR handling.

1. Cheap gates and preparation on 44c3c5f8e5 (macOS arm64, Node 22.23.1,
   pnpm 10.28.2, serial). Commands below all exit 0. No changed GraphQL
   operations, generated output or contract packages; no codegen or
   contract rebuild check. Strict cycles, target and base 0c6fd3a63b,
   no new pairs or findings. Catalog 3636 files, 65 groups. Production
   errors zero; unchanged test baselines web 85/35 files, server 848/275.
   Nuxt duplicate import warning unrelated to resolver. No new warnings
   requiring action.
2. No manual resolutions.
3. Rechecked the three AC-9 specs and the changed shellBridge spec in
   IMP-16's set (79 passed), plus two mobile shell consumers (30 passed).
4. No incoming tests use the desktop resolver. Remaining results stand,
   including real peer, native clients, build-only, isolation and guards.
   No packaging or gate change here; no second build-only dispatch.

```sh
pnpm check:test-catalog
python3 scripts/check_licensing.py
python3 scripts/check_repository_artifact_hygiene.py
scripts/check_secrets.sh origin/personal..HEAD
pnpm install --frozen-lockfile --offline
pnpm check:module-cycles
nice -n 10 pnpm -C autobyteus-server-ts prebuild
nice -n 10 pnpm -C autobyteus-web exec nuxt prepare
env NODE_OPTIONS=--v8-pool-size=1 nice -n 19 pnpm -C autobyteus-server-ts typecheck
env NODE_OPTIONS=--v8-pool-size=1 nice -n 19 pnpm -C autobyteus-web typecheck
# testenv: env -i with PATH, disposable HOME/TMPDIR, LANG and COREPACK_HOME, nice -n 10 pnpm
testenv -C autobyteus-web test:nuxt utils/phoneAccess/__tests__/phoneConnectionWays.spec.ts stores/__tests__/phone/phoneAccessStore.spec.ts components/settings/phone/__tests__/PhonesPanel.spec.ts utils/remoteAccess/__tests__/remote-access/shellBridge.spec.ts --run --maxWorkers=2
testenv -C autobyteus-web test:nuxt components/mobile/__tests__/MobileRemoteAccessShell.spec.ts pages/__tests__/phone/mobile-root.spec.ts --run --maxWorkers=1
```

DEC-7 founder direction: next beta only, no waiver. Solution Designer
confirmed the before-tag line to founder and PM (843 plus 848 phone
dictation, 112 tooling and release docs). Follow RELEASE.md at 0c6fd3a63b.
Collect the [843 action and fix](release-notes.md) and 848 phone/computer
update and Voice Input instructions. No hosted deployment required.

## Repository finalization and preflight

After the verification above, re-fetched unchanged 0c6fd3a63b, archived,
checked staged paths and committed 43972760d4. Secret Gate on
origin/personal..HEAD passed (10 commits); pushed ticket. Fetched again,
created finalize/autobyteus-843-round2 and merged --no-ff 17f2b474d0.
Verified parents separately (0c6fd3a63b, 43972760d4), tree identical to
ticket and all non-ticket inputs identical to 44c3c5f8e5. No second
behavioral intersection; same typecheck results apply. Repeated licensing,
hygiene, catalog, Secret Gate (11 commits) and strict pnpm check:module-cycles
(target and base 0c6fd3a63b, HEAD 17f2b474d0, no new pairs or findings).
Fetched unchanged target; pushed HEAD:personal. Main checkout fast-forwarded
to 17f2b474d0; 51 local status entries preserved.

- On 17f2b474d0: release-range Secret Gate v1.5.18-beta.2..HEAD
  (74 commits) passed. Both embedded public keys match their publisher
  PEMs; catalog and listing include JSON and signature. Catalog contains
  voice-input. Admin login ryan-zheng-teki, official repository. Signing
  preflight node scripts/desktop-package/check-release-trust.mjs used
  witness 49539955919 attempt 1 (beta.2). Command-scoped URL mapping
  resolves the same repository's SSH alias to its official HTTPS URL.
- First-parent merges since beta.2: 112 (tooling only), 848 and 843.
  Collected the two user-action sections and 848's dictation description.
- pnpm install --frozen-lockfile --offline, pnpm -C autobyteus-server-ts
  prebuild and python3 scripts/release_smoke.py passed, no waivers.

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      PASS
codex       brand-new team member                    PASS
codex       different same-named skill               PASS
grok        new run + restore, linked workspace      PASS
grok        brand-new team member                    PASS
grok        different same-named skill               PASS
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    17f2b474d031de216243ca6156a4d7adf0f233d6
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 108s, antigravity 22s, autobyteus 9s
result    PASS
```

- pnpm -C autobyteus-server-ts build (single V8 pool and libuv worker,
  nice 19) passed including sanitized bootstrap. With both listing
  overrides unset, node tickets/done/applications-catalog/probes/api-post-release-check.mjs
  reported verified, Proofline 0.3.1 and Lead Radar 1.3.0.
- Confirmed free version, clean tree, ran bash scripts/desktop-release.sh
  beta --branch finalize/autobyteus-843-round2 --no-push. Trust and migration
  test passed. Only autobyteus-web/package.json changed. Secret Gate on
  HEAD^..HEAD passed. Confirmed no matching remote tags or CI immediately
  before both pushes. Fetched and checked parent before pushing personal,
  then re-fetched and verified the version commit before pushing the tag.
- v1.5.18-beta.3 annotated object e39e4e934cc46ad9f749d8c8471d67735fbf7039
  peels to 7570ade7f82e68472ebee64aba25222b4ffe0887 on origin/personal;
  parent 17f2b474d0, ancestor 44c3c5f8e5 and phoneConnectionWays.ts
  byte-identical to reviewed 8a56e6876f (skipsIpProbe present).
  Main checkout fast-forwarded to 7570ade7f8, same 51 status entries.

## Beta.3 rollout

- Platform failure: iOS run 49569396728 attempt 1, Build And Test iOS App
  job 152632217374 cancelled before steps ran (14:59:33–15:14:36 UTC).
  No step log; GitHub check annotation: “The job was not acquired by
  Runner of type hosted even after multiple attempts”. No archive or
  upload ran. Per RELEASE.md Recovery, gh run rerun 49569396728 --failed
  at 15:15 UTC on the original SHA. No retag or manual dispatch.

- [Desktop 49569396972](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49569396972),
  [Android 49569396757](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49569396757)
  and [Server Docker 49569396868](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49569396868)
  passed on attempt 1. Verified [GitHub prerelease](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.3),
  not draft; exact 30 nonempty assets (27 plus WSL manifest and two parts).
  All four latest*.yml match version and follow all six server files
  (first updater 15:35:51 UTC vs last server 15:09:17).
- Downloaded Windows installer (144287748 bytes): asInvoker, SHA-512
  matches latest.yml. Signed Android APK matches checksum sidecar:
  382e9d775f74faf1f0e4ad3ee63df3d3bcdc4ddcb0e7d9ccd91acbab1f34af0e.
  Fetched WSL archive using tagged WslArchive: verified 1900000000 and
  877617023 bytes and both part digests; joined SHA-256
  460836108f4eb9512614977c8c2e4ca40217c6dca64409015df4207d4291674d.
- Docker Hub linux/amd64 and linux/arm64: version and beta share
  sha256:7adacdc50ab3100b6269ff482c4c4f009d77da94a11a850e1bcf72faf4e56281;
  latest equals 1.5.17 (1463a51a60b1…). GitHub Latest v1.5.17 unchanged.
- iOS attempt 2 job 152644766242 acquired a runner. Distinct failure
  (exit 65), likely simulator, not the earlier scheduling failure:
  DemoUITests.swift:140 at app.launch(), testScanningTheDemoCodeOpensTheDemo,
  “Failed to terminate org.autobyteus.mobile:26827”. At t=0.79s XCTest
  tried to stop the previous test's process; teardown at 69.39s before
  any demo assertion. Prior test passed, subsequent launches worked,
  1/9 UI tests failed. No upload. Per Recovery retried only failed jobs
  at 15:56 UTC to resolve that distinct failure on unchanged SHA.
- iOS attempt 3: job 152677831938 passed on the same SHA including
  testScanningTheDemoCodeOpensTheDemo (37.071s), 9 UI tests, zero
  failures, confirming a transient simulator failure. Publish validation
  passed. Archive And Upload To App Store Connect job 152705103187
  cancelled with zero steps, no logs and the same hosted-runner acquisition
  annotation as attempt 1 (different job; no upload attempted). Explicit
  platform failure: reran only the failed upload job at 16:47 UTC.
- [iOS 49569396728](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49569396728)
  attempt 4 succeeded. Job 152718002693 at 16:56:09 UTC: “UPLOAD
  SUCCEEDED with no errors”. This confirms upload, not App Store approval.
- All four complete. Only then edited beta.3 notes: one action section
  for 843 and 848, the Windows fix, dictation description and one copy
  of the generated changelog link. Read back identical notes and asset
  metadata (excluding download counters). Beta.2 keeps its historical
  known issue, not a retroactive claim of a fix. Sent 850 the tag and
  four IDs for verification. No other release or deployment.

### Notes-only correction (850, 17:00 UTC)

After the initial records push fc466c7073 and main checkout fast-forward
(51 unchanged entries), added the Solution Designer-approved 848 dictation
limitation. [Exact read-back](evidence/beta3-published-notes.md) includes
the unchanged Windows fix and the sample-audio testing limit. No retag,
rebuild or asset change. App Store Connect processing, tester group and
availability unavailable: upload only (job 152718002693). Checked workflow
log and publish artifact, not personal credentials. PM and Solution
Designer received the disposition.

## Installed release and residuals

The Mac updated automatically at 16:30 UTC (platform notice). The Solution
Designer [checked the Windows installation read-only](evidence/AC-11-installed-beta3.txt):
beta.3 all-users copy running with mirrored beta.3 server on 29695.
Independently extracted the app-64.7z payload of the published EXE and
streamed resources/app.asar through shasum -a 256. Digest
835e4cff31a3a412b788a38149679d6c33e9cb04810e5dc098dcd6b129cd6dfe
matches the installed file containing the readiness rule.

**AC-11: installed fix proven; screen observation pending founder.**
Not a live UI pass. DEC-9 accepts this narrow unverified risk for delivery:
AC-10 directly exercised the same rule, PC, mirrored setup and tailnet.
No remote interaction with his working session. If the released screen
is grey, reopen the finding. DEC-6 remains separate: crafted hostile /32
and forged marks can fool recognition. No waiver of release checks.

## Finalization status

Verified and published. No hosted deployment required. During rollout
personal advanced through 114–116 (unrelated dependency cuts). The release
remains 7570ade7f8. Fast-forwarded the records branch and main checkout
to 95ab764bdb; same 51 local entries. Only receipt and evidence edits,
no change to tested code. After ancestry checks removed the remote ticket
branch with a lease on 43972760d4, confirmed absent, and removed the merged
local ticket and first finalize branches. The final records push, checkout
revision and disposal of the second finalize worktree and branch are
reported in the terminal receipt to avoid a self-referencing commit.

---

## Historical record · DR-001 (beta.2, superseded)

## Scope and authority

Small / High, reviewed; round 1 only. [Handoff](handoff-summary.md),
[revision record](delivery-revision-record.md), [docs sync](docs-sync-report.md),
[notes](release-notes.md). Root RELEASE.md at ed51757be7 (last edit
e66d99f7f4); no release-guide deviations or proposed changes. Target
origin/personal, ticket codex/autobyteus-843-windows-per-user-install per
requirements. No hosted deployment, data migration or automatic scope move.
Rollback: revert on personal and release forward; never move a tag.

## Integration, 2026-12-15

Verified package: CRR-001 / CRR-003, e280546976, API-REV-001 aa8c382e1a,
CRR-004 227002c08d. Checkpoint dec0fd3e24 preserved two architecture
records and FU-843-03. Merged ed51757be7 into the ticket at 07472eb516
before delivery edits. Compared git diff --name-only 940936fd26 dec0fd3e24
with dec0fd3e24..07472eb516: **no common paths or conflicts**. Ticket:
Windows packaging and remote-access discovery. Incoming: ETag tests,
application conversation switching, contracts and SDK, app version,
test-vault support and records.

1. Cheap gates on the integrated commit (Node 22.23.1): pnpm install
   --frozen-lockfile --offline, pnpm -C autobyteus-server-ts prebuild,
   pnpm -C autobyteus-web exec nuxt prepare, pnpm -C autobyteus-server-ts
   typecheck and pnpm -C autobyteus-web typecheck passed (production 0;
   test baselines 848/275 and 85/35 respectively). Nuxt's duplicate store
   import warnings did not affect the checks. pnpm check:contract-dist
   passed all three; no GraphQL operation/generated delta. pnpm
   check:test-catalog: 3626 files / 65 groups. pnpm check:module-cycles
   integrated strict, target and base ed51757be7, HEAD 07472eb516: no
   new pairs, no warnings. python3 scripts/check_licensing.py and python3
   scripts/check_repository_artifact_hygiene.py passed.
2. No manual resolution or intersecting files to retest.
3. Application routes and test-vault changes reach the previous node-access
   group; server composition reaches phone routes. The checks below passed
   under env -i, scratch HOME and TMPDIR, one worker (104 unit, 39 E2E).
4. No incoming test directly references the changed classifier, service
   or NSIS hooks. No lockfile, shared setup, Prisma or relevant dependency
   change. Contract additions affect application chat, not network facts.
   Version only in web package.json. Reuse the rest of API-REV-001, including
   the branch builds, IMP-04 web guards and IMP-11 group results; not
   counting the known failed native-input-history import (FU-843-04, 827).

```bash
pnpm -C autobyteus-server-ts exec vitest run tests/unit/node-access/node-route-permissions.test.ts tests/unit/secret-management/node-access/{live-test-secret,local-environment-source-reader,provider-credential-catalog}.test.ts tests/unit/remote-access/{network-interface-classifier,node-network-service}.test.ts --no-watch --maxWorkers=1
pnpm -C autobyteus-server-ts exec vitest run tests/e2e/node-access/node-access-model.e2e.test.ts tests/e2e/remote-access --no-watch --maxWorkers=1
```

## Pre-tag verification: sufficient for the tested cases; see post-tag finding

Reviewed the [proof and case index](api-e2e-execution-coverage-report.md)
and the underlying files below (API-843- prefixes in evidence/). 95% final,
90% minimum category. The repository-only checks could not show Windows
dialog order or actual network facts. No repeat installer check required. The later desktop observation supersedes
the inference that server evidence was sufficient for the whole user outcome.

| AC | Files inspected | Result |
| --- | --- | --- |
| 1 | 03 manifests, 08 log and folder screenshot | Proven: asInvoker, folder first, no consent observed, HKCU only. |
| 2 | 08 refusals and screenshot, 11 nested-folder | Proven: two protected paths refused, Next restored, no probe residue, writable D: retry and nested install succeeded. |
| 3 | 09 per-user update | Proven: same folder, different payload, no consent or wizard observed, six non-elevated processes and health 200. |
| 4 | 04b, both 06 logs and image | Proven: unanswered prompt left old app closed; on acceptance elevated inner run, HKLM retained, payload replaced, settings marker intact and app reopened. |
| 5 | 05 dialog, log and hashes; 07 and 08 logs, 08 app screenshot | Proven: explicit Keep instructions, silent exit 2, prior installation unchanged. After Keep, HKCU install opened existing workspace with distribution and marker intact. |
| 6 | 07, 10 log and dialog, 15 identity | Proven: No focused, no per-user consent, data survived. Remove reused from 792: identical 1496-byte hook. All-users prompt and elevated removal observed separately, not continuous Settings UI. |
| 7 | IMP-04, 02 desktop | Proven: build.ts identical outside NSIS; build-only 49522903039 passed all targets after runner allocation retry. |
| 8 | 13a/b, IMP-14 mutations, 14 and 16 | Proven within DEC-6: 37 unit cases, admission addresses present only in mirrored mode for the hardware adapter; Docker 49518708897 passed; WSL archive parts and joined hash verified, health/network 200 in both children. Only the child seeing the adapter reported Tailscale, local allowance false in both. |

- The test PC auto-updated before the exercise. Released beta.1 and v1.5.17
  have identical installer/updater sources (diff of web build and electron/updater).
  The candidate used matching version metadata (683b513103), with payload
  AF2A49C27BB4FC44 → 35283FB1BF36B582. Updater arguments, not a feed or
  download test. Solution Designer confirmed this equivalence.
- **Testing deviation:** previous API/E2E ran against the founder's active
  PC with his help, contrary to TESTING.md rule 2 and guest isolation.
  12 restore shows original HKLM, payload, data marker, six processes and
  HTTP 200; no byte comparison of caches/logs. Not permission to repeat.
  All six images reviewed for credentials before delivery push.
- **DEC-6:** a deliberately forged /32 and mark in mirrored WSL may pass
  detection. Founder and PM informed. Client authentication still applies.
  Phone connectivity through a real firewall/tailnet is outside AC-8;
  only after release with his permission.

## Release decision

DEC-4: founder via PM, “after that deploy after this ticket is done right
deploy another beta version just in this ticket this ticket should have
the requirement for deploy as well”. Solution Designer confirmed the
pre-tag notice to founder and PM and renewed go. No standing waiver.
Since stable v1.5.17: test fixes, failed app chat model switching (already
in beta.1), SDK 0.5.0, test-vault work and this change. Only 843 supplied
user-action notes since beta.1. The original Phone Setup claim was withdrawn after publication (below).

## Repository finalization and tag

Archived under tickets/done/autobyteus-843-windows-per-user-install.
The archive tip masks the Windows host, full reverse name and hardware
address in the initial notes (not a rewrite of earlier CI history).
The founder subsequently confirmed the use of his Windows account:
“That's fine it uses my user that's correct because real user will not
use guest”. This clarifies the test context, not a change to TESTING.md.

Secret Gate passed on 28 ticket commits; pushed the branch at 6d0d856c0f.
Target still ed51757be7. In the ticket worktree on finalize/autobyteus-843-windows-per-user-install,
merged --no-ff at fd65cceef6 (same tree as ticket). Integrated cycles
against ed51757be7: 0 new pairs, no warnings. Licensing, hygiene and
Secret Gate (29 commits) passed. Pushed to personal and fast-forwarded
the main checkout to fd65cceef6; 51 local entries unchanged.

### Before tagging

- gh admin access confirmed under the release owner. Desktop trust
  passed (witness 49505027990, signing code 2be8978256).
- Both built-in keys matched the publisher keys. Both signed asset pairs
  present; extensions catalog includes voice-input.
- pnpm install --frozen-lockfile --offline, server prebuild and build
  passed. The built-node applications probe first failed with
  “APPLICATIONS_LISTING_UNREACHABLE … TypeError: fetch failed”. Platform:
  public asset and signature fetches then returned 200; one rerun of
  the same built probe with no overrides verified Proofline 0.3.1 and
  Lead Radar 1.3.0. No bypass.
- Release smoke (python3 scripts/release_smoke.py, clean environment),
  exit 0. No waiver:

```text
Release smoke check
runtime     scenario                                 result  reason
claude      new run + restore, linked workspace      PASS
claude      brand-new team member                    PASS
claude      different same-named skill               PASS
codex       new run + restore, linked workspace      PASS
codex       brand-new team member                    PASS
codex       different same-named skill               PASS
grok        new run + restore, linked workspace      PASS
grok        brand-new team member                    PASS
grok        different same-named skill               PASS
antigravity brand-new run, linked workspace          PASS
antigravity brand-new team member, linked workspace  PASS
autobyteus  brand-new run, linked workspace          PASS
autobyteus  brand-new team member, linked workspace  PASS

commit    fd65cceef686a1fe789210380ef64784536c7359
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 109s, antigravity 27s, autobyteus 17s
result    PASS
```

- personal advanced to 9134e92d3c during preparation: 844 ticket records
  only. Fast-forwarded; git diff fd65cceef6 HEAD -- . ':!tickets' empty.
  The tested release inputs and live results stand. Licensing, hygiene
  and Secret Gate v1.5.18-beta.1..HEAD passed again (41 commits).
- Latest free number confirmed locally and remotely. Ran
  bash scripts/desktop-release.sh beta --branch finalize/autobyteus-843-windows-per-user-install --no-push.
  Migration-order check passed, only web package version changed.
  Secret Gate on the version commit passed. Rechecked base, pushed
  9498dbb4fc to personal, verified remote, then pushed annotated tag
  v1.5.18-beta.2 (3eaee03ac2), peeled target verified. Main checkout
  fast-forwarded to 9498dbb4fc, same 51 local entries.

### Rollout

| GitHub Actions | Run | Outcome |
| --- | --- | --- |
| Desktop Release | [49539955919](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49539955919) | Success, attempt 1, all five builds plus archive, Linux signing and publication |
| Android APK Release | [49539956208](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49539956208) | Success, attempt 1 |
| Server Docker Release | [49539955965](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49539955965) | Success, attempt 1 |
| iOS App Store Connect Release | [49539955863](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49539955863) | Success, attempt 1; job 152553319885 “UPLOAD SUCCEEDED with no errors” at 13:29:58 UTC |

[GitHub beta](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.18-beta.2):
pre-release, not draft. Stable Latest v1.5.17 untouched. Verified the full
set of 30 names and nonempty uploaded files. All four updater metadata
files follow the six server files. Versions and declared sizes checked.
Windows EXE asInvoker, SHA-512 matches latest.yml. Signed Android APK
SHA-256 matches published sidecar. Downloaded through this release's
WslArchive: both parts (1,900,000,000 + 877,711,568 bytes) and joined
SHA-256 f1ac41d613792adbad12064690228c602c907d8390570f0cad9c616c322ca4d2
verified. No installation. Docker Hub linux/amd64 and linux/arm64:
1.5.18-beta.2 and beta both sha256:a615731d81269c41ccc7352fbb2964dcba9d294c44184e592ccec58eb29497a0;
latest still equals 1.5.17 (1463a51a60b1…).

All four release workflows passed on attempt 1. Mac updated itself to beta.2
(platform notice 13:27 UTC). After the upload, published 843's installer
action and the corrected known issue above the generated notes, retaining
one Full Changelog link. Read back the exact notes and all 30 assets unchanged.
No hosted service or separate SDK/catalog deployment.

## Post-tag finding — Design Impact, not a release workflow failure

On 2026-12-15 Solution Designer reported that the founder’s beta.2 Windows
Phone Setup still showed Tailscale as unavailable. The mirrored server
saw the adapter with both marks. The Mac reached /rest/remote-access/status
over Tailscale and got HTTP 200 from the expected node. On Windows,
loopback answered but both non-loopback self-checks timed out.

I checked autobyteus-web/utils/phoneAccess/phoneConnectionWays.ts at the
tag. Lines 185–198 special-case only local_network for mirroredEmbedded.
The Tailscale choice still needs a successful self-probe. API-843-16
tested the server's report, not this second decision. **AC-1–7 stand;
AC-8 server cases stand; UC-5/REQ-8 not achieved.** Neither a successful
build nor a reachable address proves the desktop option is usable.

Solution Designer owns the design correction and approved the known-issue
wording in place of the proposed Phone Setup fix claim. The ticket had
already been archived when the hold arrived. Keep that folder in done,
keep the worktree and branches, and return the local ticket branch to
current personal for Solution Designer. No round 2 changes by delivery;
any further tag needs separate approval. No rollback or tag replacement.

**Update:** Solution Designer relayed the founder’s approval for round 2
and another beta afterwards. This does not authorize tagging this state
again. Next beta only after the new design, implementation, review,
validation, merge and fresh before-tag notice. Do not reuse the AC-8
server report as proof of the desktop choice.

## Status

- Repository finalization and beta.2 publication **completed**. During
  rollout personal advanced to fdb987faf5 (RELEASE.md only). Fast-forwarded
  before the records commit; checked fd65cceef6 parents ed51757be7 and
  6d0d856c0f against the new guide. No product change or rerun needed.
- Product delivery **blocked — Design Impact**, return to Solution Designer.
  No terminal receipt. Cleanup of branches/worktree deferred for SR-006
  by explicit instruction. Disposable delivery artifacts only are removed.
