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
| 2026-12-12 19:04 | SKL-clone (3) | Started | | git clone -q --no-local --depth=1 --single-branch --no-tags -b codex/autobyteus-808-api-e2e /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e /private/tmp/ab808w |
| 2026-12-12 19:05 | SKL-clone (3) | Completed | exit 0 | round3/SKL-clone.log |
| 2026-12-12 19:05 | SKL-pins (3) | Started | | env -i HOME=/private/tmp/ab808t PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/p2/fetch.sh /private/tmp/ab808d |
| 2026-12-12 19:07 | SKL-pins (3) | Completed | exit 0 | round3/SKL-pins.log |
| 2026-12-12 19:07 | SKL-install (3) | Started | | pnpm install --frozen-lockfile |
| 2026-12-12 19:07 | SKL-install (3) | Completed | exit 0 | round3/SKL-install.log |
| 2026-12-12 19:07 | SKL-build (3) | Started | | pnpm -C autobyteus-server-ts build |
| 2026-12-12 19:09 | SKL-build (3) | Completed | Interrupted | platform restart, no exit; repeat build only |
| 2026-12-12 19:09 | SKL-build-resume (3) | Started | | pnpm -C autobyteus-server-ts build |
| 2026-12-12 19:10 | SKL-build-resume (3) | Completed | exit 0 | round3/SKL-build-resume.log |
| 2026-12-12 19:10 | SKL-11 (3) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/home-SKL USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/SKL bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-11-recovery.sh |
| 2026-12-12 19:12 | SKL-11 (3) | Checkpoint | | older test package installed, stopped and ready; kept desktop next |
| 2026-12-12 19:16 | SKL-11 (3) | Completed | exit 0 | round3/SKL-11.log |
| 2026-12-12 19:16 | AE-03-prep (3) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web exec nuxt prepare |
| 2026-12-12 19:16 | AE-03-prep (3) | Completed | exit 0 | round3/AE-03-prep.log |
| 2026-12-12 19:16 | SKL-11-card (3) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-11-recovery-card.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round3/SKL |
| 2026-12-12 19:16 | SKL-11-card (3) | Completed | exit 0 | round3/SKL-11-card.log |
| 2026-12-12 19:17 | AE-03-codegen (3) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web codegen:check |
| 2026-12-12 19:17 | AE-03-codegen (3) | Completed | exit 0 | round3/AE-03-codegen.log |
| 2026-12-12 19:17 | AE-01-server (3) | Started | | pnpm -C autobyteus-server-ts typecheck |
| 2026-12-12 19:18 | AE-01-server (3) | Completed | exit 0 | round3/AE-01-server.log |
| 2026-12-12 19:18 | AE-03-typecheck (3) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web typecheck |
| 2026-12-12 19:19 | AE-03-typecheck (3) | Completed | exit 0 | round3/AE-03-typecheck.log |
| 2026-12-12 19:19 | AE-03-electron (3) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:electron --run --maxWorkers=2 |
| 2026-12-12 19:20 | AE-03-electron (3) | Completed | exit 0 | round3/AE-03-electron.log |
| 2026-12-12 19:20 | AE-03-nuxt (3) | Started | | env -i HOME=/private/tmp/ab808t/web PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:nuxt --run --maxWorkers=2 |
| 2026-12-12 19:26 | AE-03-nuxt (3) | Checkpoint | | 285 file passes reported |
| 2026-12-12 19:31 | AE-03-nuxt (3) | Checkpoint | | 596 file passes reported |
| 2026-12-12 19:36 | AE-03-nuxt (3) | Completed | exit 0 | round3/AE-03-nuxt.log |
| 2026-12-12 19:36 | AE-04-prep (3) | Started | | pnpm -C autobyteus-server-ts test:integration:prepare |
| 2026-12-12 19:36 | AE-04-prep (3) | Completed | exit 0 | round3/AE-04-prep.log |
| 2026-12-12 19:36 | AE-04 (3) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/e2e TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm test:e2e |
| 2026-12-12 19:41 | AE-04 (3) | Checkpoint | | 0 pass reports; ongoing |
| 2026-12-12 19:46 | AE-04 (3) | Checkpoint | | 21 file passes, 51 gated; first checkpoint count ignored ANSI color |
| 2026-12-12 19:52 | AE-04 (3) | Checkpoint | | 34 file passes, 70 gated; first checkpoint count ignored ANSI color |
| 2026-12-12 19:56 | AE-04 (3) | Checkpoint | | 57 file passes, 102 gated; first checkpoint count ignored ANSI color |
| 2026-12-12 20:01 | AE-04 (3) | Checkpoint | | 68 file passes, 127 gated; first checkpoint count ignored ANSI color |
| 2026-12-12 20:07 | AE-04 (3) | Checkpoint | | 107 file passes, 156 gated; first checkpoint count ignored ANSI color |
| 2026-12-12 20:11 | AE-04 (3) | Completed | exit 0 | round3/AE-04.log |
| 2026-12-12 20:11 | AE-05-build (3) | Started | | env -i HOME=/private/tmp/ab808t/msp-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web build:mobile-web |
| 2026-12-12 20:11 | AE-05-build (3) | Completed | exit 0 | round3/AE-05-build.log |
| 2026-12-12 20:11 | AE-05 (3) | Started | | env -i HOME=/private/tmp/ab808t/msp-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=/private/tmp/ab808t/AE-05 |
| 2026-12-12 20:16 | AE-05 (3) | Checkpoint | | 12 pass reports; ongoing |
| 2026-12-12 20:21 | AE-05 (3) | Checkpoint | | 26 pass reports; ongoing |
| 2026-12-12 20:26 | AE-05 (3) | Checkpoint | | 35 pass reports; ongoing |
| 2026-12-12 20:31 | AE-05 (3) | Checkpoint | | 41 pass reports; ongoing |
| 2026-12-12 20:36 | AE-05 (3) | Checkpoint | | 58 pass reports; ongoing |
| 2026-12-12 20:41 | AE-05 (3) | Checkpoint | | 66 pass reports; ongoing |
| 2026-12-12 20:46 | AE-05 (3) | Checkpoint | | 72 pass reports; ongoing |
| 2026-12-12 20:51 | AE-05 (3) | Checkpoint | | 77 pass reports; ongoing |
| 2026-12-12 20:56 | AE-05 (3) | Checkpoint | | 87 pass reports; ongoing |
| 2026-12-12 21:01 | AE-05 (3) | Checkpoint | | 94 pass reports; ongoing |
| 2026-12-12 21:06 | AE-05 (3) | Checkpoint | | 106 pass reports; ongoing |
| 2026-12-12 21:11 | AE-05 (3) | Checkpoint | | 122 pass reports; ongoing |
| 2026-12-12 21:16 | AE-05 (3) | Checkpoint | | 134 pass reports; ongoing |
| 2026-12-12 21:21 | AE-05 (3) | Checkpoint | | 146 pass reports; ongoing |
| 2026-12-12 21:22 | AE-05 (3) | Completed | exit 1 | round3/AE-05.log |
| 2026-12-12 21:22 | AE-05-timing (3) | Started | | env -i HOME=/private/tmp/ab808t/msp-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-83-5 --output-dir=/private/tmp/ab808t/AE-05-timing |
| 2026-12-12 21:25 | AE-05-timing (3) | Completed | exit 0 | round3/AE-05-timing.log |
| 2026-12-12 21:25 | AE-05-83-5 (3) | Started | | env -i HOME=/private/tmp/ab808t/msp-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-83-5 --output-dir=/private/tmp/ab808t/AE-05-83-5 |
| 2026-12-12 21:27 | AE-05-83-5 (3) | Completed | exit 0 | round3/AE-05-83-5.log |
| 2026-12-12 21:27 | CEL (3) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/home-CEL USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/CEL pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-(0[23789]&#124;1[23])  --no-watch --reporter=verbose |
| 2026-12-12 21:31 | CEL (3) | Checkpoint | | CEL-02.json CEL-09.json  |
| 2026-12-12 21:33 | CEL (3) | Completed | exit 0 | round3/CEL.log |
| 2026-12-12 21:34 | DSK-clone (3) | Started | | git clone -q --no-local --depth=1 --single-branch --no-tags -b codex/autobyteus-808-api-e2e /private/tmp/ab808w /private/tmp/ab808z |
| 2026-12-12 21:35 | DSK-clone (3) | Completed | exit 0 | round3/DSK-clone.log |
| 2026-12-12 21:35 | DSK-install (3) | Started | | pnpm install --frozen-lockfile |
| 2026-12-12 21:35 | DSK-install (3) | Completed | exit 0 | round3/DSK-install.log |
| 2026-12-12 21:35 | DSK-APP-build (3) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/pkg-home TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false pnpm -C autobyteus-web build:electron:mac -- --arm64 |
| 2026-12-12 21:37 | DSK-APP-build (3) | Completed | exit 1 | round3/DSK-APP-build.log |
| 2026-12-12 21:38 | DSK-clone-r2 (3) | Started | | git clone -q --no-local --depth=1 --single-branch --no-tags -b codex/autobyteus-808-api-e2e /private/tmp/ab808w /private/tmp/ab808z |
| 2026-12-12 21:40 | DSK-clone-r2 (3) | Completed | exit 0 | round3/DSK-clone-r2.log |
| 2026-12-12 21:40 | DSK-install-r2 (3) | Started | | pnpm install --frozen-lockfile |
| 2026-12-12 21:40 | DSK-install-r2 (3) | Completed | exit 0 | round3/DSK-install-r2.log |
| 2026-12-12 21:40 | DSK-APP-build-r2 (3) | Started | | env -i npm_config_store_dir=/Users/normy/Library/pnpm/store PATH=<PATH> HOME=/private/tmp/ab808t/pkg-home TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ GITHUB_REPOSITORY=AutoByteus/autobyteus-workspace NO_TIMESTAMP=1 AUTOBYTEUS_BUILD_FLAVOR=personal PRISMA_CLI_BINARY_TARGETS=darwin-arm64,debian-openssl-1.1.x,debian-openssl-3.0.x CSC_IDENTITY_AUTO_DISCOVERY=false pnpm -C autobyteus-web build:electron:mac -- --arm64 |
| 2026-12-12 21:41 | DSK-APP-build-r2 | Checkpoint | typecheck PASS, inner frozen install and Prisma generation passed | round3/DSK-APP-build-r2.log |
| 2026-12-12 21:46 | DSK-APP-build-r2 (3) | Completed | exit 0 | round3/DSK-APP-build-r2.log |
| 2026-12-12 21:46 | DSK-verify (3) | Started | | env -i HOME=/private/tmp/ab808t/pkg-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ bash /private/tmp/ab808t/DSK-verify.sh |
| 2026-12-12 21:46 | DSK-verify (3) | Completed | exit 0 | round3/DSK-verify.log |
| 2026-12-12 21:46 | DSK-packaged-tests (3) | Started | | env -i HOME=/private/tmp/ab808t/pkg-home PATH=<PATH> TMPDIR=/var/folders/7w/9r4_s1_s42z3f7c136bpjf0r0000gn/T/ pnpm -C autobyteus-web test:nuxt tests/integration/product-license-packaging.integration.test.ts tests/integration/isolated-launch-marker.integration.test.ts --run --maxWorkers=2 |
| 2026-12-12 21:47 | DSK-packaged-tests (3) | Completed | exit 0 | round3/DSK-packaged-tests.log |
| 2026-12-12 21:47 | SKL-images (3) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/image-home TMPDIR=/private/tmp/ab808t AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab808d node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-images.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e |
| 2026-12-12 21:50 | SKL-images | Checkpoint | isolated VM installed (148152 ms), started (7466 ms); image pull | round3/SKL-images.log |
| 2026-12-12 21:54 | SKL-images (3) | Completed | exit 0 | round3/SKL-images.log |
| 2026-12-12 21:54 | DSK-APP-catalog | Started | | node J/dsk-app-catalog.mjs --extensions-repo=X --state-dir=D/desktop-catalog |
| 2026-12-12 21:54 | DSK-APP-catalog | Completed | ready | loopback 59432, pack SHA f873509f |
| 2026-12-12 21:54 | DSK-APP-start | Started | | isolated-app start --from-worktree --data-root /private/tmp/ab808i |
| 2026-12-12 21:54 | DSK-APP-start | Completed | started | DSK-APP/start.json |
| 2026-12-12 21:54 | DSK-APP-install (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs install --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 21:58 | DSK-APP-install (3) | Completed | exit 1 | round3/DSK-APP-install.log |
| 2026-12-12 21:58 | DSK-APP-panels (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs panels --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 21:58 | DSK-APP-panels (3) | Completed | exit 0 | round3/DSK-APP-panels.log |
| 2026-12-12 21:58 | DSK-APP-create-plain (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs create --name=Research --kind=plain --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:00 | DSK-APP-create-plain | Checkpoint | row cmp_a7c05643b6 + computer-download; VM c8ce75/c | live test app |
| 2026-12-12 22:00 | DSK-APP-create-plain (3) | Completed | exit 0 | round3/DSK-APP-create-plain.log |
| 2026-12-12 22:00 | DSK-APP-open-screen (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs screen --name=Research --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:00 | DSK-APP-open-screen (3) | Completed | exit 0 | round3/DSK-APP-open-screen.log |
| 2026-12-12 22:00 | DSK-APP-load (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t DOCKER_CONFIG=/private/tmp/ab808i/server-data/extensions/computer-engine/data/docker-config DOCKER_HOST=unix:///private/tmp/ab808i/server-data/vm/c8ce75/c/sock/docker.sock /private/tmp/ab808i/server-data/extensions/computer-engine/data/docker/docker load --input /private/tmp/ab808t/node-images.tar |
| 2026-12-12 22:01 | DSK-APP-load (3) | Completed | exit 0 | round3/DSK-APP-load.log |
| 2026-12-12 22:01 | DSK-APP-create-Lab (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs create --name=Lab --kind=autobyteus --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:01 | DSK-APP-create-Lab (3) | Completed | exit 0 | round3/DSK-APP-create-Lab.log |
| 2026-12-12 22:01 | DSK-APP-nodes-before-delete (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=before-delete --present=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:01 | DSK-APP-nodes-before-delete (3) | Completed | exit 0 | round3/DSK-APP-nodes-before-delete.log |
| 2026-12-12 22:01 | DSK-APP-stop-Lab (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs stop --name=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:01 | DSK-APP-stop-Lab (3) | Completed | exit 0 | round3/DSK-APP-stop-Lab.log |
| 2026-12-12 22:01 | DSK-APP-nodes-stopped (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=stopped --present=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:01 | DSK-APP-nodes-stopped (3) | Completed | exit 0 | round3/DSK-APP-nodes-stopped.log |
| 2026-12-12 22:01 | DSK-APP-open-Lab (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs open-autobyteus --name=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:02 | DSK-APP-open-Lab (3) | Completed | exit 1 | round3/DSK-APP-open-Lab.log |
| 2026-12-12 22:03 | DSK-APP-agents (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs agents --name=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:03 | DSK-APP-agents (3) | Completed | exit 0 | round3/DSK-APP-agents.log |
| 2026-12-12 22:03 | DSK-APP-delete-Lab (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs delete --name=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:03 | DSK-APP-delete-Lab (3) | Completed | exit 0 | round3/DSK-APP-delete-Lab.log |
| 2026-12-12 22:03 | DSK-APP-nodes-after-delete (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=after-delete --absent=Lab --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:03 | DSK-APP-nodes-after-delete (3) | Completed | exit 0 | round3/DSK-APP-nodes-after-delete.log |
| 2026-12-12 22:03 | DSK-APP-create-Notes (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs create --name=Notes --kind=autobyteus --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:03 | DSK-APP-create-Notes (3) | Completed | exit 0 | round3/DSK-APP-create-Notes.log |
| 2026-12-12 22:03 | DSK-APP-nodes-before-remove (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=before-remove --present=Notes --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:03 | DSK-APP-nodes-before-remove (3) | Completed | exit 0 | round3/DSK-APP-nodes-before-remove.log |
| 2026-12-12 22:03 | DSK-APP-remove-engine (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs remove-engine --present=Notes --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:04 | DSK-APP-remove-engine (3) | Completed | exit 0 | round3/DSK-APP-remove-engine.log |
| 2026-12-12 22:04 | DSK-APP-nodes-after-remove (3) | Started | | env -i HOME=/private/tmp/ab808t/isolated-home PATH=<PATH> TMPDIR=/private/tmp/ab808t node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-driver.mjs nodes --label=after-remove --absent=Notes --control-port=59455 --out=/private/tmp/ab808t/DSK-APP |
| 2026-12-12 22:04 | DSK-APP-nodes-after-remove (3) | Completed | exit 0 | round3/DSK-APP-nodes-after-remove.log |
| 2026-12-12 22:04 | DSK-APP-stop | Started | | isolated-app stop (test instance only) |
| 2026-12-12 22:04 | DSK-APP-stop | Completed | stopped; unlisted | DSK-APP/stop.json |
| 2026-12-12 22:05 | DSK-APP-receipts (3) | Started | | node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/dsk-app-receipts.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round3/DSK-APP |
| 2026-12-12 22:05 | DSK-APP-receipts (3) | Completed | exit 0 | round3/DSK-APP-receipts.log |
| 2026-12-12 22:06 | DSK-APP-cleanup | Started | | Check owned paths, VM and CLI; trash by exact name |
| 2026-12-12 22:06 | DSK-APP-cleanup | Completed | clean; removed from working paths | round3/DSK-APP/cleanup.log |
| 2026-12-12 22:33 | MERGE-env (4) | Checkpoint | incoming IR-006; no assigned dependency tree | IMP-54/55 |
| 2026-12-12 22:33 | MERGE-clone (4) | Started | | git clone -q --no-local --depth=3 --no-checkout --single-branch --no-tags -b codex/autobyteus-808-api-e2e /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e /private/tmp/ab808w |
| 2026-12-12 22:34 | MERGE-clone (4) | Completed | exit 0 | round4/MERGE-clone.log |
| 2026-12-12 22:34 | MERGE-checkout (4) | Started | | git checkout --quiet --detach 3d8ddd65d6 |
| 2026-12-12 22:35 | MERGE-checkout (4) | Completed | exit 0 | round4/MERGE-checkout.log |
| 2026-12-12 22:35 | MERGE-env (4) | Completed | DEC-044 grants frozen install only in W | SR-026, 786ec28d95 |
| 2026-12-12 22:35 | MERGE-deps (4) | Started | | pnpm install --frozen-lockfile --offline |
| 2026-12-12 22:35 | MERGE-deps (4) | Completed | exit 0 | round4/MERGE-deps.log |
| 2026-12-12 22:35 | MERGE-prepare (4) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/prepare TMPDIR=/private/tmp/ab808t pnpm -C autobyteus-server-ts test:integration:prepare |
| 2026-12-12 22:36 | MERGE-prepare (4) | Completed | exit 0 | round4/MERGE-prepare.log |
| 2026-12-12 22:36 | MERGE-int (4) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/int TMPDIR=/private/tmp/ab808t pnpm exec vitest run --maxWorkers=1 --no-watch --reporter=verbose tests/integration/application-backend/brief-package-team-prompt.integration.test.ts tests/integration/application-backend/brief-studio-agent-tool-mcp.integration.test.ts tests/integration/application-backend/brief-studio-imported-package.integration.test.ts tests/integration/application-backend/standalone-application-server.integration.test.ts tests/integration/application-backend/standalone-package-portable-defaults.integration.test.ts |
| 2026-12-12 22:36 | MERGE-int (4) | Completed | exit 0 | round4/MERGE-int.log |
| 2026-12-12 22:36 | MERGE-app (4) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/app TMPDIR=/private/tmp/ab808t pnpm exec vitest run --maxWorkers=1 --no-watch --reporter=verbose tests/e2e/applications/application-configuration.e2e.test.ts tests/e2e/applications/standalone-application-configuration.e2e.test.ts |
| 2026-12-12 22:37 | MERGE-app (4) | Completed | exit 0 | round4/MERGE-app.log |
| 2026-12-12 22:37 | AE-05-build (4) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/msp-home TMPDIR=/private/tmp/ab808t pnpm -C autobyteus-web build:mobile-web |
| 2026-12-12 22:37 | AE-05-build (4) | Completed | exit 0 | round4/AE-05-build.log |
| 2026-12-12 22:37 | AE-05 (4) | Started | | env -i PATH=<PATH> HOME=/private/tmp/ab808t/msp-home TMPDIR=/private/tmp/ab808t pnpm -C autobyteus-web test:e2e:mobile-shell --cases=MSP-83-1,MSP-83-2,MSP-83-3,MSP-83-4,MSP-83-5,MSP-83-6 --output-dir=/private/tmp/ab808t/AE-05 |
| 2026-12-12 22:40 | AE-05 (4) | Checkpoint | MSP-83-1 and -2 passed, -3 started | round4/AE-05.log |
| 2026-12-12 22:40 | AE-05 (4) | Completed | exit 0 | round4/AE-05.log |
| 2026-12-12 22:40 | MERGE-pins (4) | Started | | env -i HOME=/private/tmp/ab808t PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round4/MERGE-pins.sh /private/tmp/ab808d |
| 2026-12-12 22:42 | MERGE-pins (4) | Completed | exit 0 | round4/MERGE-pins.log |
| 2026-12-12 22:42 | CFA (4) | Started | | env -i HOME=/private/tmp/ab808t/cfa-home PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t/cfa-tmp AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab808d node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/cfa-merged.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions |
| 2026-12-12 22:46 | CFA (4) | Checkpoint | guest booted, dedicated Docker socket, two test shares, pulling desktop | round4/CFA.log |
| 2026-12-12 22:49 | CFA (4) | Checkpoint | 01…05 and 10 observed; live application ownership | round4/CFA.log |
| 2026-12-12 22:52 | CFA (4) | Checkpoint | 06 and 11 passed, idle sweep in progress | round4/CFA.log |
| 2026-12-12 22:54 | CFA (4) | Completed | exit 0 | round4/CFA.log |
| 2026-12-12 22:54 | SKL-09 (4) | Started | | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/SKL bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/probes/api-e2e/skl-09-merged.sh |
| 2026-12-12 22:58 | SKL-09 (4) | Checkpoint | current engine installed; live kept Research | round4/SKL-09.log |
| 2026-12-12 23:00 | SKL-09 (4) | Completed | exit 0 | round4/SKL-09.log |
| 2026-12-12 23:00 | MERGE-cleanup (4) | Started | | inspect owned test processes, paths, evidence |
| 2026-12-12 23:00 | MERGE-cleanup (4) | Completed | case processes and active paths gone | round4/MERGE-cleanup.log |
| 2026-12-12 23:17 | MERGE-clone (5) | Started | | git clone -q --no-local --depth=3 --no-checkout --single-branch --no-tags -b codex/autobyteus-808-api-e2e /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e /private/tmp/ab808w |
| 2026-12-12 23:18 | MERGE-clone (5) | Completed | exit 0 | round5/MERGE-clone.log |
| 2026-12-12 23:18 | MERGE-checkout (5) | Started | | git checkout --quiet --detach 38db0eeebc |
| 2026-12-12 23:19 | MERGE-checkout (5) | Completed | exit 0 | round5/MERGE-checkout.log |
| 2026-12-12 23:19 | MERGE-deps (5) | Started | | env -i HOME=/Users/normy PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/MERGE-deps.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder |
| 2026-12-12 23:19 | MERGE-deps (5) | Completed | exit 5 | round5/MERGE-deps.log |
| 2026-12-12 23:19 | MERGE-deps-r2 (5) | Started | | env -i HOME=/Users/normy PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/MERGE-deps-r2.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder |
| 2026-12-12 23:19 | MERGE-deps-r2 (5) | Completed | exit 1 | round5/MERGE-deps-r2.log |
| 2026-12-12 23:20 | MERGE-deps-r3 (5) | Started | | env -i HOME=/Users/normy PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/MERGE-deps-r3.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder |
| 2026-12-12 23:20 | MERGE-deps-r3 (5) | Completed | exit 0 | round5/MERGE-deps-r3.log |
| 2026-12-12 23:20 | DELEGATION (5) | Started | | bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/DELEGATION.sh |
| 2026-12-12 23:20 | DELEGATION (5) | Completed | exit 0 | round5/DELEGATION.log |
| 2026-12-12 23:20 | MERGE-pins (5) | Started | | env -i HOME=/private/tmp/ab808t PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/MERGE-pins.sh /private/tmp/ab808d |
| 2026-12-12 23:22 | MERGE-pins (5) | Completed | exit 0 | round5/MERGE-pins.log |
| 2026-12-12 23:22 | PANEL (5) | Started | | env -i HOME=/private/tmp/ab808t/panel-home PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t/panel-tmp AUTOBYTEUS_COMPUTER_ENGINE_DOWNLOADS=/private/tmp/ab808d node /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round5/PANEL.mjs /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions |
| 2026-12-12 23:23 | PANEL (5) | Checkpoint | pins verified, test guest first boot; waiting for SSH | round5/PANEL.log |
| 2026-12-12 23:25 | PANEL (5) | Checkpoint | isolated VM ready, 0 shares, pulling desktop by digest | round5/PANEL.log |
| 2026-12-12 23:27 | PANEL (5) | Completed | exit 0 | round5/PANEL.log |
| 2026-12-12 23:28 | MERGE-cleanup (5) | Started | | inspect processes, test ports, scratch and evidence |
| 2026-12-12 23:28 | MERGE-cleanup (5) | Completed | case resources and active scratch gone | round5/MERGE-cleanup.log |
| 2026-12-12 23:57 | V4-clone (6) | Started | | git clone -q --shared --no-checkout --single-branch --no-tags -b codex/autobyteus-808-api-e2e /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e /private/tmp/ab808w |
| 2026-12-12 23:57 | V4-clone (6) | Completed | exit 0 | round6/V4-clone.log |
| 2026-12-12 23:57 | V4-checkout (6) | Started | | git checkout --quiet --detach b107081ab4 |
| 2026-12-12 23:57 | V4-checkout (6) | Completed | exit 0 | round6/V4-checkout.log |
| 2026-12-12 23:57 | V4-deps (6) | Started | | env -i HOME=/Users/normy PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round6/V4-deps.sh /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-share-any-folder |
| 2026-12-12 23:58 | V4-deps (6) | Completed | exit 0 | round6/V4-deps.log |
| 2026-12-12 23:58 | V4-build (6) | Started | | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t COREPACK_HOME=/private/tmp/ab808t/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false pnpm -C autobyteus-server-ts run build:full |
| 2026-12-12 23:58 | V4-build (6) | Completed | exit 0 | round6/V4-build.log |
| 2026-12-12 23:58 | CEL-01 (6) | Started | | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t COREPACK_HOME=/private/tmp/ab808t/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/CEL pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/computer-engine-live.e2e.test.ts -t CEL-01 \( --no-watch --reporter=verbose |
| 2026-12-12 23:58 | CEL-01 (6) | Completed | exit 0 | round6/CEL-01.log |
| 2026-12-12 23:58 | MERGE-pins (6) | Started | | env -i HOME=/private/tmp/ab808t PATH=<PATH> bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round6/MERGE-pins.sh /private/tmp/ab808d |
| 2026-12-13 00:00 | MERGE-pins (6) | Completed | exit 0 | round6/MERGE-pins.log |
| 2026-12-13 00:00 | SKL-03 (6) | Started | | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t COREPACK_HOME=/private/tmp/ab808t/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/SKL bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round6/SKL-03.sh |
| 2026-12-13 00:00 | SKL-03 (6) | Checkpoint | verified offer: computer-engine 1.0.0, notInstalled, notAvailableReason null | round6/SKL-03.log |
| 2026-12-13 00:02 | SKL-03 (6) | Completed | exit 1 | round6/SKL-03.log |
| 2026-12-13 00:03 | SKL-03-r2 (6) | Started | | env -i HOME=/private/tmp/ab808t/home-SKL PATH=<PATH> USER=normy LOGNAME=normy TMPDIR=/private/tmp/ab808t COREPACK_HOME=/private/tmp/ab808t/corepack COREPACK_ENABLE_NETWORK=0 npm_config_offline=true npm_config_manage_package_manager_versions=false RUN_COMPUTER_ENGINE_LIVE_E2E=1 COMPUTER_ENGINE_LIVE_E2E_PACKAGE=/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-extensions/computer-engine COMPUTER_ENGINE_LIVE_E2E_DOWNLOADS=/private/tmp/ab808d COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=/private/tmp/ab808t/SKL-r2 bash /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-808-api-e2e/tickets/in-progress/autobyteus-808-share-any-folder/evidence/api-e2e/round6/SKL-03-r2.sh |
| 2026-12-13 00:03 | SKL-03-r2 (6) | Checkpoint | test disk /Volumes/sklf4ae48 attached, offer verified | round6/SKL-03-r2.log |
| 2026-12-13 00:06 | SKL-03-r2 (6) | Checkpoint | installed 4 ready, server identical; temp 400 vs disk 200; started creating the plain computer | SKL-02.json, SKL-01-access.json |
| 2026-12-13 00:08 | SKL-03-r2 (6) | Completed | exit 0 | round6/SKL-03-r2.log |
| 2026-12-13 00:08 | V4-cleanup (6) | Started | | inspect processes, disk, guest teardown and scratch |
| 2026-12-13 00:08 | V4-cleanup (6) | Completed | case resources and active scratch gone | round6/V4-cleanup.log |
