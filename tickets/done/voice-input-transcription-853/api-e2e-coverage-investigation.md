# API/E2E Coverage Investigation — autobyteus-853

## Independent Group Pick

Round 1, W 8d1da83dc6 vs cf9c0e4b0f. Read the requirements, affected design paths, diff and TEST-CATALOG.md before reading the implementation plan.

- extensions (new providers and readiness, status polling, settings, service and real-release contract); settings (placement, card, Remove, locales); computers and desktop-shell (embedded node identity, isolated renderer); web-shell and build-release (locale and boundary guards).
- node-access, remote-access and phone (N-1/N-2, authorization, remote credentials, real phone), android-app (one emulator), ios-app (no code or release; shared contract and privacy consumer), composer (draft/errors), projects, streaming, orgs and memory (dictation mocks/callers and probes).
- migrations: C-7 in extension only; users of the old settings and catalog, not a node data migration. Rule 3 searches across groups for old assumptions. Rule 6 storage stays in the extension folder, no change to workspace file, history or project storage. No shared GraphQL, runtime registration (agent runtimes), startup, model-provider or tool changes. Others always. X and R have their own tests outside W's catalog.

## Environment decision needed (round 1)
API-10 container / API-11 Windows: Not Tested. Available host is Darwin arm64. Docker Desktop is the founder's existing VM; no separate Linux Docker host, VM or Windows environment configured. Do not query or change the founder's daemon or containers without explicit approval. IMP-02 archives are not OS runs. Ask for safe isolated setup or accepted evidence; independent Mac checks continue.

## Meta and authority
Round 1, baseline trigger CRR-001 implementation Pass; no prior API/DR. Current: this file, execution report, append-only progress, api-e2e-revision-record.md at result. Large / High. Ticket-local requirements-doc.md, investigation-notes.md, solution-revision-record.md SR-006, design-spec.md, data-contract.md C-1..7 (contract-validation prototypes not implementation), product-design-request.md superseded by approved product design voice-input-providers-853/ui-ux-spec.md revision 3; design-review-report.md + architecture-review-revision-record.md ARCH-REV-004; implementation-handoff.md + implementation-revision-record.md IR-001; code-review-report.md + code-review-revision-record.md CRR-001. No known unresolved upstream gap.

## Changed behavior, supported scenarios and proof
| UC | Status | Real trigger and proof beyond component tests |
|---|---|---|
|001|New|Every-node Install without model, linux-arm64 Other server only, real reason and readiness|
|002|Changed|Phone N-1/2, language, remote returned draft, 16k and failure|
|003|Changed|Built-in choice, verified download, launch and dictate; no auto-download|
|004|New|Sharing on and off, use from a second node and locally|
|005|Changed|Status freshness, timeout, provider down and restored; also a stale client recording after rotation (UC-013): standard 401 must yield key refused, not unreachable, including longer WAV while server decides from headers|
|006|Changed|C-7 Migration Required (design Migration Plan, IR transition): copied test install, zh, preserve on/off, model and venv, update failure and retry, old package still usable, no request-time fallback|
|007|Passing through|Desktop own node selection, microphone Test|
|008|Passing through|848 authorization, speech, draft|
|009|Changed|Owner actions persist settings, other origin clears key|
|010|New|C-3 real multipart, limits, QR timing, privacy|
|011|Passing through|beta.3 sees signed update but continues dictating|
|012|New|Independent local open-source endpoint; no paid services|
|013|New|New key invalidates old, same port|
|014|Changed|Two windows, one microphone panel, settings on both|
|015|Passing through|Idle unload without losing listener, reload|
No unsupported concurrent workflows. AC-016: architecture review; AC-017: delivery dependency, not publication here.

## Project discovery, inventory and union
W = assigned workspace root; X = sibling ending -extensions; R = sibling ending -runtime. W AGENTS.md, TESTING.md, TEST-CATALOG.md, package scripts, R DESIGN/TESTING.md, X DESIGN/README/package and release-extension workflow. X has no guideline; create X/TESTING.md. X/R: N/A — no test catalog. W no fresh build inputs; R runtime/scripts/tests fresh clone IMP-02; X package files, tests require clean checkout pack. No vault or provider secrets. env -i, scratch home, single job per Mac under W load limits; no user app/data. Synthetic speech and disposable test keys only.

