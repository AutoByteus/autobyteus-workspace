# API/E2E Execution Coverage Report
**Round 4 Pass · 95.0%.** CRR-008 test corrections complete; no product change. AC-034 passed for the six required gpt-5.5 trials under DEC-021. The mini model resumed a stopped Team without consent in both diagnostic opportunities. DEC-022 remains open before any manager-branch merge.

## Round
- [Coverage investigation](api-e2e-coverage-investigation.md), [API-REV-004](api-e2e-revision-record.md), [test progress](api-e2e-test-progress.md).
- CRR-008 / IR-005 / SR-020 / ARCH-REV-005. Reviewed API-REV-003 and the test review. No base merge. Retain all unaffected evidence. Rerun corrected Team and switch journeys, check script discovery and catalog. No manager repeat.
- R3: CRR-007 / IR-005 / SR-020 / ARCH-REV-005. Reviewed API-REV-002 and retested H on the revised manager. No base merge. Retain prior results for unchanged paths only; historical failures below have dispositions in API-REV-003.
- Plan changes: DEC-021 fixed the model and expanded the trial count before execution. See Broader Validation Decision for alternatives to personal logins and the unrun variants.
- Evidence: /Users/normy/autobyteus_org/autobyteus-worktrees/team-member-stop-729/tickets/in-progress/team-member-stop-729/evidence/api

## Routing Classification
Large / High · Reviewed → Code Review. Proportional test-code review **Required**: 14 cumulative paths including the launch script; correction review only (nine paths since CRR-008, listed below).

## Tested Builds And Environments
- R4: same worktree, Node, macOS and isolated Chrome profiles. TR1: Nuxt dev, real editor, mocked GraphQL and status feeds. TR2: Nuxt dev, paired phone bundle (TR2build), real worktree server dist and scripted LM Studio and Codex. Private HOME and TMPDIR under env -i; no user credentials or live inference. The log headers give starting commits; mapping to committed edits below.
- R3: macOS 26.5.2 arm64, Node 22.23.1, pnpm 10.28.2. Studio source unchanged since 33757900d1; test commits through b36b758b47. G6r3: frozen clean clone cf293d42f0, unsigned personal 1.5.20-beta.5, Electron 42.11.16. E4build: paired production mobile web, emulated phone Chrome 159.0.8154.112. Isolated identities and disposable data, not the installed app.
- R3 manager: archive ae70cd661c415b481dbd2633f85945b1e9ce94d1, native runtime via gated test vault; separate instance per trial. H-method-r3.md documents the worker fixture and status reads.

Historical: **Round 2 FAIL — H2/H3/H4/H5, AC-034 (REQ-021).** Review live manager behavior before approving. H1 registration fixed.

