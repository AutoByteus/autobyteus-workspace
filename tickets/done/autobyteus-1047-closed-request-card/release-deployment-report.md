# Delivery and beta release — autobyteus-1047-closed-request-card

DR-001 · Large / High, independent architecture, source and test reviews. Release authority: requirements-doc.md SR-034 (user authorized beta only), RELEASE.md on personal 92f0f92b86 (blob 2402716c43). No guide change or exception needed. See handoff-summary.md, delivery-revision-record.md and docs-sync-report.md.

## Integration and checks

Investigation bootstrap 8121047481 on origin/personal. Clean reviewed f071f7efe8 (common base f942368f1d); no checkpoint needed. Fetched and merged 92f0f92b86 into codex/autobyteus-1047-closed-request-card as a8176c6781, confirmed second parent. Documentation synchronized after verification.

1. Integrated gates on Node 22.23.1, temporary HOME and TMPDIR under env -i with PATH, GOMAXPROCS=2 UV_THREADPOOL_SIZE=2 RAYON_NUM_THREADS=2 NODE_OPTIONS=--v8-pool-size=2 nice -n 10. All passed:
   - pnpm check:module-cycles — integrated strict, target and base origin/personal 92f0f92b86, HEAD a8176c6781. No new reciprocal pairs. Accept the two advisory web folder expansions (depth 2: 98→99, depth 3: 115→116): components/userAction shares the request presentation between conversation, Activity and mobile; same as IMP-12 and API-09.
   - pnpm check:test-catalog (3811 files, 82 groups); pnpm check:contract-dist (all three match); python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py. Neither side changed GraphQL operations or generated GraphQL.
   - pnpm -C autobyteus-web typecheck and pnpm -C autobyteus-server-ts typecheck: zero production errors; test baselines 84 and 711 unchanged.
2. No hand resolutions; no common paths.
3. No ticket tests affected by 1049: Windows setup, install layout, WSL and host management do not alter request surfaces, test setup, storage or runtime behavior.
4. No incoming installer/setup tests exercise 1047. Reuse validated results outside these gates, including the fresh macOS ARM64 build in API-08. No release workflow, packaging or gate edits by 1047.

## Verification from evidence — sufficient

Checked the execution report against the files below and the corresponding test assertions. All 14 criteria proven. Numbers denote API case files in evidence/ unless specified.

| AC | Evidence examined | What it proves |
|---|---|---|
| 001 | 05-a case 1, phone/details PNGs, 05-b case 2, IMP-03 | Ordinary compact card; details contain ordered questions and choices. Other and review summaries. |
| 002 | 05-a cases 1/3/4, 05-b case 2, 08D | Both clients show only answers under You, including Done / Looks good, or answers then own words. |
| 003 | 05-a cases 1/3, IMP-03 and UserMessage.spec.ts | No answer in position 2; 3 stays 3. Composer hides gaps but recipient sees the marker. Completely empty submission collapsed. |
| 004 | 05-a case 1, details PNG | Chat scroll 325→325, other tool and Back after reload both true. |
| 005 | 10, 04 resume, 05-b 1016-1, IMP-03 | Current reader displays older quoted answers; persisted requests restored and answered. No older binary claim. |
| 006 | 05-a/b, IMP-03/10 | Five probe assumptions corrected, affected IDs plus Activity control passed in b; 27 distinct, including retry, peer and archive. |
| 007 | 05-b case 2, 05-a 1016-2, 08D, IMP-01/02 | Two links and file, approval and edits, real desktop viewer; invalid links, wrong action and missing targets refused. |
| 008 | 05-2-form.png, 05-b, 08D | Phone names node for localhost, desktop opens it; isolated packaged app made one real GET to local preview. |
| 009 | 04-codex/claude/gemini | Each 21/21 wanted, 0/9 unwanted; each 3/3 linked page requests with screenshots available, no extra calls on file-answer controls. Gemini page setup corrected before scoring. |
| 010 | 05-a case 4, 05-b case 2, IMP-01/03 | Review and other descriptions in form and details; optional absence and invalid length/placement covered. |
| 011 | 04 pairs, 05-a case 4 + carried PNG, IMP-02 | Two real calls 28/391.9/18.8 ms apart respectively; only second signals replacement, Street market carried, Done closes. |
| 012 | 03, 04 ABSENT, 06, 10, IMP-02 | Six runtime offers; no note/tool when unselected. Both editors enabled then removed it in four new chats. Application exclusion and surviving requests covered. |
| 013 | CRR-002, IMP-01/02 | Exact text comparison including 12 arguments, note, results and refusals; example and parser checks. |
| 014 | 04 QUESTIONS, 05-a cases 1/3/4/5, edited PNG, 07, IMP-10/11 | Each runtime 10/10 suggestions, 0/2 private facts. English and Chinese edits, Send vs ordinary chat, keyboard, clear, restore and caret. |

API-REV-001 96.3% (96/99/96/96/96/95/96), all categories above 90%. Signed-in live model trials are finite samples, separate from deterministic real client journeys with scripted agent steps. Android emulator keyboard and accessibility focus, not spoken TalkBack or physical iOS. API-08 packaged terminal spawn passed. No user check, missing evidence or acceptance waiver.

## Release and data

Archive: tickets/done/autobyteus-1047-closed-request-card. No migration or operator action. DEC-009: API-10 loaded answer_questions and other, skipped the retired review_files with a warning and left the file unchanged. Historical calls remain. See release-notes.md for opt-in and Windows instructions. Roll back a regression by reverting the affected change on personal and publishing a newer fix. Never move a tag or install an older Windows version over this one. No standalone deployment or mirror update for beta.

