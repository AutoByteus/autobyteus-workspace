# Docs Sync Report — autobyteus-22 (small follow-ups: A, B, C, D.1, D.2, E)

## Scope

- Ticket: `autobyteus-22-small-follow-ups` (Project Task `autobyteus-22`); Items A, B, C, D.1, D.2, E. D.3 is not implemented (DEC-005 waits for the user).
- Trigger: validated package from `/code_reviewer` (CRR-004 Pass after API/E2E API-REV-002 Pass), 2026-12-04
- Bootstrap base reference: `4a8c53c0f4` (origin/personal at ticket start)
- Integrated base reference used for docs sync: `02f76dacb0` (origin/personal, merged in two refreshes: `6baae4664f` ← `c0f7cfe7b0`, `3fcfdcc0a2` ← `02f76dacb0`)
- Post-integration verification reference: `release-deployment-report.md`, "Initial Delivery Integration Refresh" (evidence `DEL-01`..`DEL-08`)

## Why Docs Were Updated

- Summary: the implementation already updated the two docs it owns (`agent_execution.md` for Item B including SR-004, `docs/isolated-app-instances.md` for Item E). Three other long-lived docs still described the old behaviour of Items A, D.1 and D.2.
- Why this should live in long-lived project docs: they are the module and screen references contributors and agents read for relay settings, the Nodes page and Phone Setup; leaving them stale would contradict the shipped behaviour.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | project design rules | No change | Nothing in the change contradicts it; CON-002 forbids edits without the founder's yes |
| `TESTING.md` | project testing rules | No change | Its commands worked as written for every rerun (DEL-01..08). The environment gaps API/E2E met (no `sqlite3`, no `ffmpeg`, built-server hook timeouts on the HDD) are already documented prerequisites or recorded follow-ups; CON-002 |
| `RELEASE.md` | release guide | No change | One mismatch recorded, not edited (CON-002): it names ticket branches `codex/<ticket-name>`; this ticket's branch is `fix/autobyteus-22-small-follow-ups` (see the release report's deviations) |
| `autobyteus-server-ts/docs/modules/agent_execution.md` | Item B, SR-004 | No change (already updated by the implementation) | Describes the shared texts, each runtime's path and the launch check's `signed_out` verdict as delivered; merged cleanly with the base's autobyteus-688 edit of another section |
| `docs/isolated-app-instances.md` | Item E | No change (already updated by the implementation) | Linux sandbox section matches API-10's run |
| `autobyteus-server-ts/docs/modules/credential_proxy.md` | Item A | Updated | Said nothing about saving the login-token settings |
| `autobyteus-web/docs/settings.md` | Item D.1 | Updated | Named the notice but not its hint |
| `autobyteus-web/docs/remote_access.md` | Item D.2 | Updated | Said a Docker node on this computer is one reached on loopback only |
| `GLOSSARY.md`, `autobyteus-server-ts/docs/modules/secret_management.md` | mention `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKENS` | No change | They describe what the switch does, which is unchanged |
| `autobyteus-server-ts/docs/design/node_access_model.md` | "Needs connecting" states | No change | States and credentials unchanged; only the hint text changed |
| `autobyteus-server-ts/docker/README.md` | launcher `access-code --name` | No change | Already gives the working command; launcher unchanged |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/credential_proxy.md` | Behaviour added | New paragraph after the C1 settings table: the two login-token settings are exempt from the sensitive-name rule by exact name (`server-setting-secret-names.ts`), save and list from Settings and `updateServerSetting`, and are checked when saved with the startup messages; peer and relay list are still checked only at startup; values apply after a restart | REQ-A1/A2, BEH-A1 |
| `autobyteus-web/docs/settings.md` | Behaviour added | The Needs-connecting notice's hint: `autobyteus-docker status` (row with the node's port), then `autobyteus-docker access-code --name <node>`; the app's name is never put into the command | REQ-D1, DEC-007 |
| `autobyteus-web/docs/remote_access.md` | Behaviour corrected | "A Docker node on this computer" now also covers a container node reached at this computer's Tailscale, LAN or VPN address (`recognizeNodeKind`), with this computer's facts read from the desktop's own node | REQ-D2 |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Non-secret names that match the secret pattern | Exemptions are exact names in one owner, never a narrowed pattern (DEC-001) | requirements DEC-001, design-spec A | `credential_proxy.md` |
| Phone node kinds | `local_container` = runs in a container and reached at loopback or at one of this computer's own addresses | design-spec D.2 | `remote_access.md` |
| Not-signed-in texts | One owner (`runtime-not-signed-in-error.ts`), glossary names, run text vs launch-check detail | design-spec B, SR-004 | `agent_execution.md` (by the implementation) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Inline sensitive-name rule in `server-settings-service.ts` | `services/server-setting-secret-names.ts` | `credential_proxy.md` |
| Launch-check detail "`<Runtime>` is signed out." | `runtimeSignedOutDetail` | `agent_execution.md` |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

- Docs impact: not applicable (docs updated)

## Delivery Continuation

- Result: `Pass`
- Next delivery action: merge plan to the Project Task Manager; finalization waits for its confirmation (CON-005)
- Notes: no follow-up was needed for docs outside this ticket.
