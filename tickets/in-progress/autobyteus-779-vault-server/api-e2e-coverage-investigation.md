# API/E2E Coverage Investigation — autobyteus-779 Key Vault

## Investigation Meta
Round 1, Large / High, reviewed; ff5de9e28c (product through 306d6d04e7; base b2d014b1be). No prior part-2 validation.
See requirements-doc, investigation-notes, solution-revision-record (SR-029–031), design-spec and data-contract C1–13,
product-design-request and product-design-review-1, design-review-report and architecture-review-revision-record (ARCH-REV-003),
implementation-handoff and implementation-revision-record (IR-002), code-review-report and code-review-revision-record (CRR-002),
follow-ups (all .md here). Part 1 exercised a different product; its results do not carry over.

## Independent Group Pick
Based on the ticket diff, names in gated and ungated tests and TEST-CATALOG.md kinds 1,3–7,9,10.
The provisional step-1 impact list was visible during an earlier consultation; this pick precedes reading IR-002's plan.

- node-access, remote-access, remote-collaboration, server-lifecycle, projects, migrations, computers: HTTPS, sharing, certificates, startup, data, mounts.
- llm-providers, settings, agent-tools, mcp-and-tool-lists, extensions, app-config, app-pages, app-runtime: vault, search, owners, links and runtime readiness.
- runtime-management, all seven *-runtime, runtime-switch, run-settings, agent-runs, skills, restart-resume, compaction, memory: key selection and run ownership.
- teams, orgs, collaboration, streaming, run-history, phone, conversation-view, stream-contracts: reporting and replay.
- user-files, context-files, file-explorer: protection of test access and node certificate paths.
- desktop-shell, web-shell, build-release: launcher, layout, localization, packaging.
- ts-llm, ts-other, ts-tools: resolvers, shared client and search; others mandatory.
- All groups consuming the shared server bootstrap: full deterministic server E2E after stale cases are addressed.

Union with IR-002 §Test Impact Plan: add ts-agent (provider handle), agent-definitions, app-catalog, updates (changed owner fixtures);
retain my extra groups for consumer-level checks, not new feature scope. Remaining exclusions follow that plan: agent-packages
and app-sdks have no format changes; ios-app and android-app have no native changes; composer, background-tasks, token-usage,
work-journal, ts-memory and memory-sync have no changed data; workspaces, terminal and message-gateway have no operation changes.

## Current Requirement And Design Basis / Supported Scenarios And Real Usage
DS-001–010; see cases below (same-number UC/AC unless named). No company vault or connected-node copying (010/012 criteria removed).
REQ-022 belongs to delivery after merge, not a local release. CR-004 wording with implementation; C-07 is not a decision to change messages.
## Changed Behavior Summary / Changed Surface And Boundary Classification
C1–4,6–13: labelled keys, HTTPS read-only sharing, per-run and node choice, failures and recovery replace singleton saves.
Touches persistent storage, application and agent owners, network admission, credential transport, runtime launch and process environment,
REST/GraphQL, stream history, desktop launch and Settings including phone navigation.
## Project Execution Discovery
Root AGENTS.md, DESIGN.md rules 9/11/12, TESTING.md (layers, catalog, fresh build, clean env, Rule 9), TEST-CATALOG.md,
server and web AGENTS.md, root and package scripts, test-support/live-e2e/test-runtime-bootstrap.mjs, tests/setup/test-launch-credential.ts.
Node 22, pnpm 10; server dist prepared by IMP-16/17, no product change after. Start built servers with helper, loopback and per-test roots.
Run via env -i PATH, resolved temporary HOME and TMPDIR; no ambient credentials. Root folder-based instruction obsolete (C8).
## Persisted Data Transition Coverage Basis
C7 migration required (not dual read); verify Default, in use, region, serving config and runtime setting, failure retention. Remaining single
entries directly usable; test folder retired, never migrated here. C2 saved choices reopen, C6 held values do not.
## Existing Durable Coverage Inventory / Durable Coverage To Update, Remove And Add
- Keep affected unit/integration paths in IR-002 §Checks Run that still exercise current code (API-01); C8 denials, runtime and migration tests.
- IMP-12/13/20 and name search: replace test-vault-selection and test-vault-editing (folder, editable mode, CLI and refusals removed by C8)
  with built-node sharing + fixed test-address coverage. Keep environment-key-source but use a sharing server and no SQLite in plain script.
