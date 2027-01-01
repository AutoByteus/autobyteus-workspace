# Product Design Request 2: phone-fold-composer-836 (autobyteus-836)

- **Purpose:** `New Request`: bring the approved December design up to the current product, in a smaller scope. The ticket was paused by the founder on 2026-12-15 and resumed by him on 2027-01-01.
- **From:** the Solution Designer (run `solution_designer_529aaf7328ab4ca5a0ba571f7910cbb3`).

## The founder's words (2027-01-01, voice, verbatim)

"Sorry, the original personal branch has been updated quite a lot. Can you please make your work tree based on the latest? And send a message to the product team again? So this ticket is just about, if I tap in the main screen area, then the chat component, agents chat component will just, I don't know, it just goes into as a keyboard, right? It's like a keyboard. I want to click it. I want to do input again. I just uh I Just click it again. It's like a edit. I remember there was like a normally there was like typical like icon You know that you know that icon, right?"

## The scope now

Only this: on the phone, a tap on the main area of a run's conversation turns the chat box into one icon at the bottom right; a tap on the icon brings the box back, ready to type.

**Dropped from December's spec:**
- the Switch model setting rows (UC-006, UXJ-004, VIS-009/010);
- `interactive-widget=resizes-content` on every `/mobile` screen. He asked on 2026-12-15 whether the ticket was worth its scale, and this setting was most of the remaining cost. If unfolding still leaves a blank screen above the box, solve it on the run screen only.

**Still holds** from the approved spec (`tickets/done/phone-fold-composer-836/ui-ux-spec.md`, 103cd6a7):
- a plain tap folds, and everything in TR-002 never does;
- one tap folds after Android's Back;
- unfolding puts the cursor in the field within the tap;
- the draft and files are kept, and a dot shows that something waits;
- phones only; nothing is remembered;
- the chat box's own form is not changed ("you shouldn't change my agent input form").

## What to design

1. **The icon.** He describes both a keyboard and "like a edit ... typical icon", and is not sure which he remembers. Show him the two familiar ones in place, a keyboard and a pencil (edit), and let him choose. Recommend one.
2. **What changed in the product since December.** The source is now `origin/personal@ab1bd81e79`; December's pin was `b8485fcf1b`, 4,347 commits earlier. Refresh the run screen first, then settle:
   - **Dictation (848).** The phone's box now has a microphone. What does a tap on the conversation do while it is recording or transcribing? Recommendation: it does not fold, so a recording never runs unseen.
   - **Sending to a working agent (925).** While a run works, the box shows Stop only when nothing is typed, and Send when something is (`services/runSubmission/agentPrimaryAction.ts`). Recommendation when folded: Stop shows whenever the run works, also with a draft waiting, because Send is not on screen.
   - **Questions from agents (request cards in the conversation).** They have their own fields and buttons. A tap on a card never folds. What happens when a card's field has the keyboard open, and the person taps the conversation?
   - **Agent Builder (927).** When its package is missing, a notice stands in the box's place: no box, so no icon.

## What we need back

- A link he can open on his phone, for a check by me first. I test it on a phone-sized touch screen and on Android with the real keyboard before he sees it; his rule is that nothing reaches him untested.
- After his confirmation, the updated approved spec with its screens.
