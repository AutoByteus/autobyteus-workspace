# API/E2E coverage investigation — 1037

## Independent Group Pick

TEST-CATALOG.md before IR plan. Rule 3 (old refusal and shape), no new required server owner input, moves of data, shared fixture or tool changes.

| Group | Reason | Cross-cutting |
|---|---|---|
| build-release | image, starter, metadata, job ordering and proof | 3 |
| desktop-shell | Windows manager and setup screen | 3 |
| web-shell | localized copy | 3 |
| nodes | node update, unchanged Docker reader | 3 |
| runtime-installs | existing npm store and fallback | — |
| grok-runtime | old image CLI support | — |
| others | whole-tree checks | mandatory |

## Planned Cases
|ID|UC / AC|Reality|Surface and kind|Steps / reason|
|---|---|---|---|---|
|API-01|001–007 / 001,005–009|No user sequence|Reused|IMP-01,02+02b,03–08,10–14 (source unchanged since applicable check)|
|API-02|005 / 001,008|No user sequence|Existing release workflow|Secret gate, branch push and Server Docker Release build_only=true; digest extraction, native health checks before sign|
|API-03|all|No user sequence|Existing others|integration, history harnesses, native video node readiness and range|
|API-04|005–006|No user sequence|Fresh build|clone; local desktop ARM64 build and bundled checks|
|API-05|005 / 008|No user sequence|Temporary probe|check-package-on-needed-level with actual incompatible and broken packages|
|API-06|004 / 002|Passed|Journey|signed refusal then update, restart, health|
|API-07|002 / 004|UC-002, as written|Journey|npm Grok → image → reconciled, home intact|
|API-08|001–002 / 003|Passed|Journey|Windows isolated signed update and data|
|API-09|all|No user sequence|Project gates|catalog, hygiene, licensing, ticket cycles and secrets|
|API-10|005 / 001,008|No user sequence|local native probe|branch package on real pinned ARM64 image, CLI and compare archive metadata for partial evidence while CI unavailable|

### Reality Checks
|ID|Sequence|Why|Coincidences|Timing / script|Decision|
|---|---|---|---|---|---|
|API-06|Old server refused a newer package; receives corrected offer, later restarts|Operator keeps Docker node, retries after release; P-01 to P-03|0|test publisher controls descriptions, no held events, wait for terminal states (~90s P-02) before retry/restart|Passed|
|API-08|Windows user has existing work, takes normal launch update then checks data|reported stuck machine, UC-001+002|0|fixture data and local feed; wait full real update, no timers forced|Passed|

## Investigation Meta / Current Requirement And Design Basis
Round 1, initial API-REV-001, this folder: requirements-doc.md and solution-revision-record.md SR-004, investigation-notes.md P-01–08, handoff.md, follow-ups.md, evidence prototypes; design-spec.md SR-003, design-review-report.md and architecture-review-revision-record.md ARCH-REV-002, implementation-handoff.md and implementation-revision-record.md IR-001, code-review-report.md and code-review-revision-record.md CRR-001. No other supplements, prior API or delivery. AR-001–004 resolved. Medium/High.

## Changed Behavior and Surface Classification
|UC|Status / authority|Boundary and plan|
|---|---|---|
|001|Changed REQ-001–002 DS-001|metadata C3; real signed API, restart API-06 and Windows API-08|
|002|Changed REQ-003 DS-001|Not Affected schema, existing migrations/rollback only. Existing homes, settings and runtime state via API-07/08|
|003|Changed REQ-004 DS-002|Electron main to renderer: both refusal timings, raw log and localized details via API-01|
|004|Changed REQ-001–002|same fit check in Docker; old rejection vs real acceptance API-06|
|005|Changed REQ-005–008 DS-003|release inputs/guards, native image→package→sign, failure stops: API-01/02/04/05|
|006|Passing through|starter 3≤4, setup intact; API-01/02|
|007|Passing through|ordinary failure reason and Continue API-01|
|008|New REQ-009–010 AC-010/011|delivery after merge only, one beta and stuck PC, no pre-release change to user Linux|
No new product scenarios. No auth, worker, browser, migration or storage redesign. No old signed package rewriting, Linux replacement or levels below 3. No compatibility fallback. API-01 tests renderer in Chrome with IPC simulated and main separately with loopback; a Mac instance can't exercise WSL. Use actual WSL launch in isolated distro for lifecycle; no running app interaction.

