# API/E2E execution coverage report — runtime-accounts-498

## Round

- Plan: [api-e2e-coverage-investigation.md](api-e2e-coverage-investigation.md), section "API-REV-002 plan, resumed". History: [api-e2e-revision-record.md](api-e2e-revision-record.md), current revision **API-REV-004**. Progress: [api-e2e-test-progress.md](api-e2e-test-progress.md)
- Trigger: Code Reviewer, CRR-010 (IR-011, SR-015 and SR-016). It ended the hold of CRR-009
- **This revision (API-REV-004): the check on real accounts (DEC-009), done on 2026-12-22 after the user had signed in. Result: Fail for Claude (API-13k); Codex, Grok and Antigravity pass**
- API-REV-003: CR-017 (CRR-011), a correction in the restart test only. Its case 05e ran again; every other result is API-REV-002's
- Prior round: API-REV-001, Fail (API-05a). Its report is in git at `f762d9aa61` and before
- Base merged since: No (4f85e08da4)
- Added to the plan while testing: API-09w (Switch in the browser while an agent works) and API-05b/05d for all four runtimes, because AC-005 names each runtime for a single agent, a Team member and an application's agent
- Evidence: `/Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/evidence`

## Routing classification

Large / High, reviewed route. On success: Code Review. Proportional test-code review: **Required**.

## Tested builds and environments

Product source is `e3f06aca87` in every row; later commits change tests and documents only.

| Env | Commit | Platform | Runtime | Settings |
|---|---|---|---|---|
| E1 | 0fc70fe9e1 + the tests of 0edbcd79ee and 4e76a2be57 | macOS arm64 | Node 22.23.1, built server where named | `env -i`, disposable homes, stand-in vendor programs, synthetic accounts. The vendors' update servers are answered by a stand-in; until 0127a5a8f2 the restart test (05e, and in 02h) did ask the real ones, without account data |
| E2 | as E1 | macOS arm64, `sandbox-exec` | **Real** codex-cli 0.179.0, Claude Code 2.1.354, Grok 2.0.25 and 1.0.116 | Loopback only (an outside address is refused with EPERM first); the person's sign-ins, folders and keychain unreadable; model answers scripted |
| E3 | 4e76a2be57, clean copy | Ubuntu 24.04 arm64 container, `--network none` | Node 22.23.5, server built there | As E1 |
| E4 | as E1 | macOS, headless Chrome | Built server and Nuxt | 1440 to 390 px, English and Chinese |
| E5 | 0edbcd79ee, fresh clone | macOS arm64 | Release job's commands, unsigned | — |
| E6 | 6ad93456a5 (product as E1) | macOS arm64, isolated desktop instance | **Real** codex 0.179.0, Claude Code 2.1.354, Grok 2.0.25, Antigravity 1.6.1 | **The user's own and a second real account each.** He did the sign-ins; Switch and Remove by the page's buttons |

## Cases

