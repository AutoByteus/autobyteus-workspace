# Handoff — phone-setup-followups (SR-006)

- Classification: `Architecture Design Complete`, `task_size: Medium`, `architectural_risk: High` (iOS ATS relaxation for four private ranges; a new owner route; the node runs a new host program, read-only; a release-workflow step that adds loopback aliases on the runner)
- Route: `/architecture_reviewer` (handoff rule: architectural_risk=High)
- Requested by: `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`)
- Worktree: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205`, branch `task/phone-setup-followups-20261205`, base `origin/personal` @ `b441ecbb5c`, finalization target `origin/personal`. Nothing committed yet; the ticket documents are untracked in the ticket folder.
- Ticket folder: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205/tickets/in-progress/phone-setup-followups/`

## Original request

Bundle the five follow-ups of `phone-setup-lan-self-admission` (merged `77c1ff0bc6`) into one delivery. In this ticket they are PFU-001…PFU-005:
- **PFU-002 (high priority):** iOS ATS exceptions for the trusted private ranges, ATS fully on for everything else; confirm on a physical iPad or a simulator.
- **PFU-004:** Tailscale Serve port check before proposing a port; readiness at the port actually serving the node.
- **PFU-003:** phone-facing node name that is not a bare address.
- **PFU-005:** RELEASE.md branch pattern and main-checkout path.
- **PFU-001:** remote-node first LAN setup; reproduce first, and ask before choosing a new trust model.

## Result

- Requirements: REQ-001…REQ-010 approved by the Solution Designer within the direction (user informed). REQ-011 (PFU-001) waits for the user (DEC-008, recommendation A); it is **not** part of this design. If the user answers before implementation is handed off, it comes as SR-004 with its own design delta and review.
- Design (`design-spec.md`):
  - **PFU-002:** four CIDR `NSExceptionDomains` keys plus a contract check.
  - **Proof of PFU-002:** an in-app UI test against a fake node at loopback alias addresses (100.64.0.10, 10.255.0.10, 172.31.0.10, 192.168.255.10 must open; 203.0.113.10 must be refused). It runs on the `release-ios.yml` dispatch with publish off, red first on the base.
  - **PFU-004:** the embedded node reads `tailscale serve status --json` read-only (new owner route `GET /rest/remote-access/network/tailscale-serve`). Phone Setup uses the Serve port that already forwards to the node, else the preferred port when free, else the first free port from 8443. When the status cannot be read, Advanced shows the usual port with a caution sentence.
  - **PFU-003:** a pure name rule, e.g. "NormyMac — Docker 8001". No registry change.
  - **PFU-005:** text only.
- Evidence refinement for PFU-002: an iOS 26.1 simulator already reached `http://192.168.77.10` in tickets 574/642. So `100.64/10` (Tailscale) is the documented block. The four ranges stay explicit (DEC-002).

## SR-003: revision for ARCH-REV-001

- **AR-001 (port rule for a node with no preferred port).**
  - The design now has a `Design Decisions` section. D-4 holds the port rule as a table: each Serve state (mapping exists / no mapping / range exhausted / unreadable) against preferred port present or absent.
  - The absent case is a Docker node registered at this computer's non-loopback address (MP-001). It gets the first free port from 8443, or 8443 with the caution sentence when Serve is unreadable. It is never given 443.
  - This rule is recorded as requirements DEC-010 with a new AC-015 and clarified REQ-005/006. It was approved within the direction.
  - Types: `preferredPort: number | null`, `{ port: number; portUnconfirmed: boolean }`, and `composeConnectionWays({ tailscaleHttpsPort: number })`, with no `null`. `remote` passes 443 explicitly, so its candidate stays `https://<name>`.
  - The tie-break: when several ports forward to the node, use the preferred port if it is among them, else the lowest.
  - New validation rows, an example and test rows cover this.
