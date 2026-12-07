# Docs Sync Report — autobyteus-736

## Scope

- Ticket: autobyteus-736-own-vpn (the "Your VPN" network provider and the provider switch), `Large` / `High`, reviewed route.
- Trigger: the code reviewer's complete validated package (CRR-003 Pass, API-REV-001 Pass).
- Bootstrap base reference: `origin/personal` @ `4bc91e634e`.
- Integrated base reference used for docs sync: the same (`origin/personal` had not moved; the extensions `main` neither).
- Post-integration verification reference: none needed (already current).

## Why Docs Were Updated

- Summary: implementation updated the server module docs, the node access model and the glossary. It did not update the web docs, several statements about which networks a node accepts, or the peer record description; one sentence about Linux route reading did not match the code.
- Why this should live in long-lived project docs: they describe what a node admits (a security boundary), what a peer record may hold, and what the Nodes and Extensions pages do.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/modules/private_network.md` | the changed module | Updated | Linux routes: the code reads `ip -4 route show table all`, with `/proc/net/route` only as the fallback (`vpn-routes.ts`) |
| `autobyteus-server-ts/docs/modules/extensions.md` | contract version 2 | No change | updated by implementation |
| `autobyteus-server-ts/docs/design/node_access_model.md` | admission rule | No change | NA-3, NAS-64…67 updated by implementation and passed review (CR-001 wording) |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | peer records | Updated | said all three of machine, account and provider are null for a plain-address pair, with no provider-alone case |
| `autobyteus-server-ts/docs/features/remote_access.md` | admitted networks | Updated | |
| `autobyteus-server-ts/README.md` | admitted networks, access code address | Updated | |
| `docs/android_mobile_access.md` | admitted networks for phones | Updated | a code fact (admission is by client address); phones over a VPN were not tested |
| `autobyteus-web/docs/settings.md` | Nodes and Extensions pages | Updated | described only an overlay provider |
| `autobyteus-web/docs/remote_access.md` | Phone Access already has a way to connect called "Your VPN" | Updated | one sentence telling the two apart |
| `GLOSSARY.md` | new terms | No change | updated by implementation |
| `README.md`, `autobyteus-web/README.md` | general "private network" wording | No change | still true |
| `DESIGN.md` | nothing it states changed | No change | |
| `TESTING.md` | nothing it states changed | No change | the network harness stays in the ticket |
| `RELEASE.md` | extension release | No change | it points to the extensions README, which holds Your VPN's order |
| extensions `README.md` | release order and contract | No change | updated by implementation |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Behavior | routed provider card states, switch link and dialog, VPN address on the access code, "Paired over Your VPN", Found on your VPN, Extensions card behavior | the ticket's UI |
| `autobyteus-server-ts/docs/modules/private_network.md` | Correction | Linux route source | matched the code |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | Behavior | provider without a machine | new allowed combination |
| `autobyteus-server-ts/README.md`, `docs/features/remote_access.md`, `docs/android_mobile_access.md` | Behavior | the in-use VPN is an admitted network | security boundary |
| `autobyteus-web/docs/remote_access.md` | Clarification | the extension versus the way to connect of the same name | avoid confusion |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Routed providers and the switch | core owns VPN facts; the extension only keeps the choice | `design-spec.md` | `private_network.md`, `extensions.md`, `GLOSSARY.md` (implementation) |
| Admission through a VPN | private ranges only, never another interface's network | `design-spec.md`, CR-001 | `node_access_model.md` (implementation) |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "A machine is saved with its provider, and only with one" | a provider may stand alone (routed) | `remote_collaboration.md`, `private_network.md` |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: finalize both repositories; no release.
- Notes: `scripts.tests.test_docker_build_context_sources` and the launcher's README test, which read an edited README, pass (10/10, `evidence/delivery/DEL-01-readme-reading-tests.log`).
