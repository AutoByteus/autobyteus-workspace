# Design Spec

## Solution And Approval Basis

- Current solution revision ID: `SR-001`
- Approved requirements baseline: `requirements-doc.md` at `SR-001`, approved by the Solution Designer within the user's direction of 2026-12-25 (user informed)
- Behavior-defining supplements: `None`
- User approval of the design: `Not required`
- Design status: `Ready`
- Investigation notes: `investigation-notes.md`
- Authorities read, 2026-12-25: `references/design-principles.md`; the repository's `DESIGN.md`, `AGENTS.md`, `autobyteus-web/AGENTS.md`; `TESTING.md` (lines 1-560); `RELEASE.md` (finalization, Secret Gate, release decision, checks, cutting, rollout)
- Conflicts with the general principles: `None`

## Current-State Read

`ApplicationLaunchSetupPanel.vue` is Configure on the computer: the application page and, with `presentation="panel"`, the entered application's side panel. `MobileApplicationConfigure.vue` is Configure on the phone. Both run `useApplicationLaunchSetup`. Both show `applications.fullMode.changesApplyNote` only while the application runs and something is unsaved: the computer in each part's Save row (`ApplicationLaunchSetupPanel.vue:101-107`, `ApplicationConfigurationSection.vue:51-57`), the phone once in the save bar (`MobileApplicationConfigure.vue:116`).

## Task Size And Architectural Risk (Mandatory)

- Task size: `Small`. Two components' templates, one new text in two languages, their tests and a doc paragraph.
- Architectural risk: `Low`. No server, SDK, API, stored data, security, concurrency or deployment change; no new owner or dependency.
- Escalation trigger: any need to change what Configure saves, what a conversation runs on, or the SDK's chat. Return it to the Solution Designer.

## Architecture Investigation Evidence

See `investigation-notes.md`, Architecture Investigation Findings and the reproduction (C1-C6).

## Intended Change

One sentence at the top of Configure's agents and teams, always there, replaces the "new work" note for agent and team changes.

## Change Scope (Mandatory)

