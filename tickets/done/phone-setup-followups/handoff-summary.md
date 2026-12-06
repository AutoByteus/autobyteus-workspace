# Handoff Summary — phone-setup-followups

## Summary Meta

- Ticket: `phone-setup-followups` (PFU-001 … PFU-005, requested by `/project_task_manager`, run `project_task_manager_a2d457b4837443ddbcbddeed38280f64`; the five follow-ups of the merged `phone-setup-lan-self-admission`).
- Date: `2026-12-06`
- Classification: `task_size: Medium`, `architectural_risk: High` (iOS ATS relaxation for four private ranges; a new owner route that runs a host program read-only; a release-workflow step). Route: architecture review (ARCH-REV-001 `Fail`, then ARCH-REV-002…005 `Pass`) → implementation (IR-001…IR-006) → independent code review (CRR-001 `Fail`, CRR-002 `Pass`, CRR-003 failure origin `Local Fix`, CRR-004 `Pass`) → API/E2E (API-REV-001 `Fail` on API-01, API-REV-002 `Pass`, 94%) → test-code review (CRR-005 `Pass`).
- Current Status: `Delivered` (see `release-deployment-report.md`, "Final Status", for the merge commit and the user's checkout).
- Delivery branch: `task/phone-setup-followups-20261205` in `/Users/normy/autobyteus-org/autobyteus-task-worktrees/phone-setup-followups-20261205`; bootstrap base `origin/personal` @ `b441ecbb5c`; integrated base `origin/personal` @ `262545ca43` (merge commit `ef5bd7be68`).
- Delivery round: `DR-001`.
- Release decision: `No release`. The user did not ask for one, and the requirements' Non-Goals leave the release to the user. One is available when the user asks. The server and web changes ship in the next `v*` tag (desktop and Docker). The iOS change ships in the iOS app that the same tag's iOS App Store Connect Release uploads to TestFlight. Nothing for users to do.

## Delivery Summary

- **PFU-002 (iOS, high priority):** `Info.plist` allows plain `http://` to `100.64.0.0/10`, `10.0.0.0/8`, `172.16.0.0/12` and `192.168.0.0/16`, each only `NSExceptionAllowsInsecureHTTPLoads`, and keeps ATS fully on for everything else. Before, the app's status check to a Tailscale address was refused by iOS ("Can't reach <node>"). Proved on a simulator by a hosted unit test, `AutoByteusMobileAppHostedTests` / `TransportSecurityPolicyTests`, that asserts ATS's own decision (error `-1022` before any connection) for five must-pass and three must-refuse addresses. It ran red on the base (run `47624441721`: `100.64.0.10` and `100.127.255.10` at `-1022`) and green with the fix (run `47627455646`). `ios-release-contract-check.py` pins the four ranges and the test's wiring.
- **PFU-004 (server and web):** the embedded node reads `tailscale serve status --json` read-only (new owner route `GET /rest/remote-access/network/tailscale-serve`). Phone Setup's Advanced step uses the Serve port that already forwards to the node, else the preferred port when free, else the first free port from 8443; when Serve cannot be read it keeps the usual port and shows a caution. AutoByteus still never runs a Serve command that changes anything. The real read needs `TAILSCALE_BE_CLI=1`: API/E2E found that the macOS app-bundle Tailscale binary prints a GUI start failure instead of JSON under the production launch environment, so the read always returned `unreadable` until that fix (IR-006).
- **PFU-003 (web):** the QR code and phone name a node by a name that is not an address ("NormyMac — Docker 8001" for a Docker node registered as `http://localhost:8001`); the registry entry is not renamed.
- **PFU-001 (web):** on a Same Wi-Fi/LAN refusal (`403 NODE_NETWORK_REFUSED`) of a node on another computer, "Allow and show QR code" is offered; it allows the network, re-checks up to three times, shows the QR code once the node answers and takes the allow back otherwise (approved by the user as option A, DEC-008/DEC-011).
- **PFU-005 (docs):** `RELEASE.md`'s ticket-branch pattern and main-checkout path are the real ones.
- **Tests and docs:** see `docs-sync-report.md` (docs updated by implementation and by delivery) and the implementation handoff's Checks Run. `release-notes.md` holds the user-facing notes for whichever release carries this.

## Verification Summary

- **Verified from evidence by delivery; no user check needed.** The proof table is in `release-deployment-report.md`, "Verification". What I opened: the API/E2E execution report and its rerun log (the real route returns `read` with all five real Serve mappings, equal to `tailscale serve status --json` run directly, under a hand-built copy of the production environment with no `SHLVL`); the two iOS CI runs' logs (red on `eb5730d7de`, green on `02f05e518a`, both read from GitHub Actions by me; the outcome list shows the four private ranges at `-1001` and the three must-refuse addresses at `-1022`); the contract check's mutation results in the implementation handoff; the store and component test names for D-4, D-5 and D-6.
- **Integrated state:** `origin/personal` had advanced 42 commits (beta.11, autobyteus-732 and others). Merge conflict only in `RELEASE.md`. Reruns by impact on the merged head: both typechecks, `codegen:check`, `check:contract-dist`, the three web guards, the iOS contract check, the server remote-access and node-access unit folders (25 files, 212 tests), the server remote-access E2E folder (2 files, 14 tests), the web phone, node-endpoint, localization and settings specs (28 files, 175 tests), all passing on Node 22. The iOS CI runs predate the merge, and no iOS or workflow file changed on either side after them.
- **Not tested, and the confidence consequence:**
  - AC-005, an actual iPhone or iPad opening a node over Tailscale or Wi-Fi: `Only The User Can Check`, by design after the first TestFlight build with this change; not a gate of this ticket.
  - D-6 against a real second computer that refuses the network (the store's mocked probe covers the branches), and a live browser screenshot of the D-4 and D-6 states (the component tests assert the rendered DOM). Cosmetic and functional residuals accepted upstream.
  - Linux and Windows nodes' Serve JSON (RSK-002): the read then gives `unreadable`, which is the safe branch.

## Residual Risks

- **RSK-001:** CIDR keys in `NSExceptionDomains` on early iOS 17.x. The user's device check after the first build would show it.
- **RSK-002:** the Serve JSON on other platforms or with Linux permissions can only produce `unreadable`: Advanced then shows the usual port with the caution.
- **RSK-003:** `100.64.0.0/10` is also carrier-grade NAT space; the exception covers plain `http://` to those addresses only.
- **C-06 (cosmetic, by design):** while Allow re-checks (1–3 s), the status text briefly reads "isn't on a Wi-Fi or LAN network".
- **Darwin fallback branch** of the Serve read (first candidate succeeds with non-JSON output) is only indirectly tested; the `TAILSCALE_BE_CLI=1` fix makes the first candidate always give JSON.

## Follow-ups

- `FU-001` (Solution Designer sends it; not urgent): two computers report the same node ID (the node on `normymac-1` and this Mac's embedded node). Phone Setup, Manage Nodes and peer identity assume node IDs are unique. See `follow-ups.md`; its "Sent" column is empty.
- Found by delivery: none.
- For the Solution Designer's own documents (not a follow-up Task): `design-spec.md` l.393 describes the replaced alias-based `check_transport_wiring`; D-3 and the investigation's P-1 could note the `TAILSCALE_BE_CLI=1` runtime requirement. The long-lived docs are correct.

## Paths

- The untracked `autobyteus-application-backend-sdk/dist/` and `autobyteus-application-sdk-contracts/dist/` folders are build output and were not committed (`RELEASE.md`: never commit build output). Delivery's own evidence (`evidence/delivery/`) holds the rerun logs and the verification extracts; the Secret Gate scans the whole pushed range before the first push and again on the merged state. The ticket's own documents carry node IDs and addresses (`follow-ups.md`, `investigation-notes.md`), as earlier tickets' done folders do; they are identifiers, not credentials.
- Names and paths of the committed files passed `python3 scripts/check_repository_artifact_hygiene.py` (RELEASE.md's cross-OS check) before the final commit.

## Release

- No release requested. Nothing needs to be done by users.
