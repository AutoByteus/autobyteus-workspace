# Handoff Summary: Computers for applications (autobyteus-752)

## State

**Verified and ready, not merged.** One thing blocks the merge: the licence of the new sample app (below).

- `task_size` Large, `architectural_risk` High, reviewed route (architecture review, code review CRR-002, test review CRR-003).
- Ticket branch `codex/computers-for-applications-752` (pushed), with `origin/personal` `dc9113da0e` merged cleanly.
- Not released. Nothing published to npm.

## What The Change Does

An application's agents' computers become the application's own: its page lists them and shows a screen (View or
Control), its backend lists and removes them and receives ready and removed events, and Stop or package removal removes
them. A standalone host answers "Computers need AutoByteus Studio." A very small sample app, `applications/computer-desk`,
shows all of it.

## Blocker: the sample's licence

`python3 scripts/check_licensing.py` fails: `applications/computer-desk` declares Apache-2.0 (`LICENSE` and
`package.json`), but it is not listed in `LICENSING.md` or in the check. The desktop, server Docker, Android and iOS
release workflows run this check before building, so merging as it is would stop the next release.

| Choice | Change | Effect |
| --- | --- | --- |
| **A (recommended): Apache-2.0, like the other two samples** | One row in `LICENSING.md`, one line in `scripts/check_licensing.py` | Developers may copy the sample into their own apps under any licence |
| B: AGPL-3.0-only, like the rest of the repository | The sample's `license` field, and delete its `LICENSE` | Copying it into a closed app needs a commercial licence |

Both pass the check (tried on a throwaway copy of this tree; option A's tests of the check also pass).

## Verification

Evidence judged **sufficient** for AC-001 to AC-011 (table in `release-deployment-report.md`). API/E2E: 96% confidence,
live suite 10/10 with real Docker computers, and one journey in the packaged app (I opened its screenshots: View,
Control typing reaching `example.com/cfa752control`, and "The computer was removed.").

After the base merge: both typechecks, contract dist, architecture tests (77/77), server build, and the two incoming
end-to-end files that go through the Studio composition (26 passed, 3 gated skips). All passed. The SDK package check
on CI (run 48091508855) passed on the pushed branch; nothing was published.

## Not Tested

- `COMPUTER_REMOVED_WHILE_STARTING` could not be observed live (unit tests cover it).
- The live suite shortens the 30-minute idle limit to 3 minutes (allowed by AC-006).
- Signing and notarization of a release build.

## Open After The Merge

- **DEC-006, publish new SDK versions to npm?** Order if yes: release AutoByteus first (a beta is enough), then SDK
  0.1.3 (`RELEASE.md`, Application SDK packages). Until then only apps built from this repository have computers.
- Pull request for the public `autobyteus-computers` skill (local commit `d8f0d7f`, pushed after the merge here).
- Follow-ups in `follow-ups.md`: FU-752-04 (already sent as urgent; the CI runner passed the same step with pnpm
  12.26.0, so it is less urgent than recorded), 05, 01, 02, 03, and 06 (new, documentation).
- Proposed project-rule changes in `project-rule-lessons.md` (PRL-1 to PRL-6); the rule files are unchanged.

## What The Owner's Answer Starts

Apply the choice, run the licensing check, move the ticket to `tickets/done/`, merge into `personal`, update the main
checkout, open the skill pull request, clean up, and report `Delivery Completed`.
