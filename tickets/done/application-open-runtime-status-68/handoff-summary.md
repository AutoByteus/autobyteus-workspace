# Handoff Summary: autobyteus-68 (urgent)

## What Changed

Opening an application asks no agent runtime; its setup is read from disk only. A runtime that cannot run an agent says so at the agent's start or first message. The standalone host's start still checks. Codex not installed reads as one plain sentence, and a `codex` that ends at once no longer ends the server.

- Task size `Medium`, architectural risk `High`; reviewed route (architecture review, source review, API/E2E, test-code review).
- Integrated with `origin/personal` `33dec7665f` (merge `fabec34e9b`); documentation corrections `42fba5a5e4`.

## Verification (from the evidence)

Every acceptance criterion AC-001 to AC-011 is proven; no accepted unverified risk (no evidence `DEC-*`), no user check needed (the requirements say the user's own test is not a condition). The table is in `release-deployment-report.md`. API/E2E's final confidence is 96%.

The one merge conflict was in `docs/design-cases.md` (this ticket's case renumbered 92 → 94). The rerun plan passed on the merged tree: gates and both typechecks; 196 server unit, architecture and integration tests; 42 built-server application tests; 52 + 7 web specs; 32 contract tests; 27 phone cases (one, `MSP-986-9`, missed once and passed alone; it is in computer-viewer code this ticket does not touch, and autobyteus-1001 recorded the same miss); two browser probes.

## Not Tested

- Windows.
- A model on a real account, and the ChatGPT browser sign-in.
- The desktop app's native compile, packaging and signing on this host (no compiler); the release pipeline runs them.

## Follow-ups

`follow-ups.md`: FU-001, FU-003, FU-004 and FU-005 (added by delivery) for the Solution Designer to send; none is urgent. FU-002 was already with the Project Task Manager, and its guard passes on the merged tree.

## Release

`v1.5.22-beta.6` is released: merge `b3c93e4486`, release commit `db7a7106bc`, all four workflows succeeded (three runner drops' reruns, the platform's), 30 assets verified. No stable release, no SDK publish. The beta also carries autobyteus-1001, 1005 and 827.

**For the user:** update every other node (Docker, Mac) to this beta together with the computer; until both have it, a window cannot read that node's applications (autobyteus-1001).
