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
