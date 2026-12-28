# Docs Sync Report: autobyteus-944

## Scope

- Ticket: `autobyteus-944-pair-over-local-network`
- Trigger: delivery after test-code review CRR-002
- Bootstrap base reference: `origin/personal` `3060fe3960`
- Integrated base reference used for docs sync: `origin/personal` `3060fe3960` (unmoved)
- Post-integration verification reference: not needed, already current

## Why Docs Were Updated

- Summary: implementation updated the behavior docs; delivery checked them against the code and added one user-visible consequence that only the ticket documents held.
- Why this should live in long-lived project docs: a saved local address is never switched to the private network. Without saying so, a later change or a support answer could assume a fallback.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Nodes page | Updated | Implementation's changes match the store and connector; one sentence added by delivery |
| `autobyteus-server-ts/docs/modules/private_network.md` | Found lists, announcer, browser, new route | No change | Updated by implementation |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | Order of offered addresses | No change | Updated by implementation |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NA-5, NAS-55 | No change | Updated by implementation |
| `GLOSSARY.md` | Access code | No change | Updated by implementation |
| `docs/design-cases.md` | Case 64 | No change | Written by the Solution Designer; the number is free on the base |
| `README.md`, `autobyteus-server-ts/README.md`, `autobyteus-server-ts/docker/README.md`, `docs/android_mobile_access.md` | Access-code and pairing statements | No change | Still accurate; the Docker launcher's code is unchanged |
| `DESIGN.md` | Project rules | No change | No rule or component it describes changed |
| `TESTING.md` | Testing guideline | Needs follow-up | No recipe for behavior needing two computers on one network (recorded by API/E2E). Its owner is API/E2E; delivery did not add a rule |
| `RELEASE.md` | Release guide | No change | No release step changed |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Delivery addition | The row's address is the one saved and is never switched to the other network; take the private row for a node reached from elsewhere | Durable consequence of the design (requirements, rejected scenario "fall back to the other network") |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| No network fallback | The clicked row's address is kept; nothing switches it | `requirements-doc.md`, API/E2E report notes | `autobyteus-web/docs/settings.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "A node on both networks is listed once, under the private network" | One row per network | `settings.md`, `private_network.md`, Case 64 |
| GraphQL `foundNodes` | `foundOnPrivateNetwork`, `foundOnLocalNetwork` | `private_network.md` |
| One address in an access code | A default address and `otherAddresses` | `node_access_model.md` NA-5, `GLOSSARY.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: repository finalization, no release
