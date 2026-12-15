# API/E2E execution coverage — autobyteus-852

## Round

- Round 3 (API-REV-003) reopened on IR-003/SR-003 after DR-002; see investigation Round 3 for reuse. Earlier observations retained for unchanged inputs.

- Round 2 after CRR-001, IR-002 / SR-002. Reviewed API-REV-001 (1335f0b943). No target merge. Rechecked API-02 evidence and identical test inputs first; no changed behavior or unresolved in-scope failure. Round 2 reused the original runs; only the disposition changed. Plan: api-e2e-coverage-investigation.md including amendments. History: api-e2e-revision-record.md API-REV-002. Progress: api-e2e-test-progress.md.
- Round 1: recovered API-01/03/06 and API-02 layer output from timestamped records after runtime change. API-06 ran during API-02, not after scoring. Added the missing type gates.
- Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/ios-privacy-dictation-852/tickets/in-progress/ios-privacy-dictation-852/evidence/ (paths below under api-e2e unless marked implementation).

## Routing classification

Small / Low, Direct Low-Risk. Success goes to Delivery. Proportional test-code review: Not Required — direct low-risk route.

## Tested builds and environments

| Env | Commit | Platform | Runtime | Settings |
| --- | --- | --- | --- | --- |
| M | 5dbe8306b1 | macOS | Node 22.23.1, pnpm frozen install | API/E2E worktree root unless -C specified; no provider credentials or user instance |
| M2 | 516ac0893e | macOS | git, same Node | IR-002 fast-forward; no runtime or test differences (API-01-limit.log). All M runtime results reused. |
| I | 516ac0893e | macOS | Xcode 26.1.1 | dedicated iOS 26.1 simulator |
| R | e309ac1839 | macOS | Node 22.23.1 | r2 worktree root; tagged extension and isolated test data |

## Cases