- Both: extensions, settings, web-shell, build-release, others. Still Valid: W manager, N-1/N-2 contract and permissions, web component and store tests including new ownership, locale and guard checks. X tests/voice-input.test.mjs and pack-and-catalog cover part behavior against scripted HTTP and launcher; R tests cover protocol, guard, backend, FIFO. Real transfers, OS differences, settings polling, signed packages and data preservation need more. Other extensions Out Of Scope except pack workflow tests.
- API only: node/remote access, phone, android and iOS, desktop shell, computers, composer, projects, orgs, streaming, memory, migrations. Still Valid: unchanged 848 consumers/mocks, composer lifetime, agent and project runs, unchanged shell and native code; exercise existing phone identity and one emulator, not a new binary or changed contract. C-7 is extension data only. No added shared store/bridge/API. No implementation-only omissions.
- Needs Update (not run stale): autobyteus-server-ts/tests/real-release/voice-input-extension.real-release.test.ts assumes Ready immediately on install and prints transcript. autobyteus-web/tests/e2e/extensions/extensions-page-probe.mjs assumes 0.3.2, folder and automatic preparation, 1.0.1/2 updates and runtime pin fault. Replace those assertions by explicit choice/ready, real settings and 2.x update and failure (C-4–7, UI rev 3). No removals. Keep released 1.0.0 only for migration. Add durable regression where a real gap is confirmed.

## Planned cases, environments and cleanup
| ID | Criteria | Kind and steps |
|---|---|---|
|API-01|AC-001–014 components,016,018–019|Reused IMP-01..08 incl guards and verified idle memory reload. No code change since IR; IMP-04 unaffected by reflected-key-only delta. Check evidence not summaries.|
|API-02|AC-001/011/014|Existing Test: clean X npm test then pack like release, no signing/publication|
|API-03|AC-002/005–011, QR-002/003|Temporary probe: two independent X instances, real R MLX listening, test LAN self-address, rotate and retry, compare returned cause with metadata and state. Cross-repo, machine/model specific.|
|API-04|AC-001–005/008–013|Durable W opt-in real-release gate update, test-signed loopback catalog, synthetic identities, verified package; check phone restrictions, availability, error, status. Existing 848 suites.|
|API-05|AC-012/014 QR-004|Journey: signed upgrade and failure, 1.0.0 prepared APFS test copy; verify history, logs, network and stamp. No catalog edits.|
|API-06|AC-002/005/018|Durable page probe update then isolated desktop own/remote shells: W TESTING isolated-app; real node, sandbox, fake microphone, DOM and log checks, close only owned instance|
|API-07|AC-003/013|Journey: one private Android emulator with test-target synthetic PCM only, paired isolated node, inspect draft, destroy private state|
|API-08|AC-015|Temporary probe: local third-party server, test model, private temp install|
|API-09|AC-004/008/009, QR-001|Temporary probe: 10/60/600s, 16/48k, multipart, metadata, overhead and artifacts (machine specific)|
|API-10|AC-001–004/006–009/011, ASM-001..3|Journey: DEC-013 Ubuntu x64 disposable runner, prepare, image venv, Docker to real server via gateway and interface, disk. Exact Mac path awaits founder; never use his Docker without approval.|
|API-11|AC-011/012|Journey: DEC-013 Windows disposable runner; adapt Unix-only skip fixture to Windows venv/process evidence, exercise real guard, taskkill, prepare and transcription. ACL accepted residual.|
|API-12|All changes|Existing Test: changed typechecks, catalog, guards, ticket cycles|
DEC-013 approved runner-only throwaway push on R e2e/853-platforms, workflow limited to branch, no release, save sanitized excerpts then delete own runs and branch, verify absence. Mac fixtures in private temp dir, read only ticket probe clips/cached weights, wait for real listening/status not fixed startup delays. Stop children, close listeners, delete test homes after evidence. No unapproved environmental changes. Progress required. Proceed Yes; no prior reroute required. Product failures route for failure-origin review; deferred tests first after fix.
Created X/TESTING.md (2af1da8), derived from README, workflow and API-02. No X AGENTS.md.
API-03b (added after API-03): confirm N-1/2 and settings outcome via actual node gate and extension manager with one stale credential. Temporary diagnostic, same risk; does not replace signed update.

## Round-1 validity updates
- API-03 is a supported UC-005 case using real X & R: the recorder still has a fresh N-1 result when the owner replaces the key; first use after rotation can reach the new listener before the node's next 30s check. Actual rejected write vs read HTTP status is the gap not covered by the fully-buffering scripted endpoint. Add durable coverage at that boundary, including no duplicate POST and true unreachable.
- API-11 materially changes the lifecycle proof. Unix symlink-based guard tests do not represent Windows; use the actual launcher with its pipe held open and real libraries. Lock and taskkill passed. Trace a stall before declaring a download failure. Reconfirm after product fix without test instrumentation.
- API-05 fixture follows extensions-page-probe.mjs (one-use signed list over loopback) rather than the full Studio publisher; the goal is the real Extension Manager and installed package lifecycle, not TLS. API-10/11 runner-only evidence approved DEC-013. No release workflow, no user Docker. No role owns acceptance of the outstanding ARM host risk here.
- End on product failure, per handoff rule. First after rework: reproduce these failures on new source, then update both known stale tests before broader suites. Remaining desktop, phone, endpoint and privacy tests must exercise the corrected production path.

