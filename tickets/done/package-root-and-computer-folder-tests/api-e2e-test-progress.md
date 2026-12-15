# API/E2E Test Progress

Your own progress log while tests run. The conversation can be compacted in the middle of a run, and afterwards you may not remember which cases already ran, which one was running, or how they ended. This file tells you. Read it first whenever you pick the run back up, or are unsure what has already run.

- Write a `Started` row right before a case begins and a `Completed` row with its result right after it ends, before the next case starts. During a long case, add `Checkpoint` rows.
- Only add rows; never change earlier ones.
- Keep it to progress. What a case ran, its evidence and what it proves go into the execution report's Cases table when the case completes.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs), `api-e2e-coverage-investigation.md`
- Validated commit: `cfc8651b40fbb10fe6689d670a84398e370f0b68` (product tree = `837f5d521d`; the one product change is `unreadable-package-root.test.ts`, `0db333f960`); base `origin/personal` `21ca4244b74bd80027eabc3cbb9a5f2fe1b8d019`
- Sandbox: `/tmp/api109r14` (fresh clone `gate/clone`, scripts in `probes/`, runner `bin/run`, runners `bin/fresh2` unprivileged, `bin/fresh` namespace capabilities, `bin/real-root` real root); evidence logs in `evidence/API-NN-*.log`

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-15T03:54:33Z | setup | Checkpoint | - | Sandbox /tmp/api109r14 ready: clone moved to the review commit cfc8651b40 (documents only on top of a4656d09bd), offline caches prepared, probes adapted from Round 13. Investigation plan written first (api-e2e-coverage-investigation.md). |
| 2026-12-15T03:54:41Z | API-01 | Started | - | probes/state.sh in the fresh clone |
| 2026-12-15T03:54:46Z | API-01 | Completed | Pass | HEAD cfc8651b40, tree clean, no build output, product diff = U only +46 -2, src 0, refusals file identical to the base, product tree = merge 837f5d521d; 0db333f960 touched the refusals file too (the dropped stand-in) but the merge took the tip's version |
| 2026-12-15T03:54:46Z | API-02 | Started | - | pnpm install --frozen-lockfile |
| 2026-12-15T03:55:10Z | API-02 | Completed | Pass | frozen install exit 0 in 3 s (offline cache) |
| 2026-12-15T03:55:10Z | API-03 | Started | - | probes/inventory.sh (unprivileged env) |
| 2026-12-15T03:55:18Z | API-03 | Completed | Pass | diff = U only (+46 -2), src 0; removed lines exactly the old vitest import and the old one-line chmod helper; 9 expect( lines identical multiset, 2 it(, titles hash equal; helper unchanged; 0 named imports from node:fs/promises in the readers (they use the shared promises object: node:fs {promises as fs}, node:fs/promises default); sync fs only in the folder watcher and package-root-summary (not wired, not reached by the 2 cases); no --no-isolate (the 'isolate' hit is the isolated-app script); here: kernel answers EACCES -13 scandir, probe = false |
| 2026-12-15T03:55:18Z | API-04 | Started | - | cycles first, then catalog, licensing, hygiene |
| 2026-12-15T03:55:31Z | API-04 | Completed | Pass | cycles --ticket first: server src 83/672/76, 306/1944/113, 397/2485/133; totals 90/225/259; new reciprocal pairs 0; catalog 3618 files in 65 groups OK; licensing consistent; hygiene passed. Control at the tip (API-04b) next to show the +1 edges are the tip's |
| 2026-12-15T03:55:31Z | API-05a | Started | - | server typecheck |
| 2026-12-15T03:56:51Z | API-05a | Completed | Pass | server: src 0 errors; tests 848 in 275 (baseline 848 in 275); PASS; no error mentions unreadable-package-root |
| 2026-12-15T03:56:51Z | API-05b | Started | - | web typecheck |
| 2026-12-15T03:59:05Z | API-05b | Completed | Pass | web: production 0; tests 85 in 35 (baseline 85 in 35); PASS |
| 2026-12-15T03:59:05Z | API-04b | Started | - | cycle counts at the tip and at HEAD |
| 2026-12-15T04:00:27Z | API-04b | Completed | Pass | tip 21ca4244b7 and HEAD cfc8651b40 give identical counts: src 83/672/76; 306/1944/113; 397/2485/133; totals 90/225/259; 0 new pairs (the +1 edges at depth 2/3 are the tip's, not this ticket's) |
| 2026-12-15T04:00:47Z | API-06a | Started | - | tip's file vs HEAD file, ENV-3 real root (uid 0, full caps, no interface) |
| 2026-12-15T04:01:05Z | API-06a | Completed | Pass | real root: tip's file 2 failed (expected [ 'alpha', 'ext' ] to deeply equal [ 'alpha' ], expected null to match object); HEAD 2/2; kernel read of 0o000 folder succeeded (permissions ignored) |
| 2026-12-15T04:01:05Z | API-06b | Started | - | tip's file vs HEAD file, ENV-2 uid 65534 with namespace capabilities |
| 2026-12-15T04:01:15Z | API-06b | Completed | Pass | uid 65534 with namespace caps (CapEff 000001ffffffffff, CAP_DAC_OVERRIDE set): kernel read of 0o000 folder succeeded; tip's file 2 failed (same two messages as real root); HEAD 2/2 |
| 2026-12-15T04:01:22Z | API-06c | Started | - | tip's file vs HEAD file, ENV-1 ordinary unprivileged uid 65534, capabilities dropped |
| 2026-12-15T04:01:34Z | API-06c | Completed | Pass | ordinary user (CapEff 0): kernel EACCES -13 scandir; tip's file 2/2 and HEAD 2/2 (permissions decide, no stand-in needed) |
| 2026-12-15T04:02:11Z | API-07a | Started | - | mutants M0..M14 of the stand-in as real root |
| 2026-12-15T04:03:42Z | API-07a | Completed | Pass | real root: killed M1,M9,M10 (both cases fail as the base), M2,M3,M4b,M6,M8,M12 (case 2 fails); survived M4,M13,M14 (equivalent: redundant restore/prefix) and M5,M6b,M7,M11 (readdir alone is load-bearing for the 2 cases; opendir/readFile/open/stat family are fidelity, not required); all reverted, tracked changes 0 |
| 2026-12-15T04:03:42Z | API-07b | Started | - | mutants M0,M1,M9,M10,M11 as ordinary user (stand-in must not matter) and M0,M1,M10 with namespace caps |
| 2026-12-15T04:05:12Z | API-07b | Completed | Pass | ordinary user (CapEff 0): M0,M1,M9,M10,M11 all 2/2 (kernel decides, stand-in not needed); namespace caps (CapEff 000001ffffffffff): M0 2/2, M1 and M10 2 failed each (probe sees permission-ignoring there) |
| 2026-12-15T04:05:14Z | API-08a | Started | - | recording of probe answer, denyReads calls, refused reads, lifts, end-of-file mocks and the fidelity table; fresh2 first |
| 2026-12-15T04:05:23Z | API-08a | Checkpoint | - | ordinary user: ignoresPermissions=false, 0 denyReads, 0 refused reads, 3/3 (incl. temporary fidelity case), end-of-file mocks all false; kernel table recorded |
| 2026-12-15T04:06:08Z | API-08a | Completed | Pass | activation: ordinary user ignoresPermissions=false, 0 denyReads, 0 refused reads; real root and namespace caps ignoresPermissions=true, case1 1 denyReads + 1 refused readdir(folder), case2 1 denyReads + 2 refused readdir(folder) (only readdir reached by the 2 cases), lifted on 0o755; END isMockFunction all false in all three; 3/3 with the temporary fidelity case |
| 2026-12-15T04:06:08Z | API-08c | Completed | Pass | fidelity table (API-08c-fidelity-table.log): the 19 wired calls (readdir/opendir/open/readFile on folder; stat/lstat/access/realpath/readFile/open/readdir/opendir below; stat/lstat/access F_OK/realpath of the folder itself ok) equal the kernel's; differences are the non-wired: access(R_OK) of the folder itself at real root, sync fs, streams, writes; ns-caps vs root differ only on access(2) which the kernel checks with the real uid |
| 2026-12-15T04:06:08Z | API-09a | Started | - | folders agent-package-definitions + computers, real root |
| 2026-12-15T04:06:33Z | API-09a | Completed | Pass | real root: 22 files, 302 passed | 1 skipped (the watcher's root-skipped chmod case), 0 failing; unreadable-package-root 2/2; computers 0 failing incl. computer-folder-refusals 10/10 |
| 2026-12-15T04:06:33Z | API-09b | Started | - | folders, ordinary user |
| 2026-12-15T04:06:51Z | API-09c | Started | - | folders, namespace caps |
| 2026-12-15T04:07:24Z | API-09b | Completed | Pass | ordinary user: 22 files, 303 passed (the watcher's chmod case runs for real and passes), 0 failing, 0 skipped; unreadable-package-root 2/2 |
| 2026-12-15T04:07:24Z | API-09c | Completed | Fail-explained | namespace caps (uid 65534 + CAP_DAC_OVERRIDE): 302 passed, 1 failed: agent-package-folder-watcher 'reports UNAVAILABLE for a root whose definition folder cannot be listed' (file untouched by this ticket; its root-skip keys on uid 0); cause shown by API-09d at the tip |
| 2026-12-15T04:07:45Z | API-09c | Completed | Fail-explained | (final) cause shown at the tip by API-09d (same failure on the tip, file identical): its RUNS_AS_ROOT is uid-based; recorded as FU-001 (not urgent: not the build container, not an ordinary user) |
| 2026-12-15T04:07:45Z | API-09d | Completed | Pass | watcher case fails at the tip in namespace caps with the same message; file identical at tip and HEAD; FU-001 recorded in follow-ups.md |
| 2026-12-15T04:08:04Z | API-10a | Started | - | catalog groups agent-packages + computers, server-unit and server-integration layers, real root |
| 2026-12-15T04:09:04Z | API-10a | Completed | Checkpoint | real root: agent-packages server-unit 20 files 199 passed|1 skipped; integration 14 passed|2 skipped (the root-aware auto-refresh case skipped as root, github live import skipped); computers server-unit 21 files 234 passed; computers integration: desktop-stream 9 failed in real-root runner (no interface up) - cause to be shown (API-10c) |
| 2026-12-15T04:09:04Z | API-10b | Started | - | same groups, ordinary user (lo up) |
| 2026-12-15T04:10:10Z | API-10b | Completed | Pass | ordinary user: agent-packages server-unit 20 files 200 passed; integration 15 passed|1 skipped (live GitHub import); computers server-unit 21 files 234 passed; integration 16 passed (desktop-stream passes with lo up); 0 failing |
| 2026-12-15T04:10:10Z | API-10c | Started | - | cause of the 9 desktop-stream failures in the no-interface root runner: rerun in real root with and without lo up |
| 2026-12-15T04:10:31Z | API-10c | Checkpoint | - | an attempt to give real root a loopback (--map-root-user userns) failed on setup (unmapped owner of the sandbox dirs: cd Permission denied; the runner lacks CAP_NET_ADMIN as real root); log removed, runner deleted; using the permission-ignoring uid with lo up instead |
| 2026-12-15T04:11:38Z | API-10c | Completed | Pass | desktop-stream integration (untouched file): root without loopback 9 failed (connect ENETUNREACH 127.0.0.1:<port>); permission-ignoring uid 65534 with lo up 9/9; uid 0 (host-root map, own netns, CAP_NET_ADMIN over it only, lo up) 9/9; the real root runner lacks CAP_NET_ADMIN so it cannot bring lo up. Cause = no loopback in the first root runner, not this ticket |
| 2026-12-15T04:11:38Z | API-10d | Started | - | computers server-integration layer in the root runner with loopback (real-root-lo) |
| 2026-12-15T04:11:48Z | API-10d | Completed | Pass | computers server-integration in the root runner with loopback: 2 files 16 passed (desktop-stream 9/9) |
| 2026-12-15T04:12:05Z | API-12a | Started | - | server-e2e layers: computers (11 gated live files, ungated => skipped, not a pass) and agent-packages (3 files), ordinary user |
| 2026-12-15T04:12:57Z | API-12a | Completed | Pass-with-Not-Tested | ordinary user: computers server-e2e 11 files: 1 passed (node-desktop-routes, 10 cases) | 10 files skipped by their gates (72 cases skipped: RUN_COMPUTER_*_LIVE_E2E unset; the refusals live case SKL-L4 needs linux-x64, QEMU, downloads, the extensions package) = Not Tested, not a pass; agent-packages server-e2e 3 files 22 passed | 2 skipped (AGY gate) |
| 2026-12-15T04:12:57Z | API-12b | Started | - | agent-packages server-e2e as root (root runner with lo) |
| 2026-12-15T04:13:36Z | API-12b | Completed | Pass | agent-packages server-e2e as uid 0 with loopback: 3 files 22 passed | 2 skipped (AGY gate), 0 failing |
| 2026-12-15T04:13:36Z | API-11a | Started | - | whole server unit suite at HEAD as uid 0 with loopback (the environment in which the two cases failed), background |
| 2026-12-15T04:33:55Z | API-11a | Checkpoint | - | the whole-suite run was killed at 04:33 by the platform's application restart (update to v1.5.17-beta.6): no summary, no result; partial output set aside (not evidence); rerunning from scratch |
| 2026-12-15T04:48:05Z | API-11a | Completed | Pass-explained | uid 0 with loopback: Test Files 4 failed | 1250 passed | 5 skipped (1259); Tests 5 failed | 10880 passed | 15 skipped (10900); 834 s; failing: web-generated-graphql-current, update-notifications-schema, user-file-routes F10 + F15 (ETag), app-config (read-only file as root); unreadable-package-root 2/2; base comparison next (API-11b) |
| 2026-12-15T04:48:05Z | API-11b | Started | - | the 4 failing files at the tip in the same root runner |
| 2026-12-15T04:48:25Z | API-11b | Completed | Pass-explained | root runner: the same 4 files at the tip: 5 failed | 72 passed (77) = the same 5 cases failing at HEAD; failing at HEAD and not at the tip: none; failing at the tip and not at HEAD: none |
| 2026-12-15T04:48:47Z | API-11d | Started | - | causes of the 4 non-ticket reds at the tip as root: corepack shim control, image marker hidden in a private mount ns, app-config |
| 2026-12-15T04:49:19Z | API-11d | Completed | Pass | causes first hand (root runner): graphql-current passes with the offline pnpm shim (corepack otherwise downloads pnpm-10.28.1: 'Corepack is about to download'); update-notifications-schema 5/5 with /opt/autobyteus hidden by tmpfs in a private mount ns (diff was agentRuntimes/checksAgentRuntimes true; src agent-runtime-node-policy.ts:5 IMAGE_MARKER); app-config alone as uid 0 fails the same case (root writes the read-only file), unprivileged confirmation in API-11c |
| 2026-12-15T04:49:19Z | API-11e | Started | - | user-file-routes ETag family: 3 runs alone at the tip and 3 at HEAD, alternating (root runner) |
| 2026-12-15T04:49:55Z | API-11e | Completed | Pass | ETag family (user-file-routes alone, 3 runs each, alternating): tip fails {F10 F13 F15}, {F10 F13 F15}, {F9 F11 F15}; HEAD fails {F9 F14}, {F10 F13 F15}, {F10 F11 F15}: a different set from run to run at both commits (autobyteus-55 FU-009), independent of this ticket; the test file does not mention the changed test or agent-package-definitions |
| 2026-12-15T04:49:55Z | API-11c | Started | - | whole server unit suite at HEAD as an ordinary user (fresh2), background |
| 2026-12-15T05:05:58Z | API-11c | Completed | Pass-explained | ordinary user: Test Files 3 failed | 1251 passed | 5 skipped (1259); Tests 5 failed | 10885 passed | 10 skipped (10900); 956 s; failing: graphql-current, update-notifications-schema, user-file-routes F9/F11/F14 (ETag); app-config passes; the file's 2 cases pass |
| 2026-12-15T05:05:58Z | API-11f | Started | - | the 3 failing files at the tip in the same ordinary-user runner |
| 2026-12-15T05:06:22Z | API-11f | Completed | Pass-explained | ordinary-user runner, the 3 files at the tip: 3 failed | 27 passed (30); at HEAD the whole-suite run had 5 failing in the same 3 files; failing at HEAD and not at the tip: user-file-routes F11 and F14 (the ETag family: its failing set changes from run to run, API-11e at root); characterizing it at both commits with 8 runs each (API-11g) |
| 2026-12-15T05:06:22Z | API-11g | Started | - | ETag family, 8 runs alone at the tip and 8 at HEAD alternating, ordinary user |
| 2026-12-15T05:08:20Z | API-11g | Completed | Pass | ETag family alone, 8 runs each, alternating: tip fails {F10 F13},{F3 F10 F13 F15},{},{F10 F13},{F3 F9 F10},{F3 F11},{F13},{F10 F13}; HEAD fails {},{F9 F13},{F10 F13},{F10 F11 F14 F15},{F10},{F10 F15},{F11},{F15}: a different set (0 to 4 cases) each run at both commits, one fully green run at each; independent of the ticket |
| 2026-12-15T05:08:20Z | API-13a | Started | - | others group: layers, then scripts-node / autobyteus-ts / server-integration, harnesses, web-nuxt (ordinary user) |
| 2026-12-15T05:08:32Z | API-13b | Completed | Pass | others: scripts-node 8 files exit 0; package:autobyteus-ts 2 files 4 passed; server-integration 1 file 1 passed |
| 2026-12-15T05:08:32Z | API-13c | Started | - | harness conversation-order and native-input-history |
| 2026-12-15T05:09:54Z | API-13c | Completed | Pass-explained | harness:conversation-order passes; harness:native-input-history fails to resolve ~/services/agentCollaboration/agentRunCollaborationChildHydration (known red; cause check API-13d) |
| 2026-12-15T05:09:57Z | API-13d | Completed | Pass | native-input-history red is the tip's: module agentRunCollaborationChildHydration absent at the tip and HEAD, deleted by c17a11f2ef (2026-11-15, refactor 461); 0 files under test-support/autobyteus-web changed by this ticket |
| 2026-12-15T05:09:57Z | API-13e | Started | - | web-nuxt layer (6 files) after nuxt prepare |
| 2026-12-15T05:10:21Z | API-13e | Completed | Pass | web-nuxt 6 files 18 passed |
| 2026-12-15T05:10:21Z | API-14 | Started | - | strict module-cycle check on HEAD and final state |
| 2026-12-15T05:10:38Z | API-14 | Completed | Pass | strict check on HEAD (scope integrated (strict), origin/personal 21ca4244b7 an ancestor): server src 83/672/76; 306/1944/113; 397/2485/133; totals 90/225/259; new reciprocal folder pairs 0, exit 0; final state: tracked changes 0, product diff 1 path (the test file), src 0, untracked only the two SDK dist folders (the implementer's, not staged), /.dockerenv intact |
| 2026-12-15T05:12:35Z | API-15a | Completed | Pass | gitleaks dir on the ticket folder: no leaks found (654 KB scanned) |
| 2026-12-15T05:15:24Z | API-16 | Completed | Pass | scripts archived to evidence/API-scripts; /tmp/api109r14 removed (15 G); 0 processes, 0 mounts, host /usr/bin 1174 entries and /.dockerenv unchanged; evidence/API-16-cleanup.log |
| 2026-12-15T05:15:24Z | report | Checkpoint | - | execution report and revision record written; evidence commit fa098487b3 (investigation, progress, follow-up FU-001, 80 evidence files, scripts); next: commit the report and record, then API-15b (check_secrets on 21ca4244b7..HEAD) and the handoff |
| 2026-12-15T05:15:34Z | API-15b | Completed | Pass | check_secrets.sh 21ca4244b7..f90ac97bd2: 13 commits scanned, PASS (no secrets found) |
