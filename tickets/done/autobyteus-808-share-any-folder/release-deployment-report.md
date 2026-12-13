# Delivery report — autobyteus-808 · DR-006

## DR-006 — verified and merged

**Verified.** Large / High, Code Review. The founder accepted the custom
folder evidence and requested finalization. Solution Designer captured
DEC-046 in SR-028 (ebaafabd89, requirements and revision record only).
No product change or rerun. This supersedes DR-005's outstanding checks.

- **Integration:** re-fetched all targets before this round and after
  verification. Unchanged: workspace origin/personal fea66302fa, extensions
  origin/main ac4ed3d, skills origin/main 9473526, all ancestors of the
  respective candidates. No new base commits. The integrated DR-005 checks
  apply to de94fdfc50, engine eeb89b5 and skill c30007e. Only records in
  the workspace and CR-11 documentation in extensions since the live run.
- **Evidence judgment:** DR-003 original criterion matrix plus DR-004 and
  DR-005 deltas, CRR-013, CRR-014 and API-REV-006 (95.0% final) stand.
  The final Mac install, CEL-03, CEL-08 and 8/8 CMP passed on the actual
  candidate. All applicable verification gates are closed as follows.
  - AC-001/009/016: founder to delivery, “No need please as long as
    custom folder tested it's a pass”. Rechecked CEL-03 (round5/CEL-evidence.json
    under evidence/delivery and the suite at computer-engine-live.e2e.test.ts:361).
    POST accepts the test disk folder with 201 and writable=false. Its file
    reads at /home/autobyteus/shared/inputs. To disambiguate “written” in
    DEC-046: the host wrote the fixture; the guest write to this **read-only**
    mount failed as expected (touch=1). The **writable** guest case is
    evidence/api-e2e/round6/SKL-03.json: alpha reads, touch=1, inputs
    write=0, saved and hostOwned, no broad roots. SKL-01-access.json:
    temporary location write 400, test disk 200. Round 2 SKL-01 rejects
    a test .ssh for credentials. **DEC-046** accepts these results instead
    of /opt. A real share outside the three earlier Mac roots was not run.
  - AC-007/008: evidence/api-e2e/round2/AE-03-row.log and
    SharedFolderRow.spec.ts:42,47 show both platform calls with the right
    path. SKL/SKL-04.json: invoices and other immediately usable, writes
    w1=0 and w2=0, runningUnchanged, waitingAny=false. SKL-01.json: missing,
    keptWithFile. AC-008 meets its specified tests. **DEC-046** accepts
    AC-007's native Finder step unverified; neither macOS Finder nor the
    system clipboard was exercised. The risk is the OS action beyond the
    existing tested bridge call. No further admin or UI request.
  - AC-012: **DEC-041**, Linux build acceptance before that build releases,
    not a Linux pass here. No other verification gap. Keep FU-808-01…06.
    Solution Designer sends both merged hashes via the PM for Linux.
- **Decision:** finalize only. RELEASE.md on origin/personal fea66302fa,
  no deviation. No release, version bump, signing, production catalog change,
  tag, publication or deployment. No rollout to reverse. To undo source
  changes, revert via a reviewed follow-up on each affected branch, never
  rewrite published history. Do not mix the version-4 engine with a host
  lacking its contract. Release notes retained for future use only.
- **Archive:** tickets/done/autobyteus-808-share-any-folder/. Historical
  in-progress and test-machine paths in evidence describe where it ran;
  ticket-relative files now live under the archive.

## DR-006 — repository finalization

**Completed: all three targets updated.** No release. Delivery used
ticket branches named codex/autobyteus-808-share-any-folder. No changes
made from the user's main working trees except fast-forward updates.
The ticket's finalization record commit on personal is identified by
`git log -1 --format=%H -- tickets/done/autobyteus-808-share-any-folder/release-deployment-report.md`
at handoff. Its parent is the code merge.

