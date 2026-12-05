# Handoff Summary — phone-setup-lan-self-admission

## Summary Meta

- Ticket: `phone-setup-lan-self-admission` (requested by `/project_task_manager`, run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`).
- Date: `2026-12-05`
- Classification: `task_size: Small`, `architectural_risk: High` (a security control, network admission). Route: architecture review (ARCH-REV-001 `Pass`) → implementation (IR-001) → independent code review (CRR-001 `Pass`, no findings) → API/E2E (API-REV-001 `Pass`, 97%) → test-code review (CRR-002 `Not Applicable`, no durable test changed).
- Current Status: `Delivered` (see `release-deployment-report.md`, "Final Status", for the merge commit and the user's checkout).
- Delivery branch: `task/phone-setup-lan-self-admission-20261205` in `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205`; base `origin/personal` @ `e46b225c78` (it had not moved: branch already current, nothing integrated); production commit `4fd17ba4e0`.
- Delivery round: `DR-001`.
- Release decision: `No release`. One is available when the user asks: the fix lives in the server, so installed apps and the Docker image get it with the next `v*` tag. Nothing for users to do.

## Delivery Summary

- **The defect:** Phone Setup → "Same Wi-Fi or LAN" said "This computer isn't on a Wi-Fi or LAN network" on a Mac with working Wi-Fi, whose network the owner had not yet allowed. The panel decides a way is ready only when this computer's own request to that way's address answers with the node ID. That request (`http://192.168.2.92:<port>/rest/remote-access/status`) arrives with client address = local address = the Wi-Fi address, not loopback, and the node's network admission, which counted only loopback as "this computer", refused it with 403 `NODE_NETWORK_REFUSED`. The Allow control appears only for a ready way, so the first Wi-Fi setup could never start (since autobyteus-437). Reproduced and measured by the Solution Designer (probe P-1) on the base; the installed `1.5.15-beta.10` has the same code.
- **The fix:** `NetworkAdmission.matches` (`autobyteus-server-ts/src/node-access/services/network-admission.ts`, one method, +7/−2) admits "this computer" when the client address is loopback, **or** equals the connection's own (normalized) local address. The `localAddress` normalization is hoisted once and the Tailscale rule reuses it. Another device on a not-allowed network has client ≠ local and is refused as before; a credential is still required on every non-exempt endpoint (NA-1). No frontend, API or data change.
- **Tests:** new unit case `NAS-62` (client = local admitted in IPv4, mapped-IPv6 and mixed forms with the network not allowed; a neighbor `192.168.2.40` → `192.168.2.10` still refused) plus a fail-closed extension. They fail on the base and pass with the fix.
- **Docs:** Node Access Model NA-3 restated and NAS-62 added; design case 40; one sentence in `autobyteus-web/docs/remote_access.md` (delivery). See `docs-sync-report.md`. `release-notes.md` holds one user-facing fix for the next stable release.

## Verification Summary

- Verified from evidence by delivery (no user check needed): AC-001 to AC-006 `Proven`; the table is in `release-deployment-report.md`. I opened the red-first run on the base (2 failed), the unit folder (46/46), the built-node curl at the Wi-Fi and Tailscale addresses (200 with the node ID, no allowed-network file), the isolated-desktop journey result and its screenshot ("This computer is on a Wi-Fi or LAN network.", enabled "Allow and show QR code"), and the whole server E2E logs (637 passed; the 3 failing files named a missing build prerequisite and passed on the rerun).
- Integrated state: the base had not advanced, so the validated state is the final state; production code, tests and design docs are unchanged since `4fd17ba4e0`.
- Not tested: a second physical device on the same Wi-Fi (BEH-003 live; unit-proven), non-macOS systems (RSK-001), and a remote node on another computer (FU-001, out of scope).

## Residual Risks

- **RSK-001:** "client address = local address for a self-connection" was measured on macOS only. Where another OS picks a different source address, the new rule would not match and behavior stays as before (no new exposure, no regression). Open, low.
- **Live second-device refusal (BEH-003):** covered by unit tests and by the code (client ≠ local cannot match the new condition); not tried with a second device. Open, low.
- **Spoofing argument (reviewed):** a remote device cannot complete a TCP connection with this computer's own address as its source (the reply is delivered locally), and a local program already reaches the node as this computer over loopback; residual R-3 (zone-stripped compare) is not reachable on the IPv4-only listener.

## Follow-ups

None of these is part of this ticket; the Solution Designer sends them (`follow-ups.md`, "Sent" column empty).

- `FU-001` (Solution Designer, not urgent): Phone Setup for a node on another computer is refused until its own network is allowed.
- `FU-002` (Solution Designer, high priority, not urgent): the iOS app's pre-pairing check to a plain-`http://` IP node is blocked by App Transport Security, so every http way fails on iOS ("Can't reach <node>"), including Same Wi-Fi or LAN. **This ticket's fix works for Android and the desktop; on iOS, FU-002 limits what the user sees after it.**
- `FU-003` (Solution Designer): a Docker node registered with its URL as its name shows "Can't reach http://localhost:8001" on the phone.
- `FU-004` (Solution Designer): Phone Setup proposes a Tailscale Serve https port the user already uses for something else.
- `FU-005` (delivery): `RELEASE.md` names ticket branches `codex/<ticket-name>`; the bootstrap now creates `task/<ticket-name>-<date>`.

## Paths

- The three uncommitted ticket files the code reviewer reported were checked before committing: `follow-ups.md` (FU-002 to FU-004), the `investigation-notes.md` source row and `docker-node-ios-reach-findings.md` are the Solution Designer's own (they name it as the author); committed as written. Evidence they cite: node IDs and addresses already appear in `tickets/done` on `origin/personal`; the Secret Gate scanned the range.
- Generated `*/dist/` folders (untracked, build output) were not committed (`RELEASE.md`: never commit build output).

## Release

- No release requested. Nothing needs to be done by users.
