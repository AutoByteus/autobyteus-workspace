# Test progress
See api-e2e-execution-coverage-report.md and api-e2e-coverage-investigation.md
| Time | ID | Event | Result | Note |
|---|---|---|---|---|
| Mon Dec 21 11:37:17 CET 2026 | API-01 | Started | | Review reuse |
| Mon Dec 21 11:37:43 CET 2026 | API-01 | Completed | Pass | limited reuse |
| Mon Dec 21 11:37:43 CET 2026 | API-02 | Started | | update documented GraphQL callers |
| Mon Dec 21 11:38:46 CET 2026 | API-02 | Checkpoint | | Missing fixture keyrings, ported upstream fix; repeat |
| Mon Dec 21 11:39:46 CET 2026 | API-02 | Checkpoint | | SB passed. AR-882 observed previous check completion; wait for recheck. |
| Mon Dec 21 11:40:44 CET 2026 | API-02 | Completed | Pass | 3 SB + 15 AR |
| Mon Dec 21 11:40:44 CET 2026 | API-03 | Started | | four scripted CLIs |
| Mon Dec 21 11:43:10 CET 2026 | API-03 | Completed | Pass | all four |
| Mon Dec 21 11:43:10 CET 2026 | API-04 | Started | | build current server and prepare Brief Studio |
| Mon Dec 21 11:44:11 CET 2026 | API-04 | Checkpoint | | Built. High load, start narrow key-vault no-key check |
| Mon Dec 21 11:44:30 CET 2026 | API-04 | Checkpoint | | Missing-key pass; targeted AAR |
| Mon Dec 21 11:46:40 CET 2026 | API-04 | Checkpoint | | AAR-01 stale keyword scan updated; rerun |
| Mon Dec 21 11:47:11 CET 2026 | API-04 | Checkpoint | | AAR pass, single running-agents file |
| Mon Dec 21 11:47:42 CET 2026 | API-04 | Checkpoint | | RA 4 passed; single update-notifications file |
| Mon Dec 21 11:48:15 CET 2026 | API-04 | Completed | Pass | deterministic only |
| Mon Dec 21 11:48:15 CET 2026 | API-05 | Started | | single WS case |
| Mon Dec 21 11:49:01 CET 2026 | API-05 | Checkpoint | | WS return passed. Extend through expiry and replay |
| Mon Dec 21 11:49:37 CET 2026 | API-05 | Completed | Pass | real command chain |
| Mon Dec 21 11:49:37 CET 2026 | API-06 | Started | | gates |
| Mon Dec 21 13:46:40 CET 2026 | API-06 | Checkpoint | | Gate batch finished through codegen. Paused at Solution Designer request for origin/personal merge. No running check. Resume only on new package; reassess against merge plan. |
| Mon Dec 21 18:03:39 CET 2026 | API-03 | Started |  | Redesign: product HTTP/WS + PTY, four providers |
| Mon Dec 21 18:05:48 CET 2026 | API-03 | Checkpoint |  | Login seen as duplicate; fixture still used old folder name. Updated to agent-runtime-accounts |
| Mon Dec 21 18:05:48 CET 2026 | API-05 | Started |  | WS turns with opaque identity |
| Mon Dec 21 18:06:36 CET 2026 | API-03 | Completed | Pass | 4 providers via WebSocket; duplicate, Use, expired, removal |
| Mon Dec 21 18:06:36 CET 2026 | API-05 | Completed | Pass | 5 turns including late limit, Continue, expiry and replay |
| Mon Dec 21 18:06:36 CET 2026 | API-02 | Started |  | Default PTY and privacy scans |
| Mon Dec 21 18:07:27 CET 2026 | API-02 | Checkpoint |  | 17/18 passed; installed, unread state now CHECKING on SB-01. Assert checkInProgress=false. |
| Mon Dec 21 18:07:38 CET 2026 | API-02 | Completed | Pass | 15 AR and 3 SB |
| Mon Dec 21 18:07:38 CET 2026 | API-04 | Started |  | AAR GraphQL + MCP |
| Mon Dec 21 18:11:07 CET 2026 | API-04 | Checkpoint |  | AAR 7 passed; build, running agents and notification consumers |
| Mon Dec 21 18:12:19 CET 2026 | API-04 | Completed | Pass | AAR 7, build and RA+notifications 7. Relay separately. |
| Mon Dec 21 18:12:53 CET 2026 | API-11 | Started |  | Additional terminal/refusal/identity coverage |
| Mon Dec 21 18:13:24 CET 2026 | API-11 | Checkpoint |  | 7/8; last no-email login on existing line needs signedIn expectation not helper default added |
| Mon Dec 21 18:13:47 CET 2026 | API-11 | Completed | Pass | WS gate and discard, changed identities, unshared and corrupt refusals |
| Mon Dec 21 18:13:52 CET 2026 | API-08 | Started |  | Real Settings, two disposable nodes with scripted vendors, Chrome |
| Mon Dec 21 18:16:03 CET 2026 | API-08 | Checkpoint |  | ARP-12 reported list overflow on resize with active zh Grok terminal. Verify visible impact/geometry and 390. Other applicable cases passed. |
| Mon Dec 21 18:16:03 CET 2026 | API-12 | Started |  | Linux production command, separate browser, drain and stop |
| Mon Dec 21 18:16:48 CET 2026 | API-12 | Completed | Pass | Linux arm64 image 30/30 plus 3 stop paths; separate browser survived |
| Mon Dec 21 18:17:46 CET 2026 | API-08 | Checkpoint |  | Only account hover backgrounds in 8 px gutter; page and xterm fit at 390 and 739. Check actual scroll parent + keep gutter guard. Extend with interrupted-Add restart. |
| Mon Dec 21 18:20:31 CET 2026 | API-08 | Completed | Pass | ARP-498 open across restart and pending cleanup; all applicable passed, ARP-08 Darwin N/A |
| Mon Dec 21 18:20:42 CET 2026 | API-10 | Started |  | DEC-004: codex CLI 0.179.0 through node, custom provider; Claude SDK next. |
| Mon Dec 21 18:22:06 CET 2026 | API-10 | Checkpoint |  | Claude 2.1.353 passed SDK instructions, skill, tool, reply, switch, history. Codex offers namespace not flat tools. Adapt responder. |
| Mon Dec 21 18:23:08 CET 2026 | API-10 | Checkpoint |  | Both Codex and Claude loopback agent turns passed, Grok decision pending, AGY Not Tested DEC-004 |
| Mon Dec 21 18:23:08 CET 2026 | API-07 | Started |  | Fresh clone at c4924d7bce, macOS unsigned |
| Mon Dec 21 18:28:22 CET 2026 | API-10 | Checkpoint |  | DEC-010 received; test fenced 2.x; wait for SR-013 before signed-in 1.x. |
| Mon Dec 21 18:28:22 CET 2026 | API-09 | Started |  | Same address on two Codex workspaces, Switch and Continue from failed turn |
| Mon Dec 21 18:29:27 CET 2026 | API-09 | Checkpoint |  | ARP-card passed focused, both resets and removal. Recheck full probe and privacy scan. |
| Mon Dec 21 18:30:08 CET 2026 | API-10 | Checkpoint |  | 10g2: prove fence before real Grok 2.x launch; disposable fake environment |
| Mon Dec 21 18:31:19 CET 2026 | API-07 | Completed | Pass | c4924d7bce clean --no-local clone; unsigned arm64 build, Prisma, helpers and packaged Electron PTY spawn |
| Mon Dec 21 18:31:19 CET 2026 | API-10 | Checkpoint |  | 10g2 passed. Off-loopback EPERM, absent credential variables, real 2.0.25 two turns, tool result and history. 1.x waits for SR-013. |
| Mon Dec 21 18:31:31 CET 2026 | API-04b | Started |  | First background tick before Settings then check foreground |
| Mon Dec 21 18:32:01 CET 2026 | API-04r | Started |  | Configured relayed node: STATE_ONLY, no identity and no Add |
| Mon Dec 21 18:32:26 CET 2026 | API-04b | Completed | Pass | First tick cold identity and foreground signedIn passed; all 3 |
| Mon Dec 21 18:32:26 CET 2026 | API-04r | Completed | Pass | 4 relayed rows and Add refusals |
| Mon Dec 21 18:32:26 CET 2026 | API-09 | Checkpoint |  | Full Settings and card sequence passed; 1107 GraphQL and 228 files, no leak |
| Mon Dec 21 18:32:26 CET 2026 | API-06 | Started |  | Integrated gates with 4f85e08da4 merged |
| Mon Dec 21 18:32:45 CET 2026 | API-06 | Checkpoint |  | Added missing catalog invocation comment for account-failure-cases and repeated gates |
| Mon Dec 21 18:34:06 CET 2026 | API-05a | Started |  | Application REST commands with one binding across Switch |
| Mon Dec 21 18:34:54 CET 2026 | API-05a | Checkpoint |  | After Default and Switch inputs succeeded, third input rejected as unavailable. Compare no switch, one switch and delayed inputs. |
| Mon Dec 21 18:36:46 CET 2026 | API-05a | Checkpoint |  | 010 failed twice, 000 passed; 011 setup invalid during dist rebuild. Collect binding status and subscriber event types on built server. |
| Mon Dec 21 18:38:00 CET 2026 | API-05a | Completed | Fail | 011 first message after Switch: 200 and same thread on added account, but ATTACHED → TERMINATED, CLOSED:BINDING_ENDED instead of turn events; next say 500. 000 three turns, attached. |
| Mon Dec 21 18:38:00 CET 2026 | API-09 | Checkpoint |  | MSP-83 Next Round following API-05a |
| Mon Dec 21 18:38:00 CET 2026 | API-10 | Checkpoint |  | Grok 1.0.116 installed only, not run; await SR-013 review and failure rework. AGY Not Tested DEC-004. |
| Mon Dec 21 18:39:52 CET 2026 | API-06 | Completed | Pass | Catalog, hygiene, licensing, integrated cycles, contracts 41, dist, both type baselines, codegen, conversation-order 85 |
| Mon Dec 21 18:39:52 CET 2026 | API-01 | Completed | Pass | Reused IMP-17–24 in-scope groups as detailed in report; NAS and FU-006 excluded |
| Mon Dec 21 18:39:52 CET 2026 | API-09d | Completed | Pass | Real browser card and Settings; production phone separate Next Round |
| Mon Dec 21 18:59:59 CET 2026 | API-10g2 | Started |  | IR-009 reviewed, independent DEC-010 recheck, applications still on hold |
| Mon Dec 21 18:59:59 CET 2026 | API-10g1 | Started |  | Install into disposable directory before fence; verify fence before CLI launch |
| Mon Dec 21 19:01:29 CET 2026 | API-10g2 | Completed | Pass | 9a8ea4c67a; EPERM before real 2.0.25, expected account environment and all four absent, two completed turns and tool |
| Mon Dec 21 19:02:40 CET 2026 | API-10g1 | Checkpoint |  | Both genuine login PTYs, two identities, agent/tool/history, Remove passed. Seven POSTs, not three. Classify additional requests and CLI metadata without logging payloads. |
| Mon Dec 21 19:03:47 CET 2026 | API-10g1 | Checkpoint |  | Three agent requests; side requests in turns included current input and CLI context. Audit every model POST for actual input matching phase, no unknown prompt, no whoami; require only 3 requests with agent tools. |
| Mon Dec 21 19:05:05 CET 2026 | API-10g1 | Completed | Pass | 9a8ea4c67a; 1.0.116, two actual PTY login commands and OIDC callbacks, added use, tool and answer, own follow-up and removal; seven POSTs within two turns only, no unexpected prompt |
| Mon Dec 21 19:51:57 CET 2026 | API-05a | Started |  | CRR-009; recheck 011 then 010 and 000, lifecycle and streams |
| Mon Dec 21 19:53:08 CET 2026 | API-05a | Completed | Pass | 011, 010, 000: ATTACHED on all inputs, 9/9 successful turns and no closure |
| Mon Dec 21 19:53:08 CET 2026 | API-09m | Started |  | Production mobile bundle and shared failure/Continue surfaces, MSP-83 |
| Mon Dec 21 19:54:17 CET 2026 | API-05b | Started |  | Real configuration probe installed with agent + Team and SDK subscription |
| Mon Dec 21 19:55:53 CET 2026 | API-05b | Checkpoint |  | 5 passed incl real Team, Continue, held CLI resume during Stop and late subscribe. Add two restore failures and reopen. |
| Mon Dec 21 19:57:06 CET 2026 | API-09m | Completed | Pass | All 6 phone cases; zero unexpected browser errors, all child servers stopped |
| Mon Dec 21 19:57:06 CET 2026 | API-05b | Completed | Pass | 7 installed-application cases: Agent and Team, Continue, Remove, re-login, competing Stop/subscription and 2 failed restores + reopen |
| Mon Dec 21 19:57:06 CET 2026 | API-03h | Started |  | Cold sign-in matrix, real process calls and first store across Switch and Remove |
| 2026-12-21 19:57 CET | API-REV-002 | Paused | | Solution Designer relayed founder's stop for SR-015. All API/E2E sessions had already exited; no test or temporary server left running. No new checks. No real account actions; DEC-009 waits. |
| 2026-12-21 19:57 CET | API-05a,05b,09m | Checkpoint | | IR-010: 011/010/000 all ATTACHED with 3 complete event pairs each; application-account-moves 7/7 incl Team, Continue, Stop and subscription during resume, Remove and reopen (fixture and suite already committed 15e135ac89). Production phone MSP-83-1…6 passed. Evidence API-05a-fixed.txt, API-05b-app.txt, API-09m-phone.txt and PNG and reports remain uncommitted in worktree. Independent DEC-010 evidence at f762d9aa61. No new completed verdict. |
| 2026-12-21 19:57 CET | API-03h | Paused | | Planning only; no new history suite created or run. On reviewed SR-015 replace old shared-store, same-provider-thread and resume-barrier expectations with fresh sessions and work-journal handover. Reassess reuse for login, identity, Add/Remove, event delivery and binding lifecycle; changed test gates not yet run. |
| Mon Dec 21 23:24:02 CET 2026 | API-REV-002 | Started |  | CRR-010; hold over. Plan written, no check run yet on IR-011 |
| Mon Dec 21 23:24:52 CET 2026 | API-05b | Completed | Pass | 0fc70fe9e1, 10/10 in application-account-switch, Agent and Team |
| Mon Dec 21 23:24:52 CET 2026 | API-05a | Started |  | installed application, new expectations |
| Mon Dec 21 23:27:00 CET 2026 | API-05a | Completed | Pass | 0fc70fe9e1: 011, 010, 000 all ATTACHED, 3 event pairs each; new conversation with hand-over only after a change |
| Mon Dec 21 23:28:27 CET 2026 | API-05c | Started |  | Grok, Antigravity, Codex and Claude stand-ins through Switch, back, Remove |
| Mon Dec 21 23:30:24 CET 2026 | API-05c | Completed | Pass | 5/5: codex, claude, grok, agy through Switch, Switch back while working, Remove, stop and reopen; agy background command ends with the agent. Grok's 3 s per start is the existing model-announcement wait |
| Mon Dec 21 23:30:25 CET 2026 | API-05d | Started |  | Org: direct Agent and Team Agent |
| Mon Dec 21 23:30:53 CET 2026 | API-05d | Completed | Pass | Org stays open; direct Agent and Team Agent stopped, handed over, there and back; untouched lead starts plainly |
| Mon Dec 21 23:32:14 CET 2026 | API-02r | Started | - | Rerun of every server suite that uses the changed stand-in or helper |
| Mon Dec 21 23:33:53 CET 2026 | API-10c | Started | - | Real Codex, fenced, whole Switch journey on this code |
| Mon Dec 21 23:34:49 CET 2026 | API-10k | Started | - | Real Claude, fenced, whole Switch journey on this code |
| Mon Dec 21 23:35:25 CET 2026 | API-10c | Completed | Pass | codex-cli 0.179.0: stopped at interrupt (190 ms) and during its own command (160 ms), journal read by its own tool, same conversation on the same account, Remove |
| Mon Dec 21 23:35:25 CET 2026 | API-10k | Completed | Pass | Claude Code 2.1.354: same journey, 93 ms and 169 ms |
| Mon Dec 21 23:35:25 CET 2026 | API-10g2 | Started | - | Real Grok 2.x, adapter, fenced, Switch journey |
| Mon Dec 21 23:36:24 CET 2026 | API-10g2 | Completed | Pass | Grok 2.0.25: 226 ms and 197 ms; journal read by its own Read tool |
| Mon Dec 21 23:36:25 CET 2026 | API-10g1 | Started | - | Real Grok 1.x end to end, fenced, Switch journey |
| Mon Dec 21 23:37:45 CET 2026 | API-10g1 | Completed | Pass | Grok 1.0.116: product sign-in twice on a local OpenID server, 329 ms and 305 ms, journal read by read_file, Remove leaves the own sign-in |
| Mon Dec 21 23:40:46 CET 2026 | API-02r | Completed | Pass | 18 files, 147 passed, 31 gated skipped, 0 failed; log n02r |
| Mon Dec 21 23:40:46 CET 2026 | API-03h | Started | - | AC-015 first sign-in for four runtimes |
| Mon Dec 21 23:41:04 CET 2026 | API-05e | Started | - | Built server restarted between Switch and message, there and back, four runtimes |
| Mon Dec 21 23:41:58 CET 2026 | API-03h | Completed | Pass | 4/4: never signed in, ended, signed in as somebody else |
| Mon Dec 21 23:42:41 CET 2026 | API-05e | Completed | Pass | built server restarted 3 times: there and back, codex claude grok agy, one hand-over per change, same conversation otherwise |
| Mon Dec 21 23:45:52 CET 2026 | API-09w | Started | - | Settings page probe with a Switch while an agent works, then the chat composer |
| Mon Dec 21 23:53:01 CET 2026 | API-10g1 | Checkpoint | - | Rerun with Stop compared |
| Mon Dec 21 23:53:01 CET 2026 | API-09w | Completed | Pass | 14 passed, ARP-08 n/a on macOS; Switch while working and the composer, real node |
| Mon Dec 21 23:53:01 CET 2026 | API-06 | Started | - | Gates for the changed tests |
| Tue Dec 22 00:00:10 CET 2026 | API-06 | Completed | Pass | all 10 gates; baselines 773 and 85 unchanged; 0 new reciprocal pairs |
| Tue Dec 22 00:00:19 CET 2026 | API-07 | Started | - | Fresh clone of the test commit, frozen install, mac arm64 release build |
| Tue Dec 22 00:02:33 CET 2026 | API-05d | Started | - | Org's Agent and Team's Agent, now for all four runtimes |
| Tue Dec 22 00:02:49 CET 2026 | API-05b | Started | - | Application's Agent and Team, now for all four runtimes, chosen in the application's setup |
| Tue Dec 22 00:07:59 CET 2026 | API-05d | Completed | Pass | 4/4 runtimes |
| Tue Dec 22 00:07:59 CET 2026 | API-05b | Completed | Pass | 16/16: Codex 10, Claude, Grok, agy each as Agent and Team |
| Tue Dec 22 00:07:59 CET 2026 | API-07 | Completed | Pass | clone of 0edbcd79ee, frozen install, unsigned DMG and zip, terminal and Prisma checks, spawn probe |
| Tue Dec 22 00:09:22 CET 2026 | API-12s | Started | - | Linux container, clean copy of the commit, suites without network |
| Tue Dec 22 00:14:22 CET 2026 | API-12s | Completed | Pass | 33 passed, 1 macOS-only skipped; Ubuntu 24.04 arm64, no network, commit 4e76a2be57 |
| Tue Dec 22 00:16:15 CET 2026 | API-REV-002 | Completed | Pass | 96.4%; report, revision record and evidence written; next: Code Review of the test changes |
| Tue Dec 22 00:20:48 CET 2026 | API-05e | Started | - | CR-017: outside connections recorded and refused, before and after the fix |
| Tue Dec 22 00:31:39 CET 2026 | API-05e | Completed | Pass | no request leaves the built server; the committed test passes; five other switch suites clean of vendor calls |
| Tue Dec 22 04:12:10 CET 2026 | DEC-009 | Started | - | The user said he is ready and asked for the test app; isolated instance iso-55051-a1ae of 6ad93456a5 (kept data), four runtimes signed in on his own accounts; he does every account action |
| Tue Dec 22 04:46:17 CET 2026 | API-13c, 13g, 13a, 13m | Completed | Pass | Codex, Grok, Antigravity on two real accounts, steps 1 to 6; a model that is not offered |
| Tue Dec 22 04:46:17 CET 2026 | API-13k | Completed | Fail | Claude: a stopped command is handed over as "rejected by the user", 6 of 6 |
| Tue Dec 22 04:46:17 CET 2026 | API-REV-004 | Completed | Fail | 93.1%; next: Code Review, failure origin. The second Claude account stays in the test app for the recheck |
| Tue Dec 22 07:09:41 CET 2026 | API-13k, 13s6k | Started | - | The Mac restarted at 06:02 and the first test app's temporary data was lost, the second Claude sign-in with it. New instance iso-62210-5f00 of e6334366a8 with a permanent private data folder; waits for the user's sign-in |
| Tue Dec 22 08:29:11 CET 2026 | API-13k | Checkpoint | - | The user signed in a second account for all four runtimes in iso-62210-5f00; all eight read signed in after one recheck (own Codex and Antigravity had read unknown once). Claude journey and continue start |
| Tue Dec 22 08:33:29 CET 2026 | API-13k | Completed | Pass | Real Claude, fix e6334366a8: journey steps 1 to 5 all ok; 6 of 6 agents went on after a Switch, journal '→ interrupted' 6 of 6 |
| Tue Dec 22 08:33:29 CET 2026 | API-13c, 13g, 13a (steps 1 to 5 again) | Started | - | Codex, Grok, Antigravity on the build with the fix |
| Tue Dec 22 08:38:05 CET 2026 | API-13c, API-13g | Completed | Pass | Real Codex and Grok, steps 1 to 5 all ok on the build with the fix |
| Tue Dec 22 08:38:05 CET 2026 | API-13a | Completed | Fail, cause open | Antigravity 1.6.2 (updated itself 08:01, this morning's pass was 1.6.1): the new agent wrote hello.txt and ran its command in its own agy-project folder, not the workspace. The 'stopped mid-command' step therefore did not run |
| Tue Dec 22 08:44:16 CET 2026 | API-13a | Completed | Pass | Steps 1 to 5 all ok with full paths. The folder is Antigravity 1.6.2's own behaviour: alone, with the same start arguments, 6 of 6; via the app 16 of 16 on both accounts without a Switch; start code same as the base |
| Tue Dec 22 08:44:16 CET 2026 | API-13c, g, a, s6k | Started | - | Remove the four added accounts on the page |
| Tue Dec 22 08:53:33 CET 2026 | API-13c, g, a, s6k | Completed | Pass | All four added accounts removed on the page, own four signed in, chats go on; instance stopped, its data folder deleted |
| Tue Dec 22 08:53:33 CET 2026 | API-05f | Completed | Pass for this ticket | LS-02 and LS-05 fail in the same way on a clean build of the base 4f85e08da4: FU-013 |
| Tue Dec 22 08:53:33 CET 2026 | API-REV-005 | Completed | Pass, 96.7% | Report, revision record, plan and follow-ups written |
