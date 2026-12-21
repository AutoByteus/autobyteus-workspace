# API/E2E execution coverage report — runtime-accounts-498
## Round
**API-REV-001 · Fail · API-05a (UC-004 / AC-005).** First result, no prior round. CRR-003 checkpoint paused before merge; resumed on CRR-006 / IR-008 after base 4f85e08da4 integrated. Redesign invalidated premerge cases: replaced label/auth/hint paths, rechecked touched groups per coverage investigation; old checkpoint for provenance only. SR-013 entered worktree during validation, not yet validated. No delivery revision. See api-e2e-coverage-investigation.md, api-e2e-test-progress.md and api-e2e-revision-record.md. Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/runtime-accounts-498/tickets/in-progress/runtime-accounts-498/evidence.
## Routing classification
Large / High, reviewed; Code Review (proportional on success).
## Tested builds and environments
M: worktree 5d37a6b1eb + stated test edits, macOS arm64, Node 22.23.1. Clean test roots and scripted CLIs.
M2: product 4b11218ef1, tests 624778c60f through 1347c40743 (exact heads in excerpts), macOS arm64, Node 22.23.1 / pnpm 10.28.2, env -i and temporary homes. Real two-node Nuxt/Chrome, en and zh-CN, 390–1440 px; package and Linux variants below. No use of the running desktop, real identities or secrets.
## Historical checkpoint (not current proof)
| ID | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
|---|---|---|---|---|---|---|---|---|
| API-01 | 1–10 / 1–14 partial | Reused, units/components | IMP-06–08,10–16 | IR-005 | Pass | See implementation-handoff.md Checks Run | IMP-11 both resumeAfterRemove; IMP-13 183; IMP-16 37 | No later product changes; reuse unaffected selections only, CR fixes supersede earlier results. Not counting IMP-08 timeout rerun as clean proof. |
| API-02 | 1,2,9 / 1,3,11 | Default GraphQL | Vitest commands in evidence | M | Pass | API-02-default.txt | SB-01–03 plus 15 AR passes incl secret scan | Initial 17 failures: authOf needs startup vault (upstream 45af15e904), abort cascaded. Ported synthetic keyrings & AR-04 wait c0668cfa15. 17/18 then AR-882 read old channel during CHECKING: usage extends previous check beyond version; wait for its timestamp and new version status 392de64ae5, reran that file. |
| API-03 | 1–3,7,9 / 1–4,9,11,12,14 partial | Node+CLI+filesystem | Vitest in evidence | M | Pass | API-03-accounts.txt | 4 passed incl command execution, denied unsigned Use, reading, removal, mode/share and canary checks | Scripted CLI not real auth. History file read, not conversational resume. Added Codex unknown+recovery after first pass. |
| API-10a | 3,4,9 / 1,4,5,12 | Real launch AGY/Claude/Codex | inspected E-20, IMP-02/11, gated tests | M | Not Tested | IMP-02-agy-history.txt | no model turn | Real launch including tool not covered by scripted tests. Evidence decision requested 2026-12-21. |
| API-04 | 1,9,10 / 1,11,13 | built no-key node, GraphQL vs MCP, application readiness, updates | Commands in evidence; integration:prepare also builds SDKs and Brief Studio | M | Pass | API-04-consumers.txt | no-key 1, AAR 6 then AAR-01 1, RA 4, notifications 3 | AAR-01 privacy regex caught the required local accountId. Now prove Default first then scan all else, assert no id in MCP. No live API-key turn. Notification vault baseline from abaf056b48. |
| API-05 | 3–8 / 4–11,14 | GraphQL + WS + CLI | Vitest file in evidence; Work held, switch Default, busy Remove refused, late limit, Continue, Use Work, next input, 401, explicit Use Default, Remove, another input, stored frame | M | Pass | API-05-turns.txt | 5 passed including rerun API-03, got a 401 | Same thread ID over 5 turns incl post-removal. Scripted Codex only. |
| API-06 (pre-merge batch only) | all | repository gates | commands in excerpt | M at 8f27ab23ec | Pass | API-06-premerge.txt | 9 OK markers incl typechecks, codegen, 40 contract passes; ticket mode 0 new pairs | Not integrated. Other planned checks not yet run. |

