# Handoff Summary: autobyteus-784, parts B, C and D

- Ticket: `autobyteus-784-test-fixes`. Task size `Medium`, architectural risk `High`, reviewed route (architecture review and source review passed).
- State: verified from the evidence, brought up to date with `origin/personal` `9f784903c0`, finalized without a release (no release without the user's word).

## What changed

- Server: reading a run while its own stop is under way no longer retires it, so an open view gets the last events of the stop.
- Web: the model menu's runtime list scrolls, and the side menu sits beside it.
- Browser probes named in the Task pass again; two new shared fixtures. The phone probe closes its browsers before the relay.

## Verification

- The stop-view test passes five times in a row and fails on the old behavior; the same was shown on six real runtime programs with a scripted model, and in the web.
- 21 of 21 probes in scope passed two runs in a row on a clean clone; planted faults fail them.
- On the merged tree: licensing, hygiene, test catalog, module cycles, secret gate and both typechecks passed.

## Not covered

- Composer menus case U06 (sends a message to a real Claude run; needs an account), any live provider, a live org run, a packaged desktop build.
- Model menu: moving the pointer to the side menu keeps the opened runtime only within the 90 ms hover wait, as before this change (FU-008).
- Four probes do not fail on a `console.error` and never did (FU-005, FU-006, FU-010).
- The extensions probe's second starting version is 2.0.2 relabelled as 2.1.7.
- One gated server file (context files) fails the same 4 tests on the base (FU-011, already sent on).
- Older defects: a dead Codex app server can leave a run refusing messages (FU-007); the side menu is short in a short window (FU-009).

## Release

Not released; the ticket says no release without the user's word. Both fixes users see ship with the next release from `personal`. `release-notes.md` holds their wording.

## Follow-ups

`follow-ups.md`: FU-011 sent on 2026-12-27; FU-001 to FU-010 and FU-012 not sent yet; none of those is urgent.
