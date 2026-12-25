# Docs Sync Report

## Scope

- Ticket: autobyteus-86 (`app-agent-model-change-86`)
- Trigger: API/E2E Pass (`API-REV-001`), direct low-risk route
- Bootstrap base reference: `origin/personal` `8fe116875f`
- Integrated base reference used for docs sync: `origin/personal` `1dd12584ed`, merged as `8581408dc1`
- Post-integration verification reference: `release-deployment-report.md`, Initial Delivery Integration Refresh

## Why Docs Were Updated

- Summary: the implementation described the new sentence in `autobyteus-web/docs/applications.md`. Delivery added the phone case that proves it (`MSP-86-1`) to that page's list of tests.
- Why this should live in long-lived project docs: the sentence and the narrowed "new work" note are current product behavior; the test list is where a later change finds the case that covers them.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | Describes application Configure on the computer and the phone | `Updated` | Matches the merged behavior |
| `DESIGN.md` | Required review | `No change` | No architecture, convention or principle changed |
| `TESTING.md` | Required review | `No change` | Its commands worked as written in every stage |
| `RELEASE.md` | Required review | `No change` | No release step changed |
| `GLOSSARY.md` | New user-visible sentence | `No change` | No new term |
| `docs/custom-application-development.md` | SDK guide; says what applications' users see | `No change` | It makes no statement about when saved agent settings apply |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/applications.md` | Behavior (implementation, `f92a00678c`) | The sentence above agents and teams, on the computer and the phone; the "new work" note is for Settings only | Current behavior |
| `autobyteus-web/docs/applications.md` | Test list (delivery) | `mobile-applications-789-cases.mjs` with `MSP-86-1` | The durable phone coverage |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Reach of Configure's agent settings | New conversations take them; existing ones keep their own and are switched in their chat | `requirements-doc.md` (REQ-001, DEC-003, DEC-004) | `autobyteus-web/docs/applications.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "Changes apply to <app>'s new work…" shown for agent and team changes (part of autobyteus-732 REQ-009) | The always-shown sentence | `autobyteus-web/docs/applications.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize into `origin/personal`, then the beta.
