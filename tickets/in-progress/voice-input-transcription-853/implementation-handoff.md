# Implementation handoff — autobyteus-853

**IR-001 · 2026-12-16 · Ready for code review. Large / High, confirmed.** Voice Input 2.0.0 lets an owner choose the transcription provider on each node. A new install downloads no speech model. This is implementation evidence, not release authorization or API/E2E acceptance.

## Upstream Artifact Package

Ticket: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853/tickets/in-progress/voice-input-transcription-853`. Paths in this document are relative to that directory unless prefixed with a repository.

- Approved [requirements](requirements-doc.md), [investigation](investigation-notes.md), [solution revisions](solution-revision-record.md), [design spec](design-spec.md) at workspace `7f632f577a`, [C-1 through C-7](data-contract.md). The validation prototypes were evidence, not product code. No defect reproduction assigned.
- Independent architecture review required and passed, ARCH-REV-004 (10/10): [report](design-review-report.md), [history](architecture-review-revision-record.md). Design approval recorded 2026-12-16. No rework trigger.
- Approved UI revision 3: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/voice-input-providers-853/ui-ux-spec.md`, adjacent `visual-references/`, design `e5445b76`, approval `52545f69`. Used its runnable page for the presentation and interactions, not its simulation.

## Current Implementation Summary

Initial baseline [IR-001](implementation-revision-record.md), SR-001–006 / ARCH-REV-001–004. CRR, API-REV, DR and triggering findings: N/A. No tag, push, publication, catalog edit, deployment or base refresh.

