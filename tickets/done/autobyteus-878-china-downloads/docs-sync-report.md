# Docs Sync Report: autobyteus-878

## Scope

- Ticket: autobyteus-878, fast downloads in mainland China
- Trigger: the Code Reviewer's handoffs (round 1: CRR-001, API-REV-001, CRR-002; round 2: CRR-003, API-REV-002, CRR-004)
- Bootstrap base reference: `origin/personal` `e34ade4fb5`
- Integrated base reference used for docs sync: `origin/personal` `28b6700cb9`, merged as `6e8a8c0d67`
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh"

## Why Docs Were Updated

- CR-001: four sentences said the app asks "before every connection". It asks before each part and after every break,
  before it picks a source; one yes covers the speed test and the winning download.
- The install guide enabled the timer only after the first copy. A run may last 12 hours and the first copy can take
  longer (measured on the real server: well over 100 KB/s but under 200 KB/s at the start), so it would stop unattended.
- The website's changelog had no entry for the change.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `RELEASE.md` | New "Download mirror" section | Updated | CR-001; order of two commands in "Install the mirror" |
| `autobyteus-web/docs/electron_packaging.md` | Windows first start | Updated | CR-001 |
| `GLOSSARY.md` | Both sides of the base merge added to it | No change | The two additions do not overlap |
| `DESIGN.md` (this repository) | Project design rules | No change | The change adds no rule; the design left it alone |
| `TESTING.md`, `TEST-CATALOG.md` | New tests | No change | Updated by implementation; `pnpm check:test-catalog` passes |
| Website `DESIGN.md`, `server/routes/rest/download-mirror.get.ts` | CR-001 | Updated | Sentence and comment only |
| Website `README.md`, `TEST-CATALOG.md`, `.env.web.template` | Changed behavior and setting | No change | Current after implementation |
| Website `CHANGELOG.md` | Visitor-facing change | Updated | One `[Unreleased]` entry |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `RELEASE.md` | Correction | When the app asks; the timer is enabled with the first copy | CR-001; the 12-hour limit |
| `autobyteus-web/docs/electron_packaging.md` | Correction | When the app asks | CR-001 |
| Website `DESIGN.md`, route comment, `CHANGELOG.md` | Correction and entry | As above | CR-001 |

## Durable Design / Runtime Knowledge Promoted

Nothing beyond what implementation wrote: the mirror, its installation, checks, recovery and removal are in `RELEASE.md`,
"Download mirror".

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Linux system downloaded from GitHub only; a break restarts the part | GitHub or the mirror (mainland China only); goes on at the same byte | `electron_packaging.md`, `RELEASE.md` |

## Round 2: the address and the real server

- Implementation moved the address to `www.niuzhirui.tech` in the guide, the site file and the website (IR-002).
- The guide worked as written on the real server; `evidence/DEL-02-mirror-web-install.log`. No further change.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: merge and release.
