# API/E2E execution · autobyteus-884

**API-REV-004 Pass · 96.4%** — Medium / High, IR-004 CRR-006, SR-011 DEC-017, design SR-008. The first settled status on the recreated ARM64 node was correct. All API/E2E pre-merge behavior passed on the integrated candidate. Not an all-green architecture suite: upstream guard FU-006 remains. **Proportional review requested** for the three test files in 45af15e904. No target merge, release or deployment here.

## API-REV-004 Cases

Commands and selected outputs in [API-R4.txt](evidence/API-R4.txt) by ID; [API-R4-node.txt](evidence/API-R4-node.txt) for NI rows. Root worktree unless vit (autobyteus-server-ts), unprivileged env -i with disposable HOME and TMPDIR; local synthetic credentials and model only. Original 01b/01c hosted setup was blocked (no integration); no hosted actions. The user then chose local execution, including at high load. This table supersedes the deferred rows at f7035cbcbd and c13f3dd7ab.

|Case|Boundary|Result|Evidence|
|---|---|---|---|
|01a,01b/c|Previous manifest and hosted access|01a Pass; 01b/c superseded by DEC-017|API-R4.txt 01a arm64 digest abc6c709…; no hosted run|
|07env|Electron server environment|Pass|API-R4.txt 07env 19/19|
|02b|Reused, layer and offline home checks unchanged|Pass|API-R3.txt 02b|
|05s,06d,07d|Reused: status, shared guard and compiled demo|05s and 07d Pass; 06d Fail (FU-006)|IMP-60/61; IMP-62/63 NAS-83–89; IMP-67 278 operations|
|03a|Integrated SDK and Prisma|Pass|API-R4.txt 03a|
|02|Integrated branch ARM64 image|Pass|API-R4.txt 02|
|02p|Preceding image, published ARM64 digest|Pass|API-R4.txt 02p|
|05c-i2|One recreation from 1.5.20-beta.5|Pass|API-R4.txt 05c-i2|
|02e|Extract integrated package|Pass|API-R4.txt 02e|
|05a|Fresh real image|Pass|API-R4.txt 05a|
|03f|Full Grok pair and relay|Pass|API-R4.txt 03f|
|04c2|Released skip and retirement|Pass|API-R4.txt 04c2|
|04a|NI package integration|Pass|API-R4.txt 04a|
|04b|NI-09 automatic stable update|Pass|API-R4.txt 04b|
|06k|Docker restart|Pass|API-R4.txt 06k|
|06c|Integrated Darwin server for auth, Brief Studio for running refusal|Pass|API-R4.txt 06c|
|06b|Status and sign-in|Fixture failure → 06b2|API-R4.txt 06b|
|06j|Running agents|Fixture failure → 06j2|API-R4.txt 06j|
|06r|Available runtimes and notifications|Pass|API-R4.txt 06r|
|06v|Auth choices without credentials|Pass|API-R4.txt 06v|
|06l|Conversation order|Pass|API-R4.txt 06l|
|06b2|Status and sign-in|Pass|API-R4.txt 06b2|
|06j2|Running agents|Pass|API-R4.txt 06j2|
|06type|Server types and test-file baseline|Pass|API-R4.txt 06type|
|06cat|Integrated coverage catalog|Pass|API-R4.txt 06cat|
|06graph|Integrated strict graph|Pass|API-R4.txt 06graph|
|07clone|Clean desktop input|Pass|API-R4.txt 07clone|
|07a|Frozen install|Pass|API-R4.txt 07a|
|07b|Fresh unsigned desktop|Pass|API-R4.txt 07b|

## Integrated execution and fixture repair