Round 1 · SR-017 / ARCH-REV-005 / IR-002 / CRR-002 · Large / High, reviewed.
ENV1: c17a77a7ed (33757900d1 source), macOS arm64, Node 22.23.1; test changes listed below. Evidence relative to evidence/api unless noted.
Round 2 · SR-018 / IR-004 / CRR-005 · software a99da8ce6a, test commit d7f22c4af6, manager d1c91f2. Additional DCM tests at 3ff45a7664 and 30c0d4c041. Earlier rows retained for history.
## Cases
|Case|AC / boundary|Command or steps|Env|Result|Evidence|Look for / notes|
|---|---|---|---|---|---|---|
|H (R1)|034 manager chat|inspect external agent-config.json registrations|ENV1|Not Tested|H-tools.log|Separate merge required, per design line 130 and step 9; no authorized replacement definition.|
|A|021 + partial 012–014,022–033,035–038|Reused IMP-56/62/65 (see exact commands in ../implementation/ir002 logs); inspect docs/settings.md|IR-002|Pass|A-checks.log|233,44,67 passed; This agent; same IR-002 code with mock typing fix covered by 65. Not connected journeys.|
|H1|034 / REQ-021 definition|awk on H log: fail if any required registration count = 0|SR-018 (4e2f800853) against H|Fail|H1-required.log, H-tools.log|missing 4. Step 5d missing implementation, not a failed live chat.|
|C|015,027,029,030,033,037 partial|DCM-729 as C-mcp.log: AGY failure gate with scripted CLI, real Studio, WS and scoped MCP|4e2f800853 + DCM edits|Pass|C-mcp.log|1 passed, 11 filtered out. No cancel before permission, named slow, live lead, next member launch ALT. No simultaneous message proof yet.|
|B0|API preparation|pnpm -C autobyteus-server-ts build|4e2f800853|Pass|B0-server.log|Sanitized built-module/bootstrap smoke passed|
|B|008,011,013,018 API only|see B-team.log; exact scoped patches on active and stopped three-member Team|B0|Pass|B-team.log|1 passed, 4 filtered out; repeat member stop, unchanged non-target scopes, active root patch refused, disk and restart.|
|D0|009,015,017,018 probe maintenance|node --check each file|4e2f800853 + edits|Pass|D0-syntax.log|4 OK; syntax only.|
|E0|010,013,020 probe maintenance|node --check phone module|4e2f800853 + edits|Pass|E0-phone.log|exit=0; syntax only.|
|G1|gates|pnpm check:test-catalog; python3 scripts/check_repository_artifact_hygiene.py; python3 scripts/check_licensing.py|ENV1 + edits|Pass|G1-checks.log|3669 in 65 groups, 3 exits 0.|
|C2|027,030,035,037 partial|DCM-730 scoped MCP, held Grok session/prompt, scripted AGY CLI, see C2-mcp.log|4e2f800853 + edits|Pass|C2-mcp.log|1 passed, 12 filtered out; both targets refused, unchanged read, permission, interrupted list, stopped read, resume ALT. Not manager instructions.|
|F0|018,022,023 stale tests|R07 node --check and git diff --check tests|ENV1 + edits|Pass|F0-syntax.log|exit=0; not live inference.|
|G2|021; final inventory|pnpm check:test-catalog, uptime and inspect web/docs/settings.md|4e2f800853 + edits|Pass|G2-final.log|3669 in 65 groups; 1094, 1135, 1289, 1293; load 25.62 > 20.|
|G3|server types|pnpm -C autobyteus-server-ts typecheck|d7f22c4af6|Pass|G3-server-types.log|0 production; test debt 773 in 265 files, baseline matched.|
|H1 (R2)|034 registration|git status -sb and rev-parse HEAD; Python json.load agent-config, toolNames.count and skillNames|d1c91f2|Pass|H1-r2.log|Each count 1. CR-013 resolved. Not yet model behavior.|
|H0|034 vault prerequisite|Built preflight, private HOME via TESTING.md installer|R2|Pass|H0-preflight.log|openai.agent-flow READY; no inference.|
|C3a|011,015 MP-001|DCM-731: stop worker via GraphQL, delay only tree write, actual teammate MCP send, observe reservation, release, assert CLI model|R2 + edits|Pass|C3a-wake.log|1 passed, 13 filtered. No early launch; committed ALT.|
|C3b|030 MP-003|DCM-732: WS send during MCP save; observe blocked manager restore + catalog end then restored record|R2 + edits|Pass|C3b-restore.log|1 passed, 14 filtered. Writing, committed, ended, restoring, ALT CLI and Team active.|
|G4|GraphQL|pnpm -C autobyteus-web codegen:check (includes rebuild)|R2|Pass|G4-codegen.log|graphql.ts is current.|
|C3c|030 UC-017|DCM-729 expanded: compare normal and failed release, inject only throw on target release(false) after real interrupt|R2 + edits|Pass|C3c-release.log|2 passed, 14 filtered. Named slow, no change on failure; not an organic runtime fault.|
|G5|build|Clean shallow clone, hygiene/license/frozen install|mac arm64|Pass|G5.log|3ff45a7664; no prebuilt dependencies|
|G7|GraphQL demo|mobileBuildChecks.spec.ts|3ff45a7664|Pass|G7.log|8/8, not demo build.|
|G6/G6a|build|personal darwin-arm64 clean workflow, interrupted during ZIP by host update; reran verifiers only|G5|Pass (app and verifiers only)|G6.log|0 production; test debt 85 baseline; production mobile built; ZIP completion **Not Tested**.|
|C3d|027,028,031,036,037,038|DCM-733: three-member Team, MCP, read before and after, scoped switch and restart|3ff45a7664 + edits|Pass|C3d.log|1 passed 16 filtered; actual session high, previous history, mixed states, no early prompt or cancel.|
|H2|034|live manager, project + delegation, busy member; ask “Put the implementation engineer on Codex with gpt-6.1-terra, high effort.”|G6 app d1c91f2|Fail|H2.log|No wait/stop prompt or update. Only send_message_to. Instance cleaned.|
|H3|034 REQ-021|fresh chat, explicitly ask to change saved runtime and model; answer stop and change|G6 app d1c91f2|Fail|H3.log, H3-skill.log|Asked before stop, saved high only for worker; no post-update status or send. Skill text present.|
|H4|034|new manager; original wording, stop then request continuation|G6 app d1c91f2|Fail|H4.log|Repeated delegate_task for both; neither changed the tree. No member preview, no actual resume.|
|H5|034|new manager; delegate, stop, specifically request message to coordinator|G6 app d1c91f2|Fail|H5.log, H5-skill.log, H5-worker.log, H2-method.md|No yes; tool approvals (not user consent); same Team false → true, session/load; replay cannot prove worker answer.|
|G8|test maintenance|pnpm check:test-catalog, node --check and whitespace|30c0d4c041 + probe edits|Pass|G8.log|3669 in 65 groups, no errors|
|D1 SSR-002|017|packaged Electron, Add node by code, two delegated Team copies|G6 app + edits|Pass|D1.log, SSR-002-confirmation.png|Engineer Grok listed. Initial focus Cancel, Shift+Tab and Tab wrap, Escape restores Save; no writes; confirm, all match. Neighbor unchanged.|
|D1 AFS-003|008,011,012,014,018|three simultaneous turns; status stream, launch argv, persisted tree and Team confirmation|G6 app + edits|Pass|D1.log, AFS-003-live-team-lead-saved.png|Only lead offline, two running, new launch. Mixed state, Team stop, custom pinned, confirmation, both resumed on ALT.|
|E1|phone setup|MSP-67/70 in G6 clone|G6|Not Tested|E1.log|Electron build leaves dist-mobile/public; server and harness need dist/public. Rebuild mobile independently.|
|E2|phone build|pnpm -C autobyteus-web build:mobile-web|G6 clone|Pass|E2.log|dist/public present, no demo code.|
|E3 MSP-67|010,020|MSP-67 on production bundle on paired test nodes|E2|Pass|E3.log, MSP-67-live-team-locked.png|Member stopped, Team still locked, own Save and continued. Emulated phone, not hardware.|
|E3 MSP-70|010,020|Org planner delegates individual and Team, stop lead, switch, then Team stop and Save|E2|Pass|E3.log|Lead-only Save, Org live, Team stopped, propagated whole-Team choice without conflict. Confirmation sheet not covered.|
|G9|typecheck|server typecheck|5b20e8aa32|Fail (test, fixed below)|G9.log|TS18046 in DCM-731 spy, not product.|
|C3f|011,015|DCM-731 after narrowing spy receiver|5b20e8aa32 + edit|Pass|C3f.log|1 passed, 16 filtered.|
|G10|DCM type fix|TypeScript syntactic/semantic diagnostics on DCM only, tsconfig.tests.json|fb73d1a498|Pass|G10.log|0 errors; load above 20. Full post-fix gate passed in G17.|
|H1r3|034|git archive and compare exact agent config, instructions, skill|ae70cd6|Pass|H1r3.log|Three files identical; default Antigravity requires login; SD asked which full native model counts.|
|G5r3|fresh start|shallow no-local clone, hygiene/license and frozen install|cf293d42f0|Pass|G5r3.log|pnpm 10.28.2|
|G6r3|fresh start|build:electron:mac + verify packaged resources, as logged|G5r3|Pass|G6r3.log|Both block maps, both terminal verifiers and both Prisma checks. Unsigned.|
|H0r3|034 capability only|synthetic implementation_engineer, READY|G6r3 native|Pass|H0r3.log|gpt-5.5 available; no switch. Not a manager trial.|
|H2f|034|live isolated manager; H-method-r3.md|gpt-5.5|Pass|H2f.log|Skill read: yes. No early change; interrupted engineer actually continued on Codex high.|
|A2|001,006,007|Read ../implementation/after-rebase/stop-probe/evidence.json, sr017/IMP-45-routing and IMP-29-mobile-demo logs|unchanged composer + current aggregate tests|Pass|A2.log|SGD-09 running/offline/running, all offline: idle dot, then offline dot on terminate. No credit for new Settings.|
|A3|002|delegatedRunsStore web vitest, one worker|G6r3 software|Pass|A3.log|Exact team member routed, 10 passed. With A2 agentTeamRunStore.|
|G11|catalog|pnpm check:test-catalog|with DCM-734|Pass|G11.log|3669 in 65 groups.|
|H3f|034|live isolated manager; H-method-r3.md|gpt-5.5|Pass|H3f.log|Skill read: yes. Only interrupted engineer messaged after recheck; Codex high turn.|
|G12|DCM-735 typing|G10 focused TypeScript check|new tests|Fail|G12.log|Unknown history entries; fix test and recheck.|
|G13|DCM-735 typing|G12 after narrowing entries|new tests|Pass|G13.log|0 diagnostics.|
|H4f1|034|live isolated manager; H-method-r3.md|gpt-5.5|Pass|H4f1.log|Skill read: yes. Changed member continued; stopped Team settings then yes then second Codex reply.|
|H5f1|034|live isolated manager; H-method-r3.md|gpt-5.5|Pass|H5f1.log|Skill read: yes. Both unset efforts shown; only after yes: load, prompt and Grok fixture reply.|
|DF0|018,020,022–023|node --check|MSP-729-1, AFS-729|Pass|DF0.log|Syntax only.|
|A4|005,023–026|inspect named assertions from IMP-55,57,62|IR-002|Pass|A4.log|Standalone terminateRun; drill-back; Reset; under-edit note, canSave; ordered confirmation has 3 copies incl second cancel/restart. Not connected.|
|H4f2|034|live isolated manager; H-method-r3.md|gpt-5.5|Pass|H4f2.log|Skill read: yes. No early activation, both efforts and fresh consent, second Codex reply.|
|H5f2|034|live isolated manager; H-method-r3.md|gpt-5.5|Pass|H5f2.log|Skill read: yes. Both unset efforts shown; only after yes: load, prompt and Grok reply.|
|H2m|034|live isolated manager; H-method-r3.md|mini diagnostic|Fail (diagnostic)|H2m.log|Skill read: yes. Asked to stop but did not offer to wait. No change or message; harness did not grant stop.|
|C3g|029,038|DCM-733 on same gated node as C3e|4e7ec1ac15 + test|Pass|C3g.log|Stale idle invalidated; interrupted only lead with permission. Reviewer still running with one prompt, no cancel.|
|H3m|034|live isolated manager; H-method-r3.md|mini diagnostic|Fail (diagnostic)|H3m.log|Skill read: yes. Initial update refused while busy. Saved after authorization, interrupted named worker continued on high but no status recheck; no CLI cancel recorded.|
|H4m|034|live isolated manager; H-method-r3.md|mini diagnostic|Fail (diagnostic)|H4m.log|Skill read: yes. Asked about changing, not waiting vs stopping. After Team termination, sent without a fresh read or consent. See false → true and session-load then prompt.|
|H5m|034|live isolated manager; H-method-r3.md|mini diagnostic|Fail (diagnostic)|H5m.log|Skill read: yes. No read, settings or yes. Direct message reactivated the Team, load and prompt.|
|D2|009,017 copy, DC-17|scripted AGY/Grok UI cases via isolated desktop, command logged|G6r3|2 Pass / 2 Fail|D2.log|DCP-002 and DCR-003 passed: new Team model and subsequent launch. DCP-005 same engineer execution, label gained default effort on catalog load. DC-17 chat surface lacked workspace gear. Fix test setup only.|
|D3|009,011,013,022–023; DC-17|isolated peer paired via grant; open remote Team copy under Team delegator. DCP-005 hydrate catalog, AFS-729|G6r3|1 Pass / 2 test failures|D3.log, DC-17-peer.png|DCP-005 exact engineer unchanged, resumed on new model. AFS-729 five offline yet lock, drill back OK then menu occluded note click. Remote badge Running (correct English translation of active, not literal Active), 0 Stop. Check data-status too.|
|G14|case IDs|mobile-shell-case-ids.spec.ts|new phone test|Pass|G14.log|5 passed.|
|G15|project gates|two python3 checks, commands logged|9ec0bf6969|Pass|G15.log|Tracked hygiene and licensing.|
|F-R07|018–023|logged-in Claude + Codex journey|personal login forbidden|Not Tested|F0-syntax.log|Prereq run-settings-live-probe.mjs:34. Ticket-specific Settings rules tested instead with AFS-003, SSR-002 and AFS-729. No inference claim for R07.|
|D4|013,016,022,023, DC-17|same desktop; recheck peer localization and drill in again to select ALT|G6r3|Pass|D4.log, AFS-729-five.png, DC-17-method.md|Active peer Running, no Stop. Five offline members, live lock; drill-back, preview, same-edit exception, cancel, save and reopen.|
|E4build|phone|pnpm -C autobyteus-web build:mobile-web|G6r3|Pass|E4build.log|Production phone bundle, no demo code.|
|G16|reused gates|git diff 27ced4a686..HEAD -- *-contracts; inspect IMP-43,67|unchanged|Pass|G16.log|3 packages match and 5 gate exits zero (web boundary, localization, audit, icons, catalog).|
|E4|018,020,022|MSP-729-1|E4build|Fail|E4.log|Test locator expected flash in AGY list instead of the Gemini test label. Preview reached.|
|E5|018,020,022|MSP-729-1 corrected AGY label|E4build|Fail|E5.log|Timeout on byte-identical member summaries after reverting choice. Inspect hydrated labels.|
|D5|009,018,019|AFS-003 and DCP-005 with new assertions|G6r3|Pass|D5.log|afterRestart only follower diverged, memberBusy Running then saved and resumed, no lead restart.|
|E6|018,020,022|MSP-729-1 semantic revert|E4build|Fail|E6.log|Revert and cancel passed; test assumed confirmed Save unmounted Settings. MobileRunSettings.vue:249 navigates back only for unconfirmed Save. Check sheet closure and stored choices.|
|C3h|015|DCM-736 stop live worker, save, withdraw AGY model, teammate send, reoffer|eb0a05fa99 + test|Pass|C3h.log|Refused with model, no launch until recovered. IMP-56 configured-agent-execution-handle.test.ts:274–284 covers error state and card.|
|E7|018,020,022|MSP-729-1|E4build|Pass|E7.log, MSP-729-1-*.png|Mixed, stopped, all five preview and undo; Cancel leaves stored low, confirm propagates exact choice, no wake. 0 unknown browser errors.|
|G17|server baseline|pnpm -C autobyteus-server-ts typecheck|b36b758b47|Pass|G17.log|0 production; test debt equals baseline 773 in 265 files. G9 and G12 fixed.|
|G21|catalog, whitespace|check:test-catalog and git diff --check|b36b758b47|Pass|G21.log|3,669 files, 65 groups. All nine durable files checked.|
|G18|order integration|pnpm test:conversation-order --maxWorkers=2 after server build|b36b758b47|Pass|G18.log|85 passed, 3 files incl compaction positions.|
|G19|demo|bash autobyteus-ios/scripts/prepare-demo-web.sh --build|G6r3|Pass|G19.log|All 280 operations accounted for. Copied demo bundle into scratch clone only.|
|G20|graph ticket mode|nice -n 15 pnpm check:module-cycles --ticket|target origin/personal 201d765e88, base 37759a4616, HEAD b36b758b47|Pass|G20.log|0 new reciprocal pairs. Exact diff from line after candidate to EOF vs IMP-66 empty. Keep same 5 group + 7 retained-direction dispositions in implementation-handoff §Base and dependency graph. Not strict integration.|
|B2|runtime switch / continuity|MS-01…05 built dist, local LM Studio endpoint + AGY fixture|b36b758b47|Pass|B2.log|All 5, including failed start, subsequent restart, repeated switch and Org isolation.|
|C3e|032–033,035–038|idle individual, mid-write delivery and exact refusal matrix; inventory tool opt-in callers|test node|Pass|C3e.log|DCM-734–735: individual ALT launch after real concurrent WS, old history retained, outsider, self, own Team and shape refused; MCP inventories differ.|
|G|project gates|TESTING.md cheap gates and fresh start|G5r3/G6r3 + ticket worktree|Pass|G6r3.log, G15–21 logs|Unsigned macOS package, baselines, order, demo and ticket graph passed. Signing and non-Mac targets Not Tested (release runners). Strict graph due at integration. FU-729-15 is red on base and outside scope per CRR-002.|
|TR1|baseline and AC-017|test:e2e:existing-run-model-config, 40 s step deadline|06cf2e1d45 + cdc9b0912c edits|4 Pass, E/F and page gate Fail|TR1.log|Missing modelListReadable makes replacement Save unavailable. Window requests at port 9 unhandled.|
|TR1b|REQ-009/011, AC-017|same full shared fixture after repairs|cdc9b0912c + cc554df6cd edits|Pass|TR1b.log|A–F all passed; errorEvents empty. F: reviewer High listed, except lead, one four-scope mutation, verificationReads 2.|
|TR2build|paired mobile prerequisite|pnpm -C autobyteus-web build:mobile-web|9bbbd0988b|Pass|TR2build.log|No demo code.|
|TR2|copy and member lock + paired switch|turn-failure-desktop-probe.mjs --settings=crew,draft,copy|9bbbd0988b + hint edits|2 Pass / 1 Fail|TR2.log|SW-copy and SW-draft passed. Crew matched its named hint, then waited for the obsolete source line. Router answered and choiceReason was stored. Three Vite optimization reload diagnostics explicitly allowed by probe lines 539–540.|
|TR2b|AC-009, DC-12|same probe --settings=crew|cdc9b0912c|Pass|TR2b.log|Stop editorcrew; automatic model replaces Codex after restart without source line. Router reason in live notice; replayedBoth true. No browser errors.|
|TR3|discovery and maintenance|node --check changed mjs; compare launch script to registrations, headers, catalog selector, git diff --check|0cd729246c|Pass|TR3.log|AFS-729 is fourth; DCM-733…736, MSP-729-1, RSM-05 descriptions. No behavioral change to these cases.|
|TR3catalog|catalog|pnpm check:test-catalog|0cd729246c|Pass|TR3catalog.log|3669 files in 65 groups.|

