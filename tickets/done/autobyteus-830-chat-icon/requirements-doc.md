# Requirements Document: autobyteus-830

## Document Status

- Status: **Approved** by the Solution Designer within the direction (the Task and the PM's message: "do not put design questions to him that you can decide from the two screenshots"). The founder is informed in the Solution Designer's conversation on 2026-12-13. No `Needs user` decision.
- Requested by: Project Task Manager, run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`, on the founder's word.
- Current solution revision: `SR-003` (AC-007: 1.2.1 installs and updates on stable 1.5.16; the listing minimum stays 1.5.16-beta.9). Earlier: `SR-002` (REQ-006 / DEC-005: this ticket releases, at the founder's word).
- Authorities read: see `investigation-notes.md` (Investigation Meta).

## Problem And Desired Outcome

The founder finds Lead Radar's chat button too wordy ("Chat with the agent"), and finds the grey line "Runs on your own runtime · nothing is posted" unnecessary. Wanted: a round chat button that shows only a message icon, and no grey line, on the phone and the desktop. Also seen in his screenshot: the chat input's hint is cut off at the bottom on the phone.

## Use Cases

| UC ID | Kind | Actor And Trigger | Steps -> Expected Outcome | Error / Refusal | Status | Current Behavior (Evidence) | Desired Behavior | Validity |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| UC-001 | User | A user opens a search in Lead Radar (desktop or phone) and wants to chat | Sees the round chat button with a message icon, bottom right → taps it → the chat opens | — | Changed | A pill with the icon and "Chat with the agent" (`agent-chat-view.ts:79-88`; founder screenshot) | Icon only. A screen reader reads "Chat with the agent"; desktop hover shows the same as a tooltip | Supported Normal Scenario |
| UC-002 | User | The chat is closed while the agent works | Sees the button working → taps it → the chat opens | — | Changed | The pill turns white with a spinner and "Agent working…" | The round button turns white with the spinner in place of the icon. Its name and tooltip are "Agent working…" | Supported Normal Scenario |
| UC-003 | User | The agent replied while the chat was closed | Sees the unseen-reply dot on the button | — | Changed | A dot after the text, read as "New reply" | The dot sits on the round button's top-right edge. Its name is "Chat with the agent, new reply" | Supported Normal Scenario |
| UC-004 | User | A user opens Lead Radar | Sees the title bar: the Lead Radar mark and name only | — | Changed | The grey pill at the right (desktop) or under the title (phone) (`index.html:19`) | No grey line | Supported Normal Scenario |
| UC-005 | User | The chat is open on a phone with an empty input | Reads the whole hint on one line | — | Changed | "Ask about these leads, or ask for more" wraps, and its second line is cut off (founder screenshot; `hint-clipped-before.png`) | "Ask about these leads", on one line. An app's longer hint stays on one line, cut at the edge, never clipped vertically | Supported Normal Scenario |
| UC-006 | User | Every other use of the chat panel (send, Stop, earlier messages, errors, docked panel, phone sheet, close) | As today | — | Passing through | `agent-chat-view.ts` | Unchanged | Supported Normal Scenario |

### Rejected Or Unclear Scenarios

| Scenario | Validity | Why |
| --- | --- | --- |
| An app that wants the worded pill back | Technically Possible but Unsupported | No app asks for it. Only Lead Radar uses the panel; an option nobody uses would be dead code |

## Scope Guardrail (Mandatory)

### In Scope

- The SDK chat panel's launcher (icon-only, its name and tooltip, the working and unseen states) and its input hint (one line).
- Lead Radar: the grey line removed, the hint shortened, the redundant `launcherLabel` dropped, the README's naming of the button, and the version 1.2.1 built on the new SDK.
- Screenshots on desktop and phone from an isolated node, with Lead Radar built against the changed SDK before anything is published.
- **The releases** (DEC-005), in the design's Release Plan order: the AutoByteus beta, SDK 0.4.2, Lead Radar 1.2.1 and the listing entry, then verifying the update on an isolated node.

### Out Of Scope

- A stable AutoByteus release.
- Any other change to the chat panel or Lead Radar's layout.

### Non-Goals

- A launcher-style option in the SDK.
- Changing the panel's header, sheet or composer beyond the hint.

### Preserved Behavior Boundary

- The launcher keeps `data-testid="agent-chat-launcher"`, its position, its colors and `showLauncher` / `open` behavior.
- `launcherLabel` keeps its meaning: what the button is called (now its accessible name and tooltip).
- Every other part of the chat panel (UC-006) and of Lead Radar's page is unchanged.

### Prerequisites

None.

### Review Authority

The founder's two screenshots and words; the Solution Designer's decisions below.

## Requirements

| ID | Requirement | UC | Priority | Rationale | Feasibility | Source |
| --- | --- | --- | --- | --- | --- | --- |
| REQ-001 | The chat launcher is a round button showing only the message icon (no words), at the same place, in the same colors | UC-001 | Must | The founder: "just a very simple … icon would be enough … like the message icon" | N/A | Task; DEC-001 |
| REQ-002 | The launcher's accessible name and tooltip are its label (`launcherLabel`, default "Chat with the agent"); "Agent working…" while the agent works; with ", new reply" added while the unseen dot shows | UC-001..003 | Must | PM: keep an accessible name and a visible working state | N/A | DEC-002 |
| REQ-003 | While the agent works, the round button turns white with the spinner in place of the icon | UC-002 | Must | A visible working state without words | N/A | DEC-002 |
| REQ-004 | Lead Radar's chat hint is "Ask about these leads", and the panel's hint always stays on one line | UC-005 | Should | The cut-off hint in the founder's screenshot | `hint-probe.mjs` (Chromium) | DEC-003 |
| REQ-005 | Lead Radar's title bar has no "Runs on your own runtime · nothing is posted" line, on desktop and phone | UC-004 | Must | The founder: "that text can be removed" | N/A | Task |
| REQ-006 | **This ticket releases.** Publish, in this order: (1) an AutoByteus beta carrying the SDK change; (2) SDK 0.4.2 (the four packages); (3) Lead Radar 1.2.1 (release file and checksum); (4) the listing entry `autobyteus/lead-radar` 1.2.1. Then a 1.2.0 install updates in place to 1.2.1 with its data kept | UC-001, UC-004 | Must | The founder, 2026-12-14: "This ticket should release thanks" | N/A | DEC-005 |
| DEC-006 | Lead Radar `RELEASE.md:20` asks for one real search with a real Tavily key before a release; no agent holds a real key (delivery, 2026-12-14) | (a) Reuse the founder's real-search confirmation for 1.2.0. (b) Ask him for a new real search. Evidence: from v1.2.0 to 1.2.1 only `src/frontend` (`app.ts`, `index.html`, `styles.css`), the README, the version and tests change; `src/backend`, `src/agents` and `application.json` are unchanged. The SDK `src` diff from `application-sdk-v0.4.1` is only the three `agent-chat` files of the frontend SDK, so the backend SDK in the bundle is the same | **(a)**. The real search exercises the agent, Tavily and the backend, which are byte-for-byte the same code as in the confirmed 1.2.0. The changed page is proven by the ui and phone e2e on the release file and by AC-006 and AC-007. Low, bounded risk: a page-only change cannot break a Tavily search. Recorded as a deviation from the release guide; untested scope: none beyond 1.2.0's | Solution Designer (evidence decision, low risk); the founder is informed | Decided |

## Acceptance Criteria

| ID | REQ | UC | Trigger | Observable Expected Outcome | Alternate | Verification Intent |
| --- | --- | --- | --- | --- | --- | --- |
| AC-001 | REQ-001, REQ-005 | UC-001, UC-004 | Lead Radar with a search open: desktop window, and phone (the paired phone web or a 390×844 phone view) | Screenshots show a round icon-only chat button bottom right and a title bar without the grey line; tapping the button opens the chat | — | SDK view tests; Lead Radar e2e (ui and phone); screenshots on an isolated node |
| AC-002 | REQ-002 | UC-001..003 | The launcher in its three states | Accessible name / `title`: "Chat with the agent"; "Agent working…"; "Chat with the agent, new reply". It has no visible text | — | SDK controller/view tests |
| AC-003 | REQ-003 | UC-002 | The agent works with the chat closed | The round button shows the spinner on white; when the turn ends, the icon returns | — | SDK test; e2e screenshot |
| AC-004 | REQ-004 | UC-005 | The chat opened on a phone, input empty | The hint "Ask about these leads" shows in full on one line. A long hint (test) stays one line | — | Screenshot; CSS check in the SDK tests |
| AC-006 | REQ-006 | UC-001, UC-004 | After the four releases, an isolated node on the new beta, with Lead Radar 1.2.0 installed from the listing | The card offers Update 1.2.1; after it, the icon-only button and no grey line, with the searches kept | — | Delivery, on an isolated node; never the founder's |
| AC-007 | REQ-006 | UC-001, UC-004 | An isolated node of **stable v1.5.16**, from the published listing | Lead Radar 1.2.1 installs fresh and runs. A 1.2.0 install with searches updates in place to 1.2.1 with its data kept. The 1.2.1 listing entry's `minimumAutoByteus` is `1.5.16-beta.9`. If it cannot work on 1.5.16, the listing entry waits and the PM is told why first | — | Delivery, isolated node; never the founder's |
| AC-005 | — | UC-006 | Lead Radar's existing tests | Lead Radar unit, ui e2e and phone e2e pass; the SDK's tests pass | — | Test runs |

## Data Continuity And Acceptable Loss

No stored data changes.

## External Contracts And Dependencies

| Dependency | Constraint |
| --- | --- |
| `RELEASE.md` § Application SDK packages | An SDK version ships after an AutoByteus release that carries its `src` change; the four packages move together |
| Lead Radar `DESIGN.md` (Release file) | A new version is a new release file and a listing entry with a higher `version` |

## Decisions

| ID | Question | Options / Evidence | Reasoning And Recommendation | Owner | Status |
| --- | --- | --- | --- | --- | --- |
| DEC-001 | Change the SDK launcher, or only Lead Radar? | (a) The SDK launcher becomes icon-only. (b) Lead Radar hides the SDK's words with its own CSS. (c) Lead Radar hides the launcher and draws its own button | The launcher belongs to the SDK, and Lead Radar is its only user. (b) reaches into the SDK's internal markup, and (c) copies the working and unseen states. An icon-only chat button is the common pattern. **(a)**. Cost: the SDK change must ship in an AutoByteus beta and an SDK release before Lead Radar can use it | Solution Designer | Decided |
| DEC-002 | Working and unseen states without words | The spinner replaces the icon on a white round button (as the white pill today); the dot sits on the edge; the label moves to `aria-label` and `title` | Keeps both states visible, with names for screen readers and a desktop tooltip | Solution Designer | Decided |
| DEC-003 | The cut-off hint | Shorten Lead Radar's hint; keep the SDK hint to one line | "Ask about these leads" fits a phone's width. The SDK rule stops vertical clipping for any hint (probe) | Solution Designer | Decided |
| DEC-005 | Release? | The founder, 2026-12-14, to the Solution Designer: "This ticket should release thanks" | The releases are in scope: the AutoByteus beta, SDK 0.4.2, Lead Radar 1.2.1 and the listing entry (design Release Plan) | Founder | Decided |
| DEC-004 | Version | Lead Radar 1.2.1 (a look-only change); SDK 0.4.2 (no contract change) | Patch versions, by both repositories' rules | Solution Designer | Decided |

## Traceability

| REQ | UC | AC |
| --- | --- | --- |
| REQ-001 | UC-001 | AC-001 |
| REQ-002 | UC-001..003 | AC-002 |
| REQ-003 | UC-002 | AC-003 |
| REQ-004 | UC-005 | AC-004 |
| REQ-005 | UC-004 | AC-001 |
| REQ-006 | UC-001, UC-004 | AC-006 |