| ID | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
|---|---|---|---|---|---|---|---|---|
| API-05a | 004, 005 / 005, 006 | Installed application: worker, SDK subscription, scripted Codex | `API-05a-app.sh` with 011, 010, 000 | E1 | Pass | API-05a-fixed.txt | Binding ATTACHED all through; three STARTED + COMPLETED pairs; "new conversation, handed over" only after a change of account | **The failure of API-REV-001, resolved** |
| API-05b | 003–007 / 005, 006, 009, 014 | Application's Agent and Team | `application-account-switch.e2e.test.ts` | E1 | Pass | API-05-switch-suites.txt | 16 passed: Codex 10; Claude, Grok, Antigravity each as Agent and Team, chosen in the application's setup | First runs failed in my test: a DELETE with a content type and no body; the reply's TEXT_DELTA compared as a turn event |
| API-05c | 003–005, 007 / 004–006, 009, 014 | Single agent on each runtime | `runtime-account-switch-every-runtime.e2e.test.ts` | E1 | Pass | same | 5 passed, with the Antigravity agent that only a background command keeps busy | — |
| API-05d | 003–005 / 005, 006 | An Org's Agent and its Team's Agent, each runtime | `runtime-account-switch-org-units.e2e.test.ts` | E1 | Pass | same | 4 passed; the Org stays open, an Agent never started is not touched | — |
| API-05e | 004 / 005, 014 | Built server restarted between Switch and message, there and back, and once with no change | `runtime-account-switch-restart-built-server.e2e.test.ts` | E1, test 0127a5a8f2 | Pass | API-05e-no-outside-call.txt | 1 passed over four runtimes and three restarts; no OUTSIDE line after the fix, vendors answered by the stand-in | TESTING.md rule 10. Rerun after CR-017. Before the fix the built server asked three vendors, the list of extensions on GitHub and Prisma |
| API-03h | 011 / 015 | First sign-in, ended, signed in as somebody else | `runtime-account-first-sign-in.e2e.test.ts` | E1 | Pass | same | 4 passed | Closes the open part of AC-015 |
| API-02r | all | Every server suite that uses the changed stand-in or helper: accounts, readings, tools, notifications, applications, history, delegation | command in the file | E1 | Pass | same | 147 passed, 31 gated skipped, 0 failed | Repeats API-02, 03, 04, 11 of API-REV-001 on this source |
| API-02h | as 05c, 05d | The four suites after the helper was split | command in the file | E1 | Pass | same | 29 passed | — |
| API-10c | 003–005, 007 / 004–006, 009, 012, 014 | Node → **real Codex** → scripted model | `API-10-run.sh codex` | E2 | Pass | API-10-real-programs.txt | Stopped while the model answered in 198 ms and during its own command in 164 ms, program and command gone; `journalReadByRealTool` true; second message and a stop and restart continue the same conversation; Remove | The partial reply stays in the chat and the journal |
| API-10k | same | **Real Claude** | `API-10-run.sh claude` | E2 | Pass | same | 119 ms and 173 ms; the same journey | A stopped command reads "failed" with Claude's own words, exactly as after the person's Stop: FU-009, outside this ticket |
| API-10g2 | same | **Real Grok 2.x**, approved adapter | `API-10-run.sh grok2` | E2 | Pass | same | 196 ms and 199 ms; the same journey; the adapter checks the added sign-in path and that four credential variables are gone | DEC-010. Not shown: xAI accepts a second account; 2.x uses that sign-in for a turn |
| API-10g1 | 001–005, 007 / 001, 003–006, 009, 012, 014 | **Real Grok 1.x**, no stand-in | `API-10-run.sh grok1` | E2 | Pass | same | Two sign-ins on the page's terminal against a local OpenID server; the same journey; after Remove the own sign-in is still signed in | DEC-010. Not shown: xAI accepts a second account |
| API-10a | 003, 004 / 004, 005, 012, 014 | Real Antigravity | — | — | Not Tested | IMP-02-agy-history.txt | — | DEC-004: it has no local model route. Stand-in proof in 05b to 05e and 03h |
| API-12s | 003–005, 007, 011, 012 / 003–006, 009, 010, 014–016 | Linux, clean install and build, then six account suites without network | `API-12s-linux.sh` | E3 | Pass | API-12s-linux.txt | 33 passed, 1 macOS-only case skipped; outside address ENETUNREACH | Antigravity has one account on Linux by design (ASM-003) |
| API-09w | 001–008, 012 / 001–003, 005–008, 011, 015, 016 | Settings and chat in a browser, real node | `test:e2e:agent-runtimes-settings` | E4 | Pass | API-09w-page.txt, API-09w-stopped.png, API-09w-continued.png | 14 passed. New: Switch while the agent works, "Agents working on … were stopped. Send a message to continue.", then the chat's composer goes on, one line for each change | ARP-08 needs Linux without a browser: not applicable here. Repeats API-08 and 09d |
| API-09m | 006 / 007, 008 | Production phone bundle | API-REV-001's command | IR-010 | Pass | API-09m-phone.txt, API-09m-phone.png | MSP-83-1 to 6 pass | Kept: since then the web changed only in the Settings row, its texts and the generated client |
| API-04b, 04r, 12 | 001, 010, 012 / 013, 015, 016 | Background check, relayed node, Linux sign-in terminal | API-REV-001's commands | see files | Pass | API-04-background-relay.txt, API-12-linux.txt | Four relayed rows with no Add; 30 of 30 terminal runs complete | Kept: that code did not change |
| API-06 | all | Gates | ten commands in the file | E1 | Pass | API-06-gates.txt | 0 production type errors, test baselines 773 and 85 unchanged, 0 new reciprocal folder pairs, 85 order tests | After the last test commit: typecheck, catalog and `git diff --check` again |
| API-07 | all | Fresh start | clone, frozen install, release build | E5 | Pass | API-07-fresh-498.txt | DMG and zip, Prisma and terminal checks, spawn probe | The commit after it changes two test files only. Signing, Windows and Intel builds belong to the pipeline |
| **API-13k** | 004, 005 / 005, 006 | **Real Claude, two real accounts** | `DEC-009-journey.mjs claude_agent_sdk haiku`, `DEC-009-claude-continue.mjs` | E6 | **Fail** | DEC-009-real-accounts.txt | Steps 1 to 4 pass. Step 5: the command stops, but the journal says "rejected by the user" in 6 of 6 runs; after "Please continue." 4 of 6 agents say the person rejected it and ask instead of going on | `claude-translation.ts:37, 49` |
| API-13c | 002–005, 007 / 003–006, 009, 012, 014 | **Real Codex, two real accounts** | `DEC-009-journey.mjs`, `DEC-009-remove.mjs` | E6 | Pass | same | Steps 1 to 6: word known after the Switch, stopped in 1.2 s while a command ran, goes on, Remove, own sign-in kept | — |
| API-13g | same | **Real Grok 2.x, two real accounts** | same, grok-4.7 | E6 | Pass | same | Steps 1 to 6, stopped in 2.5 s | Settles ASM-001 for Grok; closes what API-10g2 could not show |
| API-13a | same | **Real Antigravity, two real accounts** | same, gemini-4-hydrogen-low | E6 | Pass | same | Steps 1 to 6, stopped in 2.0 s | Replaces API-10a: the risk accepted in DEC-004 is now tested |
| API-13m | 004 / 005 | A chat whose model the second account does not offer (Grok, Antigravity) | `DEC-009-recover.mjs` | E6 | Pass | same | The message fails with the reason and the way out; with an offered model the chat goes on and knows the word | AC-005's failure path. The user confirmed it as the expected behavior (2026-12-22) |
| API-13s6k | 007 / 009, 014 | Remove the second Claude account | `DEC-009-remove.mjs` | E6 | Next Round | — | — | Kept for the recheck of API-13k, so the user need not sign in again |
| API-13s7 | 002 / 003 | Add the account that is already there | — | E6 | Not Tested | — | — | Only after asking the user again: his own sign-in could end |
| API-13s8 | 002 / 003 | Codex company workspace | — | E6 | Not Tested | — | — | Neither of his two accounts reports one |
| IMP-27 to 31 | all | Reused | implementation-handoff.md | — | Reused | as named there | 4,639 server tests; 66 end to end | Same source. Two known red architecture tests are not from this ticket (NAS-83 to 89, FU-006) |