## Project Execution Discovery and Live Environment
Assigned codex/autobyteus-1037-windows-system-level-upgrade @56cca38a18 vs e34ade4fb5. AGENTS.md root and autobyteus-{web,server-ts}, TESTING.md (only applicable), TEST-CATALOG.md, DESIGN.md rules 9/12, RELEASE.md secret/build-only, root and package scripts, autobyteus-server-ts/docker/README.md, Dockerfile.monorepo, starter and wsl, .github/workflows/release-{desktop,server-docker}.yml. scripts/server-package, scripts/tests, docker/system-level.json and server workflow trigger fresh-start. Server path runs changed gate, desktop archive/launch inputs unchanged. Node 22 / pnpm 10; clean homes for server, serialized heavy work per load. No providers. GitHub access missing in this run; decision requested, no auth workaround. Test-owned VM if daemon absent via tests/e2e/computers/helpers/test-engine-host.mjs --remove. Test feed with throwaway key, unchanged starter and level. Compare inventories; no real launcher. Windows: dedicated WSL name/path from released archive, explicit high port, only test public key and source, check status, health and data, unregister own guest only. Never touch AutoByteus distro or user's files. Native video per tests/e2e/others/native-video-node.mjs header, temporary output and secrets, /stop.

## Union and Existing Durable Coverage Inventory
Both picks: build-release, desktop-shell, web-shell, nodes, others and runtime-installs (IR supplement); grok-runtime API only (no channel/strategy changes, verify CLI in situ). Catalog plus search across tests for systemLevel, check-system-level, describe-server-package, needsNewImage, NEEDS_NEW_IMAGE, updateFailure, update-failed, windowsServerManager, windowsSetup, publish-server-package and release-server-docker.
- Still Valid: scripts/tests/test_server_package_release.py after IR changes and adjacent release scripts (IMP-02/b; AC-001,006–008); starter tests, package contents, node update and runtime install units (IMP-08,13); WindowsSetup, manager, lifecycle, localization, Nodes, stores (IMP-04/05 AC-005). New native check itself is durable. Gates/others via API-01/03/09. Doc consistency IMP-14 AC-009.
- Out Of Scope: level-mount helper users (computers, runtime, restart, credentials, phone, GitHub), extension update errors, unrelated release targets, app updater, layout, networking and runtime offers: no change there, override invalid for proof. No obsolete assertions found.
- Add/update/remove durable: none beyond IR; use temporary probes only for published-image failures, test signing, WSL and npm data (platform, large downloads, one-time fixtures; permanent release step and failure tests already cover policy).
- Group evaluation after runs. Proceed yes; escalation only missing runner evidence. Progress log required.

Execution detail: API-06 and API-07 can share one 1.5.19-beta.2 Docker node like the one in P-01 (old npm Grok in use at switch, 0 coincidences; leave real reconcile time). For AC-003, seed the old server via GraphQL and websocket with a fixture CLI only while creating the conversation, then start with the regular runtimes. If native CI is delayed, API-06 package can be built directly per TESTING.md via Dockerfile.monorepo's server-package target. No replacement for native CI claimed.
API-08 build contingency (same journey): to keep it independent of GitHub access, use a git archive of the Docker builder inputs, run the Dockerfile monorepo build commands in order in private scratch on Linux x64 (pnpm pinned, no global installs) if no image digests yet. No change to system level. Repeatability: compare both the provided file and starter hashes and run old and new via packaged WSL launcher. Never expose the test feed off loopback.

### Group Evaluation
|Group|Files checked|Decision and comparison|
|---|---|---|
|build-release|86 catalog paths, including starter, packaging, distribution scripts, WSL checks, test_server_package_release.py|Still one feature, agree IR. Tests of what a build produces, how it is checked, installed and launched. No remote node UI policy in the changed file.|
|desktop-shell|66 catalog paths; WindowsServerConnections, WindowsServerManagerShutdown and WindowsSetup changed|Still one feature, agree IR. Shell-owned process lifecycle, window/IPC and startup status presentation, not the desktop updater. No move needed.|
API-06 test source correction: local python3 http.server defaults to HTTP/1.0 and closes after an unrestricted loopback transfer. The old starter's Node HTTP parser asserted on socket end while paused. Use a keep-alive HTTP/1.1 server with bounded bandwidth like an actual package download. No change to product, level, verification, timeouts or package. HTTP/1.0 at loopback speed is not the GitHub release source.

## Round 2 — SR-005 / DEC-007
Only API-02 reopens. User authorized Delivery to run Server Docker Release build_only=true on the ticket branch before merge. API/E2E does not use a GitHub login. No accepted gap. Same authority, criteria, plan and classification. DEL-commit-id-map.txt: identical trees; 56cca38a18 → 664e8cd4b2 to trial 1ceb0ee68f differs only in this ticket. Reuse 01 and 03–10; no unresolved failure.
Check the returned job excerpts against the workflow and checkedOn; require the correct digests, native runners, level checks, two health observations before signing, disk and no publication. Build-only does not upload package descriptions. Inspect both by digest in a disposable test-engine-host VM, extracting the level and package by docker cp and running the same archive and description commands in Linux. Compare the resulting SHA-256 and size with the run's logs, plus systemLevel, architecture and metadata equivalence. No sign, publish, credentials, mounts, real node or ports in this reproduction. Remove resources after comparison. Same case and reality check (no user sequence).
