# API/E2E Test Progress — autobyteus-661 T-3

Read it first whenever the run is picked up again. Only add rows. All runs are in API/E2E's clone `/tmp/661-api/clone` at b59628b4bf.

- Execution coverage report: `api-e2e-execution-coverage-report.md`; planned cases: `api-e2e-coverage-investigation.md`.

| Time | Case ID | Event | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-11-27 09:28 | setup | Completed | — | clone b59628b4bf, frozen install, prepare:source, build OK |
| 2026-11-27 09:41 | API-01/02 | Completed | Pass | new e2e file run 2: 5/5 (run 1: one expectation of mine wrong: Pair again keeps the row's name) |
| 2026-11-27 09:59 | API-03 | Completed | Pass | released 1.5.14-beta.7 → this package on the same volumes; ledger SUCCEEDED once; Pair again; second start unchanged; cleaned up |
| 2026-11-27 10:12 | API-04 | Completed | Pass | D-1, D-2a-control, D-2a, D-2b (runs 1–2 failed in the probe: desk path through the /tmp symlink, fixed) |
| 2026-11-27 10:14 | API-05 | Started | — | whole server E2E, env -i, fresh HOME; /tmp/661-api/e2e-full.log |
| 2026-11-27 10:39 | API-05 | Completed | Pass | 126 files pass; 3 suites needed test:integration:prepare (my setup), rerun 12/12 |
| 2026-11-27 10:39 | API-06 | Started | — | server test:unit then test:integration in the clone |
| 2026-11-27 10:59 | API-06 | Completed | Pass | unit 1101 files / 9199 tests; integration 93 files / 534 tests |
| 2026-11-27 10:59 | API-07 | Started | — | demo coverage spec + prepare-demo-web.sh --build + build:mobile-web, clone |
| 2026-11-27 11:01 | API-07 | Completed | Pass | demo answers all 259 operations; spec 8/8 on rerun (first run: no .nuxt yet); phone bundle rebuilt |
| 2026-11-27 11:01 | API-08 | Started | — | fresh clone /tmp/661-api/fresh at b59628b4bf; frozen install; build:electron:mac --arm64; verify steps |
| 2026-11-27 11:09 | API-08 | Completed | Pass | frozen install; build exit 0, typecheck PASS; Prisma + terminal runtime verify PASS |
| 2026-11-27 11:26 | T-4 setup | Completed | — | round 2 (slice T-4): clone /tmp/661-api/clone4 at 1bd18104ff, frozen install, prepare:source, build, test:integration:prepare |
| 2026-11-27 11:29 | API-T4-09 | Started | — | build-only release run 45990822513 on the pushed head 1bd18104ff (pushed by implementation; nothing pushed by me) |
| 2026-11-27 11:50 | API-T4-01 | Completed | Pass | new private-network two-server e2e: gated 8/8, ungated 7 + 1 skipped (runs 1–2: my test's setup and assertions, fixed); server typecheck PASS at baseline |
| 2026-11-27 11:52 | API-T4-02 | Completed | Pass | gated real mDNS 1/1 |
| 2026-11-27 11:53 | API-T4-03 | Started | — | whole server E2E at 1bd18104ff + new files; /tmp/661-api/t4-e2e-full.log |
| 2026-11-27 12:56 | API-T4-03 | Completed | Pass | 130 files passed, 587 tests |
| 2026-11-27 12:59 | API-T4-04 | Completed | Pass | integration 93 files / 534 tests |
| 2026-11-27 12:59 | API-T4-05 | Started | — | fresh clone at 1bd18104ff; frozen install; build:electron:mac; verify steps |
| 2026-11-27 12:59 | API-T4-09 | Completed | Pass | run 45990822513 success on all five targets |
| 2026-11-27 13:06 | API-T4-05 | Completed | Pass | frozen install; build exit 0, typecheck PASS; Prisma + terminal runtime verify PASS |
| 2026-11-27 13:13 | API-T4-01 | Completed | Pass | CRR-006 T4-TR-001 fix: PN-03 never turns the local switch on; rerun gated 8/8, ungated 7+1 skipped; typecheck PASS |
| 2026-11-27 15:14 | T-2 setup | Completed | — | round 3 (slice T-2): clone /tmp/661-api/t2/net at autobyteus-network 290a655; README build; separate testcontrol harness (probe) |
| 2026-11-27 15:15 | API-T2-01 | Completed | Pass | vet, gofmt, go test ./... (program 21.8 s) |
| 2026-11-27 15:19 | API-T2-02 | Completed | Pass | built binary B-01…B-14 run 2: 55/55 (run 1: my B-08c check compared JSON-escaped text) |
| 2026-11-27 15:21 | API-T2-03 | Completed | Pass | auth key K-01…K-06: 8/8 (TS_AUTHKEY in env ignored; no key in --verbose log) |
| 2026-11-27 15:22 | API-T2-05 | Started | — | node clone /tmp/661-api/clone5 at 0fffb7cabf, frozen install, prepare:source, build |
| 2026-11-27 15:33 | API-T2-05 | Completed | Pass | two real servers + real program R-01…R-07: 7/7 on a fresh network (run 1: 6/7, my R-04 expected B's code; the asker gets PEER_PAIRING_REFUSED as PRQ-05 defines) |
| 2026-11-27 15:45 | API-T2-04 | Completed | Pass | five tagged builds; no logtail uploader linked; amd64 has tlsdial's host constant (O-2); notices 2395 lines |
| 2026-11-27 15:50 | API-T2-06 | Completed | Pass | cmd/autobyteus-network/main_test.go + program_test online; native + amd64 pass; three mutations caught; committed 4d0d80b (local); all packages ok at 4d0d80b |
| 2026-11-30 06:30 | IR-006 setup | Completed | — | clone /tmp/661-api/t2r/net at autobyteus-network 417ddfa; harness + /rename; node clone /tmp/661-api/clone6 at 303c81c92b built |
| 2026-11-30 06:32 | API-T2-11 | Completed | Pass | vet, gofmt, go test ./... all ok (cmd incl. process + guard tests), race ok |
| 2026-11-30 06:33 | API-T2-12/13 | Completed | Pass | CI 46359491043 green on 3 OSs; untagged exit 1 before anything, tagged unchanged |
| 2026-11-30 06:34 | API-T2-14 | Completed | Pass | shared-in on the binary S-01…S-07: 7/7 |
| 2026-11-30 06:40 | API-T2-15 | Completed | Pass | two real servers R-01…R-08: 8/8 on a fresh network (run 1: my R-08 left A and B paired; Found lists only unpaired nodes) |
| 2026-11-30 | merge check | Completed | Pass | c28efc3e4e fresh clone: PN gated 8/8, ungated 7+1 skipped; PRQ 5/5; remote-delegation 61/61; ULP 2/2; real-program probe 8/8 |
| 2026-11-30 09:00 | T-7 setup | Completed | — | clone /tmp/661-api/t7/clone at 025024419c; build; linux/arm64 server package; launcher at 17cb3dc5b8; docker shim (self-test refusals) |
| 2026-11-30 09:10 | API-T7-03 | Completed | Pass | pwsh 7 (Linux container) parses all six .ps1 |
| 2026-11-30 09:25 | API-T7-01 | Completed | Pass | built server N-01…N-19 (runs 1–4: my /tmp symlink, socket path length, LAN base URL) |
| 2026-11-30 09:30 | API-T7-04 | Completed | Pass | Windows run 46385497999 judged (DEC-661-03 b) |
| 2026-11-30 09:58 | API-T7-05 | Completed | Pass | real launcher on real Docker L-01…L-08 19/19 (run 1: my L-07 wait check) |
| 2026-11-30 10:08 | API-T7-06 | Completed | Pass (2 blocked) | running-runs 1/1; github-private blocked (vault GitHub token 401); sandbox-live 5/8 |
| 2026-11-30 10:12 | API-T7-02 | Completed | Pass | launcher suites 64, 3 skipped (run 1: READMEs not extracted) |
| 2026-11-30 10:20 | API-T7-06 | Completed | Pass (1 blocked) | sandbox-live rerun with the documented HOME + SBX-05 fix: 7/8; SBX-01 blocked (vault OpenAI key expired) |
| 2026-11-30 10:50 | API-T7-07 | Completed | Pass | packaged desktop Needs connecting D-00…D-07 9/9 |
| 2026-11-30 10:55 | cleanup | Completed | — | test nodes, images, isolated instance removed; founder nodes and :beta unchanged; server typecheck at baseline |
| 2026-11-30 11:20 | T-6 setup | Completed | — | clone at 46c1160a6d; packaged app; testcontrol; stack (B joined, C, E); D1 joined through the real program |
| 2026-11-30 11:25 | API-T6-P01…P07 | Completed | Pass | the proxy in a packaged app (listed → relay with B's node ID; unlisted / Off / program dead → DIRECT; in-app browser no PAC; no credential to others) |
| 2026-11-30 11:35 | CR-T2-001 | Completed | Fail (T-2) | the program's signIn during a restart's reconnect drops the membership; reproduced on the bare binary; sent to /code_reviewer |
| 2026-11-30 11:47 | API-T6-F01 | Completed | **Fail** | F-T6-01: Add node / Found → Control at a private address → "fetch failed" (main-process fetch bypasses the PAC); sent to /code_reviewer |
| 2026-11-30 11:50 | API-T6-R22a/b | Completed | Fail (F-T6-02); rest preliminary | Controlled by across D1/D2 as specified; the revoked D2 shows "Not reachable." and raw 401; F-T6-02 sent |
| 2026-11-30 12:05 | CR-T2-001 rerun | Completed | Pass | 36ff2d7: bare binary ALREADY_JOINED + reaches B; desktop Off → On keeps the membership |
| 2026-11-30 12:20 | T-6 others | Completed | preliminary | create/used/expiry (server), CR-T6-001 + Pair by address, Remove, migrated Pair again, MN 8/8, ND 5/5, repository checks: all on 46c1160a6d, after the Fail (process error) |
| 2026-11-30 12:35 | T-6 | Stopped | — | at the founder's request: no further T-6 checks until the CR-T6-002/003/004 fix passes review; instances, stack, test networks, migrated-data containers and volumes removed |
| 2026-11-30 13:36 | T-5 setup | Completed | — | clone 5b4d6fda4a (server + packaged app); extensions 56b006b npm test 19/19; program 36ff2d7; test catalog and program folders; testcontrol |
| 2026-11-30 13:38 | API-T5-I01…I03 | Completed | Pass | placeholders refuse (nothing downloaded); mismatch installs nothing; developer folder installs the binary only, start flags |
| 2026-11-30 13:41 | API-T5-S01/S02 | Completed | Pass | page sign-in (http link refused, never logged), joined; Leave; refused key, never logged |
| 2026-11-30 13:46 | API-T5-F01 | Completed | **Fail** | F-T5-01: signIn after a refused key → NO_SIGN_IN_LINK until restart; reproduced on the bare program |
| 2026-11-30 13:48 | T-5 | Stopped | — | at the Fail; instance, catalog server, test networks removed |
| 2026-11-30 14:02 | T-6 round 8 setup | Completed | — | clone 7815fdf636 (server + packaged app); program 36ff2d7; testcontrol; stack; D1 joined (relay) |
| 2026-11-30 14:10 | API-T6R-01…04 | Completed | Pass | F-T6-01 resolved: Found → Control, the window, Remove (revoke via relay) and Add node by code, all at 100.64.0.1:8000 |
| 2026-11-30 14:18 | API-T6R-06/08 | Completed | Pass | revoked D2: row Needs connecting (code box, no Pair); a new code restores control |
| 2026-11-30 14:20 | API-T6R-07 | Completed | **Fail** | F-T6-03: D2's window on B still shows raw "Received status code 401" (also after reload), no approved text |
| 2026-11-30 14:24 | T-6 round 8 | Stopped | — | at the Fail; instances, stack and test network removed |
| 2026-11-30 14:14 | API-T5-F01r/k | Completed | Pass | program 4d9d0f7, guarded: signIn after a refused key gives testcontrol's link and joins; refused then valid key joins; no Tailscale attempt (the guard stopped 36ff2d7's stray login) |
| 2026-11-30 14:20 | API-T5-F01p | Completed | Pass | packaged desktop, real extension, guarded wrapper: key refused → Sign in instead → testcontrol link → joined |
| 2026-11-30 14:21 | API-T5-CR/SD | Completed | Pass (O-T5-1/2) | crash restart with redaction and backoff; stop during start leaves no program |
| 2026-11-30 14:25 | API-T5-XSS/2N | Completed | Pass | an HTML machine name shown as text; two nodes with the real extension, paired over the private network |
| 2026-11-30 14:30 | API-T5-17n | Completed | Pass | REQ-017 node side: possiblyBlocked (notice + advice + row), offline, cleared |
| 2026-11-30 14:32 | API-T5-OU | Completed | Pass | main refuses non-https links, never logs them |
| 2026-11-30 14:34 | API-T5-17w | Moved | — | needs a controlled private-address row (F-T6-01 fix); run in the T-6 round on e11b9b3545 |
| 2026-11-30 14:50 | T-6 round 10 setup | Completed | — | clone e11b9b3545; packaged app; program 4d9d0f7 guarded; stack; D1 joined |
| 2026-11-30 14:58 | API-T6C-01/02 | Completed | Pass | F-T6-03 resolved: approved text, no raw status, also after reload; never-connected window too |
| 2026-11-30 15:02 | API-T6C-03/04 | Completed | Pass | 20 s timeout; plain-words causes (Add node, row Connect) |
| 2026-11-30 15:08 | API-T6C-05 | Completed | Pass | timeout (real) and 5xx (fake node) keep the credential; 401 INVALID forgets it |
| 2026-11-30 15:12 | API-T6C-06 | Completed | Pass | T-5 REQ-017 window side: main window and C's window classify B against the embedded node's machines |
| 2026-11-30 15:16 | API-T6C-07 | Completed | **Fail** | F-T6-04: own peers labelled "Teammate" / "you's node" |
| 2026-11-30 15:18 | T-6 round 10 | Stopped | — | at the Fail; instances, stack and test network removed |
| 2026-11-30 15:10 | API-T5-R3a/b | Completed | Pass | extensions 5c6380a: Off text after a stop during start; the open page shows a new machine in 7.4 s |
| 2026-11-30 15:55 | T-6 round 12 setup | Completed | — | clone 079f5a4cdc; packaged app; harness /sameuser; stack; D1 joined |
| 2026-11-30 15:58 | API-T6D-01/02 | Completed | Pass | F-T6-04 resolved: own line for E and B, no owner actions; F (own account) "Teammate · user-3@…'s node"; no "you's" |
| 2026-11-30 16:00 | API-T6D-03 | Completed | Pass | Create access code shown; used in 1.5 s via D1's real exchange |
| 2026-11-30 16:03 | API-T6D-05/06 | Completed | Pass | CR-T6-001 192.168.2.158:<E port> + Pair by address accepted; Remove on loopback revokes |
| 2026-11-30 16:06 | API-T6D-07 | Completed | Pass | migrated data: Paired before the update → Pair again → accepted |
| 2026-11-30 16:08 | API-T6D-08 | Completed | Pass | MN 8/8, ND 5/5 |
| 2026-11-30 16:17 | API-T6D-09 | Completed | **Fail** | F-T6-05: private-network-resolver.test.ts NAS-08 stale (possiblyBlocked); web 399/3118 and typechecks pass |
| 2026-11-30 16:18 | T-6 round 12 | Stopped | — | at the Fail; expiry wait stopped; instances, stack, F, containers and volumes removed |
| 2026-11-30 16:25 | F-T6-05 fix | Completed | Pass | 7c51154e41: NAS-08 possiblyBlocked [] + joined case; mutation caught; four server folders 172/172; typecheck at baseline |
| 2026-11-30 16:52 | API-T6E-02 | Completed | Pass | expiry panel on D3: "This code expired." at +3 s; setup code 401 afterwards |
| 2026-11-30 17:18 | API-T6F-01 | Completed | Pass | 8faf971b83: server suites 61 files / 420 tests; typecheck at baseline; peer-client.ts 498 lines |
| 2026-11-30 18:30 | API-T6F-02..04 | Completed | Pass | REQ-017 node side on D1 + B: possiblyBlocked, offline, cleared by an answer; row texts unchanged. Notice not rerun (stand-in extension) |
| 2026-11-30 | API-MERGE-IR010 setup | Started | — | Prepare isolated clone at 2ef65ec167 and built server |
| 2026-11-30 | API-MERGE-IR010 setup | Completed | Pass | clone 2ef65ec167 frozen install, prepare, build, integration prerequisites |
| 2026-11-30 | API-MERGE-IR010 peer/restore | Started | — | clean HOME, scripted AGY; private-network relay, pairing, own-stream, work-journal restore |
| 2026-11-30 | API-MERGE-IR010 peer/restore | Completed | Pass | 4 files / 16 tests passed (79.36 s): PN 8/8, PRQ 5/5, own-stream 2/2, work-journal-restore 1/1 |
| 2026-11-30 | API-MERGE-IR010 remote-delegation | Completed | Pass | remote-delegation-two-server.e2e.test.ts 61/61 passed (817.66 s, clean HOME, scripted AGY) |
| 2026-11-30 | API-MERGE-IR010 server-targeted | Completed | Pass | 50 files / 360 passed \| 1 skipped (52.00 s): os-file-event-probe 4/4, private-network/node-access/remote-collaboration units, node-access e2e, PN ungated 7+1 |
| 2026-11-30 | API-MERGE-IR010 web-checks | Completed | Pass | codegen:check pass; demoInventory, app-font-size-fixed-px-audit, components/settings/nodes: 12 files / 99 passed (13.72 s) |
| 2026-12-01 10:28 | Round 16 setup | Started | — | clone 426d1b06e8 + base v1.5.15-beta.4 (env -i, safety rule) |
| 2026-12-01 10:29 | API-PC-01 | Started | — | network cd8421a vet/gofmt/go test on this Mac |
| 2026-12-01 10:31 | API-PC-01 | Completed | Pass | 6 packages ok; listener step + peer-API guard pass; mutation (no ts_omit_peerapiserver, guard off) → FAIL "listens on 0.0.0.0:58436, beyond loopback" |
| 2026-12-01 10:33 | API-PC-02 | Completed | Pass | CI 46578636079 on cd8421afd7: success (ubuntu-24.04, macos-15, windows-2022, Build every platform) |
| 2026-12-01 10:35 | Round 16 setup | Completed | — | clone 426d1b06e8 install/prepare/build/integration prerequisites; base v1.5.15-beta.4 server build; program cd8421a built with the release tags |
| 2026-12-01 10:38 | API-PC-03/04/05 | Started | — | first attempt invalid (env -i PATH lacked pnpm; no nuxi prepare): environment, not product; rerun |
| 2026-12-01 10:43 | API-PC-03 | Completed | Pass | server 142 files / 1099 passed, 1 skipped |
| 2026-12-01 10:43 | API-PC-04 | Completed | Pass | web 129 files / 949 passed; codegen current |
| 2026-12-01 10:43 | API-PC-05 | Completed | Pass | one-click E2E 1/1; old connector → FAIL "expected [] to include 100.64.0.2:8000"; restored clean |
| 2026-12-01 10:44 | API-PC-07, API-PC-06 | Started | — | upgrade (base beta.4), PN gated, pairing + ported, remote delegation |
| 2026-12-01 10:44 | API-PC-07 | Completed | Pass | upgrade UP-001/UP-002 2/2 on base v1.5.15-beta.4; ledgers: 20261130_message_sender_marks then 20261201_peers_to_node_keys SUCCEEDED on alpha and beta; peers.json without peerSecret, address; .env without ENABLE_REMOTE_COLLABORATION |
| 2026-12-01 10:44 | API-PC-06 (PN gated) | Completed | Pass | 8/8 |
| 2026-12-01 10:46 | API-PC-08 | Completed | Pass | MN-01…08, MN-P (as written) |
| 2026-12-01 10:47 | API-PC-06 (pairing + ported) | Completed | Pass | 6 files / 16 tests |
| 2026-12-01 10:48 | API-PC-09 | Completed | Pass | message-sender probe D-001…D-004, O-001, O-002, P-001 |
| 2026-12-01 10:52 | API-PC-08 (MN-P + squeezed-text check) | Completed | **Fail** | F-PC-01: This node → Private network line squeezed beside "Set up Private Network" at 800 px: en default 145 px/9 lines, large 107/14, extra-large 69/20; zh-CN extra-large 149/7 |
| 2026-12-01 11:04 | API-PC-06 (remote delegation) | Completed | Unclear | 59/61: RC-10 ("previous session was still shutting down"), RC-57 (EPIPE on a forged piece) during another agent's load test (load ~300); rerun |
| 2026-12-01 10:59 | API-PC-10 setup | Completed | — | test network, stack (B joined 100.64.0.1), packaged D1 joined (abx-desk-a), PAC through the relay; app restart (v1.5.15-beta.6) interrupted the tool call after the bring-up finished |
| 2026-12-01 11:20 | API-PC-10 | Completed | Pass | row Pair 6 s; both records keep the other machine (TESTCTRL…01/…02) and private address; available both ways; no direct connection; program listeners loopback only |
| 2026-12-01 11:21 | API-PC-10 cleanup | Completed | — | D1 stopped, stack stopped, test network stopped; 0 processes left |
| 2026-12-01 11:21 | API-PC-06 (remote delegation rerun) | Started | — | whole file, env -i |
| 2026-12-01 11:35 | API-PC-06 (remote delegation rerun) | Completed | Pass | 61/61 (RC-10, RC-57 pass); first run's 2 failures were load timing |
| 2026-12-01 11:36 | Round 16 | Completed | **Fail** | F-PC-01 (MN-P); everything else Pass |
| 2026-12-01 12:40 | Round 17 setup | Started | — | clone → 35f360dedb (lockfile unchanged), server build, nuxi prepare; packaged app in its own clone |
| 2026-12-01 12:42 | API-PC-03r | Completed | Pass | server delta 26 files / 147 tests |
| 2026-12-01 12:43 | API-PC-04r | Completed | Pass | web delta 32 files / 184 tests; localization-boundary, localization-literals, web-boundary guards pass |
| 2026-12-01 12:45 | API-PC-08 | Completed | Pass | MN-01…08, MN-P: 12 combinations, pairs per unpaired row [1], squeezed 0 |
| 2026-12-01 12:45 | API-PC-11 | Completed | Pass | fixture layout probe: 15 states, 800 stacked / 1440 side by side; 1440 has single-line texts under 40% (not squeezed; rule asserted at 800 only) |
| 2026-12-01 12:50 | API-PC-08m | Started | — | MN-P rule tightened to wrapped text; mutation with the pre-fix card, then green run |
| 2026-12-01 12:50 | API-PC-08m | Completed | Pass | pre-fix card → MN-P Fail on the 4 round-16 findings; 35f360dedb with the tightened rule → 9/9 |
| 2026-12-01 13:00 | API-PC-12 (first run) | Stopped | — | Connect stored a credential → macOS Keychain prompt (fresh HOME); D1 main blocked in SecItemAdd; D1 killed at once, no prompt left on screen |
| 2026-12-01 13:22 | API-PC-12 | Completed | Pass | Needs connecting at 800/1440: only Connect, no row Pair, line without button; no SecurityAgent |
| 2026-12-01 13:24 | Round 17 | Completed | Pass | 94% |
| 2026-12-01 20:58 | Round 18 setup | Completed | — | fresh clone 143bb50790 (/tmp was cleared by a reboot): frozen install, server build, integration prerequisites, nuxi prepare, phone bundle |
| 2026-12-01 21:11 | API-M4-01…06 | Completed | Pass | typecheck+guards+Nodes specs; nodes probe incl. MN-C2; message sender 5/5; conversation order 33/33; phone MSP-105/688-1 Pass, 124/685-2/685-3 failed after MSP-688-1 (selection) |
| 2026-12-01 21:20 | API-M4-05 | Completed | Pass | MSP-124, MSP-685-2, MSP-685-3 alone |
| 2026-12-01 21:25 | RC whole file | Stopped | — | not needed: file and peer routes unchanged by merge 4; round 16 61/61 holds |
| 2026-12-01 21:30 | Round 18 | Completed | Pass | 94% |
