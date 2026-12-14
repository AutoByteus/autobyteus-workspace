# API/E2E execution coverage report — autobyteus-792 — Parts A and B

Current assessment: API-REV-012 **Pass, 95.0%**. The Linux desktop app, an upgrade from the previous release and the Linux server container run on the merged code (Ubuntu 24.04 arm64 VM). x64 Linux was built but not run. API-REV-011 covers the base merge, API-REV-010 the real Windows PC. API-REV-003 covers Part A2. The SR-001 interpretation of AC-A2 was too broad; do not use the earlier result as clearance for d46741823d.

## Round and routing — historical baseline

2026-12-13, API-REV-001, initial after SR-001 / IR-001, no prior failure reroute or base merge. **Small / Low, direct.** Only Part A (former 819). See api-e2e-coverage-investigation.md for authority and inventory, api-e2e-revision-record.md for history.

## Tested builds and environments

- X = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-stamp-read, extensions 9784eb741cf048fd11589029e6c7c284486cfa9d on 43c5911aff. T = tickets/in-progress/autobyteus-792-windows-computer-engine in sibling autobyteus-792-windows-computer-engine, superrepo a357cf33a6. Evidence relative to T/evidence.
- macOS arm64, Node 22.23.1 non-root. IMP commands and versions in log headers. The scripted Lima and Docker binaries are real child processes with test-only state, not a virtualization test. File access, file contents, archive handling, program placement and the package's public lifecycle are real. No published catalog or provider.
- No superrepo product or build changes. Workspace runtime, module graph and web gates are not the extension project's test/build surface. Ticket-record checks only in the superrepo; delivery here is an independent extensions merge, not a merge into personal.

## Cases — repository

| Case | Requirement / mode | Command / directory | Result | Evidence and interpretation |
|---|---|---|---|---|
| IMP-01 | A1/A3, reused prior negative control | X at 43c5911aff + initial tests, node --test --test-name-pattern="792 REQ-" tests/computer-engine.test.mjs | Expected Fail (baseline) | IMP-01-reproduce.log: rm EISDIR instead of explicit refusal, Downloading Lima (1 of 3) on unchanged pins. Not a current failure. |
| IMP-02 | A1…A3, reused entire package on exact candidate | X: node --test --test-concurrency=1 "tests/*.test.mjs" | Pass | IMP-02-package.log: 66 passed, 0 skipped. Tests 3/5/13 setup and rebuild, 6–12 update and recovery, 14–16 both fixes, 17 start. uid 501 exercises mode 000. |
| IMP-03 | A4, reused plus source inspection | X: git diff --check and --numstat 43c5911aff HEAD; node --check both files; count per log | Pass | IMP-03-review.log: 2 files, 587 nonblank, 500 effective vs 490. IMP-02 tests 1/2 for role and layout. |
| IMP-04 | ticket baseline only | superrepo 860e41a744 + staged IR evidence: both Python guards | Pass | IMP-04-ticket.log: licensing and repository artifact hygiene passed. IMP-02 and IMP-04 initial temp rmdir failures followed by verified cleanup per each receipt. |

## Post-repository confidence and broader decision

| Category | Repository | Why / remaining uncertainty |
|---|---:|---|
| Requirements and AC | 95% | All four have matching evidence; independent sequence would confirm recovery. |
| Changed-boundary directness | 95% | Calls the actual server part with real on-disk failures; packed layout inspected but not executed. |
| Integration realism | 90% | Actual commands and archives with scripted VM; test retained disk through the next successful invocation. |
| Environment and fixtures | 95% | Correct OS, Node and non-root permissions; no real machine needed for the pre-command boundary. |
| Failure and lifecycle | 90% | Negative checks stop at rejection; confirm transient fault then retry on the same state. |
| User surface | N/A | No browser or desktop code changed. Exact public status/refusal message is checked in A1. |
| Durable regressions | 95% | Both prior defects reproduced, suite covers the approved rebuild exceptions and marker retry. |

**93.3% (560/6). Broader validation Required:** use A-REC against the packed server part. A user may retry after access returns. Prove no mutation, then same disk and engine-only update with unchanged source archives unavailable. A real guest, desktop or Windows action adds no evidence about the package's read decision and is outside this scope.

## Cases — supplemental

| Case | Requirement / mode | Command / directory | Result | Evidence and interpretation |
|---|---|---|---|---|
| A-REC | A1/A3 recovery; A4 packaged identity | X: env -i PATH=<PATH> node T/evidence/A-REC.mjs | Pass | A-REC.log exit 0. Temporary scripted harness from X/tests/computer-engine.test.mjs before its first test; executed the actual packed module. |
| A-ART | Updated ticket artifacts | superrepo: python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py | Pass | A-ART.log exit 0, staged ticket paths. |

## Acceptance-Criteria Proof — API-REV-001

| ID | Status | What shows it |
|---|---|---|
| AC-A1 | Proven | IMP-02-package.log #14–15 with X/tests/computer-engine.test.mjs:382–422. EISDIR, mode 000, invalid JSON, null, null/array pins and bad/present-null image give identical install and start errors and status ready:false with the reason. No tool calls; disk sentinel and original image survive. A machine list failure still throws separately. A-REC.log: non-root EACCES, zero commands or progress and no partial cleanup, unchanged disk, image, installed CLI and Lima inode/hash. Restoring only permissions returned readiness on the exact same stamp. |
| AC-A2 | Proven | IMP-02 #3, #5 and #13: first setup downloaded all four pins; a missing stamp after interruption, and a 770 pins object without image, each permitted the expected teardown and rebuild. #14 distinguishes invalid records with an image key. |
| AC-A3 | Proven | IMP-02 #16: no fetch for identical pins with absent Lima/CLI archives, then Docker Engine 2 (1 of 1). #6–12 preserve original image, atomic writes and interrupted replacement handling. A-REC.log: all three program archives removed from cache, only engine-2.tgz available at origin. Unchanged install succeeded without downloads; only engine selected before and after a failed boot with a replacing marker. Retry worked with that archive evicted again. Start and stop succeeded, same four identities. |
| AC-A4 | Proven | IMP-03-review.log and diff 43c5911aff..9784eb741c: only the package module and one test file changed. 500 effective lines (587 even including standalone comments) under 600. IMP-02 #1–3, #17 and A-REC: contract 4, same C-2 actions/endpoint, C-D pins and image shape; packed server byte-identical to reviewed source. |

## Final validation confidence

| Category | Repository | Final | Evidence and limit |
|---|---:|---:|---|
| Requirements and AC | 95% | 95% | Explicit refusals, preserved exceptions, selective downloads and scope all proven. This does not recover an already missing file. |
| Changed-boundary directness | 95% | 95% | Tested the shipped module layout and original package lifecycle using local pins; no publication. |
| Integration realism | 90% | 95% | Cross-step recovery used real file modes, child processes, archives and checksums. The VM disk is a sentinel; no guest behavior inferred. |
| Environment and fixtures | 95% | 95% | Non-root Darwin permission enforcement and missing archives at both cache and origin. Hardware I/O errors not induced. |
| Failure and lifecycle | 90% | 95% | Recovered access, repeated only interrupted replacement, restarted the same scripted instance. No stop/delete in the refused operations. |
| User surface | N/A | N/A | Exact text checked at the package boundary; no claim about UI rendering. |
| Durable regressions | 95% | 95% | Direct red/green package tests exercise both changes. Compound retry is a ticket-only diagnostic. |

**93.3% → 95.0% (570/6)**, equally weighted applicable categories. Broader validation **Required, completed** at the packed package boundary. No critical missing proof or evidence decision pending. No real VM or desktop check needed for these package-local rules; no claim about them or Windows.

## Persistence, scope and cleanup

- Current records are directly usable without migration. No compatibility shim: only ENOENT and the explicitly approved pins object lacking image mean set up again. A physically absent record still permits destructive rebuild by design. An unreadable record is not repaired; a retry after the access problem is resolved is safe. Marker semantics and cleanup after a successful operation are unchanged.
- IR-001 changed X/tests/computer-engine.test.mjs. No additional durable tests or production files changed by API/E2E. T/evidence/A-REC.mjs uses the existing scripted harness in a temporary directory, local packer and test files, with no external clients. The probe removed its exact private directory and verified absence. A-ART's private HOME removed from active paths. X clean. No background jobs.
- No new defects. Delivery docs-sync: update X/README.md:69–71 (“no valid stamp”, “every pin”) to distinguish unreadable vs missing/770, and first setup vs selective updates. Scope of the code fix remains two files.

## Historical result — API-REV-001

**API-REV-001, Part A: Pass, 95%. Small / Low. Test review: Not Required — direct low-risk route.** Hand off for separate delivery of the extension fix to extensions main. Linux and 801 need the remote hash. No release, catalog change or publication. Keep the workspace ticket open for Part B.

## API-REV-002 — revised Part A (2026-12-13)

SR-002 / IR-002 after API-REV-001 and DR-001. Small / Low, direct, no base merge. Trigger: Linux SR-014 A1 exposed a gap in the previous rule and proof. Authorities and reuse decisions: api-e2e-coverage-investigation.md, API-REV-002. Same worktrees as above; T at 892fed7158, X at 5b097d97b5347cc5144d03ff65b84545239997be on b6c7c1d558428de8822fea1313fa40e18e2e548c. Evidence relative to T/evidence. Darwin arm64, Node 22.23.1 uid 501. X checks use a clean environment, temporary local files, test archives and scripted commands. The Linux diagnostic is historical evidence only.

### Cases — repository, API-REV-002

| Case | Mode / directory / command | Result | Evidence and interpretation |
|---|---|---|---|
| IMP-05 | Reused, X d46741823d + regression tests: node --test --test-name-pattern="792 REQ-A1: an unreadable" tests/computer-engine.test.mjs | Expected Fail | IMP-05-incomplete.log: missing expected rejection on empty pins. linux-sr014/d46741823d.txt A1 and finding.md identify six destructive paths, not six failures of the corrected build. |
| IMP-08 | Reused, X 5b097d9, same command as IMP-05 | Pass | IMP-08-record.log: parent plus 21/21 subcases, none skipped. #11–16 cover all six reported forms. The actual assertions check all three hooks, bytes, logs, calls, progress and retention. |
| IMP-06 | Reused, X b6c7c1d: node --test tests/computer-engine.test.mjs | Pass | IMP-06-engine.log 29/29, 0 skipped. Use #1–13 and #15–29; #14 replaced by IMP-08. #5 and #13 exercise the two allowed rebuilds. |
| IMP-07 | Reused, X b6c7c1d: git diff --check and --numstat d46741823d HEAD, node --check on both paths, count per receipt; inspected final git diff and git show ac4ed3d:computer-engine/server/index.mjs | Pass | IMP-07-review.log: same 500 effective lines, 586 nonblank. Diff b6c7c1d..5b097d9 is confined to #14. The historical writer used four nested hashes; the current writer still uses three pins plus a separate image. |
| IMP-02 | Reused subset, X 9784eb7, round 1 command | Pass | IMP-02-package.log: other 37 tests only. Since then only README, engine and engine tests changed. This is not a new whole-suite run. |
| IMP-09 | Reused, T c07e30eed5 + staged IMP logs: python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py | Pass | IMP-09-ticket.log, both checks passed before this round's API evidence. |

### Post-repository confidence — API-REV-002

| Category | Score | Basis and gap |
|---|---:|---|
| Requirements and AC | 95% | Negative matrix and both rebuild controls; verify the historical writer's own pin values. |
| Changed-boundary execution | 95% | Real file and public hooks; packing tested separately. |
| Integration realism | 90% | Verify the new reader through the packed module and an actual interrupted write sequence. |
| Environment and fixtures | 95% | Non-root Darwin, scripted clients; no guest needed to reach refusal. |
| Failure and lifecycle | 90% | No loss through refusal shown, not yet through restoration and subsequent retry on this build. |
| User surface | N/A | Package status and error text only, no UI change. |
| Durable regressions | 95% | Negative proof on old code, expanded positive and negative controls at the exact boundary. |

**93.3% (560/6). Broader validation Required:** rerun A-REC using local packExtension, verified module bytes and test pins. Test the six rejected forms before the positive controls, then check recovery including a real marker written by the package. Local archives, private HOME/TMPDIR and one worker. No guest or remote services: the decision precedes a real program call. This replaces the earlier packed proof, not the Linux team's independent checks.

### Cases — supplemental, API-REV-002

| Case | Mode / directory / command | Result | Evidence and interpretation |
|---|---|---|---|
| A-REC | X 5b097d9: env -i PATH=<PATH> node T/evidence/A-REC-r2.mjs | Pass | A-REC-r2.log exit 0: six “refused” lines followed by “complete v4 restored”, “separate ac4ed3d four-hash control”, then the actual failed update marker and “inodes and hashes identical”. A-REC-r2.mjs loads the packed module and scripted helpers. |
| A-ART | T worktree root: python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py | Pass | A-ART-r2.log exit 0: “Licensing is consistent.” and “Repository artifact hygiene check passed.” on staged paths. |

### Acceptance-Criteria Proof — API-REV-002

| ID | Status | What shows it |
|---|---|---|
| AC-A1 | Proven | IMP-08-record.log #1–10 and X/tests/computer-engine.test.mjs #14: injected EIO on this file only, real EACCES, EISDIR, malformed JSON and other invalid shapes. Identical error on install/start and status ready:false; no call, log or transfer; data preserved. A-REC-r2.log “fault” through “restored permission only”: mode 000 preserved record bytes, partial download, disk, image, installed CLI (data/docker) and Lima. IMP-06-engine.log #15 still propagates unrelated list errors. |
| AC-A2 (revised) | Proven | IMP-08 #11–16 and A-REC-r2.log: incomplete v4, interrupted v4, empty pins, wrong fourth key, null image pin and extra pin all gave “Its setup record cannot be read: its content is not a setup record. Nothing was deleted.” across status, start, Update and same-version Install. No commands or cleanup even with all replacement archives available. Bytes and inode/hash checks in A-REC-r2.mjs. IMP-08 #17–21 reject a marker in place of a hash, uppercase, short and array values and an extra outer key. IMP-06 #3/5/13 and separate packed fixture: absence permits setup; ac4ed3d's four nested hashes give not set up, then force-stop/delete, fresh setup and current ready record on Install. No other tested shape permitted clearing. |
| AC-A3 | Proven | IMP-06 #6–12 and #16 plus A-REC-r2.log: unchanged install with all program archives absent fetched nothing. Only engine-2.tgz available upstream. Boot interruption wrote a real engine marker; with its image removed it refused and preserved the machine. Fixture restored the exact marker bytes; retry after archive eviction downloaded Docker Engine 2 (1 of 1) only. Packaged start/stop succeeded, same disk/image/CLI/Lima inodes and hashes. |
| AC-A4 | Proven | X diff d46741823d..5b097d9 confined to computer-engine/server/index.mjs and tests/computer-engine.test.mjs. IMP-07-review.log 500 effective / 586 nonblank, under 600. IMP-06 #1–3, #17 and A-REC-r2.log: contract 4, packed server SHA-256 58aed841c1c30190da5fdee922e54e00ded94c1b45a0c8a622fb8cb5694d5b91 matches source. Same C-2 endpoint/actions and C-D marker and final record. |

### Final validation confidence — API-REV-002

| Category | Repository → final | Basis and residual |
|---|---:|---|
| Requirements and AC | 95% → 95% | Rejected incomplete forms and confirmed both allowed rebuilds. The exception recognizes structure, not the file's origin. |
| Changed-boundary execution | 95% → 95% | Actual packer, package bytes and public hooks. Not a published artifact. |
| Integration realism | 90% → 95% | Real filesystem, permissions, cache, checksums and subprocesses; scripted machine and disk marker, not a guest. |
| Environment and fixtures | 95% → 95% | Correct Darwin architecture and non-root permissions. I/O fault injected, not a hardware test. |
| Failure and lifecycle | 90% → 95% | Repeated refusal on retained state, then restoration and interrupted Update retry through a working start/stop. Not automatic repair. |
| User surface | N/A | Exact package messages tested; no UI behavior changed or inferred. |
| Durable regressions | 95% → 95% | Corrected positive control and all six durable regressions in IR-002. The compound packed journey is evidence only. |

**93.3% → 95% (570/6)**, equally weighted applicable categories. Broader validation **Required, completed**. No critical unproven behavior, accepted gap or user-only step for Part A.

- **Transition:** current records directly usable. Missing (ENOENT) and the precise four-hash 770 shape remain destructive rebuild cases by design. There is no migration or repair. The fixture restoration demonstrates behavior once valid bytes are available; it is not advice to delete or rewrite user data.
- **Scope and cleanup:** IR-002 updated X/tests/computer-engine.test.mjs only for durable coverage; no API/E2E durable test edits. A-REC-r2.mjs is ticket evidence, not a parallel suite. Scratch removal verified in both receipts; no running services. X stayed clean. As in round 1, the workspace holds records only, not a software integration. No workspace runtime, typecheck, graph or fresh-build gate for this independent extension check; no owner data, real VM, Docker, credentials, Windows or publishing used.
- **Delivery:** sync X/README.md:72–75 to require only pins at the top level, and exactly lima, image, engine, cli (all lowercase 64-hex) inside pins for the historical exception. Return the corrected extensions main hash for Linux and 801; the older d46741823d receipt is not clearance. This run does not satisfy Linux's own gates.

## Historical result — API-REV-002

**API-REV-002, Part A only: Pass, 95%. Small / Low. Test review: Not Required — direct low-risk route.** All six Linux SR-014 A1 regressions resolved on 5b097d97b5. Deliver separately to extensions main. No catalog, publication or release. Leave this ticket open for Part B.

## API-REV-003 — Part A2, Ubuntu boot (2026-12-13)

SR-003 / IR-003, Small / Low direct after DR-002; no base merge. Ticket records in T at 27cf9fa1e7. X = /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-netplan, 8b1482dc2be817ffb62d5efb911100964f44d036 on 331725ecd9. Darwin arm64, Node 22.23.1 uid 501. Paths below relative to T/evidence. Standalone extensions change, not a workspace product change; same build and workspace test exclusions as before.

### Cases — repository, API-REV-003

| Case | Command / directory | Result | Evidence / notes |
|---|---|---|---|
| IMP-10 | Reused, X 331725ecd9 plus new test: TEST_LIMACTL=<verified> node --test --test-name-pattern=AC-A5 tests/computer-engine.test.mjs | Expected Fail | IMP-10-no-param.log missing string in generated YAML, not a prior Mac boot failure. |
| IMP-11 | Reused, same command on X 8b1482d | Pass | IMP-11-validate.log: pinned Lima SHA, version 2.3.1; “limactl validate vm.yaml passed” and “limactl validate lima.yaml passed”. Scripted boots. |
| IMP-12 | Reused, X 8b1482d: TEST_LIMACTL=<verified> node --test --test-name-pattern="^(?!.*AC-A5)" tests/computer-engine.test.mjs | Pass | IMP-12-engine.log: 51 passed incl. 21 nested, zero skipped. #4 also ran, so count once. #14–17 cover A1–3, #18–20 mount/start behavior. |
| IMP-13 | Reused, X: git diff --check and --numstat 331725ecd9 HEAD, node --check both files, count and template per log | Pass | IMP-13-netplan-review.log, corrected count 500 effective / 586 nonblank unchanged. Template lines 90–94 match. Inspected both-file delta and callers. |
| IMP-02 | Reused unaffected subset only, X predecessor 9784eb7, round 1 command | Pass | IMP-02-package.log: 37 non-engine tests, not a fresh run. No other package or packer change. |
| IMP-14 | Reused T cee2b8e387 plus staged logs, both Python guards | Pass | IMP-14-ticket.log licensing and artifact hygiene passed before API evidence. |

### Post-repository confidence — API-REV-003

| Category | Score | Evidence and uncertainty |
|---|---:|---|
| Requirements and AC | 50% | Both descriptions validated, mandatory real Mac VM boots not yet observed. |
| Changed boundary | 90% | Actual package writer and real Lima parser. Guest consumption unproven. |
| Integration realism | 50% | Scripted CLI cannot observe Ubuntu service startup. |
| Environment / fixtures | 75% | Correct Darwin architecture and Lima version but scripted guest. |
| Failure and lifecycle | 75% | Negative config, update and restart controls; neither real serial stream checked yet. |
| User surface | N/A | Package-only change; no UI timing or behavior claim. |
| Durable regressions | 95% | Red/green configuration test on both generated paths with opt-in real validation. |