## Pause — not a validation result
Solution Designer requested a pause for integration of origin/personal (201d765e88). This is pre-merge evidence only. No test processes outstanding. Reassess coverage on return against the merged package and shared/reusing-test-results.md. Remove the obsolete API-key choice half of AC-013 from the active plan after #888; keep relay. DEC-004 confirmed: AGY real tool/reply Not Tested; other local-only checks pending. No final score or validation result issued.

## Cases — resumed after redesign
CRR-006 / IR-008, HEAD 77da47bb13 (code 4b11218ef1, integrated 4f85e08da4). M2 = same machine, disposable homes and stand-ins; above checkpoint is historical, not redesign proof.

| ID | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
|---|---|---|---|---|---|---|---|---|
| API-03 | 1,2,7,9,11,12 / 1–4,9,11,12,14–16 partial | Node+PTY+WS+CLI+filesystem | Vitest file in evidence | M2 | Pass | API-03-05-pty.txt | 4 isolates: real login PTY prompt, resize, reattach, simultaneous windows, input and last line; duplicate, Use refusal and re-sign-in, logout, retained file | Initial duplicate all four: fixture used premerge path; observed synthetic login path, switched to agent-runtime-accounts. Synthetic only. |
| API-05 | 3–8 / 4–11,14 partial | Node+WS+turns | same run | M2 | Pass | API-03-05-pty.txt | busy turn; 5 turns, same thread, busy Remove refused, late limit, Continue, Use back, 401, explicit switch, removal, next input, history, no identity in lookup after removal | Scripted Codex. |
| API-02 | 1,9,11,12 / 1,11,15,16 partial | HTTP / PTY | AR + SB files | M2 | Pass | API-02-pty.txt | AR-01–14,882 incl 326 responses, no marker leaks, timeout and shutdown, SB-01–03 | SB-01 old expected NOT_APPLICABLE; after installation CHECKING is correct with no check in progress (CR-015); reran 3. |
| API-04 | 1,9 / 1,11,15 partial | Built SDK+server, HTTP vs tools | commands in excerpt | M2 | Pass | API-04-identity.txt | AAR 7 incl opaque UUIDs, MCP equality, timeout, privacy scan; RA 4, notifications 3 | No live provider. Relay not proven by a remote desktop. |
| API-11 | 1,2,7,11,12 / 2–4,7,9,11,15,16 partial | HTTP/WS+PTY | runtime-accounts-graphql | M2 | Pass | API-11-guards.txt | Last three cases incl refused connection 4401, cancel and failed Add cleanup, different organization, listed twice, no email, damaged file, unshared history refusals | Initial test expected added on existing line (helper default); set signedIn and reran affected case. |
| API-12 | 12 / 16 | Linux command | bash tickets/in-progress/runtime-accounts-498/evidence/API-12.sh after integration:prepare; local image with worktree dist overlay, no network | Linux arm64 | Pass | API-12-linux.txt, API-12.sh, API-12-linux.mjs | 30/30 output + 64 KiB replay; close, timeout and program exit killed ignoring helper but spared separate stand-in browser | Not a vendor test or Linux keychain proof. |
| API-10g | 3,4,9 / 1,4,5,12 | Grok real CLI added-account loopback | DEC-004 vs runtime-credential-env.ts:6 and grok-build-real-versions.e2e.test.ts:229–230 | M2 | Not Tested | design-spec.md:456 | XAI_API_KEY and GROK_XAI_API_BASE_URL are both deliberately filtered | Cannot route the existing test directly to loopback. Requested evidence decision on local-only fixture adapter. |
| API-08 | 1–3,7,9,11,12 / 1–4,9,11,15,16 partial | Two real nodes, Nuxt, Chrome | pnpm probe in evidence | M2 | Pass | API-08-browser.txt, API-08-ARP-06a-terminal.png, API-08-ARP-06b-switched.png, API-08-ARP-12b-zh-CN-remote-desktop-390-stacked.png, API-08-ARP-498-restarted.png | first login/cancel/reload and type, Switch and Remove, remote terminal in Chinese, restart during Add and Check again, data scan | ARP-08 no-browser Linux window N/A here. Initial ARP-12 reported list overflow. Measured list 358/366, scroll parent 390/390 at 390; only -mx-2 hover box and li in 8 px gutter. Guard now tests content, gutter and scrolling separately; full rerun passed. |
| API-10c,k | 3,4,9 / 1,4,5,12,14 partial | Node+WS → real Codex 0.179.0 app-server and Claude 2.1.353 SDK → loopback model → AutoByteus tool | API-10-probe.txt; stand-in login and status, Add & Use, CLI only for real workspace launch | M2 | Pass | API-10-responders.txt | Each: instructions/userSetting/skill true, peer false → true from list_available_agents, TOOL_EXECUTION_SUCCEEDED, answer, switch Default, own process, earlier input in request 3, second answer | Initial Codex responder looked for a flat tool then omitted the message delta. Supplied namespace custom call and streaming delta; reran both with hard marker assertions. No live auth. |
| API-01 | 1–12 / 1–16 partial | Implementation checks reused | commands in IMP excerpts | M2 | Pass (in scope) | IMP-17-merge,18-checks,19-structure,20-preview,21-contracts,22-render,23-checks,24-render (.txt) | folders, unknown/busy, sign-in lifecycle, restore/renewal, failure provenance, user settings, controls, localizations; IMP-23 replaces older background semantics, 507 server and 105 web | Reuse unchanged lines and their unit dependencies, not obsolete premerge account expectations. Baseline NAS-83–89 and FU-006 excluded per CRR-006. |
| API-07 | all | Fresh start | excerpted shell sequence | M2 / personal macOS arm64 | Pass | API-07-fresh.txt | depth 1 --no-local c4924d7bce, frozen install; DMG/zip unsigned, both Prisma checks, both terminal checks, Electron spawn | Local unsigned only. Disposable clone removed. |
| API-04b,r | 1,9,10 / 1,13,15 | HTTP | API-20…22, temporary relay probe in excerpt | M2 | Pass | API-04-background-relay.txt | first background tick, CHECKING with checkInProgress false, then signed-in email; four STATE_ONLY and Add denied | Isolated relay peer config, no actual upstream. |
| API-09d | 6 / 7,8,11 | Two nodes, Chrome, PTY, WS, actual history | pnpm command in excerpt | M2 | Pass | API-09-browser.txt and API-09-ARP-card-{accounts,active,switched,continued,removed}.png | Personal vs Studio, same email. Studio reset disappears after switch, Continue on same thread with Personal reset; delete Studio, single reset. 39 markers, 1107 responses, 228 files, no stray matches. | Full probe repeats API-08, N/A as there. |
| API-10g2 | 3,4,9 / 1,4,5,12 | DEC-010 replaces 10g pending line above | script and test in API-10g2-probe.txt, bash launchG 2 with installed grok executable | M2, sandbox-exec no-network.sb | Pass | API-10g2.txt | EPERM first; real 2.0.25, expected GROK_AUTH_PATH and credential names absent before injecting route; instructions, skill, tool returned peer, reply, own process without override, follow-up saw first question | First setup stopped by Vitest guard; moved disable-updater setting inside isolated test. Login/status stand-ins. Does not prove xAI accepts another account or real 2.x uses its sign-in. ASM-001. |
| API-05a | UC-004 / AC-005, REQ-006 | Studio + application worker + SDK stream + CLI | From repo root after pnpm -C autobyteus-server-ts test:integration:prepare, bash tickets/in-progress/runtime-accounts-498/evidence/API-05a-app.sh 011; repeat with 000 | M2; 74aac57671 and 2dce1180f8 (same Codex, same application; Grok-only delta) | **Fail** | API-05a-app.sh, API-05a-failure.txt | 011 after input 1: account added, same thread but TERMINATED and CLOSED:BINDING_ENDED; input 2 HTTP 500 target unavailable. 000: ATTACHED and three TURN_COMPLETED | Also failed 010 twice. Earlier 011 worker startup during dist rebuild discarded; diagnostic script runs outside test TS project (previous transient file had two type errors; removed). No actual account. |
| API-09m | 6 / 7,8 | production phone bundle MSP-83 | build:mobile-web then test:e2e:mobile-shell --cases=MSP-83-1,MSP-83-2,MSP-83-3,MSP-83-4,MSP-83-5,MSP-83-6 | — | Next Round | — | shared card in phone shell | After API-05a fix; no result implied by 390 px desktop. |
| API-10g1 | 1–4,7 / 1,3–5,9,12,15 | Real Grok 1.0.116 | DEC-010, SR-013 | — | Next Round | — | real invented login and local tool/turn behind fence | Installed, not run; wait for reviewed SR-013. Recheck 2.x and affected status probes then. |
| API-10a | 3,4,9 / 1,4,5,12,14 | Real agy | DEC-004; IMP-02 | — | Not Tested | IMP-02-agy-history.txt | no model request | No supported endpoint. Real-account check in ASM-001 only with user under DEC-009. |
| API-05b | 4–8 / 5,6,9,14 | Application, Team and first-history follow-through | Retest 05a first, exercise live subscription across repeated switch and removal; extend Claude/agy scripted store to messages after removal | — | Next Round | — | lifecycle and continued delivery | Revisit design/ownership after failure-origin review. |
| API-06 | all | Integrated gates | commands in excerpt from repo root | M2; 1347c40743 + working tree | Pass | API-06-integrated.txt | 0 new pairs, 41 contract and 85 order tests, 0 production errors; test baselines 773/85, codegen check | Fixed omitted catalog declaration after first failure. Conversation gate rebuilt server; discarded overlapping API-05a startup. Not a substitute for SR-013 recheck. |

