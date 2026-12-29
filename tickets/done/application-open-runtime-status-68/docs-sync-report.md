# Docs Sync Report

## Scope

- Ticket: autobyteus-68 `application-open-runtime-status-68` (Medium / High)
- Trigger: code reviewer handoff after CRR-002 (API/E2E round 1 Pass, API-REV-001), 2026-12-29
- Bootstrap base reference: `aae0b37b50`
- Integrated base reference used for docs sync: `origin/personal` `33dec7665f`, merged as `fabec34e9b`
- Post-integration verification reference: the rerun plan in `release-deployment-report.md`; `evidence/delivery/DEL-01` to `DEL-09`

## Why Docs Were Updated

- Summary: the implementation updated the long-lived documents with the code. Source review found two sentences and one code comment that still described the removed check (CR-001, Low). Delivery corrected all three in `42fba5a5e4`.
- Why this should live in long-lived project docs: a reader would otherwise expect Save or the setup view to read credentials and resolve models, which only the standalone host's start still does.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/application_orchestration.md` | CR-001; owner of readiness and issues | `Updated` | the rest of the ticket's changes match the code |
| `autobyteus-web/docs/applications.md` | CR-001; merged with the base (autobyteus-1001) | `Updated` | merged without conflict |
| `autobyteus-server-ts/docs/modules/applications.md` | changed on both sides | `No change` | merged text reads correctly |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md`, `codex_integration.md` | changed by the ticket | `No change` | the base did not touch them |
| `docs/design-cases.md` | the one merge conflict | `Updated` | this ticket's Case 92 is now **Case 94**; the base's cases 92 (autobyteus-996) and 93 (autobyteus-1001) keep their numbers, as the file's own rule says. The case text is unchanged |
| `TEST-CATALOG.md` | changed on both sides | `No change` | `pnpm check:test-catalog` passes on the merged tree |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | project rules | `No change` | the ticket changes no rule; no command in them was found broken |
| `GLOSSARY.md`, `docs/custom-application-development.md`, application SDK READMEs | searched for the removed behaviour and `cause` | `No change` | no stale statement found |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `application_orchestration.md` | correction | Saving re-resolves definitions and refuses an unusable AutoByteus model; neither Save nor `RUNNABLE` reads a key or sign-in or asks a runtime. "Host validation" of a saved model is named as the standalone host's start check | CR-001 |
| `autobyteus-web/docs/applications.md` | correction | The setup view resolves no model ID; whether the runtime still takes the model, the agent's start says | CR-001 |
| `ApplicationRequiredExtensionsNotice.vue` | comment only | no longer refers to a "Check again" of the readiness notice | CR-001. Component spec rerun: 7/7 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| No runtime check for applications | opening reads disk only; the start and the turn report | `design-spec.md` | `application_orchestration.md`, `applications.md` (implementation) |
| Remove unnecessary work before adding caches | a yes/no field computed from a file and another program | `solution-revision-record.md` | `docs/design-cases.md` Case 94 (Solution Designer) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| runtime check at opening; the notice's runtime lines, sign-in button, "Check again"; `ApplicationRuntimeSignInFix.vue` | the agent's own start and turn errors | `autobyteus-web/docs/applications.md` |
| `ApplicationLaunchIssue.cause`, the credential answer's `missing` | nothing; their only reader is gone | `application_orchestration.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: repository finalization, then a beta release.