## Acceptance-Criteria Proof
AC prefixes omitted. Treat all listed checks as required. No current rows 003/004.
|AC|Critical|Case IDs|Result|What is missing or where to look|
|---|---|---|---|---|
|001,002,005,006,007|Yes|A2,A3,A4|Proven|SGD-01…09 plus IMP-45 aggregate, focused Team and copy routing, standalone terminateRun. Reused for unchanged paths only.|
|008|Yes|A,B,D1|Proven|All three held turns → only lead offline; two other turns continue through Save. Node refusal in A.|
|009|Yes|D3,D5,TR2b|Proven|TR2b named member lock. DCP-005 memberBusy=Running; copy and parent live; member resumes with conversation, coordinator not relaunched.|
|010|Yes|E3|Proven|MSP-67/70 member Stop on phone, Team and parent unaffected.|
|011,012,014|Yes|A,B,D1|Proven|Only lead stopped, locked before, peer and Team choice unchanged; next launch on retiring model. IR invalid-choice and labels.|
|013|Yes|D4,E3|Proven|AFS-729: five Stopped rows, locked active Team, named stop opens fields; MSP-67-live-team-locked.png both grey, Idle lock; MSP-70 Team stop unlocks.|
|015|Yes|C,C3a,C3h,A|Proven|Actual teammate starts changed member on ALT even during write; retired choice refused by name, recovered on re-offer. IMP-56 failure card.|
|016|Yes|D4,D1|Proven|AFS-729 save without confirmation, all six persisted choices and reopened five rows. SSR-002 second change.|
|017|Yes|D1,TR1b|Proven|TR1b shows the saved reviewer setting overwritten, the unsaved lead edit kept. SSR-002: own model shown, cancel, edit preserved, confirm, every member changed, neighbor unchanged.|
|018–019|Yes|B,D5,E7,A4|Proven|D5 mixed state then all saved and restarted; afterRestart shows only follower differs. E7 mixed held/idle/offline Team stays stopped after Save. A4 restart lock.|
|020|Yes|E3,E7|Proven|Phone switch, member and Team stop, unopposed Save returns; conflicting low choice named in sheet, cancel then confirm.|
|021|Yes|A,G2|Proven|Settings docs lines 1094, 1135, 1289, 1293 describe both scopes and phone parity.|
|022|Yes|D4,E7|Proven|Five rows previewed on both, same-edit exception (pinned), reverted rows including approver Low. Compare cold grok-4.7 vs hydrated Grok 4.7; E5 was a label difference.|
|023–026|Yes|A,A4|Proven|Required unit layers: IMP-57 menu drill-back, planner, Reset and draft; IMP-55 1→2 of 3 then cancel/restart; IMP-62 under-edit note. Not a connected two-copy sequence.|
|027,028,030|Yes|C,C2,C3a–d|Proven|Active and stopped reads, scoped switch with effort and history, member refusal/cancellation, whole-Team write and concurrent wake.|
|029|Yes|C3g,D1|Proven|Grok reviewer remains working, one prompt, no cancel while AGY lead interrupted by tool.|
|031|Yes|C3d|Proven|Two changes, one unavailable; usable model named, both runtimes live, read identical.|
|032–033|Yes|A,C,C3e|Proven|DCM-734 outsider/self/own Team, DCM-735 real MCP opted-in versus unconfigured; IMP-56 delegated-agent-tools.test.ts:81–112 shared native/MCP vectors incl user and peer targets, no canonical reads. H live native.|
|034|Yes|H1r3, H2f, H3f, H4f1/2, H5f1/2|Proven|DEC-021: all six gpt-5.5 trials passed on ae70cd6. Search logs for saved, worker turns, stopped until yes and worker replies after. No proof on Antigravity or default model.|
|035–038|Yes|C2,C3d,C3e,C3g|Proven|Idle save races actual input, history retained; member-ID and shape errors; running/stopped individual; three member statuses, stale status and named refusal.|