## Acceptance-Criteria Proof

Status for CRR-006 only, automated portion unless explicitly separated. No inference of readiness for SR-013. All treated as critical.

| AC | Critical | Cases | Result | Limits |
|---|---|---|---|---|
| 001 | Yes | 01–04,04b,08,10c,k | Proven | Existing own account without a file; agy and live exclusions below. |
| 002 | Yes | 01,03,08,09d,11 | Proven | Unreadable and expired API plus rendered units; same-address workspaces on real page. |
| 003 | Yes | 02,03,08,11 | Proven | PTY entry, duplicate, cancellation, failure cleanup. |
| 004 | Yes | 03,05,09d,10c,k,10g2,11 | Proven | Refusal and new process, subject to below exclusions. |
| 005 | Yes | 01,05,05a,10c,k,10g2 | **Not Proven** | Application loses the stream on the first input after Switch; cannot continue. Standalone success is not enough. |
| 006 | Yes | 01,05,05a | Not Proven | Busy standalone passes; application follow-through after quiet end unreliable. |
| 007 | Yes | 01,05,09d | Proven | Correct generating identity and reset, old and removed cases. MSP-83 pending. |
| 008 | Yes | 05,09d | Proven | Continue on same thread at second limit, correct reset; MSP-83 pending. |
| 009 | Yes | 03,05,08,11 | Not Proven | Explicit removal and busy protection passed; check application binding after idle account removal too. |
| 010 | Yes | 01,05,11 | Proven | 401 and history with opaque identity; unit rendering of guidance. |
| 011 | Yes | 02–05,08,09d,11 | Proven | Synthetic canaries, data + API + recorded files, rejected folder share. |
| 012 | Yes | 01,03,10c,k,10g2 | Not Proven | Direct setting/instruction and skill proof for Claude/Codex. Grok keeps HOME, real 2.x received skill + agent instruction; 1.x pending. |
| 013 | Yes | 01,04r | Proven | STATE_ONLY drives old row, no Add. No new upstream relay mechanism. |
| 014 | Yes | 01,03,05,10c,k,11 | Not Proven | First-write stand-ins read back after removal and Codex process proof. Need Claude and agy full follow-through, not only file reads. |
| 015 | Yes | 01–03,08,11 | Not Proven | Re-sign all four synthetic added accounts. Complete never-signed-in matrix after SR-013. |
| 016 | Yes | 01–03,08,11,12 | Proven | Reattach and input, exit, close, timeout and Linux process group. |
| 001,004,005,012 agy model path | Yes | 10a | Accepted Unverified Risk (DEC-004) | No local model route; signed-in instruction/tool/reply remains ASM-001. |
| 001,003–005,009,012,014,015 real sign-ins and persistence | Yes | 03,10 | Only The User Can Check | DEC-009, ASM-001/002 **open** until founder ready after automation. Loopback and stand-ins cannot establish vendor authorization or OpenAI acceptance; DEC-010 cannot show xAI permits two accounts or that 2.x uses the selected login for a turn. ASM-003 Linux agy keyring open; PTY proof not keyring evidence. |

