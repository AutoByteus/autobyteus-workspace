# Code Review Report — chat-answer-images-1002

**Failure-origin review, round 1: both failures are real, this ticket's, and `Design Impact`.** The implementation does
what the design says. The design's follow rule treats content the person opens like content that arrives, and nothing in
it holds a reading position where the browser does not.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review` (no source review, no scorecard)
- Current Code Review Revision ID: `CRR-001`; round 1; prior round: none; Review Scope: `N/A` (failure-origin round)
- Documents read, all in this folder: `requirements-doc.md` (SR-001), `design-spec.md` (SR-002), `investigation-notes.md`,
  `implementation-handoff.md` (IR-001), `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`,
  `api-e2e-revision-record.md` (API-REV-001). Architecture review: `N/A — not applicable` (direct route)
- Code reviewed: `de1e59654a` (app source `aeb4407e0d`), base `1b88350f44`
- Failing cases: API-06 and API-10 (UC-004, preserved behaviour); API-07 (AC-007, REQ-004)
- Commands: in the head of each evidence file; not rerun, the evidence is clear
- Evidence: `evidence/API-06-phone-thinking.txt`, `API-06-phone-thinking-sheet.jpg`, `API-07-phone-reader-position.txt`,
  `API-07-phone-reader-position-sheet.jpg`, `API-09-desktop-other-node.txt`, `API-10-desktop-thinking-sheet.jpg`

### Reality check (my own answer)

| Case | Who does the whole sequence, and why | Coincidences | Held, delayed or scripted | Result |
| --- | --- | --- | --- | --- |
| API-06, API-10 | Someone opens a run; it stands at its latest message. The reply is short, "Thinking" is on the screen, and they tap it to read how the agent got there | 0 | Model text scripted; nothing held | Go on |
| API-07 | Someone opens an answer with pictures at its top on the phone and scrolls up to read while the pictures still load. REQ-003 is about exactly these seconds | 0 | 1.5 s per picture; measured 1.7–1.9 s per 1.6 MB picture at 8 Mbit/s (IMP-02) | Go on |

## Routing Classification Review

- `Medium`, `Low`, direct route: the definitions still hold (one web feed, no boundary or stored data). Kept.
- The design's own escalation trigger has fired: "return a `Design Impact` if the follow rule breaks an existing feed
  behavior that the five named tests do not cover".

## Review Scope

- Reviewed: `useLatestEdgeFollow.ts`, its use in `AgentConversationFeed.vue`, `ThinkSegment.vue`, the two failures' evidence.
- Not reviewed: the resolver, the loader, the renderer, the tests in general.

## Candidate Gate

| Candidate | Basis | Path to the result | Evidence | Disposition |
| --- | --- | --- | --- | --- |
| C-1 An opened section leaves the screen | Supported normal scenario; preserved behaviour under UC-004 | Tap → `ThinkSegment` shows its content → content height grows → `ResizeObserver` → `stayAtLatest` → `scrollToLatest` | API-06, API-10; base 0 px in both engines | `Promote`: CR-1 |
| C-2 A reader who scrolls down into an opened section still counts as following | The same reader, one step later: they scroll down to read on | Scroll event → `readPosition`: not near the bottom, not above `latestEdgeTop` → `following` stays true → next arrival scrolls to the bottom | Read in code; my throwaway spec, below | `Promote`: part of CR-1 |
| C-3 A reader below arriving pictures is moved in WebKit | AC-007, REQ-004 | Picture above grows; nobody changes `scrollTop` | API-07 | `Promote`: CR-2 |

## Findings

### CR-1 — High — content the person opens is scrolled away

- Protects: UC-004 ("what they read does not move") and the feed's behaviour on the base.
- Problem: following is a state, and only an upward scroll ends it. Two places use it:
  1. `composables/workspace/useLatestEdgeFollow.ts:48-62`: every height change of the content scrolls a following feed to
     the bottom. The base followed only updates of the feed component; a section opens inside a child, so the base stayed.
     Measured: -1783 px (Chromium), -1769 px (WebKit), -1943 px (desktop app); base 0 px.
  2. `useLatestEdgeFollow.ts:30-37`: a scroll that ends far from the bottom but below the old edge does not end the
     following (design rule 2). So a reader who opens "Thinking" and scrolls **down** to read it is still following, and the
     next text, message or picture throws them to the bottom. On the base that scroll ended the following.
     My throwaway spec on the composable (removed): section opened, reader 300 px further down, something arrives below
     → `following: true`, position 1152 → 2843. Not run in a browser.
- Consequence for the fix: excluding only the tap's own height change is not enough. Point 2 stays, and so does a picture
  inside the opened "Thinking", which arrives seconds later (thinking is in scope).
- The same applies to every part of a message that opens in place: `FullMessageToggle` (a native `<details>`, so no Vue
  state changes), `DelegatedLaunchList`, `TurnFailureSegment`, `ErrorSegment`, `InterAgentMessageSegment`. Found by search,
  not run.
- Required: the design says what ends the following when the person opens something and when they scroll down inside it,
  while growth that arrives alone (a picture, INV-05) still does not end it. Requirements: name this preserved behaviour, with a criterion.
- Classification: `Design Impact`, Solution Designer. The code implements rules 2 and 3 as written.

### CR-2 — High — on WebKit, pictures above push the reader's text off the screen

- Protects: REQ-004, AC-007 ("The reading position does not move"), a `Must`.
- Problem: for a reader who scrolled up, the rule only refrains from scrolling (`useLatestEdgeFollow.ts:50`). That keeps
  `scrollTop`, not the text. Chromium's scroll anchoring corrects the position; WebKit 26.0 has none. Measured on WebKit:
  `scrollTop` stays 1930 while the read line goes 369 → 589 → 809 → 1029 (660 px). Chromium: 0 px.
- It is this ticket's: on the base these pictures never loaded on the phone, so nothing moved.
- Facts for the design:
  - The feed's existing anchor for earlier pages (`AgentConversationFeed.vue`, `captureAnchor` / `restoreAnchor`) works per
    row. Here the pictures and the read line are in the **same** row, so a row's top does not move and does not help.
  - Where the browser anchors by itself, a correction in code must not add a second one.
  - The position is written while a finger may still be scrolling; that needs a check on WebKit.
- Required: the design names who holds the reading position where the browser does not. Leaving older iPhones out instead
  would change REQ-004 and needs approval as a requirement change.
- Classification: `Design Impact`, Solution Designer.

## Why It Was Not Seen Earlier

- No architecture or source review ran, so there is no earlier review pass to correct.
- CR-1 was visible in the design: rule 3 says "when the content's height changes", which is wider than the pictures of REQ-004.
- CR-2 needed a run in WebKit with the pictures **above** the reader. The design's experiment did use WebKit
  (`evidence/follow-latest-check.mjs`, INV-09), but its pictures are below the reader, and it reports the change of `scrollTop`, which
  is 0 in this failure too. The phone cases `MSP-1002-*` also have the pictures below, and run Chrome only.
- So the next proof must measure where the read line stands on the screen, with content arriving above it, in both engines.

## Follow-ups

- Added by this review: None.

## Classification And Recipient

- `Design Impact` for CR-1 and CR-2. Recipient from `get_handoff_rules`: `/solution_designer`.

## Residual Risks

- No real iPhone was used. Safari 27 is announced to anchor by itself; not tested.
- The other openable parts under CR-1 are read, not run.

## Latest Authoritative Result

- Review Decision: `Fail` (failures confirmed)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass`; Material-Premise Gate: `Pass` (no additional premise)
- Score: `N/A` (failure-origin round)
- Failure Origin: `Design Impact`; the implementation follows the design
- Recommended Recipient: `/solution_designer`
