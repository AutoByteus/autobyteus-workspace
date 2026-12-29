# Handoff Summary

autobyteus-86. `task_size=Small`, `architectural_risk=Low`, direct route (no architecture or code review, by the rules).

## What Changed For The User

An application's Configure always shows one sentence above its agents and teams, on the application page, in the entered application's panel and on the phone, in English and Simplified Chinese: new conversations start with the model and folder set there, existing conversations keep theirs, and a chat that shows its model at the top can change it. The note "Changes apply to <app>'s new work…" now shows only for changed Settings fields. Nothing that is saved or run changes.

## Verification (from the evidence)

Judged `Sufficient`; all of AC-001 to AC-007 proven, none left for the user. See `release-deployment-report.md`, Verification.

## Integration

`origin/personal` `1dd12584ed` (94 commits past the base) merged into the ticket branch as `8581408dc1`, no conflicts, no file changed on both sides. Cheap gates and the three conversation probes passed on the merge.

## Not Tested

- Replies were scripted; no real provider.
- No physical phone and no desktop instance (renderer text only).
- A switch of model in a team member's chat was not driven (autobyteus-844's behavior, unchanged).
- `test:conversation-order` and `test:native-input-history` were red before this ticket (already filed) and were not rerun.

## Known Limit And Follow-ups

FU-001 to FU-005 in `follow-ups.md`. FU-002 bears on the sentence: an application that starts its conversation when its chat opens fixes the model then, so a change made before the first message does not reach that empty chat (not reproduced).

DEC-004 (should saving in Configure also change existing conversations?) is the user's and outside this ticket.

## Release

Beta, decided by the user's direction (`requirements-doc.md`, Delivery Conditions). Released on 2026-12-26 as `v1.5.21-beta.12` (merge `86c21f019a`, release commit `6a9444ac13`); all four workflows succeeded. It is offered to desktop installs with Settings > Updates > Receive beta updates on. No action is needed from users. Details in `release-deployment-report.md`.
