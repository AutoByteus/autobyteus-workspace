# Docs Sync Report — phone-setup-lan-self-admission

## Scope

- Ticket: `phone-setup-lan-self-admission` (requested by `/project_task_manager`; `task_size: Small`, `architectural_risk: High`; route: architecture review → implementation → independent code review → API/E2E → test-code review `Not Applicable`)
- Trigger: `/code_reviewer` terminal handoff after CRR-002 (`Not Applicable`, no durable test file changed during API/E2E); chain SR-001 → ARCH-REV-001 → IR-001 → CRR-001 → API-REV-001 → CRR-002
- Bootstrap base reference: `origin/personal` @ `e46b225c78`
- Integrated base reference used for docs sync: `origin/personal` @ `e46b225c78` (fetched at the start of delivery; it had not moved, and it is an ancestor of the ticket head `04965722f9`: branch already current, nothing to integrate)
- Post-integration verification reference: none needed, no base commits were integrated. The reviewed and validated state is the integrated state: production code, tests and design docs are unchanged since implementation commit `4fd17ba4e0` (`git diff 4fd17ba4e0 HEAD -- . ':!tickets'` is empty)

## Why Docs Were Updated

- Summary: network admission now also treats a connection whose client address equals its own local address as "this computer" (loopback or own address), so Phone Setup's readiness check of this computer's Wi-Fi/LAN address is admitted before the owner allowed that network. The Node Access Model is the canonical contract for admission, and the design process records the mistake as a design case. One further user-facing doc described the readiness check without saying why it can pass on a not-yet-allowed network.
- Why this should live in long-lived project docs: DESIGN.md "Node access and security" requires a change to the request gate or to the desktop's connection to nodes to update the Node Access Model (rules and scenarios) in the same change; the design cases are the project's record of design mistakes, with their notice-it-by rule.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | Project design rules; "Node access and security" points to the Node Access Model as the contract | No change | It only names the model and requires the model be updated with a gate change; the model was updated in the same change (below) |
| `TESTING.md` | Project testing guideline; the ticket ran server unit, typecheck, whole server E2E (once per ticket) and an isolated desktop journey | No change | Every command used is documented there as written. The first whole-E2E run failed 3 files on a missing build prerequisite; TESTING.md already says "A suite that needs a prepared build output names it when it is missing" and "Run `test:integration:prepare` once per worktree" (Server E2E row, "Green server suites"), and the suite named it. No discrepancy recorded by the ticket's reports |
| `RELEASE.md` | Project release guide, read before finalization | No change (follow-up FU-005) | Nothing in it changes for this behavior. Two statements are stale (ticket-branch naming `codex/<ticket-name>`, and the main-checkout path); neither is this ticket's: FU-005 records the first, and the second is already recorded in `runtime-switch-delegated-restore` FU-002 and two earlier tickets |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Canonical admission contract (NA-3, scenario table) | Updated | By implementation, verified by delivery against the code (below) |
| `docs/design-cases.md` | Design mistake record | Updated | Case 40, by implementation; verified |
| `autobyteus-web/docs/remote_access.md` | Describes Phone Setup's readiness check and the "Allow phones on this network?" decision | Updated (delivery) | See below |
| `autobyteus-server-ts/docs/modules/mcp_gateway.md` | Says "no loopback exception: any program on this computer needs the token too" | No change | Still true: admission changed, NA-1 (a credential on every non-exempt endpoint) did not |
| `autobyteus-server-ts/docs/modules/agent_tools_mcp_server.md` | Describes a separate process-local loopback listener with its own loopback-only admission | No change | A different listener; not `NetworkAdmission` |
| `docs/android_mobile_access.md` | Says a node accepts phones only from admitted networks | No change | Still true; a phone is another device (client ≠ local) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Rule and scenario | NA-3 names "this computer" as loopback, or a client address equal to the connection's own local address; its Why column says no new party is trusted and why a remote device cannot take the address; new scenario NAS-62 (the owner's first Wi-Fi setup check; a different device on the same network still 403) | REQ-003 / AC-006; DESIGN.md requirement; verified in `network-admission.ts` l.86-92 and `network-admission.test.ts` NAS-62 |
| `docs/design-cases.md` | Design case | Case 40, "This Computer" Defined By One Of Its Addresses | The design mistake of autobyteus-437 (admission stated "this computer" by loopback only) and how to notice it |
| `autobyteus-web/docs/remote_access.md` (delivery) | Behavior note | One sentence under the connection-ways list: for the desktop's own node the readiness check is a connection from this computer to its own address, admitted as this computer even before the owner allowed the network, so the first Wi-Fi setup reaches "Allow and show QR code"; another device stays refused until allowed; link to NA-3 | The doc stated the check and the Allow decision but not how the first can pass before the second; this gap is what hid the defect. Scoped to the desktop's own node: the remote-node variant is not verified (FU-001) and is not described |

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| "This computer" in network admission | It is not only loopback: a connection to one of the computer's own addresses arrives with client = local address and is admitted; a remote device cannot complete a TCP connection with this computer's address as its source | `design-spec.md`, `design-review-report.md` (R-1), `investigation-notes.md` (P-1) | `node_access_model.md` NA-3 |
| First Wi-Fi setup scenario | NAS-62: the readiness check and its negative twin | `requirements-doc.md` SCN-001/SCN-002 | `node_access_model.md` NAS-62 |
| The design mistake | A rule that identifies a principal by an address must list every address the principal can arrive from and be run against a real server, not a mocked `fetch` | `design-spec.md` | `docs/design-cases.md` Case 40 |
| Readiness check vs allowed network | How the first check passes before the owner allowed the network | `requirements-doc.md` BEH-001 | `autobyteus-web/docs/remote_access.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| "This computer = loopback only" in NA-3 and in `matches()` | "This computer = loopback, or client address equal to the connection's own local address" | `node_access_model.md` NA-3; `network-admission.ts` l.86-92 |
| The second `normalizeClientAddress(connection.localAddress)` inside the Tailscale branch | One hoisted `local` used by both rules | `network-admission.ts` l.86, l.94 |

## Delivery Continuation

- Result: `Pass`
- Next delivery action: verification (done, see the release/deployment report), archive the ticket, finalize
- Notes: no documentation was left to a later ticket for this change. Out-of-scope observations are in `follow-ups.md`: FU-005 (delivery, release-guide branch naming). FU-001 to FU-004 were recorded by the Solution Designer (FU-002 to FU-004 come from its separate iPad/Docker-node findings, `docker-node-ios-reach-findings.md`, which the Solution Designer wrote in this ticket folder; delivery committed it unchanged).