Pre-publication check: the unpushed range had host-derived Git identities and two design handoffs used a local address. Replaced with role identities and a documentation address (handoff-summary.md map). Integrated strict cycle check repeated on 91ad909f5f with same target, base, result and two dispositions. Diff from original integrated tree limited to those two historical examples. Re-fetch after verification unchanged.

## Finalization and pre-tag checks

- Staged archive hygiene passed. Ticket commit 3c3ca30ad5 on codex/autobyteus-1047-closed-request-card passed the Secret Gate (64 commits) and privacy check, then pushed. Fetched personal, created finalize/autobyteus-1047-closed-request-card from 92f0f92b86. Merged --no-ff at e7b28793bf, confirmed second parent 3c3ca30ad5 and identical tree. Secret Gate passed (65 commits), refetched unchanged target, pushed HEAD:personal.
- On the merge: python3 scripts/check_licensing.py and python3 scripts/check_repository_artifact_hygiene.py passed. scripts/check_secrets.sh v1.5.22..HEAD passed (85 commits). Verified official admin access, both public key matches and JSON/signature pairs, voice-input present in the catalog.
- Frozen offline pnpm install, pnpm -C autobyteus-server-ts prebuild and build passed. Built-node listing probe without overrides: verified, 2 entries. Ran one heavy job at a time (1-minute load 22.42 before build, 25.18 at smoke; narrow checks first). Checked Grok plan headroom before both checks: complete including reset, within cap. No increase in on-demand use. No provider keys or waivers. python3 scripts/release_smoke.py returned 0:

```
Release smoke check
runtime     scenario                                      result  reason
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           PASS
codex       brand-new team member                         PASS
codex       different same-named skill                    PASS
grok        new run + restore, linked workspace (2.0.31)  PASS
grok        brand-new team member (2.0.31)                PASS
grok        different same-named skill (2.0.31)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.122)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.31)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

commit    e7b28793bf383cbb44758a595aba301c24095612
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 111s, antigravity 20s, autobyteus 9s, grok-versions 437s
result    PASS
```

- Separate signed-in Grok check per RELEASE.md, env -i, --maxWorkers=1 --retry=0: exit 0, exactly one selected test passed; one GROK_RELEASE_TURN for 2.0.31, instruction marker present, list_available_agents succeeded once, turn completed, token total and call accounting matched.
- First-parent ticket merges since v1.5.22: 1049 and 1047. With tags fetched, git tag --contains e569d8c41b was empty before tagging. Combined the required pre-1.5.14 line, explicit opt-in for existing agents, Windows instructions, improvements and fixes and request changes in release-notes.md. Used a private temporary directory for the notes.
- Removed only generated SDK outputs, verified clean tree. bash scripts/desktop-release.sh beta --branch finalize/autobyteus-1047-closed-request-card --no-push. Process-only normalization of official SSH alias to the same GitHub HTTPS repository; admin signing check passed (v1.5.22 witness 52832385822 attempt 2). Migration recorder passed, order unchanged. Version only, release commit 0b988123e1a0bf746a4343bc74dc2791bc46bf50. Refetched personal at merge and passed Secret Gate, then pushed personal and one annotated tag v1.5.23-beta.1. No stable tag.

## Publication

Tag-push runs on that commit, monitored together:

| Workflow | Run | Outcome |
|---|---|---|
| Android APK | 52946822735 | Success, attempt 1 |
| Server Docker | 52946822687 | Success, attempt 1, image and both packages |
| Desktop | 52946822638 | Success, attempt 1, including Linux signing, Windows archive and updater publication |
| iOS App Store Connect | 52946822578 | Success, attempt 3. Build/tests 163941538663 and upload job 163956226403. TestFlight upload only, not public App Store review. |

iOS attempts 1 and 2, jobs 163927200040 and 163934384145: platform failures. Both cancelled before any step ran: “The job was not acquired by Runner of type hosted even after multiple attempts”. For each, gh run rerun 52946822578 --failed on the unchanged tag. No other rerun. After a local application restart, resumed monitoring the existing run.

Verified GitHub prerelease and 30 assets (evidence/DR-assets.txt): names and sizes, APK checksum, signed server descriptions and archive digests, WSL parts, four updater manifests newer than all six server files. Separately downloaded the Windows installer and confirmed its SHA-512 against latest.yml. Docker Hub beta and version indexes match for amd64 and arm64; GitHub Latest and Docker latest still 1.5.22. After all four passed, prefixed generated notes with the archived notes, keeping one copy of the duplicated Full Changelog link. Read back the published body and verified all Windows guidance and opt-in instructions: https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.23-beta.1.

## Checkout, cleanup and completion

The user's personal checkout at /Users/normy/autobyteus_org/autobyteus-workspace-superrepo fast-forwarded from 92f0f92b86 to 0b988123e1 without changing its local status entries. This receipt follows on personal; its push and final checkout SHA are confirmed in the terminal message rather than written into the commit itself.

Verified ticket and finalize tips in origin/personal. Deleted only the remote ticket branch at 3c3ca30ad5 with an exact-tip lease; no remote 1047 branch remains. Removed the clean dedicated worktree /Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1047-closed-request-card and deleted both merged local branches with -d. No ticket entry left to prune. No published tag changed.

DR-001 Delivery Completed. Verification, archive, repository finalization, beta publication and cleanup complete. No other deployment required. No unresolved blocker. Return to Solution Designer for receipt verification and prompt routing of the separate stable Task (FU-004).