- Replace provider and Qwen GraphQL write assertions (including obsolete .env repair) with C13; preserve catalog, persistence, refusal,
  value safety and custom-provider coverage. Update server-restart, removed-provider, runtime, delegation and DeepSeek setups.
- Application API-26: read-only local vault via selector no longer possible, prove local application access with shared provider keys;
  API-28 still tests locked vault. Native Anthropic fixtures need own keys. GitHub test now uses vault owners; computer and Codex
  fixtures cannot open a test folder. Claude sign-in/relay and search preflight replace removed runtime and GraphQL paths.
- Update web provider and model-list/routing probes for replacement Settings. No product compatibility or baseline edits.
## Planned Cases
| ID | Boundary, use cases, intended proof |
|---|---|
| API-01 | Reuse unchanged IMP-15–19 checks incl. AC-011,013,015,017,018: file protection, runtime owners, NAS, migration and regression evidence; inspect logs first |
| API-02 | UC-001–010,013 (AC-001–009,013,017): two built servers; owner CRUD, duplicate, activate, pinned HTTPS, connected choice, restart, refusal, outage and revocation; synthetic markers; client script and fixed address |
| API-03 | UC-002/004/016/017/019: Qwen endpoint and Gemini/search, provider, restart/import and Others, marker leakage, MCP/app/GitHub/custom reads |
| API-04 | UC-003/008/014–018: run-held key, Continue and failure live/reopen, host relay; scripted endpoints, server E2E and conversation-order |
| API-05 | typechecks, catalog, hygiene, licensing, codegen, contract dist, cycles; full deterministic server E2E for shared gate and harness |
| API-06 | fresh desktop release workflow clone, marker integration, packaged launch and stop, no real app data |
| API-07 | UC-001–007/019/020: Settings CRUD, dialogs, sharing, Others, deep links, Back, keyboard/overflow and layout in both languages on 360,390,1512 widths |
| API-08 | AC-005/006/009/013/015/016: private LAN/container transport, real provider gates via designated sharing instance, tool calls and relay |
## Desktop Application Validation Plan / Live Environment And Fixture Plan
Use isolated worktree build for desktop and browser for width probes. Use only owned test roots, stop children, delete credentials
and scan markers before evidence capture. DEC-042 requested from Solution Designer, no live use until arranged.
## Not Tested / Infeasible / Deferred
Signing, publishing and other platforms' packaging are release-runner work. No user data. No implicit passes for gated skips.
## Ambiguities Or Reroute Triggers / Investigation Decision
Proceed. A supported product failure returns to review with evidence; work still pending will be listed. No validation result yet.

API-04 refinement: in-process studio fixture skips startup migrations, so label its own synthetic DB before accepting writes.
DeepSeek Harness's previous per-call replacement and removal assertions contradict REQ-003. The run must keep A until
stop and take C on restore; the no-key restore remains refused. C8 cannot supply a Claude login token; the Docker
relay's dedicated new local vault has none, assert login-token refusal independently of Gemini availability.
DEC-042 carried out by Solution Designer: designated local address 127.0.0.1:29780; use the approved owner-only file
in isolated HOME for gated checks. Do not copy the provider database or use this credential for deterministic suites.

API-04b fixture correction: initializeLiveServerVault() targets the process-wide migrated test DB by default.
The second Anthropic fixture saw the first one's label (409 VAULT_LABEL_TAKEN). Use the repository's migrated
database helper and explicit per-suite database location for all synthetic in-process writers; never relax the rejection.

API-04f: TFC-01 and the observed TURN_FAILED after the sixth SDK request require the test to wait for Error,
not idle, before Continue. Also compare the failed frame with its historical projection and C11 message.

API-04g: the six request checks, Continue, and projection reached C11's text assertion but TURN_FAILED.message
was raw provider error JSON. Repeat on the same local setup and with a separate sharing node, a different
synthetic first value there and an explicit connection check following Use (not a one-minute cache test).
Compare both messages to the production C11 English formatter; do not infer web card behavior.

