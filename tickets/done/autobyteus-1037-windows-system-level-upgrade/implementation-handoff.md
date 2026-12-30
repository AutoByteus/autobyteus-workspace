# Implementation Handoff — autobyteus-1037

## Upstream Artifact Package

- [Requirements](requirements-doc.md) approved through SR-004 (af978f6bad); [investigation](investigation-notes.md), [solution history](solution-revision-record.md), [design](design-spec.md) SR-003. No additional behavior supplement. The [prototype](evidence/check-oldest-node-prototype.sh) was the initial reproduction.
- High risk selected [independent architecture review](design-review-report.md); [ARCH-REV-002](architecture-review-revision-record.md) passed after AR-001–003. Applied AR-004 to RELEASE.md. No rework trigger.
- **Delivery amendment SR-004 / DEC-006:** after validation and merge to personal, deliver **one new beta**, no stable release or deployment. Until that beta exists, no update, repair, reinstall or level override on the user's own Windows Linux and no changes to `D:\AutoByteus`. AC-003 uses a separate test Linux; AC-011 is the published beta's ordinary update on the user's PC, not an earlier test. Tell the user first if a window restart is needed. Carry this through review, API/E2E and delivery.

## Current Implementation Summary

Initial [IR-001](implementation-revision-record.md); SR-001–004, ARCH-REV-001–002. CRR / API-REV / DR and triggering findings: N/A. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1037-windows-system-level-upgrade`, branch `codex/autobyteus-1037-windows-system-level-upgrade`, base origin/personal e34ade4fb5. Code and tests: 93533162a5, 427814dc9b (fixture), 1f52b8ebc5; docs 75fb95f12e. The later SR-004 commit changes only ticket documents.

A new server package now declares the minimum system level, **3**, not the image's **4**. Each native package job checks the extracted folder on the pinned original level 3 image before signing. Windows keeps the starter's failure code and log but explains a too-old image in the user's language. Existing Linuxes stay in place.

## Routing Classification

- **Medium / High, confirmed** (design §Task Size And Architectural Risk). Bounded edits to existing build and app paths, but what a signed package claims affects every installed level 3 node and the release process. The added operational scope does not change the software.
- Selected route: Code Review. Direct-route self-review: not applicable. No design escalation: the same package that was refused started on 1.5.16 without changing the image, starter or layer.

## Reviewed Behavior Implementation Trace

| UC | Approval and production path | Result / limits |
| --- | --- | --- |
| UC-001 | REQ-001/002: image build → describe-server-package package-json → C3 signed description → installed starter's checkFit on the normal Windows afterHealth request | Both files say 3 in fixture; real old starter accepts the re-described arm64 package. Signed update and restart still to prove. |
| UC-002 | REQ-003: startup, migrations and AgentRuntimeNodeInstalls reconciliation after the switch | No changes to data, image, sign-ins, Grok channels or runtime selection. Real data preservation and npm Grok transition require AC-003/004. |
| UC-003 | REQ-004: WindowsServerManager.afterHealth → update-failed → ServerStatusManager ready → serverStore.updateFailure → WindowsSetup.updateReason | Immediate refusal and polled outcome carry code and original message. NEEDS_NEW_IMAGE uses the approved sentence in both languages and details; log retains raw message. Continue dismisses the overlay. |
| UC-004 | REQ-001/002: same C3 and fit rule via launcher / Nodes page | No Docker user text or command changed. Real node update pending AC-002. |
| UC-005 | REQ-005–008: check-system-level → build and publish-image → publish-server-package on each native runner → check-package-on-needed-level → existing archive/sign/upload | Rejects an inadmissible minimum, wrong level, refusal, lost health or changed PID. Read-only mount, no host port, unique container with removal including anonymous volumes. Proof on both branch builds still required. |
| UC-006 | New Windows/Docker, level 4 or existing newer image | Same Dockerfile and provided level, 3 ≤ 4; same starter, setup, archive, layer, update service. |
| UC-007 | Other Windows failures | No code required; existing reason, rollback and running server retained. |
| UC-008 | REQ-009/010: release guide after validation and merge, then normal beta updater on user's PC | Delivery-owned, not performed here; see AC-010/011 below. |

Inside Scope Guardrail: Yes.

## Key Files Or Areas

- `autobyteus-server-ts/docker/system-level.json` records provided and needed levels plus the 1.5.16 multi-arch digest. `scripts/server-package/` owns writing, validation and the isolated real-package check. `.github/workflows/release-server-docker.yml` runs it between extraction by checked digest and signing, also in build-only. x64 uses ubuntu-latest; arm64 uses ubuntu-24.04-arm.
- `autobyteus-web/` changes only the diagnostic and its presentation (manager, types/serverStatus, WindowsSetup component, en and zh-CN messages) and their tests. No change to contracts C1–C4.
- Server Docker README, GLOSSARY, RELEASE (including AR-004), Windows packaging guide and design case 98. Check case number at integration.

## Important Assumptions And Known Risks

- The pinned stable image represents the minimum. The run exercises startup, not tools called later. A new hard dependency must be reviewed as such. Windows cannot yet replace the first Linux (FU-001); test overrides are not proof (FU-002).
- Availability of the pinned digest and native runners matters. The release tag may already be on Docker Hub if a package fails. That architecture gets no package and no desktop is offered the version; the independent successful architecture can still publish. Retry a failed download; for a genuine package failure fix the cause and cut the next version per release guidance and approval.
- Already published level 4 packages are not rewritten. A release carrying this fix is necessary.

## Task Design Health Assessment Implementation Check

Bug fix; Shared Structure Looseness confirmed. No refactor beyond separating the two facts. The previous writer gave the starter the wrong requirement, not a bad fit rule. IR-001 matches the reviewed assessment; no design impact. No extra owners: the writer takes only needsLevel, the pre-build check enforces the Windows limit and hash, the released starter owns fit, the window owns wording.

## Legacy / Compatibility Removal Check

No compatibility branches or retained fallback to level, no in-scope dead code left or dead code discovered elsewhere. The optional code is a real property of some failures, not a second representation of the message. General principles reapplied; no deviations. No source file taken over 500 non-empty lines; release workflow 572 → 571 (FU-003 in [follow-ups](follow-ups.md)). New check 92 non-empty lines, no implementation delta over 220. No new import edges beyond Node built-ins in the CLI; component reuses the localization and status owners.

## Persisted Data Transition Check

Not Affected (design §Persisted Data). Repository input only; C3 already stores the needed level. No migration, no historical branch, no changes to the node's rollback or existing migrations.

## Environment Or Dependency Notes

Darwin arm64; Node v22.23.1, pnpm 10.28.2, Python 3.9.6. Offline frozen install in this worktree (`pnpm install --frozen-lockfile --offline --child-concurrency=1`); Nuxt prepare, SDK types and the typechecks' own preparation. Busy shared machine: checks serialized, worker counts constrained; no whole project builds, full suites or live providers. No user app, Windows setup, nodes, volumes or credentials used.

## Test Impact Plan

Initial pick on b6591759dd, before source changes. The app asks for its own version on launch, a real refusal can arrive immediately or on the next poll (P-01); the user opens details and continues. A change to the image (884) can misstate what the next package requires. A real starter can refuse it, not boot, or be restarted by supervisord: a single health observation is insufficient (P-08: 12 s to boot). No coincident faults required.

| Group | Reason | Cross-cutting kind |
| --- | --- | --- |
| build-release | System metadata writer, level checks, signed package and workflow | 3, replaced field source |
| desktop-shell | Windows manager through status to the setup screen | 3, replaced refusal presentation |
| web-shell | English and Simplified Chinese text | 3 |
| nodes | C1 client, remote Docker refusals preserved | 3, same code on another surface |
| others | Whole-tree guards | every ticket |

Search (including gated tests): `rg -li 'check-system-level|describe-server-package|system-level.json|needsNewImage|NEEDS_NEW_IMAGE|updatefailure|update-failed|windowsServerManager|windowsSetup|release-server-docker|systemLevel|publish-server-package' -g '*test*' -g '*spec*' -g '**/tests/**' -g '!tickets/**'`; inspect matching assertions; `pnpm test-catalog:files build-release desktop-shell web-shell nodes others`. No removed identifier: replaced the package writer's read of level and the display of the Docker message, not those fields or the starter refusal. No change to runtime offers, server inputs, startup order, storage, tools, GraphQL, prompts or shared fixtures.

| Files / cases | Group | Decision | Scope / why |
| --- | --- | --- | --- |
| scripts/tests/test_server_package_release.py: DescribeServerPackageTest, CheckSystemLevelTest, PackageJobTest | build-release | Needs Update | AC-001,006–008: separate 4 and 3, publish 3, never default to 4, actionable errors, native runners |
| Same file: run the actual step with a fake Docker | build-release | Add | AC-008: order, immutable mount, exact level, starter/version/health/PID, failures and cleanup |
| Remaining signing, build, disk, digest and upload tests; test_release_channel_workflow_steps, test_server_docker_cli_latest_defaults, test_docker_build_context_sources, test_desktop_release_server_package_wait, test_server_docker_dsh_layer, test_public_docker_launcher_update | build-release | Still Valid | UC-004–006: protect existing job graph, Docker wording, variant and desktop publication |
| docker/starter/tests/* including node-starter, package-store, update-flow/status; server-package-contents | build-release | Still Valid | Unchanged C2–4 selection, description, migration and package layout |
| WindowsServerConnections, WindowsServerManagerShutdown; WindowsSetup component specs | desktop-shell | Needs Update | AC-005 real HTTP refusal and later status, raw log and localized details, Continue, UC-007 |
| WindowsServerManagerLayer/PortCheck, ServerStatusManager, serverStore, StartupDelayLifecycle, windowsSetup (main), startWindowsNode | desktop-shell | Still Valid | Setup, lifecycle and status handover unchanged |
| localization/messages and localization/runtime specs | web-shell | Still Valid | AC-005 catalog and locale constraints |
| nodeUpdateClient, NodeServerUpdate, NodeAutoUpdate, nodeServerUpdateStore, node-update-routes | nodes | Still Valid | C1 unchanged and remote Docker command still required |
| others (all) | others | Still Valid | Run local guards and units; broader integration, harnesses and probes downstream |
| Other picked files, plus adjacent matches below | various | Still Valid | No assertions on changed behavior; no new coverage needed there |

Unaffected: baseImages-only computer tests and docker-node-system-level helper callers (computers, node access, runtime installs, GitHub, credential proxy and restart): image/base unchanged; do not override levels in upgrade checks (FU-002). Other updateFailure matches concern unrelated extension, skill, runtime or agent package updates. Other builds, tools, platforms, browsers, private networking, layout, agent and server features not reached by these release and diagnostic paths. AC-002–004 and native CI proof for AC-008 require independent executable validation, not a local fixture.

### Group Evaluation
SR-004 adds delivery checks only, no software, suite or group changes. The `updates` group concerns changes to the desktop updater, not an ordinary use of it. Add `runtime-installs` as a preservation check for AC-004: nine existing unit files (install policy, node/user installs and channels) and the existing node container test are Still Valid; the latter's level override is not evidence for AC-004.

| Group | Test files before → after | Evaluation |
| --- | --- | --- |
| build-release | 86 → 86; changed scripts/tests/test_server_package_release.py | Still one feature: constructing, checking and distributing the product artifacts. The package gate belongs beside extraction/signing, not a second feature or new folder. |
| desktop-shell | 66 → 66; changed WindowsServerManagerShutdown, WindowsServerConnections and WindowsSetup | Still one feature: lifecycle and presentation of the desktop shell. The failure appears when the embedded server becomes ready, not in the app updater or on the remote Nodes page. |

Compared full lists (`pnpm test-catalog:files build-release desktop-shell web-shell nodes others`); identical membership. Selected runs below.

## Checks Run

Evidence committed in `1f0f666293`. The two untracked application SDK dist outputs created during checking were moved out of the worktree afterwards; use the standard preparatory commands before running dependent tests.

Darwin arm64 / Node 22.23.1. Exact commands, headers and excerpts in `evidence/<ID>.txt`; references to D mean the test scratch directory, E this ticket's evidence directory. Checks exercise the implementation, not API/E2E or release certification. Results retained after subsequent commits where only other concerns changed. The required post-commit secret gate and final path hygiene result accompany the handoff message.

| ID | Command / area | Commit | Behavior | Result | Evidence / look for |
| --- | --- | --- | --- | --- | --- |
| IMP-01 | Supplied prototype on pinned 1.5.16 with an unmodified released arm64 package; four regression cases against old production | b6591759dd + test-only edits | AC-001,006 | Expected failure reproduced | [Log](evidence/IMP-01.txt) `needsNewImage`, `3 != 4`, four red cases |
| IMP-02 | check-system-level; Python unittest release scripts and workflow, build context, wait, CLI defaults, dsh, launcher update | 93533162a5 | AC-001,006–008, UC-004–006 | 94 passed, 6 fixture failures fixed below | [Log](evidence/IMP-02.txt) `Image provides level 4; server package needs level 3.` All six hit fake docker create (exit 2) before extraction. |
| IMP-02b | Rerun those six PackageJobTest cases only | 427814dc9b | AC-008 | Pass, 6/6; 100 total across both | [Log](evidence/IMP-02b.txt) fake handles create again. Actual workflow step + Node, fake daemon and clock: healthy, wrong image/version, mismatched package, refusal, failed pull, timeout, lost health, changed PID, cleanup. |
| IMP-03 | Regenerate server-package.json from the same scratch folder; run prototype then new CLI under Docker 29.0.1 | 93533162a5 | AC-001,008 local proof only | Pass | [Log](evidence/IMP-03.txt) only 4 → 3, 10 s to health, `pid 134` twice, container and volume inventories unchanged. No level mount. Released 1.5.21-beta.9 payload, not a branch build. |
| IMP-04 | nuxt prepare, test:electron focused manager / C1 / startup | 1f52b8ebc5 | AC-005, UC-006–007 | Pass | [Log](evidence/IMP-04.txt) 91/91; both refusal timings, raw log and real loopback transport |
| IMP-05 | SDK types, test:nuxt focused Windows, serverStore, locales, Nodes | 1f52b8ebc5 | AC-005, UC-004/007 | Pass | [Log](evidence/IMP-05.txt) 86/86, including original Docker behavior for remote nodes |
| IMP-06 | Chrome component preview and interaction (below) | 1f52b8ebc5 | AC-005 | Pass | [DOM / interaction](evidence/IMP-06.txt), [English](evidence/IMP-06-en.png), [Chinese](evidence/IMP-06-zh-CN.png) |
| IMP-07 | actionlint (workflow syntax, no shellcheck), catalog, licensing, artifact hygiene, web/localization boundary and literal guards | 75fb95f12e | AC-005,008, project gates | Pass | [Log](evidence/IMP-07.txt) 3792 tests in 81 groups, zero unresolved findings |
| IMP-08 | node --test serial: starter, module cycles and catalog tests | 75fb95f12e | UC-001,004–007, others | Pass | [Log](evidence/IMP-08.txt) 171 passed; starter fixtures, not a deployed update |
| IMP-09 | pnpm check:module-cycles --ticket | af978f6bad | module boundaries | Pass | [Log](evidence/IMP-09.txt) target origin/personal and base e34ade4fb5, no new pairs, no warnings. Ticket evidence only. |
| IMP-10 | core unit + Nuxt others | af978f6bad | others | Pass | [Log](evidence/IMP-10.txt) 4 core, 18 web |
| IMP-11 | pnpm -C autobyteus-server-ts typecheck | af978f6bad | server type gate | Pass | [Log](evidence/IMP-11.txt) 0 production; test baseline 711 |
| IMP-12 | pnpm -C autobyteus-web typecheck | af978f6bad | renderer and Electron type gate | Pass | [Log](evidence/IMP-12.txt) 0 production; test baseline 84 |
| IMP-13 | Server Vitest: package contents, node update, agent runtime installs, others unit/architecture | af978f6bad | UC-001/002/004–007 and guards | Pass | [Log](evidence/IMP-13.txt) 48 files, 319 passed |
| IMP-14 | Manual doc review, diff check, compare frozen paths and level inputs, scan four docs | af978f6bad | AC-009 / UC-005–006 | Pass | [Log](evidence/IMP-14.txt) provided 4 and hash unchanged; all four name needsLevel |

- Base merged this round: **No**. af978f6bad is an additive ticket-only commit; it changes no behavior exercised by these results. No product merge, push or release by Implementation.
- No full build or API/E2E sign-off. Gates used their project baselines, not a claim that every existing test file type-checks cleanly. The lightweight component preview does not exercise a packaged Windows app.

## Frontend Rendered-Result Check

REQ-004 / AC-005, exact strings from requirements; no separate design supplement. Reviewed app.vue → ServerLoading → WindowsSetup and the adjacent first-start and generic failure states. Kept the shared localization, typography, alert, details pane, focus style, buttons and visibility rules.

IMP-06 used a narrow headless Chrome 159 fixture (TESTING.md browser fixture pattern, not a whole-app probe). Compiled this worktree's WindowsSetup SFC with Vue, app.vue Tailwind styles, real Pinia status store, router and catalogs. Supplied the Electron ready state, no-op shared folder load and an in-memory clipboard; no backend. Interacted in English at 940×610 and Chinese at 540×480. Checked updating → refusal, both versions, keyboard Show details, copied text, Hide details and keyboard Continue; overlay gone with status running. Also checked an unrelated disk failure and its details. Screenshots show legible, centered content and distinct actions with no clipped text, and the same localized reason rather than Docker instructions in the details. No visual defects found, no layout change needed. Native fonts, WSL and the actual post-Continue window remain outside the preview.

## Downstream Coverage Hints And Required Executable Validation

- **Code review**: C3, exactly the extracted package, native matrix and pre-sign order, container and timeout cleanup, both Windows response paths, localized visible and copied reason, AR-004 and docs. Review the real-arm64 evidence without treating it as x64 or the branch package.
- **API/E2E before merge**: use the catalog's independent pick. Remaining `others`: server integration, native-input-history and conversation-order harnesses and native-video-node probe. Fresh-start build and the ticket branch's Server Docker Release `build_only=true` (TESTING / RELEASE; DESIGN rule 12): both native legs, 4 in image and 3 inside package + description, logs before signing (AC-001/008), actual good/refused/broken cases. No publishing dispatch or release tag. Follow the project guide for any other applicable build-only gates.
- **AC-002–004**: signed newer package from this branch via test key/source, unchanged old starter/level and persistent data, health and restart; negative version needing 4; Windows from a released level 3 archive in a separately named test Linux and directory; Grok npm copy to usable image and reconciled copy without loss of home/sign-ins. No overrides of the level, no user's nodes or files. Exercise packaged Windows behavior in isolation where feasible.
- **Delivery after validation and merge**: SR-004 DEC-006 / UC-008 / REQ-009–010 / AC-010–011. Follow RELEASE.md for exactly one new beta. Check all published artifacts and both native run checks and signed descriptions at systemLevel 3. Notes must say stuck Windows installations and Docker nodes update their server automatically again. No stable release or deployment. Preserve the user's stuck PC for the normal published beta app update, no intervention to help the server update. Check same Linux still at level 3, both app and server at beta, no failure screen, compare folder listings and agent runtime sign-in presence without exposing contents. Tell user first if a window restart is needed. A refused/failed update is a ticket failure. If already reinstalled or updated, explicitly report AC-003 substitution per AC-011.
