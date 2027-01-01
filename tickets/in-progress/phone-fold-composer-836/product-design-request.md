# Product Design Request: phone-fold-composer-836 (autobyteus-836)

- **Purpose:** `New Request`.
- **From:** the Solution Designer of the phone UI Software Engineering Team (run `solution_designer_529aaf7328ab4ca5a0ba571f7910cbb3`).
- **Requirements context:** `requirements-doc.md` and `investigation-notes.md` in this folder. The founder's screenshot is `/Users/normy/.autobyteus/server-data/projects/project_a1377344-25db-482a-97cc-ecfdb0fb495a/tasks/project_task_ae70dd8e-a9b2-472d-ae21-5dd24768b30b/context/ctx_fa7ca847c451__12.jpg`.

## The user's requested outcome, in his words (2026-12-14, voice)

"I want to improve the user experience of the on the mobile phone you know the thing is that you see the input area is always below it takes some space you know I'm just wondering that whether it's possible that's when I click any area in our in the middle of screen and then the you know then the input area the agency input area becomes a just a keyboard icon or some kind of input I come you know you know like the typical like a keyboard icon you know it's right and it becomes a small icon on the Play Store button right corner it's like very typical user experience then when people just click it again it goes back you know because it's very typical experience for mobile experience"

**What done means for him (Task):** he sees how it behaves (screens) before it is built, then checks it on his phone.

## What the design must answer

1. **The folded state:**
   - the button's look and place (bottom right; it must not cover conversation content, such as the last message or the feed's "back to latest" control);
   - how the folded button shows that a draft, files or skill tags are waiting (UC-005).
2. **The fold trigger (UC-001, UC-003):**
   - which taps fold: an empty or plain area of the conversation;
   - which never fold: scrolling, text selection, links, file chips, tool cards, buttons, expanders and the failed-turn card's controls;
   - what happens when the keyboard is open (for example, the tap closes the keyboard and folds).
3. **Unfolding (UC-002):** the button brings the box back. Does the keyboard open at once (focus), or only the box?
4. **While the agent works (UC-004):** the stop button lives in the box today (it replaces send). How is stop reachable when folded: the button turns into stop, a second small button, or something else?
5. **Defaults:**
   - Is the box open or folded when a run opens?
   - Does the choice persist per run, across runs, or not at all?
   - Does sending a message fold it again?
6. **Devices (DEC-003):** phone widths only, or iPad too? Recommendation: phones only.
7. **In passing, the same screen:**
   - **UC-007:** the Context Files row on a phone. "(drag, paste, or upload)" does not fit a phone, and the row makes the box tall. For example, phone wording, or the row folded into a + or paperclip beside the text field.
   - **UC-006:** in the failed turn's Switch model card (the same rows as New run's Runtime and Model, `MobileRuntimeModelRows`), "Runtime" breaks into "Runti / me" and the values are cut short. Readable labels and values.

## Established facts and constraints

- **The draft is safe:** the run's context owns the draft text, files and skill tags (`AgentUserInputTextArea.vue:229-232`), so folding loses nothing (DEC-002, feasible).
- **No box today:** read-only runs and runs an application owns have none, so they get no button (UC-009).
- **Desktop:** unchanged (UC-008).
- **The phone screen:**
  - the run screen is a 56 px header, then the conversation, then the box;
  - send turns into stop while the agent works;
  - a voice-input button sits beside it.
- **Out of scope:** sending, attachments and stop behavior themselves; releases.

## Feasibility

All of the above is plain front-end behavior on the existing phone screen. Nothing rests on uncertain technology. The keyboard resizing on iOS and Android WebViews is a known area; the founder's device check covers it.

## What we need back

The approved UI/UX spec with screens and a runnable reference, with the founder's confirmation (his words), so we design and build to it.
