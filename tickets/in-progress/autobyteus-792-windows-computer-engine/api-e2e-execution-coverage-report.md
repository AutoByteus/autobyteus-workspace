# API/E2E execution coverage report — autobyteus-792 Part A

Current assessment: API-REV-003 below (Part A2). API-REV-002 covers the prior setup-record refusal boundary. The SR-001 interpretation of AC-A2 was too broad; do not use the earlier result as clearance for d46741823d.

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

## Latest Authoritative Result

**API-REV-003, Part A2 only: Pass, 95%, Small / Low. Test review: Not Required — direct low-risk route.** Deliver to extensions main separately and return its verified hash. No release, publication, catalog change or workspace finalization; keep Part B open.