## Validation confidence scorecard

Post-repository column evaluates repository-only proof (including the failing application check); final adds realistic surfaces. Standalone browser and CLI probing began while repository validation was ongoing; this is a retrospective split, not an earlier gate decision.

| Category | Repository | Final | Support | Uncertainty / how to improve |
|---|---:|---:|---|---|
| Requirements and AC | 50% | 50% | 01–05a | AC-005 fails; rerun app plus stores. |
| Changed-boundary directness | 90% | 96% | 02–05a,08–12 | Strong direct failure and process proof; add Grok 1. |
| Integration realism | 75% | 90% | 04,05a,08,10 | Real application and agents, simulated vendors. Add fenced 1.x. |
| Environment, identity and fixtures | 85% | 91% | 03,07,08,10,12 | Real processes on disposable homes, two OSes, missing second Grok line. |
| Failure, lifecycle and recovery | 50% | 50% | 05a,09d,11,12 | Binding lost despite successful acceptance; recheck stream for every input, remove and switch back. |
| User surface | 78% | 90% | 01,08,09d | Two real windows and two languages; production phone not rerun. |
| Durable regressions | 83% | 87% | 02–05,08,09d,11 | Test the real application binding lifecycle durably; current unit stub did not catch failure. |

Simple mean: **73.0% → 79.1%**. Critical proof incomplete; three final categories below 90%; gate 95% not met.