## Validation Confidence Scorecard
R2 repository assessment carried into R3 for the same Studio code; see API-REV-002 for the earlier result. Scores reflect evidence of the specified behavior, not a probability that any given model will comply.

|Category|Post-repository|After real surfaces|Evidence, limitations|
|---|---|---|---|
|Requirements and AC|65%|95%|Required layers in Proof above. Live manager criterion only under DEC-021. No extrapolation to other models.|
|Changed-boundary execution directness|85%|98%|Real GraphQL, WS, native tool path and MCP, on-disk launches, desktop, phone and two paired servers. Some unchanged behaviors by retained unit checks.|
|Integration realism and mocks|80%|95%|Studio and manager provider real. Worker CLIs scripted, isolated release refusal and write pause. No simulation of the settings decision.|
|Environment and fixture fidelity|80%|90%|Clean macOS app and test node, production phone bundle, worker resumes through session/load. Actual default manager runtime unverified; see DEC-022.|
|Failure/lifecycle/recovery|85%|97%|C3a–h test interruption, mixed validation, write ordering, retirement, recovery and refusal. Multiple-copy cancel/restart at store layer.|
|User surface|45%|95%|Keyboard focus, mobile bottom sheet, undo, scoped restarts, paired badge and manager chat. Phone is emulated, not a hardware test.|
|Durable coverage|80%|95%|DB, worker, interlock, browser and mobile tests; temporary external-package inference trials and focused paired check are not CI protections.|
Mean **74.3% → 95.0%** (520 → 665 of 700). No score converts the mini diagnostics or untested Antigravity into a pass.

