# API/E2E Execution Coverage Report
Round 1 · SR-017 / ARCH-REV-005 / IR-002 / CRR-002 · Large / High, reviewed.
ENV1: c17a77a7ed (33757900d1 source), macOS arm64, Node 22.23.1; test changes listed below. Evidence relative to evidence/api unless noted.
## Cases
|Case|AC / boundary|Command or steps|Env|Result|Evidence|Look for / notes|
|---|---|---|---|---|---|---|
|H|034 manager chat|inspect external agent-config.json registrations|ENV1|Not Tested|H-tools.log|Separate merge required, per design line 130 and step 9; no authorized replacement definition.|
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
|C3|028,030,035,038|delivery during write, stop rejection, history/effort and A→B→A with restart|planned test node|Next Round|—|C/C2 exercise sequential commands and real cancellation only.|
|D|009,011,015,017,019,022,025|SSR-002, DCP-002/005, DCR-003|isolated desktop|Next Round|—|Verify fixtures, keyboard and neighboring Team.|
|E|010,013,018,020|build:mobile-web then test:e2e:mobile-shell --cases=MSP-67,MSP-70 --output-dir=<fresh>|production phone|Next Round|—|Check both node and DOM; add confirmation sheet path.|
|F|008,011,013,015,016,018,019,022,023 and DC-17|AFS-003, R07 and started three-working-member case, second node|planned desktop|Next Round|—|Need mixed states, five-member preview, wake under edit and connected remote badge.|
|G|remaining project gates|TESTING.md Cheap gates + Fresh-start build|planned clean clone|Next Round|—|Web types, codegen, graph, demo, conversation-order, fresh build and affected sweeps deferred on H1. IMP-67 web guards and IMP-43 contract available for reuse. No new graph verdict; dirty upstream ticket files left untouched. FU-729-15 is outside scope per CRR-002.|

## Acceptance-Criteria Proof
AC prefixes omitted. Treat all listed checks as required. No current rows 003/004. Not Proven concerns the full scenario.
|AC|Critical|Case IDs|Result|What is missing or where to look|
|---|---|---|---|---|
|001,002,005,006,007|Yes|A|Not Proven|Pass-through composer/sidebar and aggregate: check upstream SGD and IR raw proof next round.|
|008–014|Yes|A,B,D,E,F|Not Proven|B proves repeat stop and live write isolation, not concurrent peers, UI targeting and phone states.|
|015|Yes|C,D|Not Proven|Real teammate starts changed member on ALT, not unavailable-model behavior.|
|016–020|Yes|B,D,E,F|Not Proven|Persistence/restart and active-root refusal exercised, not end-to-end rendering, propagation and consent.|
|021|Yes|A,G2|Proven|Settings docs lines 1094, 1135, 1289, 1293 describe both scopes and phone parity.|
|022–026|Yes|A,D,E,F|Not Proven|IR mounted evidence; no connected preview/menu/reset/restart/ordered confirmation proof yet.|
|027–030|Yes|A,C,C2,C3|Not Proven|Scoped MCP real cancellation, isolation and next launch. Need exact three-member states, effort/history and delivery while saving.|
|031–033|Yes|A,C|Not Proven|IR adapter and ownership tests plus opt-in MCP; need confirm exact exposure and refusal matrix.|
|034|Yes|H,H1|Not Proven|Four required registrations missing. DEC-020 arranges a real environment; no waiver.|
|035–038|Yes|A,C,C2,C3|Not Proven|Partial running-agent refusal, interruption, active/stopped reads and resume; not the entire idle/ID/status and race matrix.|

## Validation Confidence Scorecard
|Category|Post-repository|Final|Evidence, remaining gap and next step|
|---|---|---|---|
|Requirements and AC|40%|40%|H1 failed; B/C partial. Build manager and run H.|
|Changed-boundary execution directness|75%|75%|B/C/C2 actual server and tools; need connected renderer.|
|Integration realism and mocks|75%|75%|Real WS/MCP/disk, scripted models only; live H and second node.|
|Environment and fixture fidelity|70%|70%|Owned DB, clean HOME, actual subprocesses. No manager definition or bundled clients.|
|Failure/lifecycle/recovery|75%|75%|Real cancellation, refusal, restart plus IR failed-release doubles; need C3.|
|User surface|40%|40%|A mounted only. Run D/E/F.|
|Durable coverage|75%|75%|Three paths exercised; browser changes await runtime verification.|
Mean **64.3%** (450/7). Fail; no confidence exception.

## Broader Validation Decision
**Required**, not completed. After DEC-020 implementation, validate H on an isolated instance using only the new branch's definitions and a gated vault-backed model, no real user data. Confirm saved change and that the manager presents each member and waits for yes. Run D/E/F/C3 and G before any pass. One heavy job at a time; follow stricter project load limit (20). After H1, narrow independent checks continued. Do not start new heavy packaging runs for an incomplete package. No Electron shell, signing, live model or remote-node claim.

## Persistence, legacy and dependencies
No migration (unchanged schema); B read/wrote existing native tree format, rejected invalid patches, restarted. No legacy alias required. Scripted Grok and AGY replace vendor inference, not Studio or its MCP gateway. Individual tests filtered by name; skips not credited. B/C/C2 excerpts are the result lines, not full startup logs. C precedes addition of C2; later DCM edits only clarify exact-patch names and comments. G1 hygiene/licensing covered tracked files before evidence commit.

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

## Temporary methods and cleanup
Test-owned homes, database, sockets and child runtimes only. Vitest finished, test roots removed by harness; private temporary logs under /tmp/api729.xc5yHvcj, excerpts committed. Standard worktree build outputs retained. No isolated desktop or real account started. Pre-existing unrelated edits not staged.

## Preliminary classification and latest authoritative result
**Fail — H1, missing implementation / Local Fix candidate**, pending Code Reviewer failure-origin review. AC-034 live chat itself **Not Tested**. Reproduce from H-tools.log: for the four names count occurrences with grep -c in agents/project-task-manager/agent-config.json at baa75f0852. Each should be present; each had count 0. H1 exits 1 on any zero count. No external implementation revision supplied. Do not modify the main checkout. Design step 5d (4e2f800853) requires Implementation Engineer to supply the branch and skill. No merge without founder approval. This is not a request for successful-test review.
