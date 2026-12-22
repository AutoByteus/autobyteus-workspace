# Requirements — autobyteus-912: "Add key" is always there

## Document Status

- Status: `Approved`. Current solution revision: `SR-002`. Date: 2026-12-22. Owner: Solution Designer.
- Task autobyteus-912, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`. Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder.
- Approved by: the Solution Designer within the founder's direction, who is informed in the conversation. His words (2026-12-22): "I think the button should always be there right because when you click it you just add an additional row you just didn't [fill] it." No decision needs him.
- Supplements: `founder-minimax-no-button.png` (his screenshot).

## Problem And Desired Outcome

- **Problem.** On Settings → Key Vault → API keys, "Add key" appears only after the first key is saved, and it disappears while a new row is open. The founder opened MiniMax, which has no key, to show that several keys can be added, and did not find the button.
- **Desired outcome:** wherever keys can be added, the button is always there, and each click adds one more row to fill in.

This replaces two sentences of the page's design (`vault-settings-779`, rule 2): that the button is gone for a provider without a key, and while a new row is open.

## Use Cases

| UC ID | Actor And Trigger | Expected Outcome | Errors | Status | Current Behavior |
| --- | --- | --- | --- | --- | --- |
| UC-001 | The user opens a provider without a key | "Add key" where it is for a provider with keys, and one open row: name "Default", key, **Save**, no Cancel | – | Changed | No button |
| UC-002 | The user clicks "Add key", with or without saved keys, also several times | Each click adds one empty row at the end, with **Cancel**; the cursor is in its name field; the button stays; rows already open keep what was typed | – | Changed | One row at most; the button goes |
| UC-003 | The user saves one of several open rows | It becomes a saved key. The other open rows stay as they are, also when the "Default" row is not the one saved. The first key saved for a provider is in use, as today | The message is under that row only; a name that exists already is refused as today | Changed | Only one row can be open |
| UC-004 | The user cancels a row | Only that row goes. The last open row of a provider without a key has no Cancel, so there is always a row | – | Changed | As today for one row |
| UC-005 | The user clicks **Remove** on a saved key while rows are open | The question appears; the open rows stay. If it was the last key and no row is open, the "Default" row appears | – | Changed | The open row is closed and its text lost |
| UC-006 | Places where no key can be added: another node's vault is connected, Ollama, Gemini's Vertex project, a custom provider | Same as current: no button | – | Passing through | Same |

Gemini's modes, the web-search services, LM Studio and the test keys use the same list, so UC-001 to UC-005 hold there too.

## Scope Guardrail (Mandatory)

- **In scope:** UC-001 to UC-005.
- **Baseline fix, its own commit (SR-002):** the web catalogs get the English and Chinese description of `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES`, so the catalog test that is red on `personal` passes. Any other failing test this ticket meets and can fix is fixed the same way (`TESTING.md` rule 9); a product fault too big for this ticket goes to the project task manager.
- **Out of scope:** saving several rows with one click; the Others and Sharing tabs; how keys are stored or used.
- **Preserved:** UC-006; the button's look, text and place (header; below the keys when the page has the bar); leaving the provider, or connecting, drops unsaved rows.
- **Prerequisites:** none.

## Requirements And Acceptance Criteria

| ID | Requirement | UC |
| --- | --- | --- |
| REQ-001 | "Add key" is shown wherever a key can be added, in every state of the list | UC-001, 002, 006 |
| REQ-002 | Each click adds one row; rows are independent of each other | UC-002 to 005 |

| ID | Criterion | REQ |
| --- | --- | --- |
| AC-001 | A provider without a key (MiniMax), a Gemini mode and a web-search service without a key: the button is visible at the place of a provider with keys, wide and narrow, English and Chinese | REQ-001 |
| AC-002 | Two clicks there: three rows, the cursor in the last name field, the button still visible, text typed before still there | REQ-001, 002 |
| AC-003 | The second row is saved first: it is a saved key and in use; the "Default" row and its typed key are still there and can then be saved as a second key | REQ-002 |
| AC-004 | Cancel closes only its row; with no saved key the last row has no Cancel | REQ-002 |
| AC-005 | Remove with an open row: the row and its text stay | REQ-002 |
| AC-006 | Connected node, Ollama, Vertex project, custom provider: no button | REQ-001 |

## Decisions

| ID | Decision | Owner |
| --- | --- | --- |
| DEC-001 | Every click adds a row, also when an empty one is open: this is what the founder described | Solution Designer |
| DEC-002 | Remove no longer closes open rows, because now several typed keys could be lost | Solution Designer |
| DEC-003 | No round with the Product Team: his words settle the behavior, and the look does not change | Solution Designer |

## Release

Not requested.