## Round 1 disposition
API-F01 is a reproduced execution failure. Preserve 04h with the actual formatter, first rerun it on rework.
Before opening live gates review test-owned HOME lifetimes (notably computer-desktop-live's hoisted HOME),
owner attachment to the live harness child, relay activity assumptions, and the Gemini gate. Complete the old
browser write probes (provider-api-key-save, model-list-journeys, model-routing-settings); comments and test
setup changes are not UI coverage. Do not mix the designated sharing service into deterministic runs.

## Round 2 — CRR-004
Reopen API-04h unmodified first. CRR-003 classified API-F01 (CR-005) Design Impact.
SR-032–035, ARCH-REV-004–007, IR-003/004, CRR-004 (c4731c8965; source through c664113f97) preserve
REQ-017 and specify C11 owner ERROR and TURN_FAILED vs application-safe text. Include application-orchestration,
app-runtime, app-pages, teams, agent-runs, run-history, streaming and collaboration paths. Check the owner and
application sides of first and later input, missing and refused, agent/member, Continue, reopen and RUN_FAILED;
replace the bounded IMP-25 probes with durable scenarios where practical. SR-034 retains the problem up to the
next good key request. Reuse unchanged evidence (no merge) incl. IMP-21,22,25–28; remaining cases as planned.
DEC-042 already provisioned; never use the retired folder.

04k/l: requireRunnableConfiguration checks all declared resources before launch (host capability validator,
API_KEY_REQUIRED). Removing the key before that step tests preflight only. To reach the designed missing-key
run, start without initialInput (SDK optional), remove on the remote node after attach, then send through the app.

AC-006–008 refinement: use built servers, Anthropic SDK at a loopback SSE endpoint, local decoy key, sharing
node stop/restart on the same port, cold client, 60s actual revocation wait, and scan both client roots and logs.

05e: parent startBuiltTestServer attaches its synthetic node owner only in the parent's process. First
preflight GraphQL request fails from a different Vitest process, before any provider call. Give the worker
that throwaway launch identity only for the run's loopback origin, using the project attachment helper; do not
relax the node gate, change production, read any provider from the environment, or emit its credential.

AC-015: one explicit runtime gate per paid turn with no user CLI HOME. Require the exact launch and an
actual nonce file in a new workspace, not a model's claim. First prove missing key status using the same node path.

08d reached the selected Claude launch but observed an error. Add only known code, event types,
reason keywords and status numbers to separate a refused provider from a tool or proxy fault.

08g: explicitly setting CODEX_HOME to a nonexistent directory makes the model catalog unavailable;
create the directory to match a fresh home. 08h–h3: creation fails on two offered Grok models, including
the default from grok-build-live-runtime. "AgentCreationError" and "ready" after ~27s suggest
acp-agent-session.ts:173, 15s MCP readiness. Check the exact error code; instrument just method,
status and presence of MCP (not payloads or credentials) in throwaway CLI pass-through on supported host.

08h4 Reproduced: the session/new request carried one MCP server, Grok returned _x.ai/mcp_initialized
but never _x.ai/mcp/server_status. Result ACP_MCP_SERVER_NOT_READY. Session profile and readiness
parser unchanged since b2d014b1be. No need for a base live run (TESTING rule 9): the new API-key
setting does not exist on base. This blocks an explicit supported scenario, UC-014, not an optional
live suite. Review whether the existing Grok adapter requires a prerequisite. See API-F02 in the report.
The observation wrapper in temporary scratch was deleted, not committed. 08i DEC-044 requested: no retry.

## CRR-006, merge intersection
API-F02 / CR-006 PRE-001: 882 at 7d95038b99 reached this branch via 08450c177b, 58b7928b5c,
CRR-006 3a2186ba07. SR-035 ARCH-REV-007 unchanged. Reuse IMP-29 build and IMP-30/31 intersecting units
and proxy integrations, IMP-32 web and IMP-33 gates where untouched. Reuse API-REV-002 outside the
credential proxy/Grok merge intersection. First 08h-r3 exact live command against built Grok 2.x.
Then address IMP-32 real-versions excess: inspect the disposable guard, key path and launch before
running it. No user login, no real vault, only DEC-042 for 08h; no Claude or AGY. Other open
validation remains as in API-REV-002 pending this intersection.

08h-r3 passes with installed Grok 2.0.25, grok-4.7. 08k real-version fixture: TESTING.md:143–148
requires both lines, tool and answer. Read IMP-32 and incoming test: deleted kind plus mutation and
non-routing spy confirmed. Use captured selector refusal before initialization, openFixtureKeyrings
(testTarget guard and isolated migrated DB), REST addKey once for both lines, actual setting per turn
via updateServerSetting then restore sign-in. Preserve fixture-only xAI origin and bearer assertion.

08l plan: Mac activation proved, Linux proof pending. Use TESTING.md Docker server-package target
on tracked sources only, no untracked .env, dependency folders or temp data. Plain docker run with
a unique name and fresh data, no user volumes or public launcher, package read-only, empty CLI home,
DEC-042 via host.docker.internal from container with its own 0600 copy only. Isolated Grok and Codex
tool checks if the test package works. Record docker ps -a and volume ls before and after without
writing user metadata to Git; remove only test-owned objects. No Docker AGY/Claude live.

DEC-045: API-08o Not Tested. Accept real GitHub connection/proxy lifecycle gap per SD, FU-007; no retry.
Proceed with independent new sharing transport proof (not a rerun of an unrelated pre-merge suite).
02d AC-003/005/009: use the same read-only Linux package, synthetic keys, test-owned Docker bridge
with two Linux node processes on separate hosts (network namespaces), plain docker run only. Capture
only traffic between those disposable nodes via a byte-forwarding listener, scan in memory, no raw capture
retained. Expect TLS marker-free both ways and 422 refusals for plain HTTP and wrong node. Include two
independent connected choices and on/off. This models private LAN; not Tailscale or public deployment.

API-06a new build proof for IMP-14. TESTING fresh-start conditions (scripts, generated GraphQL, Prisma).
Separate shallow --no-local temporary clone, detached 5b43008aa2, temporary HOME. Desktop workflow:
root guards first, frozen install, Mac ARM64 packaging, bundled Prisma + terminal, then packaged marker.
No release keys, sign, publish, system installs, interaction with user's app, other architectures or workflow dispatch.

API-07b: reuse provider-api-key-save-probe.mjs environment/cleanup, add a scratch matrix with
built Studio, Nuxt dev, Chromium, two locales at 360×640, 390×844, 1512×859. Configure a real STDIO
MCP fixture via configureMcpServer with two synthetic fields, REST saves and no-value assertions.
Provider link, list and Back position, viewport resize with field focused (not physical keyboard),
grant created once and revoked, per-menu box, scroll and overflow measurements, screenshots.

API-06c: fresh clone packaged instance via pnpm isolated-app start --from-worktree, private
registry and HOME, CDP renderer against local and synthetic shared Anthropic fixture. Stop only
returned IDs, verify registry, ports and data cleanup. No installed app or test login.
API-03e: IMP-01 label migration unit + IMP-11 lifecycle do not cross built startup on failed
migration retry. Use same released-row writer as removed-remote-provider-leftover-startup in scratch.
Only synthetic SQLite/temporary server settings. Inject a failed index insert, check ledger, absence
of partial index and readability of original rows, release fault, verify label, choice and legacy
facts across startup and restart. Same crypto module and schema as 02ef7b30b0 (git diff).

API-04p Use Temporary Executable Probe Only: IMP-31 peer suite valid, deliberately not rerunning unmodified
cases. No new CLI or external request: select Antigravity's C1 route, exercise a real credential host
and peer, change only relay-side key availability in a temporary variant of provider-relay-peer.integration.
Assert refusal before any provider contact, followed by one request to the loopback sink with the relay
key and no local key ID. This is supplementary, not completion of AC-016.

API-07c combined owner probe (temporary): only fixture rows in an ephemeral database. GitHub /user
is an in-memory fetch stub, external fetch refused. Loopback custom provider, imported configuration
probe, two STDIO fields, synthetic login token. Check page and API markers, service refusal and retained
values, then stop and quarantine only this scratch database's key file to exercise unreadable UI.

API-02e C8 temporary: clean synthetic grant HOME, actual testSharedVaultTarget, cold resolve by
a new client after sharing is turned off, after revoke, after stop. Check reason AND naming;
start test server pointing at that stopped node and check owner response. No paid launch.
API-07g C13 connection: two built sharing fixtures and third built consumer. Seven 422 reasons from
data-contract.md:448, each own text (old version guidance is in UNREACHABLE per solution revision
record:141); on refusal prior own source stays. Real HTTPS success after replacing revoked grant.
API-07h AC-021: only additional Nuxt component paths for these menu sections without recorded green
cases in IMP excerpts; reuse settings page, KeyVault and token analytics checks. No unrelated VPN,
node, phone pairing or shared folder components. No new server or real credential test.

07h Needs Update: components/settings/__tests__/agent-packages/AgentPackagesManager.spec.ts:113
looked up the import area by closest('.bg-gray-50'). No such ancestor since REQ-021 / AC-021's
unframed white surface (diff vs 02ef7b30b0, AgentPackagesManager.vue:109). No user requirement
for a grey frame. Preserve the actual contract: anchor to the package source label's for target,
assert that the same area holds input, import button and GitHub connection line, keep both copy checks.
Only such selector in components/settings and pages. No product edits or snapshot replacement.

API-04q first execution remote-delegation-two-server canary: fixture lines 975–980 changed on this
branch. Run the consecutive RC-01..07 only, which exercise the new REST setup on two built nodes,
pairing/refusal, standalone, Team and Org. CLI is tests/fixtures/agy-failure-cli.mjs, never real AGY.
Do not claim RC-20 full unrelated traffic audit or change project package fixtures. Dist checked present.
API-07j: live provider and login-free local control via model-routing-settings-probe.mjs, never
run previously. Two disposable built servers and five REST keys; scripted tools. Verify availability,
usage and negative cases and the new setup, not quota consumption.
API-04r supplemental SR-034 case from CRR-004. Use temporary built-code probe: real RunKeys
and LifecycleStatusEventTransformer with successful synthetic lookup then refusal. Send unrelated
diagnostics on the same and a different run, then after a good lookup. No new runtime launch.

API-03f Add Durable Coverage AC-019: 07f checks stored fields, IMP-31 service delivery, but neither
proves next use through the MCP gateway after Others changes one field of a registered two-secret
server. Extend the ordered built-server mcp-secrets-in-vault E2E with its own synthetic STDIO config,
assert initial and next client use, labels, sibling isolation and value-free owner API. Include the
additional synthetic values in the existing scan. No real token, no test-vault selector.
API-03f failed: new gateway client still reports the previous primary value. API-03g diagnosis
only in a disposable copy: unique client names, verify persisted reference changed, measure immediate,
delayed, rediscovered and post-restart values. Never log any values; keep the original oracle.

### Reassessment of broad scope and finding
The initial all-server plan is narrowed under TESTING.md:208 and the Solution Designer's post-merge
intersection direction. Compared 02ef7b30b0..HEAD. No test-runtime-bootstrap.mjs or tests/setup change.
Only registered non-upgrade shared-vault reads have special TLS admission and the new vault_client
credential; common owner, phone and peer permission paths are not replaced. New helper files have
specific callers; live harness changes apply only to explicit live scenarios. Exercise shared reads,
owner REST, GraphQL, WS, peer and gateway separately: 02,03,04,06,07; IMP-06/11/16/17 gate checks;
preflight and real server/core 05,08. No claim for a full server suite, all CLI permutations or private
sign-ins. The new red AC-019 (03f,g) requires disposition before more MCP checks. Not a regression
of the older E2Es, which never issued an Others update and immediately called a tool through a new
gateway client. C12 explicitly left activation timing open. Keep the failing next-use oracle.

## Round 4 — CRR-008, SR-036
CRR-007 classified API-F03 as Design Impact (CR-007). SR-036 (73b7a9d293, d6089a39b2),
ARCH-REV-008 with AR-015, IR-006 31c37f4ffa / 2fff2fe560, CRR-008 17e68a5119.
Read changed C12 and DS-008 against AC-019, reviews, handoff and IMP-34..38. No change to
approved ACs, release hold, DEC-043..045 or test policy. No live calls.
- Still Valid: API-03f unchanged, first executable recheck after fresh dist. Same gateway client
  steps, REST update and post-restart scan, same command. Compare 03g separate clients and timings.
- Needs Update: IMP-37 +1. git grep of gateway scope in E2E: only mcp-run-session-cleanup:30
  imports from tool executor, though scope now belongs to mcp-gateway-scope.ts. Keep cleanup
  and all assertions including two runs plus gateway, scripted CLI only. No compatibility export.
- API-04s: run this affected E2E, including cold wake and idle teardown. Reuse 31c37f4ffa IMP-35
  and IMP-36 for the two save paths, failed save and interrupt, active native versus later scope,
  and close racing first connection; IMP-37 web and IMP-38 gates. API-05k: recheck server gate.
- No change outside MCP save lifecycle. Prior results stand for unaffected paths; the stored
  values and UI in 07f were not the point of failure. No unrelated paid or UI reruns planned.
API-03g-r4 / 03h: extend the earlier temporary differential after its samples with stronger
assertions. Check immediately, delayed, rediscovery, restart. Then exercise the MCP page's
configureMcpServer mutation on the same pair while a gateway client stays connected. Check
the reply for markers, next call with a retained sibling, and that only one process starts for
the next pair. The real in-process interrupt and startup race already have direct evidence;
no timing guess in the gateway probe. No changes to the durable API-03f file.

## Round 5 — DEC-044, evidence-only resumption
At bccc8056cf the founder accepted the real Antigravity Mac/Linux tool and relayed-run gap
for beta only (FU-008). No further real call. The only changes since e2a7012f28 are requirements,
solution history and follow-up records; no changed behavior, build inputs or open product failure.
Still Valid: 08j covers a new node without a key, IMP-30/31 exercise synthetic launch and proxy
behavior and 04p covers both sides of the required relay check. Compare the retained 04p generator
with the peer fixture and executed log. Preserve its exact oracles so a reader can distinguish the
no-key assertion from the later success. The only production changes since 04p were MCP lifecycle;
reuse instead of replaying identical checks. Keep 08i Not Tested; only the real paths are excluded.
Reconcile durable paths against all eight test commits before passing to test-code review.

## Round 6 — CRR-009 test-only corrections
Reviewed beb549fa05 and the 0dfae4e950 FU-007 clarification, C8/C9 and the affected suites.
Prior executed evidence is Still Valid. No product delta. No real CLI, user home or provider calls.
- TR-001 Needs Update: prompt-cache subscription cases persisted cli instead of sign-in. API-09a:
  save sign-in against Studio via the same updateServerSetting mutation; check read-back.
- TR-002 Needs Update: live Claude helper, direct SDK/manager and backend factory. listModels
  resolves processNodeRelayAccess but a direct streaming session takes only options.providerRelay;
  the manager's fifth argument and the factory's providerRelayAccess are also required. Use a
  provider-only composition for suite lifetime. API-09b: synthetic sharing node, model and run
  access, check launch environment via SDK stub and teardown, no Anthropic calls.
- TR-003 Needs Update: private HOME in the same process (Claude helper, desktop computer and
  delegated outlive), RR-09 built child and three web cases (two share mobile-shell serverAt).
  Centralize private installation and capture caller home before any switch. API-09c: from
  startSharingFixture exercise both setup shapes, real shared reads, address preservation,
  gated no-op, file mode and cleanup. RR-09 is the only path.resolve of this selector found.
  Search of suites with HOME and selector/live initialization: Org/team and dsh keep caller HOME;
  Git's private HOME is not the vault reader. Application configuration supplies its own access file.
- TR-004 Needs Update: headers and TESTING.md. Check for remaining stale forms and validate
  the instructions with a synthetic access file. API-09d: audit, module syntax, catalog, server
  type gate and hygiene. AGENTS.md and isolated-app docs remain with delivery.
Temporary setup probes exercise these gated setup boundaries without rerunning successful product
checks, model calls, operator CLI discovery or computer workloads. Keep the durable suites' real gates.

## Round 7 — DR-001 merge, IR-007 / CRR-011
Validated 270bf036a7 (API-REV-006 and CRR-010). Apply the existing four-group plan in
implementation-handoff.md § IR-007 integrated rerun and reuse, not a second broad plan.
Code at 5a3af08238; reviewed tree d700965e0d. No approved change to scenarios or thresholds.
- API-01r7 Reused: inspect IMP-39..43 against the prior candidate and CRR-011. Check the
  seven proxy edits, shared merge paths and all 91 durable path identities; check also
  execution inputs and incoming tests per TESTING.md. Record the comparison, not a rerun.
- Specifically reassess API-04p (C1/AC-016), 08j and 04o (C9/AC-015, AAR), 09b (Claude node
  and run grants) and 04q Org canaries. Keep only evidence whose runtime behavior and test
  setup still match. If a changed path invalidates it, recheck only that synthetic boundary.
- No live provider, old vault, provisioned node, packaged or unrelated suite execution.
  No prior source/test findings remain open. No new durable tests planned for narrowed exports.
