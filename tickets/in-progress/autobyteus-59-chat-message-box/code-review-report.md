# Code Review Report: autobyteus-59, the application chat's message box

API/E2E failure-origin review. No full source audit and no scorecard: this ticket took the direct route.

## Review Round Meta

- Review entry point: `API/E2E Failure-Origin Review`
- Current round and revision: 1, `CRR-001` (`code-review-revision-record.md`); prior round: none
- Trigger: `/api_e2e_engineer`, API-REV-001, `Fail`, 81%
- Read as context: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md` (SR-001), `implementation-handoff.md` (IR-001), `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md` (API-REV-001), `follow-ups.md`
- Architecture review, delivery documents: `N/A — not applicable`
- Code: branch `codex/autobyteus-59-chat-message-box`, head `e6b6ee805c`; product source unchanged since `6cbd4cec65`
- Failing cases: API-04 and DESK-02 (AC-001, REQ-001). The 1 px in WebKit in API-03 was not looked into here
- Failing command: `node autobyteus-web/tests/e2e/app-pages/application-chat-message-box-probe.mjs --browser-executable=/usr/bin/google-chrome --output-dir=<new>`: 61 cases, 18 fail, all MB-06. DESK-02: the released desktop app's own Ctrl+plus and Ctrl+minus
- Failure evidence: `evidence/API-04-real-screen-scale.txt`, `evidence/DESK-02-desktop-zoom.txt`, `evidence/DESK-02-zoom-composer.png`
- Own evidence: `evidence/CRR-001-origin.txt`, `evidence/CRR-001-origin.mjs.txt`

### Reality check

| Case | Who, and why | Coincidences | What the test held or scripted | Result |
| --- | --- | --- | --- | --- |
| API-04 | Anyone whose screen is scaled to 150, 175 or 200 % opens the chat and writes a few lines | None | Only the scale, by a Chrome switch | Real |
| DESK-02 | A user who has made the app's text larger or smaller opens the chat | None | Nothing; the app's own keys | Real |

## Routing Classification Review

- Task size `Small`, architectural risk `Low`: confirmed. The fault stays in the one function and one style the design names
- Independent source review required by the classification: `Failure-origin exception`

## Behavior Basis

- UC-001: `Confirmed`. REQ-001 says "No scrollbar while the text fits below the limit" and makes no exception for zoom or scaling. AC-001 names page sizes only, so it does not exclude them either
- The failing path is production's: opening the panel, typing, dictation, a draft and sending all call `grow()`

## Finding

### CR-001: `grow()` writes a height that can be a fraction of a pixel too small, so the scrollbar stays under zoom and screen scaling

- Protects: UC-001, REQ-001, AC-001. Disposition: `Promote`. This ticket
- Where: `autobyteus-application-frontend-sdk/src/agent-chat/agent-chat-view.ts`, `grow()`; prescribed by `design-spec.md`, "Intended Change" 2
- Cause: `scrollHeight + offsetHeight - clientHeight` adds whole numbers, each rounded on its own. The height the box needs is a fraction from **two** sources:
  - the border, which zoom rounds to device pixels (at 158 % zoom: needs 44.445, writes 44);
  - the text itself: a line is 21.75 px. At scale 2 the border is exactly 2 px, and three lines still fail: needs 87.25, writes 87. So correcting the border alone cannot be enough, which agrees with API/E2E's result for "round the border up" (8 of 140 states still fail)
- Reproduced independently on the unchanged source: at real scale 1.1 (6 lines), 1.5 (3 and 4 lines) and 2 (3 lines), always a 15 px scrollbar, with `clientHeight` equal to `scrollHeight`

### Why the design's check did not show it

E4 says the formula held "at 1.1, 1.25 and 2 pixels per point". Its script (`evidence/measure.mjs.txt`) sets Playwright's `deviceScaleFactor`, which does not change how the layout is rounded. Side by side, 0 to 6 lines at 1.1, 1.5 and 2: the emulated runs give the same heights at every scale and no scrollbar; the real scale gives other heights and four states with a scrollbar. E4 is therefore valid at scale 1 only.

## Origin

| Question | Answer |
| --- | --- |
| Implementation defect | No. The code is what the design prescribes, and the handoff named browser zoom and the unrepeated scale measurement as open |
| Test, fixture or environment | No. MB-06 is valid; the released app shows the same fault without any switch |
| Requirement gap | No. REQ-001 covers it |
| Pre-existing | The scrollbar is the ticket's own fault, still there in part. It keeps AC-001 from passing, so it is this ticket |
| Earlier review gap | No source review took place (direct route). The rounding could have been suspected from the source, but only a run at a real scale could show it, and the recorded evidence said the opposite |
| **Origin** | **Design impact**: the formula cannot meet REQ-001 at fractional sizes |

## For The New Design

These are facts for the decision, not a chosen fix.

- API/E2E measured the options over the running page: 1 px more removes every case but changes AC-002's heights; `overflow-y: hidden` below 168 px removes every case and keeps them.
- The design rejected hiding because of a panel that narrows. That objection is right. Measured with a draft at scale 1: from 720 to 390 px wide the box stays 68 px high while its text needs 138 px; the box as it is now shows a scrollbar, with hiding the lower half of the draft is out of sight. Hiding alone would exchange one fault for a worse one, so it needs a new measurement when the box's width or font size changes.
- The case is narrower than it sounds: the docked panel keeps its width (1280 to 1000: nothing changes). It arises when the page crosses 900 px, or changes width below that, such as a rotated phone.
- The box is not measured again after narrowing today either. If the new design hides overflow, DESK-03 becomes part of this ticket. If not, it stays a follow-up, as the coverage investigation says.
- AC-001 would be easier to check if it named the scales and zoom steps, and AC-002 if it said that its heights are for 100 %: at a real scale of 175 %, `grow()` writes 44 px for one line on a narrow page, not 45 (`API-04-real-screen-scale.txt`).

## Classification And Routing

- Classification: `Design Impact`
- Owner: Solution Designer
- After the fix: MB-06 stays as it is and has to pass; API/E2E also runs DESK-02 again, and DESK-03, PHONE-01 and PHONE-02, which waited for the new `grow()`
- Follow-ups added: none. FU-003 is separate and already recorded

## Latest Authoritative Result

- Result: failure confirmed, `Design Impact`, CR-001 open
- Uncertainty: no physical scaled screen, macOS or Windows was used. The desktop app's own zoom shows the same fault, so this does not change the result