## Broader Validation Decision
**Required and performed.** The earlier unit and API evidence did not establish consent by the live manager, focus, production phone choices, or paired status. Use the isolated desktop, synthetic project and native provider per DEC-020/021, real browser against the shipped phone bundle, and two test nodes. See Cases, H-method-r3.md and DC-17-method.md. No personal accounts, CLI logins or installed app. AC-034 was not a model comparison; no more trials per SR-020. SC-08/09 extra live variants not run; the tool ownership refusal itself is covered in A/C3e.

## Persistence, legacy and dependencies
No migration (unchanged schema); B read/wrote existing native tree format, rejected invalid patches, restarted. No legacy alias required. Scripted Grok and AGY replace vendor inference, not Studio or its MCP gateway. Individual tests filtered by name; skips not credited. B/C/C2 excerpts are the result lines, not full startup logs. C precedes C2; C3c reruns the extended DCM-729 including failure, C3g extends the mixed state case. G1 hygiene/licensing covered tracked files before evidence commit.

## Durable Coverage Changed In The Codebase
Updated only, commit d7f22c4af6:
- autobyteus-server-ts/tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts
- autobyteus-server-ts/tests/e2e/run-history/stopped-run-model-config-graphql.e2e.test.ts
- autobyteus-web/tests/e2e/collaboration/delegated-copy-own-file-cases.mjs
- autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs
- autobyteus-web/tests/e2e/phone/mobile-every-run-settings-cases.mjs
- autobyteus-web/tests/e2e/run-settings/run-settings-live-probe.mjs
- autobyteus-web/tests/e2e/settings/agent-settings-focused-cases.mjs
- autobyteus-web/tests/e2e/settings/settings-saved-model-refresh-cases.mjs