- **AR-002.**
  - D-1…D-5 are now defined.
  - D-5 is the name-rule table: embedded, `local_container`, remote, and remote in a container, which gets "Docker <port>". It also defines `isAddressLikeName` and the cases with no port or no report.
  - The `node-network-service.ts` l.94 class comment is added to the removal plan.
  - The store flag is renamed `tailscaleServePortUnconfirmed`.
- **The five recommendations, all adopted.**
  - A host-side `curl` precheck of every alias, with its evidence kept.
  - An escalation trigger if `203.0.113.10` opens.
  - The tie-break above.
  - The AC-004 check: `ios-release-contract-check.py --repo-root` on five mutated temp copies.
  - `check_transport_wiring` also requires the smoke's `-skip-testing`.
- Classification unchanged: `Medium` / `High`.

## SR-004: transport-check diagnostics (implementation `Unclear`)

- **What failed.** The red-first run `47503431123` failed in `ios-transport-check.sh`'s host precheck. The host's `curl` to its own `lo0` alias `100.64.0.10` timed out. The alias was added (the script runs under `set -e`) and the fake node had started. The other four aliases were never tried.
- **What is not known.** The cause is not established (investigation P-6). Two explanations fit:
  - H1: the runner's firewall silently drops these connections; every alias would fail.
  - H2: the runner's network routes `100.64/10`; only that alias would fail.
- **What D-2 now says.**
  - The precheck tries every alias and writes diagnostics on failure: per-alias result, `ifconfig lo0`, routes, firewall state and the fake node's log.
  - One diagnostic dispatch, then the first matching outcome:
    - **O-1 (H1):** allow the fake node's interpreter through the firewall, in CI only, then dispatch again.
    - **O-2 (H2):** use another `100.64/10` address that no runner route covers.
    - **O-3 (anything else):** return `Unclear` with the evidence.
- Requirements are unchanged, and the completed PFU-003/004/005 work stands.
- **PFU-001.** The user approved DEC-008 option A on 2026-12-06 ("i trust your reasonable suggestions") and is having it explained step by step. It comes as SR-005 with its own design delta and review.

## SR-005: PFU-001, Allow on a network refusal (D-6)

- **Approval.** The user approved DEC-008 option A (2026-12-06). REQ-011 is rewritten, with AC-016…AC-020 and DEC-011: the allow is taken back when the address is not confirmed.
- **Evidence (P-7).** The user's screenshot shows the dead end on his own Mac:
  - the installed beta.10 lacks the self-admission merge;
  - his node answers 403 `NODE_NETWORK_REFUSED` at `192.168.2.92`;
  - Phone Setup says "isn't on a Wi-Fi or LAN network" with the button disabled.

  A remote non-container node goes through the same code path. Admission (P-8): a container admits every arrival, and an allowed network admits its own subnets.
- **Design D-6 (web only).**
  - `checkAddresses` uses the existing `probeNodeIdentity`, which reads `network_refused`.
  - A pure `wifiAllowOffer` decides when to offer the allow (kind-agnostic).
  - On "Allow and show QR code": `allowThenConfirm` allows the network, re-checks (up to 3 rounds, 1 s apart), then shows the QR code or takes the allow back.
  - New status text and a failure sentence, en and zh-CN.
  - No server change.
- The rest is unchanged: SR-004 (iOS diagnostics) continues in implementation, and PFU-003/004/005 are implemented.

## SR-006: the ATS proof without reachability (implementation `Unclear`, D-2 O-3)

- **What the run showed.** The diagnostic run `47618063469`: all five lo0 aliases timed out from the host. The firewall and pf are disabled, and every route goes to `lo0` (P-9). Neither O-1 nor O-2 applies. Local network privacy for the launch-agent runner is plausible but not shown.
- **New D-2.** It proves ATS's own decision instead of reachability. ATS refuses with -1022 before any connection.
  - A new hosted unit-test target, `AutoByteusMobileAppHostedTests` (`TEST_HOST` = the app), runs inside the app process with the app's `Info.plist`.
  - `TransportSecurityPolicyTests` sends one GET per URL to port 9 and asserts -1022 or not:
    - must not be refused: `100.64.0.10`, `100.127.255.10`, `10.255.0.10`, `172.31.0.10`, `192.168.255.10`;
    - must be refused: `203.0.113.10`, `100.128.0.10`, `ats-check.autobyteus.example`.
  - It runs red first in the core-test step (`-only-testing`).
  - The alias machinery is removed from the branch: the transport script, the UI test, its keys, the smoke skip and the workflow step.
  - `check_transport_wiring` and the AC-004 mutations are updated.