| ID | UC / AC | Boundary | Command or steps | Env | Result | Evidence | Look for | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| R-IMP-01 | UC-001/2 AC-001/2 | Markdown | Reused IMP-01 | — | Pass | — | — | 10a0fe0428 to M changes only ticket files. |
| R-IMP-02 | UC-004 AC-003 | scope | Reused IMP-02 | — | Pass | — | — | Same preserved sections in IR-002. |
| R-IMP-03 | REQ-003 AC-004 partial | GitHub GFM | Reused IMP-03 | — | Pass | — | — | IR-001 only, replaced by IMP-06. |
| R-IMP-04-05 | project | guards/catalog | Reused IMP-04/05 successful checks | — | Pass | — | — | Inputs unchanged; module tests missing dependencies covered in API-02. |
| API-01 | UC-001/2/4 AC-001..003 | policy facts | Compare target and word diff vs a7ebaa88b0 with git show/grep at v1.5.18-beta.3, voice-input-v1.0.0, runtime v0.3.2 | M, M2 | Pass | API-01-statement-check.md, API-01-limit.log | 21 of 21; rows 3, 9–17, 19 | SR-002 made auto-stop explicit. Rechecked target, both bullets and intervening memory statement; see “Current verdict”. |
| API-03 | gates | repository | python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:module-cycles --ticket; pnpm -C autobyteus-web audit:localization-literals | M | Pass | API-03-gates.log | Licensing is consistent; hygiene exit 0; no new reciprocal folder pair; zero unresolved findings | Ticket mode origin/personal 7fa69d388f, base a7ebaa88b0, candidate 5dbe8306b1; no cycle findings. Module-type warning only. |
| API-06 | UC-001/2 AC-004 baseline | public page | curl blob and raw URLs in evidence; compare raw with git show a7ebaa88b0:docs/privacy/ios-mobile-privacy-policy.md | M | Pass | API-06-public-url-before-merge.txt | 2 × HTTP 200, raw equals base, no new heading | Not post-merge proof. |
| API-02 | project | others | pnpm -s test-catalog:files others; per-layer files relative to each package. Server prepare:source; node --test (scripts-node); server pnpm exec vitest run (server-unit) --no-watch --maxWorkers=2; pnpm test:integration:prepare then same vitest command for server-integration without workers flag; autobyteus-ts pnpm exec vitest run (package); after pnpm -C autobyteus-web exec nuxt prepare, web pnpm test:nuxt (web-nuxt) --run --maxWorkers=2; root pnpm test:conversation-order and pnpm test:native-input-history. Focused repeats in log. | M | Fail | API-02-others.log, API-02-focus.log | 116+160+1+4+18+85 passed; NAS-80 assertion and failed import, both exit 1 | Initial web collection lacked .nuxt/tsconfig.json; use rerun after prep. native-video-node.mjs is a fixture, not a test. **Out of scope per CRR-001**: NAS-80 (FU-852-004 → autobyteus-854); native-input-history (FU-852-005 → autobyteus-827). Both pre-existing; no rerun or fix here. |
| API-04 | UC-001 AC-001 | composer, route and logging policy | pnpm -C autobyteus-web test:nuxt (four specs) --run --maxWorkers=2 --reporter=verbose; pnpm -C autobyteus-server-ts exec vitest run (four tests) --no-watch --maxWorkers=2 --reporter=verbose; exact paths in log | M | Pass | API-04-facts.log | 59 web and 19 server; “another origin”, “without sending”, “NAS-79/80” | Logging tests exercise levels, not payload absence; API-01 proves the logged fields. NAS-79/80 lacks the full second ID. |
| R-IMP-06-07 | UC-001/2 AC-001/2 REQ-003 | revised target and GFM | Reused IMP-06/07 | — | Pass | — | — | IR-002 policy unchanged since 86a8509514. Supersedes R-IMP-01/03. Only two insertions in dictation; R-IMP-02 still holds for preserved sections. |
| API-07 | gates | types | pnpm -C autobyteus-server-ts typecheck; pnpm -C autobyteus-web typecheck | M | Pass | API-07-types.log | two PASS, production errors: 0 | Existing test errors at baseline: 848 server, 85 web. M fast-forwarded to M2 during web gate; no code or build inputs changed. |
| API-05 | UC-001/2 AC-001/2 | iOS core and hosted | autobyteus-ios/scripts/prepare-demo-web.sh --build; generate-project.sh; simctl create, boot, bootstatus, privacy grant microphone; xcodebuild test -jobs 2 -parallel-testing-enabled NO with four -only-testing selectors and dedicated derived data (exact commands in log) | I | Pass | API-05-ios.log | 10 core + 3 hosted; TenMinuteCap, RemovingANode, LeastRecentlyUsed, InterruptsInsteadOfReturningPartialAudio; TEST SUCCEEDED | No skips. Synthetic input, not a physical recording. |
| R-IMP-08/09 | UC-001/2/4 AC-001–003 | SR-003 target, GFM and diff | Reused IMP-08/09 | — | Pass | — | — | Policy unchanged since 68c4342dae. Supersedes IMP-06/07 for current text. |
| API-01 (SR-003) | UC-001/2/4 AC-001–003 | temp file, retention, removal and build | Diff approved target, inspect IMP-08 render; git show voice-input-v1.0.0, git grep v1.5.18-beta.3, compare beta.4, gh api run 49569396728 and jobs | R | Pass | API-01-interruption.log | diff exit 0; lines 37, 266–283; store paths, stop refusal, recursive delete; 404 and upload success | S-12/18/19; S-17 corroborated through upload not binary inspection. Earlier #14 qualified by SR-003. |
| API-08 | UC-002 AC-002 | extension removal | pnpm -C autobyteus-server-ts prepare:source; pnpm -C autobyteus-server-ts exec vitest run tests/unit/extensions/extension-manager.test.ts --no-watch --maxWorkers=2 --reporter=verbose -t (two titles in log) | R | Pass | API-08-manager.log | 2 passed: delete folder then entry; EXTENSION_STOP_FAILED deletes nothing | 34 filtered out. Generic extension fixture, same manager and folder logic. |
| API-03 (SR-003) | project | r2 gates | python3 scripts/check_licensing.py; python3 scripts/check_repository_artifact_hygiene.py; pnpm check:test-catalog; pnpm check:module-cycles --ticket | R | Pass | API-03-reopen.log | OK; new reciprocal folder pairs: 0 | Ticket mode origin/personal 499300de9d, base ce9c8dbcb1, HEAD e309ac1839, no findings. Reuse integrated type gates delivery/DR-001-gates.log (e64f1c4fce), code identical. |
| API-09 | UC-001/2 AC-001/2 | released transcription lifecycle | python3 -u probe.py in /private/tmp/852-r2.hDfcDDsX: run tagged module start + actions.transcribe with synthetic PCM; success, handled error, forced host exit after worker read, fresh start on same directory, manual unlink | R | Pass | API-09-lifecycle.log | 0 files on completion/error, intact 3244 bytes on interruption and restart, 0 after deletion | Real module and filesystem; protocol fixture instead of speech model. Not a normal quit test. |