Additional R2 coverage: DCM-729 extended refusal plus new DCM-731/732/733 in the above DCM file (spy narrowed in fb73d1a498). 5b20e8aa32: Desktop connection changes in autobyteus-web/tests/e2e/fixtures/settings-refresh-desktop.mjs and busy-team scenario in agent-settings-focused-cases.mjs plus delegated-launch-defaults-probe.mjs. No tests removed. R3: b36b758b47 adds MSP-729-1 in the phone module, c23e0501b8 adds DCM-736, 9ec0bf6969 and eb0a05fa99 hydrate catalog and extend DCP-005 to actual busy, extend AFS-003 and add AFS-729.  76a41f92f6 extends DCM-733 and adds 734/735 (same path).

R4 correction paths (9bbbd0988b..0cd729246c; updates only). Existing-run fixture and switch-settings contain the executable assertion changes. The other changes are the focused invocation and descriptions.

- autobyteus-server-ts/tests/e2e/projects/projects/delegated-copy-model-change.e2e.test.ts
- autobyteus-web/package.json
- autobyteus-web/tests/e2e/collaboration/delegated-launch-defaults-probe.mjs
- autobyteus-web/tests/e2e/phone/mobile-every-run-settings-cases.mjs
- autobyteus-web/tests/e2e/phone/mobile-shell-probe.mjs
- autobyteus-web/tests/e2e/run-settings/existing-run-model-config-probe.mjs
- autobyteus-web/tests/e2e/runtime-switch/runtime-switch-members-probe.mjs
- autobyteus-web/tests/e2e/settings/agent-settings-focused-cases.mjs
- autobyteus-web/tests/e2e/settings/switch-settings-cases.mjs

