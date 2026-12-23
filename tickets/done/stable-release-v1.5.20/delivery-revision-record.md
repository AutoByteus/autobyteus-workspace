# Delivery revisions: autobyteus-928

| Revision | Trigger | Prior | Result | Records |
| --- | --- | --- | --- | --- |
| DR-001 | Release Requested | N/A | v1.5.20 published: extra checks and guide checks passed, four workflows succeeded | release-deployment-report.md, extra-checks-report.md, release-notes.md, evidence/ |

## DR-001: stable v1.5.20

- Release Requested; no software change. Authority: `release-request.md` (the user, through the Project Task Manager).
- Code `d8efb41f67`; release commit and tag `v1.5.20` on `5d5d110536`.
- X-1 (upgrade from v1.5.19) and X-2 (application backend in the packaged macOS app) passed before the tag. No
  check was waived.
- Route: release only. No docs sync, implementation handoff, design or review.
- Publication: all four workflows succeeded; desktop after one rerun and iOS after four, each for hosted runners not
  being assigned.
- One correction to the published notes (`latest-zh`); tag and assets unchanged.
- Remaining: follow-ups FU-928-1 to FU-928-3; none blocks.
- Terminal return to the Solution Designer: sent after the records push, the checkout update and cleanup.