| Target | Ticket and integration | Checks and observed result |
| --- | --- | --- |
| AutoByteus/autobyteus-workspace personal | 4f0abbe91a6016b5d8a78a68881e0a1e14e108f6 pushed. Created finalize/autobyteus-808-share-any-folder in the ticket worktree from origin/personal fea66302fa. Merged the ticket with --no-ff at **e57ac88c86e1969b4c8c067eb0fe8f8a09904898**, tree 2f330ab5e4d10705c287997c69250c8d83180d7b identical to ticket. Fetched again, checked remote unchanged and pushed HEAD:personal. | Archive 683 files: all 658 prior files and 25 R5 receipts. Licensing and repository artifact hygiene passed on the staged archive and merged state. Secret Gate passed on 100 ticket and 101 merge commits. No extra production delta. |
| AutoByteus/autobyteus-extensions main | 43c5911aff6cead6ec4ec03987b64162a8c29d2d pushed to ticket, then linear fast-forward of origin/main ac4ed3d to the same commit, as for 770. | Documentation only after eeb89b5; computer-engine unchanged. No catalog change. No push-triggered release (manual catalog or package tag only). |
| AutoByteus/autobyteus-skills main | c30007e417144430210a7b29ca4810bf8d8f19f4 pushed. [PR 17](https://github.com/AutoByteus/autobyteus-skills/pull/17) clean and mergeable with no checks configured, merged with --merge --match-head-commit into 9473526 at **a3a68369a05946fdfd0d594010d0f2cb36be29d0**. | Tree identical to the ticket. One file, autobyteus-computers/SKILL.md. |

- Re-fetched and compared remote bases, verified the resulting refs and
  ancestry. Workspace `scripts/check_secrets.sh origin/personal..HEAD`
  before branch and target pushes, side-repo `gitleaks git` using the
  workspace config, --redact and the new range on each side: passed.
  All changed paths portable. No build output added. Only the three
  archived delivery records change after the merge.
- GitHub Actions: ticket branch [SDK verification 49058696131](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49058696131)
  succeeded; Publish to npm skipped. No workflow on the workspace merge
  or extensions target at the check. No tag or dispatch. No deployment,
  release pipeline or rollback needed.
- Owner checkouts fast-forwarded with `git merge --ff-only origin/<target>`:
  workspace fea66302fa to e57ac88c86 (50 pre-existing local status entries),
  extensions ac4ed3d to 43c5911 (clean), skills 9473526 to a3a6836 (4 local
  entries). Porcelain status matched before and after each update.
- Merged side worktrees, API/E2E worktree (1acec82bbb) and local branches
  removed. Remote ticket branches removed only at the expected merged
  commits; API/E2E was local only. Five untracked dist trees in the
  temporary 808 worktree moved intact to Trash as autobyteus-808-builds.dq3aQJ,
  not committed. Trash not emptied. No other user's worktree targeted.
- Closeout after this record push: fast-forward the user's workspace to
  the record commit; remove the remaining 808 workspace worktree and
  local finalize branch after ancestry and cleanliness checks. The
  terminal receipt carries the observed final hash and cleanup checks.
  No test background tasks or pending admin request.

---

## DR-005 — prior record (pending Mac checks resolved by DEC-046)


## DR-005 — final Mac verification in progress

Large / High, Code Review. DR-004's SR-027 / DEC-045, ARCH-REV-004,
IR-008, CRR-013, API-REV-006 and CRR-014 pass chain stands. This round
continues the separate pre-personal gate: the founder said “Yes you go
ahead” to the isolated Mac install and checks including billable CMP, then
asked delivery to create the test folder. Neither was a release decision.

### New base and impact

- Fetched all three bases. Local checkpoint **dcb88d966d** protects DR-004
  docs and records; `git merge --no-ff fea66302fa` → **de94fdfc50**
  on codex/autobyteus-808-share-any-folder. No conflict or resolution.
  Three new origin/personal commits since 7f37c1d1c5. No side-repo delta:
  extensions eeb89b5 contains ac4ed3d, skills c30007e contains 9473526.
  Extensions' two pending doc/comment edits do not change computer-engine.
- `git diff --name-only 7f37c1d1c5 dcb88d966d` vs
  `git diff --name-only dcb88d966d de94fdfc50`: 797 vs 25 paths, no
  intersection. R5 below = **evidence/delivery/round5/**; own.txt and
  incoming.txt exclude tickets (139 vs 7). SDK 0.4.1 metadata, devkit
  engine minimum beta.7 → beta.9, template dependencies for newly generated
  applications and development guide only. No incoming tests, harness,
  dependency lock, migrations or shared registry changes. No 808 test
  scaffolds from that template. No incoming test through ticket code.
  Server src and tests unchanged from b107081ab4; web changes since then
  limited to docs/settings.md and package.json. No new behavior on the
  shared-folder or contract path, no new rule for DESIGN, TESTING or RELEASE.
- R5 logs include exact commands, refs and results. Serial on Node 22.23.1.
  `python3 scripts/check_licensing.py`, `python3 scripts/check_repository_artifact_hygiene.py`,
  `pnpm check:contract-dist`, `pnpm -C autobyteus-web codegen:check`:
  exit 0. Strict `pnpm check:module-cycles` against fea66302fa: 0 new
  or removed reciprocal pairs; same three nonblocking review groups as DR-004.
  Server and web `pnpm -C <package> typecheck`: 0 production errors; test
  baselines unchanged (848 in 275 files, 85 in 35 respectively). Targeted
  tests **341 passed in 34 files**, server 243/20, Nuxt 92/13, preload 6/1;
  see server-units.log, web-units.log and preload.log for the file lists.
  No full-suite replay. Retain the prior AC table and API-REV-006 final
  95.0% by impact; the additional evidence below does not rescore that review.

### Mac evidence on de94fdfc50 + eeb89b5

- Separate detached clone in /private/tmp/ab808w, frozen offline install
  (no downloads), no global install. Isolated homes, data, disk and
  verified downloads (R5 clone, checkout, deps, pins). Server built and
  `pnpm test-vault status` READY, provider inventory omitted. No real app,
  user folders, host Docker or live nodes used. One heavy run at a time,
  no load wait per founder direction recorded in DEC-044.
- **Install and CEL-03 passed**; R5 CEL.log and CEL-evidence.json. Three
  focused cases (10 filtered, not passes). Real Computer Engine installed
  through a loopback test catalog in 146002 ms, enabled, ready, stopped.
  First start including pull 130389 ms; second 2217 ms. Exactly the
  read-only external inputs, writable test AutoByteus-Shared and computers
  directory in the guest. Only inputs and workspace bound into the
  computer; test file readable, touch exit 1, workspace owner matches Mac
  user. Chrome 156 and RFB 003.008; 2 s limit timed out in 2212 ms.
  CEL-08 Remove left no extension, computer, machine or VM processes;
  test volume detached and no host Docker calls. These prove the install,
  live execution and disk case, not the separate /opt or Finder actions.
- **CMP-01…08 passed** in 140.88 s; R5 CMP.log, CMP-command.txt
  (exact command transcript, includes temporary wrapper and image script
  selection), CMP-suite.log (test and summary lines) and CMP-evidence.json
  (selected value-free results, transcript count rather than paths; no
  message text or raw provider output). The test helper's own guest reported
  exactly two virtiofs shares: the clone's server tests/.tmp and the
  dedicated cmp-temp. Only that guest's socket, CLI and config were used.
  The pinned Chrome image and beta.9 server image went into this guest
  only; the image script installed the candidate server and workspace dists
  in the disposable node image (SHA-256 cb3ef480…).
  - 01/02: inputs read-only, ready in 8050 ms. Four relayed runtimes and
    two direct turns completed. Five timing pairs: direct median 416 ms,
    relayed 413 ms, delta −3 ms within the 1000 ms limit.
  - 03: delegated report matches, six transcripts, input read and touch=1.
    No hits for 11 identifiers across files (633200640 bytes), 60
    processes, environment, tool results, workspace, run memory or relay log.
  - 04–06: two COMPUTER_NOT_YOURS refusals, files kept after destroy, no
    volumes left. Unpaired call refused with zero new relay lines. Delegated
    answer advanced last use by 65229 ms with zero run_in_computer calls.
  - 07/08: no peers or records on restart, orphan container still there at
    restart and **gone on next create**. Home rejected with
    COMPUTER_SHARED_FOLDER_INVALID; no new record/peer. Zero host Docker
    calls and zero remaining guest computers; helper stopped and VM removed.
- R5 cleanup.log and opt-status.log: test guest gone, test disk detached;
  no test processes left. The first process check counted its own parent
  shell in a pipeline; the standalone check was clear before and after
  moving the four owned scratch paths to Trash by exact name. Trash was
  not emptied. The five unrelated dist folders in the ticket worktree
  remain untouched.

### Remaining Mac checks — user authentication and native UI

**Waiting, not a software failure or an accepted evidence waiver.** DEC-040
requires a real location outside the previous roots. The founder delegated
folder creation. Delivery tried to create a private random directory directly
under /opt, not /opt/homebrew. /opt is root-owned, mode 0755, and
noninteractive authorization was unavailable. The macOS administrator prompt
was not answered during validation and was withdrawn before pausing. No
folder was created; no permission changes or workaround. The founder need
only authenticate locally to allow creation, not prepare test data or give
anyone a password.

- AC-001/009/016: pick that new folder and read its test file from a real
  computer, reject Read, write there, reject a dummy .ssh in **test** HOME.
  Record results before removing the exact fixture and empty directory.
- AC-007/008: the founder's by-hand Finder and Copy path checks remain
  separate from mocked platform calls. Use a fresh isolated desktop as in
  API-REV-003 DSK-APP with this candidate, not the running app. Verify
  Open on AutoByteus-Shared and immediate use of a new Invoices folder;
  Open, Copy path and Remove from list on a test entry, keeping its file.
  No owner Finder, clipboard or desktop interaction in this run.
- Classification: pending user-only steps already identified by DEC-040 and
  API-REV-003; delivery retains verification. No code change, missing
  automated coverage request, design change or upstream classification
  indicated. Do not retry paid tests merely to resume the UI check.
  Refresh the three bases before finalization; reassess only new impacts.
  AC-012 remains the separate Linux build gate (DEC-041).
- RELEASE.md on origin/personal fea66302fa, unchanged, no deviation. No
  release requested. Draft notes still current. No archive, final commit,
  push, target merge, checkout update, signing, publication, deployment,
  rollout, rollback or ticket cleanup. No terminal delivery receipt.

---

## DR-004 — prior record (owner authorization and live checks superseded above)


**Waiting for founder authorization and the final Mac checks before personal.**
The version-3 compatibility failure in DR-003 is **resolved**. The integrated
checks passed. This is not a final verification or release receipt.

## DR-004 — integration and impact checks

Large / High, Code Review. Approved SR-027 / DEC-045, ARCH-REV-004 Pass.
IR-008 at b107081ab4 plus 3952beb94d; CRR-013 e69fa6cbb3 Pass (109.5/11,
9.95 rounded to 10). CR-8, -9 and -10 resolved. CR-11 Low corrected as
documentation only in this round. API-REV-006 bd66285841, CRR-014
1acec82bbb Pass with no finding. No durable test delta after IR-008.

- Bootstrap a8d348cd22 in investigation-notes.md. Fetched origin/personal
  7f37c1d1c5 (15 commits since 5e81330a61, including 1.5.16-beta.9).
  Extensions eeb89b5 and skills c30007e already contain their fetched
  origin/main ac4ed3d and 9473526. No side-repo integration needed.
- In the existing ticket worktree on codex/autobyteus-808-share-any-folder,
  clean tracked work, no checkpoint needed. Retained DR records, evidence
  and the five untracked dist folders. From f1a0cd8e08:
  `git merge --no-ff 1acec82bbb` → 3954adc39d (records only);
  `git merge --no-ff 7f37c1d1c5` → **a302310142**. No conflicts or manual
  resolutions. The delivered inputs were brought current before docs edits.
- Sets: `git diff --name-only 5e81330a61 3954adc39d` (776 paths, 139 outside
  tickets) and `git diff --name-only 3954adc39d a302310142` (65 paths, 6
  outside tickets), intersection empty. Lists outside tickets in
  evidence/delivery/round4/{own,incoming}.txt. Product delta from b107081ab4
  is exactly those six incoming paths.
- Incoming frontend SDK agent chat now reads the stored page on connection
  close. Its test script, controller test, fake DOM and development guide
  change with it. No changed 808 case or application-computers fixture
  drives mountAgentChat. The incoming test drives a fake communication
  object and fake DOM, no 808 files. Web package version only, no dependency,
  setup, migration, contract, configuration, phone ID or other shared-list
  change. No overlap reruns or incoming tests through 808. No new executable
  release path, full suites, desktop rebuild or live checks from this merge.
  The separately required Mac gate remains below.

### Commands and results on the integrated commit

All logs in evidence/delivery/round4 record HEAD, fetched ref, load, exact
argv and exit. Node 22.23.1. Serial checks, no waits for load per DEC-044,
two Vitest workers maximum. Clean `env -i`: PATH, per-batch scratch HOME and
TMPDIR under /private/tmp, COREPACK_HOME pointing at the existing cache,
COREPACK_ENABLE_NETWORK=0, npm_config_offline=true,
npm_config_manage_package_manager_versions=false, NUXT_TELEMETRY_DISABLED=1,
NO_COLOR=1. No installs. Each mktemp root sent to Trash by exact name.
Whitespace normalized in web-units.log. S = autobyteus-server-ts, W = autobyteus-web.

| Check | Result and receipt |
| --- | --- |
| `pnpm check:module-cycles` | strict, integrated target origin/personal and base 7f37c1d1c5, HEAD a302310142, exit 0. No new or removed pairs. strict-cycles.log resolves IMP-80 (strict could not previously compare) and supersedes the IMP-81 ticket check. |
| `python3 scripts/check_licensing.py`; `python3 scripts/check_repository_artifact_hygiene.py` | Both exit 0, license.log and hygiene.log. Tracked tree only; repeat path/secret gates as required at finalization. |
| `pnpm check:contract-dist` | Three packages match, contract.log, exit 0. |
| `pnpm -C S typecheck`; `pnpm -C W typecheck` | server-type.log and web-type.log, exit 0. Production 0 both. Test-file baselines unchanged (848 in 275 files, 85 in 35 respectively), not zero errors. |
| `pnpm -C W codegen:check` | generated/graphql.ts current; codegen.log, exit 0. |
| `pnpm -C S exec vitest run --maxWorkers=2` plus all own unit paths | 243 passed in 20 files, server-units.log, exit 0. |
| `env NUXT_TEST=true pnpm -C W exec vitest run --maxWorkers=2` plus all own non-Electron specs | 92 passed in 13 files, web-units.log, exit 0. |
| `pnpm -C W exec vitest run --config electron/vitest.config.ts --maxWorkers=2 electron/__tests__/preload.spec.ts` | 6 passed in 1, preload.log, exit 0. |
| IMP-70 reader applied to the newly arrived beta.9 tag only | beta9-availability.log, exit 0. Temporary copy of evidence/implementation/IMP-70-check-published-host.mjs replacing the tag array with ['v1.5.16-beta.9'], `node <copy> ../autobyteus-808-extensions`. |

Cycles: the three server groups with added internal edges are unchanged in
membership. Composition→application-storage and composition→orchestration
stores are the intended shared ownership lookup (R-11/12); computers→node-access
reuses the access-code primitive, accepted in review. The previous workspace
→settings warning (CR-10) is gone. No override or pair offset.

### Verification from the evidence

**Sufficient for the integrated automated scope, not for final acceptance.**
The approved pair uses contract 4 rather than changing version 3 in place.
API-REV-006 92.9% repository → 95.0% final, each of seven categories 95%.
I inspected the tagged-reader code and results, package and host test outputs,
the real VM and cleanup receipts and the incoming checks, not just the score.
The prior DR-003 AC table remains the evidence index by impact except as
updated here. R6 = evidence/api-e2e/round6. IMP = evidence/implementation.

| Criterion | Cases and details inspected | Judgement |
| --- | --- | --- |
| DEC-045 / C-2 compatibility | IMP-70 tagged beta.6/7/8 plus delivery beta9-availability.log e1d9516c3e: each supports 1–3, reads eeb89b5 contract 4 as newerAutoByteus on darwin-arm64. Tagged source, not a binary install. IMP-71 63 package tests; IMP-73 657 tests; role read at 4, absent at 3, packer refusal below 4. R6 CEL-01.json: too-new refusal, uninstalled, failed and off messages; no host Docker or records. Focused CEL-01 only, 12 skipped. | Proven. Old apps stop before Install; no fallback to broad shares. |
| AC-004/005 | R6 SKL-02.json verified catalog, available → installed 1.0.0, enabled and ready, contract 4; sameServer true. Local SHA-256 of server/index.mjs matches 2a7faa4d…b2f6911. SKL-03-r2.log passed; SKL-03.json actual four mounts equal expected (alpha read-only, inputs, AutoByteus-Shared and computers writable), no broad roots or unlisted markers; root touch=1, remount=0, touch-after=1; container binds only alpha, inputs, workspace. Requested write succeeded, Mac user owns file. | Proven on the matched Mac pair; supersedes the earlier version's mount evidence. |
| AC-001/009/016 | R6 SKL-01-access.json resolves first fixture's unexpected 400: temp path correctly refused for write, test disk 200. No founder /opt fixture. | User Check — pending real /opt read, picker and refusal of Read, write. |
| AC-006/007/008 | IMP-29-render/R2b-added-waiting.png and R4b-restart-question.png: waiting row, Restart now/Later, names and consequences before confirmation. Updater notices are from the stand-in shell. IMP-75/76 web guards and 289 tests pass. Prior R2 store and mocked native calls are not the owner's Finder or clipboard. | AC-006 stands. User Check — AC-007/008 native steps pending. |
| AC-012 | DEC-041, linux-handoff-note.md updated at SR-027 | Linux build gate, not evidence of Linux validation or an 808 waiver. |
| AC-013 | docs-sync-report.md, updated guides, CR-11 and lifecycle checks | Proven against this candidate. |
| Other ACs | DR-003 proof table, API-REV-003 full proof, R4 ownership and R5 panel delta. IR-008 changed role selection, comment, logging and import location, not mounts, persistence, retry or delegated access. Incoming SDK change does not drive those paths. | Prior proofs stand on the unchanged behavior, not claims that earlier runs used the final package. |

R6 SKL-03-cleanup.json and V4-cleanup.log: no listed computer, machine
folder, container, host Docker call or VM process; test disk detached. Real
service and guest via loopback catalog and scripted evaluator, not a public
catalog, real provider or substitute for the founder gate. Earlier timeout
causes R-6/R-7 remain unknown. No new evidence waiver.

### Remaining owner gate and delivery state

- Requirements release gate, DEC-040: asked for the founder's authorization,
  **not assumed**. Before personal: isolated final Mac Install, CEL-03 and CMP
  (billable test-vault calls), founder-created fresh /opt/<t> outside Homebrew,
  manual Finder Open and Copy path in the test instance. No such run started
  here. Keep the owner's live app, data and Docker Desktop/nodes untouched;
  only test data, one heavy run at a time. Never use a user's real SSH folder.
- Data: SR-027 confirms that the package itself was never published. The
  old temporary list and unreleased no-image stamp decisions in DR-003 stand.
  No delivery-side data change, migration or rollout to undo.
- docs-sync-report.md updated; release-notes.md prepared for future use;
  handoff-summary.md and delivery-revision-record.md updated, not terminal.
  RELEASE.md on origin/personal 7f37c1d1c5, no deviation or release-guide
  change. **No release** requested, separate 801. No signing, publication,
  release pipeline, tag or deployment. Linux note and final hashes only at
  merge through Solution Designer and the PM.
- No archive, final commit/push, target merge, target push, user checkout
  update (/Users/normy/autobyteus_org/autobyteus-workspace-superrepo), or
  worktree/branch cleanup. No background work. Keep the worktrees including
  local doc edits. On resumption verify the owner gate and refresh bases
  before finalization. No successful terminal receipt eligible.

---

## DR-003 — prior record (resolved by SR-027 / IR-008 / API-REV-006)

**Blocked — Design Impact → Solution Designer.** The app side of the Computer
Engine version 3 contract has shipped. A released app would consider this
candidate compatible, then fail to start it. The package has not been published.
The DR-002 conflicts are resolved. Only this section describes current status.

## DR-003 — integrated state

Large / High, Code Review. Bootstrap a8d348cd22 (investigation-notes.md).
The workspace, extensions and skills bases were fetched before this round's
edits. No new base commits since DR-002; no checkpoint needed.

- On codex/autobyteus-808-share-any-folder, IR-007 already merged
  origin/personal 5e81330a61 (beta.8) at 38db0eeebc. Both locales retain
  DelegatedLaunchList.team and drop ComputersPanel.starting. Local
  `git merge --no-ff 29bb6d2b3c` into 5cdeb55a51 produced 6fc6cc5320,
  bringing in API-REV-005 af80c339ac and CRR-012 after CRR-011 0dda869e97.
  No difference outside tickets/ from 38db0eeebc. Existing delivery records
  and five unrelated untracked build folders left in place.
- Extensions 7990933 contains origin/main ac4ed3d; skills c30007e contains
  origin/main 9473526. No side-repo change by delivery.
- No further base delta to rerun. DR-002 plan completed on 38db0eeebc:
  implementation-handoff.md IMP-60…69 and evidence/implementation/IMP-*
  (server production type errors 0, tests baseline 848/275 files; web
  baseline 85/35; codegen, contract dist, licensing, hygiene, cycles, web
  guards pass; 215 web, 6 preload and 2,409 server tests pass). API-REV-005
  exercised the intersecting panel and assessed the delegation paths; CMP
  remains in the final gate. The R4 integration results below still apply
  outside that delta. No full-suite replay.
- Delivery: `pnpm check:module-cycles` strict, target origin/personal and
  base 5e81330a61, HEAD 6fc6cc5320, exit 0, no new or removed pairs
  (evidence/delivery/strict-cycles.log). Same four review groups as IMP-65:
  composition dependencies on application storage and orchestration stores
  planned (R-11/12), computers → node-access accepted, workspace → settings
  CR-10 Low. CRR-011 9.9/10 Pass; CR-8 doc placement, CR-9 double-publish
  log and CR-10 remain Low. CRR-012 Pass, no findings or new test edits.

### Blocking contract finding: released host × proposed package

Requirements SR-026 (requirements-doc.md:225,234) and the approved design
(design-spec.md:12,253, C-C) assume v3 is unreleased and require changing
C-2 in place. The extension repo's origin/main catalog has no computer-engine
and no computer-engine-* tag was found on origin. **The host did ship:**
tickets/done/autobyteus-810-applications-typescript/release-deployment-report.md
lines 179–198 records the public beta.6 release and the verified Mac archive.
The same interface is in beta.7 and beta.8. DESIGN.md rule 9, second exception
(lines 106–115), freezes the extension boundary across versions, including
the server part. An incompatible package must show “Needs a newer AutoByteus”.

Diagnostic from this worktree, Node 22.23.1, with T set to this ticket directory:

```sh
env -i PATH="$PATH" HOME=/private/tmp TMPDIR=/private/tmp node "$T/evidence/delivery/check-published-host.mjs" ../autobyteus-808-extensions
```

See evidence/delivery/published-host.log. This is a source-level reproducer,
not a public catalog, installation or VM run. It loads the tagged host logic
with types stripped and local import specifiers redirected, uses a disposable
test data root, reads the real manifest and calls the candidate action with
context access forbidden. Exit 0 means the incompatibility was reproduced
on **all three** tags, not that compatibility passed.

| Host tag | Commit | darwin-arm64, outside container | Result of start |
| --- | --- | --- | --- |
| v1.5.16-beta.6 | 1ae91b85c9 | eligible (null reason) | refuses mount point undefined |
| v1.5.16-beta.7 | 441b6f8666 | eligible (null reason) | same |
| v1.5.16-beta.8 | 5e81330a61 | eligible (null reason) | same |

The v3 manifest (computer-engine 1.0.0, extensions 7990933) passes tagged
src/extensions/domain/extension-description.ts:15,29 and
extension-availability.ts:23. The hosts' src/computers/computer-folders.ts:64,89–95
sends only path and writable for /Users, /Volumes, /private and the computers
directory; computer-engine-role.ts forwards them. The package correctly
requires mountPoint under /host/r/ or /host/w/ before setup
(computer-engine/server/index.mjs:543–565). No folders were mounted.
Releasing a new app first would not prevent an older installed app from
reading the same catalog. Nor would accepting broad roots meet AC-004/005.

**Requested recovery:** revise the compatibility decision before implementation,
e.g. use a new contract version understood only by compatible hosts. Cover both
ends, packing/catalog validation, test fixtures and the shared Linux contract.
Keep strict mounts. Prove older tagged hosts give newerAutoByteus before Install
and the current pair installs/starts with only the intended shares. Add durable
coverage at the owning stage. Re-review and revalidate the changed boundaries;
repeat delivery refresh, docs sync and verification on the corrected package.
No public tag change, fallback to broad roots or release workaround proposed.

### Verification from evidence — incomplete

API-REV-005 passed (92.1% repository, 95% final, all seven categories at 95%).
Strong evidence for the **matched** test pair; it cannot establish compatibility
with a released host. Below are observations from the proof matrix, case files
and integrated checks. “Proven” is scoped to these checks, not final acceptance
of a replacement build. R2…R5 = evidence/api-e2e/round2…round5; SKL numbers
refer to SKL/SKL-NN.json in that round. IMP files are under evidence/implementation.

| AC | Cases and evidence inspected | Observed | Judgement |
| --- | --- | --- | --- |
| 001, 009, 016 | R2 SKL-01/03, AE-03-row.log, IMP-67/69 | Test home and disk paths accepted as appropriate; ~/.local and ~/Applications write refused, test disk allowed. Native calls mocked. No founder-created /opt test folder. | User Check — /opt pending |
| 002, 003 | R2 SKL-01/03, IMP-69 | Sensitive link, traversal, second name, duplicate identity and test-disk refusals; different computer binds, no host Docker calls. | Proven on Mac and core paths |
| 004, 005 | R2 QR-002.log, SKL-03 | Exactly four VM mounts: two always writable and one per added folder; root write fails even after remount; no home marker; write belongs to Mac user. | Proven for matched Mac pair |
| 006, 014 | R2 SKL-05, SKL-R.log, IMP-67 | Pending with one left, applies on last close; restart 204; write/delete, then touch denied after reverting to Read. Scripted provider recovery is not a paid run. | Proven for matched pair |
| 007, 008 | R2 SKL-01…04, AE-03-row.log | Missing/removal and preservation checks; two UI tests with native calls stubbed. Not an actual Finder or clipboard check. | User Check — Finder, Copy path pending |
| 010, 017 | R2 SKL-01/03, QR-002.log | Live change 195 ms, 11th entry 409, 12 vs 2 mounts +333 ms. | Proven on Mac |
| 011, 015, 018 | R2 SKL-01…04 | NOT_LISTED, AMBIGUOUS and INVALID, nested path reads, both subfolder writes succeed without disturbing the running guest; shared root created, existing file kept, root recreated. | Proven on Mac |
| 012 | DEC-041, linux-handoff-note.md, core checks | Mac-only package. Linux runtime evidence is required by the Linux build, not waived or claimed here. | Deferred to Linux gate (DEC-041) |
| 013 | docs-sync-report.md | Access and mounts documented, but version and lifecycle assertions cannot stand as written. | Not Proven — sync blocked |
| 019, 024 | R2 SKL-06, R3 DSK-APP-receipts.log, R5 PANEL.json, IMP-67 | Temporary close 204 vs kept stop 200; View only, control-only typing, Open targets matching tile. R5 real browser and guest, synthetic node. | Proven for tested pair |
| 020, 021, 025 | R2 SKL-06…08 | Same container on restart, exit 0 in 3282 ms with no processes; login and newly written file survive rebuild, system marker gone. | Proven for tested pair |
| 022 | IMP-69, computer-kept.test.ts, DSK-05 | Separate running and kept limits: fifth stopped vs refused; idle stop with test clock. | Proven |
| 023 | R4 SKL-09, CFA-DS013/CFA-DS013.json | Research stopped → ready, kept-file read; destroy COMPUTER_NOT_YOURS. Application denied, stopped, listed 0. | Proven |
| 026 | R2 SKL-10, R3 DSK-APP-receipts.log | Two test image tags, data and agent retained, one-use access 201 then 401, unknown tag leaves no computer. | Proven with local images |
| 027 | R3 SKL/SKL-11*.json and SKL-11-card.log, DSK-APP-receipts.log, IMP-40/42 | R3 supersedes R2 failure. Interrupted update marked replacing, start refused, alert cleared on retry. Disk inode 907804447, login and file retained across Lima 2.3.0→2.3.1 and Docker 29.10.1→29.10.2. Named confirmation and Remove clears machine and records. | Proven for tested updates, not old host compatibility |

R3 AE-03 Nuxt/Electron excerpts: 7,065 passed (3 skipped) and 584 passed;
AE-04 705 passed (989 skipped); CEL 7 passed (6 skipped). Skips not credited.
Earlier CMP/run.log 8 passed, CMP-01 paired relay and CMP-03 matched file
read-only denial are not the final rerun. Earlier R-6/R-7 timeout causes
remain unknown. R4 evidence is indexed in DR-002; the mobile probe now equals
beta.8, not a new run of the earlier probe. R5 MERGE-cleanup.log records
cleanup. No missing-evidence waiver for the contract failure.

DEC-040 and the requirements' release gate require the founder's word for
the final Mac Install, CEL-03 and CMP, the founder-created /opt/<t> and
manual Finder/Copy path checks before personal. Asked, then advised holding
the checks pending design recovery; no approval assumed and none run here.
No install, live provider, running app, host Docker or owner data touched.
Use test data only, one heavy run at a time; DEC-044's clone exception
was for 3d8ddd65d6 only.

### Delivery disposition

- docs-sync-report.md and handoff-summary.md record the block. No long-lived
  edits, release notes or archive yet. delivery-revision-record.md: DR-003.
- RELEASE.md at origin/personal 5e81330a61: **no release** by default and
  per ticket (separate autobyteus-801). No guide deviation or new release
  check proposed; the version issue is locally reproducible. No build for
  publication, signing, tag, pipelines, deployment or rollout.
- Data: design decisions “Discard or Rebuild” for the old temporary list
  and the unreleased no-image stamp, not user files.
  RDC-r2/RDC-01.json: old records preserved separately, new list empty,
  results kept and unrelated containers untouched in the migration fixture. No delivery migration, deletion or rollout
  to reverse. Reassess the unreleased-state premise separately from host
  compatibility; do not infer a previously published engine from a host tag.
- Verification **blocked**. No final commit, push or merge to origin/personal
  or either side repo's main. No update to the user's checkout
  /Users/normy/autobyteus_org/autobyteus-workspace-superrepo. Keep active
  ticket worktrees and branches for recovery. No delivery process left;
  diagnostic temp directory removed. No successful terminal return.

---

## DR-002 — prior record (resolved by IR-007 / API-REV-005)

**Blocked: two new locale conflicts on the beta.8 base. Local Fix → implementation.**
Large / High, Code Review. DR-001's three conflicts and prior rerun plan are
closed, not the reason for this block. Only the current record above DR-001
applies to the new merge.

## DR-002 — base refresh after CRR-010

- IR-006 integrated 441b6f8666 at 3d8ddd65d6; CRR-009 passed (9.9/10;
  CR-8/9/10 Low). API-REV-004 passed (92.9% repository, 95.0% final);
  CRR-010 passed with no findings. The five blocked integrations are resolved.
  In evidence/api-e2e/round4 I checked MERGE-int and MERGE-app excerpts
  (17 and 16 tests), AE-05-summary.json (MSP-83-1…6 pass), CFA-excerpt.log
  (11+1), CFA-DS013/CFA-DS013.json (application denied, stopped, listed 0),
  SKL/SKL-09.json (user reads kept-file, ready, deletion refused), and
  MERGE-cleanup.log (no host Docker calls; test roots removed from active paths).
  These are receipts for 3d8ddd65d6, not a new verification verdict.
- In the same ticket worktree, local `git merge --no-ff 056b97c111` into
  786ec28d95 produced c69052d922. No change outside tickets/ since 3d8ddd65d6.
  No checkpoint needed; the two untracked DR records and five build folders
  were preserved. Extensions 7990933 and skills c30007e still contain fetched
  origin/main ac4ed3d and 9473526 respectively.
- Two fetches confirm origin/personal 5e81330a61 (74 new commits since
  441b6f8666). No changes to TESTING.md, RELEASE.md or DESIGN.md since that
  base. `git merge-tree --write-tree c69052d922 5e81330a61` exits 1. No
  merge in progress. This newer base is not integrated or tested.
- Both conflicts are in autobyteus-web/localization/messages/{en,zh-CN}/workspace.ts.
  808 removed the obsolete ComputersPanel.starting key; 778 added
  DelegatedLaunchList.team with {count} immediately after it. Preserve the
  deletion AND the addition in each locale. The latter is read in
  components/conversation/DelegatedLaunchList.vue:11. Taking either side
  wholesale would lose an intended change. No new wording decision needed.

### Delta plan for the integrating engineer (not run)

Merge the newly fetched personal **into the ticket**, adjusting for any further
advance. Outside tickets/, 441b6f8666 → c69052d922 has 136 paths; 441b6f8666
→ 5e81330a61 has 145. The four paths in both are the two above, GLOSSARY.md
and autobyteus-web/docs/settings.md (automatic; inspect both documentation
additions). Record actual incoming paths vs c69052d922, resolution, commands,
results and checks for API/E2E. Do not replay DR-001.

1. Both typechecks, codegen:check, check:contract-dist (collaboration and team
   declarations changed), licensing, hygiene, strict check:module-cycles on
   the integrated commit vs fetched origin/personal with warning dispositions.
2. Both locales: localization guards, literal audit, catalog specs, ComputersPanel,
   ToolCallIndicator and launch list coverage. Check the removed key stays unused
   and the new key occurs once per locale with matching placeholder.
3. All ticket unit/spec files (19 server, 13 Nuxt, one Electron preload).
   API/E2E: PANEL CP-02 (create card → correct tile) against the new tool
   result reader and indicator, only on the test engine. Assess remote
   delegation intersections CMP-03/06 and DSK-06 (no explicit launch choice)
   against changed delegation and receiver paths; reuse unchanged behavior
   where justified, coordinate CMP with the mandatory final owner gate rather
   than repeating it. No permission for live spending or host installs here.
4. Incoming computerToolResult, toolCardPresentation and ToolCallIndicator
   specs, mobile-shell case-ID check, plus affected delegation schema / remote
   tests that exercise the computer boundary. MSP-83 is base-only now.
   The AGY addition selects a 778-specific prompt. No new lockfile or global
   harness change. Reuse 3d8ddd65d6 results outside these intersections,
   including the resolved configuration/worker checks and prior engine recovery.

DEC-044 records no wait for load, one heavy run at a time; it authorized the
offline clone install only for 3d8ddd65d6, not this new tree. No founder app,
data, Docker Desktop/nodes, or installs. DEC-040's separate final Mac checks
remain pending; AC-012 belongs to the Linux build (DEC-041).
No delivery checks started on a conflicted tree, no final docs sync or
handoff, no verification or archive, no pushes, checkout update or release.
No delivery processes left; keep worktrees. Terminal return blocked.

---

## DR-001 — prior record (resolved by IR-006 / API-REV-004)

**Blocked at initial base integration. Local Fix → implementation engineer.**
Large / High, Code Review route. No authorization to merge to personal or release.
This is the blocker record, not a verification receipt or a handoff for use.

## Initial delivery integration refresh

Bootstrap: investigation-notes.md, origin/personal a8d348cd22. Target guide:
RELEASE.md on fetched origin/personal 441b6f8666 (beta.7, 123 commits since bootstrap;
confirmed by a second fetch). No finalization steps or deviations. Working directory:
`/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder`,
branch `codex/autobyteus-808-share-any-folder`.

- Reviewed: IR-005 aaec5ea6ea, CRR-007 Pass (CR-8/9 Low), API-REV-003 Pass
  (95.0% final / 90.3% post-repository), CRR-008 Pass. The API branch tip 43e9ecb7e7
  includes 97c70c5a71 with implementation and review through 5168fb45c4.
- The ticket tip 3146d2047d carried two additional implementation records.
  No separate checkpoint needed: no pending tracked changes. Left five untracked
  dist directories alone. Local `git merge --no-ff 43e9ecb7e7` succeeded at
  fc62797871. Only implementation-handoff.md and implementation-revision-record.md
  differ from the API tip; no product/test delta. Neither branch was pushed.
- Extensions 7990933 contains fetched origin/main ac4ed3d; skills c30007e
  contains fetched origin/main 9473526. No change or push in either repository.
- `git merge-tree --write-tree fc62797871 441b6f8666` reports three content conflicts
  (exit 1). The base is **not** integrated. No MERGE_HEAD or unresolved files left
  in the index. The preview tree is not a candidate. No integration checks started;
  the candidate to test must first be committed. No docs sync, handoff summary or
  release notes on this stale base; only this blocker and its revision record.

## Local Fix and impact plan for the integrating engineer

Fetch personal again and merge it **into the ticket branch**, not the reverse.
Adjust the plan for any new arrivals; record the actual merge, resolutions, changed
sets, commands, results and remaining checks in the implementation handoff.
S = autobyteus-server-ts, W = autobyteus-web. Prospective sets outside tickets/
(`git diff --name-only a8d348cd22 <tip> -- ':!tickets'`): own fc62797871 = 137;
base 441b6f8666 = 296. After resolution compare fc62797871 to the real merge
for the effective incoming set. These are all seven shared paths:

| Path | Preview and behavior to preserve |
| --- | --- |
| S/src/application-platform/runtime/build-application-platform-runtime.ts | Conflict at ApplicationPlatformBuildInput: 808 supplies the optional shared runLookupStore (design DS-013); 810 requires workerStderrEcho. Preserve both, standalone fallback, history and conversation wiring. |
| S/src/compositions/studio-application-services.ts | Conflict at build call: Studio passes the same lookup used for computer ownership and null for worker stderr. Preserve standalone's separate behavior. |
| W/tests/e2e/mobile-turn-failure-cases.mjs | Two conflicts in MSP-83-5. Base aeb6f88677 and ticket 5e9b989630 separately fixed the same race. The base holds outgoing frames by turn and checks both result frames. The ticket also adds a socket interceptor **outside** the markers. Keep one coherent mechanism, not two. Compare the entire file to base; preserve one command per phone, both orders, one turn, accepted/already_continued and closed controls. FU-808-06 concerns displayed text, not this resolution. |
| S/src/api/rest/index.ts | Automatic; retain shared-folder routes and application conversation dependency. |
| S/tests/integration/application-computers/run-binding-deletion-computers.integration.test.ts | Automatic; check incoming operation queue plus ticket ownership and deletion. |
| S/tests/unit/node-access/node-route-permissions.test.ts | Automatic; phone conversation permissions must not widen computer or shared-folder access. |
| GLOSSARY.md | Automatic; read both additions. |

**Rerun by impact (planned, none run here).** Use TESTING.md on the integrated
commit. Split executable work by owning stage, recording each result once.

1. Cheap gates: both package typechecks, W codegen:check, check:contract-dist,
   Python licensing and repository artifact hygiene, and `pnpm check:module-cycles`
   in **strict mode** on the clean integrated commit vs current origin/personal
   (record mode, target, base, HEAD, warnings). Use the incoming baselines.
2. Shared files: application platform/runtime isolation, Studio and standalone
   composition, worker stack reporting, route permissions, REST application pages,
   shared folders, application-computers integration. Check the phone case-ID spec;
   API/E2E should rebuild server and mobile bundle and run MSP-83-1 through -6
   (shared probe file, both orderings of -5). Use a fresh output directory.
3. Ticket tests: all changed unit/spec files (19 server, 13 Nuxt, one Electron preload),
   and the binding deletion integration above. For API/E2E include CFA-01…11 on
   the isolated test engine: S/tests/fixtures/application-computers/build-package.mjs
   changed frontend contract 6 → 7, and ownership and worker composition meet here.
   Check kept-computer access (AC-023, SKL-09) and application exclusion units against
   the merged lookup. Use that suite's dependencies if needed.
4. Incoming tests through changed paths: application-framework boundaries, application
   platform, affected application backend/orchestration integrations (worker stack,
   binding deletion and stop), REST pages/phone and conversation route tests, built
   application and standalone configuration E2Es. Rebuild S and run
   test:integration:prepare before the affected integrations. Identify gated cases
   separately; skips are not passes.
5. The lockfile additions are confined to the three example apps and devkit importers,
   not a new server/web runner. The context-file helper changes the fixture's SDK
   contract. Check consumers rather than repeating unrelated suites. The released
   migration order now includes 20261211_remove_docker_desktop_computers: check
   registry order and affected startup/migration paths. The mobile probe adds
   MSP-789 IDs. Reuse prior results outside these intersections, including unchanged
   engine package and update recovery evidence. Reassess if actual resolutions differ.

Use test data only, clean env and test HOME as in DEC-040; one heavy run at a time,
only at load ≤20 (observed above 20), no wait loops. No founder app/data, Docker
Desktop or founder Docker nodes. No host install or live provider action authorized here.

## Verification and release state

- Verification **not complete**. No acceptance judgement on a conflicted integration.
  Resume the evidence audit from api-e2e-execution-coverage-report.md, round 3
  proof and named case files plus merged-state evidence. No evidence waiver.
- DEC-040 and requirements Release gate: before merging to personal, the final
  package on this Mac still needs the founder's word for Install, CEL-03 and CMP,
  the founder-created /opt test folder (AC-001/009/016), and manual Finder checks
  (AC-007/008). Isolated runs and mocked native calls do not replace this gate.
  AC-012 is the Linux build's gate under DEC-041, not a claim of Linux validation.
- No release (ticket constraints, release work separate in autobyteus-801).
  No archive, final commit/push, target merge, checkout update, install, tag,
  signing, publication, deployment, data action or cleanup of active worktrees.
  No delivery processes running. No rollout to reverse. Keep ticket in progress;
  terminal return is blocked pending resolution, review, validation and verification.
