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
