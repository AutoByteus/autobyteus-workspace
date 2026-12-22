# Investigation Notes

## Investigation Meta

- Package identifier: app-chat-voice-input-39 (Task autobyteus-39)
- Workspace root: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-39-app-chat-voice-input`
- Repository mode: `Git`; branch `feat/autobyteus-39-app-chat-voice-input`
- Resolved base: `origin/personal` @ `e19bc82c07`
- Finalization target: `origin/personal`, **on hold** (see the handoff)
- Bootstrap result: worktree and `pnpm install --frozen-lockfile` done; no package built
- Bootstrap blocker: none
- Current solution revision ID: SR-002
- Authorities read (2026-12-22): `references/requirements-engineering.md`, `ticket-scope.md`, `finding-the-cause.md`, `project-documents.md`, `handoff.md`, `design-principles.md`; repo `AGENTS.md`, `DESIGN.md`, `autobyteus-web/AGENTS.md`; `TESTING.md` and `RELEASE.md` (relevant parts)
- Investigation status: complete for design

## Initial Request And Clarifications

- Original request: Task autobyteus-39 (Ryan, 2026-12-22): with Voice Input enabled in the platform, offer the same in the agent chat inside applications; Lead Radar is an example, not the limit.
- Constraints: respect microphone permission, voice settings and application isolation; hold on merging; no release, SDK publication or app rollout.
- Initial ambiguity: whether installed apps already could dictate. Answer: no.

## Product And Domain Understanding

- Area: applications (host page, iframe contract, frontend SDK chat panel) and Voice Input (renderer voice store).
- Terms: *dictation* (speech to text into a draft), *kept page* (an entered app's page stays mounted while hidden), *binding* (an app's agent run; one per Lead Radar search).

## Source Log

| Date | Type | Source | Relevant Finding |
| --- | --- | --- | --- |
| 2026-12-22 | Code | `autobyteus-web/stores/voiceInputStore.ts`, `types/voiceInput.ts` | One voice store per window. It takes a target `{key, isCurrent, appendTranscript}`, appends only if current, one dictation at a time, shows failures as toasts |
| 2026-12-22 | Code | `stores/voiceInput/computerDictationHome.ts`, `phoneDictationHome.ts` | Home chosen once: this computer's microphone and embedded node, or the phone app's microphone and the open node. The phone app gives its recorder to the main frame only |
| 2026-12-22 | Code | `components/voiceInput/VoiceInputButton.vue`, `components/agentInput/VoiceInputStatusRow.vue`, `utils/voiceInputCapture.ts` | Button rules and names, status words, slow note after 2 s, how words join a draft |
| 2026-12-22 | Code | `components/applications/ApplicationIframeHost.vue`, `ApplicationSurface.vue`, `fullMode/ApplicationKeptPage.vue`, `fullMode/ApplicationFullModeHost.vue`, `components/mobile/applications/MobileApplicationHost.vue` | One surface for desktop and phone; page messages checked by window, origin, contract and IDs; open-link accepted only when bootstrapped |
| 2026-12-22 | Code | `stores/applicationLinksStore.ts:65-90` | Rules for a page's request: shown and running, recent user action |
| 2026-12-22 | Code | `stores/applicationHostStore.ts`, `runningApplicationsStore.ts` | Shown app, launches, stop state; the running store already imports the host store |
| 2026-12-22 | Contract | `autobyteus-application-sdk-contracts/src/application-iframe-contract.ts` (308 lines) | Contract "4", exact-key validators, open-link added without a version change |
| 2026-12-22 | Code | `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat.ts` (348), `agent-chat-view.ts` (461) | One box per panel; `setConversation` does not touch its text |
| 2026-12-22 | Code | `src/application-client.ts:91-101` | Precedent for a capability kept beside the client for a separate SDK entry (`computerDesktopUrlOf`) |
| 2026-12-22 | Code | `src/application-startup/*`, `application-external-links.ts` | Startup creates page services from the provider; the page ignores unknown host events |
| 2026-12-22 | Code | AutoByteus/autobyteus-lead-radar `main` @ `e395d8e`, v1.3.0, `src/frontend/app.ts:168-190` | Uses `mountAgentChat({client: applicationClient, …})`, one conversation per search through `setConversation`, called only when the binding changes; SDK `^0.5.0`; no voice code |
| 2026-12-22 | Doc | `tickets/done/autobyteus-781-applications-on-phone/release-deployment-report.md:60` | A tap in the app frame reached the host page's user-action check in the real iOS and Android apps |
| 2026-12-22 | Doc | `docs/custom-application-development.md`, `RELEASE.md` "Application SDK packages" | Versions are set by the release step |

## Existing Use Cases And Supported Product Paths

| UC ID | Trigger | Current Path | Evidence | Confidence |
| --- | --- | --- | --- | --- |
| UC-001 to UC-004, UC-006 to UC-008 | - | No current supported behavior in app chats | SDK panel code; Lead Radar code | High (read) |
| UC-005 | Another conversation is set | Box text stays and shows under the new conversation | `agent-chat.ts` `setConversation` | High (read) |
| UC-009 | App page opens | ready -> bootstrap -> client -> `mountAgentChat` | startup and host code | High |
| UC-010 | Microphone in AutoByteus's box | button -> store -> capture -> node -> target | store code | High |

## Structural And Payload Surface Inventory

- Payload surfaces: docs, localized strings, test catalog rows.
- Structural surfaces: iframe contract, SDK startup and client, SDK chat panel, app host page, voice store's source list.
- External contract change: present (additive). Persistence change: absent. Security/privacy boundary: present (an app can ask for dictation and receives words). Concurrency/lifecycle: present (late words, hidden pages). Deployment/migration: absent. Server code: none.

## Runtime, Probe, Or Reproduction Findings

| Method | Scenario | Observation | Established | Evidence |
| --- | --- | --- | --- | --- |
| `sandbox-voice-bridge-probe.mjs`, Chrome 151, production sandbox and CSP, fake microphone, raw input | Can the host record on a click in the app page, and only then? | Page's own `getUserMedia`: `SecurityError`. Message without a click: host user action false. On click and on Enter: true, host track live, audio running. 9 s later: false | Measured | `evidence/design-probe/result.txt` |
| `contract-walk-prototype.mjs`, same setup, stub transcriber | The contract through the main flows | Dictate: words in chat A's draft. Start without a click: ended without words. Change chat while recording or transcribing: late end dropped, both drafts intact. Leave the app: ended without words | Measured | `evidence/design-probe/contract-walk-result.txt` |

- Not established: the packaged Electron shell, real phone web views with this feature, a real transcription.
- Test pitfall: Playwright `evaluate` and locator calls count as a user gesture. Use raw mouse/keyboard for the "no click" case.
- Temporary diagnostics: none in product code.

## External Contracts, Standards, And Dependencies

| Contract | Relevant Behavior | Evidence |
| --- | --- | --- |
| Transient user activation (browser) | A click in a cross-origin child frame activates the parent for about 5 s | Probe |
| `crypto.randomUUID` | Missing outside secure contexts; an app page over plain HTTP is one | Web platform; the SDK must not use it for IDs |

## Persisted Data And State Facts

None affected.

## Product Design Request Context

- Product Design request in the current input: `Not stated`

## Supplemental Artifact Inventory

| Path | Owner | Purpose | Status |
| --- | --- | --- | --- |
| `evidence/design-probe/*` | Solution Designer | Probe and contract walk with results | Done |

## Assumptions, Unknowns, And Risks

| ID | Type | Description | Resolution / Owner | Status |
| --- | --- | --- | --- | --- |
| R-1 | Unknown | Real transcription on this Linux host in an isolated node | API/E2E: try it; the user's node has the extension installed, do not use that node | Open |
| R-2 | Risk | Packaged desktop shell and real phones not run | Both halves are existing, shipped behavior; API/E2E states the gap | Open |

## Notes For Architecture Design

- `isShownAndRunning`, `isSomethingOpen` and the user-action check now serve links only; dictation is a second reader (the second one was missed in SR-001, found by ARCH-REV-001).
- Typing in a field of AutoByteus's page counts as user action for a page's request (Measured by the reviewer, `evidence/architecture-review/host-panel-activation-result.txt`).
- `readVoiceInputAvailable` answers `false` for any failed read, also during a recording (`extensionActionClient.ts:51-58`).
- `voiceInputStore.cancelOperationForSource(source)` already exists for a source-wide cancel.
- While a cancelled transcription is still running, the store stays busy and refuses a start silently, so the page must be told "busy".
