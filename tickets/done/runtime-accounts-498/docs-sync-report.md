# Docs Sync Report — runtime-accounts-498

## Scope

- Ticket: `autobyteus-498` (`runtime-accounts-498`), Large / High, reviewed route
- Trigger: Code Reviewer, CRR-012 Pass, after API-REV-003 Pass
- Bootstrap base reference: `origin/personal`; merged base `4f85e08da4`
- Integrated base reference used for docs sync: `4f85e08da4` (DR-001), then `13c0022855` (DR-002, merge `5f5712e902`)
- DR-002 check of the new base commits (autobyteus-896, phone Team member change): the only long-lived doc both sides changed is the web `settings.md`; it merged cleanly and reads correctly. No further doc change
- Post-integration verification reference: `release-deployment-report.md`, Verification Checks

## Why Docs Were Updated

- Summary: the branch already updated `GLOSSARY.md`, `agent_runtimes.md` and the web `settings.md`. Delivery found other module docs that still described one sign-in per runtime, or session renewal only for a lost session.
- Why this should live in long-lived project docs: renewal, Codex app-server sharing and runtime sign-in are owned by those docs; a later change would follow the old description.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `GLOSSARY.md` | New account terms; "Session renewal" | Updated | Branch terms kept; renewal entry completed |
| `autobyteus-server-ts/docs/modules/agent_runtimes.md` | Owner of runtime accounts | No change | Updated on the branch |
| `autobyteus-web/docs/settings.md` | Settings page | No change | Updated on the branch |
| `.../modules/run_history.md` | Owner of session renewal | Updated | |
| `.../modules/codex_integration.md` | App-server sharing, restore | Updated | |
| `.../modules/antigravity_cli_runtime.md` | Authentication | Updated | |
| `.../modules/grok_build_runtime.md` | Authentication | Updated | |
| `.../modules/application_orchestration.md` | Binding lifetime at a Switch | Updated | |
| `.../modules/agent_execution.md` | Lost-session restore | No change | Points to `run_history.md`, which now covers it |
| `DESIGN.md`, `TESTING.md`, `RELEASE.md` | Project rules | No change | Nothing they describe changed; the release smoke still uses the user's own sign-ins |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `run_history.md` | Addition | A change of account renews the session | Was "lost session" only |
| `codex_integration.md` | Correction | One app-server per account, sign-in revision and folder; another account's thread is never resumed | Said one per folder |
| `antigravity_cli_runtime.md` | Correction | Sign-in of the account in use; added accounts macOS only, own `HOME` | Said "the CLI sign-in" |
| `grok_build_runtime.md` | Correction | Added accounts use `GROK_AUTH_PATH`; inherited xAI credentials removed | Said the environment key is inherited |
| `application_orchestration.md` | Addition | A Switch does not end a binding | Application-facing lifecycle |
| `GLOSSARY.md` | Correction | Renewal also for another account's conversation | Term was too narrow |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Accounts, stop, hand-over | A conversation is reopened only on the account it began on | `design-spec.md`, D-8 | `agent_runtimes.md`, `run_history.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Claude and Antigravity "Sign in from its command line" | Sign in from the page, all four runtimes | `settings.md`, `agent_runtimes.md` |
| One Codex app-server per folder | Per account, revision and folder | `codex_integration.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalization and the beta release (the user's check on real accounts is done)
- Notes: documentation only; no source or test file changed by delivery.
