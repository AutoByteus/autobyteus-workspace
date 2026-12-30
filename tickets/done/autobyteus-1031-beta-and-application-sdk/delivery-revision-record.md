# Delivery revision record — autobyteus-1031

| Revision | Trigger | Prior result | Result | Canonical records |
| --- | --- | --- | --- | --- |
| DR-001 | Release Requested | N/A | Beta and SDK published and checked | [Report](release-deployment-report.md), [notes](release-notes.md), [beta](beta-integrity.json), [SDK](sdk-integrity.json) |

## DR-001 — AutoByteus v1.5.22-beta.8 then Application SDK 0.11.0

- First round; prior result N/A. [User decision and scope](release-request.md) via Solution Designer.
  Already merged: size, architecture risk, independent reviews, docs sync report and handoff summary N/A.
- Release guide checks on `f32d3d37a1` passed. Tagged `072fe3b293`, then SDK merge `6d2bf0d5a1`.
  SDK minimum confirmed as 1.5.22-beta.8. No public type removed.
- Evidence sufficient: all four beta workflows finished, 30 files downloaded and verified, Docker tags checked,
  iOS upload passed. Mac runner shortages recovered with failed-job retries. All four SDK packages
  verified on npm and in empty projects. No waivers. No user check required.
- Repository finalization, cleanup and terminal eligibility: see the report's final status.
  Next: Solution Designer verifies the receipt. Apple processing beyond upload was not checked.
  No application release or manual update of a running installation. See the report for the platform
  restart notice and forward-only recovery.