## Broader validation decision
Required: browser (Settings, interrupted login, history, failure cards), real CLI with loopback model, Linux PTY lifecycle, application worker and packaged Electron spawn. The browser disproved suspected list overflow; application probe exposed lost lifecycle events not caught by the run-service stub. No interaction with the user's desktop session. Native shell launch not claimed; UI uses existing browser surfaces. Next round targets the failed lifecycle first.

## Persisted data and compatibility
Directly Usable — No Migration: no accounts file → existing Default, new isolated home and linked history, retained first write after deletion, cold restart and pending cleanup (03,08,11); pre-identity history proof via IMP-18 and conversation-order only where exercised. No migration needed or observed. No legacy auth mode, dual write, request-time upgrade, old labels or compatibility-only cases retained. No compatibility referral. Open AC-014 proof above.

## Durable coverage changed
Yes. Relative to autobyteus-server-ts/tests:
- Updated e2e/helpers/agent-runtimes-e2e-harness.ts, fixtures/agent-runtimes-fake-cli.mjs and e2e/runtime/runtime-management/{agent-runtimes-graphql,agent-runtimes-sign-in-before-check,available-agent-runtimes-graphql}.e2e.test.ts (02–04,11).
- Added during this ticket and redesigned: e2e/runtime/runtime-management/runtime-accounts-graphql.e2e.test.ts (03,05,11). Updated e2e/update-notifications/agent-runtime-update-notifications.e2e.test.ts (04b).
- autobyteus-web/tests/e2e/runtime-management/: updated agent-runtimes-settings-probe.mjs and added account-failure-cases.mjs (08,09d).
- Redesign test delta 77da47bb13..1347c40743. No removals by this role in redesign; no test review requested on failure.

