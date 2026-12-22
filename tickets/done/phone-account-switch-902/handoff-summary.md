# Handoff Summary — phone-account-switch-902

**State: verified and merged into `personal`. No release** (DEC-004, the user: "this ticket doesn't need a new release version"). Finalization and cleanup: `release-deployment-report.md`. Delivery was first held by a test fixture that wrote a test node's token into its evidence; fixed and reviewed (CRR-004).

## What was built

From a paired phone the user sees which account each runtime uses on the node, and switches to another one that is already signed in there, under the desktop's rules (autobyteus-498). One menu on the run list holds Applications, Accounts and Text size. A failed turn's card says which account agents use after a switch.

## Candidate

- Ticket branch `codex/phone-account-switch-902`; base `47e03d9139`, merged in `5b4a252a8f`; rerun plan in the delivery report
- `task_size` Medium, `architectural_risk` High, reviewed route: architecture (ARCH-REV-002), source (CRR-001), API/E2E (API-REV-003, 92%), test code (CRR-003, CRR-004), all Pass

## Verification

All 10 acceptance criteria are proven on the built phone page against a real node, the Android app on an emulator and the iOS app on a simulator, with stand-in vendor programs.

- **Not tested:** a physical phone; a switch between two real accounts (only ever done with the user, K-5). The switch itself is autobyteus-498's, which the user checked with real accounts; this ticket does not change its effect.
- Final confidence 92% against a 95% target; the gap is those two.

## Reaching a phone

The phone page is served by the node, so a paired phone sees this once its node runs a release that contains it. That is the next release made for another reason. `release-notes.md` is prepared for it.

## Known and outside this ticket

- CR-001 (Low, open): two source comments are worded inexactly (`nodeRuntimeReading.ts:17`, `TurnFailureSegment.vue:139`). No behaviour is affected.
- FU-902-09, a fact only: on Android, leaving the app during an unanswered switch can send that one tap twice. The user declined a fix on 2026-12-22.
- A paired phone's credential can still call the node's sign-in, add and remove operations directly, as before this ticket (FU-902-01, with autobyteus-782).

## Follow-ups

`follow-ups.md`: FU-902-01, 02, 03, 06 and 07 are the Solution Designer's to send; 04 fixed on the base; 05 already sent by autobyteus-910; 08 and 09 closed, not sent. Delivery added none.
