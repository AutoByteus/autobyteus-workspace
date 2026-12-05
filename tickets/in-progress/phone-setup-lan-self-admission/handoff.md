# Handoff — phone-setup-lan-self-admission (SR-001)

- Classification: `Architecture Design Complete`, `task_size: Small`, `architectural_risk: High` (security control: network admission)
- Route: `/architecture_reviewer` (handoff rule: architectural_risk=High)
- Requested by: `/project_task_manager` (run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`)
- Worktree: `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-lan-self-admission-20261205`, branch `task/phone-setup-lan-self-admission-20261205`, base `origin/personal` @ `e46b225c78`, finalization target `origin/personal`. Implementation commit: `4fd17ba4e0` (ticket documents, the fix, its tests and evidence).
- Ticket folder: `…/tickets/in-progress/phone-setup-lan-self-admission/`

## Original request

Phone Setup → "Same Wi-Fi or LAN" says "This computer isn't on a Wi-Fi or LAN network" on NormyMac, which has working Wi-Fi (`192.168.2.92/24`, DHCP, Local Network permission ON, Tailscale connected with default route on en0). Find the cause in the source, fix it there if a code fix is appropriate and safe, validate, report. Constraint: no destructive change to the installed app or the active Tailscale/VPN session.

## Result

- **Root cause (Reproduced and Measured):** not interface detection and not a container. The embedded node runs as a host process (`…/server/dist/app.js --port 29695`, listening on `*:29695`; no `/.dockerenv`) and classifies en0 correctly. Phone Setup marks a way ready only when this computer's request to that way's address answers with the node ID. Its request to `http://192.168.2.92:29695/rest/remote-access/status` is refused by the node's own network admission: **403 `NODE_NETWORK_REFUSED`**, because admission (`network-admission.ts` l.86) counts only loopback as "this computer", and a self-connection over the Wi-Fi address arrives with client = local = `192.168.2.92` (probe P-1). The Wi-Fi network is not allowed yet (`allowed-local-networks.json` absent), and the Allow control appears only for a ready way: a deadlock on every first Wi-Fi setup since autobyteus-437 (network admission, 2026-11-08). Installed `1.5.15-beta.10` has the same code.
- **Fix designed:** network admission also treats a connection whose client address equals its local address (normalized) as this computer. Other devices on a not-allowed network stay refused (client ≠ local). Node Access Model NA-3 updated, one scenario row and one design case added. No frontend, API or data change.
- Approval: requirements approved by the Solution Designer within the Task's direction (user informed in the result message, 2026-12-05). Design approval by the user not required.

## Documents

- `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-001, remote-node variant) in the ticket folder.
- Supplement (evidence, outside the repo): `/Users/normy/normy-projects/Anna_Lernt_Deutsch/network-investigation/task-result.md`.

## Open risks

- RSK-001: self-connection source = destination measured on macOS only; elsewhere the rule would not match and behavior stays as today.
- ASM-001: the desktop's Chromium fetch reaches the node directly (confirmed by AC-003 on a built desktop).

## Route record

- 2026-12-05: sent to `/architecture_reviewer` (run `architecture_reviewer_b9aaae52ace54afaa18bdd1d45d9fac6`), DELIVERED. Progress report sent to `/project_task_manager`.

- 2026-12-05: architecture review **Pass** (ARCH-REV-001 on SR-001, no findings; `design-review-report.md`, `architecture-review-revision-record.md`). The reviewer routed to `/implementation_engineer`. Non-blocking wording suggestions R-1 (NA-3 "Why": no new party trusted) and R-2 (the design's "rules are disjoint in effect" sentence is inaccurate) are left for implementation's NA-3 edit; residual R-3 (zone-stripped compare) is Not Reachable on the IPv4-only listener.

- 2026-12-05: implementation complete (IR-001 on ARCH-REV-001; `implementation-handoff.md`, `implementation-revision-record.md`). `network-admission.ts` `matches()` now admits "this computer" by loopback or by `client address === local address` (one hoisted normalization, reused by the Tailscale rule); R-1 and R-2 applied to the NA-3 wording and the code comments. New unit case `NAS-62` added (fails on the base, passes with the fix, per the design's Change / Refactor Sequence); the whole `tests/unit/node-access/` folder (46 tests), the server typecheck and the web typecheck all pass; a node built from the branch (never the installed app, never touching the user's Tailscale session) answered 200 with the node ID at this computer's Wi-Fi and Tailscale addresses with no allowed-local-networks file present. `task_size=Small`, `architectural_risk=High` confirmed unchanged. Routed to `/code_reviewer` (handoff rule: architectural_risk=High).

## Next expected action

Independent source review by Code Reviewer, then API/E2E validation (AC-003 and the remaining criteria), per the team's handoff rules.
