# Code Review Report — autobyteus-1029

All ticket paths are relative to `tickets/in-progress/autobyteus-1029-sdk-parts-language/`; source paths to `autobyteus-application-frontend-sdk/src/` unless given.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc, Investigation Notes, Solution Revision Record, Design Spec Reviewed As Context: `requirements-doc.md`, `investigation-notes.md`, `solution-revision-record.md`, `design-spec.md` (SR-002)
- Supplemental Task Artifacts Reviewed As Context: none (no UI supplement); the design's "The Words"
- Relevant Solution Revision IDs: SR-002
- Design Review Report / Architecture Review Revision Record: `design-review-report.md`, `architecture-review-revision-record.md` (ARCH-REV-002 Pass)
- Implementation Handoff / Revision Record: `implementation-handoff.md`, `implementation-revision-record.md` (IR-001)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1. Prior round: none. Latest authoritative round: 1
- Review Scope: `Full Review`
- Trigger: implementation handoff IR-001, commit `15ad5093d1`; merge base = `origin/personal` = `f348a5a549` (fetched again before the decision; not advanced; worktree clean)
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size `Medium`, architectural risk `High`, route `Implementation Review`, independent source review required: `Yes`
- Evidence: public interface additions and a new representation of every chat state. Correct as classified.

## Review Scope

- Reviewed: the whole diff `f348a5a549...HEAD` outside `tickets/` (32 files): the SDK's startup screen, client language, SDK failures, agent chat, model picker, dictation, computer viewer; tests; README, guide, glossary.
- Also read: the unchanged close and frame paths of `application-agent-connection.ts`, `application-client.ts`, the web's Chinese `turnFailure.ts`, `voiceInput.ts` and `settings.ts`.
- Exclusions (Scope Guardrail): text the node, runtime, model or agent sends; FU-001; Traditional Chinese; samples and starter; any release or version table.
- I ran no tests; the recorded ones cover the current source. After the last full SDK run (`d7942f15f9`) only test fixtures (rerun, 51/51) and documents changed.

## Use Cases And Behavior Basis

- Approved requirements basis understood; design paths verified against the code; ARCH-REV-002 confirmed.
- Behavior-basis status: `Confirmed`. New behavior: none. Remaining ambiguity: none.

| UC ID | Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | `agent-chat.ts` `shown()` → view, switch, picker, voice each read `AGENT_CHAT_WORDS[shown()]` at draw time. The model keeps facts (`ActivityStep`, `notice`, `error.reason`, `"writing"`); `reasonText` words an SDK failure and passes a sent text through. No English literal is left in the drawing files. Every SDK-made `TRANSPORT_FAILED`, `INPUT_REJECTED`, `PROTOCOL_ERROR` and `unavailable()` is marked by identity; errors built from `frame.error` or a node answer are not |
| UC-002 | Confirmed | `computer-viewer.ts` `draw()` sets every word, name, title and "Try again"; `ended` stays a reason |
| UC-003 | Confirmed | Coordinator gives the tag to each `render`: browser's before a provider, then the source's; `startup_failed` is drawn before `language.dispose()` |
| UC-004 | Confirmed | `drawTexts()` remembers the first visible log child and its distance, redraws without follow, corrects `scrollTop`; at the end it follows. The box element, voice state, `PickerState`, `CardState` and `layer` are not recreated; focus returns by `focusKey`. The viewer's `draw()` touches neither mode nor screen |
| UC-005 | Confirmed | `languageFor(client, own)`: own, else the client's, else the browser's; only the chosen source is subscribed; both parts stop at dispose |
| UC-006 | Confirmed | `setTexts` merges by key: omitted stays, `undefined` resets, `agentName: undefined` ignored; the subtitle is separate. `describeStep` / `describeError` are taken from the current conversation at each drawing; a refused stop never reaches `describeError` |
| UC-007 | Confirmed | `createStandaloneLanguage`; `shownLanguageOf` sends `zh-TW`, `zh-Hant*`, `fr` to English |
| UC-008 | Confirmed | Each removed English literal compared with the `en` tables: identical, `WORKING`'s combined sentence included. Error classes, codes and messages unchanged. Moved icons are byte-identical |

## Supported Product Scenario And Reachability Gate

