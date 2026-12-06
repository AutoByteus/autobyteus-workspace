# Docs Sync Report — autobyteus-737

## Scope

- Ticket: `autobyteus-737-extension-names` (Task `project_task_70edc789-f2bf-449e-b17e-3187f1ecd7ad`): name each network extension by its provider (`private-network-tailscale`), the program AutoByteus Tailscale, two startup migrations, `provider` on a paired peer, NAS-47 by provider and machine, the Nodes card listing installed providers, the "Network providers" group, rename completeness across three repositories. `task_size` Large, `architectural_risk` High; route: code review → API/E2E → test-code review → delivery.
- Trigger: the code reviewer's `Pass` of the test-code review (CRR-002, round 2, no findings) with the complete validated package.
- Bootstrap base reference: `origin/personal` @ `b441ecbb5c`.
- Integrated base reference used for docs sync: `origin/personal` @ `032c3423eca2f083c83049145a350a693c824177` (autobyteus-741, configured MCP tools across restarts), merged into the ticket branch as `e94b60c383`. Only `GLOSSARY.md` was changed by both sides; it merged without a conflict.
- Post-integration verification reference: the rerun plan in `release-deployment-report.md`, "Initial Delivery Integration Refresh".

## Why Docs Were Updated

- Summary: the extension, the program and the card changed names, the peer record gained a field, and one admission rule changed. The module docs, the node-access model, the glossary and the Settings doc state exactly those things, so they would otherwise teach the old id, the old program name and the old rule.
- Why this should live in long-lived project docs: the next ticket (autobyteus-736, a second network provider) starts from these docs: the role-not-id rule, the provider on a peer, the migrations and the two-ids history.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules (rule 7 unreadable rows, 9 the frozen extension contract, 10 ids are stored values) | No change | The ticket follows them; it adds nothing new to a rule. |
| `TESTING.md` | Testing rules for a server, web, extensions and program change; the Windows workflow | No change | It names no private-network id or program. Rule 11 is about the PowerShell launcher, not the hand-over workflow; the hand-over workflow is governed by its own header (autobyteus-661 AR-005) and its run is recorded in the delivery report. |
| `RELEASE.md` | Finalization, release order, the "AutoByteus Network program" section | **Needs follow-up (DEC-737-12)** | Lines 869, 871, 873 and 885 still name the old program, repository and package id. They are accurate until the repository is renamed and the package is released, and a rule file changes only with the founder's yes. The proposed wording is in the delivery report; delivery did not edit the file. |
| `GLOSSARY.md` | New and renamed terms | Updated (implementation) | *Private network* (the slot and the Nodes card), *Network provider*, *Tailscale extension* (with the old id and the migration), *Network relay*. The 741 entries merged beside them intact. |
| `autobyteus-server-ts/docs/modules/extensions.md` | The package contract, env override names, the extension's own section | Updated (implementation) | Section "Tailscale (`private-network-tailscale`)", the id history and the migration, `AUTOBYTEUS_TAILSCALE_PROGRAM_URL`, the role found by `provides`, never by id. |
| `autobyteus-server-ts/docs/modules/private_network.md` | The node's side of the private network | Updated (implementation) | Slot wording, the provider on the caller and on the peer connector, "(then named `autobyteus-network`)" in the sources line. |
| `autobyteus-server-ts/docs/modules/remote_collaboration.md` | The peer record and the connector | Updated (implementation) | Row `{…, machine, account, provider, …}`, `PEERS_WITHOUT_PROVIDER`, the provider on a pair. |
| `autobyteus-server-ts/docs/modules/README.md` | Index row | Updated (implementation) | "Private network". |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NAS-47 and NA-3 | Updated (implementation) | NAS-47: another machine, or the same machine ID through another provider, is refused. |
| `autobyteus-web/docs/settings.md` | The Nodes card and the Extensions page | Updated (implementation) | Installed providers only, the "Network providers" group, "Paired over {{name}}" and "{{name}} is not on", `networkProviders` found by role. |
| `autobyteus-web/docs/remote_access.md` | The private-network wording | Updated (implementation) | "Private network". |
| `autobyteus-server-ts/docs/design/data_migration_guideline.md` | The two migrations follow its checklist and its rollback section | No change | Followed as written; the migrations' own documentation sits in their headers and in `extensions.md`. |
| Extensions repository `README.md` | The package list, the release order, the update note | Updated (implementation, `390eb8d`) | `private-network-tailscale`, the 1.0.0 → 1.1.0 update replaces `autobyteus-network` 0.1.0 with `autobyteus-tailscale` 0.2.0 and keeps `state/`. |
| Program repository `README.md` | The program's name, its protocol, its environment | Updated (implementation, `c0ab487`) | "AutoByteus Tailscale", "Formerly `AutoByteus/autobyteus-network`", version 0.2.0. |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| The nine files of this repository listed above (`GLOSSARY.md`, three module docs plus the modules index, `node_access_model.md`, `settings.md`, `remote_access.md`) | Rename and rule | As in "Long-Lived Docs Reviewed" | They describe the changed names and the changed admission rule. |
| Extensions and program `README.md` | Rename | Package id, program name, release and update notes | Same. |
| Delivery's own edits to long-lived docs | None | After the integration refresh and a read of the merged files, no long-lived doc was found to be wrong or stale | The implementation's docs matched the final code; the rename search over the merged tree found only the allowed residue. |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| The app finds the network extension by its role, never by its id | `provides: "private-network"`; the label is the extension's own name | design-spec SR-001/SR-003 | `extensions.md`, `settings.md`, GLOSSARY |
| The two sealed startup migrations | Folder, package id and `state.json` key (each step recognized on a retry; both folders present: warning, both left); a peer row with a machine gains `provider` | design-spec SR-003, implementation handoff | `extensions.md`, `remote_collaboration.md`, the migrations' headers |
| A machine ID names a machine only on its own provider's network | NAS-47 and the connector check provider and machine | design-spec SR-003 | `node_access_model.md`, `private_network.md`, GLOSSARY |
| Release order across versions | App first, catalog immediately after in the same session; an older app shows a second entry | design-spec SR-004 (DEC-737-13) | `release-notes.md` (the "What you need to do" line) and the delivery report. The release guide's wording waits with DEC-737-12. |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| Extension id `private-network` (displayed "Private Network") | `private-network-tailscale` (displayed "Tailscale"), 1.1.0 | `extensions.md`, GLOSSARY |
| "AutoByteus Network program", repository `autobyteus-network`, binary `autobyteus-network`, `AUTOBYTEUS_PRIVATE_NETWORK_PROGRAM_URL` | "AutoByteus Tailscale", `autobyteus-tailscale`, `AUTOBYTEUS_TAILSCALE_PROGRAM_URL`, 0.2.0 | `extensions.md`, `private_network.md`, both READMEs |
| The card's "Set up Private Network" lead and action texts (`setup.action/actionNone/lead/leadNone`) | "No network provider is installed on this node." with "Install one in Extensions"; "Provider: {{name}}" | `settings.md` |
| A peer paired over the private network identified by its machine alone | Provider and machine | `node_access_model.md` (NAS-47) |

## No-Impact Decision

Not used: the docs changed (by implementation, checked here against the integrated state).

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verify from the evidence, record the Windows hand-over workflow run, finalize the three repositories.
- Notes:
  - **Held, the founder's yes (DEC-737-12):** `RELEASE.md` lines 869, 871, 873 and 885.
  - **For the Solution Designer's own documents, not a follow-up Task:** the design §2 checklist still says `requiredOnStartup: false`; the migration is `requiredOnStartup: true` with no `holdsBackCapabilities` (a failure is logged and retried at the next start). The code review accepted this.
  - **Noted, not a defect of the ticket:** the "Install one in Extensions" link ends in `#network-providers`, which no Extensions page code handles. The group is in view at 1440×900 without a scroll; whether a longer list scrolls to it was not tested. Recorded as `FU-737-03` in `follow-ups.md`.
