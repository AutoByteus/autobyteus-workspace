# Docs Sync Report — autobyteus-661 (Private Network, Tailscale first)

## Scope

- Ticket: `autobyteus-661-private-network` (Project Task autobyteus-661; requested by `/project_task_manager` for the founder). `task_size: Large`, `architectural_risk: High`; reviewed route.
- Trigger: the Solution Designer's "WHOLE READY" (2026-12-01): workspace `f237ef2e45`, `AutoByteus/autobyteus-network` `cd8421a`, `AutoByteus/autobyteus-extensions` `5c6380a`. Delivery's base refresh found three conflicts with 64 new commits and sent them to implementation as a Local Fix (`delivery-base-refresh-request.md`); the resolution came back as merge 4 (`532a917b52`) with CRR-049…051 and API-REV-020. This is delivery round `DR-002`.
- Bootstrap base reference: `origin/personal` `80420a8bf6` (2026-11-26, the ticket's first commit).
- Integrated base reference used for docs sync: `origin/personal` `fb362a7e57`, integrated into the ticket branch by merge 4 `532a917b52`; the branch was 0 commits behind when docs sync started (fetched 2026-12-01 21:2x UTC).
- Post-integration verification reference: head `a9c73e6ec5` (code `143bb50790`). API/E2E round 18 (API-REV-020, Pass 94%) and delivery's own run (below): server typecheck production errors 0, test-file errors 969 in 298 files (baseline 969 in 298); web typecheck production errors 0, test-file errors 85 in 35 (baseline 85 in 35); `codegen:check` "`generated/graphql.ts` is current"; `components/settings/nodes` AddNodePanel and NodeSections specs 9/9; server `tests/app-data-migrations`, `tests/unit/app-data-migrations` and `tests/architecture` 95 files, 771 tests; `check_licensing.py` and `check_repository_artifact_hygiene.py` pass. Logs: `evidence/delivery/`.

## Why Docs Were Updated

- Summary: the ticket replaces the invite and shared-secret pairing and the collaboration switch with node keys, grants and Accept; adds the Private Network extension and the network program, discovery, the access code and Controlled by, and rebuilds Manage Nodes. Most module and design documents were written with the slices by their owners; delivery checked each against the code on the integrated state, fixed what the final state made stale, and added the two passages the code reviewer listed (CRR-045, CRR-047, CRR-051).
- Why this should live in long-lived project docs: the next change to Manage Nodes, pairing, the node access model, phone access or the release order starts from these documents, not from the ticket.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | the project's design rules: node access, extensions contract (rule 13, second exception of rule 9), pairing | No change | No rule or example named the removed switch, invite or shared secret; rule 13's example credits the contract probe, not this ticket. The node-access paragraph ("pairing, the desktop's connection to nodes") already points at the Node Access Model, which the ticket updated. |
| `TESTING.md` | testing guideline: pairing helper wording, the Windows launcher layer, the isolation rules | No change | The ticket's own edits (nodes paired with a grant; the "Docker launcher on Windows" layer and Rule 11; no setup code, grant or node key in evidence) are accurate on the integrated state. One discrepancy belongs to API/E2E's document: isolated-desktop launches reach the macOS Keychain under a fresh `HOME` (FU-661-12, recorded by API/E2E and code review; autobyteus-623's isolation rule). |
| `RELEASE.md` | release guide: the extensions section and the release order | Updated | New section "AutoByteus Network program" (below). |
| `GLOSSARY.md` | vocabulary: peer, node key, pairing grant, access code, Private Network | No change | Updated by the ticket; matches the code. |
| `autobyteus-web/docs/settings.md` | Manage Nodes (sections), the page the ticket rebuilt | Updated | The code reviewer's two passages; the stale pre-661 switch wording (below). The add band's text was already merged (685 and 661 rules joined by merge 4). |
| `autobyteus-server-ts/docs/modules/private_network.md` | the module the ticket created | Updated | One row: the exempt status route still answers the node ID while "Visible on my private network" is off (code review T-4 C-03, carried to delivery). |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | peer tools' refusal when remote collaboration is off | Updated | It still said the tools need "this node's remote collaboration switch on"; the switch is gone. |
| `autobyteus-web/docs/remote_access.md` | the Network Model of Phone Access | Updated | It said AutoByteus "never installs, runs or configures Tailscale or any other network software". |
| `autobyteus-server-ts/docs/modules/extensions.md`, `remote_collaboration.md`, `sandboxes.md`, `credential_proxy.md`, `docs/modules/README.md`, `docs/design/node_access_model.md`, `docs/design/collaboration_model.md`, `autobyteus-server-ts/README.md`, `autobyteus-server-ts/docker/README.md`, `docs/android_mobile_access.md` | written by the slices | No change | Spot-checked against the code: the extension contract's `openUrl` (`ExtensionPageFrame.vue`, `externalLinkIpc.ts`, `extensionPageBridge.ts`); the launcher's "Paste this access code in Manage Nodes > Add node > Access code:" line in the bash and PowerShell launchers and their tests; NAS-50/NAS-51 test titles; DS-7's "Any request of a desktop window … (page loads, fetch, WebSocket)". |
| `autobyteus-network` `README.md` (second repository) | the program's contract | Updated | The hand-over line says the caller's address, IPv4 or IPv6 (below). |
| `autobyteus-extensions` `README.md` (third repository) | the extension's release order | No change | It already holds the order (program, pin, package, catalog, app) and the developer override. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-web/docs/settings.md` | Add | Layout: the other Manage Nodes parts (This node's private-network line and access-code panel, Asking to pair, both Found lists, Pair by address and its outgoing requests) lay out by their card's width, stacked below 36 rem of the card and side by side from 36 rem, with the files that hold the container queries. | CRR-045/CRR-047: F-PC-01 fixed; the page described only the rows' 48 rem rule. |
| `autobyteus-web/docs/settings.md` | Correct | A row's one line by priority: a node this node is not paired with gets information only, no button ("Agents here can't work with {name} yet."); the action is the row's Pair or the Needs-connecting notice's Connect (UI-001). The old list (`[Turn on]`, `[Turn on there]`, `[Register this node there]`) and "with this node's switch off, rows show no warnings" are gone: `nodeRowStatus.ts` has no switch and no such fixes. | UI-001 (CR-PC-02); the switch was removed by D-4. |
| `autobyteus-web/docs/settings.md` | Correct | "When nodes are asked": no "whatever this node's switch says", no "every row when the switch changes"; the window reads the other node's peers, not its switch. The connector paragraph now names the real plans (Pair: one `pair` step after removing a half pair; Unpair and Remove: remove here, remove there, remove from the list) and the stop rule (`STOP_ON_FAILURE`: Pair stops at the first failure; Unpair and Remove carry on); `resolvePeerAddress` and "a side whose switch is off" are gone (no such function). | The text still described the pre-661 connector. |
| `autobyteus-server-ts/docs/modules/private_network.md` | Add | Routes table: `GET /rest/remote-access/status` (exempt) answers the node ID over the private network also while Visible is off; Visible switches discovery (`info`), not this route. | Carried from code review T-4 C-03 (REQ-005 as written). |
| `autobyteus-server-ts/docs/modules/agent_tools.md` | Correct | Remote collaboration is a host composition, not a node switch: the standalone application host answers the "turned off" refusal; nodes collaborate exactly with the nodes they are paired with. | The switch was removed (D-4); the refusal text still exists for hosts that compose none (`REMOTE_COLLABORATION_OFF_DISCOVERY`). |
| `autobyteus-web/docs/remote_access.md` | Correct | Phone Access never installs or runs network software and never touches the computer's Tailscale app; the optional Private Network extension is separate and not a way to connect; a phone with the Tailscale app on the same tailnet reaches such a node at its private address. | The old sentence "never installs, runs or configures Tailscale or any other network software" would now contradict the extension. |
| `RELEASE.md` | Add | "AutoByteus Network program" (Workflow Reference): the repository and its two workflows, the release order (program, SHA-256 pin, package, catalog, app), what is checked before the program release (CI on three operating systems; the build tags `ts_omit_logtail,ts_omit_peerapiserver`, with the refuse-to-start guards; `THIRD_PARTY_NOTICES.txt` in every archive), no licence file (the founder's decision). | A third repository now takes part in a release; the guide had only the extensions repository. Additions only. The founder has not confirmed these wordings. |
| `autobyteus-network/README.md` | Correct (other repository, commit `25f22aa`, README only) | The hand-over line's `ip` is the caller's private address: `100.x.y.z`, or `fd7a:…` for an IPv6 caller. | API/E2E O-1 (T-2): an `fd7a:` connection carries the caller's IPv6 address. No code changed; CI re-ran on the branch. |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Pairing model | Node keys, grants, Accept, signed requests, machine rule; no switch, no shared secret | `design-spec.md`, `pairing-contract.md` | `docs/design/node_access_model.md`, `docs/modules/remote_collaboration.md`, `GLOSSARY.md` (written by the slices; checked) |
| Private Network | Extension, network program, caller hand-over, relay, visibility switches, discovery, the status-route residual | `design-spec.md`, `private-network-types.md` | `docs/modules/private_network.md`, `docs/modules/extensions.md` |
| Manage Nodes | Sections, card-width layout, one action per row, UI-001, the add band, Controlled by, access codes | `design-spec.md` (UI-001), the approved Product design | `autobyteus-web/docs/settings.md` |
| Release order across three repositories | program, pin, package, catalog, app; no licence file; build tags | `staged-plan.md`, program and extensions READMEs | `RELEASE.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Peer invite text (`abpi_…`) and the shared peer secret (HMAC) | Node keys, one-time pairing grants and Accept | `GLOSSARY.md`, `node_access_model.md`, `remote_collaboration.md` |
| `ENABLE_REMOTE_COLLABORATION` and the collaboration switch (rows, capsule, add form) | A node collaborates exactly with the nodes it is paired with; the key is deleted by the migration `20261201_peers_to_node_keys` | `remote_collaboration.md`, `settings.md`, `agent_tools.md` (this sync) |
| `setup-code` (launcher, CLI, socket) | `access-code` (`abps_…`), carrying the node and its address | `docker/README.md`, `node_access_model.md`, `GLOSSARY.md` |
| `NodeCollaborationSwitch.vue`, the old Remote Collaboration tab and rows' Turn on / Register steps | Manage Nodes sections; Pair / Unpair; one notice shape | `settings.md` |
| "AutoByteus never runs network software" | Phone Access never does; the optional Private Network extension runs AutoByteus's own userspace program | `remote_access.md` (this sync) |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: write `handoff-summary.md` and `release-notes.md` (done), archive the ticket, commit, Secret Gate, push the ticket branch, finalize into `origin/personal`.
- Notes: no follow-up was needed for a document this ticket changed. Follow-ups recorded by other roles (FU-661-01…15) are listed in `handoff-summary.md`; delivery added FU-661-16 (below).

## Discrepancies Found And Where They Go

- **FU-661-16 (new, delivery):** AC-010 ("Opens the node, phone access works") was proven by the founder's phone reaching the node's private address on home Wi-Fi and on 4G (`GET /rest/health` answered, admission through the program's hand-over). The phone page and a credentialed phone request over that address were not exercised; after admission they are unchanged Phone Access. Check them on the founder's phone when the first release exists. Not a blocker (see the verification in `release-deployment-report.md`).
- A tracked repo-root `frontend-execution-evidence/` still holds old logs naming removed files: evidence, not documentation; ignored.