## Dependencies and cleanup
Vendor identity/update programs and responses scripted, no external account or secret access; CLI exceptions described by case. NAT fixture adapted from native-application-tool-search, real commands/worker and SDK subscription, scripted Codex process. All test-owned servers, PTYs, headless browsers, Linux test execution, clone, generated temporary suites and homes stopped/removed. Kept evidence excerpts and rerun scripts; no deletion of shared builds or other roles' files.

## Preliminary classification and latest authoritative result
**Fail — API-05a, UC-004 / AC-005. Preliminary Design Impact, Solution Designer if confirmed.** Source review CR-012 established use of the new method, not subscription continuity. Design-spec lines 603–605 explicitly move application runs inside input readiness using manager quiescent termination. While the first post-Switch input is accepted and reaches the right process, the application receives BINDING_ENDED instead of that turn's events. Unlike an application-requested model switch, the application did not request shutdown, and reopening later cannot deliver the missing live stream. Inspect standalone-agent-run-lifecycle-service.ts:116–139, application-run-observer-service.ts:305–328 and application-agent-target-authorization-service.ts:203–206. Confirm whether design or local implementation owns the termination notification. No product edits. Focused failure-origin review by Code Reviewer; not a pass or delivery request. No open decision request: DEC-004, DEC-009 and DEC-010 govern outstanding checks above.

## DEC-010 recheck after IR-009 (2026-12-21, not a new verdict)

Directed by Solution Designer while API-05a/b await reviewed SR-014. These rows supersede the Grok evidence status only. API-REV-001 remains the last completed result. Same M2, 9a8ea4c67a; IR-009 code 2dce1180f8. RUN_GROK_VERSIONS_E2E=1, sandbox-exec no-network.sb, external TCP attempt must fail with EPERM before the real CLI launches. Synthetic identities and disposable homes only.

| ID | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
|---|---|---|---|---|---|---|---|---|
| API-10g2 | 3,4,9 / 1,4,5,12 | Real 2.0.25 agent and loopback responder | bash launchG 2 with installed grok executable; script in prior probe | M2 | Pass | API-10g2-reviewed.txt, API-10g2-probe.txt | EPERM; correct added GROK_AUTH_PATH, four seeded variables absent before injecting route, MCP success, tool peer, answer, follow-up sees prior input with no path override | Stand-in login and identity; no proof of actual 2.x login selection during a turn. Does not prove xAI accepts a second account. ASM-001. |
| API-10g1 | 1–4,7,9,11 / 1,3–5,9,12,15 | Real 1.0.116 program throughout, product login, REST loopback OIDC, model responder and AutoByteus tool | RUN_GROK_VERSIONS_E2E=1 bash tickets/in-progress/runtime-accounts-498/evidence/API-10g1-run.sh | M2; separate temporary install before fence, additionally denied access to user .grok and keychains | Pass | API-10g1-reviewed.txt, API-10g1-run.sh | EPERM first; SIGNED_OUT, signedIn then added, PTYs ended, two distinct synthetic identities, added active, zero model calls. Agent instructions + skill, tool success and peer, first answer. Default follow-up has earlier input. Remove with no sign-out warning, folder gone, own verified again. | No CLI adapter. Initial audit assumed three model POSTs and flagged CLI context as user prompts. Instrumented all POSTs: 3 with agent tools, 4 auxiliary. All 7 during genuine turns with only sent prompts plus CLI metadata, no whoami. Disposable installations and homes removed. No proof of xAI account acceptance. |

This closes the independent DEC-010 environment gap for both lines, not API-05a. No changes to the overall score, verdict, product, or durable tests at this checkpoint. The outstanding live check stays with the founder under DEC-009 only when ready.