- **Requirements.** AC-001…AC-003 now state the ATS decision (DEC-012, an evidence decision); AC-005 keeps the end-to-end device check.
- D-6 (PFU-001) is implemented and validated (IR-003), and PFU-003/004/005 stand.

## Documents

- `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001: duplicate node ID on `normymac-1`), this file.
- Prior ticket (read-only): `/Users/normy/autobyteus-org/autobyteus-workspace/tickets/done/phone-setup-lan-self-admission/` (`follow-ups.md`, `docker-node-ios-reach-findings.md`).

## Open risks

- RSK-001: CIDR keys on early iOS 17.x releases.
- RSK-002: the Serve JSON on other platforms, or Linux permissions. Either one only gives `unreadable`, which is safe.
- RSK-003: `100.64/10` is also carrier-grade NAT space.
- Escalation triggers: see `design-spec.md` → Task Size And Architectural Risk. They cover: `100.64.0.10` opening on the base; `203.0.113.10` opening at any point; the loopback aliases or the host precheck failing; a different Serve JSON shape on another platform; any need to change admission or the pairing URL policy.
- DEC-008 pending (user).

## Route record

- 2026-12-05: DEC-008 decision request sent to `/project_task_manager` (delivered).
- 2026-12-05: sent to `/architecture_reviewer` (run `architecture_reviewer_692ae3e3d4c940a682c1406d54becdf8`), DELIVERED.
- 2026-12-05: ARCH-REV-001 Fail (AR-001, AR-002) → SR-003 revision; re-sent to `/architecture_reviewer`.
- 2026-12-05: ARCH-REV-002 Pass (`design-review-report.md`); the reviewer routed to `/implementation_engineer` with notes N-1, N-2.
- 2026-12-06: implementation `Unclear` (PFU-002 host precheck) → SR-004 (D-2 diagnostics and outcomes); sent to `/architecture_reviewer`.
- 2026-12-06: ARCH-REV-003 Pass for SR-004 (no findings); the reviewer routed to `/implementation_engineer` with R-5 (pfctl state) and R-6 (allow the resolved interpreter, or turn the firewall off on the ephemeral runner).
- 2026-12-06: the user asked for a new release of the already-merged work (the installed 1.5.15-beta.10 lacks merge 77c1ff0bc6; the embedded node answers 403 at 192.168.2.92). Sent to `/project_task_manager` at the user's request. Not part of this ticket.
- 2026-12-06: the user moved the release to another team through the PTM; our delivery engineer stopped without tagging.
- 2026-12-06: SR-005 (PFU-001, D-6) sent to `/architecture_reviewer`.
- 2026-12-06: ARCH-REV-004 Pass for SR-005 (no findings; MP-003 handled by DEC-011); the reviewer routed to `/implementation_engineer` with N-3. R-7 applied: DS-005 arrow chain added (form only).
- 2026-12-06: implementation IR-002 `Unclear` (D-2 O-3) and IR-003 (D-6 done) → SR-006 (new D-2, DEC-012); sent to `/architecture_reviewer`.
- 2026-12-06: ARCH-REV-005 Pass for SR-006 (no findings; MP-004 covered by the escalation trigger); routed to `/implementation_engineer`. R-8 applied: three stale design lines corrected.

## Next expected action

The implementation engineer runs the new red-first dispatch, adds the plist change and the contract check; then code review, API/E2E and delivery. The Solution Designer waits for a downstream return or the `Delivery Completed` receipt.
