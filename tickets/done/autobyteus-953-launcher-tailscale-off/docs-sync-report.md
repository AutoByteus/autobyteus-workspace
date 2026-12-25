# Docs Sync Report: autobyteus-953

## Scope

- Ticket: `autobyteus-953-launcher-tailscale-off` (`task_size=Small`, `architectural_risk=Low`; direct route, independent reviews `Not Applicable`).
- Trigger: API/E2E `Pass`, round 1 (`API-REV-001`).
- Bootstrap base reference: `origin/personal` `6a569d8bd7`.
- Integrated base reference used for docs sync: `origin/personal` `6a569d8bd7` (fetched again at delivery start; not moved).
- Post-integration verification reference: nothing to rerun for the base; the README readers were rerun after the docs edits (`evidence/DLV-01-readme-readers-and-licensing.log`).

## Why Docs Were Updated

- Summary: two sentences about where a Docker node's port is published did not match the launcher.
- Why this should live in long-lived project docs: who can reach a node is decided by these addresses.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `README.md` (Docker server section) | says where the port is published | `Updated` | said "on every network interface"; wrong since before this ticket. The stale "Add Remote Node" sentence after it is FU-006 |
| `autobyteus-server-ts/docker/README.md` | publishing and access-code text | `Updated` | implementation added the Tailscale on/off sentences; delivery fixed the `new-container` line of the command list |
| `autobyteus-server-ts/docs/design/node_access_model.md` | NA-4, NAS-27, the status table | `No change` by delivery | implementation updated all three |
| `docs/android_mobile_access.md` | says the address is published "when Tailscale runs here" | `No change` | accurate |
| launcher help (`bash/core.sh`, `powershell/Core.ps1`) | says "when Tailscale runs" | `No change` | accurate |
| `TESTING.md` | launcher rules and the two launcher rows | `No change` | accurate; see Proposed guide fix |
| `DESIGN.md` | no launcher or Tailscale statement | `No change` | |
| `RELEASE.md` (Deployment) | how a launcher change reaches users | `No change` | accurate; used as written |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `README.md` | correction | published on `127.0.0.1` and, while Tailscale runs here, its address; every interface only with `--allow-local-network`; `access-code` after switching Tailscale | matches `publish_addresses` |
| `autobyteus-server-ts/docker/README.md` | precision | "while Tailscale runs here" in the `new-container` line | matches the changed behavior |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| Tailscale address detection | the CLI names the address while Tailscale is off; only an address a network interface has is published | `design-spec.md`, `investigation-notes.md` | `node_access_model.md` (NA-4), by implementation |

## Removed / Replaced Components Recorded

`None`.

## Proposed Guide Fix (not applied)

- `TESTING.md`, row "Docker launcher on Windows": it could name the Tailscale-address step and that its "Tailscale on" part is skipped without `SMOKE_TAILSCALE_ADDRESS`. Not changed: the requirements keep the project rule files out of this ticket.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: repository finalization.