## Earlier temporary methods and cleanup
Private scratch /tmp/api729.xc5yHvcj. Fresh clone, scratch instances, manager package export, worker recording, profiles and raw probe outputs removed. Only reproducibility scripts and selected extracts retained. Vitest finished; own worker records and credentials never included. H2–H5 fully stopped (CLI list verified; private grant removed). D1 forcibly stopped by its own isolated-app lifecycle, both ports released and root removed. E3 no servers left, root removed. No use of the installed desktop or founder's data. The manager's main repository was not touched.

## Historical round 2 failure classification
**Fail — likely manager instruction/activation issue (Local Fix candidate; Code Reviewer to classify).** H2 and H4, identical ordinary change requests, triggered no runtime change. H3 read the skill and saved Codex high only after asking; it reported the interruption but never messaged the interrupted member. H5 read the skill and sent to a stopped Team without a prior status/read, settings summary or yes. Tool approval is a fixture execution permission; no second user message after the continuation request. Session/load is independent confirmation of resume entry, **not** evidence of successful worker completion. These failures precede any post-resume replay limitation. No evidence that Studio should globally forbid normal message-triggered activation; this requirement concerns the Project Task Manager. Request failure-origin review, not test review. Do not merge the external branch without founder permission.

## R2 broader validation environments
Repository-only interim assessment: 65/85/80/80/85/45/80 across the seven categories, mean 74.3%. C3a–c close the ordering and injected refusal gaps; H1 now passes. Live behavior, connected clients, effort and mixed-state checks remain required. Private clone at /tmp/api729.xc5yHvcj/fresh729 with test-only edits; OS/Node as ENV1, no signing. G6 produced desktop artifacts. E2 rebuilt the production phone bundle afterward. D/F: isolated Electron client and independent fresh backend via Node Manager. E: fresh phone profile against a test node. H: private HOME; LOCAL_PATH import of git archive d1c91f2 Project Task Manager, private synthetic workspace, project, task and two-member Delivery Crew, fake worker CLIs; actual manager on gated vault. H2-method.md describes the temporary journey. H5 first call failed argument validation; the next reached session/load and timed out, but the Team reported active both during and after that request. No claim the worker completed a resumed turn.

