# API/E2E Test Progress

Your own progress log while tests run. The conversation can be compacted in the middle of a run, and afterwards you may not remember which cases already ran, which one was running, or how they ended. This file tells you. Read it first whenever you pick the run back up, or are unsure what has already run.

- Write a `Started` row right before a case begins and a `Completed` row with its result right after it ends, before the next case starts. During a long case, add `Checkpoint` rows.
- Only add rows; never change earlier ones.
- Keep it to progress. What a case ran, its evidence and what it proves go into the execution report's Cases table when the case completes.

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result (`Pass`/`Fail`/`Blocked`/`Not Tested`) | Note (what is running and where, what to do next) |
| --- | --- | --- | --- | --- |
| 2026-12-12 14:58 | setup | Completed | Pass | clone `/private/tmp/ab808w` at `92cd7ce4c1`: frozen install + `pnpm build` ok; `fetch.sh` → `/private/tmp/ab808d` (current pins OK, older GOT) |
| 2026-12-12 15:01 | setup | Completed | Pass | shared test engine `/private/tmp/ab808e` up (nohup, `EV/../` log `/private/tmp/ab808t/engine-host.log`), mounts `/host/w<S/tests/.tmp>`, `/host/w<TMPDIR>` |
| 2026-12-12 15:11 | setup | Completed | Pass | node image `ab808/autobyteus-server:t1` (beta.5 + dists), `1.5.16-skl1/2`, archive `/private/tmp/ab808t/node-images.tar` |
| 2026-12-12 15:20 | AE-01 | Completed | Pass | typecheck 869/283 = baseline, PASS |
| 2026-12-12 15:14 | PLC | Started | | suites.sh: tests/e2e/computers/plain-computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | PLC | Completed | see run.log | ;  |
| 2026-12-12 15:14 | MIG | Started | | suites.sh: tests/e2e/computers/sandboxes-migration-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | MIG | Completed | see run.log | ;  |
| 2026-12-12 15:14 | RDC | Started | | suites.sh: tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | RDC | Completed | see run.log | ;  |
| 2026-12-12 15:14 | CFA | Started | | suites.sh: tests/e2e/applications/application-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | CFA | Completed | see run.log | ;  |
| 2026-12-12 15:14 | CMP | Started | | suites.sh: tests/e2e/computers/computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | CMP | Completed | see run.log | ;  |
| 2026-12-12 15:14 | DSK | Started | | suites.sh: tests/e2e/computers/computer-desktop-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | DSK | Completed | see run.log | ;  |
| 2026-12-12 15:14 | PLC…DSK | Completed | Not Tested | the six rows above did not run: suite.sh was not executable (Permission denied); rerun now |
| 2026-12-12 15:14 | PLC | Started | | suites.sh: tests/e2e/computers/plain-computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | PLC | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:14 | MIG | Started | | suites.sh: tests/e2e/computers/sandboxes-migration-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:14 | MIG | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:14 | RDC | Started | | suites.sh: tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:18 | RDC | Completed | see run.log | [31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 2 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m; exit 1 |
| 2026-12-12 15:18 | CFA | Started | | suites.sh: tests/e2e/applications/application-computers-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:19 | RDC | Checkpoint | Fail (stale test) | RDC-01/03 read the released records file `computers/computers.json` and expect it emptied; design-spec l.394: the old file is neither read nor deleted. Containers, volumes, peer, migration all as expected. Test updated (new list empty, old file left); rerun RDC after DSK |
| 2026-12-12 15:26 | CFA | Completed | see run.log | [31m⎯⎯⎯⎯⎯⎯⎯[39m[1m[41m Failed Tests 2 [49m[22m[31m⎯⎯⎯⎯⎯⎯⎯[39m; exit 1 |
| 2026-12-12 15:26 | CMP | Started | | suites.sh: tests/e2e/computers/computer-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:26 | CFA | Checkpoint | Fail (stale test) | 9/11; CFA-02 (usedAtStart null) and CFA-11 (listedBefore false) read the old records path `computers/computers.json`; test updated to `computer-lists/`; rerun CFA after DSK |
| 2026-12-12 15:28 | CMP | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:28 | DSK | Started | | suites.sh: tests/e2e/computers/computer-desktop-live.e2e.test.ts on the shared engine |
| 2026-12-12 15:43 | DSK | Completed | see run.log | ; exit 0 |
| 2026-12-12 15:43 | RDC-r2 | Started | | suite.sh tests/e2e/computers/remove-docker-desktop-computers-live.e2e.test.ts (updated test) |
| 2026-12-12 15:44 | RDC-r2 | Completed | see run.log |       Tests  3 passed (3); exit 0 |
| 2026-12-12 15:44 | CFA-r2 | Started | | suite.sh tests/e2e/applications/application-computers-live.e2e.test.ts (updated test) |
| 2026-12-12 15:50 | CFA-r2 | Completed | see run.log |       Tests  11 passed (11); exit 0 |
| 2026-12-12 15:50 | PANEL | Started | | computers-panel-probe.mjs, docker shim to the test engine |
| 2026-12-12 15:51 | PANEL | Completed | Pass | see PANEL/run.log |
| 2026-12-12 15:52 | CEL | Started | | engine-suite.sh tests/e2e/computers/computer-engine-live.e2e.test.ts  |
| 2026-12-12 16:04 | CEL | Completed | see run.log |       Tests  1 failed | 12 passed (13); exit 1 |
| 2026-12-12 16:05 | CEL-r2 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-11|CEL-10 |
| 2026-12-12 16:09 | CEL-r2 | Completed | see run.log |       Tests  2 passed | 11 skipped (13); exit 0 |
| 2026-12-12 16:09 | SKL | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 16:16 | SKL | Completed | see run.log |       Tests  10 failed | 2 passed (12); exit 1 |
| 2026-12-12 16:19 | AE-01 | Completed | Pass | production 0; test-file errors 869 in 283 (baseline 869 in 283) |
| 2026-12-12 16:19 | SKL-r2 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 16:32 | SKL-r2 | Completed | see run.log |       Tests  6 failed | 6 passed (12); exit 1 |
| 2026-12-12 16:34 | SKL-r3 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 17:03 | SKL-r3 | Completed | see run.log |       Tests  5 failed | 7 passed (12); exit 1 |
| 2026-12-12 17:04 | SKL-r4 | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts  |
| 2026-12-12 17:15 | SKL-r4 | Completed | Not Tested (partial) | interrupted after 09; 08/09 saved before 10, no suite result. Resume same owned VM via node recovery with a new test-site login, 10–12 only. |
| 2026-12-12 17:15 | SKL-resume | Started | | engine-suite.sh tests/e2e/computers/resume-skl.e2e.test.ts -t SKL-1[012]  --reporter=verbose |
| 2026-12-12 17:17 | SKL-resume | Completed | see run.log |       Tests  9 skipped (12); exit 1 |
| 2026-12-12 17:17 | SKL-resume | Checkpoint | Not Tested | stopped only our continuation beforeAll: test site already listening but Research stopped by node startup sweep after interrupted run. Await stopped before start and verify response. |
| 2026-12-12 17:17 | SKL-resume2 | Started | | engine-suite.sh tests/e2e/computers/resume-skl.e2e.test.ts -t SKL-1[012]  --reporter=verbose |
| 2026-12-12 17:19 | SKL-resume2 | Completed | see run.log |       Tests  3 passed | 9 skipped (12); exit 0 |
| 2026-12-12 17:20 | SKL-R | Started | | Scripted service interruption, recovery plan vs applied |
| 2026-12-12 17:21 | SKL-R | Completed | exit 1 | see SKL-R/run.log |
| 2026-12-12 17:21 | AE-01 | Started | | Final edited tests incl diagnostics |
| 2026-12-12 17:22 | AE-01 | Completed | exit 0 | AE-01/final.log |
| 2026-12-12 17:23 | SKL-01-delta | Started | | engine-suite.sh tests/e2e/computers/computer-engine-shared-kept-live.e2e.test.ts -t SKL-01  --reporter=verbose |
| 2026-12-12 17:23 | SKL-01-delta | Completed | see run.log |       Tests  1 passed | 11 skipped (12); exit 0 |
| 2026-12-12 17:23 | AE-01 | Started | | SKL-01 input delta |
| 2026-12-12 17:24 | AE-01 | Completed | exit 0 | AE-01/delta.log |
| 2026-12-12 17:42 | API-REV-002 pins | Started | | fetch.sh |
| 2026-12-12 17:42 | SKL-install (2) | Started | | pnpm install --frozen-lockfile |
| 2026-12-12 17:42 | SKL-install (2) | Completed | exit 0 | round2/SKL-install.log |
| 2026-12-12 17:42 | SKL-build (2) | Started | | pnpm -C autobyteus-server-ts build |
| 2026-12-12 17:43 | SKL-build (2) | Completed | exit 0 | round2/SKL-build.log |
| 2026-12-12 17:43 | SKL-R (2) | Started | | bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-recovery.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions |
| 2026-12-12 17:44 | API-REV-002 pins | Completed | Pass | SKL-pins.log, 8 SHA match |
| 2026-12-12 17:44 | SKL-R (2) | Completed | exit 0 | round2/SKL-R.log |
| 2026-12-12 17:44 | SKL-images (2) | Started | | env -i PATH=/Users/normy/.codex/packages/standalone/releases/0.177.3-aarch64-apple-darwin/codex-path:/Users/normy/.grok/bin:/Users/normy/.kimi-code/bin:/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/Users/normy/.local/bin:/Users/normy/.antigravity/antigravity/bin:/Users/normy/.antigravity/antigravity/bin:/Users/normy/.local/bin:/Users/normy/.grok/bin:/Users/normy/.kimi-code/bin:/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/Users/normy/.local/bin:/Users/normy/.antigravity/antigravity/bin:/Users/normy/.antigravity/antigravity/bin:/Users/normy/.local/bin:/Users/normy/.antigravity/antigravity/bin:/Users/normy/.grok/bin:/Users/normy/.kimi-code/bin:/Users/normy/.local/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/Users/normy/.local/bin:/Users/normy/.antigravity/antigravity/bin:/Users/normy/.antigravity/antigravity/bin:/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin:/usr/local/bin:/System/Cryptexes/App/usr/bin:/usr/bin:/bin:/usr/sbin:/sbin:/var/run/com.apple.security.cryptexd/codex.system/bootstrap/usr/local/bin:/var/run/com.apple.security.cryptexd/codex.system/bootstrap/usr/bin:/var/run/com.apple.security.cryptexd/codex.system/bootstrap/usr/appleinternal/bin:/pkg/env/global/bin:/Library/Apple/usr/bin:/opt/homebrew/bin:/Users/normy/.codex/tmp/arg0-macos/codex-arg0PlR01I:/Users/normy/.codex/packages/standalone/releases/0.177.3-aarch64-apple-darwin/codex-path:/Users/normy/.grok/bin:/Users/normy/.kimi-code/bin:/Users/normy/.local/bin:/Users/normy/.antigravity/antigravity/bin:/Users/normy/.nvm/versions/node/v22.21.1/bin:/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home/bin:/Users/normy/.lmstudio/bin:/Users/normy/.lmstudio/bin:/Users/normy/.lmstudio/bin:/Users/normy/.lmstudio/bin HOME=/private/tmp/ab808t/image-home TMPDIR=/private/tmp/ab808t AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab808d node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-images.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e |
| 2026-12-12 17:51 | SKL-images (2) | Checkpoint | | Current pins, boot succeeded. Plain digest pulled. |
| 2026-12-12 17:52 | SKL-images (2) | Completed | exit 0 | round2/SKL-images.log |
| 2026-12-12 17:52 | SKL (2) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/home-SKL USER=normy LOGNAME=normy TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGES=/private/tmp/ab808t/node-images.tar COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_1=ab808/autobyteus-server:1.5.16-skl1 COMPUTER_ENGINE_LIVE_E2E_NODE_IMAGE_2=ab808/autobyteus-server:1.5.16-skl2 COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/SKL node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-observe.mjs |
| 2026-12-12 17:56 | SKL (2) | Checkpoint | 01–02 passed | 150653 ms older install; first image in progress |
| 2026-12-12 17:59 | SKL (2) | Checkpoint | 03–05 passed | first ready 143725 ms; live edits 195 ms |
| 2026-12-12 18:03 | SKL (2) | Checkpoint | 06–10 passed | SKL-08/09 passed in this run |
| 2026-12-12 18:06 | SKL-11 (2) | Checkpoint | Update stalled | limactl reported Running, SSH refused. Lima hostagent reported bad file descriptor on vsock forwarder. Logs captured. |
| 2026-12-12 18:06 | SKL (2) | Completed | exit 1 | round2/SKL.log |
| 2026-12-12 18:07 | AE-03-prep (2) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web exec nuxt prepare |
| 2026-12-12 18:07 | AE-03-prep (2) | Completed | exit 0 | round2/AE-03-prep.log |
| 2026-12-12 18:07 | AE-03-row (2) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:nuxt components/settings/sharedFolders/__tests__/SharedFolderRow.spec.ts --run --maxWorkers=2 |
| 2026-12-12 18:07 | AE-03-row (2) | Completed | exit 0 | round2/AE-03-row.log |
| 2026-12-12 18:07 | QR-002 (2) | Started | | env -i HOME=/private/tmp/ab808t/qr-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/qr-002.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions /private/tmp/ab808d |
| 2026-12-12 18:10 | QR-002 (2) | Checkpoint | 2 mounts: 8301 ms; 12: 8634 ms | delta 333 ms |
| 2026-12-12 18:11 | QR-002 (2) | Completed | exit 0 | round2/QR-002.log |
| 2026-12-12 18:11 | SKL-11-card (2) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-11-card.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round2 |
| 2026-12-12 18:11 | SKL-11-card (2) | Completed | exit 0 | round2/SKL-11-card.log |
| 2026-12-12 18:11 | AE-03-typecheck (2) | Started | | pnpm -C autobyteus-web typecheck |
| 2026-12-12 18:13 | AE-03-typecheck (2) | Completed | exit 0 | round2/AE-03-typecheck.log |
| 2026-12-12 18:13 | AE-01-server (2) | Started | | pnpm -C autobyteus-server-ts typecheck |
| 2026-12-12 18:14 | AE-01-server (2) | Completed | exit 0 | round2/AE-01-server.log |
