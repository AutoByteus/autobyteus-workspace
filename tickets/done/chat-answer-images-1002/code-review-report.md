# Code Review Report — chat-answer-images-1002

**Failure-origin review, round 2: the failure is real and this ticket's: `Design Impact`, a small one.** The design makes
pictures wait for "the finger is up" and takes that from the feed's `activeTouch`. While an answer is being written, that
flag can stay set after the finger has gone. The way of putting a picture in is sound and stays.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review` (no source review, no scorecard)
- Current Code Review Revision ID: `CRR-002`; round 2; prior round: `CRR-001`; Review Scope: `N/A` (failure-origin round)
- Documents read, all in this folder: `requirements-doc.md` and `design-spec.md` (SR-003), `implementation-handoff.md`
  (IR-002), `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md` (API-REV-002).
  Architecture review: `N/A — not applicable` (direct route)
- Code reviewed: `c79eae491c` (app source `9e53dc45b7`), base `1b88350f44`
- Failing case: API-16 (REQ-003, UC-001, UC-004; no criterion names the sequence)
- Commands: in the head of the evidence file; not rerun, the evidence is clear
- Evidence: `evidence/API-16-touch-on-written-text.txt`, `API-16-touch-ios-sheet.jpg`, `API-16-touch-chromium-sheet.jpg`

### Reality check (my own answer)

| Case | Who does the whole sequence, and why | Coincidences | Held, delayed or scripted | Result |
| --- | --- | --- | --- | --- |
| API-16 | Someone reads an answer on the phone while the agent writes it, and touches the text: a swipe, or a thumb resting on it. The answer names a picture further down | 0. The text is redrawn with every piece, so a piece during a touch of 0.4 s is the normal case | Model text and pace (a piece every 120 or 200 ms). No picture read held. The pace of a real model was not measured; a touch of 0.4 s needs only one piece in that time | Go on |

## Routing Classification Review

- `Medium`, `Low`, direct route: the definitions still hold. Kept.

## Review Scope

- Reviewed: `useKeepPlace.ts`, the touch handling in `AgentConversationFeed.vue`, how `MarkdownRenderer.vue` redraws, the evidence.
- Not reviewed: the rest of the change, the tests in general.

## Candidate Gate

| Candidate | Path to the result | Evidence | Disposition |
| --- | --- | --- | --- |
| C-4 A picture at the latest message never comes in after a touch on text being written | `touchstart` reaches the feed → next piece replaces the touched element (`v-html`) → `touchend` goes to the element that is no longer on the page, not to the feed → `activeTouch` stays true → `mustWait` → `putAtRest` never finds rest | Chromium: `feedEnd 0`, `targetEnd 1`, `naturalWidth 0` 5 s after the answer, 900 after another touch. iOS 26.1 rounds 6 and 7 the same. Controls show the picture | `Promote`: CR-3 |
| C-5 The same for a picture above a reader who swiped up on that text | Swipe up starts on the text being written → same stuck flag → rest needs `!isTouched()` for these pictures too | Read in code (`useKeepPlace.ts`, `putAtRest`), not run | `Promote`: part of CR-3 |

## Findings

### CR-3 — High — after a touch on text being written, pictures wait until the next touch

- Protects: REQ-003 ("each as soon as it has arrived"; waiting only "until the finger is up"), UC-001.
- Problem: a touch's events always go to the element it began on. `MarkdownRenderer.vue` replaces that element with each
  piece of the answer, so the feed's own `@touchend` (`AgentConversationFeed.vue:7`, handler `:382`) never hears the lift.
  `activeTouch` (`:161`, `:369`) stays true until another touch, or until the page loses focus or is hidden.
  `useKeepPlace.ts` takes it as "a finger is on the feed", both for the wait at the latest message and for every wait for rest.
- For the person: the broken-picture icon with the name stays in the finished answer; the next touch on the feed brings the picture.
- It is this ticket's: the flag is as on the base (read, not run), but there no picture waited for it.
- What works for the fix: in every run the touched element itself did get its `touchend`, also when no longer on the page
  (`targetEnd 1`; iOS "touched element … stillOnPage false"). So the feed can hear the end on the touch's own target. That is
  one small change where the flag is set. `touchcancel` is lost the same way and needs the same. When the element is still on
  the page, both listeners hear one lift; it must count once.
- No new timer or second "finger" flag: the feed stays the one owner of this fact.
- Why the design and not only the code:
  - The design names `activeTouch` as the fact and leaves the feed's input-intent code "deliberately alone, as on the base".
    The fix is in that code. The implementation followed both.
  - REQ-003 lets only a picture **above** what the person sees wait for the finger. Design rule 2 also lets one at the
    latest message wait, which is on the screen. The wait itself is sound (iOS drops a correction under a finger); the
    requirement does not say it.
- Required: the design says how the feed learns that the finger is up when the touched text is replaced, and puts that
  handler in scope; REQ-003 names the wait at the latest message; a criterion names this sequence.
- Proof to ask for: a feed spec (touch on a node inside the feed, remove the node, end the touch on it, then a picture
  arrives and is put in), and API-16 again in Chromium and on iOS, with one round for C-5.
- Classification: `Design Impact`, Solution Designer.

## Why It Was Not Seen Earlier

- No source review ran on this route. The gap can be seen in the source, but only by following a touch across a redraw.
- The iOS check (IMP-11) held and dragged a finger while pictures arrived, but on text that was no longer being written.
- In CRR-001 I asked for a check of a finger on the screen, but did not say "while the text is being written".

## Follow-ups

- Added by this review: None. Loading older pages reads the same flag; the fix of CR-3 corrects it there too.

## Classification And Recipient

- `Design Impact` for CR-3. Recipient from `get_handoff_rules`: `/solution_designer`.

## Residual Risks

- No real model's pace, no real iPhone or Android phone.
- C-5 is read, not run.

## Latest Authoritative Result

- Review Decision: `Fail` (failure confirmed)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass` (no additional premise)
- Score: `N/A` (failure-origin round)
- Failure Origin: `Design Impact`; the implementation follows the design
- Recommended Recipient: `/solution_designer`