## Acceptance-criteria proof

Criticality below is for this pre-merge validation, not a waiver of the remaining delivery and coordinator actions.

| Criterion | Critical | Cases | Result | What to verify / remaining action |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-01, R-IMP-08/09, API-04/05/09 | Proven | API-01 SR-003 verdict, IMP-08 render and API-09 residual WAV after restart establish the exception (S-12/19). IMP-06-07-sr002-text.log: both stop paths disclosed. API-04: “transcribes at the limit”, “only to the bound node”, “without sending”; API-05 WAV cap and interruption. |
| AC-002 | Yes | API-01, R-IMP-08/09, API-05/08/09 | Proven | API-09 manual deletion, API-08 successful Remove and refusal, API-01 path composition (S-18). API-01 rows 2–3, 6–7, 19–20: S-3 and S-14; coordinator removes saved entry and cached media together. API-05 checks the stores separately. |
| AC-003 | Yes | API-01, R-IMP-02, R-IMP-06-07, R-IMP-08/09 | Proven | implementation/IMP-01-02-text-and-diff.log shows only the approved node clause in preserved sections; IMP-07 changes only dictation; IMP-09 inserts only the interruption exception and deletion choice. |
| AC-004 | No | DR-002 prior publication, R-IMP-08/09 (preconditions only) | Not Proven | Delivery after r2 merge: check both exact URLs in delivery/DR-002-public.txt for the heading, merge date, “the temporary file can be left behind”, extensions/voice-input/data/temp and “remove Voice Input, which deletes its folder”. Compare raw bytes. Heading/date alone also match the earlier version. Update the date if not Dec 15. GitHub GFM render is not publication. |
| AC-005 | No | None | Not Proven | Solution Designer sends revised SR-003 app-privacy-assessment.md to PM for 851; no receipt asserted here. |

## Compatibility / legacy scope and persistence

No compatibility policy, retained path, fallback or compatibility-only tests. Reviewed both checks in IR-003: Not Affected for persisted data, no code or migration. No escalation.

## Durable coverage changed in the codebase

None added, updated or removed. No review attachments or removal diff. The document requires a factual comparison, not a copy of the prose asserted in a test. Neither failing check was invalidated by this ticket.

## Dependencies mocked or emulated

| Dependency | Method and reason | Confidence limitation |
| --- | --- | --- |
| Phone bridge, fetch and model | API-04 synthetic bridge events, mocked responses, Fastify injection with fixture identities and byte-count extension | Tests show routing and draft effects, not model processing, physical capture or payload-free logging. API-01 checks the real implementation. |
| iOS audio | API-05 isolated simulator and test PCM for deterministic route/input loss; simulator permission pregranted | Not a microphone, OS consent prompt or actual phone call. |
| Worker and extension | API-09 real released module with local protocol worker; API-08 real manager with test extension | Deterministic interruption after WAV read without model installation. Removal verified separately on identical manager code, not on the stranded WAV itself. |

## Confirmed failure origin — API-02

**Pre-existing, unrelated to this change.** CRR-001 in code-review-report.md supersedes the preliminary Local Fix. Both commands in API-02-focus.log should exit 0. Instead:

1. FU-852-004 → autobyteus-854. The guard expects no missing full IDs, but reports NAS-80. Its whole-word regex cannot infer NAS-80 from “NAS-79/80”. The actual route test passes (API-04).
2. FU-852-005 → autobyteus-827. The harness must collect; it still imports agentRunCollaborationChildHydration at line 19, absent from the source directory. The failure survives Nuxt preparation, unlike the initial missing tsconfig setup error.