## Round 2 — CRR-003 targeted rerun
W 851d56fe51, R b017a89, X d143a2f + docs 2af1da8. SR-006 and DEC-013 unchanged. Only R transcription_server.py and test changed. Recheck API-11 first (DEC-013 temporary windows-latest runner, test_transcription_server.py, actual .cmd guard, listening, words, EOF during and after load; separate actual .cmd with AC-019 timer shortened for idle event), API-03 (same probe, repeated 10s, single rejected POST and true unreachable); keep API-01/02/05/09/10 evidence for unchanged UI, model, install/update, success, guard and packaging boundaries; IMP-10/11 supersede R changed transport/EOF checks. New request error assertions in API-04 supersede API-03b. After fixes proceed with stale gate rewrites, remaining cases under original IDs, one Mac heavy job at a time; no local Docker permission. No releases.

## SR-007 / 3ebd06fa68
DEC-013 approved equivalence API-05 (ARM node platform fixture), 10 (Linux private/gateway), 03/03b (Mac listener and gated credentials) plus emulator API-07. Actual Docker Desktop NAT on Apple silicon is accepted residual, not tested. No local Docker. DEC-014: add API-13 after copy review: verify description, Built-in hint and preparing text both en/zh. Previous results stand. No route changes.
CRR-004 cd8e375464 IR-003 X 58bf77b six-string delta only. Compare exact values against SR-007 design and C-4; R2 behavior probes on d143a2f remain valid, no published catalog change.

API-05b added for AC-012/014: compile v1.5.18-beta.3 server source, approved local test credentials, same test-only data on old tag and W. Exercise signed catalog → zh before and after Update with local manifest, isolated offline model, PYTHONPATH observer for Python launch kind. No tag modification or user app.

API-04 prerequisites: the live candidate uses an AUTOBYTEUS_TEST_* manifest argument scoped to the opt-in test; its node uses the existing real environment knob. Unit suite needs compiled application SDK contracts (the server build creates them), not product-code changes. API-06: desktop node URL must be the actual server port, not the Nuxt proxy: Node emits CSP script-src scoped to its exact UI URL. In a sandboxed page the old inline script did not expose this proxy mismatch, but the external settings.js does. No relaxed CSP. Confirmed direct and proxied headers by fetch. The package builder copies only server/index.mjs and UI assets; a simulated broken Update therefore needs a self-contained variant. E1 uses an enabled project-description input (Memory search mic deliberately disabled for an empty index); trigger Save with keyboard and require the setProvider response before checking presentation, not a bare click during frame resize.

## SR-008 (1d5f300b54) supersedes Docker equivalence
API-14 (AC-020, AC-001..003, ASM-001): founder explicitly authorizes one new, uniquely named ARM64 Docker Desktop node, private loopback port and isolated bind mounts, current ticket source built with project Dockerfile under a new unique tag. Never launch via Docker scripts. Snapshot ps -a, volumes, networks, images before and after; retain comparable redacted inventories (no founder names/commands). Remove only by own verified ID/tag. Temporary origin-restricted publisher and Mac Voice Input node with generated key, phone pairing and synthetic speech; verify no model, successful words, refused and stopped outcomes. No changes to existing containers/images/volumes/settings. AC-021/REQ-021 is the delivery beta gate, not a publish here.
API-07 uses production /mobile built by API-14 W 1d5f300b54 Dockerfile.monorepo, copied from owned test server package for another isolated W node. No extra mobile build needed.

## DEC-016 (42e41d2b57)
At high Mac load, keep the separate web checks narrow. API-08 on ubuntu-latest per decision, independent whisper.cpp built on runner; API-04 caller probes and API-12 server typecheck on a separate temporary workflow in W. Push only the exact 17 non-ticket files changed between W cf9c0e4b0f and 577003baa6 plus the test workflow on the base, not the ticket evidence. Each workflow is push on an exact e2e/ branch only, read-only, no publication or release workflow, no artifact uploads; preserve excerpts then delete runs and branches. One worker or probe. AC-018 stays on the Mac; observed load 16.50 and no two competing heavy runs at the peer start (13:18 CET). No exception needed.
