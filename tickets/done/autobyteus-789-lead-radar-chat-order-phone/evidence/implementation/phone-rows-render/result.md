# Phone setting rows and sheets: render check (implementation self-check)

- Date: 2026-12-12. Load at the start: about 18 (Nuxt dev only; the server unit suite had finished).
- Commit: AutoByteus `8ab279b82b` (the rows and sheets are as in `e8a808f297`).
- What ran: `pnpm exec nuxt dev` in `autobyteus-web` (127.0.0.1:3789), as TESTING.md asks for new screens (Nuxt auto-imports).
  - A temporary page, `pages/zz789-rows.vue`, not committed (copy: `zz789-rows.vue.txt`), mounts the real components inside the Configure screen's own frame classes:
    - `MobileModelSettingRows` with a Claude-like schema (Thinking, Reasoning Effort with a description);
    - `MobileApplicationSettingRow` for each of Lead Radar's five real settings (`application.json`: text, choice, multi-choice with 9 sites, number 1–20, key).
  - Query flags give the states: `refused=maxLeads` (the node's refusal at a setting), `secret=set`, `newRun=1` (`applyDefaults`), `disabled=1` (a live run's settings).
- The phone viewport: the page ran in 390 px iframes (inner 388×842).
  - The agent browser's screenshots do not paint these iframes, so the iframe states below are DOM reads: geometry, text, attributes, and the page's state dump after each interaction.
  - The screenshot is the same page in the top-level tab with the body held to 390 px. Rows have no breakpoint classes, so this is the phone layout.
- Not what this proves:
  - the whole Configure screen with a node (its data, the save bar, Saving, the node's refusal coming back from Save);
  - New run and Run settings screens;
  - iOS Simulator and Android emulator (AC-013).
  Those need a node with an installed app: API/E2E's.

| State | Reference | Seen | Evidence |
| --- | --- | --- | --- |
| Rows at 388 px | VIS-W02 | Every row 56 px, so every label is on one line, "Your name in the disclosure line" included. "Not set" is grey, values are dark and medium weight, with a chevron. Help text sits under its row (3 and 4 lines). The key row reads "Not set" in amber with a lock, or "Saved" in grey | DOM read; `phone-rows-390-refused-and-saved-key.png` |
| Multi-choice sheet | VIS-W03 | Full-width bottom sheet (388 px, top corners 16 px), title "Sites to search", "9 of 9 chosen", 9 check boxes of 56 px, all visible without scrolling, Close and Done. Unticking X and LinkedIn gives "7 of 9 chosen"; Done closes; the row reads "7 of 9"; the value keeps the options' order | DOM read |
| Text sheet | VIS-W05 | Bottom sheet with the label as title; field 356×48 px, 16 px text (no iOS zoom), placeholder "Not set", focused at once, help under it (`aria-describedby`), max length 120, Done. "  Ryan  " + Enter closes the sheet; the row reads "Ryan" | DOM read |
| Number sheet | VIS-W06 | Numeric keypad (`inputmode=numeric`), "From 1 to 20." under the field (no help on this setting). "1a5." becomes "15"; Done closes; the row reads "15"; focus returns to the row | DOM read |
| Refused at the setting | VIS-W08 | "Maximum leads per search must be from 1 to 20." in red under the row (`role=alert`); "Saved" key in grey with the lock | DOM read; `phone-rows-390-refused-and-saved-key.png` |
| New run model rows and effort sheet | VIS-W09, VIS-W10 | Thinking switch off; "Reasoning Effort" (the schema's title, as on the desktop) reads "medium" (the default). The sheet lists low, medium and high, with the description as its note and medium marked. Choosing "high" with Thinking off turns Thinking on: `{reasoning_effort: "high", thinking_enabled: true}` (the desktop's rule) | DOM read |
| Disabled (a live run) | UC-017 | Switch and all 5 rows disabled; values still shown | DOM read |

- Defects found: none.
- Two artifacts of the harness, not defects:
  - Two option clicks fired in one script tick both read the same props. Real taps are separate events; one click per call behaves.
  - Focus went back to the body after a sheet opened by a scripted `click()` with no focused opener. The sheet returns focus to its opener; with the row focused first it did.
- The temporary page is removed after the check.