The focus log shows identical git trees for server, web, scripts and test-support on base and both implementations. No separate base execution claimed (TESTING.md rule 9). No AC depends on the guard's naming format or the collaboration harness. The Code Reviewer confirmed both causes and traced the removed module to c17a11f2ef. Existing follow-up Tasks own the fixes. The Solution Designer already routed both to the PM.

## Validation confidence scorecard

Scores concern the policy change, not general branch health, publication or transmission of the assessment.

| Category | Post-repository | Final | Support | Residual uncertainty | Further proof |
| --- | --- | --- | --- | --- | --- |
| Requirement and acceptance-criteria proof | 100% | 100% | API-01/08/09, R-IMP-02/08/09 cover all pre-merge statements and scope | None for the map and diff | AC-004/005 later |
| Changed-boundary execution directness | 100% | 100% | Exact target diff and GitHub render (API-01, R-IMP-08/09) | None for candidate text | Recheck if edited |
| Cross-boundary integration realism and mock gap | 95% | 95% | API-01/04/05/08/09 exercise the app, manager and released module separately | Worker simulated; no physical power loss | Live model run |
| Environment, configuration, identity, fixture fidelity | 95% | 95% | API-01/04/05 tagged source, own simulator and scoped identities | A-1; S-17 corroborates A-2, no binary or hardware | Compare signed build and device |
| Failure, edge-case, lifecycle and recovery | 90% | 95% | API-01 finally block, API-08 Remove/refusal, API-09 abrupt loss, restart and deletion | Normal quit unmeasured; policy says “can” | Graceful shutdown study on 857 |
| User surface | 95% | 95% | R-IMP-08/09 GFM; DR-002 confirms path | Public page not updated yet | Delivery URL check |
| Durable coverage quality and relevance | 95% | 95% | API-04/05 guard key facts; API-01 covers statements not asserted by code | No automatic prose drift or log-payload check; API-02 detects test naming debt, not missing transcription behavior | Recheck on fact changes, follow-up 854 |

Round 3 post-repository = 670/7 = **95.7%**. Final = 675/7 = **96.4%**. API-09 closed the abrupt-stop evidence gap. No category below 90%; 95% target met. All critical pre-merge criteria directly proven. The earlier mandatory group run had only the two confirmed out-of-scope failures.

## Broader validation decision

**Required — lifecycle probe API-09, completed.** The current disclosure hinges on an exception previously treated as a follow-up. Exercise abrupt process loss, restart and deletion in the released extension; a browser or physical microphone cannot verify residual node files. IMP-08 proves the candidate render. Delivery checks actual publication.

## Temporary methods and cleanup

| Item | Run-owned | Action | Result |
| --- | --- | --- | --- |
| iOS simulator in API-05-ios.log | Yes | Shutdown, delete, check UDID absent | Removed |
| Derived data, generated iOS project/demo, untracked SDK dist outputs, test temp DB, URL copies and run scripts | Yes | Moved generated files out of worktree; isolated in /private/tmp/api852 for temporary retention | No watch process, app session, provider or real user data used |
| Worktree and evidence | Yes | Keep branch and install for review. Committed excerpts; verbose command output where captured under /private/tmp/api852/logs/ (ios-full.log, API-02-focus.log, API-04-facts.log, API-07-types.log) | Historical; prior scratch removed during DR-002 |
| Round 3 probe and tests | Yes | Synthetic data removed by temporary directory cleanup. Child hosts exited and worker EOF verified after interruption. Build outputs isolated in /private/tmp/852-r2.hDfcDDsX alongside local logs and probe. | No active test processes. Existing user services untouched. |

## Latest authoritative result

- **Pass — API-REV-003, direct to /delivery_engineer.** 96.4% final. No new failures or durable test changes. API-02 remains historical, not a pass on the new base.
- AC-001–003 proven. AC-004 and AC-005 require delivery and coordinator actions for SR-003. No user-only checks or accepted unverified risks. No push or release by API/E2E.
