# Docs Sync Report: autobyteus-784, parts B, C and D

## Scope

- Ticket: `autobyteus-784-test-fixes` (task size `Medium`, architectural risk `High`, reviewed route)
- Trigger: code reviewer's handoff after API/E2E `Pass` (CRR-002, test review `Not Applicable`)
- Bootstrap base reference: `origin/personal` `402992cdf6`; last base the reviews saw: `0398aec419`
- Integrated base reference used for docs sync: `origin/personal` `9f784903c0`, merged as `ae649856f6`
- Post-integration verification reference: `release-deployment-report.md`, "Rerun plan"

## Why Docs Were Updated

- Summary: implementation had brought the two module docs in line. Delivery added one sentence to `TESTING.md`'s "Browser probes" about two shared fixtures this ticket added, as the code reviewer suggested.
- Why this should live in long-lived project docs: the same missing app-shell answers broke probes in several earlier tickets; the next probe's author should find the shared stub.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Retiring a run during its stop | `No change` | Updated by implementation; agrees with the reviewed diff |
| `autobyteus-web/docs/chat.md` | Model menu's list and side menu | `No change` | Updated by implementation; agrees |
| `TESTING.md` | Browser probes: shared fixtures | `Updated` | Commit `ddd57dfc24`, on its own |
| `DESIGN.md` | Run ownership and dependency rules | `No change` | Nothing it describes changed |
| `RELEASE.md` | Release steps | `No change` | Nothing it describes changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` | Factual sentence, no new rule | Names `fixtures/app-shell-stub.mjs` and `fixtures/full-screen.mjs` and what each does | New shared harness |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| A run whose own stop is under way stays published | Its viewers get the last events; reads say not active | `design-spec.md` | `agent_execution.md` (implementation) |
| One place for the app shell's answers in probes | Unanswered requests are named and fail the probe | `requirements-doc.md` REQ-006, DEC-004 | `TESTING.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Model menu runtime list without a scroll region, side menu inside the row | Scrolling list, side menu beside the menu | `autobyteus-web/docs/chat.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: commit, push, merge into `personal`
- Notes: none