**72.5% (435/6). Broader validation Required.** AC-A5 needs the actual package, pinned Ubuntu VM on this Mac and two separately measured boots on one disk. First creation calls LIMITS.create (600 s); the update calls LIMITS.boot (180 s). Compare **both** to 180 s per AC-A5. Progress brackets surround limactl start (including the update's YAML write); exclude archive transfer, Docker replacement and stop. A validator alone is insufficient. See investigation for safety and cleanup plan. DEC-010 (7d525552f3) resolves the >20 load question: one isolated run now with 1-minute load at both ends of each boot. No waiver of proof.

### Cases — supplemental, API-REV-003

| Case | Command / directory | Result | Evidence / notes |
|---|---|---|---|
| A-PINS | X: env -i PATH=<system> HOME=<root> TMPDIR=<root> node T/evidence/A-BOOT.mjs pins | Pass | A-PINS.log exit 0, curl over HTTPS and SHA-256 for each archive. |
| A-BOOT preflight | X, system/owned process counts via ps and awk | Not Tested | A-BOOT-preflight.log, shell exited 2 before Node, no VM. Fixed process matcher and confirmed no run marker before proceeding. |
| A-BOOT | X: env -i PATH=<system> HOME=<root> TMPDIR=<root> node T/evidence/A-BOOT.mjs boot | Fail | A-BOOT.log exit 1 **probe only**: first install ready/stopped, then line 200 stat of instance/diffdisk (scripted sentinel) gave ENOENT. A-BOOT-first.log: 14.5829 s, load 38.90→40.64, 617 serial bytes, no wait-online failure, guest optional:true and unit skipped. Finally removed the isolated VM; 0 processes. Update Not Tested on this attempt. Not a product timeout. |
| A-BOOT | X: env -i PATH=<system> HOME=<root> TMPDIR=<root> node T/evidence/A-BOOT.mjs boot | Pass | DEC-010 replacement. A-BOOT-pair.log exit 0. Same disk 914826723, Docker 29.10.1 then .2. A-BOOT-pair-first.log and A-BOOT-pair-update.log: 618 new serial bytes each, no failure matches, guest reports skipped. |
| A-ART | T worktree root: python3 scripts/check_licensing.py && python3 scripts/check_repository_artifact_hygiene.py | Pass | A-ART-r3.log: “Licensing is consistent.” and “Repository artifact hygiene check passed.” |

### A-BOOT observation — one complete replacement pair

DEC-010 was clarified by the Solution Designer (requirements-doc.md at 705a3c7515): one heavy run at a time; a new private fixture was approved after the observer failed. No product source change. Only the fresh install and its in-place update booted on the replacement disk. Both observations below come from **the same successful pair**. A-BOOT.mjs is the corrected ticket probe; A-BOOT.log records the mistaken original stat. Use A-BOOT-pair.log for the result, not a combination of attempts.

- X on Darwin arm64 (10 CPUs, 64 GiB, vz), Node 22.23.1. System PATH /usr/bin:/bin:/usr/sbin:/sbin, private HOME and TMPDIR under /private/tmp. Local packer, contract 4, server bytes compared directly to X (SHA-256 2f70509f8931a1f2c2b7632f52a1da3e6cc90729df7d412d4571b7b498b5cffc). No source patch. The server part used its own isolated helper HOME, LIMA_HOME, CLI config and forwarded guest socket. No host folders shared. The initial fixture's five verified archives and verification marker were moved into the new root; no machine, installed data or state reused. The package verified each archive again before using it. Guest engine only changed; same Ubuntu 26.04 arm64 release-20261129, Lima 2.3.1 and Darwin CLI 29.10.2.
- Entry surface: createComputerEngine → install(ctx) for both, with local downloads via AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS. First install used the DEC-040 older guest engine pin. After stopped status and lifecycle stop, the current pins invoked updateInPlace, not a new machine. Each elapsed time uses performance.now() from the creation/start progress event to the next Docker install/update progress event; one-minute load via os.loadavg() at both events. Whole-hook times include local file transfer, Docker work, guest diagnostics and shutdown, **not** the initial upstream downloads.

| Phase / distinct receipt | Start bracket vs 180 s | Load1 start → end | Whole hook | Observed |
|---|---:|---|---:|---|
| First, A-BOOT-pair-first.log | 15.2278 s | 26.55 → 23.14 | 23.0425 s | Docker 29.10.1 answered. Boot hash 1bc8fc879ffc. Wait-online skipped at guest 3.551841 s. |
| Update, A-BOOT-pair-update.log | 6.1062 s | 21.93 → 20.81 | 13.5707 s | Docker 29.10.2 answered. Boot hash c5b2e30c42fa. Wait-online skipped at guest 3.046712 s. |

Both serialv.log streams were scanned independently before removal; different SHA-256 values, one Ubuntu 26.04.1 LTS hvc0 banner and login prompt each. Neither contains a wait-online failure. **The vz serial stream is sparse**: it does not itself show systemd's service decision. After each Docker answer, before stop, an isolated read-only guest query showed netplan optional: true, service Result=success, ExecMainStartTimestampMonotonic=0, and a boot-specific journal entry saying the wait was skipped. No service timeout. Only safe excerpts, hash prefixes and scan results retained. The final update stamp changed only the engine hash; same disk device/inode/birth time, original image and ready/stopped status. This proves these two boots, not the cause of the historical SKL-11 event.

### Acceptance-Criteria Proof — API-REV-003

| ID | Status | What shows it |
|---|---|---|
| AC-A5 / REQ-A3 | Proven | IMP-10 prior omission → IMP-11 real validator on both descriptions. A-BOOT-pair.log checks both live files for the exact quoted parameter and disabled containerd settings; both starts well inside 180 s, two Docker replies, same disk. Separate A-BOOT-pair-first.log and A-BOOT-pair-update.log as above; no failed systemd-networkd-wait-online. |
| AC-A1 | Proven, unchanged | IMP-12 #15 (21 refusal subcases), #16; prior A-REC-r2 pre-boot refusal evidence remains applicable. The changed writer is never reached on an unreadable record. |
| AC-A2 | Proven, unchanged | IMP-12 #3, #6, #14, #15 cover absent, exact 770 and lookalikes. No change to reader or discard rule. |
| AC-A3 | Proven | IMP-12 #7–13, #17; A-BOOT-pair.log first transfers four files, update only Docker Engine 29.10.2 (1 of 1), kept disk. |
| AC-A4 | Proven | IMP-13 corrected 500 effective / 586 nonblank, no growth; diff limited to vmYaml and tests. IMP-12 #1–3, #18–20 and packed hook verify unchanged contract, markers, mount handling and lifecycle. |

### Final validation confidence — API-REV-003

| Category | Repository → final | Basis and residual |
|---|---:|---|
| Requirements and AC | 50% → 95% | Exact option, accepted descriptions and two qualifying boots. One pair, not a performance distribution. |
| Changed boundary | 90% → 95% | Byte-identical package through public hooks and actual guest netplan. Not a signed catalog test. |
| Integration realism | 50% → 95% | Live vz, Ubuntu and forwarded Docker responses, distinct boot journals and same disk. No claim for Linux QEMU. |
| Environment / fixtures | 75% → 95% | Pinned archives, one older guest program, real hardware with recorded loads. Controlled empty VM, not owner data. |
| Failure and lifecycle | 75% → 95% | Absence of the stall tested through actual boots; old config negative and scripted interruption/retry controls. Historical SSH timeout cause remains unknown. |
| User surface | N/A | No user interface changed. |
| Durable regressions | 95% → 95% | Test #4 added in X/tests/computer-engine.test.mjs by IR-003; both file assertions run routinely, validator requires TEST_LIMACTL. No durable API/E2E edits. |

**72.5% → 95% (570/6)**, equally weighted applicable categories. Broader validation **Required, completed**. DEC-010 authorized the environment and replacement, not a waiver. No missing critical proof, unverified risk acceptance or user-only step.

- Cleanup: package lifecycle stop, then the fixture's own limactl delete --force c under its private LIMA_HOME (as in 808 P-2; no standalone remove hook), instance absence verified, then exact owned roots removed including the archives, raw observations and VM files. A-BOOT.log and A-BOOT-pair.log show zero leftover limactl/VM processes. No retained containers, mounts, background commands or installs. X clean. No user app, owner data, host Docker, user credentials, Windows or release action.
- No migration, contract or data transition change. No open product finding. SR-004's simultaneous Windows approval work is distinct from this gate. Linux needs its own change and live proof after rebasing; 801 needs the new remote hash, not this local validation commit.

## Historical result — Part A2, API-REV-003

**API-REV-003, Part A2 only: Pass, 95%, Small / Low. Test review: Not Required — direct low-risk route.** Deliver to extensions main separately and return its verified hash. No release, publication, catalog change or workspace finalization; keep Part B open.

## API-REV-004 • Part B • first execution • 2026-12-13

Large / High, reviewed through CRR-002 on IR-006, 2f95912384 including 2be8978256; DEC-022/023 recorded in 5ee92f0da0 (requirements only). No refresh of 0c5c22e231 here. See current coverage investigation for scope and safety. Mac arm64, throwaway checkouts, empty HOME and test fixtures, no provider accounts. Commands in log headers relative to their stated cwd; paths relative to evidence/. A mock of Windows, Linux or transport is **not** the real PC. Pending external evidence decision DEC-023; no branch push, dispatch or Windows actions by API/E2E.

### Cases

| ID | Surface / invocation | Result | Evidence and interpretation |
| --- | --- | --- | --- |
| B-REUSE | Mac; command and cwd lines 1–3 of each IMP log named by ID; look for test counts, exit 0. | Pass (reused, bounded) | IMP-17-starter.log 50 switch/rollback and sentinel, 39-merge and 40-native packaging/native, 61-launch-profile, 69-composition 80 and 70-electron-types for latest IPC, 75-swap-report 12 incl scripted rename, detached mounts and PID protections (not drvfs), 67-devkit 36 simulated paths. No starter change since a77cd4272a. IR-006 replaced the old host and devkit evidence, not the native server or core. |
| B-REUSE (cont.) | Server unit and socket integration; Nuxt single worker; file-origin browser. | Pass (reused, bounded) | IMP-23-core.log 46, 53-stream.log 9; IMP-30–33,35,37,46,50,55,62 UI: reuse unchanged settings, shares, file/drop, phone and setup scenarios only, notably WindowsSetup.spec.ts “offers first install once: notAvailableHere” does not install. IMP-49-views.log and windows-view-49/checks.json (10 states, two-window lock; not a native shell), IMP-71-pickers.log 94 and 77-picker-route.log 22 supersede changed picker. IMP-51/57–59/73/76/78 guards, tracked output, types and graph per IR-006 disposition. Tree since 58b215dd36 touched only devkit, WSL script, picker and Electron composition/host plus records; test edit requires server type recheck. |
| B-MAC | Fresh 24b90c1b32 clone w, Mac ARM64 workflow through terminal spawn; see + commands | Pass | B-MAC.log: 85 test baseline, no production errors. Server build:full, DMG and ZIP, Prisma engines and both helper checks, ok: node-pty spawn probe. No signing or distribution. |
| B-RFB | 24b90c1b32 w; pnpm -C autobyteus-server-ts exec vitest run tests/e2e/node-desktop/node-desktop-routes.e2e.test.ts --reporter=verbose --no-watch --maxWorkers=1 | Pass | B-RFB.log: 10/10. Real owner WS view and control receive RFB from a Unix listener, socket alone unavailable before starter, TCP regression and phone revocation. Test responder, not Xvnc. |
| B-UI | 12597c6080 w; pnpm -C autobyteus-web test:nuxt --run --maxWorkers=1 nativeFolderConsumers.spec.ts ExtensionsManager.spec.ts | Pass | B-UI.log: 17/17; eight picker paths plus extension settings including freshly set up unavailable linux-x64 and visible own row; real components, simulated bridge and catalog. |
| B-API | 12597c6080 w; pnpm -C autobyteus-server-ts typecheck before building the frontend SDK | Fail | B-API-setup.log: Setup failure before E2Es: Brief Studio generated client TS2307. No frontend SDK dist in Mac build. Server src 0, tests same 848. Not a failed app requirement. |
| B-API | 12597c6080 w; frontend-sdk build, server typecheck and four single-worker E2Es, exact + lines | Fail | B-API-prepared.log: Server gate passes 0 production/848 baseline. 27 passed, 2 gated, 1 failed: phone-access-running-routes:327 stale exact list omits wslNetworking. API-owned assertion, not a basis for removing the field. |
| B-API | 5c6eef640a w; single worker, verbose, rerun affected phone routes only | Pass | B-API-route.log: 5/5, strict new field, native null, NAT no addresses, mirrored reported. B-API-prepared also proves node-files 6, origin and phone 11, peer 8. Duplicate route checks counted once. |
| B-UI | 5c6eef640a w; Nuxt verbose one worker, only ExtensionsManager.spec.ts | Pass | B-UI-row.log: 9/9 with explicit dialog and router stubs. DS-B10 real unavailable card + own row; no automatic install. |
| B-PEER | 5c6eef640a w; scripted AGY selecting PN-08 and PN-10 by -t | Fail | B-PEER-select.log: Selection error: null peer at 278/359. The suite creates one stack in beforeAll and pairs in earlier cases, including PN-07. No pre-paired peer if these alone run. |
| B-PEER | 5c6eef640a w; all ten in order, same scripted CLI | Fail | B-PEER-chain.log: 9 pass including PN-10. PN-08 line 280 calls getRunProjection, rejected by schema before delegation. Check base. No product attribution. |
| B-PEER | 0c5c22e231 b; separate base build, identical scripted suite | Fail | B-PEER-base.log: Same 9/10; PN-08 line 280. FU-792-10, same as FU-737-02, outside 792. No acceptance claim for this check. |
| B-WEB | 5c6eef640a w; pnpm -C autobyteus-server-ts typecheck then pnpm -C autobyteus-web typecheck | Pass | B-WEB.log: 0 production; test baselines match 848 and 85. New tests compile, no baseline increase. |
| B-PEER | f8e930896d w; ordered private-network-two-server E2E with scripted AGY | Pass | B-PEER-fix.log: 10/10, including PN-08 and PN-10. Baseline test fix f8e930896d, directed by Solution Designer under rule 9. Reads each run’s current history frames after 688 removed getRunProjection; unchanged relay, reply, view assertions. Closes FU-792-10 / FU-737-02. |
| B-WEB | f8e930896d w; pnpm -C autobyteus-server-ts typecheck | Pass | B-WEB-peer.log: 0 production, 848 matching tests. PN-08 only; web inputs unchanged. |
| B-SDK | f8e930896d s; workflow order + lines, scratch npm prefix, real npm stand-in registry and --dry-run only | Pass | B-SDK.log: 11/11 twice; 15 contracts, 46 frontend, 14 backend, 116 devkit and 13 workflow tests. Four package-manager runs in empty folders and 4 dry runs, no publish. |
| B-ART | pnpm check:module-cycles --ticket, ticket HEAD f8e930896d, target f711865e43, base 0c5c22e231 | Pass | B-ART-graph.log: No new reciprocal folder pair. Same four nonblocking depth flags as IMP-73: UI levels 2/3 are setup and picker localization, not a dependency back on a picker consumer; Electron 2/3 Windows composition uses host, registry, profile and update client, not Windows importing server. No exception. Strict after integration. |

### Post-repository confidence — Part B

All seven applicable, equal weight, conditional on DEC-022's substituted proof and explicit future gates, not DEC-023. The local work used a detached clone w with the exact code of CRR-002. Successive local test-only deltas are pinned in Cases. No product file differs through f8e930896d from the reviewed build. No rebase or change to published contracts in this round. The clean release jobs' steps are separate from the server development checks, where Brief Studio needs the additional frontend SDK dist.

| Category | % | Supported and outstanding |
| --- | ---: | --- |
| Requirements and acceptance | 46 | Scripted setup and real route contracts; no Windows import, live mounting, installer or LAN proof. |
| Directness | 50 | Real Unix desktop socket, gated phone and Files HTTP, real packaged Mac bytes. WSL commands mocked. |
| Integration realism | 47 | Two actual servers with stand-in private-network relays; no Windows host or actual guest. |
| Environment/identity | 38 | Isolated native clone and fixture identities, not the target PC or CI. |
| Failure/lifecycle | 75 | Scripted failure, rollback, access order, recovery and refusal tests; live restart/idle/quit not yet proven. |
| User surface | 45 | Real rendering and picker components, not yet packaged launch or phone, no Windows shell. |
| Durable regressions | 94 | Focused tests, negative paths and corrected obsolete assertions, residual OS-specific coverage necessarily external. |

**395/7 = 56.4%. Broader validation Required.** Local journeys can establish packaged native startup, real devkit launch, paired phone and remote window file behavior; not standalone proof of Windows. B-CI/B-PC/B-OFF/B-NSIS/B-NET need DEC-023. B-SHELL launches the local unsigned Mac executable with the test profile and Playwright adapter on its own port; no call to the founder's ordinary listener. B-ENGINE creates a sample via the test helper inside clone s and uses the Mac artifact path explicitly, ephemeral loopback ports and no browser or account. B-MOBILE uses w's server from B-MAC, a regenerated phone bundle, test-owned browser profiles, scripted CLI, paired identities and scratch data. Keep receipts, clean up owned state by exact name.

### Cases — broader validation and final checks

| ID | Surface / invocation | Result | Evidence and interpretation |
| --- | --- | --- | --- |
| B-SHELL | w; pnpm -C autobyteus-web test:e2e:electron --adapter playwright --skip-build --executable <B-MAC>/Contents/MacOS/AutoByteus | Pass | B-SHELL.log: electron-e2e-ready, port 53323, first window and adapter cleanup exit 0. No claim about Windows or concurrent user app. |
| B-ENGINE | s/autobyteus-application-devkit; node <evidence/B-ENGINE-probe.mjs> <B-MAC AutoByteus.app> | Pass | B-ENGINE.log: Package is valid. Real devkit 0.4.1 on the Mac package, start and dev --no-open both serve GET 200 text/html and quit with code 0 on SIGINT. No global installation. |
| B-MOBILE | w f8e930896d; pnpm -C autobyteus-web build:mobile-web then test:e2e:mobile-shell --cases=MSP-28,MSP-37,MSP-101-1,MSP-101-4, fresh output | Fail | B-MOBILE-cold.log: All four case assertions passed. Probe exit 1 for 4 unknown desktop errors at MSP-37: Vite 504 Outdated Optimize Dep, index.vue dynamic import. frontend.log shows two dependency optimizations/reloads; no phone case error. Cleanup 0 servers. |
| B-MOBILE | w f8e930896d; same strict probe, only MSP-37, new output after Nuxt optimizer warm-up | Pass | B-MOBILE-warm.log: unknownBrowserErrors 0, no reload. Markdown and image read only, missing and folder refusals, four actual node requests. See B-MOBILE-MSP-37-markdown.png and B-MOBILE-MSP-28-sent-text.png. Prior three unaffected assertions stand; cold log includes upload statuses and agent read results. |
| B-UI | 1d47f58ce8 w; pnpm -C autobyteus-web test:nuxt --run --maxWorkers=1 --reporter=verbose WindowsSetup.spec.ts | Pass | B-UI-failures.log: 18/18. WSL_PROMPT_REFUSED, DOWNLOAD_FAILED, ARCHIVE_MISMATCH, C_BELOW_5_GB retry; no drive fits → Check again. Includes existing unsupported OS, virtualization and first install states. |
| B-WEB | 1d47f58ce8 w; pnpm -C autobyteus-web typecheck after scripted failure screens | Pass | B-WEB-setup.log: 0 production; test files 85 in 35 files, matches. Only WindowsSetup.spec.ts changed since B-WEB-peer; no additional graph inputs. |
| B-CI | Ticket-branch Desktop/Windows/Linux/WSL archive, Server Docker and SDK branch verify via Delivery | Not Tested | DEC-023(a) pending: no authorized branch push or hosted run receipts. Mac B-MAC and B-SDK do not show Windows packaging, archive importability, Linux packaging or the runner's checks. No signing, release, upload or publication by API/E2E. |
| B-PC | Windows 11 x64 unelevated e2e copy on D: with CI bytes; setup → mount/write → node/Files → restart and idle → quit and compare inventories | Not Tested | DEC-023(a,b) pending. Mac cannot run WSL/DrvFs or establish PC performance, mount isolation or the real desktop. No PC access attempted. |
| B-OFF | Windows with WSL initially off, prompt and reboot/sign-in continuation | Not Tested | DEC-023(c); founder's PC already has WSL. Needs another environment or explicit decision. |
| B-NSIS | Production uninstall Keep/reinstall and Remove on disposable Windows | Not Tested | DEC-023(c); production identity cannot be used safely against a PC with founder's installation. e2e distribution is deliberately a different identity. |
| B-NET | NAT → saved → mirrored with firewall → phone/peer, Tailscale, mDNS, Docker coexistence → restore and recheck | Not Tested | DEC-023(a,b,d) pending. Global WSL restart, host firewall and real network require specific approval and restoration plan. Stand-in provider and loopback prove no physical LAN behavior. |
| B-ART | Exact root /private/tmp/b792-ylSiU9; verify b,w,s owners before removal | Pass | B-ART-cleanup.log: Zero running commands with the test root. Root removed, including clones, packaged outputs, test data, homes and raw logs. Evidence retained in ticket. |
| B-ART | Staged and review-base diff checks, changed path check, licensing and repository artifact hygiene | Pass | B-ART-final.log: no production changes; licensing consistent, artifact hygiene passed, longest path 200/200. |

### Acceptance-Criteria Proof — Part B before DEC-023 (historical)

"Not Proven" includes constraints where the platform portion is still missing, even if scripted checks pass. The lack of an authorized environment is not a failing Windows behavior. No pending DEC-023 request is an accepted risk.

| AC | Status | What establishes the result and what is missing |
| --- | --- | --- |
| B1 | Not Proven | IMP-69-composition.log and B-UI-row.log cover setup/IPC and first unavailable engine. B-CI/B-PC still need the real import, chosen drive, click sequence, per-step time, sizes and C: delta <1 GB. DEC-022 allows a test-copy-only request fixture over the exact build-only archive parts; actual GitHub retrieval at beta. |
| B2 | Not Proven | IMP-69 scripted WSL-off, prompt and RunOnce plus B-UI-failures.log denied path. B-OFF required for actual elevation, reboot and continuation or decision. |
| B3 | Not Proven | IMP-75-swap-report.log covers simulated redirected mounts, detach and refusal; IMP-31-shares.log UI/core reconciliation. B-PC needs mount inventory, Windows execution disabled, ordinary user and ro/rw proof. Specifically check findmnt on /home/vncuser/AutoByteus-Shared and a vncuser write through to the test Windows folder; if feasible, an ordinary-user symlink there before Restart must leave the share missing, not mounted elsewhere (CR-1). Nested VM separate per DEC-022. |
| B4 | Not Proven | IMP-69 ranks and rechecks, IMP-49/windows-view-49/choice.png and B-UI-failures.log prove C: disabled and Check again. B-PC must observe a real drive fit; e2e root pins D: and cannot alone prove multi-drive ranking. |
| B5 | Not Proven | IMP-17-starter.log switch/rollback and owner, IMP-69 service lifecycle. Reopen with data, timings against ~15 seconds and isolated Restart require B-PC. Version switch to newer real package deferred to beta (DEC-022). |
| B6 | Not Proven | IMP-40-native and IMP-69 shutdown order, B-SHELL.log Mac first window and clean disposal. Need 10 minutes idle on PC and clean exit; nested computers gated on 800. |
| B7 | Not Proven | IMP-61-launch-profile, IMP-69 and B-SHELL demonstrate separation, not the Windows before/after inventory. Need B-PC with prior data and unrelated distributions untouched. |
| B8 | Not Proven | IMP-31/46 shares and ordering, IMP-49 confirmation and lock, B-UI-row real unavailable card: keep Your AutoByteus and do not install. Need Windows add, access change, read/write and Restart now/later. Agent VM use waits for 800. |
| B9 | Proven | IMP-69 maps scripted system answers to states; B-UI-failures.log 18/18: unsupported CPU/OS/virtualization, permission denial, damaged and interrupted downloads, disk reserve, recheck, BIOS hint and retry. IMP-49 rendered states. This criterion explicitly uses scripted answers. |
| B10 | Not Proven | B-NSIS requires disposable production identity. No Keep/Remove attempted on the founder's PC. |
| B11 | Not Proven | Mac native IMP-40, B-MAC.log, B-SHELL.log, B-ENGINE.log, B-RFB.log TCP regression, B-API-route.log null for non-WSL, B-PEER-fix.log 10/10. No extension contract edit; network metadata is additive. Linux build and environment-specific checks still need B-CI; not claiming all-platform equivalence. |
| B12 | Not Proven | IMP-39/67 simulated win32 dispatch and devkit refusal; B-SDK.log and B-ENGINE.log real Mac runner equivalent and application. Need Windows artifact, absent resources/server, comparative size, first run and devkit refusal on Windows. |
| B13 | Not Proven | B-UI.log + IMP-77-picker-route cover five consumers, IMP-32/50 routing/drop. B-API-prepared.log node-files 6/6. B-MOBILE-cold.log shows successful agent file reads and phone opens; B-MOBILE-warm.log confirms desktop node-file results under strict console gate; screenshots show TEXT-MARKER-450 and NOTES-471. Windows native Files, drop and workspace paths still need B-PC. |
| B14 | Not Proven | IMP-23/53 and B-RFB.log prove actual Unix transport through the owner gate but not Xvnc rendering or desktop permissions. B-PC needs screen and control of test sign-in, no agent browser tools, no sudo/mount, Linux listeners and Windows 5900 absent, memory measurement. DEC-022 accepts observation/control instead of completing provider login; no provider credentials. |
| B15 | Not Proven | B-API-route.log confirms NAT suppresses ways and mirrored state reaches HTTP. B-API-prepared.log origin and phone routes 11/11; B-PEER-fix.log all 10 with test relays; IMP-49 and B-UI-failures show saved/fallback UI; B-MOBILE on paired phone origin. No physical PC, source address, Wi-Fi, Docker/NAT, mDNS, Tailscale, restart or restoration evidence; needs B-NET. |

### Coverage changes and rerun boundary

- 24b90c1b32: autobyteus-server-ts/tests/e2e/node-desktop/node-desktop-routes.e2e.test.ts (correct Docker-only wording and prove Unix transport).
- 12597c6080, f9bd1af8f1: autobyteus-web/components/folderPicker/__tests__/nativeFolderConsumers.spec.ts (new), autobyteus-web/components/settings/__tests__/ExtensionsManager.spec.ts (first-start card; router and dialog fixture adjustment).
- 5c6eef640a: autobyteus-server-ts/tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts (retain exact keys, add mode and suppression).
- f8e930896d: autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts (separate directed baseline fix; closes FU-737-02). No assertions dropped.
- 1d47f58ce8: autobyteus-web/components/windowsSetup/__tests__/WindowsSetup.spec.ts (recovery screens). No tests removed or skipped to resolve a failure.

Relevant receipts remain valid across subsequent test-only commits. B-ART ticket graph is unchanged by the final WindowsSetup.spec.ts. The SDK and packaged builds are not the Windows or hosted release proof. Test-review decision: reviewed route, proportional test review due after a passing result, not requested while blocked.

### Local confidence before DEC-023 — Part B

| Category | % | Basis after local journeys |
| --- | ---: | --- |
| Requirements and acceptance | 50 | All scripted UC-B8 screens and Mac preservation, but Windows acceptance paths still missing. |
| Changed-boundary directness | 50 | Real API, packaged executable, devkit and client; Windows mount/installer boundaries still missing. |
| Cross-boundary integration | 50 | Two servers, scripted relay, production phone bundle and Playwright adapter; no WSL inside Windows or real mirrored network. |
| Environment, identity and fixtures | 40 | Correct local Mac and clean artifact preparation, synthetic owners/devices; no authorized Windows target. |
| Failure, lifecycle and recovery | 77 | Real remote file refusals, disposal, five additional recovery cases on top of scripted lifecycle. Missing true PC restart and cleanup. |
| User surface | 50 | Actual packaged Mac first window and remote and paired-phone file views. No real Windows window or screen. |
| Durable regressions | 96 | Six targeted test files including the stale contract and baseline repairs, separate red/green receipts. Platform operations still need external execution. |

### Local checkpoint before DEC-023

**API-REV-004 Part B: Blocked — 59.0% (413/7), not a Pass or a Windows failure.** Broader validation Required; independent local work complete, Windows and CI portions Blocked on DEC-023. No unresolved local assertion or observed product defect. No ordinary application, user data, host Docker, WSL, credentials, signing, dispatch or release used. Temporary clones and app state were removed; B-ART-cleanup.log identifies the exact root and commits. Previously present untracked build folders in the assigned worktree left alone. Small log and JSON excerpts retained rather than build outputs, credential-bearing runtime state or full scratch trees.

Resume on the Solution Designer's DEC-023 reply. Arrange B-CI receipts via Delivery, then only authorized environments for B-PC, B-OFF, B-NSIS and B-NET; retain DEC-022 limits, no user installs or settings changes by implication. No other user-only or waived proof claimed. Carry forward unchanged cases. This result is not a delivery handoff.

### DEC-023 continuation — environment and Cases, API-REV-004

At ae327b1f13 the Solution Designer authorized the CI and isolated PC environments; the earlier Blocked result above is the checkpoint before this decision. No other change to the tested tree. AC-B2 and AC-B10 remain open before stable, not exercised on the founder's PC. No broadening of the DEC-022 fixture or the authority to use user data.

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-PC | Readiness only. ssh autobyteus-windows; PowerShell -NoProfile; compare Win32_ComputerSystem.UserName to WindowsIdentity, Get-PSDrive C,D, test path checks, wsl --list --verbose | Pass | B-PC-ready.log: matching logged-in user, C: 20.23 GB and D: 126.68 GB free, no .wslconfig; the existing four distros were stopped. This is not a launch or an AC-B1 result. |
| B-OFF / B-NSIS | WSL-off continuation and production installer Keep/Remove | Not Tested | AC-B2 and B10: Accepted Unverified Risk for beta (DEC-023c). FU-792-11 requires both before stable. No installer or PC reboot. |
| B-CI | Linux x64 build_only 49112241661, job 151074880880 at ae327b1f13, native/signed-record step: node --test scripts/desktop-package/*.test.mjs | Fail | B-CI-linux.log: 83/84, (f) in desktop-signing-witness.test.mjs:81, .github/workflows/release-desktop.yml no longer matches the latest reviewed SHA-256. Linux x64 packaging not reached (AC-B11). |
| B-CI | Filter (f) at the base and candidate from git archive of the five guarded inputs and desktop-package tests; env -i, scratch HOME, node --test --test-name-pattern="repository drift" scripts/desktop-package/desktop-signing-witness.test.mjs | Fail | B-CI-repro.log: base 0c5c22e231 exit 0, ticket ae327b1f13 exit 1. Guard and test unchanged. Workflow changed 8eea9e62… → d518d01c… (new WSL job, publish dependency and asset globs). Expected: a reviewed workflow under RELEASE.md:47–49. No pin changes, no exemptions. |
| B-CI | Linux arm64 build_only, job 151074880941, same step at ae327b1f13 | Fail | B-CI-linux.log: also 83/84, same (f). One drift finding, not two independent defects. No Linux AppImage on either CPU. |
| B-CI | Application SDK push verify 49112239201 / 151074460077 | Pass | B-CI-jobs.log: four packages verified, npm publication skipped. |
| B-CI | Both snapshots: node --test scripts/desktop-package/desktop-signing-witness.test.mjs, scratch HOME | Fail | B-CI-local-check.log: base 33/33, candidate 32/33. The identical gate catches this on macOS, with no release service. Portable pre-CI check now required in TESTING.md (29c4a1db2d); no automatic pin update. |
| B-CI | 49112241661 / 151074880923 at ae327b1f13: gh api artifact 16675164082/zip; verify GitHub bytes + digest, latest.yml SHA-512, extract embedded 7z payload (workspace 7zip-bin), inspect resources and unpack app.asar with workspace @electron/asar | Pass | B-CI-windows-x64.log: installer 144,251,417 bytes; unpacked 737,990,239 bytes; no resources/server. Only unpacked e2e copy uses loopback for WslArchive; never run installer. No claim about public retrieval. |
| B-CI | Server Docker 49112254036 build_only via Delivery, same SHA, inspect job and step conclusions via gh api | Pass | B-CI-jobs.log: both image builds, index check and both extracted server-package verifications succeeded. Move beta tag, wait for release and upload to release skipped. No local or founder Docker. |
| B-CI | 49112241661 / 151074880961: gh api artifact 16675887517/zip. Check ZIP bytes and digest, exact filenames, lengths and SHA-256 for each part (≤1,900,000,000) and concatenation in manifest order | Pass | B-CI-wsl-x64.log: two parts, 2,433,231,506 bytes joined, SHA-256 16c9e3f4…; unpackedBytes 5,844,172,800. Runner archive checks passed. This is branch output, not the public beta. |
| B-PC | Windows SDK lookup, Node 24.13.0, D:\autobyteus-test\api792r4. scp test copy and ae327b1f13's autobyteus-installation.ts as .mts, SHA-256 verify before extraction. node devkit-check.mjs invokes resolveAutoByteusInstallation with the actual AutoByteus.exe, its folder and no explicit path, empty env | Pass | B-PC-stage.log: each AutoByteusInstallationNotFoundError matches REQ-B11 exactly. No installer; no installed or implicit app lookup. |
| B-PC | scp WSL manifest and parts; Get-FileHash SHA256, Get-Item sizes, profile, isolated-launch.json, disks and WSL before | Pass | B-PC-stage.log: exact manifest SHA-256 b2ade6f1…, exact parts, empty profile, contract 2, 20.23 GB C: free. |
| B-PC | Windows first launch D:\autobyteus-test\api792r4. schtasks /SC ONCE /IT /RL LIMITED, immediate /Run, e2e profile, backend 42817, read-only setup-state watcher from owned renderer on 127.0.0.1:42818; DEC-022 WslArchive source base only → 127.0.0.1:42819 | Fail | B-PC-start.log: medium integrity, WSL already on, D: sole eligible drive. Manifest fetched with exact size; DOWNLOAD_FAILED: EPERM ftruncate at 0 bytes. No payload GET or import. AC-B1 failed before Running; drive fit (B4) demonstrated. |
| B-PC | Owned packaged window: read windows-step-download, click [data-testid=windows-try-again] once, record onWindowsSetupState events and failure detail | Fail | B-PC-failure.png and B-PC-start.log: the offered recovery repeats EPERM, 0 bytes. Download:running → failed in 1 ms. The text points to connectivity, but no part request reached the fixture. The app cannot complete setup. |
| B-PC | Close only the e2e webContents, inspect task, exit, fixture GETs and WSL | Pass | B-PC-start.log: exit 0, task Ready, no guest, both attempts reached manifest only. Does not prove a running guest stops. |
| B-PC | node B-PC-repro.mjs with unmodified dist/electron/windows/wslArchive.js from the original app.asar as B-PC-original.cjs. Five-byte Response, no network. Run from private scratch on Mac and same LIMITED task on D: | Fail | B-PC-repro.log: module SHA-256 bd422fda… identical. macOS 3/3 pass. Windows 0/3: fresh and partial fail at JS:73 (TS:72) and even a complete valid download fails at JS:102 (TS:96); all EPERM before a part request. Same-directory fs.open a+ → truncate(0) EPERM, r+ control succeeds. No reason to bypass download, pre-seed or import manually. |
| B-PC | Confirm owned process and ports gone, task Ready, no guest or reparse points, check marker and task action, delete task ab-api792r4 and D:\autobyteus-test\api792r4, recheck WSL, disk and paths | Pass | B-PC-cleanup.log vs B-PC-ready.log: both absent, no WSL import, four original distributions Stopped. C: 20.23 GB free. No installer, config, firewall, reboot, WSL shutdown, user app or Docker access. |
| B-NET | NAT, saved, mirrored and restore with a real device | Next Round | The app fails before its node exists. No value or authority to test a substitute host or change networking on this run. DEC-023(d) remains the limit; no Docker Desktop coexistence. |
| B-PC | Post-import checks: isolation, shares, Files, sign-in browser/control, later start/Restart, idle and shutdown | Next Round | B1 stops before import. Retry only after correcting the archive writer and checking the corrected Windows package. No manual import or substitution of the earlier design distros. |
| B-CI | Inspect gh api actions/runs/{id}, /jobs and desktop /artifacts at completion | Fail | B-CI-jobs.log and Delivery receipt DEL-B-CI.md (3b64574f41): both macOS, Windows, WSL, SDK and Server Docker passed. Desktop overall failed only on the two Linux drift checks. Signed Linux release and GitHub publication skipped. |
| B-ART | Verify isolated scratch identity and inventory, remove only its named contents and empty root; check staged diff and delta from run input; licensing and repository artifact hygiene | Pass | B-ART-continuation.log: 6.2 GB private scratch removed, licensing and hygiene passed. No running probe, listener or CI watcher left. |

#### Reproduction details — B-PC, 2026-12-13

- Version 1.5.16-beta.11 is **a label**, not a retrieval from a published release. Windows and WSL artifacts came from run 49112241661 at ae327b1f13abbcf6d7c26ca5eca3aa7d1afbcc66. On macOS arm64 the private scratch root was /private/tmp/ab792_pc.jv5k8a. Extract the NSIS embedded 7z payload without executing NSIS. The test copy used resources/app unpacked by @electron/asar from resources/app.asar, leaving the original aside. Only dist/electron/windows/wslArchive.js's releases base changed, from the GitHub download URL to http://127.0.0.1:42819/. Served only the same CI manifest and verified parts at /v1.5.16-beta.11/ and their exact names. No interception of file operations, Windows answers or IPC.
- ssh autobyteus-windows; recheck console, WSL inventory, paths and free space. Task ab-api792r4 /SC ONCE /IT /RL LIMITED, immediate /Run from the logged-in user. Wrapper confirmed medium integrity and WSL already on. Start copy\AutoByteus.exe with a system-only environment plus AUTOBYTEUS_ELECTRON_LAUNCH_PROFILE=e2e, AUTOBYTEUS_ELECTRON_DATA_ROOT=D:\autobyteus-test\api792r4\profile, AUTOBYTEUS_ELECTRON_SERVER_PORT=42817, TEMP/TMP under the test folder. Controls on 127.0.0.1:42818 only, verified PID, no installed instance. Use getWindowsSetupState and onWindowsSetupState from the app window. The e2e distribution would be AutoByteus-E2E-b600248c9aa18e4e8030; registration was never reached.
- Timings UTC from B-PC-start.log: app PID at 13:17:59.591; observed check by 13:18:06.124; WSL already on and D: selected by 13:18:07.353; automatic proceed at 13:18:08.908; failed by 13:18:09.257 (9.666 s from PID). The retry supplied precise step transitions: check 830 ms, wsl → download 1,908 ms including the drive-choice interval, download 1 ms; setup, import and server start never began. No ten-minute idle time measured. During this aborted run the free-space difference from immediately before launch to exit was 757,760 bytes on C:, not evidence of full-install usage.
- To isolate the fixture, extract dist/electron/windows/wslArchive.js from the **original** app.asar as B-PC-original.cjs, place it next to evidence/B-PC-repro.mjs in a private folder, then run node B-PC-repro.mjs. Same module hash on both hosts. Both archive access checks and the five-byte fixture ran in the temporary folder only. The tiny reproducer is retained instead of packaging application bytes, control endpoints or test disks.

### Acceptance-Criteria Proof — Part B, API-REV-004 after DEC-023

This table supersedes the local checkpoint. All B criteria are treated as critical for their applicable milestone. Failure to reach a downstream scenario is **not** a failed assertion about that scenario.

| AC | Result | Cases, evidence and remaining proof |
| --- | --- | --- |
| B1 | Not Proven — failed | B-PC-start.log, B-PC-failure.png, B-PC-repro.log. The first download and Try again both stop before any payload request. No Running state or completed-install disk/timing result. DEC-022 real release retrieval still belongs to beta. |
| B2 | Accepted Unverified Risk (DEC-023c) | IMP-69, B-UI-failures.log only. WSL-off prompt, reboot and continuation remain open before stable, FU-792-11. |
| B3 | Not Proven | B-PC failed before the guest. Keep CR-1 residual: findmnt of /home/vncuser/AutoByteus-Shared and a vncuser write through to Windows; if feasible, an owned link in its place before Restart must leave the share missing. Also mount inventory, interop off, drive-mount denial, ro/rw. Nested isolation when 800 lands. |
| B4 | Proven | B-PC-start.log real eligible D: and drive line; e2e intentionally restricts selection to D:. Ranking and C: reserve proven by IMP-69 and IMP-49; no-fit and Check again by B-UI-failures.log. |
| B5 | Not Proven | IMP-17 and IMP-69 remain scripted evidence. No successful first start, hence no reopening with data, timing or Restart. Real version switch at beta per DEC-022. |
| B6 | Not Proven | B-PC exit 0 only for the failed setup. Ten minutes idle and clean node stop need a running guest. Nested computer stop awaits 800. |
| B7 | Not Proven | B-PC-ready.log, B-PC-stage.log and B-PC-cleanup.log: unchanged WSL inventory across attempted setup, no installed app, user data or Docker operation. Repeat across successful setup, runtime and teardown. |
| B8 | Not Proven | IMP-31/46/49 and B-UI-row cover scripted grants, dialogs and DS-B10 unavailable. Actual Windows grant/access changes and Restart now/Later await B1. Nested use awaits 800. |
| B9 | Proven | Scripted screens under IMP-69 and B-UI-failures.log, plus actual failed download view in B-PC-failure.png. Presentation is not proof of recovery; B1 fails. |
| B10 | Accepted Unverified Risk (DEC-023c) | B-NSIS Not Tested, production Keep/Remove on disposable Windows required before stable, FU-792-11. |
| B11 | Not Proven — failed gate | B-MAC, B-SHELL, B-ENGINE, B-RFB, B-API and B-PEER stand; no breaking engine contract edit. B-CI-linux.log: both Linux architectures stopped by the release workflow drift guard. |
| B12 | Not Proven — failed start | B-CI-windows-x64.log and B-PC-stage.log prove the artifact size, absent resources/server and the real Windows devkit refusal. B-ENGINE and B-SDK stand. Required working app fails B1. |
| B13 | Not Proven | B-UI, IMP-77, B-API, B-MOBILE stand; real Windows Files, drop, inside/outside workspace and NOT_SHARED message require B1. |
| B14 | Not Proven | B-RFB proves Unix transport. No actual screen control, test sign-in, agent tool list, desktop memory, sudo or listeners check. DEC-022 substitutes test-page control for completing login; no account or key. |
| B15 | Not Proven | B-API-route, B-PEER, IMP-49 and B-UI cover controlled network states. Could not reach B-NET. Need NAT, saved, mirrored, real source/device credential, applicable Tailscale/mDNS and restoration under DEC-023(d), not a change to the user's other distros or Docker Desktop. |

DEC-022 and DEC-023 answer the evidence request. No further decision or user-only claim; no authorization inferred beyond them. DEC-023(e) moves nested parts of B3/B6/B8 to the 800 integration, not the current beta. The pre-stable B2/B10 work remains open.

### Preliminary Classification — focused failure-origin review requested

1. **F-792-B1 — Local Fix, implementation recommended.** AC-B1/B12, REQ-B2. Expected a verified part transfer, joined digest, import and Running. On Windows the handle opened with a+ in autobyteus-web/electron/windows/wslArchive.ts:62 does not permit the truncate calls at 72 and 96. The rollback path at 91 also uses that handle (not independently reached). This is not a network transfer failure. B-PC-repro.log isolates both breakpoints; compatible behavior on macOS explains why existing tests passed there. Require writable truncation and correct offset handling on the actual Windows filesystem, preserving partial recovery, checks and no duplicate bytes. No change to the approved behavior.
2. **F-792-B11 — Design Impact (omission corrected by Solution Designer), implementation and explicit workflow review pending.** AC-B11 and release build gate. The authoritative design-spec.md B.5:220 at 9e3edd79c7 now requires the same change to append its reviewed version to reviewedSigningCode. As for 721, review must confirm the new WSL job has no signing environment or secrets and that triggers, permissions, signer job, its environment and steps have not changed. Test (f) is correct. The five-file version in scripts/desktop-package/check-release-trust.mjs still describes the pre-792 workflow (reviewedAt 7ad305aeb0); only .github/workflows/release-desktop.yml differs. Review those changes under RELEASE.md and the checker's contract before recording a new reviewed version. Do not edit the existing review, weaken the gate or generate an automatic approval. See B-CI-linux.log and B-CI-repro.log. The pre-dispatch rule in TESTING.md (29c4a1db2d) catches the same failure locally.

Neither finding concerns the repaired PN-08 baseline. B.5 now covers the release obligation; the Windows file failure needs no requirements or design change. Code Reviewer confirms the origin and owner; the six durable test edits await proportional review after a passing validation round. Do not retry the same CI input or use the signed-release path as a workaround. Next: first run the two reproducers on reviewed corrected inputs; verify the Windows writer including rollback and both Linux build gates; only then resume the dependent cases on eligible artifacts. Reuse unchanged evidence by impact.

### Final validation confidence — Part B, API-REV-004

| Category | % | Basis and next useful evidence |
| --- | ---: | --- |
| Requirements and acceptance | 40 | Actual fresh start fails, blocking most Windows requirements. Repeat on a corrected artifact. |
| Changed-boundary directness | 70 | Real package, native installer payload inspection, app, devkit, OS handle and CI gates; no guest-side execution yet. |
| Cross-boundary integration | 50 | Real renderer, fixture and filesystem stop short of import. Need WSL, shares and Wi-Fi with that app. |
| Environment and identity | 82 | Approved real Windows x64, matching session and medium integrity, exact CI bytes and controlled profile. No populated guest or mirrored setup yet. |
| Failure, lifecycle and recovery | 45 | Retry and even complete-file recovery fail. Clean failed exit only; running-node restart/quit remain uncertain. |
| User surface | 50 | Real first-start and recovery UI; working node, folders, screen and physical phone flows blocked. |
| Durable coverage | 90 | Six targeted tests, scripted suites and real release drift guard. Real Windows truncation needs native regression execution, not just Mac runs. |

**61.0% = 427/7.** Scope scored excludes DEC-023(c)'s accepted pre-stable risks and later gates. Compared with 56.4% post-repository and 59.0% at the decision checkpoint, the authorized target added direct evidence and exposed two failures. Broader validation Required, run through branch CI and the real desktop where possible. Neither the average nor the environment approval overrides a failure.

### Latest Authoritative Result

**API-REV-004 (Part B), Fail, 61.0%, Large / High.** B-PC failed to download on the real Windows PC (AC-B1, B12). B-CI blocked both Linux desktop builds at the reviewed-workflow guard (AC-B11). The two failures are independent. Route to Code Reviewer for failure-origin review first, not to Delivery. See the latest Acceptance-Criteria Proof for the dependent cases that did not run, DEC-022/023 and FU-792-11. No user action or release decision is requested by API/E2E.

## API-REV-005 • Part B, corrected Windows archive writer and desktop workflow review

2026-12-13. Large / High, CRR-003 → IR-007 → CRR-004 Pass, branch codex/autobyteus-792-windows-computer-engine at ace5b3d1dd. No merge. Previous failures F-792-B1 and F-792-B11 first. No additional testing authority or product change requested. Use the same assignment, ownership and endpoint controls as API-REV-004 with a new Windows test directory, fresh hosted Desktop job and private Mac staging folder /private/tmp/ab792r5.3PPKn7. All evidence relative to evidence/.

### Cases — repository, API-REV-005

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-REUSE | Compare git diff --exit-code 65dccd40ae ace5b3d1dd excluding tickets. Reuse earlier B-CI-local-check and B-PC-repro negative controls vs IMP-80…87 on IR-007 (implementation-handoff.md) | Pass | IMP-82-witness-excerpt.log 33/33 including (f), IMP-87-reviewed-tree.log only workflow digest differs between reviewed sets. IMP-85-pc-repro.log 3/3 Windows, a+ control EPERM; IMP-81-archive.log 3/3 macOS, IMP-80 red before positional fix. No later code edits. |
| B-REUSE | API-REV-004 server and SDK CI; B-API, B-PEER, B-RFB, B-UI, B-SHELL, B-MAC, B-SDK, B-ENGINE, B-MOBILE, B-WEB and scripted checks by impact | Pass | Receipts in previous Cases and B-CI-jobs.log, DEL-B-CI.md. No change to their server, shared API, SDK, views or auth. IMP-83 covers changed Electron types; new Desktop build covers actual packaging and checks. No credit for downstream Windows behavior from these checks. |

### Post-repository confidence — API-REV-005

Requirements 48% (Windows not yet running), changed boundary 77% (actual native handle and witness test), integration 50% (no guest yet), environment 82% (Windows user and host, not new app), failure/lifecycle 72% (resume now works; later launch missing), user surface 50% (no corrected window), durable coverage 94% (added offset and rollback assertions). **473/7 = 67.6%. Broader Required**: only the new clean Desktop jobs and an interactive isolated Windows run can demonstrate resolution in the shipped app, WSL mount placement, lifecycle and actual networking.

### Cases — broader validation, API-REV-005

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-PC | Read-only preflight via ssh autobyteus-windows; same logged-in user, disk, WSL and ownership checks | Pass | B-PC-005-ready.log: C: >20 GB, D: >126 GB, no config, four stopped distributions. No launch yet. |
| B-CI | Desktop build_only 49116622140 at ace5b3d1dd. Inspect GH jobs 151088731490 and 151088731506 and their official logs (Linux x64 / arm64) | Pass | B-CI-005-linux.log: node --test scripts/desktop-package/*.test.mjs now 84/84 on both including #32, both artifacts uploaded. F-792-B11 resolved. |
| B-CI | Download run 49116622140 artifacts 16677846620 / 16677907285 via gh api only after each job passes and SHA matches. Verify ZIP lengths and hashes, latest.yml, WSL manifest and all parts and joined bytes. Unpack NSIS and app.asar as API-REV-004 | Pass | B-CI-005-download.log and B-CI-005-copy.log: WSL 2,433,229,770 joined (6e2bd2f6…), 5,844,115,456 unpacked. Installer 144,250,855, no resources/server. Built WslArchive SHA-256 5960f52e… equals IMP-85, r+/wx+ and positioned writes. Only the test copy's release base changed to local artifact fixture. Earlier B-PC-stage.log Windows devkit answer stands (unchanged input and refusal). |
| B-PC | D:\autobyteus-test\api792r5 via scp, tar.exe and Get-FileHash, guarded directory and rechecked owner, free space and WSL | Pass | B-PC-005-ready.log and B-PC-005-stage.log. Profile empty, contract 2, both parts intact and transfer SHA-256 matches. |
| B-PC | Windows x64 WSL on. Same API-REV-004 LIMITED interactive launch and control method; task ab-api792r5, port 42817, owned renderer 42818, manifest/parts only 42819. D: profile; monitor setup, curl.exe localhost:42817/rest/health, getYourAutoByteusInfo, getServerStatus, wsl --list --verbose and ext4.vhdx | Pass | B-PC-005-start.log: PID 5036 → ready 125.201 s. Elapsed to WSL state 4.339 s, WSL stage 1.912 s, transfer and verification 64.081 s, import 41.185 s, start 13.684 s (poll intervals ≤1 s). No installer, prompts, shell setup or manual rescue. 2,433,229,770 bytes; disk 6,119,489,536 on D:; C: 20,227,063,808 → 20,150,005,760 free (77,058,048-byte reduction, <1 GB). Status running, health ok, reported version 1.5.16-beta.11. F-792-B1 resolved. |
| B-CI | Inspect gh api workflow run, job and artifact receipts (attempt 1) | Pass | B-CI-005-jobs.log and DEL-B-CI-r2.md at 0b3317931a: all six builds succeeded; no Linux production signing, tag, or release. |
| B-PC | AC-B3 and AC-B14, NAT only. Guard distribution name and HKCU BasePath. In own Linux as vncuser run findmnt, write marker, inspect wsl.conf, sudo -n true, mount of unshared test folder, ss -ltnp, VNC socket, memory and desktop supervisor settings. On Windows check marker and localhost:5900 | Fail | B-PC-005-isolation.log. CR-1 positive: 9p rw exactly /home/vncuser/AutoByteus-Shared and AB792_IMPLICIT_PC in the test Windows folder. UID 1000, no sudo or ordinary mount, no /mnt drive share. 5900 refuses and VNC socket 0600. **Unexpected** desktop listeners include websockify and socat on wildcard addresses, Chromium debugging on loopback. Closed the test window; no connection made to the extra listeners. |
| B-PC | Close only the e2e window; inspect launch log, WSL state, read-only record and process checks in still-running guest, filtered electron logs through graceful deadline | Fail | B-PC-005-isolation.log: window.close requested 14:07:31 UTC, at +95 s the expected starter PID was still present and matched the script identity checks. Desktop services had stopped, server port remained. 14:10:03.272 “Forcing stop of the AutoByteus distribution Error: Backend exit not confirmed”, server process exit 1, outer Electron exit 0. No manual terminate. The 10-minute idle duration was not attempted after the listener finding. |
| B-PC | Verify exact registration name+BasePath, absence of processes and ports, stopped guest, limited task action, marker and no reparse points. Unregister only AutoByteus-E2E-093b64660d1070a09461, delete only ab-api792r5 and api792r5 test directory | Pass | B-PC-005-cleanup.log: disk, task, folder and registration absent; pre-existing Ubuntu, docker-desktop and two design probes Stopped before/after. C: >20 GB. Never enabled mirroring, changed firewall, launched user distros, accessed installed app or ran Docker Desktop. |
| B-PC | DS-B10, fresh start into Settings → Extensions. Compare two independent renderer text reads, own-row test selector, then verify the public catalog signature over raw bytes with the pinned Ed25519 key | Fail | B-PC-005-start.log and B-PC-005-catalog.log: 1,095 chars, no Computer Engine or Your AutoByteus. Real signed list contains three other IDs, no computer-engine. No fake catalog, install or publication. |
| B-PC | Reopen, 10-minute idle, clean quit after idle, Restart, added folders/rights and redirected mount refusal, Windows execution refusal, native Files/drop/workspace, test sign-in screen and control | Next Round | Stop at the live listener failure; not safe to keep this guest up. See F-792-B14. Pre-800 engine UI and shutdown need correction too. |
| B-NET | AC-B15 NAT, saved, mirrored, real client/source address and restore | Next Round | Do not enable mirroring, even with approval, while the desktop invariant fails. No firewall or config changes. DEC-023(d) excludes Docker Desktop coexistence. |
| B-OFF / B-NSIS | AC-B2 WSL-off and AC-B10 production Keep/Remove | Not Tested | DEC-023(c), FU-792-11: beta-only acceptance, require appropriate disposable Windows environment before stable. No installer here. |
| B-PC | Live published archive and version change, account sign-in, nested computer | Not Tested | DEC-022/023: real retrieval and switch at beta, no provider account or key, nested computer after 800. No change to prior decisions. |
| B-CI | AC-B12: gh api release metadata only, compare installer byte count with the pre-change v1.5.16-beta.11 tag 147b717d2a | Pass | B-CI-005-copy.log: historical 276,222,637 vs branch 144,250,855 bytes (47.78% smaller). Same label, distinct inputs; no published binary used. |
| B-ART | Verify Mac staging path, owner, inventory, manifest SHA and removal; git diff --check (cached and against tested commit), licensing and repository artifact checks | Pass | B-ART-005.log. Mac transfer scratch removed. Windows teardown in B-PC-005-cleanup.log. Prior untracked build folders untouched. |

### Failure-origin review requested — API-REV-005

All three are observations on the isolated Windows application, not inferred from scripted WSL or a production install. The two API-REV-004 failures are resolved. No compatibility or migration change in IR-007. No new API/E2E durable test edits this round. Keep all six earlier paths under “Coverage changes and rerun boundary” for proportional review only after a Pass.

1. **F-792-B14 — B-PC, AC-B14, REQ-B13 / UC-B11. Design Impact (preliminary), Solution Designer then implementation.** On the first running guest, NAT, before sign-in or mirroring, B.13:747 and the isolation rule at design-spec.md:459 require the server alone and no Chromium debug port. The private VNC socket and refused Windows 5900 check passed, but the live guest also ran websockify on wildcard 6080, socat on wildcard 9223 and Chromium on loopback 9222. See B-PC-005-isolation.log, “Desktop supervisor program names” and “Running TCP endpoints”. Also classify the platform DNS entry and two loopback Node listeners against the exact wording. No connections were attempted to these extra services; no external reachability or screen access inferred. The WSL instructions at design-spec.md:282 say to copy base.conf with one TigerVNC substitution. autobyteus-server-ts/docker/wsl/Dockerfile.wsl:20–30 does that, and check-archive.sh:29–30 tests the VNC substitution rather than all desktop services. Reconcile this with the isolation invariant, check the WSL-specific output, keep Docker unchanged. **Do not proceed to mirroring or sign-in on this build.**
2. **F-792-B6 — B-PC, AC-B6, REQ-B6 / UC-B3, UC-B5. Unclear (preliminary), investigate the implementation stop path.** DS-B5:502–504 and B.13:741 require a clean held-process exit 0 on quit. Last-window close during containment, not after ten minutes, left the node healthy after nearly a minute. At 14:09:06 UTC, the recorded starter was still PID 6, UID 1000, /usr/bin/node with matching command. No desktop services remained, but the node still listened on its configured port. At about 152 s, Electron reported “Backend exit not confirmed”, forced the distribution to stop and recorded server exit 1. Outer app exit 0 does not meet the criterion. See B-PC-005-isolation.log from 14:07:31 through the final two log events. Inspect autobyteus-web/electron/server/windowsServerManager.ts:150–162 and autobyteus-server-ts/docker/wsl/autobyteus-wsl-start:25–38; the evidence does not establish why the starter stayed up. Verify an ordinary quit as well as a ten-minute idle and quit on the next safe build.
3. **F-792-DS10 — B-PC, DS-B10:515–519 and UC-B1:757 / UC-B6, DEC-022(4), DEC-023(e). Design Impact (preliminary), Solution Designer then implementation.** Running was reached but the required pre-800 state was not. On first start the Windows-owned window opened Extensions, with neither an unavailable engine card nor Your AutoByteus. B-PC-005-start.log shows isWindows true and ownRow false; B-PC-005-catalog.log shows the full text and a separately verified public list with no engine ID. The ExtensionsManager.spec.ts:60–72 fixture models a **present** darwin-only entry, not absence. The extension list uses offered/local IDs (extension-manager.ts:88–101); useFirstStartEngineInstall.ts acts on a matching item, and ExtensionsManager.vue:42–49 nests the row within that item. Resolve the absent-entry state without treating an absent package as installable, then cover both cases. This affects the next step after B1 and the Windows shared-folder entry point, not the successful transfer or import.

### Acceptance-Criteria Proof — API-REV-005 (Part B)

The API-REV-004 proofs stand for unchanged layers only. B-PC and B-CI refer to the case rows above. No previous simulated pass overrides a failed real path.

| AC | Status | Evidence, scope and remainder |
| --- | --- | --- |
| B1 | Proven | B-PC-005-ready/stage/start.log plus B-CI-005-download/copy.log: fresh, unelevated app, WSL already on, D: selected, complete parts and verified import, Running and health, timing and C: delta above. DEC-022 fixture for retrieval only. DS-B10 fails separately after Running. |
| B2 | Accepted Unverified Risk | DEC-023(c); B-OFF before stable, FU-792-11. |
| B3 | Not Proven | B-PC-005-isolation.log: no ordinary drive automount, private implicit share mounted at the pinned target and writes reached Windows, no sudo or ordinary mount. No cmd.exe on PATH and interop disabled in wsl.conf; binfmt registration present, variable absent. This is not a Windows execution-refusal test. Need that, added read-only/read-write shares and the redirected target check on Restart. Nested VM after 800. |
| B4 | Proven | IMP-69 ranking/fit and B-UI-failures.log C: reserve, no-fit and recheck; B-PC-005-start.log D: fit and actual D: disk. Isolated root constrained the physical choice, so ranking proof is scripted. |
| B5 | Not Proven | Reopen with retained data and timings and Restart need a safe guest. Version change at beta per DEC-022. |
| B6 | Not Proven | F-792-B6: failed clean exit, despite eventual stop. Ten-minute idle Next Round, nested shutdown after 800. |
| B7 | Proven | B-PC-005-ready/stage/cleanup.log: same four prior stopped registrations, own registration and folder removed, test-only paths and processes, no production app or Docker use. No inspection of private user file contents. |
| B8 | Not Proven | F-792-DS10; real implicit write alone is insufficient. Need add, rights, Restart now/later and verification from Windows and Linux. Agent computer after 800. |
| B9 | Proven | IMP-69 and B-UI-failures.log 18/18 as before, covering scripted failure screens. |
| B10 | Accepted Unverified Risk | DEC-023(c), B-NSIS before stable, FU-792-11. |
| B11 | Proven | B-REUSE, previous B-MAC, B-SHELL, B-ENGINE, B-RFB, B-API and B-PEER; B-CI-005-linux/jobs.log and DEL-B-CI-r2.md demonstrate both Linux gates, clean packaged startup and both Mac builds. No breaking extension change. |
| B12 | Proven | B-CI-005-copy.log comparative sizes and no bundled server; B1 proven; B-PC-stage.log Windows devkit real refusal on the unchanged resolver and packaging shape, plus B-ENGINE and B-SDK on Mac. |
| B13 | Not Proven | B-UI, IMP-77, B-API and B-MOBILE stand; actual Windows Files, drop and workspace acceptance/refusal remain Next Round. |
| B14 | Not Proven | F-792-B14. Guest memory used 1,173,901,312 bytes, VmmemWSL working set 2,392,928,256; different measures. Need corrected listener inventory, screen and control of test sign-in and agent tool list. DEC-022 substitutes a test page, not an actual provider login. |
| B15 | Not Proven | B-NET Next Round, not waived. NAT confirmed, but no real Phone access states, mirrored network, pairing or address proof on this PC. B-API, B-PEER and B-MOBILE evidence remains narrower. DEC-023(d) scope only. |

### Final confidence and result — API-REV-005

| Category | % | Basis and what would improve it |
| --- | ---: | --- |
| Requirements and acceptance | 45 | The corrected install and package work. Three new failures and incomplete live paths require fixes and proof. |
| Changed-boundary directness | 88 | Real filesystem, verified transfer, import, native mount, listener and quit evidence. Real rights changes and switch remain. |
| Cross-boundary integration | 71 | Real Windows → WSL → application health and share. Still missing Windows file flows, screen control and physical network. |
| Environment, identity and fixtures | 91 | Matched artifacts, real limited interactive task and fresh profile. Published retrieval, WSL-off and installer still outstanding. |
| Failure, lifecycle and recovery | 45 | Writer and rollback checks pass; forced stop, no retained reopen or idle proof. |
| User surface | 50 | Real setup and first window, but missing engine UI. Need corrected first launch and downstream Windows flows. |
| Durable regressions | 82 | Offset/rollback and witness checks now discriminate. Image/listener checks, held exit and absent catalog coverage are still too narrow. |

**Fail — 472/7 = 67.4%. Broader Required, executed to the failure boundary.** This is a failure-origin review request, not a delivery or test-code review request. Resolve the three findings first. Recheck them on matched reviewed artifacts with an isolated Windows profile, then continue the Next Round rows only after verifying the desktop invariant. No further run on this failed guest; no installer, production catalog change, signing, tag, release or publication.

## API-REV-006 • 2026-12-13 • IR-008, Windows guest and first-start card

Large / High. CRR-005 → SR-021, ARCH-REV-007 Pass, SR-022 → IR-008 → CRR-006 Pass. Source 7f7b6d3d8d, records cee95ba020991b3bfdf30cbb7c6ac8a8d9979f64, personal 6bcf695aef integrated via 298d58fe27. Same ticket and branch, DEC-022/023 conditions and prior controls. Recheck F-792-B6, F-792-B14 and F-792-DS10 first. Evidence paths relative to evidence/.

### Cases — repository, API-REV-006

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-REUSE | Compare reviewed range to prior evidence and merge, inspect implementation receipts (Mac, Node 22.23.1) | Pass | B-REUSE-006.log: IMP-88 fails for PID 6 before fix, 89 passes 16/16, 90 + 99 25/25, witness 33/33. Card IMP-92 102/102, final 98 16/16 and IMP-96 renders including narrow controls. IMP-101 local sign-in plumbing only. IMP-103 production errors 0 and existing test baseline; IMP-104 gates. Prior transfer, SDK and unaffected API, peer and phone coverage stand. No actual Windows pass inferred. |

### Post-repository confidence — API-REV-006

Requirements 52% (scripted fixes and unchanged prior proofs, still need revised guest); directness 65% (actual scripts and UI, fake process table); integration 60% (helper works on Mac, not yet in export); environment 65% (clean source checks, not matched Windows and WSL artifacts); lifecycle 57% (identity guards pass, actual held shutdown missing); user surface 68% (real component renders, no final Windows window); durable 92% (three new regressions including absent catalog; retain live PC gate). **459/7 = 65.6%. Broader Required** for the release-runner archive, real first start, desktop, shutdown, shares and paired networking. The old guest is not a candidate.

### Cases — broader validation, API-REV-006

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-PC | Read-only ssh autobyteus-windows console, disks, task, ports, paths, WSL inventory | Pass | B-PC-006-ready.log: Same logged-in desktop, C: >20 GB and D: >126 GB; no .wslconfig; four prior distributions stopped. No launch or changes. |
| B-CI | 49124166445, job 151112487998, ubuntu-latest, bash scripts/release/build-wsl-archive.sh → check-archive.sh → check-sign-in.mjs | Fail | B-CI-006-archive.log: F-792-B14-CI. Allowlist correct, but Chromium reported No usable sandbox! (1586). Local page not rendered, 45 s deadline expired (1600–1607), exit 1. Listener check never ran. Upload skipped. No usable matching pair. |
| B-PC | Import, own row and Shared folders, ordinary/idle quit, listener inventory and controlled sign-in, reopen and Restart, positive/refused grants, Files and agent drop | Next Round | B-CI-006-archive.log: the only approved new WSL image was not uploaded. No fresh guest or PC E2E run; never pair the new installer with an earlier archive. |
| B-NET | AC-B15 physical NAT → mirrored → restored | Next Round | Same dependency; no guest, no listener clearance. No .wslconfig, firewall, WSL shutdown or network changes. |
| B-CI-local-check | Recovery: fresh git clone --no-local --depth=1 of cee95ba020, Darwin arm64, Node 22.23.1. From autobyteus-server-ts/docker/wsl, env -i HOME=<scratch> TMPDIR=<scratch> PATH=… node check-sign-in.mjs 0 29700 (placeholder PID) | Not Tested | B-CI-006-local.log: Real local prerequisite attempt: ENOENT on the Linux-only helper before rendering, no /proc; not the hosted sandbox error. Linux x64 Docker required for the preceding two docker builds and the imported archive. No authorized independent Linux Docker engine here, and no authority to use host or Windows Docker. Job 151112487998 is the fresh real-image run. |
| B-OFF / B-NSIS | AC-B2 WSL-off and AC-B10 production uninstall Keep/Remove | Not Tested | DEC-023(c), FU-792-11, both before stable. No installer here. |
| B-PC | Published retrieval, version change, account sign-in, nested computer | Not Tested | Same DEC-022 limits: retrieval and update at beta, local controlled page instead of personal login, nested only after 800. |
| B-ART | Verify private Mac staging and local recovery clone owner, identity, HEAD, contents and removal | Pass | B-ART-006.log: Scratch and clone gone. Windows preflight was read-only; no app, task, transfer, WSL start, network changes or credentials. |
| B-CI | Independent job results and provenance only: gh api runs, jobs, Linux job logs and artifacts metadata; inspect failing archive trace in B-CI-006-archive.log | Pass | B-CI-006-jobs.log: Desktop 49124166445 overall Fail only on WSL; Linux x64 and arm64 84/84 each incl. drift and both packaged startup checks, Mac x64/arm64 and Windows x64 jobs passed. Windows 16680543797 has no matching WSL upload; no binary downloaded. Server Docker build_only 49124169120 passed. SDK 49112239201 reused. No release. |
| B-ART | git diff --check cached and from cee95ba020, python3 scripts/check_licensing.py and python3 scripts/check_repository_artifact_hygiene.py | Pass | B-ART-006.log. Prior untracked dist folders left alone. |

### Failure-origin review requested — API-REV-006

**F-792-B14-CI — B-CI, AC-B14 / REQ-B13 / UC-B11, C-W1 and DS-B2/DS-B11. Fail.** Preliminary **Local Fix, implementation** (IR-008 release check and its browser-launch environment). This is an observed branch gate failure before publication, not evidence that the actual Windows guest fails or that the original extra listeners remain. No basis to classify this as a transient outage or to rerun this SHA.

- On [Desktop run 49124166445, job 151112487998](https://github.com/AutoByteus/autobyteus-workspace/actions/runs/49124166445/job/151112487998), attempt 1, checkout cee95ba020, Ubuntu 26.04.1 x64, Node 22.23.5, the job ran `bash scripts/release/build-wsl-archive.sh`. The WSL overlay build completed. The joined archive yielded the expected program set. The second, network-isolated container reached the sign-in step after the socket, XFCE session, health and starter PID checks (autobyteus-server-ts/docker/wsl/check-archive.sh:50–70).
- Expected: the real sandboxed Chromium renders the loopback test page as vncuser, the fixture closes, then each TCP owner is checked and the verified WSL parts are uploaded. Observed: B-CI-006-archive.log, original job lines 1585–1586: the six programs match, then Chromium reports **No usable sandbox!** at 15:02:42 UTC. No rendered-page signal. Lines 1591 and 1600–1601: AbortError / TimeoutError after 45 seconds. Line 1609: exit 1. Upload skipped. In check-sign-in.mjs:25–32, the timeout covers the page's opened event. The listener snapshot at :41 was never reached. **The timeout is a consequence of launch failure**, not evidence that the deadline is too short. The specific host restriction or image dependency is not established by this output.
- Recovery: the Mac lacks the image's launcher and Linux process inventory (B-CI-006-local.log). IMP-101 uses a substitute opener and process tree; neither that pass nor an installed Docker CLI is a way to run the real gate on an authorized disposable x64 Linux target here. The first run of this new check on the real image was the hosted fresh checkout above. This is not a request for a waiver. The prior successful archive did not include this check. No same-SHA retry, old image, privileged workaround or signing-policy change.
- TESTING.md update **f7edbbcc89**, separate commit: Fresh-start build now names the Windows Linux archive layer and the command and environment every future change to its inputs must use before merge. The gate already detects this class, so retain it. Preserve a sandboxed browser, no exposed desktop listeners, page-render signal, actual process ownership checks, WSL/Docker isolation and production helper behavior. Resolve the launch environment and prove the check on a corrected commit. If the required fix changes the approved boundary, return it for design review rather than weakening the assertions.
- No new executable coverage edit by API/E2E this round. Keep the six earlier API/E2E paths listed under “Coverage changes and rerun boundary” for proportional review on a pass, including the subsequent IR-008 edits to ExtensionsManager.spec.ts. No new compatibility or persisted-data handling.

### Acceptance-Criteria Proof — API-REV-006 (Part B)

The new WSL layer and changed Windows presentation require new live proof. Prior evidence is retained for unaffected boundaries, not transferred to the changed guest.

| AC | Status | Cases and evidence |
| --- | --- | --- |
| B1 | Not Proven | B-PC-005-start.log previously verified the writer and real import. No approved current WSL artifact to start with the revised first-window path. |
| B2 | Accepted Unverified Risk | DEC-023(c), FU-792-11. WSL-off before stable. |
| B3 | Not Proven | Previous positive CR-1 write in B-PC-005-isolation.log, current IMP-90/99 scripted guard coverage. Still need active grants, rights, Windows execution refusal and link/Restart where feasible. Nested part after 800. |
| B4 | Proven | Unchanged ranking and no-fit cases IMP-69/B-UI-failures.log, D: fit and disk B-PC-005-start.log. |
| B5 | Not Proven | IMP-96-engine-view.log opened/cancelled the corrected row's menu. Need timed retained reopen and actual Restart; update at beta per DEC-022. |
| B6 | Not Proven | F-792-B6: IMP-88 red → IMP-89 and IMP-99 green, including PID 6. Need successful held exit 0 on both ordinary and 10-minute idle quit, not just Electron exit 0. Nested part after 800. |
| B7 | Proven | Prior B-PC-005-ready/stage/cleanup.log on unchanged isolation mechanism. B-PC-006-ready.log preflight only this round. Repeat inventory with next live app. |
| B8 | Not Proven | F-792-DS10: IMP-92, 96 and 98 prove the missing-entry fallback and folder controls at component level. Need Windows UI and mount tests including Restart now/later. Agent computer after 800. |
| B9 | Proven | Scripted screens IMP-69 and B-UI-failures.log 18/18 stand. |
| B10 | Accepted Unverified Risk | DEC-023(c), FU-792-11. Installer Keep/Remove before stable. |
| B11 | Proven | Unchanged server, engine and API proof in API-REV-004/005; IR-008 IMP-92 and 98 Mac card checks; B-CI-006-jobs.log independent Linux checks 84/84 each and packaged startup. No breaking extension change. |
| B12 | Not Proven | Windows job alone does not meet the working-app requirement. Prior B-CI-005-copy.log sizes, B-PC-stage.log devkit refusal and Mac B-ENGINE/B-SDK unchanged. Current B1 still required. |
| B13 | Not Proven | Prior B-UI, B-API and B-MOBILE stand; corrected share access UI still needs real PC Files, agent drop and workspace acceptance/refusal. |
| B14 | Not Proven | F-792-B14: program set corrected; F-792-B14-CI fails before the required post-sign-in TCP inventory. Screen control with a test sign-in (DEC-022), tool list, guest inventory, privileges, Windows loopback check and memory still required. |
| B15 | Not Proven | B-NET Next Round, after a matched pair and verified isolation. No physical PC network tests or configuration changes. DEC-023(d) scope only. |

### Final confidence and result — API-REV-006

| Category | % | Evidence and gap |
| --- | ---: | --- |
| Requirements and acceptance | 49 | Prior supported layers and scripted checks stand; critical launch gate and PC paths unproven. |
| Changed-boundary directness | 70 | Real joined export and browser-launch failure, no live PC shutdown or post-open inventory. |
| Cross-boundary integration | 64 | Release runner crossed build, import, startup and desktop readiness; missing browser success, real interactive shell and network. |
| Environment, identity and fixtures | 75 | Exact SHA, pinned image, isolated hosted job and PC preflight, but no current matched pair. |
| Failure, lifecycle and recovery | 45 | Guard regressions now discriminate. Browser launch fails; real graceful shutdown and retained reopen still missing. |
| User surface | 63 | Corrected component matrix and rendered views, but no first Windows window or sign-in control on this tree. |
| Durable regressions | 89 | PID and card checks, new image gate caught the issue before merge. Require its successful end-to-end execution and real PC verification. |

**Fail — 455/7 = 65.0%. Broader Required; executed through the release-runner failure.** Focused failure-origin review only. Next Round: rerun F-792-B14-CI first in the corrected release environment. Only with a fresh matched pair, recheck F-792-B14, F-792-B6 and F-792-DS10 first on the isolated PC, then resume the B-PC and B-NET cases. Do not equate server-only success with PC readiness. No release, tag or publication.

## API-REV-007 • 2026-12-13 • corrected disposable archive check

Large / High. CRR-007 → IR-009 → CRR-008 Pass. Source 7d064d3609, review 05604f6fe01b696f95824919939f9d865496da9a on codex/autobyteus-792-windows-computer-engine. No base merge. Same Part B controls and DEC-022/023. Evidence relative to evidence/.

### Cases — repository, API-REV-007

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-REUSE | Inspect exact git diff after c00da54666, rerun impact and Mac IR-009 command evidence | Pass | B-REUSE-007.log: IMP-105 red → 106 green including failure propagation, 108 confirms both payloads identical. IMP-107/110 type baselines, 109 graph, 111 artifact checks pass. No changes to IMP-99 witness inputs or IR-008 scripts and UI tests. No actual browser conclusion until B-CI. |

### Post-repository confidence — API-REV-007

Requirements 49% (real WSL gate and PC missing), directness 65% (real wrapper, recorded Docker arguments), integration 60% (no new browser open), environment 65% (Mac cannot launch Linux helper), lifecycle 52% (failure propagation and PID guards, no live exit), user surface 68% (IMP-96 views not live), durable 90% (real gate discriminates, needs a green result). **449/7 = 64.1%. Broader Required** for the same C-W1 and live Windows paths as API-REV-006.

### Cases — broader validation, API-REV-007

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-CI | Desktop build_only 49128267056 / 151125656727 and 151125656703, gh api jobs/logs, bash scripts/release/build-wsl-archive.sh | Pass | B-CI-007-archive.log: F-792-B14-CI resolved. Six exact programs at 1533, sandboxed page opened/fixture closed 1541; all three loopback listeners (29700, 37617, 37275) owned by packaged server PID 42, 1542–1548. Both WSL and Windows jobs succeeded. |
| B-PC | DEC-023(b) read-only PC preflight, ssh autobyteus-windows | Pass | B-PC-007-ready.log: Desktop login matches, no test root/task, no active WSL, four existing registrations stopped, no config, ports free, C: >20 GB D: >126 GB. |
| B-CI | gh api downloads 16682561634 / 16682292622; ZIP and latest metadata checks, extract 7z and asar, DEC-022 fixture | Pass | B-CI-007-copy.log: B-CI-007-download.log: 2,433,241,970 joined, fb126334…; 5,844,123,648 unpacked. Installer 144,275,051 bytes vs 276,222,637 at prior tag (B-CI-005-copy.log); no resources/server. WslArchive 5960f52e… before test URL only. No NSIS execution. |
| B-PC | scp to D:\autobyteus-test\api792r7, Get-FileHash, tar.exe extraction only | Pass | B-PC-007-stage.log: SHA-256 matches test app copy, manifest and both checked parts. Profile empty, contract 2, free space remains >20 GB C: and >123 GB D:. |
| B-PC | Windows 11 x64, WSL on, limited schtasks /it /rl LIMITED, actual e2e copy on D: via DEC-022, check setup transitions, health and disk | Pass | B-PC-007-start.log: PID 10056 → ready 119.626 s; to WSL 7.552 s, to import 59.148 s later (incl. transfer and verification), import 40.269 s, start 12.657 s. See timestamps for individual steps. C: reduction 73,797,632 bytes <1GB. B-PC-007-transfer.log disk 6,119,489,536 bytes on D:, version 1.5.16, status running and health ok. |
| B-PC | Real WSL NAT: inspect sockets via ss -ltnHp with PID, argv and parent checks; findmnt, write and ordinary mount attempt; Windows marker + TCP 5900 check | Pass | B-PC-007-isolation.log: Only packaged node PID 41 (starter 6) on 127.0.0.1:42817,41567,43975 and WSL DNS; six desktop programs, Unix socket 0600, Windows 5900 refused. vncuser no sudo or mount. No ordinary drive, implicit rw 9p at intended target, marker reached Windows. Guest used 911421440 bytes, VmmemWSL working set 1757360128. |
| B-PC | First start into Settings → Extensions, read renderer DOM and preload, compare catalog digest to verified B-PC-005-catalog.log | Pass | B-PC-007-card.log: F-792-DS10 presence resolved: fallback title, unavailable notice, no Install, one Your AutoByteus and Shared folders with Add, no New computer. Same missing-ID catalog digest. Centered card in B-PC-007-engine.png. |
| B-PC | DEC-022: test runtime page in WSL as vncuser using image BROWSER open-vnc-browser-url.sh; owned row Open → Computers → View only → Control → Continue | Pass | B-PC-007-screen.log: F-792-B14 live listener failure resolved. Post-open inventory unchanged: PID 41 alone plus WSL DNS. B-PC-007-view.png and B-PC-007-control.png show the local page and the expected success marker after actual mouse input across the 1920×1080 display. No account. |
| B-CI | gh api run, job and artifact metadata, build_only only | Pass | B-CI-007-jobs.log: All six desktop build jobs green. Server Docker 49128269929 green (both architectures, dry index and packages). SDK 49112239201 reused. DEL-B-CI-r4.md at 8447871238. No authenticated Linux signing, tag, release or publication. |
| B-PC | Last window.close after real sign-in; monitor held exit, task, WSL registration then ss and process names on still-running own guest | Fail | B-PC-007-quit.log: CR-8 held exit 0 in under 1 s, task and Electron exit 0. No forced stop. However DS-B5 expects WSL to stop in about 15 s. At +70 s still Running, node and desktop gone, only WSL DNS, residual Relay(6) children ssh-agent, gpg-agent and xiccd. F-792-B6-residual requires follow-up on idle quit. |
| B-PC | Reopen existing e2e task and profile; read setup, getServerStatus and real marker | Pass | B-PC-007-reopen.log: 5.405 s PID to ready, no download/import, same profile and D: registration, 1.5.16 Healthy and original marker. Old Relay(6), ssh-agent and xiccd persisted alongside the new session. Check added folder retention on Restart. |
| B-PC | Real native picker through LIMITED app task, Add twice, change writable, Your AutoByteus → Restart, verify mounts as vncuser in same session | Pass | B-PC-007-shares.log: Read-only write refused and read-write marker reached Windows; both persisted through row Restart (restarting → running/Healthy in 6.806 s; starter 818 → 1431). Folder list retained after reselecting Extensions. Unelevated caller sees same mount namespace as node, unlike SSH. Windows binary help observation timed out in /init; not definitive. No running nested computer for engine Restart now/later. |
| B-NET | AC-B15 coexistence / genuine Tailscale account route | Not Tested | DEC-023(b,d) forbids using user distributions and Docker; no test VPN account or installation. IMP-49, B-API and B-PEER cover the software paths, not coexistence. Evidence decision requested separately from the authorized LAN test. |
| B-PC | 605 s hands off, check health and PID, normal last-window close, >90 s hands off, wsl --list --verbose then ss/ps | Fail | B-PC-007-idle.log: Healthy, same starter 1431 and server 1483. Held exit 0 in 0.52 s, task and Electron 0. DS-B5 residue at +96 s: three Relays, three ssh-agent and xiccd pairs, one gpg-agent across all three server starts. No product TCP listener. F-792-B6-residual. |
| B-PC | Test-only reset, LIMITED app reopen → Healthy → close without guest diagnostics, hands off >65 s | Fail | B-PC-007-cold.log: Reopen from Stopped 8.126 s PID to ready. Held and outer exit 0. At +73 s the registration was still Running. Only then enter it: UID 1000 ssh-agent, gpg-agent and xiccd under Relay(6), elapsed ~91 s, supervisor log shows all tracked programs stopped. F-792-B6-residual reproduced from clean guest without prior diagnostic shells. |
| B-PC | vncuser link at unmounted implicit folder, start and row Restart; same-session mount check + desktop log and card | Fail | B-PC-007-link.log: CR-1 mount guard PASS: no mount through the link, test marker retained, exact share Mount failed logged twice. F-792-B3-display: despite this, card claims always shared, not Missing (B-PC-007-link.png). Removing only the test link and its target and Restart restores the proper 9p mount. No disclosure observed. |
| B-PC | Settings → Local Tools / All Categories; Server Settings | Pass | B-PC-007-tools.log: 34 tools in the owned window including create_computer, read_url and search_web; none of nine browser-tool-contract names. No Reset server data. |
| B-PC | LIMITED native picker in Chat, Context Files CDP native dragEnter/dragOver/drop, WSL hash; registered workspace via CreateWorkspace and Files view | Pass | B-PC-007-files.log: Outside refused with Share this folder first. Typed draft has no saved workspace yet per useStartSurfaceTools; register exact Linux path by normal authenticated API, reload, pick via native dialog → terminal at mapped path, Files test-write.txt showed WRITE-792-007. Unshared 24-byte r7-drop.txt reached node data, SHA 1edf176a… same, one Context File and no path pasted. Agent receipt not exercised on PC; see paired B-MOBILE. No send to real provider. |
| B-NET | Nodes → Phone Setup, normal owner GET network, check setup arguments and preconditions | Pass | B-NET-007-nat.log: Actual NAT, no address or network way, no Allow in Nodes, warning and three setup steps include firewall for 42817. PC sole guest, test-only C: reserve >19 GB, no config/rule. |
| B-NET | DEC-024 second verified WSL import AutoByteus-792-R7-standin on D:, NAT | Pass | B-NET-007-standin.log: Sole peer test Linux. Archive disables automount: verified test folder only at /mnt/c, not C:. Marker before and after outbound DNS and guest-to-node health ok. Test stand-in stopped. No user Linux. |
| B-NET | Approved temporary config + port 42817 Hyper-V rule; card Restart WSL; en0 Mac QR client, GraphQL and owner-only route, Bonjour; DEC-024 stand-in | Pass | B-NET-007-wifi.log: Saved/restart warning shown; running mirrored, only node 214 on 0.0.0.0:42817 plus its two loopback listeners and WSL DNS. HTTP 403 before Allow. Rendered QR converted to PNG in memory; Mac paired 201, anonymous 401 vs paired 200, management denied 403. Node logs actual source. mDNS port/IP and node ID matched. Device revoked; visibility, LAN and phone controls disabled. B-NET-007-standin.log DNS and test-only mount healthy in both modes. Large startup delay examined separately. |
| B-NET | Undo exact temporary rule and owned 33-byte setting; wsl --shutdown, check actual mode and TCP listeners on new launch | Pass | B-NET-007-restore.log: Stand-in removed by exact name. Config absent and zero rules named ab-api792r7-42817; all five Stopped. Relaunch Healthy in 9.571 s; both requested and running nat, no network address, three node TCP listeners again loopback only plus WSL DNS. |
| B-PC | vncuser in app session on restored NAT, same command as P-22 | Pass | B-PC-007-p22.log: cmd.exe /c ver unavailable, status 127. Interop disabled, no Windows PATH or interop env. Only three named drvfs grants and previous marker readable. The harmless copied help binary in B-PC-007-shares.log timed out with no output rather than a specific refusal. |
| B-PC | AC-B13 real agent read on the PC itself | Not Tested | No provider keys, user runtime, installation or service on this PC. PC draft and guest bytes plus B-MOBILE scripted agent result available. Asking for an evidence decision.
| B-ART | Final close → wait → test-only stop, exact unregistration, task and root cleanup, Mac exact staging cleanup | Pass | B-PC-007-cleanup.log: No task, application listener, test root, registration or disk left. Temporary setting absent, rule count zero. Network rollback in B-NET-007-restore.log. After Mac sed failed handling unregister output, checked disk/registration before proceeding; no retry. Original four still Stopped. All 26 Mac staging entries gone. |
| B-ART | git diff --cached --check; git diff --check 05604f6fe0; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | Pass | B-ART-007.log: Clean diff. Licensing 9,860; artifact gate 119,894 tracked files. Five previously untracked implementation dist trees untouched. |
| B-OFF, B-NSIS | AC-B2 and B10 | Not Tested | DEC-023(c): before stable, FU-792-11. No installer or WSL feature change on this PC. |
| B-PC | Original release download, actual version switch, nested computer from 800 | Next Round | DEC-022: download + upgrade at this ticket's beta. AC-B3/6/8 nested proof including running computers, Restart now/Later and stopped retained computers when 800 lands. No 800 package offered here. |
| B-NET | Genuine Tailscale, Docker Desktop, Docker-published port and Linux with ordinary drive automount | Not Tested | DEC-024/025: accepted limits for beta; FU-792-12 before stable. No real user distribution, VPN or Docker Desktop exercised. Stand-in and software paths below. |

### Recovery, failures and limitations — API-REV-007

Earlier failures first: the **actual** joined archive passed on the first new build_only run (F-792-B14-CI), Windows guest before/after sign-in met the listener requirement (F-792-B14), the missing-entry fallback and own row were usable (F-792-DS10), and the previous exit 1 / forced stop (F-792-B6) did not recur. CR-8's clean held exits were real, including PID 6. No evidence that it is the same defect as the remaining shutdown issue. The two findings below need origin review; neither was fixed or hidden in validation.

1. **F-792-B6-residual — B-PC, AC-B6 / REQ-B6 / UC-B3, B5, DS-B5. Fail. Preliminary Local Fix, implementation (WSL desktop teardown), with design review if the stop contract must change.** DS-B5 expects WSL to stop the distribution about 15 s after the last wsl.exe exits; P-23 observed about 18 s. Reproduce in a fresh test-owned profile, WSL on, via the unelevated app (desktop 49128267056 / 05604f6fe0, local artifact source only). Open, wait for Running, close the last window normally and wait without entering the guest. Record app.log's held exit separately from the outer exit. Use wsl.exe --list --verbose first, *not* a probe that starts a guest. After the ordinary close it was Running at +70 s (B-PC-007-quit.log). Reopen and Restart the row, leave idle for 605 s, close again: same held starter at idle end, healthy and exit 0. At +96 s still Running, with three separate ssh-agent/xiccd pairs under Relay(6), Relay(818) and Relay(1431), plus gpg-agent. See B-PC-007-idle.log, ages 750–1,153 s; old sessions survived Restart.
   - Discriminator: after a test-only reset with the app fully closed, repeat from Stopped with **no guest diagnostic sessions during the app run or the wait** (B-PC-007-cold.log). Healthy in 8.126 s, held 0, outer 0, no manual stop. At +73 s still Running. Only then enter the same registered test Linux: ss -ltnHp had only WSL DNS, ps showed vncuser ssh-agent, gpg-agent and xiccd already 90–91 s old under PID 5 Relay(6). The new diagnostic processes were age 0. The log showed all tracked programs stopped. The server and tracked desktop services really exited; which descendant, if any, keeps WSL alive is not established. The observed repeated residue and growth, not just a one-off timing difference, violate the designed lifecycle. Avoid broad process killing or global WSL changes as a fix or test. Recheck two repeated starts, Restart and a 10-minute idle quit, verifying both held exit and eventual Stopped independently.
2. **F-792-B3-display — B-PC, AC-B3 / B8, REQ-B3/B7, UC-B4, DS-B2:448 and CR-1 residual. Fail. Preliminary Design Impact, Solution Designer via origin review.** First confirm the good mount. With only this test Linux stopped, as vncuser remove only the empty, unmounted implicit directory and put a link there to a test-owned folder with a marker. Open the app and then choose Your AutoByteus → Restart. Linux must not mount through the link and a failed share must be reported missing. **Refusal passed** both times: log reports “Mount failed” for AutoByteus-Shared; marker intact, no mount through the link, only the two independent test grants. But the fresh Extensions card still says “always shared” and tells the user to put files there, with no indication the folder is missing. See B-PC-007-link.log (16:18:30 and 16:19:04 UTC failures, fresh row after Restart) and B-PC-007-link.png. Removing the test link and target then restarting restored the intended mount.
   - The issue is the inaccurate state, **not** an observed mount escape. Current shared-folders.ts:93–109 uses presentPath for added entries but not the implicit root in view(); SharedFolderRow.vue:22 always describes it as shared. DS-B2's general missing-state rule meets 808's always-present implicit-root design here. Review that intersection and require a regression for the actual approved outcome. Preserve the refusal; never follow or delete a user link to make the check pass.

**Performance observation, B-NET, not a separate failed AC:** the one-time setup-card Restart WSL and AutoByteus took about 146 s from restarting to observed Healthy (16:25:46–16:28:12 UTC), including the delayed-start warning. It did succeed. Before readiness at 16:26:34 the server listener assertion had 0/1; the later post-health inventory passed. B-NET-007-wifi.log shows PID 6 with SYN-SENT to 127.0.0.1:42817 at 16:27:51 and no listener; server PID 214 appeared after ~135 s of starter life. server-supervisor.mjs checks its 30 s port-free deadline between attempts, while server-process.mjs:78–83 has no timer on the individual connect. This is a lead, not proof of cause. AC-B5's ~15 s is the later opening, not this WSL-wide transition. Actual later NAT openings were fast. No timing claim for a later opening in mirrored mode; ask origin review to assess the slow path alongside the lifecycle result.

**Evidence details:** Windows clock is a few seconds ahead of Mac log headings. Elapsed times use the same clock where quoted to milliseconds; supervisor timestamps are guest local. All traffic and content used test identities only. Windows e2e copy on D: via limited interactive task; only the artifact base URL was changed in the unpacked test copy per DEC-022. Real setup, import, startup, mount and desktop code. Native folder selection used the system dialog scoped to the test process. Drive rights were checked through the same limited session as the node, not inferred from the administrator's separate mount view. No credentials in the QR evidence: the client decoded the rendered image locally and exchanged a single test code in memory. An initial image-format mismatch was corrected without new credentials. Initial stale device list refreshed on panel re-entry. No provider, real login, personal app or host Docker.

### Acceptance-Criteria Proof — API-REV-007 (Part B; evidence/ paths)

| AC | Status | What the evidence establishes / limits |
| --- | --- | --- |
| B1 | Proven | B-CI-007-download/copy, B-PC-007-ready/stage/start/transfer: matching verified source, WSL on, clicks through the medium-integrity app, 119.626 s to ready, 6,119,489,536-byte disk on D:, C: reduction under 74 MB. 57.252 s from first observed download progress at 15:55:28.722 to import at 15:56:25.974; step timings above. DEC-022 release URL at beta. |
| B2 | Accepted Unverified Risk | B-OFF: DEC-023(c), FU-792-11. |
| B3 | Proven for the isolation boundary | B-PC-007-isolation, shares, p22, link: implicit write reaches Windows, 9p at intended target, ro refusal, rw round trip, no outside drive, ordinary mount denied, interop off and cmd.exe status 127 (DEC-025). No redirection through a link. Missing status fails separately under B8. Nested visibility after 800 (DEC-022). |
| B4 | Proven | IMP-69 ranking/fit and B-UI-failures for C: reserve/no fit and retry. B-PC-007-start/transfer D: selection, disk and observed free space. Isolated root limits real choice. |
| B5 | Proven for current version | B-PC-007-reopen/cold/shares/restore: 5.405 s reopen, 8.126 s from Stopped and 9.571 s after network restoration. Same profile and markers; row Restart 6.806 s; DEC-022 actual version switch at beta. Other computers after 800. WSL-wide setup timing noted separately. |
| B6 | Not Proven | B-PC-007-quit/idle/cold: 605 s held idle, healthy and exit 0, but **F-792-B6-residual**. Nested shutdown after 800. |
| B7 | Proven | B-PC-007-ready and cleanup, B-NET-007-standin and restore: same four prior registrations, all Stopped. Test directories, task, both test registrations, rule and config gone. No founder app access or user-data inspection. |
| B8 | Not Proven | B-PC-007-card, engine.png and shares: no-entry fallback, Add, change access, real Restart and continued rights. **F-792-B3-display** on failed implicit mount. No claim of Restart now/Later or access from a running nested computer until 800, DEC-022. |
| B9 | Proven | IMP-69 and B-UI-failures.log (18/18) scripted setup and failure states unchanged. |
| B10 | Accepted Unverified Risk | B-NSIS: DEC-023(c), FU-792-11. No claim from test unregister. |
| B11 | Proven | Prior B-MAC, B-SHELL, B-ENGINE, B-RFB, B-API and B-PEER by impact plus B-REUSE-007, B-CI-007-jobs, DEL-B-CI-r4.md: Linux and Mac jobs and Server Docker green. No contract or migration change. Existing test data usable on reopen. |
| B12 | Proven | B-CI-007-copy 144,275,051-byte Windows installer with no resources/server vs 276,222,637 at prior tag; functional B1, B-PC-stage.log Windows devkit refusal and Mac B-ENGINE/B-SDK on unchanged resolver. |
| B13 | Proven by DEC-025 | B-PC-007-files: outside refusal and blank path, inside terminal at mapped Linux workspace after registration, Files rendered WRITE-792-007. Drop SHA-256 same on both sides. B-MOBILE-cold.log MSP-101-1 five 200 uploads and five whole-file agent reads on unchanged node path, not a packaged model run. B-UI, IMP-77 and B-API cover consumers; B-PC-007-tools no reset. |
| B14 | Proven by DEC-022 | B-CI-007-archive and B-PC-007-isolation/screen/tools, view.png and control.png: Unix desktop, actual test sign-in and 123792 marker, only server TCP listeners on loopback in NAT apart from WSL DNS, Windows 5900 refused. 34 tools and no app browser names; no sudo or mount. Guest used 911,421,440 bytes, VmmemWSL working set 1,757,360,128 bytes. No provider login. |
| B15 | Proven for authorized LAN; Accepted Unverified Risk for remaining parts | B-NET-007-nat/wifi/restore: no NAT address, saved state on re-entry, warning and restart, Wi-Fi QR at 192.168.2.137:42817. Mac en0 192.168.2.158 confirmed by refusal log. 403 before Allow, 401 anonymous, 201 exchange, 200 paired, owner route 403. Bonjour matched _autobyteus._tcp. Back to NAT and only loopback after removal. B-NET-007-standin second test Linux DNS, test mount and health in both modes. IMP-49 / B-API composition evidence for local_container, DEC-024. Tailscale, actual Docker publishing/start and an automount-on distro before stable, FU-792-12 (DEC-024/025). |

### Final confidence and result — API-REV-007

| Category | % | Evidence and remaining work |
| --- | ---: | --- |
| Requirements and acceptance | 77 | Main journeys proven on the real PC. Two stop and grant-state failures need correction or reviewed resolution. |
| Changed-boundary directness | 96 | Matched built pair, actual WSL import, real mounts, screen, QR and PC processes. Test artifact source and scripted counterpart only where approved. |
| Cross-boundary integration | 91 | Hosted gate and real LAN path passed. Assess the slow WSL transition before relying on mirrored timing. |
| Environment, identity and fixtures | 97 | Bounded real test machine, appropriate limited process and identity, digest checks, no leaked fixtures or permanent network changes. |
| Failure, lifecycle and recovery | 46 | Exit 0 hides retained sessions. Need a real stopped Linux after repeated cycles, not only a stopped service list. |
| User surface | 82 | Real controls, sign-in, Files and phone worked, but the missing implicit share is represented as available. |
| Durable regressions | 84 | PID, entry and listener guards discriminate; neither the actual quiescence nor the false implicit-root presentation is protected. Add focused regressions after origin review. |

**Fail — 573/7 = 81.9%. Broader Required and executed.** Percentage excludes accepted future gates; it does not excuse either finding. No new durable API/E2E code in this round; retain the six earlier test changes for proportional review only after a pass. No delivery or release. Request focused failure-origin review. Next Round: recheck both failures first on the approved corrected tree; repeat impacted shutdown, mounts, row and network lifecycle checks, reusing unaffected results. DEC-022 through DEC-025 and FU-792-11/12 stand.

## API-REV-008 • 2026-12-13 • WSL lifecycle, implicit share state and port probe

Large / High; CRR-009 → SR-025 / ARCH-REV-008 → IR-010 through f5e0ffba17 → CRR-010 c1d87651fd12ab0d5826464181d64daae11ed908, branch codex/autobyteus-792-windows-computer-engine. Base refresh d510c48fcd, tickets only. Prior API-REV-007 Fail 81.9%. Paths relative to evidence/.

### Cases — repository, API-REV-008

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-REUSE | git diff scope, merge and test inputs; examine IMP-112…131 | Pass | B-REUSE-008.log: IMP-112/131 red; IMP-113 45/60 incl. stop/port + corrected redirected fixture IMP-115 15/15. IMP-114 →116 79/79 server; 117 32/32 Electron; 119/120 →121 61/61 Nuxt, 125 3/3 after last delta. IMP-123 Escape observation tracked as FU-792-13; IMP-124 blank selector corrected before IMP-126. Types 118/127 and guards 128…130 stand. No execution of guest launcher on host. |

### Post-repository confidence — API-REV-008

Requirements 71%, directness 82%, integration 75%, environment 80%, lifecycle 61%, user surface 82%, durable regression 92%. **543/7 = 77.6%. Broader Required.** Prior direct evidence of unaffected journeys remains; redirected processes and mount fixtures cannot prove real WSL cleanup or drvfs. Rendering and node shape are covered separately, not yet across the live boundary. Need corrected matched builds, a timed PC and network run and exact cleanup.

### Cases — broader validation, API-REV-008

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-PC | Read-only PC shell check | Pass | B-PC-008-ready.log: Console user matches; C: 19.8 GB D: 126.7 GB; no file/task/config/port conflict and four prior registrations Stopped. Repeat before creating anything. |
| B-CI | Desktop 49138647100 job logs and metadata gh api on c1d87651fd | Pass | B-CI-008-archive.log: 151158671290 lines 1540,1548,1549–55: six programs only, sandboxed page opened and fixture closed; three server-owned loopback listeners PID 43. Windows 151158671396 also green. |
| B-CI | gh api downloads; SHA-256, NSIS payload and asar checks (also B-CI-008-copy.log) | Pass | B-CI-008-download.log: ZIP bytes and SHA of 16686579720/16686623106 match Delivery. Joined 2433233641 SHA 3c3d9de0…, unpackedBytes 5844107264. New 144278210-byte installer vs prior tag 276222637; no bundled server. Same original writer 5960f52e…; contract 2, URL-only fixture. Installer not run. |
| B-PC | ssh read-only repeat, create private root, scp and hash PC files, tar -xf | Pass | B-PC-008-stage.log: All seven SHA-256 values match, empty profile on D:, contract 2, free space C: >19 GB, D: >123 GB. |
| B-PC | Interactive limited task, WSL-on D: setup, owned renderer setup log and GET shared-folders | Pass | B-PC-008-start.log: 1.5.16 Healthy 139.513 s PID to ready. 5.065 s to WSL, 81.655 s from there to import, 40.216 s import, 12.577 s start. C: reduction 40833024 bytes vs prelaunch, disk 6119489536 on D:. Root present, correct controls. |
| B-PC | Close owned last window, app.log, wsl --list | Pass | B-PC-008-quit.log: Held exit 0, outer 0, logged ssh-agent, gpg-agent and xiccd. Stopped by 13.94 s after Ready, 15.59 s after app exit. No force. |
| B-PC | Cold reopen and close; wait without entering guest, wsl --list | Pass | B-PC-008-cold.log: From Stopped, 8.583 s to ready; no guest probe shells. Held and app exits 0. Cleanup: ssh-agent, gpg-agent, xiccd. Stopped ~15.04 s after outer exit, no forced terminate. |
| B-PC | Cold link fixture via vncuser; normal WSL launch, API/row, native picker and findmnt in app session | Pass | B-PC-008-link.log: SR-025 repaired the name on the first attempt. movedAside UTC 173658, alias still a link and target intact, real 9p mount, root.missing=false, second Read folder available and both markers read. |
| B-PC | Your AutoByteus → Restart, before and after PID, grants, app.log | Pass | B-PC-008-cycle.log: 6.792 s; logged cleanup names/IDs match previous group (129,134,206). No previous PID left, same single set now under new desktop; new starter 496 and child 543, real marker and Read grant intact. |
| B-CI | gh api run/jobs and DEL-B-CI-r5.md de28581e84 | Pass | B-CI-008-jobs.log: Desktop 49138647100 and Server Docker 49138649896 first attempts green. All six desktop jobs, no authenticated Linux signing or release. SDK unchanged 49112239201. |
| B-PC | 605 s idle after Restart, getServerStatus, ps, ss, normal close and wsl --list | Pass | B-PC-008-idle.log: Healthy; same 496/543, 632 s alive. Both exits 0; cleaned 613 ssh-agent, 619 gpg-agent, 679 xiccd. Stopped ~15.08 s after app exit with no force. F-792-B6-residual resolved. |
| B-PC | Real source rename, vncuser link, GET shared-folders twice, findmnt, DOM, ⋯ Restart, read/write checks | Pass | B-PC-008-missing.log: Mount failed 0x2000, two links preserved, no implicit path recreated. Missing and Restart help, no selector, no Open. Recovered in 7.277 s, both controls back, real 9p write reaches Windows not link; independent Read refuses writes (expected stderr verified again). See B-PC-008-missing-row.png and -restored.png. F-792-B3-display resolved. |
| B-PC | Your AutoByteus Open, test runtime browser launch, ss and process tree, Control, click, quit | Pass | B-PC-008-screen.log: PID 545 alone serves TCP on loopback apart from WSL DNS. View only → Control, Continue showed 123792 in WSL (B-PC-008-screen-view.png and -control.png). Held and app exits 0; stopped in 15.37 s after exit. |
| B-PC | Place nonempty then empty dir as vncuser only when unmounted, launch, inspect JSON, 9p and markers | Pass | B-PC-008-contents.log: Nonempty moved intact to UTC 175101, new root 0:755 beneath mount. Empty user dir replaced without further movedAside. Both markers and prior objects survived, healthy mounts; 7.944 and 7.921 s to ready. |
| B-NET | NAT → setup steps, temporary file and port rule, panel re-entry, Restart WSL and AutoByteus | Fail | B-NET-008-start.log: Saved and warning correct. Reached mirrored, but 11.860 s to error. PID 76 failed to bind 0.0.0.0:42817 (EADDRINUSE); no node. Six FIN_WAIT_2/CLOSE_WAIT pairs afterwards. See B-NET-008-start-failure.png. AC-B15. |
| B-NET | Click Restart AutoByteus on error screen 57 s after first confirmation; ps, ss, Get-NetTCPConnection, app.log | Fail | B-NET-008-retry.log: PID 271 also EADDRINUSE at 17:53:43 UTC; closed sockets in same states, no listener. Error, stale Healthy field is not evidence of success. |
| B-NET | Close from second startup failure. Check wsl --list at 34 and 40 s after exit then ps of only running test distribution | Fail | B-NET-008-reopen.log: Outer exit 0 but guest still Running with supervisor 239, Xvnc 250, dbus and copyq. Test guest only terminated for cleanup. Time a new start separately. AC-B6 error path. |
| B-NET | After verified stop and fresh task launch with mirrored settings and no live listener | Fail | B-NET-008-cold.log: Six TIME_WAIT on 42817 before and after. PID 78 server-exited 1 on EADDRINUSE, START_FAILED in 8.274 s. Same screen. No child listener. AC-B5/B15. |
| B-NET | Close from START_FAILED, repeat list without guest command until 34 s, then ps | Fail | B-NET-008-errquit.log: Confirmed: app exits 0, server already exited 1, WSL Running, supervisor 41, Xvnc 52 and other desktop processes. Guarded exact termination for cleanup only. |
| B-NET | Cold open after entries expired, ss and GET network, markers and Mac curl /rest/health; quit | Pass | B-NET-008-clear.log: 0 entries → ready in 8.695 s. Server 78 owns only non-WSL TCP sockets; data intact. PC 192.168.2.137 reached, 403 before Allow from 192.168.2.158 confirmed by app.log. Both exits 0 and stopped. Does not clear earlier failures. |
| B-NET | Remove approved temporary rule by name and config after byte and ownership checks, WSL shutdown then test task, network facts, ss, quit | Pass | B-NET-008-restore.log: No config or rule; NAT in 9.511 s, no Wi-Fi address, TCP only PID 51 loopback and WSL DNS. Held exit 0, app exit 0 and stopped. |
| B-PC | Match registry BasePath and ownership, guarded unregister, delete exact task, D: fixture and private Mac staging | Pass | B-PC-008-cleanup.log: Only original four registrations, all Stopped. Test guest, disk, task, folder and Mac staging gone. C: 19741523968 bytes free. No app installation. |
| B-NET | Darwin, pnpm -C autobyteus-web test:electron --run --maxWorkers=1 Api792Exityn_sstyp.spec.ts; disposable spec reconstructed from log | Fail | B-NET-008-probe.log: Never launched → no stop, healthy → stop, exit(1) before health → no cleanup at all. 1/3 red. Confirms omitted request, not OS semantics. Spec and scratch removed. |
| B-ART | git diff --cached --check; git diff --check c1d87651fd; python3 scripts/{check_licensing,check_repository_artifact_hygiene}.py individually from worktree root | Pass | B-ART-008.log: Clean; licensing and repository artifact hygiene passed. Named ticket evidence only. |

### Findings and reproduction — API-REV-008

**F-792-B15-bind — B-NET, AC-B15 and AC-B5, UC-B12/B3, REQ-B14/B4, DS-B12/B2. Fail. Preliminary origin Unclear (CR-14 / Windows mirrored transition).** The network setting takes effect, but the node cannot listen. This is a startup failure, not the long but successful setup seen in 007.

1. Desktop 49138647100 Windows 16686579720 + WSL 16686623106. Start in NAT. Nodes → Phone Setup, follow the two steps for port 42817, return to the panel, confirm “Restart WSL and AutoByteus”. Expect a working mirrored node without manual repair. See B-NET-008-start.log: saved line and warning, previous node PID 66 exit 0. New server PID 76 starts at 17:52:45.210 UTC. At 17:52:50.537: **listen EADDRINUSE: address already in use 0.0.0.0:42817**. Server exits 1. The window shows “AutoByteus isn’t responding” (B-NET-008-start-failure.png). A stale Healthy field alongside status error is not readiness. WSL reports mirrored; no guest listener except WSL DNS.
2. Click the offered Restart AutoByteus. B-NET-008-retry.log: same error PID 271 at 17:53:43.334. The test Electron process has six CLOSE_WAIT connections to 42817; six matching FIN_WAIT_2 entries on local 42817. No Windows LISTEN on that port in the samples. Close and verify the exit. After cleaning up the stranded test guest (below), launch the same copy again from Stopped. B-NET-008-cold.log: only six TIME_WAIT entries on local 42817 before launch; PID 78, START_FAILED at 8.274 s, same bind failure.
3. Contrast B-NET-008-clear.log: no settings, software or data change. From Stopped with **zero** port entries the app is ready in 8.695 s; the Mac reaches the node on Wi-Fi. This does not turn the three failed attempts into passes.

For origin review: compare Windows port preflight (electron/server/backendPortAvailability.ts:9–16) with the guest check (docker/starter/server-process.mjs:78–85 and server-supervisor.mjs:103–110). A silent loopback connect now returns “not in use” after 1 s. This does not establish that the mirrored guest can bind the wildcard address. Residual connections correlate with the failures; the observations do **not** isolate the specific WSL/Windows mechanism or prove that the timeout alone caused them. Review with the implementation engineer; return to Solution Designer if an architectural decision is needed. Retain the configured port, access rules, busy-port protection and bounded waits. No process on another node was disturbed.

**F-792-B6-error — B-NET, AC-B6, UC-B3, REQ-B6, DS-B5. Fail. Preliminary Local Fix, Implementation Engineer.** This is different from the healthy quit fixed by CR-12. Close the last test window from the error screen after a held child exits 1 before readiness. Expect the owned desktop to end and WSL to stop. B-NET-008-reopen.log: app exits 0 at 17:53:55.531; test guest still Running after 34 s and 39 s. Supervisor 239 and Xvnc 250 are alive. B-NET-008-errquit.log: second app exits 0 at 17:55:23.364; still Running after 34 s with supervisor 41 and Xvnc 52. Used list-only checks before any diagnostic guest shell; the desktop PIDs predate the checks. The two exact test-distro terminations are test cleanup, **not** product shutdown.

- B-NET-008-probe.log isolates the omitted request. Using the existing Electron fixture with the diagnostic bind stubbed, launch, emit exit 1 during initialization, await the error and call stopServer. Calls are port, hold; no stop or terminate. The positive control recorded port, hold, stop. The never-launched control called nothing. The PC confirms the consequence.
- See electron/application/electronApplication.ts:514 and electron/server/baseServerManager.ts:370–377,167–175. The handler clears serverProcess. With no process, stopServer returns before windowsServerManager.ts:148–165 can request cleanup. The WSL launcher started supervisord separately before exec. A gone child is insufficient evidence of desktop cleanup. A correction should preserve “never started” and ordinary clean shutdown, including no forced stop on success.

### Execution conditions, coverage and cleanup — API-REV-008

- Same assigned root as the investigation. macOS arm64, gh api, test Windows 11 x64 PC over SSH, WSL2. Unpacked e2e copy on D: via ab-api792r8, logged-on user at medium integrity. AutoByteus-E2E-7c09fc1c38999e6a8ef3 only. One heavy local operation at a time. No installer, keys, provider, personal app or host Docker. URL-only release fixture on loopback 42819 per DEC-022, test renderer 42818, embedded server 42817. Timings use one clock per interval; Mac shell headings and PC clocks differ slightly. Evidence below uses log stems; files are in evidence/. B-NET-start host name redacted.
- DS-B2 repairs a link immediately if the source mounts. It should not falsely say Missing in that case. To test **actual failure**, set the original test Windows source aside with its marker. On recreation, the test launcher moved just the newly made empty directory before drvfs ran. The guest also had a second test link. Real mount failed; both displaced links and their target survived. Return the original directory, restart via the row, then check the Windows bytes. Mount assertions run as vncuser in the app session; not inferred from the administrator's separate view. Only the guest launch itself uses the real root script, never the Mac host.
- DEC-023(d) temporary config and Hyper-V rule ab-api792r8-42817 removed after identity/content checks. WSL shutdown only with unrelated distributions stopped. NAT and listeners verified again. Cleanup in B-NET-008-restore and B-PC-008-cleanup. No remaining test process, registration, task, scratch, test rule or config; no user distribution started or erased. No release, tag or push here.
- No new durable test change. Keep API-REV-004's six paths and TESTING.md changes 29c4a1db2d and f7edbbcc89. The temporary Electron probe documents the missing branch for a durable corrective test; the real PC is not an unattended fixture. The earlier merged records and Delivery receipt de28581e84 do not change executable inputs.

### Acceptance-Criteria Proof — API-REV-008 (Part B)

| AC | Status | Cases and evidence, limits |
| --- | --- | --- |
| B1 | Proven under DEC-022 | B-CI-008-download/copy, B-PC-008-stage/start: fresh medium-integrity WSL-on D: setup. PID to WSL 5.065 s, WSL and confirmation to download 1.911 s, download to import 79.744 s, import 40.216 s, start 12.577 s. Total 139.513 s. Disk 6119489536 bytes. Real release URL at beta. |
| B2 | Accepted Unverified Risk | B-OFF Not Tested; WSL already on, DEC-023(c), FU-792-11 before stable. |
| B3 | Proven for current boundary | B-PC-008-link, missing and contents: verified true 9p mounts, Windows write, independent Read refusal, no link redirect. B-PC-007-isolation, shares, p22 on unchanged drive and interop controls (cmd.exe 127, DEC-025). Nested VM after 800, DEC-022. |
| B4 | Proven | IMP-69/B-UI-failures ranking and reserve controls unchanged. B-PC-008-start D: choice; C: used 40833024 additional bytes at ready. |
| B5 | Not Proven | B-PC-008-cold and cycle: NAT 8.583 s, row Restart 6.792 s; retained markers even through B-NET-008-clear. **F-792-B15-bind**, including the cold reopen. Switch at beta per DEC-022, nested computers after 800. |
| B6 | Not Proven | B-PC-008-quit, cold, cycle, idle, screen: 605 s hands off, original starter/server PIDs still alive, clean exits and stopped in about 15 s, no forced terminate. **F-792-B6-residual resolved for healthy quit. F-792-B6-error** remains. Nested part after 800. |
| B7 | Proven | B-PC-008-ready/cleanup, B-NET-008-restore: same four prior registrations Stopped, no other app or data use, temporary rule and file absent. |
| B8 | Proven for current boundary | B-PC-008-link, missing and -row/-restored screenshots, contents, B-PC-007-shares. Correct Missing after refresh, independent grant, Restart remount. IMP-116 omission and refusal; IMP-121/125/126 New/Edit with engine fixture. **F-792-B3-display resolved.** No live New/Edit, nested access or Restart now/Later claims before 800 per DEC-022. |
| B9 | Proven | IMP-69, B-UI-failures (18/18) scripted failures unchanged. B-NET-008-start-failure.png shows real later failure; recovery defect under B5/B15. |
| B10 | Accepted Unverified Risk | B-NSIS Not Tested; keep production identity untouched, DEC-023(c) / FU-792-11. Test cleanup is not an uninstall test. |
| B11 | Proven | B-REUSE-008, IMP-116/121, B-CI-008-jobs and DEL-B-CI-r5.md plus unaffected B-MAC, B-SHELL, B-ENGINE, B-RFB, B-API and B-PEER. Additive live missing flag; ordinary creation unchanged. No migration or compatibility branch. |
| B12 | Proven | B-CI-008-copy: 144278210 bytes, no resources/server vs prior 276222637. B1; unchanged devkit path B-PC-stage Windows refusal, B-ENGINE and B-SDK Mac. |
| B13 | Proven by DEC-025 | B-PC-007-files native inside/outside, Files and identical drop hash, B-MOBILE-cold MSP-101-1 five agent reads; IMP-77 and B-UI. Paths unchanged; no packaged model login. |
| B14 | Proven by DEC-022 | B-CI-008-archive, B-PC-008-screen and both images: controlled real Chromium, marker 123792, server-owned listeners. B-PC-007-tools/isolation/screen cover permissions, no browser tools, 5900 refusal and memory by impact. Provider login Not Tested. |
| B15 | Not Proven | B-NET-008-start through restore: NAT, saved rule, warning and rollback work. **F-792-B15-bind** prevents successful setup. Once healthy, real Mac refusal and source address correct. Unchanged pairing, mDNS and test Linux paths retain B-NET-007-wifi/standin; IMP-49 and B-API on ways. Accepted Unverified Risk: Docker publishing/start, Tailscale, automount-on distro per DEC-024/025, FU-792-12 before stable. |

### Final confidence and result — API-REV-008

| Category | % | Basis and gap |
| --- | ---: | --- |
| Requirements and acceptance | 72 | Two prior defects cleared but first mirrored start, immediate reopen and error quit fail. |
| Boundary directness | 97 | Real matched archive, PC, interactive desktop, mounts and guest process inventory. Local release URL only. |
| Cross-boundary integration | 82 | Host and guest disagree on practical port availability. Need a successful transition with existing connections. |
| Environment and identity | 97 | Real WSL2, LAN, user-level task, exact ownership and verified rollback. Single PC and test profile. |
| Failure, lifecycle and recovery | 42 | Failed start persists across retries and leaves a desktop at quit. Healthy starts and share repair pass. |
| User surface | 86 | Missing help, recovery and browser work; offered Restart does not recover the bind failure. |
| Durable regressions | 87 | Redirected launcher, state, UI and timer tests discriminate. No protection yet against the real bind problem or the omitted stop on child exit. |

**Fail — 563/7 = 80.4%. Broader Required and executed.** Only the above accepted and future gates are excluded. Request focused failure-origin review, not delivery or successful-test review. Next Round: recheck the two failures first, including startup with prior connections and closing after child exit; use the approved corrected matched pair and same isolated conditions. Then confirm healthy stop, cold opening, listener ownership, active LAN access and rollback, and rerun affected data/desktop paths by impact.

## API-REV-009 • 2026-12-13 • Windows bind, release of desktop connections and stop after failed launch

Large / High reviewed, CRR-011 → SR-026/027 / ARCH-REV-009 → IR-011 5f2444b299 → CRR-012 110d5077873a03486ddc71da9f6c64a73399a9c6. No merge. Branch codex/autobyteus-792-windows-computer-engine. Prior API-REV-008 Fail 80.4%. Paths relative to evidence/.

### Cases — repository, API-REV-009

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-REUSE | git diff scope; IMP-132…143 headers and results | Pass | B-REUSE-009.log: IMP-132 red→133 41/41; 134 pre-health red, 135 unaffected 40 stand; 136 fixed ready observation, 138 global-fetch red→139 63/63 incl. loopback, stop and private discovery. IMP-137 baseline restored 140; 141/142 guards, 143 server pass. Not real OS or desktop proof. |
| B-CI | Inspect .github/workflows/release-server-docker.yml and WSL check-archive.sh on 110d507787 | Not Tested | Normal Docker-node runtime startup: Docker image build + create/cp/rm is not a launch. The real WSL archive job invokes the starter inside Docker, but with WSL configuration. No access to host or founder Docker. AC-B11 evidence decision requested; continue fresh supported paths. |
| B-ENGINE | 110d507787, cd autobyteus-server-ts/docker/starter; isolated HOME and TMPDIR; node --test --test-concurrency=1 tests/*.test.mjs | Pass | B-ENGINE-009-starter.log: 55/55, including exact bind, timeout, supervisor, update and rollback; real port and subprocess, fixture server packages, no Docker daemon. |

### Post-repository confidence — API-REV-009

Requirements 76%, directness 82%, integration 76%, environment 79%, lifecycle 73%, user surface 83%, durable coverage 95%. **564/7 = 80.6%; Broader Required.** Failed holds and closing client pools now have discriminating tests, but mocks and OS-local sockets do not prove NAT-to-mirrored reuse or post-failure guest lifetime. Fresh Mac/native, Linux, hosted package and Windows execution also needed. No ordinary Docker container boot implied.

### Cases — broader validation, API-REV-009

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-SHELL | tsc -p electron/tsconfig.json --outDir <temporary webRoot>/dist | Pass | B-SHELL-009-prep.log: Current safety boundary compiled for Playwright harness with no worktree build mutation; no runtime claim. |
| B-PC | ssh read-only PC preflight | Pass | B-PC-009-ready.log: Same logged-on user; C: 19717832704 D: 126674444288 free, no conflicting task, file or listener, prior four guests Stopped. Repeat at stage. |
| B-CI | gh api jobs and logs, Desktop 49147711947 Linux x64/ARM64 on 110d507787 | Pass | B-CI-009-linux.log: Both jobs success: clean ubuntu:24.04 AppImage runtime check and "Packaged server startup validation passed" (x64 line 2796, ARM64 line 2783). Native Linux runners; no Docker node. |
| B-CI | gh api run/jobs, Server Docker 49147715603 build_only on 110d507787 | Pass | B-CI-009-docker.log: Both architectures build; multi-arch index dry-run check passed; beta pointer and release upload skipped. Images pushed untagged by digest, as build_only does. Not a container start. |
| B-CI-009-archive | Desktop build_only 49147711947 at 110d507787: jobs 151187696600 (WSL archive) and 151187696574 (Windows x64) | Pass | B-CI-009-archive.log: both success; archive job lines 1535 (six programs), 1543 (Chromium opened the sign-in page, fixture listener closed), 1544-1550 (server PID 43 owns loopback 29700/39113/46071). Runner check, not Windows PC or shutdown proof |
| B-CI-009-download | gh api artifact zip download of windows-x64 (job 151187696574) and wsl-x64 (job 151187696600), run 49147711947; length and SHA-256 checks | Pass | B-CI-009-download.log: both ZIP digests match; manifest, part 1 e16b0165, part 2 e8eac474 and joined c8353ea5 (2433232558 bytes, unpackedBytes 5844115456) verified; same values as Delivery's receipt |
| B-CI-009-copy | unpack NSIS payload with 7za, fixture.cjs replaces only the archive URL in app.asar with the loopback fixture | Pass | B-CI-009-copy.log: NSIS SHA-512 matches latest.yml, resources/server absent, WslArchive code identical to round 008 (SHA-256 5960f52e), only change is URL http://127.0.0.1:42819/; test copy only, not the installed product |
| B-ART-009-starter-in-archive | tar listing and member extraction from the verified joined WSL archive (job 151187696600); SHA-256 against git show 110d507787 (DEC-026 first item) | Pass | B-ART-009-starter-in-archive.log: /opt/autobyteus/starter present with node-starter.mjs; 22 of 22 files (20 starter modules, autobyteus-wsl-start, supervisor-autobyteus-server.conf) identical to the source commit. This is the WSL archive made from the server image, not a Docker image pull |
| B-PC-009-stage | DEC-023 preflight, private D: root, scp of hash-checked files, Get-FileHash on the PC, tar -xf | Pass | B-PC-009-stage.log: all SHA-256 values match (archive parts e16b0165/e8eac474, manifest 144c72c4); clean profile on D:, launch contract 2, no resources/server; C: free 19.7 GB, D: free 123 GB |
| B-PC-009-start | LIMITED /it task, real packaged test app, first setup through the actual UI on D: (launch.ps1 and view.mjs watch) | Pass | B-PC-009-start.log: ready/done 129 s after app start (download to import 81 s of it, start 12.6 s); vhdx 6119489536 bytes on D:, C: used about 41 MB more; medium integrity, e2e profile |
| B-CI-009-jobs | gh api run and job states, Desktop 49147711947 and Server Docker 49147715603 on 110d507787 | Pass | B-CI-009-jobs.log: all desktop build jobs (both macOS, both Linux, Windows x64, WSL archive) and Server Docker succeeded, first attempt; signing and Release publication skipped (build_only) |
| B-MAC-009-build | gh api macos-arm64 artifact of run 49147711947 (fresh runner checkout, frozen lockfile, build:electron:mac --arm64), length/SHA-256 and latest-mac.yml SHA-512 checks, extracted only | Pass | B-MAC-009-fetch.log: job 151187696613 build and upload success on 110d507787; artifact 791275035 bytes sha256:edd8d39e verified; nested app zip SHA-512 matches; isolatedLaunchContract 2. Not installed |
| B-SHELL-009-launch | isolated e2e launch of the run 49147711947 Mac ARM64 app (env -i, scratch HOME, own data root and port 54380), node mac-launch.mjs | Pass | B-SHELL-009-launch.log: healthy, server child of the desktop; Phone Setup Off, network 200 with wslNetworking null, no WSL card; restart running after 2.4 s, old server gone, new child on same port; clean close, not forced, exit 0, no listeners, data root removed. Phone access enable and private network on Mac not exercised (optional; that path is unchanged) |
| B-NET-009-reopen | window close in mirrored mode with the paired Mac client polling, relaunch at once by the test task | Pass | B-NET-009-reopen.log: quit exit 0 in 4 s; app.out: stopping, server exit 0, desktop stopped, no forced stop; reopen ready 4.6 s after app start (11.4 s after close), no server-port-busy, client 200 again |
| B-NET-009-clean | window close in mirrored mode, watch wsl list until Stopped and vmmem gone, relaunch | Pass | B-NET-009-clean.log: distribution Stopped within 20 s, VM gone at 80 s; reopen ready 9.4 s after app start, no server-port-busy, marker RETAIN-792-009 kept, paired client 200 again |
| B-NET-009-restore | quit, restore-if-active.ps1 (exact rule and config, wsl --shutdown), reopen | Pass | B-NET-009-restore.log: rule count 0 and no .wslconfig; reopen ready 10 s after launch, wslinfo nat, node bound 127.0.0.1:42817 |
| B-NET-009-mirrored | Phone Setup NAT to mirrored: save setting plus test Hyper-V rule, Restart WSL and AutoByteus; status sampler, TCP watch, Mac curl | Pass | B-NET-009-mirrored.log: F-792-B15-bind resolved: healthy after 125 s (server-port-busy every 5 s until 119.5 s), 0.0.0.0:42817, Mac unpaired 403. Not at once: 3 renderer connections closed by the node left TIME_WAIT (F-792-B15-ws) |
| B-REPRO-009-electron-websocket | isolated Electron 42.11.16 probe: loopback server, renderer WebSocket, session.defaultSession.closeAllConnections() | Fail | B-REPRO-009-electron-websocket.log: idle HTTP socket closed by the client; open WebSocket stays open (readyState 1 after 4 s, server socket open). The design premise in DS-B12 part 1 is false for WebSockets |
| B-NET-009-repeat | exact repeat: NAT to mirrored via Phone Setup (bind 119.7 s), Phone access on, Mac paired, Settings restart with Windows bind watch | Fail | B-NET-009-repeat.log: same PortConflictError 13 s after click (2 of 2 first stops of a switched VM with a paired client); Windows refused 127.0.0.1 and 0.0.0.0:42817 for >70 s with no listener, free only after the WSL VM shut down |
| B-NET-009-fresh | fresh mirrored VM from app start (no switch), Mac paired and polling, settled session, Settings restart with bind watch | Pass | B-NET-009-fresh.log: port free 0.8 s after click, node bound again by 19:31:39, running; the failure does not occur on a fresh mirrored start |
| B-PC-009-failed-start-retry | guarded root watcher kills the test node as it starts (NAT), app launched by the test task, then Restart AutoByteus on the failed screen | Pass | B-PC-009-failed-start.log: failed screen (server exit 137 before health) with the desktop still running; retry running 8.4 s after the click |
| B-PC-009-failed-quit | CR-16 B: guarded watcher kills the test node before health; window closed from the failed screen; list-only checks | Pass | B-PC-009-failed-quit.log: failed screen (server exit 137 before health) with the desktop running; close: app exit 0 in 3 s, --stop sent ('Ending remaining vncuser processes' 19:36:09.682), no forced stop line, distro Stopped 16-18 s after exit, VM gone 77 s. F-792-B6-error resolved |
| B-PC-009-post-health | healthy app; SIGKILL only the test node (3 times); failed screen; Restart AutoByteus twice; close from the failed screen | Pass | B-PC-009-post-health.log: each post-health kill: status error 'Server process exited with code 137' and failed screen; both retries running again; close: app exit 0 in 3 s, --stop sent 19:40:31.219, no forced stop line, distro Stopped about 16 s after exit, VM gone 76 s |
| B-PC-009-idle | healthy NAT app left alone about 630 s (no input, no CDP); process ids compared; window closed | Pass | B-PC-009-idle.log: same starter 6, server 42, supervisord 32 and Xvnc 50 alive 630 s after ready, healthy; close: app exit 0 in 4 s, server exit 0, desktop stop without force, distro Stopped about 16 s after exit, VM gone 76 s |
| B-ENGINE-009-docker-node | DEC-026 item 2: as vncuser in the test Linux, /bin/bash -lc 'exec node /opt/autobyteus/starter/starter.mjs' under env -i, throwaway data folder with the three-line .env entrypoint.sh writes, loopback 42820 | Pass | B-ENGINE-009-docker-node.log: Docker limit 30000 ms, no WSL variable, no flag; built-in 1.5.16 health 200 as child of the starter; SIGTERM: server and starter exit 0, port released, folder removed. Two first boots failed on the fixture only (no .env). Not a container: supervisor runs it as root there, and entrypoint.sh itself was not run |
| B-NET-009-noclient | NAT to mirrored via Phone Setup, Phone access off, no other device; about 45 s after healthy: Settings restart with Windows bind watch, then Restart AutoByteus | Fail | B-NET-009-noclient.log: switch bound after about 2 min; restart: PortConflictError 13 s after the click, Windows refused 127.0.0.1 and 0.0.0.0:42817 for >70 s; retry 65 s after the failure ran. No connected device is needed (F-792-B5-restart, 3 of 3 first stops of a switched VM) |
| B-PC-009-restart-nat | NAT, healthy app: Settings -> Server Status & Logs -> Restart Server; close | Pass | B-PC-009-restart-nat.log: restarting then running 7 s after the click, no server-port-busy, server exit 0; close: distro Stopped about 16 s after exit. A second click was not made (the Settings view had reset; no result) |
| B-REPRO-009-wsl-port-hold | mirrored test Linux, app down: (1) listen + failed second listen; (2) 50 EADDRINUSE retries while a Windows listener held the port, then listen and close; Windows bind checks | Pass | B-REPRO-009-wsl-port-hold.log: diagnostic, not reproduced: ports were refused right after use but free by 78 s and at 167 s, with and without failed binds. Simple failed-bind leak ruled out under these conditions |
| B-REPRO-009-guest-bind | reproduce F-792-B5-restart with the VM held, then: Windows bind and connect; a Linux listener on 0.0.0.0:42817; Windows connect to 127.0.0.1:42817 | Pass | B-REPRO-009-guest-bind.log: diagnostic: restart refused again (PortConflictError); Windows bind EADDRINUSE with nothing listening, yet the Linux listen succeeded and Windows got its reply on 127.0.0.1. The desktop pre-launch check alone stops the restart |
| B-ART-009-cleanup | PC: identity, task and port checks, then wsl --unregister the test distribution, delete the exact task and test folder | Pass | B-ART-009-cleanup.log: folder, task, rule and config absent; Ubuntu, autobyteus-proto, autobyteus-test and docker-desktop Stopped; D: space returned |
| B-ART-009-checks | git diff --cached --check; python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py | Pass | B-ART-009-checks.log: all exit 0 |

### Findings and reproduction — API-REV-009

**F-792-B5-restart — AC-B5 ("Restart" restarts only it), UC-B3/B12, DS-B5/B12. Fail. Preliminary Design Impact; recommended owner Solution Designer.** New; the user sees it.

1. Matched pair of 110d507787, started in NAT. Nodes → Phone Setup, save the mirrored setting and the port rule, "Restart WSL and AutoByteus". The node is healthy after about 2 minutes.
2. Settings → Server Settings → Advanced → Server Status & Logs → Restart Server.
3. Expected: the server restarts and answers. Observed: the old server exits 0, then 11–16 s after the click the window shows "AutoByteus isn’t responding" with "Backend port 42817 is in use". The starter is never launched. **5 of 5** first restarts after the switch (19:08, 19:25, 19:59, 20:09, 20:27). No other device is needed (B-NET-009-noclient).
4. "Restart AutoByteus" pressed 64–95 s after the failure worked (3 of 3); in the repeat the WSL VM was seen shut down first.
5. With the VM kept running (B-NET-009-held: a sleep in the test Linux), Windows refused 127.0.0.1 and 0.0.0.0:42817 for the whole 8 minutes observed, with no excluded port range and, at 20:12, 20:14 and 20:17, no TCP entry on either side; "Restart AutoByteus" failed again; the port was free once the VM had shut down. Inference, not run: Docker Desktop or any other running distribution keeps the same VM up, so on such a PC the node stays on this screen until WSL is shut down or Windows restarts. Reopening the app could not be exercised (the e2e profile refuses to launch on a busy port); a normal start runs the same check.
6. In that state a Linux listener on 0.0.0.0:42817 started and Windows got its reply on 127.0.0.1 (B-REPRO-009-guest-bind, a probe listener, not the server). The desktop's own Windows-side bind check is what stops the restart.

Not seen: Restart Server in NAT (B-PC-009-restart-nat, running after 7 s), later restarts in a VM booted afresh in mirrored mode, or after a fresh mirrored start (B-NET-009-fresh). The failing VMs share one thing: the switch, during which the starter retried a busy port for about 2 minutes. A failed bind, or 50 retries, on spare ports did not reproduce the lasting refusal (B-REPRO-009-wsl-port-hold), so the cause is **not established**.

Code path: `BaseServerManager.startAttempt` → `waitForPortToBeFree` (5 s on win32) → `waitForBackendPort` (electron/server/backendPortAvailability.ts), which predates this ticket (f34ad8749f) and which `WindowsServerManager` does not override. DS-B12 releases the desktop's connections and puts the longer wait in the starter only. The CR-15 review note ("Electron's host-side preflight cannot see this… separate namespace in mirrored mode") does not hold on this PC. Question for the design: what, if anything, the desktop should check on Windows before starting this node.

Evidence: B-NET-009-phone.log, -repeat.log, -noclient.log, -held.log (summary at end), -restart-failed.png, -fresh.log, B-REPRO-009-guest-bind.log.

**F-792-B15-ws — AC-B15, DS-B12 part 1. Fail (design premise). Preliminary Design Impact; Solution Designer.** The switch still completes.
Electron 42.11.16 `session.defaultSession.closeAllConnections()` closes idle HTTP sockets and leaves an open renderer WebSocket open (B-REPRO-009-electron-websocket). On the PC the node closed three renderer connections itself and their ports stayed in TIME_WAIT (seen in the repeat); every NAT → mirrored restart took about 2 minutes to bind (119–120 s, 5 of 5) instead of succeeding at once. The starter's 150 s wait covers it, with about 30 s to spare. The repository test mocks `closeAllConnections`.
Also: DS-B12 says the window shows the starting screen "and its slow-start notice" during the wait. It showed only "Restarting WSL and AutoByteus…" for the whole wait (B-NET-009-mirrored.log, samples 19:02:09 → 19:04:14); `WindowsSetup.vue` does not render `serverStore.connectionMessage`.

**Resolved from API-REV-008.** F-792-B15-bind: the switch now reaches a healthy node. F-792-B6-error: closing after a failed start, and after the server dies on a healthy app, stops the Linux without a forced stop (B-PC-009-failed-quit, -post-health).

### Execution conditions, coverage and cleanup — API-REV-009

- macOS arm64 and a Windows 11 Home x64 PC (10.0.22631.6199), WSL 2.6.3.0, kernel 6.6.87.2-1. Unpacked e2e test copy under D:\autobyteus-test\api792r9, limited task ab-api792r9 in the logged-on session, distribution AutoByteus-E2E-5338212bb0dad3229e5b. The release archive URL alone was replaced by a loopback fixture (DEC-022). No installer, keys, provider account, PC reboot, personal app, host or founder Docker.
- Made by the test, not by real use: a guarded root watcher that kills the test node (CR-16 cases); a root sleep that keeps the VM up (held and guest-bind cases); the test launcher's port precheck switched off for one launch; the two probes.
- The mirrored setting and rule ab-api792r9-42817 were added for the AC-B15 checks and removed after each series. Final state: no `.wslconfig`, no rule.
- Cleanup (B-ART-009-cleanup): test distribution unregistered, task and test folder deleted; the four original distributions Stopped; C: 19.5 GB free. Mac: pairing client stopped, Mac test app data removed, scratch removed.
- No durable test added, updated or removed. What the desktop should check on Windows is a design decision, and the failure needs real mirrored WSL. The six earlier API/E2E test changes still await proportional review after a Pass.

### Acceptance-Criteria Proof — API-REV-009 (Part B)

| AC | Status | Cases and evidence, limits |
| --- | --- | --- |
| B1 | Proven under DEC-022 | B-CI-009-download/copy, B-PC-009-stage/start: setup ready 129 s after app start on D:; disk 6,119,489,536 B; C: about 41 MB more used. Real release URL at beta. |
| B2 | Accepted Unverified Risk | WSL already on; DEC-023(c), FU-792-11 before stable. |
| B3 | Proven, reused | B-PC-008-link/missing/contents, B-PC-007-isolation/shares; IR-011 changes no mount code (B-REUSE-009). |
| B4 | Proven, reused | IMP-69 / B-UI-failures; B-PC-009-start chose D:. |
| B5 | **Fail** | Reopen 4.6 s and 9.4 s with the marker kept (B-NET-009-reopen, -clean); Restart Server in NAT 7 s (B-PC-009-restart-nat). **F-792-B5-restart** after the mirrored switch. Update to a new version at beta (DEC-022); other computers after 800. |
| B6 | Proven | B-PC-009-idle (630 s, same processes, Stopped after quit), -failed-quit, -post-health, B-NET-009-clean. Nested part after 800. |
| B7 | Proven | B-PC-009-ready, B-ART-009-cleanup: four original distributions Stopped before and after. |
| B8 | Proven, reused | B-PC-008-link/missing/contents, B-PC-007-shares; unchanged. |
| B9 | Proven, reused | IMP-69, B-UI-failures; the real failed screen and retry in B-PC-009-failed-start and -post-health. Retry does not recover F-792-B5-restart while the VM stays up. |
| B10 | Accepted Unverified Risk | DEC-023(c), FU-792-11. |
| B11 | Proven | B-REUSE-009, B-CI-009-linux/jobs/docker, B-MAC-009-build, B-SHELL-009-launch, B-ENGINE-009-starter, B-ART-009-starter-in-archive, B-ENGINE-009-docker-node. `entrypoint.sh` in a real container Not Tested, accepted by DEC-026. |
| B12 | Proven | B-CI-009-copy: no resources/server, installer 144,277,719 B; devkit path unchanged, reused. |
| B13 | Proven by DEC-025, reused | B-PC-007-files, B-MOBILE-cold, IMP-77, B-UI. |
| B14 | Proven by DEC-022 | B-CI-009-archive; B-PC-008-screen reused. |
| B15 | Proven, with a slow switch | Setting saved → restart → healthy (B-NET-009-mirrored, -noclient, -held); unpaired Mac 403 (-mirrored), paired client 200 (-reopen, -clean); back to NAT (B-NET-009-restore). F-792-B15-ws. Accepted: Docker publishing, Tailscale, automount-on distribution (DEC-024/025, FU-792-12). |

### Final confidence and result — API-REV-009

| Category | % | Basis and gap |
| --- | ---: | --- |
| Requirements and acceptance | 75 | Both earlier failures resolved; AC-B5 Restart fails after the mirrored switch. |
| Boundary directness | 97 | Real matched build, real PC and WSL2. Release URL is a local fixture. |
| Cross-boundary integration | 85 | Windows/Linux port behaviour observed directly; its cause is not established. A repository mock hid the WebSocket case. |
| Environment and identity | 95 | Real user-level session, LAN and exact ownership. One PC and WSL version; the e2e profile adds a launch guard production lacks. |
| Failure, lifecycle and recovery | 55 | Failed start, quit and post-health exit pass. Restart after the switch fails 5 of 5, and retry cannot recover while the VM stays up. |
| User surface | 78 | Failed screen offers a button that does not work in that state; no slow-start notice. |
| Durable regressions | 85 | Starter and desktop tests discriminate; none covers the Windows pre-launch check for this node or open WebSockets. |

**Fail — 570/7 = 81.4%. Broader validation Required and executed.** Focused failure-origin review requested for F-792-B5-restart and F-792-B15-ws. Next round: recheck F-792-B5-restart first (switch, Restart Server with the VM kept up, immediate retry), then the switch time, then the affected paths.

## API-REV-010 • 2026-12-14 • IR-012/IR-013, Windows port check and waiting note

Large / High reviewed: CRR-013 → SR-029/030 / ARCH-REV-011 → IR-012 → CRR-014 → IR-013 → CRR-015 ab74281aebd4dc53683c52a84272fba3e3a69165. Branch codex/autobyteus-792-windows-computer-engine, no base merge. Prior API-REV-009 Fail 81.4%. Paths relative to evidence/.

### Cases — repository, API-REV-010

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-ENGINE-010-starter | docker/starter, env -i scratch HOME: node --test --test-concurrency=1 tests/*.test.mjs | Pass | B-ENGINE-010-starter.log: 55/55, includes the 300 s WSL bound and Docker 30 s |
| B-ENGINE-010-electron | autobyteus-web, env -i scratch HOME: pnpm test:electron --run --maxWorkers=1 | Pass | B-ENGINE-010-electron.log: 77 files, 688/688, includes the Mac/Linux port checks and the Windows manager port cases |
| B-API-010 | env -i: server build; vitest run of node-desktop-routes, phone-access-running-routes and private-network-two-server E2E (the last also with RUN_AGY_FAILURE_E2E=1 and the scripted agy-failure CLI) | Pass | B-API-010.log: 10/10, 5/5 and 10/10 (PN-08 and PN-10 ran in the gated run); earlier API/E2E test changes hold on this commit |
| B-UI-010 | env -i: pnpm -C autobyteus-web test:nuxt nativeFolderConsumers, ExtensionsManager and WindowsSetup specs --run --maxWorkers=1 | Pass | B-UI-010.log: 3 files, 49/49 |
| B-REUSE-010 | implementation checks on the reviewed source: IMP-171 (web specs 45/45), IMP-173 and IMP-161 (type gates) | Pass | Reused: no later change to the code they run (git diff from their commits). Component specs only; not the Windows app |

### Post-repository confidence — API-REV-010

Requirements 70%, directness 72%, integration 65%, environment 70%, lifecycle 70%, user surface 65%, durable coverage 92%. **504/7 = 72.0%; Broader Required.** The repository tests replace `netstat`, `tasklist`, the sessions and WSL. Both API-REV-009 failures came from how real Windows and WSL2 hold the port, which only the PC can show.

### Cases — broader validation, API-REV-010

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-CI-010 | gh api/run view: Desktop 49205296751 and Server Docker 49205299916 (build_only) at ab74281aeb; Windows and WSL artifacts downloaded and digest-checked | Pass | B-CI-010-download.log, B-CI-010-linux.log: ZIP, part and joined SHA-256 match; Linux x64/ARM64 AppImage and packaged-server startup; archive check shows only the server node listening; build_only publishes nothing. Delivery receipt DEL-B-CI-r7.md agrees |
| B-MAC-010 | macos-arm64 from run 49205296751: job steps, artifact size and SHA-256, nested ZIP SHA-512 via latest-mac.yml, isolatedLaunchContract | Pass | B-MAC-010-fetch.log: built from a fresh checkout at the reviewed commit; digests match; extracted only |
| B-ART-010 | compare the starter, root script and supervisor file in the WSL archive with the commit; inspect the packaged app; apply the two test edits to the copy | Pass | B-ART-010-starter-in-archive.log 22/22 equal, 300 s WSL / 30 s Docker bound shipped; B-ART-010-content.log new check and both notes packaged; B-ART-010-copy.log installer 144,276,342 B, no resources/server, edits listed with original hashes |
| B-PC-010-ready | ssh read-only check | Pass | B-PC-010-ready.log: logged-on user, C: 19.6 GB, D: 126.7 GB free, no leftover root, task, rule, setting or listener; four distributions Stopped |
| B-REPRO-010-netstat-parser | real netstat -ano (TCP, TCPv6) and tasklist CSV of the test PC with a test listener on 42817, fed to windowsPortHolder.ts | Pass | B-REPRO-010-netstat-parser.log: IPv4 and IPv6 listener found (CRLF output), named node.exe; the no-match sentence gives a pid without a name; another port finds nothing |
| B-PC-010-first-holder | first install with a Windows program on 0.0.0.0:42817 (e2e launch guard and launcher precheck skipped, test-only), then Try again | Pass | B-PC-010-first-holder.log: refused at Start with 'Backend port 42817 is already in use' and port-holder-792.exe (PID 14256); log 'Windows listeners on port 42817' 246 ms after the start began; after the program stopped, Try again reached ready in 13 s. Screen: B-PC-010-first-holder.png; holder run: B-PC-010-holder-program.log |
| B-PC-010-relay | NAT, node running: list Windows listeners on 42817, then Settings restart (Restart Server) | Pass | B-PC-010-relay.log: wslrelay.exe listens on 127.0.0.1:42817 while the node runs; Restart Server reached running in 6 s (the relay had gone by the check: 'Windows listeners on port 42817: nothing'). The check with a relay present is in B-NET-010-slow-note. |
| B-PC-010-later-holder | set-up node, app quit; Windows program on 0.0.0.0:42817; open the app (test guards skipped); Restart AutoByteus with the program, then without | Pass | B-PC-010-later-holder.log: refused 0.2 s after start with port-holder-792.exe (PID 11216) on the 'AutoByteus isn't responding' screen (B-PC-010-later-holder.png); Restart AutoByteus refused again in 0.1 s; after the program stopped, running in 7 s. Holder run: B-PC-010-holder-program.log |
| B-NET-010-slow-note | NAT, app quit; root Linux listener on 127.0.0.1:42817 in the test guest, so only wslrelay.exe holds it on Windows; open the app (test guards skipped); listener stopped after 170 s | Pass | B-NET-010-slow-note.log: relay not counted ('Windows listeners on port 42817: nothing' with wslrelay pid listening); starter server-port-busy from remainingMs 299992; 'Still starting. This can take a few minutes.' at 101 s (B-NET-010-slow-note.png); running 174 s after launch, past the old 150 s bound |
| B-NET-010-switch | NAT node running; save mirrored networking and the Hyper-V firewall rule (DEC-023); Phone Setup, Restart WSL and AutoByteus, confirm | Pass | B-NET-010-switch.log: 'Restarting WSL and AutoByteus… / This can take about two minutes.' from the first second (B-NET-010-switch-note.png); starter waited 114 s for the port (server-port-busy from remainingMs 299990) and the app was running 126 s after the confirm; Windows lists no listener on 42817 in mirrored mode; health 200 from the Mac over the LAN |
| B-REPRO-010-reuseport | in the test guest during the mirrored wait after the switch: bind 0.0.0.0:42817 plain and with SO_REUSEPORT (Node 22.23.5 reusePort), six times over 20 s; control on free port 42830 | Pass | B-REPRO-010-reuseport.log: probe answered: both EADDRINUSE with no Linux socket on the port, while the control shares a free port with reusePort. SO_REUSEPORT does not shorten the wait (not a product failure) |
| B-NET-010-restart | mirrored after the switch, a root sleep holding the WSL VM up; Settings Restart Server twice in a row (recheck of F-792-B5-restart) | Pass | B-NET-010-restart.log: running in 12 s and 7 s, and in 14 s once more with nothing extra holding the VM; each check read 'Windows listeners on port 42817: nothing' and the node bound at once (no server-port-busy). Last round 5 of 5 ended at 'port in use' |
| B-NET-010-start-failure | mirrored, VM held; kill only the newly started test node (SIGKILL) before health during Settings Restart Server; then Restart AutoByteus on the failed screen | Pass | B-NET-010-start-failure.log: screen and status show the node's own failure 'Server process exited before health was available (code 137)', no port-conflict block ('Windows listeners on port 42817: nothing'); Restart AutoByteus with the VM held reached running in 7 s (B-NET-010-start-failure.png) |
| B-NET-010-reopen | mirrored, VM held; close the window, open again at once (test guards skipped) | Pass | B-NET-010-reopen.log: starting then running 5 s after launch; 'Windows listeners on port 42817: nothing' and server-started 0.4 s later |
| B-NET-010-mirrored-holder | mirrored: app quit and WSL shut down, port-holder-792.exe takes 0.0.0.0:42817, app opened; then holder stopped and Restart AutoByteus | Pass | B-NET-010-mirrored-holder.log: refused 0.2 s after start by name (PID 1896); after release the check read nothing, the node waited 106 s for the port (inside 300 s) and the app is running. While the VM was held up, Windows gave the program no bind for 171 s, so the conflict arises when the program has the port first. The log notes an application restart on the test Mac that cut the watch; the state was read afterwards |
| B-NET-010-restore | quit; remove the test firewall rule and the exact .wslconfig; wsl --shutdown; open again (NAT, no test guard skipped); quit | Pass | B-NET-010-restore.log: config absent, rule count 0; NAT again, running 10 s after launch, only WSL's relay on 42817 |
| B-NET-010-clean | second setup: first install, switch to mirrored (126 s, note shown), quit, wait 74 s until the test Linux and the WSL VM are down, open again (no test guard skipped) | Pass | B-NET-010-clean.log: starting then running about 10 s after launch; 'Windows listeners on port 42817: nothing', node started 3 s later with no port wait; guest listens on 0.0.0.0:42817, networking mirrored |
| B-SHELL-010 | packaged Mac app, isolated e2e profile: launch, Phone Setup, Settings restart, then another program takes the port during a restart, release, Restart Server, quit | Pass | B-SHELL-010-launch.log: running/health 200; no wsl card, wslNetworking null; conflict screen names node (PID) with the shared guidance and recovers (B-SHELL-010-port-conflict.png); clean quit, nothing left. Attempts 1-2 stopped on a test-harness click and are kept as -attempt logs |
| B-ART-010-cleanup | after each of the two setups: unregister the test Linux, delete the exact task and test folder, confirm settings and other distributions | Pass | B-ART-010-cleanup.log (both), B-PC-010-launches.log (first setup: 6 launches, all exit 0): no task, root, rule or .wslconfig; four original distributions Stopped |

### Findings and reproduction — API-REV-010

No failing case.

Prior failures, rechecked first:

- **F-792-B5-restart — resolved.** Mirrored mode after the switch: Restart Server reached running 3 times in 3 (12 s, 7 s with the VM held up; 14 s without anything extra), each with `Windows listeners on port 42817: nothing` and no port wait; Restart AutoByteus 7 s; quick reopen 5 s; clean reopen about 10 s (B-NET-010-restart, -start-failure, -reopen, -clean). API-REV-009: 5 failures in 5.
- **F-792-B15-ws — resolved as CR-18 / DS-B12 decided.** The switch still waits for Windows to release the port (first setup: 114 s at the starter, 126 s on screen; second setup: 126 s on screen), now inside a 300 s bound with "This can take about two minutes." from the first second. Any other slow start shows "Still starting. This can take a few minutes." (seen at 101 s).

Observations, not failures:

- **O-1 (Low, wording).** The shared owner block on the two Windows screens begins "Restart Server controls only this app's managed backend…". Those screens offer "Try again" (first start) and "Restart AutoByteus" (later opening), not "Restart Server" (B-PC-010-first-holder.png, B-PC-010-later-holder.png). The design reuses the existing block; the guidance itself (stop the other program, retry) is right. For review to judge.
- **O-2.** In mirrored mode, after a Windows program that held 42817 stops, the next start waited 106 s for the port (B-NET-010-mirrored-holder). Inside the bound, niche, and covered by the slow-start note's mechanism; the screen during this particular wait was not captured.
- **O-3.** In mirrored mode with the WSL VM up, a Windows program could not bind 42817 for 171 s. The refusal therefore arises there when the program took the port first.
- **O-4.** `SO_REUSEPORT` does not get around the wait (B-REPRO-010-reuseport).

### Execution conditions, coverage and cleanup — API-REV-010

- macOS arm64 and a Windows 11 Home x64 PC (10.0.22631.6199), WSL 2.6.3.0, kernel 6.6.87.2, test Linux Node 22.23.5. Unpacked e2e test copy under D:\autobyteus-test\api792r10, limited task ab-api792r10 in the logged-on session, distribution AutoByteus-E2E-876a0cd48c17237bba45, matched artifacts of run 49205296751. No installer, keys, provider account, PC reboot, personal app, host or founder Docker.
- Test-only changes to the copy, both in B-ART-010-copy.log: (1) the release archive URL points at a loopback fixture (DEC-022); (2) the e2e-profile-only launch guard, which production does not have, is skipped only while a flag file exists. The flag, with the launcher's own port precheck, was on for B-PC-010-first-holder, -later-holder, B-NET-010-slow-note, -reopen and -mirrored-holder. All other launches ran with both active.
- Made by the test, not by real use: a renamed copy of node.exe as the Windows program; a root Linux listener in the test Linux (slow start and relay case); a root watcher that kills the new test node before health; a root sleep that holds the VM up; the reuse-port probe.
- The mirrored setting and rule ab-api792r10-42817 were added twice (two setups) and removed each time. The second setup exists because the design lists a mirrored reopen from clean, which the first series had not run. Final state: no `.wslconfig`, no rule, test folder and task deleted, the four original distributions Stopped.
- Mac: the shell run removed its own test data; the scratch folder with the downloads and the Mac app was deleted after evidence was committed. The Mac's installed app and its data were not touched.
- The agent application restarted on the test Mac at 04:10 UTC and cut off the watch in B-NET-010-mirrored-holder after its last click; the outcome was read from the app and its log afterwards. Two earlier B-SHELL-010 attempts stopped on a test-harness click and are kept as -attempt logs.
- Not exercised on the PC: a failed or timed-out `netstat` read and a non-English Windows (unit tests only); Docker Desktop, Tailscale, automount-on distribution (accepted, DEC-024/025).
- Durable coverage: none added, updated or removed this round. Proportional test-code review is requested for the six earlier API/E2E changes, which pass on this commit (B-API-010, B-UI-010):
  - `autobyteus-server-ts/tests/e2e/node-desktop/node-desktop-routes.e2e.test.ts` (24b90c1b32)
  - `autobyteus-server-ts/tests/e2e/remote-access/phone-access-running-routes.e2e.test.ts` (5c6eef640a)
  - `autobyteus-server-ts/tests/e2e/private-network/private-network-two-server.e2e.test.ts` (f8e930896d)
  - `autobyteus-web/components/folderPicker/__tests__/nativeFolderConsumers.spec.ts` (12597c6080, f9bd1af8f1)
  - `autobyteus-web/components/settings/__tests__/ExtensionsManager.spec.ts` (12597c6080, f9bd1af8f1, later IR-008 edits)
  - `autobyteus-web/components/windowsSetup/__tests__/WindowsSetup.spec.ts` (1d47f58ce8; later IR-012 cases are the implementation's)

### Acceptance-Criteria Proof — API-REV-010 (Part B)

| AC | Status | Cases and evidence, limits |
| --- | --- | --- |
| B1 | Proven under DEC-022 | B-PC-010-first-holder, B-NET-010-clean: first install to ready on D: (2 min 12 s after launch in the second setup). Real release URL at beta. |
| B2 | Accepted Unverified Risk | WSL already on; DEC-023(c), FU-792-11 before stable. |
| B3 | Proven, reused | API-REV-009 row (B-PC-008-link/missing/contents, B-PC-007-isolation/shares); no mount code changed since (B-REUSE-010 scope). |
| B4 | Proven | B-PC-010-first-holder: the app chose D:; the rest reused (IMP-69, B-UI-failures). |
| B5 | Proven | Reopen 5 s and about 10 s mirrored (B-NET-010-reopen, -clean), 10 s NAT (-restore); Restart Server 6 s NAT (B-PC-010-relay), 7–14 s mirrored (B-NET-010-restart). The one-time WSL restart of the switch takes about 2 min, decided by CR-18. Update to a new version at beta (DEC-022); other computers after 800. |
| B6 | Proven | Every quit of the test app exited 0 (B-PC-010-launches and the second setup); the test Linux and VM stopped 74 s after quit (B-NET-010-clean). Idle and failed-quit reused (B-PC-009-idle, -failed-quit). Nested part after 800. |
| B7 | Proven | B-PC-010-ready, B-ART-010-cleanup: four original distributions Stopped before and after. |
| B8 | Proven, reused | B-PC-008-link/missing/contents, B-PC-007-shares; unchanged. |
| B9 | Proven | B-PC-010-first-holder (Try again), -later-holder and B-NET-010-start-failure (Restart AutoByteus) on real failed screens; IMP-69, B-UI-failures reused. |
| B10 | Accepted Unverified Risk | DEC-023(c), FU-792-11. |
| B11 | Proven | B-ENGINE-010-starter 55/55, B-ENGINE-010-electron 688/688, B-CI-010, B-MAC-010, B-SHELL-010, B-ART-010; B-ENGINE-009-docker-node reused (the only starter change is the WSL-only bound). `entrypoint.sh` in a real container Not Tested, accepted by DEC-026. |
| B12 | Proven | B-ART-010: no resources/server, installer 144,276,342 B; devkit path unchanged, reused. |
| B13 | Proven by DEC-025, reused | B-PC-007-files, B-MOBILE-cold, IMP-77, B-UI. |
| B14 | Proven by DEC-022 | B-CI-010 archive check; B-PC-008-screen reused. |
| B15 | Proven | Setting saved → restart → running with the note; unpaired Mac 403 over the LAN (B-NET-010-switch); back to NAT (B-NET-010-restore). Paired client 200 reused (B-NET-009-reopen, -clean; remote-access code unchanged). Accepted: Docker publishing, Tailscale, automount-on distribution (DEC-024/025, FU-792-12). |

### Final confidence and result — API-REV-010

| Category | % | Basis and gap |
| --- | ---: | --- |
| Requirements and acceptance | 96 | Every requested PC behaviour observed and both failures resolved; B2 and B10 accepted untested; B3, B8, B13 reused from unchanged code. |
| Boundary directness | 97 | Real matched build, real PC, real netstat/tasklist, WSL2 and relay. Two disclosed test edits. |
| Cross-boundary integration | 95 | NAT and mirrored, both directions of the port conflict, LAN from the Mac. Release URL is a local fixture; no Docker Desktop coexistence. |
| Environment and identity | 95 | Real user-level session and exact ownership. One PC, one WSL version, English Windows. |
| Failure, lifecycle and recovery | 95 | Refusals, failed start, retries, reopen variants, VM held and down. A failed netstat read is proven by unit test only. |
| User surface | 95 | Screens read and captured on Windows and Mac; one wording observation (O-1). |
| Durable regressions | 95 | Parser, manager port check and note specs discriminate and pass in the 688 and web runs; real Windows/WSL port behaviour stays a PC check. |

**Pass — 668/7 = 95.4%; no category below 90%. Broader validation Required and executed.** Next: proportional test-code review of the six API/E2E test changes above.

## API-REV-011 • 2026-12-14 • IR-014 (O-1 port guidance) and the base merge, after CRR-017

Large / High reviewed: CRR-016 → IR-014 → CRR-017 (7def4fb3e076423f508339ddf4027e77e07a75ec; last source commit 01057df23e). Base merge 17e97c25ce (base 2102e534b9). Prior API-REV-010 Pass 95.4%. This round covers where the two sides of the merge meet and the new guidance line on the two Windows screens. Paths relative to evidence/.

### Cases — repository, API-REV-011

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-PNET-011 | env -i, fresh HOME: server build, then vitest run of the private-network two-server E2E with RUN_AGY_FAILURE_E2E=1 and the scripted agy-failure CLI, at c71112f874 (docs only after 01057df23e) | Pass | B-PNET-011.log: 10/10; PN-08 and PN-10 ran (implementation's IMP-186 run had them skipped) with the merged external-runtime history writer |
| B-REUSE-011 | implementation checks on the merged source: IMP-184 (whole web), IMP-185 (whole Electron), IMP-186 (node-access, remote-access, node-desktop routes and E2E), IMP-188 (fresh-start build), IMP-177…180/187 (type gates, catalog, cycles) | Pass | Reused: the source they ran is the source validated here. Web 7236 passed / 3 skipped; Electron 688; devkit 117. Starter 55/55 (B-ENGINE-010-starter) reused: nothing under docker/ changed |

### Post-repository confidence — API-REV-011

Requirements 88%, directness 85%, integration 85%, environment 88%, lifecycle 92%, user surface 80%, durable coverage 96%. **614/7 = 87.7%; Broader Required.** The repository runs do not show that the release jobs pass on the merged tree (last passed before the merge), that the shipped Windows renderer carries the new line, or that the merged Mac app still launches and recovers.

### Cases — broader validation, API-REV-011

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-CI-011 | gh api/run view: Desktop 49225904656 and Server Docker 49225908790 (build_only) at 7def4fb3e0; Windows, WSL and macOS ARM64 artifacts downloaded and digest-checked | Pass | B-CI-011-jobs.log, -download.log: every build job success, signing and release publication skipped; Linux x64/ARM64 AppImage in a clean Ubuntu image and packaged-server startup validation passed; WSL check lists the six desktop programs and "Chromium opened the sign-in page", only the server node listening; macOS signing policy checks passed; ZIP, part and joined SHA-256 match. Delivery receipt DEL-B-CI-r8.md agrees |
| B-ART-011 | compare the starter, root script and supervisor file inside the CI WSL archive with the commit; search the packaged server for the merged history writer; inspect the Windows installer | Pass | B-ART-011-archive.log: 22/22 files equal; memory writer uses createRawTraceId (2) and no randomUUID; installer 144,280,580 B with no resources/server |
| B-UI-011 | the renderer from the CI Windows installer (app.asar dist/renderer) in headless Chrome on this Mac, desktop bridge replaced by a stub that reports a port held by another program; en and zh-CN; harness B-UI-011-harness.mjs | Pass | B-UI-011.log, B-UI-011-{first,card}-{en,zh-CN}.png: 6/6. First start names "Try again" / "重试", the refusal card names "Restart AutoByteus" / "重启 AutoByteus"; each named button exists once; the holder is named; no page error. Control B-UI-011-mac-{en,zh-CN}.png: the Mac screen keeps "Restart Server" and shows no Windows overlay. Red update toasts in the screenshots come from the stub. Two earlier attempts stopped on harness errors (-attempt logs) |
| B-SHELL-011 | CI macOS ARM64 app of run 49225904656 (nested ZIP SHA-512 via latest-mac.yml, extracted, not installed), isolated e2e profile, scratch HOME: launch, Phone Setup, Settings restart, another program takes the port during a restart, release, Restart Server, quit (B-SHELL-011-mac-launch.mjs) | Pass | B-SHELL-011-launch.log: running/health 200 three times; no wsl card, wslNetworking null; the conflict screen names node (PID 24795) with "Restart Server controls only this app’s managed backend…" (B-SHELL-011-port-conflict.png); running again after release; closed complete, exit 0, no listener or child left. B-SHELL-011-prep.log: isolatedLaunchContract 2 |

### Findings and reproduction — API-REV-011

No failing case.

- **O-1 from API-REV-010 — resolved.** Each Windows screen now names its own button (B-UI-011); Mac and Linux wording is unchanged.
- Server Docker build_only pushes each architecture image to the registry by digest, without a tag, checks a dry-run index, and moves no tag and uploads nothing to a release. `RELEASE.md` describes build-only this way; not a finding.

### Execution conditions, coverage and cleanup — API-REV-011

- macOS arm64; CI artifacts of run 49225904656 (version 1.5.17-beta.1), ZIP, part and joined digests checked before use. No installer run, no signing, no tag, no publication, no provider key, no Docker on this Mac, no user app or data touched.
- **The Windows PC was not used.** DEC-029/030 make it the founder's own clean-machine check PC; adding a test distribution would work against that. The Windows main process, starter and WSL layer have no source change since ab74281aeb, so API-REV-010's PC evidence stands. Not shown: the new sentence inside the installed app on Windows itself (B-UI-011 is the closest surface).
- Release version step: no test asserts the app version and the ticket adds no migration, so no suite depends on the values the step rewrites (checked by search; not run).
- Durable coverage: none added, updated or removed. The CRR-016 test-review status stands. Since API-REV-010 three web specs moved into catalog folders (`folderPicker/__tests__/workspaces/nativeFolderConsumers.spec.ts`, `settings/__tests__/extensions/ExtensionsManager.spec.ts`, `windowsSetup/__tests__/desktop-shell/WindowsSetup.spec.ts`, all under `autobyteus-web/components/`); the three server E2E files are unchanged.
- The CI Mac app ran from a scratch folder under an isolated e2e profile (own data root and port) and quit cleanly. The scratch folder with the downloaded artifacts and apps is deleted after the evidence is committed. The installed Mac app and its data were not touched.
- The load on this Mac was high during the run (load average about 45–65, from other work); no case timed out.

### Acceptance-Criteria Proof — API-REV-011 (Part B)

Only the criteria the merge or IR-014 reaches are re-proven; every other row of API-REV-010's table stands unchanged.

| AC | Status | Cases and evidence, limits |
| --- | --- | --- |
| B9 | Proven; Windows installed app not re-run | B-UI-011: the shipped Windows renderer, each screen names its own button and the holder. Refusal and recovery themselves on the real PC: API-REV-010 (B-PC-010-first-holder, -later-holder), source unchanged. |
| B11 | Proven | B-CI-011 (all platforms build; on Linux the packaged server starts; the Linux app itself was not opened here, see API-REV-012), B-SHELL-011 (merged Mac app), B-PNET-011, B-REUSE-011 (web 7236, Electron 688). `entrypoint.sh` in a real container stays Not Tested, accepted by DEC-026. |
| B12 | Proven | B-ART-011: installer 144,280,580 B, no resources/server. |
| B14 | Proven by DEC-022 | B-CI-011: WSL archive check on the runner; B-ART-011: the archive’s starter equals the commit. |

### Final confidence and result — API-REV-011

| Category | % | Basis and gap |
| --- | ---: | --- |
| Requirements and acceptance | 96 | The criteria the merge and IR-014 reach are proven on the merged build; B2 and B10 stay accepted untested (DEC-023(c)). |
| Boundary directness | 95 | CI artifacts of the exact commit; the Mac app run for real; the Windows screens from the shipped renderer with a stubbed bridge. |
| Cross-boundary integration | 95 | Two real servers with the merged history writer (PN-08/PN-10); Mac app to its server. PC evidence stands for unchanged code. |
| Environment and identity | 95 | Exact commit, clean runner builds, clean env locally. The Windows PC was not used. |
| Failure, lifecycle and recovery | 95 | Port conflict and recovery on the merged Mac build; Windows paths reused from API-REV-010. |
| User surface | 95 | Both Windows screens in en and zh-CN and the Mac control, captured. Not seen inside the installed app on Windows. |
| Durable regressions | 95 | Specs assert each screen’s button name in both languages and that Mac/Linux text is unchanged; they pass in the whole suites. |

**Pass — 666/7 = 95.1%; no category below 90%. Broader validation Required and executed.** No durable test changed, so no further test-code review is requested; CRR-016 stands. Next: delivery.

## API-REV-012 • 2026-12-14 • Linux desktop app, upgrade and server container

Requested by the user after API-REV-011; Delivery holds the v1.5.17-beta.2 tag on it. Same build as API-REV-011 (7def4fb3e0; app code equal to merged b6882cd23a, which differs only in documents and `tsconfig.tests.json`). Paths relative to evidence/.

### Cases

| Case | Command / environment | Result | Evidence / interpretation |
| --- | --- | --- | --- |
| B-LINUX-012 | CI linux-arm64 AppImage in a Lima VM, Ubuntu 24.04.5 arm64, virtual screen (Xvfb + openbox), default profile and port, no data: first start, Phone Setup, Settings restart, another program takes 29695 during a restart, release, Restart Server, close the window (B-LINUX-012-journey.mjs, -run-journey.sh) | Pass | B-LINUX-012-desktop.log: running, health 200 three times, listener is the app's child; wslNetworking null, no wsl card; conflict screen names node and keeps "Restart Server controls only this app's managed backend…"; exit 0, no listener or server process left. Screens -desktop-1…5 (the square on the error screen is a missing emoji font in the minimal VM) |
| B-LINUX-012 (first run) | the same AppImage with no permission given | Expected behaviour | -first-run.log, -first-run-dialog.png: Ubuntu 24.04 blocks the portable sandbox, the launcher shows its "Install AutoByteus" dialog; Cancel closes the app. `linux-install` has no change in this ticket |
| B-LINUX-012-upgrade | previous release v1.5.17-beta.1 AppImage from clean (creates an agent), then the ticket build on that data | Pass | -upgrade-previous.log and -upgrade-new.log: both full journeys pass; the agent is still there; same conflict message (-previous-release-port-conflict.png). The one difference: the network answer has the new field `wslNetworking: null` (additive) |
| B-LINUX-012-docker | `autobyteus-docker.sh new-container --image autobyteus/autobyteus-server@sha256:5dc816b8…` with Docker inside the VM, then health, processes, `docker restart` | Pass | -docker.log: entrypoint.sh → supervisord → starter.mjs → server 1.5.17-beta.1; health 200, again 6 s after restart; no port-busy or exit error; 20/20 starter files equal the merged commit |

### How it differs from a user's machine, and what is not shown

- arm64 only. The x64 AppImage and image are built by CI (packaged-server startup passed on x64) but were not run here.
- A virtual screen with a small window manager, not the GNOME desktop.
- The app-specific AppArmor permission was added by hand with the product's own profile text. The dialog's Install path downloads the published release, which this build is not; that path's code is unchanged by the ticket and was not run.
- No model provider, key or agent run on Linux.
- Script errors on the way: the first two journey attempts stopped on a too-early "running" wait and a request made outside the window; the previous release's first journey stopped on the new network field. Each was fixed and rerun from clean.

### Acceptance-Criteria Proof — API-REV-012

| AC | Status | Cases and evidence, limits |
| --- | --- | --- |
| B11 | Proven; Linux x64 app not run | B-LINUX-012, -upgrade, -docker, with API-REV-011's suites and Mac run. `entrypoint.sh` in a real container (accepted untested by DEC-026) is now run on arm64. |

### Final confidence and result — API-REV-012

| Category | % | Basis and gap |
| --- | ---: | --- |
| Requirements and acceptance | 96 | Linux behaviour shown running, not only by suites. x64 app not run. |
| Boundary directness | 96 | The CI AppImage and server image themselves, on a real Linux kernel. |
| Cross-boundary integration | 95 | App to its server, upgrade on old data, public launcher to the container. |
| Environment and identity | 92 | arm64 VM, virtual screen, permission granted by hand. |
| Failure, lifecycle and recovery | 96 | Port conflict and recovery, restart, quit, upgrade, container restart. |
| User surface | 95 | Real windows captured; no GNOME desktop. |
| Durable regressions | 95 | Unchanged from API-REV-011. |

**Pass — 665/7 = 95.0%; no category below 90%.** No failure from this ticket's change. No durable test changed. No follow-up.