- API-REV-003 tested 5952c3f077, not the merge. IR-004 integration plan steps 1–6 and IMP-66 list both sides, the five resolutions and what changed. Tested 497ec9be6a's product tree at 98bb3cd78f (ticket records only since review), with the fixture-only repair below. No new implementation or contract changes. CR-003–005 already resolved in IR-004. All commands from the worktree root on Darwin ARM64 unless stated. See **evidence/API-R4.txt** by case ID, **evidence/API-R4-node.txt** by NI number, and the progress log for dispatch load and times. The user chose this Mac under SR-011 DEC-017. Low priority, one heavy run at a time; no hosted workflow. Initial deferrals and access checks are not failed product tests.
- 03a rebuilt shared packages and generated Prisma before server execution. 02 used Docker Desktop's default docker driver, linux/arm64; frozen dependencies and a new integrated server package, not the old server bits. CLI layer cached as allowed; 02b in API-R3 remains applicable. 02e extracted /opt/autobyteus/server-package from that exact image. 06c is also the requested 03b host build: test:integration:prepare rebuilds the host server, watcher, SDKs and Brief Studio for 06j and 06v. 06k also used the rebuilt Linux package.
- **05c-i2:** pulled the 1.5.20-beta.5 arm64 manifest (01a, 02p). Five disposable volumes: root home, data, Chromium, workspace and server packages. Seeded a copy of that image's real 1.0.116 in its previous store format, plus inert auth.json. Confirmed the preceding node had selected its store and the launcher used it. Recreated once on the same volumes with 02; neither node had level/CLI/package overrides. Reused the paired client, issued the normal check once and only read rows after that. FIRST CHECK shows CHECKING → UP_TO_DATE, sign-in choice, unified, no newer channel. Checked launcher and image including stderr, store, removed old folder, no Grok update notification and unchanged marker hash. No private login. Temporary probe only per DEC-012. This and the ordering controls, not retries, close APIF-001 on the merged code.
- **04a/b/c2:** controlled package cases on older linux/arm64 1.5.16-beta.1 (FU-005), distinct from the preceding image. Only these and the analogous 06k package test used a level mount; 05a/05c-i2 did not. For 04c2 seeded previous and wentBack for the newest Claude plus a version-reporting fixture for Codex 0.173.0 and private Node. Compared the first settled statuses and disk, checked the actual retired command still ran via that Node, rejected the old fields/mutation, then checked cleanup after restart. See INPUT, STORE, API and PASS. NI-09 ran separately, not on the node already updated by NI-02.
- **Baseline fixture fix 45af15e904:** in autobyteus-server-ts/tests/e2e/runtime/runtime-management/ changed only agent-runtimes-graphql.e2e.test.ts, agent-runtimes-sign-in-before-check.e2e.test.ts and agent-runtimes-running-agents.e2e.test.ts. Before: 06b failed 17/18, 06j failed 2/4. The async agentRuntimes resolver also on 673baca1f7 calls readAuth even for version-only selections. Unlike startup, these in-process fixtures did not open a vault. requireOwners threw SECRET_VAULT_UNAVAILABLE before a row could be returned. Initial order returned null; follow-on update checks lacked installed state, and SB-02 had no login PID. No evidence of a load timeout. After opening empty migrated fixture keyrings before serving and closing them at teardown, identical commands and assertions 06b2 18/18 and 06j2 4/4 passed. Real auth-bearing responses in 04c2/05c-i2 and the independently initialized 06r control support that diagnosis. Rule 9 local test fix; no product fallback, no weakened expectations. These files are not used in 03f, 04/05, 06r/v/k/l or shipped code. No other durable changes since CRR-005.
- 06r 10/10 includes the incoming available-runtime and notification paths. 06v passed the deterministic no-key choice on all four runtimes. The single skipped paid turn was expressly excluded and is not counted. 06k passed graceful stop and crash restart. 06l 85/85 covers changed presentation/stream inputs including 24 compaction cases. 06type: no production errors, 840 test diagnostics in 272 files match baseline. 06cat: 3,667 files, 65 groups. 06graph integrated strict, origin/personal and base 673baca1f7, HEAD 45af15e904: no new reciprocal pair. Both advisory depths report the same installer → Grok import; accept as in IMP-68 (release-channel facts, no reverse dependency).
- Reused IMP-60/61 status, auth and installation suites; IMP-64/74 integrated localized manager and browser preview; IMP-65/67 mobile source and built demo (278 operations); IMP-62/68–80 gates where inputs unaffected. 06d: NAS-80 fixed. The upstream NAS-83–89 guard failure remains a failure, documented IMP-62/63 and already sent as FU-006. No blanket architecture pass. No broader rerun of unrelated live suites (Computers, private GitHub, Codex relay).

- 07clone/07a/07b: fresh clone of 45af15e904 without local object sharing, hygiene and licensing passed, frozen install only, unsigned ARM64 personal DMG and ZIP. Production errors 0, test diagnostics 85 in 35 files at baseline, signing explicitly null. Verified Darwin Prisma engines and client, terminal runtime in both locations, and packaged Electron-as-Node spawn probe. No user app launched. Free disk 43 GiB before image and 28 GiB before packaging.
- Cleanup: temporary node volumes removed (CLEANED), branch image and test pull removed by exact local tag / digest, existing older NI image left alone. No Docker prune, shared builder changes or operations on the user's containers. Extracted package, scratch outputs, fresh build, temporary homes and one-off probes removed; progress log 08. No remote branch or workflow created. Earlier access checkpoint in API-R4.txt; no signed-in test or paid call.

## Acceptance-Criteria Proof — API-REV-004

|AC|Verdict and what to inspect|
|---|---|
|001|Pass locally. 02 integrated ARM64 package level 4, 05a fresh image, 05c-i2 combined output ends [unified]. API-R3 02b (offline clean/reused shells), IMP-05/06/27 layer controls unchanged. Both architectures still a Delivery gate.|
|002|Pass. NI-02/07: stale cache printed [alpha], launcher updated on stable to 1.0.116, API still offered unified, no staging residue; Claude download held while another finished.|
|003|Pass. NI-09 refused Update and Switch while busy, waited through an automatic pass, then automatically updated 1.0.106 → 1.0.116 stable when idle. 06r notifications, IMP-60.|
|004|Pass. IMP-60 start and download failure controls, NI-04/05/06 broken Codex skipped and persisted through restart, good copy retained.|
|005|Pass. 04c2 released input, active-only API/store, prior skip eligible; NI-04/06 failedCheck still blocks. IMP-64/74 own/remote localized rows and keyboard, 06b2, IMP-62 schema.|
|006,008|Pass. 05c-i2 first settlement after actual preceding release with auth, launcher = image 2.0.25, no Switch, no stale notification; 05a NI-08 fresh. IMP-60 adversarial read ordering, IMP-64/74 both window modes, 06b2 desktop policy.|
|007|Pass. NI-07 unified and NI-09 stable tool+answer with unchanged test files, 03f full agent pair and synthetic relay. RK-001 still unproven.|
|009,010|Pass. 03f unfiltered 55/55 real 1.0.116 and 2.0.25, stand-in model, new keyrings and auth setting round trip. Includes failed self-started prompt HTTP 400 alone/joined, subsequent recovery and typed compact with/without instructions. 06l cross-package order.|
|011|Pass. IMP-74 integrated xAI contact in EN/zh-CN, IMP-75–77 guards.|
|012|Pass. NI-07 Switch to unified persists through restart, NI-09 refuses busy, IMP-60 retry and IMP-64/74 UI; 06j2 busy agent and Application controls.|
|013|Pass. Unchanged process boundaries IMP-18/39; IMP-60 integrated installer/strategy controls.|
|016|Pass. 04c2 replaced copy and private Node usable until next start and gone afterwards, NI-07 verifies real runtime folder lifetime. IMP-60 next install and pin changes.|
|014,015|Not Tested — Delivery only. Local builds do not prove either published architecture.|