- In scope: UC-001, UC-002; the files under Target Mapping.
- Derived consumers: `N/A`
- Deliberately left alone: `ApplicationConfigurationSection.vue` (its note stays right for the application's own Settings); `useApplicationLaunchSetup.ts`; the SDK chat and its picker; `ApplicationOwnedRunNotice.vue`; `applications.fullMode.changesApplyNote`'s text.
- Follow-ups: FU-001, FU-002, FU-003

## Terminology

"Conversation" as `GLOSSARY.md` defines it. No new word.

## Use Cases And Production Paths (Mandatory)

| UC ID | Status | Current Path | Target Path | Spine IDs |
| --- | --- | --- | --- | --- |
| UC-001 | Changed | Open Configure -> `ApplicationLaunchSetupPanel` -> edit a slot -> note by Save while running -> saved, note gone | Open Configure -> the sentence above the slots -> edit -> save -> the sentence still there | DS-001 |
| UC-002 | Changed | `MobileApplicationConfigure` -> edit -> note in the save bar while running | The sentence above the slots; the save bar's note only for Settings | DS-002 |
| UC-003 | Passing through | Settings field changed while running -> note by its Save | Same as current | DS-001, DS-002 |
| UC-004 to UC-006 | Passing through | Investigation C3, C4, C5 | Untouched code | none touched |

## Relevant Supplemental Task Artifacts

`probes/configure-existing-conversation.mjs` (AC-007).

## Task Design Health Assessment (Mandatory)

- Change posture: `Bug Fix` (misleading text)
- Current design issue found: `No`
- Structural triggers: none fire. Plausible ones ruled out: *Vocabulary drift*: "conversation" has its glossary meaning. *Derived data / Ownership overlap*: one catalog text shown by the computer's and the phone's own templates, which already render the same setup separately; no rule or state is copied, since the sentence has no condition beyond "there is an agent or team".
- Deliberate deviations: `None`
- Root cause classification: `Local Implementation Defect` (the text and when it shows)
- Refactor needed now: `No`. The owners are right; a shared component for one `<p>` with two different styles would only forward.
- Intentional deferrals: `None`

## Data Contract

`Not Affected`: nothing stored or exchanged changes.

## Persisted Data / State Transition Decision

`Not Affected`.

## Data-Flow Spine Inventory

| Spine ID | Scope | Use Case(s) | Attached At | Start | End | Governing Owner | Why It Matters |
| --- | --- | --- | --- | --- | --- | --- | --- |
| DS-001 | Primary End-to-End | UC-001, UC-003 | - | Person opens Configure on the computer | Reads which conversations the settings reach | `ApplicationLaunchSetupPanel.vue` | Page and panel |
| DS-002 | Primary End-to-End | UC-002, UC-003 | - | Person opens Configure on the phone | The same | `MobileApplicationConfigure.vue` | Its own layout, one Save |

- DS-001: `Configure opened -> useApplicationLaunchSetup loads the slots -> ApplicationLaunchSetupPanel draws notice, sentence, slots -> saveSlot -> panel redraws; sentence unchanged`
- DS-002: `Configure opened -> useApplicationLaunchSetup -> MobileApplicationConfigure draws notice, sentence, slots, settings -> saveAll -> back`
- No return/event or bounded local spine is changed.

## Ownership Map

- `ApplicationLaunchSetupPanel.vue` (existing, modified). Decides: what the computer's Configure shows. Now: makes `runningNote` for its slots and for Settings. After: makes it for Settings only, and shows the sentence. Holds, creates, starts, publishes: nothing new.
- `MobileApplicationConfigure.vue` (existing, modified). Decides: what the phone's Configure shows. Now: the note for any change while running. After: the note for a changed Settings field while running, and the sentence.

## Existing Capability / Subsystem Reuse Check

Searched `changesApplyNote`, `running-note`, `running-changes-note`, `runningNote`, "new work", "keep their" in the web app, server, SDK and docs: the four places above and no text that already says this. New catalog entry.

## Ownership Overlap Check (Mandatory)

| Pass | Item | Owners | Verdict | Reason | What Changes |
| --- | --- | --- | --- | --- | --- |
| 1 | The sentence's words | catalog key, drawn by two components | One owner | The catalog, in two languages | New key |
| 1 | When the Settings note shows | `ApplicationConfigurationSection.vue:52` (its own dirty state), `MobileApplicationConfigure.vue:116` (one save bar) | Separate owners | Different surfaces: a Save per part, against one Save for all. Changing the phone's save bar would not touch the computer's row. Exists today | Phone condition narrowed to Settings |

Nothing new in a second look.

## Dependency Rules

No import added or removed. No new interface, lookup or contract.

## Target Subsystem / Folder / File Mapping

All under `autobyteus-web/`.

| Path | Change | Responsibility / What Changes |
| --- | --- | --- |
| `localization/messages/en/applications.ts` | Modify | Add `applications.components.applications.ApplicationLaunchSetupPanel.newConversationsNote`, REQ-001's text |
| `localization/messages/zh-CN/applications.ts` | Modify | The same key, REQ-002's text |
| `components/applications/ApplicationLaunchSetupPanel.vue` | Modify | In `application-agents-section`, after `ApplicationLaunchReadinessNotice` and before the first `article`: `<p data-testid="application-new-conversations-note" class="text-sm text-slate-500">` with the text. Remove the slot's `<p>` at lines 100-107 with its comment. `runningNote` stays for `ApplicationConfigurationSection`; its comment (lines 162-165) then speaks of the settings only |
| `components/mobile/applications/MobileApplicationConfigure.vue` | Modify | Before the slots, when `editableViews.length`: `<p data-testid="mobile-application-new-conversations-note">` in the phone's note style. The save bar's note: `isRunning && setup.configuration.dirty` |
| `components/applications/setup/ApplicationConfigurationSection.vue` | Keep | — |
| `composables/useApplicationLaunchSetup.ts` | Keep | — |
| `components/applications/__tests__/ApplicationLaunchSetupPanel.spec.ts` (or `.configuration.spec.ts`) | Modify | AC-001, AC-002, AC-003, AC-006 |
| `components/mobile/applications/__tests__/MobileApplicationConfigure.spec.ts` | Modify | AC-004, AC-006; the two existing assertions stay valid, as both change Settings |
| `docs/applications.md` | Modify | The panel's section and the phone's Configure: the sentence, and when the note shows |

## Legacy Removal Policy And Removal Plan (Mandatory)

| Item To Remove | Why | Replaced By |
| --- | --- | --- |
| The slot's "new work" note, `ApplicationLaunchSetupPanel.vue:100-107` | Misleading for an ongoing conversation | The sentence |
| The phone's note for agent and team changes | The same | The sentence |

Compatibility paths kept: `None`. Dead code found in the touched files: none.

## Backward-Compatibility Rejection Log

`N/A`: nothing considered.

## Concrete Examples

Computer, after Save:

```text
New conversations start with the model and folder set here. Conversations you already
have keep theirs. If a chat shows its model at the top, you can change it there.

[GH] Garden Helper
Model     Model B   …
Folder    Default folder | Custom folder
Saved.  Reset to defaults
```

Avoided: the sentence under each agent, or only while something is unsaved.

## Change Sequence

Catalogs, components, tests, docs. One commit is enough.

## Key Tradeoffs

A line that always shows costs a little room; a line that shows only around Save misses the moment the question comes up.

## Risks

Low: on a narrow phone the sentence takes about four lines. Check it at 360-390 px.

## Design Walk (Mandatory)

| Walk | Result | Note |
| --- | --- | --- |
| UC-001, page and panel, before/with/after a change, refused save | Pass | The sentence has no state, so no step can remove it |
| UC-001 while loading, load error, no agent | Pass | Outside `application-agents-section`, so not shown (REQ-004) |
| UC-002 | Fixed | The save bar serves both kinds of change; its condition now asks for a changed Settings field |
| UC-003 | Pass | `runningNote` still reaches `ApplicationConfigurationSection` |
| UC-004 to UC-006 | Pass | No file on their path is touched |
| Overlap, dependencies, inventory | Pass | |

## Guidance For Implementation

- Reproduction to start from: `probes/configure-existing-conversation.mjs` (command in the investigation notes). It shows the behavior the sentence describes; that behavior must not change. Add a check of the sentence in C2 (before Save, after Save, opened again) so the probe covers AC-002 too.
- The probe's C2 `node` rows are null because it reads a wrong field: correct or remove them.
- After a tree is freshly built, `*/dist/` folders show as untracked: do not commit them (`RELEASE.md`).
- The repository is public: invented names only.