| Scenario | Related IDs | Kind | Actor, goal and entry | Forward path / outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-001 to UC-004 | User | A user switches AutoByteus's language in Settings with an application page open | `ApplicationLanguageSource` → `onChange` → `drawTexts` / viewer `draw` | requirements, 1003 | Supported Normal | Use |
| S-2 | UC-001 | System | The node cannot be reached at load, send, stop, switch or in the picker | marked failure → `chatReasonOf` → words | AC-001 | Supported Explicit Edge | Use |
| S-3 | UC-005, UC-006 | Contract | A developer gives a language or changes texts | `mountAgentChat`, `mountComputerViewer`, `setTexts` | AC-006, AC-007 | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Scenario | Reality check | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- |
| C-1 | `application-client.ts:109` makes an English error with no mark | S-2 | Needs a transport without conversations; the startup client's transport always has them | `create-application-backend-mount-transport.ts` | Reject | Not reached by a chat of a started page |
| C-2 | A scrolled model list goes back to its top when the language changes while it is open | S-1 | A user would open the list, scroll, leave for Settings and come back; the choice stays | `.abc-options` is redrawn, as at each redraw before | Reject | AC-004 asks for the picker and its choice, which stay |
| C-3 | `switch-controls.ts` now also holds the panel's icons (`PANEL_ICON`) | Structure | — | `switch-controls.ts:1`; handoff, Legacy check | Reject | The move removed the view's duplicate `el` / `button`; design keeps icons and small elements there; no problem caused |
| C-4 | An application's own `current()` that still returns the old tag inside its `onChange` call gives old words | S-3 | A developer breaks the documented contract | Guide: `current()` returns the tag | Reject | Not the documented use |

## Structural / Design Checks

| Check | Cat. | Result | Evidence |
| --- | --- | --- | --- |
| Runtime correctness, errors and refusals included | 1 | Pass | UC table |
| Matches behavior-defining supplements | 1 | Pass | English and Chinese tables match "The Words"; † terms match the web's catalogs |
| Data contract | 2 | Pass | `ChatReason`, `ChatError`, `Outcome`, `currentStep` as designed; no stored word left |
| Persisted-data decision | 2 | N/A | Not Affected; nothing stored |
| Reusable owned structures | 2 | Pass | One failure list; `failedAgentTransport` shared by both makers |
| Shared-structure tightness | 2 | Pass | Discriminated unions; `zhCN` typed by `en`, `refusal` by `Refusal` |
| Data-flow spine preserved | 3 | Pass | Language source → part → draw; no text goes back into the model |
| Off-spine concern clarity | 3 | Pass | Tables, tag rule and failure marks serve named owners |
| Task design health assessment | 4 | Pass | Refactor done as assessed |
| Ownership boundaries | 4 | Pass | `sdk-failure.ts` alone decides provenance; `conversation-actions.ts` owns outcomes |
| Capability reuse | 4 | Pass | `offerLanguage` follows `offerVoiceInput` |
| Repeated coordination | 4 | Pass | Precedence only in `languageFor`; redraw only in `drawTexts` |
| No unjustified duplication | 4 | Pass | View's own `el` / `button` removed; part tables separate by design |
| Empty indirection | 4 | Pass | None added |
| Authoritative Boundary Rule | 4 | Pass | The parts use `languageFor`, not the map |
| Dependency graph | 5 | Pass | IMP-cycles: 0 new reciprocal pairs, ticket and strict; IMP-imports: 51 files, 0 cycles with type imports. Import list read: `sdk-failure.ts` imports nothing; the model and `conversation-actions.ts` import no texts file; `conversation-actions → agent-chat-switch` is gone; `index.ts` imports no part |
| Visible dependencies | 5 | Pass | Language offered before `onBootstrapped`; browser's language is approved behavior (UC-007) |
| Interface clarity | 6 | Pass | `language`, `setTexts`, `AgentChatTexts`: one subject each |
| Separation of concerns, placement, layout | 7 | Pass | Each texts file beside its part; C-3 |
| Naming | 8 | Pass | "Shown language" in `GLOSSARY.md` and code |
| Patch-on-patch control | 9 | Pass | Facts replaced labels; no wrapping |
| Test scenarios and assertions | 11 | Pass | Every state read in Chinese with a no-Latin check; real SDK clients make the failures; an identical unmarked error stays as sent |
| Fixtures and helpers | 11 | Pass | `languageSource`, `panelWords` shared |
| No stale tests | 11 | Pass | Old presenter shape removed |
| Tests outside the picked groups | 11 | Pass | None; all changed tests are in `app-sdks` |
| Added tests' folder and name | 11 | Pass | `tests/shown-language.test.mjs`, `tests/agent-chat-language.test.mjs`; both in the package's `test` script |
| Catalog entries and check | 11 | Pass | None needed; IMP-guards: 3782 files, 80 groups |
| Group Evaluation | 11 | Pass | `app-sdks`, 48 → 50, one feature: right |
| API/E2E readiness | 11 | Pass | See Residual Risks |