## Confidence and broader execution

Unweighted means over seven categories, API/E2E scope. The repository-only column excludes the external binaries, packaging and container checks; it cannot establish a first settled version on a recreated installation. Broader validation was mandatory and executed, not substituted with unit results.

|Category|Repository %|With broader %|Evidence and remaining limit|
|---|---:|---:|---|
|Requirements and AC proof|81|98|Required local behavior observed. Dual-arch and published bits remain with Delivery.|
|Changed boundaries|86|99|Real launcher, first settled row plus async auth, store, notification and upgrade with paired access. Repeat on the released image.|
|Integration realism|79|96|Real CLI pair, tools, HTTP, WS, keyrings and auth switching. Model responses local, no paid service.|
|Environment and identity|78|95|Native ARM64, real prior published image, synthetic store, sign-in marker and disposable keys. RK-001.|
|Failure, lifecycle, recovery|90|97|Stopped and failed prompts, rejected commands, race interleaving, private Node retention, crash and restart. No live vendor outage injected.|
|User surface / desktop|92|94|IMP-64/74 local and remote controls, language/width and keyboard; 07env 19/19 and actual package probes. Not a signed, connected app.|
|Durable coverage|94|96|Three fixtures repaired, original assertions intact. The old-copy scenario intentionally temporary per DEC-012.|
|Mean|85.7|96.4|No open in-scope failure. No real sign-in or paid turn inferred.|

## Remaining gates and handoff
Medium / High: request proportional test-code review of 45af15e904 after CRR-006. Earlier tests, helpers and TESTING.md passed CRR-005. No production edits. Delivery still owns verification and the nonpublishing Server Docker Release build_only for both architectures **before** the merge to personal, then the guide's release checks (DEC-015: hold lifted, #888 not a prerequisite; plan quota only). One authorized beta only. No stable release, deployment or user-node changes. Use the implementation handoff's release instructions: announce removal of “Use previous version” for all runtimes and include “## What you need to do” in release-notes.md (recreate once preserving volumes/sign-in; update app and nodes together). AC-014 all artifacts both Docker architectures, AC-015 fresh and previous-image recreation on the **published** beta, test volumes only. Carry RK-001 and return the Task Manager answers in handoff.md. No merge or release authorization from this validation.

---

# Prior results, not the integrated verdict

**API-REV-003 Pass · 96.1%** — Medium / High. APIF-001 closed on the recreated ARM64 node and by deterministic status checks. All pre-merge behavior in API/E2E scope passed. One unrelated architecture guard still failed on this branch (NAS-80, already corrected upstream); verify it on integration. Proportional test-code review required. No merge or release authorization.

## API-REV-003 Cases

|Case|Boundary|Result|Evidence|
|---|---|---|---|
|02a|fresh build input|Pass|API-R3.txt 02a (command and outcome)|
|02|ARM64 image|Setup failed → 02r|API-R3.txt 02 (command and outcome)|
|02r|ARM64 image|Pass|API-R3.txt 02r (command and outcome)|
|03a|prepare source|Pass|API-R3.txt 03a (command and outcome)|
|05c-i|05c+05i one previous-image recreation and single status check|Setup failed → 05c-i2|API-R3.txt 05c-i (command and outcome)|
|05c-i2|05c+05i one previous-image recreation and single status check|Pass|API-R3.txt 05c-i2 (command and outcome)|
|03f|full real Grok|Pass|API-R3.txt 03f (command and outcome)|
|02e|new image package|Pass|API-R3.txt 02e (command and outcome)|
|05a|fresh image|Pass|API-R3.txt 05a (command and outcome)|
|02b|clean and reused home|Pass|API-R3.txt 02b (command and outcome)|
|04c|released state, replacement lifecycle|Setup failed → 04c2|API-R3.txt 04c (command and outcome)|
|04a|NI-01/02/07/04/05/06 real installs|Pass|API-R3.txt 04a (command and outcome)|
|04b|NI-09 automatic stable update|Pass|API-R3.txt 04b (command and outcome)|
|04c2|released state, replacement lifecycle|Pass|API-R3.txt 04c2 (command and outcome)|
|05s|status, resolver, control and installer|Pass|API-R3.txt 05s (command and outcome)|
|06b|status GraphQL|Pass|API-R3.txt 06b (command and outcome)|
|06c|integration prereqs|Pass|API-R3.txt 06c (command and outcome)|
|06d|architecture|Fail (baseline NAS-80)|API-R3.txt 06d (command and outcome)|
|06j|running refusal|Pass|API-R3.txt 06j (command and outcome)|
|06k|Docker restart|Pass|API-R3.txt 06k (command and outcome)|
|06l|conversation order|Pass|API-R3.txt 06l (command and outcome)|
|06f|ticket graph|Pass|API-R3.txt 06f (command and outcome)|
|07d|demo build|Pass|API-R3.txt 07d (command and outcome)|
|07a|desktop guards and frozen install|Pass|API-R3.txt 07a (command and outcome)|
|07b|unsigned ARM64 desktop|Pass|API-R3.txt 07b (command and outcome)|

## API-REV-003 — execution details
Candidate 5952c3f077, reviewed 8eadfab1ee..4a30371c3e (Medium / High, IR-003 CRR-004). Base 150b52b217. See evidence/API-R3.txt for filtered commands, local outputs and executable version rows. Fresh git clone --no-local at that candidate, no untracked SDK output in clone. All tests from the ticket worktree otherwise. Env -i, throwaway home, no live app, actual provider keys, paid tests or user nodes. One heavy gate at a time; load/dispatch in progress log. No merge or publication.