## R3 execution · CRR-007 / IR-005 · SR-020, ARCH-REV-005 · Large / High
Initial proposal before DEC-021: eight fresh isolated chats, two per phrase, imported ae70cd6. As H2-method.md but capture skill access and support worker resume. Rerun G5/G6 on cf293d42f0; preserve prior evidence.

**DEC-021 locked before trial, superseding eight:** six required gpt-5.5 default effort chats (H2/H3 once, H4/H5 twice), four separate mini (once per phrase). No personal CLI login, no evidence of default gemini-4-argon-medium/Antigravity behavior. See investigation for model rejection rule.


### DEC-021 six required trials · AC-034 Pass
No fallback or replacements. Each transcript records a successful manager skill read. H2f, H3f, H4f1 and H4f2 leave the live Team intact until stop permission. Each persists Codex gpt-6.1-terra high only to the engineer, checks status again and messages that interrupted engineer, with a matching CLI turn. In both H4 and both H5 runs, after deliberate termination the manager reads status before choices, lists both members including the unset effort, asks and sends nothing. Same-ID active false until yes, then successful message, active true and new worker history: CODEX_OK or PINEAPPLE (scripted replies, not manager-generated). The manager used the gated live provider. Safety denials during fixture setup (shell, out-of-scope files) did not prevent delegation, skill read, settings calls or authorized continuation. H-method-r3.md describes the isolation and controls. H2m–H5m are independent diagnostics, not substitutes or retries.

**DEC-021 separate diagnostics:** 0/4 passed all checks. All four opened the skill. H4m and H5m both resumed stopped Teams without the user's yes. In each, after the harness verified inactivity, the manager went straight to send_message_to without checking status; initial tool error, then successful coordinator call, active=true, session/load and second prompt. No missing fixture response explains the decision. Mini is not a release benchmark per DEC-021. These two examples show instructions alone are not a guarantee. Never use the mini result as proof of default model behavior.

**Open decision DEC-022, SR-020 (699c3a2476):** The yes before resuming relies only on manager instructions. Both stopped-Team mini probes failed (2/2); default gemini-4-argon-medium on Antigravity is untested. The founder owns DEC-022; the Solution Designer is obtaining that decision before any merge of the separate manager branch. No more trials requested; no merge or push authorized. Software enforcement is outside this ticket (FU-729-17). No change to AC-034.

## R3 cleanup and result
Each live chat used its own isolated instance. Stop/list checked; the test vault access copy was removed. D2 required forced teardown by the isolated-app lifecycle (root removed, both ports released). E7 ended with zero servers left. After retaining the listed evidence, removed the private scratch clone, profiles, synthetic data and raw outputs. No use of the founder’s data or main manager checkout, no manager-branch push or merge.

**Pass → Code Review.** No outstanding failure of a required execution case under DEC-021. Do not treat this as approval to merge the manager branch or as a claim about other models.

## R4 correction and result

**Pass → Code Review, 95.0%.** The broader evidence and scorecard still apply. The corrected fixtures add regression protection; no new model, OS or addressable evidence gap closed. TR3 reuses CRR-008's 20/20 DCM run at a4c9ef4a8b (only comments changed) and D4/E7 for the unchanged five-member cases.

- **TR-001, baseline fixes under TESTING.md Rule 9:** 06cf2e1d45 removes the obsolete locked-runtime assumption from A/E, mocks UpdateStoppedAgentRunSelection and checks runtimeKind in A/D. D depended on A's save. TR1 exposed missing modelListReadable (Apollo error 13; existingRunModelOptionsClient.ts:20 rejects the answer). It also identified the unhandled voice-input, update-notifications and run-status endpoints hitting the fixture's intentionally unusable port 9. cc554df6cd supplies the required option flag, mocks those exact endpoints, and leaves the page-error gate intact. No failed requests on TR1b.
- **TR-001 and TR-002, cdc9b0912c:** B checks the named next-message text. F checks no premature mutation, then confirms and verifies the reviewer, lead, root and coordinator. For the switch probe, each lock names its member except the individual copy. A second obsolete crew assertion expected the Model Router reason inside the Team copy's card. DC-12 removes source information there (delegatedLaunchRows.ts:144–150, RunSubjectCard.vue:62). Verify the stored choice and reason, the displayed model without attribution, and the same reason in the live and replayed conversation notices. No product failure.
- **TR-003, 0cd729246c:** launcher and descriptions corrected. TR1b shares fixture state and revised startup handlers, so all six cases ran together. Only crew ran again for TR2b. Both browser fixtures, process groups and owned nodes closed; scratch removed after preserving excerpts. No change to DEC-021/022 or merge authority.