Required actions: none.

## Source File Size And Structure Audit

Nonempty lines. Delta = added + removed. All pass both limits, ownership and placement; no action.

| Source File | Before | After | Delta |
| --- | --- | --- | --- |
| `agent-chat/agent-chat-view.ts` | 474 | 496 | 168 |
| `agent-chat/agent-chat.ts` | 363 | 380 | 61 |
| `agent-chat/agent-chat-switch.ts` | 254 | 262 | 67 |
| `agent-chat/model-picker.ts` | 237 | 240 | 49 |
| `agent-chat/agent-chat-model.ts` | 206 | 205 | 70 |
| `agent-chat/agent-chat-texts.ts` | new | 172 | 177 |
| `agent-chat/agent-chat-voice.ts` | 153 | 145 | 24 |
| `agent-chat/conversation-actions.ts` | 60 | 62 | 15 |
| `agent-chat/switch-controls.ts` | 67 | 41 | 46 |
| `agent-chat/index.ts` | 13 | 13 | 2 |
| `create-application-backend-mount-transport.ts` | 399 | 390 | 15 |
| `application-agent-connection.ts` | 251 | 232 | 57 |
| `application-agent-conversation-client.ts` | 177 | 179 | 6 |
| `application-language.ts` | 59 | 66 | 10 |
| `application-startup/application-startup-coordinator.ts` | 123 | 127 | 12 |
| `application-startup/default-application-startup-screen.ts` | 87 | 48 | 63 |
| `application-startup/startup-screen-texts.ts` | new | 30 | 32 |
| `computer-viewer/computer-viewer.ts` | 198 | 203 | 36 |
| `computer-viewer/computer-viewer-texts.ts` | new | 40 | 42 |
| `sdk-failure.ts` / `shown-language.ts` | new | 15 / 9 | 18 / 11 |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | None |
| No legacy old-behavior retention | Pass | Removal plan done |
| Dead code removed | Pass | Search for `defaultErrorDescription`, `BUTTON_NAMES`, `STATUS_TEXTS`, `SLOW_NOTE`, `readCopy`, `ENDS`, `presentersOf`, `messageOf`: no hit in the package |

Dead / obsolete / legacy items requiring removal: none.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change: guide, SDK README, `GLOSSARY.md`. All points of AC-011 are there; the old sentence that the three parts use English is gone.

## Additional Material Premise Validation

None. Upstream premises unchanged.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | Runtime Correctness And Behavioral Fidelity | 10 | None |
| 2 | Data Contract And Data-Model Tightness | 10 | None |
| 3 | Data-Flow Spine Clarity And Preservation | 10 | None |
| 4 | Ownership Clarity And Boundary Encapsulation | 10 | None |
| 5 | Dependency Graph And Direction | 10 | None |
| 6 | API / Interface / Query / Command Clarity | 10 | None |
| 7 | Separation Of Concerns And File Placement | 10 | None |
| 8 | Naming Quality And Local Readability | 10 | None |
| 9 | No Backward-Compatibility / No Legacy Retention | 10 | None |
| 10 | Cleanup Completeness | 10 | None |
| 11 | Tests And API/E2E Readiness | 10 | None |

Overall: 10.0

## Findings

None.

## Follow-ups

- Follow-ups this review added: None (FU-001 stands)

## Classification

N/A — Pass.

## Recommended Recipient

- `/api_e2e_engineer`; then an informational notice to `/implementation_engineer`.

## Residual Risks

Not tested yet; each is ordinary use:

- AC-004 on a built node: the switch in Settings and back, scrolled up with a step list open above whose words wrap in one language only. Until now a scratch preview only (drift ≤ 0.125 px).
- AC-005 with a real screen connection: the preview used a mock screen. No durable test runs the viewer's Chinese words, its `language` option or its end of listening yet.
- 320 px and desktop in both languages in the permanent probes, and the fresh-start SDK check.

For later work: `agent-chat-view.ts` has 496 of 500 lines. The next change that adds to it needs a split first.

## Latest Authoritative Result

- Review Decision: **Pass**
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10; no category below 10
- Recommended Recipient: `/api_e2e_engineer`