- 02 initial CLI attempt failed before building (isolated HOME lacked Docker's buildx plugin). 02r linked Docker.app's installed buildx v0.29.1 into disposable CLI plugins; same clean build. Both 02r and 03a completed with exit 0; a temporary wrapper parsed an extra delimiter on exit after editing its dispatch table, not a build failure. 03a prepares the SDK and Prisma before server checks; supersedes the missing-entry setup in 05v.
- 05c/05i, APIF-001: previous local arm64 :beta 889d5a50d897 on disposable root, data, Chromium, workspace and server-packages volumes. First setup attempt stopped on the **old** container: it predates the managed launcher (exit 127); no recreation in that attempt. On the corrected setup verified its actual 1.0.106 on PATH, used that binary to model a 1.x store on the test data volume and placed a noncredential auth marker in test root. No old-layout fixture in the repository. Stopped/removed the old container, started the newly built image on those exact volumes with no code, system level or CLI overrides. Reused the paired client, issued the normal check once, read only until the first settled row. See FIRST CHECK, LAUNCHER, NEW STATE, PRUNED and PASS in 05c-i2: CHECKING → UP_TO_DATE 2.0.25 unified, no offer; both version outputs end [unified]; active image only, retired npm folder absent, marker digest unchanged. Removed the test volumes. IMP-39 covers deterministic ordering of obsolete in-flight reads; a successful container alone would not prove it.
- 03f: unfiltered, downloaded real 1.0.116 and 2.0.25, 55/55. No account. Local model responses only (including relay); real Grok processes, server, streaming and tools. Each line's command completion prompts get HTTP 400 both alone and with joined input. Includes subsequent turn recovery and manual compaction with/without instructions. Unified also interrupted and automatic compaction.
- 05a/02b use the untouched 02r image. 04a/b and the separate API/state control 04c2 use the package copied out of that image on the older local :beta with the repository level file mounted read-only for **package behavior only**, so there is actually an older runtime to update. No build, image or upgrade proof uses a level override. NI receipts in evidence/API-R3-node.txt, not container logs. The removed NI-03 and old-layout fixture are absent; NI-09 has a separate node since NI-02 uses the update it needs. 04a covers actual parallel installs including slow Claude, refusal for broken Codex and persistence through restart, real 1.x→2.x Switch, old folder surviving until restart, launcher tool execution and unchanged home. 04b holds a real Grok agent for a pass and requires automatic stable update once idle.
- 04c/04c2: transient released-format input in throwaway data (Claude image 2.1.337, previous store and wentBack 2.1.353). Also an active disposable Codex 0.173.0 version-reporting fixture and a real private copy of Node. Boot the package; compare agentRuntimes to state.json. Confirm old fields/mutation rejected, update 2.1.353 offered not skipped. Execute retired fixture with retained Node, recreate with the same volumes, assert both directories gone and active API result unchanged. First attempt stopped on expected HTTP 400 from removed mutation; corrected the probe to parse and assert the GraphQL rejection, not assume a 200 transport. Checks retirement, not a real Codex account. IMP-39 exercises the pins and both Node-backed commands. 05s revalidated the formerly uncollected automation tests after 03a.
- 06d: 161/162; only the known unrelated NAS-80 whole-word test-title guard failed (FU-852-004 / autobyteus-854, #880 F-003). No new failure; the test title was NAS-79/80 at 150b52b217. Guard, voice-input-routes.test.ts and contract unchanged on this branch. Already corrected in origin/personal by 306d6d04e7. Do not duplicate its baseline fix; verify the intersecting guard after integration. The check is not counted as passed here.

- 07d: `autobyteus-ios/scripts/prepare-demo-web.sh --build` passed. All 282 compiled operations handled or listed as unreachable, completing deferred IMP-56.
- 02a/07a: fresh checkout, repository artifact hygiene, licensing and `pnpm install --frozen-lockfile` passed. 07b deferred after install at load 32.61 and launched at 19.95 with no other heavy run. Clean `pnpm build:electron:mac -- --arm64` produced unsigned DMG and ZIP (identity explicitly null). Zero production errors; 85 test diagnostics in 35 files match baseline. Verified Darwin ARM64 Prisma engine and client, both server-resource and packaged terminal runtime paths, and an Electron-as-Node spawn probe. No user app launched.

## Acceptance-Criteria Proof
Cases are from API-REV-003 unless qualified. Match the ID in evidence/API-R3.txt or NI number in evidence/API-R3-node.txt. IMP receipts: implementation-handoff.md Checks Run and evidence/IMP-*.txt; unchanged for this input, shared checks not summed twice. This table replaces prior verdicts.
|AC|Result and evidence to inspect|
|---|---|
|001|Local arm64 Pass. 02r rebuilt native 2.0.25, 02b offline checks in clean and reused homes, 05c-i2 version suffix. IMP-05/06/27 Docker and version guards. Both architectures still require Delivery build_only.|
|002|Pass. 04a NI-02 and NI-07: stable 1.0.106→1.0.116, stale cache produced [alpha], state and API show stable/current, offer unified, staging empty. Settings hashes unchanged.|
|003|Pass. 04b NI-09 refused Update and Switch while agent alive, held through one pass (75 seconds), actual automatic UPDATE after stop, stayed 1.x. 05s automation.|
|004|Pass. 05s + IMP-39 verified download failures, start refusal and skip; 04a NI-04,05: broken Codex exits 1, 0.174.0 active, refused next update and failedCheck persisted.|
|005|Pass. 04c2 first API and exact store, 04a NI-02,04,06,07; removed fields and mutation rejected; released-state skip discarded. IMP-40/42 own/remote and post-switch; IMP-46 generated client.|
|006,008|Pass. 05c-i2 previous image recreated once, no retry on new image, hash preserved. 05a fresh image, 05s + IMP-39 deterministic listener, IMP-40/42 UI and unchanged Mac behavior. APIF-001 resolved; no declaration about live user data.|
|007|Pass. 04a NI-07 actual launcher + WS + list_available_agents, two local-model requests and answer, home comparison. RK-001 excludes signed-in proof.|
|009|Pass. 03f both lines: wake failed with stand-in HTTP 400 text, both alone and joined, correct order and recovery. IMP-10/17.|
|010|Pass. 03f typed and with words on both, plus unified stop and automatic labels; IMP-10/17.|
|011|Pass. IMP-11b/42 localized contacts and IMP-47–49 guards.|
|012|Pass. 04a switched to 2.0.25 with Switch removed, survived restart. 04b while busy. IMP-39 explicit retry, IMP-40/42 desktop interactions.|
|013|Pass. IMP-18/39 and 05s deadline, stop and script process-group cleanup.|
|016|Pass. 04a NI-07 and 04c2 replaced copy usable through private Node until next restart, directories gone then. 05s and IMP-39 also cover next update and pin changes.|
|014,015|Not Tested — post-merge Delivery scope. Local prerelease image is not verification of the published beta.|

## Durable coverage delta and integration notes
- API/E2E commits 1c458d10e1, 89f667a243, 7688ec0424, 39c5859a9d, 9a8fb125bc. Paths relative to autobyteus-server-ts/tests: support/grok-local-model.ts; e2e/helpers/{grok-provider-turns,grok-node-installs}.ts; e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts; e2e/runtime/runtime-management/{agent-runtime-node-installs-container,agent-runtimes-graphql}.e2e.test.ts (including AR-04 baseline timing fix); support/docker-node-system-level.ts; e2e/computers/computer-live.e2e.test.ts; e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts; e2e/integrations/github-private-repository-docker-node.e2e.test.ts; e2e/restart-resume/running-runs-docker-node.e2e.test.ts; plus root TESTING.md. IR-003 input 9a8fb125bc removes NI-03, both old rollback paths, legacy fixture and state/GraphQL expectations. New NI-09 covers deferred automatic Update independent of NI-02. The old 05p diagnostic is historical only. No additional test or product changes after CRR-004; IMP-50 catalog check current (3,666 files / 65 groups).
- 06b 18 scripted status/sign-in tests, 06j 4 running-agent/Brief Studio tests, 06k Docker restart, 06l 85 conversation-order controls including compaction. 06f ticket mode against 673baca1f7, base 150b52b217, no reciprocal pairs added. Same installer→Grok edge seen at two depths; accept as in IMP-54: reuses release-channel facts, not a dependency back on the installer. Reuse IMP-44,46–54 gates on unchanged inputs, 06m/n in API-REV-002 and earlier unaffected support guards. No signed-in Codex, private GitHub, live Computers or dollar-cost checks. A level-mount-only fixture change does not justify account access; 04a/b and 06k exercised the shared mount and 06n verified writer parity.
- Keep integration checks: origin/personal advanced and adds readAuth; preserve both changes to status/fixture, regenerate client and rerun intersecting GraphQL, sign-in, listener, NAS-80, strict graph, types and release gates on integrated code. CR-003 unused import and CR-004 computers.md text: Implementation's Low cleanup before merge (not addressed here). FU-003 early checking state outside acceptance; no evidence here of a wrong settled row.

## Confidence and broader validation decision
Percentage is the unweighted mean over the seven validation categories. Release artifacts and post-merge deployment checks are not part of this score. Before the real boundary checks the earlier counterexample blocked Pass regardless of the score. Actual image recreation, real signed-out CLI pair, packaged runtime probes and store/API checks were mandatory; mocks of the page or process cannot determine which binary runs or how a vendor frames the next turn.

|Category|Repository only|Including broader|Evidence / limit or next improvement|
|---|---:|---:|---|
|Requirements and AC|80|98|Settled status, removal, retained files and all pre-merge behavior covered locally; dual-arch build_only still a Delivery gate.|
|Changed boundaries|86|98|Real previous-to-new image and launcher, mutation, store, WS and UI controls. Repeat with published bits.|
|Integration realism|78|95|Real vendor tools and actual server processing; model traffic simulated; signed-in Docker path RK-001.|
|Environment and identity|78|95|ARM64, isolated data, authentic npm executable, synthetic sign-in marker and controlled retired command. Not amd64 or real auth.|
|Failure, lifecycle, recovery|90|97|Both deterministic race and one real adoption, deferred prune and skip, busy refusal, stop and recovery. No vendor outage injected into a real image.|
|User surface / shell|92|94|IMP-40/42 actual localized components and keyboard on both widths, real API and packaging separately. Not a signed, connected desktop session.|
|Durable regression quality|94|96|Real versions, store units, container cases and negative assertions. Recreate once only per DEC-012.|
|Mean|85.4|96.1|No further user-only checks requested; RK-001 remains unverified.|

## Delivery constraints (SR-008)
No approval here for merge or publication. Nonpublishing Server Docker Release build_only on both architectures **before merge**, confirm the prior hold on releases from personal ended before any beta. After validation, integration and release checks: one approved beta only. No stable release, deployment or changes to live nodes. AC-014 requires all guide artifacts including both Docker architectures. Announce removal of “Use previous version” for all runtimes; include the “## What you need to do” section from implementation-handoff.md: recreate containers once with new image keeping root-home, data and Chromium volumes/sign-in; old 1.x gone. Update app and nodes together (older app's Agent Runtimes page fails against the new node). AC-015 rerun fresh and preceding-image recreation against **published** beta, test volumes only. Return handoff.md Task Manager answers: npm updater only within 1.x; fixed launcher still picks the node copy; vendor installer and same Switch path with start and running-agent guards. State RK-001 explicitly.

---

# Historical evidence only (API-REV-001 and API-REV-002)

API-REV-001 Medium / High, Darwin arm64. Commands from root unless noted.
## Cases
API- prefix omitted. Receipt = evidence/API-checks.txt (look up case ID); raw captures filtered to test outcomes and relevant nonprivate facts. Selected NI-02/07 (04a), NI-08 (05i) returns: evidence/API-node.txt. Failures are retained; dispositions below.

|ID|Scope|Command|Result|Evidence and notes|
|---|---|---|---|---|
|01|UC-001–009|IR-001 commands in receipts|Reused|IMP-05/06/07/10/11b/13/14/15/17/18/21–23/27, unchanged product files; see Checks Run, final runs supersede red. UI control not connected server.|
|02|AC-001|git clone --no-local . $D/fresh; from clone docker buildx build --platform linux/arm64 --progress plain --load -t g884-gc0xvm:local --build-arg CLI_INSTALL_CACHE_BUSTER=g884gc0xvm -f autobyteus-server-ts/docker/Dockerfile.monorepo .|Pass|API-checks.txt. New 6c809d3604 checkout; frozen Docker build; no mounted level.|
|02b|01 image|See receipt|Pass|API-checks.txt (02b)|
|02c|01 image|See receipt|Pass|API-checks.txt (02c)|
|02d|package from fresh clone|See receipt|Not Tested (cancelled)|API-checks.txt (02d)|
|02e|beta test fixture|docker create --name g884-gc0xvm-export g884-gc0xvm:local; docker cp g884-gc0xvm-export:/opt/autobyteus/server-package $D/pkg; docker rm -v g884-gc0xvm-export|Pass|02d buildx export stalled mid-file transfer (~12MB for 90s), cancelled. Use same built package via docker cp; never used partial output.|
|03a|prepare|See receipt|Pass|API-checks.txt (03a)|
|03b|09/10 real focused|See receipt|Fail|API-checks.txt (03b)|
|05a|image no level override|See receipt|Pass|API-checks.txt (05a)|
|05b|adoption + restarts|See receipt|Fail|API-checks.txt (05b)|
|05c|adoption + restarts|See receipt|Fail|API-checks.txt (05c)|
|03c|09/10 real focused|See receipt|Fail|API-checks.txt (03c)|
|05d|adoption + restarts|See receipt|Fail|API-checks.txt (05d)|
|03d|09/10 real focused|See receipt|Fail|API-checks.txt (03d)|
|05e|adoption + restarts|See receipt|Fail|API-checks.txt (05e)|
|03e|09/10 real focused|See receipt|Pass|API-checks.txt (03e)|
|05p|diagnostic copiesChanged during check|See receipt|Fail|API-checks.txt (05p)|
|05g|isolated CLI config control|See receipt|Pass|API-checks.txt (05g)|
|05h|isolated CLI config control|See receipt|Pass|API-checks.txt (05h)|
|05i|adoption + restarts|See receipt|Pass|API-checks.txt (05i)|
|04a|beta + package|See receipt|Pass|API-checks.txt (04a)|
|06a|server-types|See receipt|Pass|API-checks.txt (06a)|
|06b|scripted-GraphQL|See receipt|Fail|API-checks.txt (06b)|
|06e|catalog and cycles|See receipt|Pass|API-checks.txt (06e)|
|06f|catalog and cycles|See receipt|Pass|API-checks.txt (06f)|
|06g|catalog and cycles|See receipt|Pass|API-checks.txt (06g)|
|06h|catalog and cycles|See receipt|Pass|API-checks.txt (06h)|
|06i|catalog and cycles|See receipt|Pass|API-checks.txt (06i)|
|06b3|AR GraphQL recheck|See receipt|Pass|API-checks.txt (06b3)|
|06b2|AR-04 rerun|harness log setup|Not Tested|Stopped before launch; see 06b3 for passing 15/15.|
|08|Cleanup|Compare sorted Docker inventory to pre-run lists; remove owned image and transient checkout|Pass|No container or volume delta.|


## Round, tested builds and environments
2026-12-21 UTC. API-REV-001, Medium / High, reviewed route, CRR-001. Base 150b52b217; 6c809d3604 intake; executable source 4de5735244 unchanged. Test commits 1c458d10e1, 89f667a243, 7688ec0424. No merge with newer personal. Cases and timestamps above in run order. In evidence/API-checks.txt find a case by line beginning with its ID, commands include their launch environment (quote Vitest -t patterns as a single string). Headers show HEAD at start, not uncommitted fixture edits. Local Docker 29 on Darwin ARM64. Disposable app state, synthetic keys and sign-in markers only. Real signed-out Grok clients with a local HTTP stand-in, no account, vault, live app, deployed nodes or paid model. Only the package-on-old-image path uses the level mount. The CLI smoke, adoption and rollback checks on the new image have **no** package, level or executable replacement.

## Preliminary classification — APIF-001 (UC-004, AC-008 with AC-006 adoption)
**Fail.** Recreating the older node can show the previous Grok version on the new channel. 05c: the real launcher was 2.0.25 [unified]; the non-CHECKING GraphQL row already had channel unified and a latest version, but installedVersion was 1.0.106. A later successful startup does not resolve that observation. No evidence that the underlying stored copy was lost.

05p reproduces the order in isolation: first command in flight, active copy changes, copiesChanged calls checkInBackground, old command returns, latest reads the new channel. Actual status after completion: installed 1.0.106, latest 2.0.25, unified, updateAvailable. Second explicit check returns installed 2.0.25/upToDate. Expected this on completion without another click. To reproduce, from root:
```sh
f=autobyteus-server-ts/tests/unit/runtime-management/agent-runtimes/api-status-at-adoption.test.ts
test ! -e "$f" || exit 1
cp tickets/in-progress/grok-node-managed-channels-884/probes/api-status-at-adoption.ts "$f"
trap 'rm "$f"' EXIT
(cd autobyteus-server-ts && node_modules/.bin/vitest run "${f#*/}" --no-watch)
```
See investigation for source path. Preliminary owner: product implementation (status / copy-change handling); Code Reviewer to determine failure origin, including scope of the pre-existing skip-while-checking guard. Do not mask with sleeps or another page refresh. Diagnostic probe uses real status service with controlled command completion, not a reconstruction of actual timestamps inside the container.

### Fixture resolutions
- 02d interrupted by tester (export stalled), 02e extracted the same built package. 03b/c/d only failed 1.x compact: a short default summary, non-agent-only fallback and one queued answer respectively were insufficient. 03e supplied a full default for the compact operation and proved both commands with recovery; 03b already passed both HTTP 400 variants per line and all 2.x compact paths.
- 05b sampled CHECKING; 05c waits for a settled channel. 05d/e compared a never-used config across a 1.x sign-in status read. 05g/h isolate 1.x's first-run marketplace write by hash even offline, no installer. Pre-seeded that existing-user flag, kept comparisons of all three files. 05d got through both restarts and auto update before that final config comparison.
- API-06b: 42/43. The scripted Claude AR-04 test required UPDATE_AVAILABLE on a still CHECKING row. runChange reports the operation result and starts the independent re-check; the test awaited only the operation. Neither that source nor the test was changed before this failure. Baseline test fix 39c5859a9d, e2e/runtime/runtime-management/agent-runtimes-graphql.e2e.test.ts, now awaits the settled recheck without changing any expected result. Distinct from 05c (already not CHECKING). 06b2 log setup stopped before Vitest ran; see 06b3 rerun. 06a baseline 840/272 unchanged before the wait-condition edit. 06e–i catalog, cycles, 116 script checks, 4 core and 18 Nuxt controls passed. Same existing edge at two depths as IMP-26: shared Grok release-channel facts, no reciprocal folder pair; no new API test production edges.


## Historical ACs (superseded)
See Cases and the corresponding section of evidence/API-checks.txt; IMP cases use the identically named evidence from IR-001. Criteria 014–015 are release work, not pre-merge sign-off.

|AC|Verdict|Look for|
|---|---|---|
|001|Proven locally, arm64 only|02/02b/c: actual level 4, native /usr/local/bin/grok, 2.0.25, no suffix after [unified] on combined streams, no global npm package; both homes offline. IMP-05/06/27 guards. Both architectures require build_only before merge.|
|002|Proven|04a NI-02 and NI-07: stable Update 1.0.106 to 1.0.116, Claude still RUNNING at first completion; [alpha] due to stale cache, stable current, unified offer only, clean staging, no home changes.|
|003|Proven|05i: running real Grok 1.x rejects Update and Switch; automatic updates enabled via API; no upgrade through one pass (75s), then automatic UPDATE to 1.0.116, not 2.x, after stop.|
|004|Proven|IMP-07/17/18 installer failure, skip and active-copy checks; no hanging real downloads required.|
|005|Proven|05i: back to 1.0.106 and restart, Switch back to retained unified, back and restart, stable update, back and restart. Stable channel and unified offer each time. No newer released unified existed; IMP-07 covers different newer version, as design Guidance allows.|
|006|Storage proven, status affected|05i: real npm 1.0.106 copied offline into old layout, synthetic pre-seenImage state in named volume, previous=1.0.106, actual launches before/after restart. IMP-07 previous layout. APIF-001 on first status read.|
|007|Proven, stand-in model|04a NI-07 GROK_AGENT unified after Switch: real CLI + launcher, real AutoByteus list_available_agents, two local model requests and streamed answer; synthetic file digests unchanged. 05i also exercised 1.x.|
|008|FAIL|05a fresh image, 05i successful adoption, IMP-11b/15 own/remote and desktop controls. Counterexample 05c + 05p. A UI assertion on a correct input cannot cover the inconsistent row.|
|009|Proven|03b four matching passes (real 1.0.116 & 2.0.25), local HTTP 400; failure text, joined answer before failure, next message. IMP-10/17.|
|010|Proven|03b 2.x, 03e 1.x, IMP-10/17. Manual with/without words, resumed; 2.x stopped manual and automatic start/end.|
|011|Proven|IMP-11b/15/21–23 xAI contacts in both locales; rendered keyboard and narrow-width checks. CR-001 doc still due.|
|012|Proven|04a NI-07 stable → unified → previous → restart → unified. Operation and channel rows; store holds single executables. 05i running-agent refusal. IMP-07/17 error recovery and IMP-11b/15 controls.|
|013|Proven|IMP-17/18 stopped/timed-out script, group cleanup and error.|
|014,015|Not Tested — Delivery only|No release, artifact, previous-to-published migration or downloaded image claim. Read SR-004 and implementation handoff.|


## Durable coverage and test surface
All test changes relative to 6c809d3604. No product edits or test removals. Paths below under autobyteus-server-ts/tests unless noted.
- support/grok-local-model.ts and e2e/helpers/grok-provider-turns.ts: HTTP 400, summary response, token-driven automatic threshold, joined recovery. e2e/runtime/grok-runtime/grok-build-real-versions.e2e.test.ts: compaction assertions. No paid suite.
- e2e/helpers/grok-node-installs.ts; e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts: NI-02 Claude delay, NI-07 managed update/switch and real tool, NI-08 new image and persisted rollback. Fresh/adoption paths use the actual image; no sharing of the user's runtime or data. No database migration or compatibility installer. Prior version support intentional.
- support/docker-node-system-level.ts reads the level and produces a read-only mount for older-base package tests. Also wired to e2e/restart-resume/running-runs-docker-node.e2e.test.ts, e2e/integrations/github-private-repository-docker-node.e2e.test.ts, e2e/credential-proxy/codex-login-token-relay-docker.e2e.test.ts, Computers setup in e2e/computers/computer-live.e2e.test.ts and root TESTING.md. Not Tested: private GitHub, signed-in Codex and live Computers (no account access). Not necessary to accept a mount that does not change those flows.
- Ticket probe for the reviewer, not a passing regression: probes/api-status-at-adoption.ts. After repair, keep a deterministic check in the appropriate durable suite.
- Desktop component evidence is reused, not a live connected desktop run. Manager uses the same server operation. Assert the real server's returned status rather than trying to make a stale row look right with a UI-only test.

## Broader validation and confidence
The real CLI pair, build, container, persisted-data and local-model cases above go beyond scripted repository checks. Required because a mock cannot decide the real CLI tag, previous npm layout, event behavior or process startup. A bad settled status on a supported path blocks Pass at any average. No user-only evidence requested. Reassess after correction; no load override.
|Category|Repository only|With real boundaries|Evidence and remaining work|
|---|---:|---:|---|
|Requirements|50|50|Direct AC-008 counterexample. Rerun adoption and status regression.|
|Changed boundaries|80|96|Real image, actual clients, two production protocols. Confirm two-architecture release job.|
|Integration realism|75|94|Container plus real agent and local HTTP; no signed-in service (RK-001).|
|Environment and identity|75|94|Local ARM64, disposable authentic old npm binary, synthetic account state. No amd64 or real account.|
|Failure/lifecycle|75|80|Stop, recovery, previous, restart and timeouts covered; stale-on-switch unresolved.|
|User surface|90|90|IMP-11b/15 rendered controls; no connected desktop proof of the timing case.|
|Regression quality|85|91|Real-version and container tests, deterministic diagnostic must move to durable coverage after repair.|
|Simple mean|75.7|85.0|Fail, not a waiver.|

## Next round, cleanup and Delivery constraints
- Next Round on a reviewed fix: start with 05p, 05c/05i, status and install controls and changed dependencies. Finish the full unfiltered Grok versions suite (03f), remaining server integration/architecture and shared-status controls (06c/d/j–m, including running refusal, restart and conversation order), fresh unsigned macOS ARM64 build with hygiene/licensing, frozen install and bundled Prisma/terminal probes (07). Current results do not authorize a release. The realistic startup failure prevents sign-off; avoid a fresh desktop build of superseded status code. No signing, notarization or other desktop architectures tested.
- 08 cleanup: container and volume inventories identical to prior snapshot, disposable image untagged/removed, fresh clone and transient package deleted. Local receipts are filtered, selected facts only; temporary probe removed from unit tests. No changes to the three user nodes, apps, Grok files or accounts, no credentials captured.
- Delivery after validation: CR-001 correct autobyteus-web/docs/settings.md:747 xAI contacts. Keep RK-001 (signed-in Docker turn unverified), Task Manager answers in handoff.md (npm updater stays on 1.x; fixed node launcher unaffected; vendor installer plus node safety rules). Before merge: nonpublishing Server Docker Release build_only for both architectures. Check release hold lifted before one approved post-merge beta from personal; no stable, deployment or live changes. AC-014 all guide artifacts and “## What you need to do” in release-notes.md: recreate containers once with new image keeping root-home, data and Chromium volumes and Grok sign-in. AC-015 exercise published image fresh and recreated from preceding image with persisted 1.x, test-owned volumes only. See implementation-handoff.md release section.

## API-REV-001 result (historical)
**Fail — 85.0%, APIF-001.** Request focused failure-origin review, not successful-test review. No approval to merge or publish. High-risk test-code review still due on eventual Pass.

## API-REV-002 Cases

|Case|Boundary|Result|Evidence|
|---|---|---|---|
|05p|APIF-001 durable adoption ordering|Pass|API-R2.txt 05p (command and outcome)|
|05u|Grok channel unit control|Pass|API-R2.txt 05u (command and outcome)|
|06m|release scripts|Pass|API-R2.txt 06m (command and outcome)|
|05v|ordinary row and automatic update controls|Setup failure: 32 status tests passed, automation Not Tested|API-R2.txt 05v (command and outcome)|
|02/05c,i + 03f/06/07|Rebuilt image, adoption, remaining controls and builds|Not Tested yet|05:19–05:21 UTC one-minute load 24.79–37.93, limit 20. No heavy runs started. SD evidence decision requested; use actual runs once safe.|
|06n|Computers file, older-base mount, exclusive write and disposal|Pass|API-R2.txt 06n (command and outcome)|
|05w|copy listener and fallback|Pass|API-R2.txt 05w (command and outcome)|

### API-REV-002 checkpoint — paused pending scope, not a validation result
- APIF-001: 05p replaces the historical diagnostic with IR-002's four order-specific checks (page, background, stale version / channel and account responses). 4/4 passed; see evidence/API-R2.txt. No additional read to mask stale data. 05u 12/12, 05w 3/3 including the installer listener, 06m 30/30, 06n file/mount checks passed. CR-001 doc fixed in IR-002. FU-003 not reproduced.
- 05v is a missing prerequisite, **not an observed product failure**. agent-runtime-status-service passed 32/32; agent-runtime-update-automation did not load. The workspace link exists, but its package entrypoint autobyteus-application-sdk-contracts/dist/index.js is unbuilt. IMP-28 prepared SDK outputs; IMP-30 includes 10 passing automation tests on d5ea0fe881. On resumption run pnpm -C autobyteus-server-ts prepare:source before this control.
- DEC-011, SR-005 keeps actual image evidence mandatory. Superseding instruction at 05:22 UTC: **hold all heavy runs even at low load** pending the user decision on old npm copies, node 1.x and Switch. 02 image / 05c,05i adoption, 03f full versions, SDK preparation / shared controls and 07 fresh unsigned build not started. AC-008 stays open; no waiver, handoff, merge or release. Revise cases against the next authorized scope before running. No test processes, images or containers started by this round remain.