| Repo and worktree | Branch | Review range | Responsibility |
| --- | --- | --- | --- |
| W: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853` | `codex/voice-input-transcription-853` from personal `cf9c0e4b0f` | `7f632f577a..835a3afe3a` plus this ticket's evidence commit | Web settings ownership, card, polling, locales, tests, server docs §Voice Input |
| X: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853-extensions` | `codex/voice-input-transcription-853` from main `0b81a63` | `88c44e8..d143a2f` (after the designer's DESIGN.md) | Package, provider lifecycle, settings page, tests, README. `13a43e8` plus `d143a2f` guarding against reflected credentials in replies |
| R: `/Users/normy/autobyteus_org/autobyteus-worktrees/voice-input-transcription-853-runtime` | `release/0.4` from origin/release/0.3 | `da82b0a..4c984bb` (0.3 line includes v0.3.2 and delivery docs) | Runtime `f110fd8` and clean listener exit `4c984bb`; build, tests, DESIGN, README, TESTING |

## Routing Classification

- **Task size: Large. Architectural risk: High. Confirmed** against design §Task Size And Architectural Risk. Three repos, shared network service, key custody, provider and child lifetimes, persisted update and ordered rollout all remain material.
- **Code Review** before API/E2E. Direct-route lightweight review: not applicable. No escalation trigger: no new node routes, contract fields, error codes, phone changes or dependency change. Container assumptions are for API/E2E, not presumed true.

## Reviewed Behavior Implementation Trace

“Implemented” below describes the production path, not completion of the independent acceptance checks.

| Use case | Requirement | Path and outcome |
| --- | --- | --- |
| UC-001 | REQ-001, 002, 011, 012 | X `voice-input/extension.json` every-node, contract 1, all five platforms. Empty install → page prompts for provider; linux-arm64 can choose Other server only. Settings checks the address before use. |
| UC-002 | REQ-005–010, 014, 017 | Unchanged 848 N-1/N-2 → X `status` / `actions.transcribe` → chosen server → text/noSpeech/detectedLanguage. Thrown cause goes through ACTION_FAILED; no client or permission change. Policy is a delivery dependency below. |
| UC-003 | REQ-002, 003 | X Built-in choice on four platforms → verify SHA, unpack, guarded prepare → R launcher and `serve-http`. Preparation is not ready; during loading the first dictation waits for listening per C-4. |
| UC-004 | REQ-004, 009, 011, 012 | X `setSharing` changes the listener and persists the assigned port and random key together. R defaults to loopback, checks every shared request including loopback and emits only remote request metadata. Off forgets port/key. |
| UC-005 | REQ-005, 007, 018 | X `current/check/answer` shares a stale refresh (>30 s); 3 s probe, recheck on connection/auth failure. C-4 drives both views. One unexpected-exit restart in 10 min, then explicit retry. No provider fallback. |
| UC-006 | REQ-013 | X `install` only at extension Update → C-7 below. Enabled flag still belongs to the host. Existing 1.0.0 does not change just by updating AutoByteus. |
| UC-007 | REQ-014 | Preserved. W `computerDictationHome` uses the embedded entry for recording regardless of which node's window is open. Choice and capture unchanged. |
| UC-008 | REQ-014 | Preserved. Phone still records to the open node and uses the same actions, bridge and draft logic. No phone build. |
| UC-009 | REQ-002, 005, 008, 011, 012, 018 | X owner-only C-5 page/actions → serialized settings writes, language auto/en/zh, same-origin key retention only. Unready choice stays saved; status and retry reflect its state. |
| UC-010 | REQ-006–010, 015 | X `monoWav/send` turn mono PCM16 into 16 kHz WAV, limit size before upload, send multipart with optional model/language/key, map errors. R HTTP → service → backend. Provider-specific settings stay out of clients. |
| UC-011 | REQ-016 | Preserved contract 1, no catalog or reader changes. X packing test uses a temporary catalog only; earlier real node validation pending. |
| UC-012 | REQ-002, 007, 009–012 | Other server uses the same contract; models 404 is reachable, unknown model reports at dictation. Destination, disclosure and status in the page. No named service adapter. |
| UC-013 | REQ-004, 011 | X `newApiKey` replaces key, retains port, restarts server; only explicit owner reveal returns the key. IMP-03 verifies old key refused. |
| UC-014 | REQ-019 | W `voiceInputStore.dictatesOn` gates `VoiceMicrophonePanel` via `ExtensionsManager`. Other-node note, off vs not-ready Test, `ExtensionCard.statusInPage`, 4 s open-page refresh (1 s busy), en/zh-CN. |
| UC-015 | REQ-020 | R `TranscriptionService` schedules release 30 minutes after last work, keeps listener, warms again on demand. MLX memory and reload verified with an injected timer. |

Within Scope Guardrail: **yes**. Delivery coordinates REQ-017 with 852/851; not included prematurely. No changes to other extensions. X `tests/pack-and-catalog.test.mjs` needed its stale **fixture** version and offering assertions changed to exercise C-6.

## Key Files and Ownership

- X `voice-input/server/index.mjs` sections: Settings, Server files, Server process, Transcription client, Provider, Carry-over, contract. The provider owns a work signal for check/prepare/start and separately a listening handle. Stop aborts work, stops the handle and drains writes; prepare escalates after 2 s, listener after 4 s. The same Built-in choice is inert during prepare/start/listening. Late results do not own status. A switch stops old work before checking the next provider. A disclosure action is separate from the page view.
- X `voice-input/ui/index.html` and `ui/settings.js`: layout/style vs classic script allowed inside the sandbox. Parent-only responses, action and refresh ordering, dirty form preservation, localized status by reason, confirmations, key masking, keyboard and focus.
- R `runtime/voice_input_worker.py` CLI, `speech_backends.py` shared speech behavior, `transcription_server.py` transport, `transcription_service.py` model and FIFO (one active plus four waiting), `prepare_guard.py` exclusive lock, bootstrap and parent pipe. Launchers and `scripts/build-runtime.sh` ship these modules. Windows retries nonblocking locking; guarded preparation runs pip after acquiring the lock. Parent EOF now unwinds the listening loop normally: the earlier abrupt exit gave a resource-tracker warning in the real MLX check.
- W paths under `autobyteus-web/{components/settings,stores,localization/messages}` as above; `autobyteus-server-ts/docs/modules/extensions.md` describes the change. The node only sees the existing extension contract.

## Task Design Health Assessment Implementation Check

Larger Requirement. No design issue found in the node; file placement/responsibility drift in the runtime. **Refactor Needed Now** only there: extracted backends, shared PCM support, separate HTTP and service logic. Matched the reviewed assessment: yes. No Design Impact. Older file-based invocation remains a supported production path, not the new extension's transport.

## Legacy / Compatibility Removal Check

- No compatibility wrappers, dual readers or old provider behavior. Removed the extension's old worker/temp-file transport and install-time download and the superseded page. Removed dead code in touched paths. No dead code follow-ups. Shared types remain tight: separate provider shapes and separate secret read; no node DTO expansion.
- Reapplied the shared design guidance. No new deviation. Existing approved Principle 15 exception: X requires one self-contained server module, so responsibilities stay in ordered sections. Assessed >220-line deltas: X server exactly 500 nonempty lines; split the UI (189 HTML / 433 JS), split R transport and backend modules. No changed implementation source grew beyond 500. Test files separate.
- Nonurgent [FU-004](follow-ups.md) records the existing singular device-count copy observed in preview, outside the approved text changes.

## Persisted Data Transition Check

**Migration Required** (design §Migration Plan, C-7). Historical detection only in X `install`: installation present and settings missing or without `provider`. Check the 0.4.0 bundle hash, replace files by rename (imports before worker before launcher), preserve `.venv`, stamp and model, atomically publish installation, clear old temp/downloads, write settings with language and Built-in/unshared **last**. Until that marker a retry can repeat the steps; the previous package still has the additive `serve` command. No ordinary old-shape fallback. IMP-01 requirements comparison, IMP-03 scripted failure/retry and IMP-04 prepared-folder check. No deviation. A real package swap and failure recovery are still AC-012.

## Environment, Assumptions and Risks

- Isolated macOS arm64, Node 22.23.1, pnpm 10.28.2, Python 3.9.6 / 3.11.15 / 3.14.2. One heavy run at a time. Test processes use `env -i` allowlists in the logs. Synthesized test assets only; no owner installations, Docker VM, real credentials or paid service. The supplied `voice-input-transcription-853-probe` model, venv and wheel cache were used for offline checks.
- Frozen offline workspace install completed. Warnings included unbuilt unrelated app-devkit CLI bins, ignored @google/genai build, Nuxt duplicate imports and test DOM quirks. No new production or baseline type errors. No workspace dependency or build-boundary change.
- Plain HTTP is private-network only, not encrypted. DNS private-range validation is at save time; no redirects on transcription/probe. POSIX settings writes use 0600; Windows depends on AppData permissions. Older clients keep older copy. No external provider exercised.
- ASM-001 (test container reaches Mac), ASM-002 (linux-x64 Python) and ASM-003 (faster-whisper size estimate) remain open. The first two failing require design review, not a local fallback. Real Windows process-tree/lock behavior and non-MLX memory release remain unproven here.

## Test Impact Plan

Before source edits (2026-12-16). TESTING.md, TEST-CATALOG.md (cross-feature rules 3 and 6: extension state, not run data or agent runtime readiness). `pnpm test-catalog:files extensions settings web-shell build-release others`. No shared API, test bootstrap or host runtime change.

- **extensions**: Needs Update ExtensionsManager.spec.ts, ExtensionCard.spec.ts, extensionsStore.spec.ts for panel ownership, statusInPage, open-page poll and 1 s busy case. Add coverage of dictatesOn to voiceInputStore and phoneDictation where needed. Still Valid: composer lifetimes, recording, 848 routes, manager, action client, integrations and non-voice cards (no contract changes); inspect existing page probe assertions, execution downstream.
- **settings** (section routing), **web-shell** (locales), **build-release** (literal audit), **others** (always; guards, font audit, licensing, hygiene, catalog, ticket cycles): Still Valid. No route, label key removal or style system change. Typecheck both packages on clean install.
- Searched tests and gated fixtures for VoiceMicrophonePanel, ExtensionsManager, ExtensionCard, extensionsStore, computerDictationHome, voiceElsewhere, firstNote, voiceInput.status.slow and voiceInputStore. Other hits Still Valid: agent input, org, project, memory, voice status, settings nodes, desktop setup, computers, shared folder and contention/lifetime fixtures consume existing store members, not the new getter or card rule. Other groups unaffected: no composer, phone, routing, saved run, agent runtime, collaboration or platform build changes. C-7 has no workspace reader.
- **Runtime** (no catalog): Needs Update worker stand-ins and bundle file checks; Still Valid manifest, stdout/start failures, stdin, no-speech and file path protocol. Add HTTP/multipart/key/limits/metadata/start/stop, service serialization/busy/injected idle timer, lock contention/holder death/stdin guard checks. Run clean Python interpreter matrix, Node packaging and local synthesized model check. No launcher requirement changes.
- **Extensions repo** (no catalog or TESTING.md; README, package scripts): Replace worker/install-on-download assumptions in voice-input.test.mjs with C-1..7 on scripted program and endpoint; retain SHA, language and loading coverage. Add carry-over, bounded check, stale work, stop, restart, sharing and privacy. Still Valid other extension suites. Check packing against current package only, never modify the catalog. Interact with sandbox page using synthetic bridge data, desktop and narrow in both languages.
- Pack assertion search before edits: **Needs Update** tests/pack-and-catalog.test.mjs explicitly asserts desktop-node and 1.0.0, now every-node and 2.0.0. Its catalog is a temporary fixture.
- Probe search: **Needs Update/Replace by API/E2E** extensions-page-probe.mjs assumes automatic preparation, #folder and update to 1.0.1. Keep released 1.0.0 coverage for carry-over; 2.0.0 requires choice and new C-5 view. No executable journey edits by implementation.

**Final selections.** The new dictatesOn assertions live with the existing desk/phone home selection in phoneDictation.spec.ts; voiceInputStore.spec.ts remains valid unchanged. The component/store additions cover AC-018, preserving AC-013. Runtime and extensions: N/A — no test catalog; selected IMP-01–04 per the plan above. Workspace: IMP-05–08. The opt-in server `tests/real-release/voice-input-extension.real-release.test.ts` still describes the published 1.0.0 (Ready on install); it is not acceptance for 2.0.0. API/E2E should account for that distinction in its new package fixture and executable coverage.

## Checks Run

2026-12-16. Paths below under [evidence/](evidence/); command details in each header. These are implementation checks. W/X/R as above; where a test preceded the commit, the listed commit contains the exact tested source.

| Check | Command or steps | Commit | Environment | Code exercised | Behavior | Result | Evidence | Look for |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| IMP-01 | Compare requirements to v0.3.2; `-B -m unittest discover -s tests -v` ×3, `node --test tests/*.test.mjs`, extracted server, synthetic speech, stdin EOF, triggered idle + reload | R 4c984bb | Mac, Python matrix, real MLX with no ffmpeg on PATH | Runtime CLI, HTTP, limits, FIFO, lock/EOF, backends, packaging | AC-004, 007–009, 011–013, 019 components | Pass | [runtime](evidence/IMP-01-runtime.log) | 23/23 each, 2/2; en/zh 200; “exit on EOF: 0”; active bytes 483971822 → 67150; reload 57 chars |
| IMP-02 | Clean no-local clone, Python discovery, Node packaging, build all four target bundles + generate manifest with version 0.4.0. Fresh offline guarded prepare under a held lock using cached wheels and test model | R 4c984bb | Mac, Python 3.11 | Release inputs, launcher, real pip/venv | AC-011, 012; C-2b | Pass | [fresh-build](evidence/IMP-02-fresh-build.log) | Four complete archive lists; “exclusive lock held during venv creation”; “prepare rc: 0”; imports; 1.3G + 459M |
| IMP-03 | `node --test --test-concurrency=1 tests/voice-input.test.mjs tests/pack-and-catalog.test.mjs` | X d143a2f | Mac, Node 22 | Real part and packer, scripted child and loopback endpoint | C-1–7; UC-001–006, 009–013 | Pass | [extension](evidence/IMP-03-extension.log) | 19 passed, no skips; cases 11–19 cover crash/retry, cancellation (<4.5 s), carry-over, refresh, reflected key, port and stale start |
| IMP-04 | Synthetic 1.0.0 inventory on APFS copy, loopback manifest → X install/start/first dictation, language switch, second dictation, stop | X 13a43e8 + R 4c984bb | Mac, real offline MLX | Overlay, built-in unshared path and C-4 loading | AC-008, 011, 012 components | Pass | [carry-over](evidence/IMP-04-carry-over.log) | 16k Chinese 15 and 48k English 57 chars; stamp kept; only manifest + bundle; “stop ms 107” |
| IMP-05 | `pnpm install --frozen-lockfile --offline`, `pnpm -C autobyteus-server-ts typecheck`, `pnpm -C autobyteus-web typecheck` | W 835a3afe3a | Mac, pnpm 10 | Both production trees + baseline | REQ-014, 019 | Pass | [typechecks](evidence/IMP-05-typechecks.log) | 0 production errors; test errors at baseline (server 848 / web 85), two PASS lines |
| IMP-06 | `pnpm -C autobyteus-web test:nuxt` eight files listed in log, `--run --maxWorkers=1` | W 835a3afe3a | Mac, Nuxt/Vitest | Manager, card, dialogs, extension/voice stores, phone and composer lifetime, font audit | AC-013, 018 | Pass | [web](evidence/IMP-06-web.log) | 8 files / 111 passed |
| IMP-07 | Isolated compiled SFC and sandbox preview; interact and inspect | W 835a3afe3a + X 13a43e8 | Mac, Chrome, 1280×1000 and 390×1080 | Manager, card, panel, iframe, bridge, page and locales | UI revision 3; AC-002, 007, 018 settings | Pass | [preview](evidence/IMP-07-preview.log) and five captures below | Width pairs equal; Ready / 就绪, disabled Test, no remote panel, no page errors |
| IMP-08 | Two boundary guards, literal audit, licensing, artifact hygiene, `pnpm check:test-catalog`, `pnpm check:module-cycles --ticket` | W 835a3afe3a | Mac | Web, repo and committed ticket dependency graph | REQ-014, 019; structural | Pass | [guards](evidence/IMP-08-guards.log) | Seven rc=0; 3654 tests in 65 groups; “new reciprocal folder pairs: 0”, “review: no finding” |

- No merge of the base. Ticket cycles compare the actual merge-base `cf9c0e4b0f` with `835a3afe3a`, not a post-integration result. Delivery needs the integrated check.
- R 4c984bb supersedes the earlier listener exit check. X d143a2f only tightens **key-present** response validation; reran IMP-03 including the pack test and reflected-key cases. IMP-04 is unshared, without a key, and IMP-07 uses no server part; both still hold. No other implementation changes since these checks.
- Not run: GitHub build-only workflow (no remote push); non-host target executions, real faster-whisper, network model download, whole workspace/other extension suites, real desktop/mobile sessions, full wall-clock idle and acceptance integrations. Local packaging does not replace runner verification. R TESTING's old Electron caller describes an earlier owner; here the live caller was X, not Electron. The workspace desktop build inputs were not changed.

## Frontend Rendered-Result Check

Compared the approved runnable page and revision 3 references, including VIS-026/027, with the actual X page inside W's own ExtensionsManager, ExtensionCard, VoiceMicrophonePanel, ExtensionPageFrame and bridge. Used a temporary Playwright Chrome preview per the browser/desktop distinction in TESTING: compiled Vue + Tailwind, sandbox and local script CSP, intercepted assets, synthetic stores/actions and device. No desktop claim.

- At desktop width inspected the [Built-in offer](evidence/IMP-07-ui-offer.png), [progress](evidence/IMP-07-ui-progress.png) and [other node without a build](evidence/IMP-07-ui-remote.png). Dropdown alone sends no change, explicit action starts preparation, status line hides when open, Test is disabled with the right reason, and the other node has no microphone controls. The other-node note was checked in the DOM outside the cropped card.
- Narrow [sharing](evidence/IMP-07-ui-sharing.png) and [Chinese endpoint](evidence/IMP-07-ui-endpoint-zh.png): compared hierarchy, labels, spacing, wrapping, masked keys, action visibility and responsive fit. Host preview padding differs from the reference shell; form scroll/client widths matched at 296 and 640 px.
- Interacted with reveal, Escape/focus, New key and off confirmations, invalid HTTP, keyboard save, changed origin clearing a saved key, remove/undo, language, switching providers and polling while editing. Implemented dirty-form protection, disabled/busy controls, focus restoration, masking and local validation. No outstanding visual defect found within scope. The pre-existing one-device plural is FU-004. Did not exercise every reference, actual system clipboard, real permission prompts or a full Electron window.

## Downstream Coverage Hints / API and E2E Still Required

1. Independently validate AC-001–015, 018–019 and QR-001–004 per requirements. Use temporary signed catalog fixtures and `AUTOBYTEUS_VOICE_INPUT_MANIFEST_URL` for the unreleased archives, not the live catalog. Real 1.0.0 on the new host before Update; successful and failed Update with the test copy, on/off, no pip or model download. Test lifecycle interruption and the guard across node death.
2. Container→Mac, linux-x64 Python, faster-whisper size and OS behavior, external local standard server, key rotation/revocation, permissions, metadata only, unavailable/restore, 10 s / 60 s / 10 min transfer + overhead at 16/48 kHz, actual idle/reload. Exercise N-1/N-2 with a test phone credential, one emulator and the real desktop rule. Use only synthetic speech and isolated data, never the founder's nodes, Docker VM or phones. All servers under allowlisted `env -i`; no secrets from environment files. No paid endpoints.
3. AC-016: design-reviewed extensibility. AC-017: delivery must coordinate policy with 852 and iOS 851. No release authorized. When authorized separately: runtime v0.4.0 (build-only CI before tag), Voice Input package 2.0.0, AutoByteus web change plus published privacy policy, **catalog last**. Keep runtime requirements fixed; see FU-002 before any future change.