## Acceptance-criteria proof

All are treated as critical.

| AC | Cases | Result | Part not provable here |
|---|---|---|---|
| 001 | 02r, 09w, 10g1 | Proven | Real sign-ins ¹ |
| 002 | 02r, 09w | Proven | — |
| 003 | 02r, 09w, 10g1, 12s | Proven | Real sign-ins ¹ |
| 004 | 05c, 10c, 10k, 10g1, 10g2, 02r | Proven | ¹ ² |
| 005 | 05a, 05b, 05c, 05d, 05e, 09w, 10c, 10k, 10g1, 10g2, 13c, 13g, 13a, 13m | **Fail for Claude (13k)**; proven for the other three | — |
| 006 | 05b, 05c, 05d, 09w, 10c, 10k, 10g1, 10g2, 02r (one just starting, one that can't be stopped), 13c, 13g, 13a | **Fail for Claude (13k)**: the stopped command is recorded as rejected by the user; proven for the other three | — |
| 007 | 02r, 09w, 09m | Proven | — |
| 008 | 02r, 05b, 09w, 09m | Proven | — |
| 009 | 05b, 05c, 02r, 10c, 10k, 10g1, 10g2 | Proven | ¹ |
| 010 | 02r, 12s | Proven | — |
| 011 | 02r (AAR-05, AR-11), 09w (ARP-10) | Proven | — |
| 012 | 02r, 10c, 10k, 10g1, 10g2 | Proven | ¹ ² |
| 013 | 04r | Proven | — |
| 014 | 05b, 05c, 05e, 09w, 10c, 10k, 10g1, 10g2 | Proven | ¹ ² |
| 015 | 03h, 02r, 12s | Proven | ¹ |
| 016 | 02r, 09w, 12, 12s | Proven | — |

¹ **Checked with the user's real accounts (DEC-009, ASM-001)** on 2026-12-22: all four vendors accept a second account beside the first, and both stayed signed in. Codex, Grok and Antigravity: complete, with Remove. Claude: Remove waits for the recheck. Not tested: adding an account that is already there (step 7, needs his consent), a Codex company workspace (step 8), and how a sign-in ages over days.
² **DEC-004's accepted risk is settled for macOS:** the real Antigravity program did the whole journey on both accounts (13a). Antigravity with several accounts on Linux is not offered (ASM-003).

## Validation confidence scorecard

| Category | Repository | Final | Support | Uncertainty |
|---|---:|---:|---|---|
| Requirements and criteria | 95% | 85% | 14 of 16 proven, most now on real accounts | AC-005 and AC-006 fail for Claude |
| Changed-boundary directness | 95% | 98% | 05a–05e, 10*, 13* | — |
| Integration realism | 80% | 98% | Four real programs, two real accounts each | — |
| Environment, identity, fixtures | 88% | 97% | Real accounts, packaged desktop app, Linux, fresh clone | Windows not run |
| Failure, lifecycle, recovery | 94% | 88% | Overtaken starts, restart, model not offered | 13k; FU-008 is open |
| User surface | 85% | 96% | 09w, 09m, Switch and Remove in the packaged window | — |
| Durable regressions | 96% | 90% | Seven suites, 53 cases on macOS | The stand-in Claude never gave the real answer to a stopped command, so no durable case could see 13k |

Mean: repository **90.4%**, final **93.1%**. A critical criterion fails, so the score doesn't matter: the result is Fail.

## Broader validation decision

**Required, done.** Stand-ins can't show that a real program ends at the interrupt and reads the journal (API-10*), that the page and the chat agree after a stop (API-09w), or that Linux behaves the same (API-12s). The user's running application was not used or touched. No desktop-shell function changed; the packaged build starts its terminal helper (API-07).

## Persisted data

Directly usable, no migration. A conversation with no account record counts as the user's own sign-in, and the choice and the record are read again after a restart (05e). No dual read, compatibility branch or migration was seen.

## Durable coverage changed

Commits `0edbcd79ee`, `4e76a2be57` and, for CR-017, `0127a5a8f2` (the restart test only). Relative to `autobyteus-server-ts/tests/`:

| Path | Change | Cases |
|---|---|---|
| e2e/runtime/runtime-management/runtime-account-switch-every-runtime.e2e.test.ts | Added | 05c |
| e2e/runtime/runtime-management/runtime-account-switch-org-units.e2e.test.ts | Added | 05d |
| e2e/runtime/runtime-management/runtime-account-switch-restart-built-server.e2e.test.ts | Added | 05e |
| e2e/runtime/runtime-management/runtime-account-first-sign-in.e2e.test.ts | Added | 03h |
| e2e/runtime/runtime-management/application-account-switch.e2e.test.ts | Updated: three more runtimes, Agent and Team | 05b |
| e2e/runtime/runtime-management/runtime-account-switch-agents.e2e.test.ts | Updated: its helpers moved to the shared file, no case changed | 02r, 02h |
| e2e/helpers/runtime-accounts-e2e-node.ts | Updated: the page's client separated from the in-process node, so a built server can be used | 05c–05e, 03h |
| fixtures/agent-runtimes-fake-cli.mjs | Updated: Grok sessions, Antigravity turns and a background command, conversations kept by account | 05b–05e |
| ../../autobyteus-web/tests/e2e/runtime-management/account-failure-cases.mjs | Updated: Switch while working, then the composer | 09w |

No test was removed. The changes of API-REV-001 were not reviewed yet, as that round failed: `runtime-accounts-graphql`, `agent-runtimes-graphql`, `agent-runtimes-sign-in-before-check`, `available-agent-runtimes-graphql`, `agent-runtimes-e2e-harness`, `agent-runtime-update-notifications` and `agent-runtimes-settings-probe.mjs`.

## Dependencies emulated

| Dependency | Method | Limit |
|---|---|---|
| Vendor accounts and models | Synthetic identities; scripted answers on loopback | Vendor acceptance ¹ |
| Vendors' update servers | Stand-in inside the node; the restart test loads the Settings probe's | Real answers not read |
| Vendor programs in durable tests | One shared stand-in | Checked against three vendors' real programs in API-10* |
| Grok 2.x sign-in in API-10g2 | Stand-in for login and status | ¹ |

## Temporary methods and cleanup

Probe files next to the server's configuration, homes, sandbox profiles, the Grok 1.x installation, servers, browsers, the clone, the Linux volume and its containers were made by this run and are removed. The API-10 scripts of API-REV-001 (`API-10-probe.txt`, `API-10g1-run.sh`, `API-10g2-probe.txt`) cut their header out of a test file that IR-011 rebuilt and no longer run; `API-10-run.sh` with `API-10-*.ts` and `API-probe-prelude.ts` replaces them. Their results stay.

## Finding of this round

**API-13k, Claude: a command that the Switch stopped is handed over as "rejected by the user".**

- Expected (AC-005, AC-006; step 5): the stopped work is marked as interrupted, and a message continues the task.
- Observed: the command had run for 4 seconds. The journal says `→ rejected by the user`. After "Please continue." the new agent says "You rejected that command, so it never ran" and asks (haiku 3 of 3, sonnet 1 of 3), or runs it again from the start (sonnet 2 of 3).
- Cause: Claude Code 2.1.354 answers an interrupted tool with "The user doesn't want to proceed with this tool use…", the same text as for a declined one. `agent-work-journal/rendering/runtimes/claude-translation.ts:37, 49` always reads it as `rejected`. A Stop does not show it: there the same conversation goes on, and Claude knows better.
- The code is older than this ticket, but since SR-015 the journal is all the next agent has. FU-009 called this a display matter for later; that was my misjudgement.
- Why the automated checks missed it: the stand-in Claude never gives this answer, and API-10k compared the chat with a person's Stop, not what the journal tells the next agent.
- Preliminary classification: **Local Fix, Implementation Engineer.** It must stay possible to tell a really declined command from a stopped one.
- Next round, mine: the stand-in answers a stopped tool as the real program does, 05c asserts the journal's line, and 13k and Claude's Remove run again on the real accounts.

## Latest authoritative result

- **Fail** (API-13k; AC-005, AC-006 for Claude), 93.1%.
- Real accounts: Codex, Grok and Antigravity pass steps 1 to 6. Claude passes steps 1 to 4.
- Not tested: step 7 (needs the user's consent), step 8 (no company workspace), Windows, Intel, signed builds.
- Evidence decisions requested: none open.
- Accepted in the design, not failures: a message a moment before the stop is refused with its reason; a second Switch can wait for a start the first one overtook; a conversation from before this ticket is resumed on the user's own sign-in; a chat whose model the account in use does not offer fails with the reason.
- New follow-up: none (FU-011 withdrawn by the user's decision). FU-009 belongs to this ticket as far as the journal is concerned.
- The test app `iso-55051-a1ae` still runs with its data kept; the second Claude account is signed in there and must be removed before it is stopped. No push, no release, no email recorded.
