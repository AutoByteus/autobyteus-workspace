# Docs Sync Report

## Scope

- Ticket: `phone-setup-followups` (PFU-001 … PFU-005, REQ-001 … REQ-011), `task_size: Medium`, `architectural_risk: High`, route `Reviewed` (architecture review ARCH-REV-002…005 `Pass`; code review CRR-001 `Fail` → CRR-002 `Pass` → CRR-003 failure origin → CRR-004 `Pass`; API/E2E API-REV-001 `Fail` → API-REV-002 `Pass`; test-code review CRR-005 `Pass`).
- Trigger: `/code_reviewer` handoff (CRR-005 `Pass`), 2026-12-06.
- Bootstrap base reference: `origin/personal` @ `b441ecbb5c`.
- Integrated base reference used for docs sync: `origin/personal` @ `262545ca43` (merge commit `ef5bd7be68` on the ticket branch; one conflict, in `RELEASE.md`, resolved by keeping both sides' intent).
- Post-integration verification reference: `evidence/delivery/` and the rerun plan in `release-deployment-report.md`, "Initial Delivery Integration Refresh".

## Why Docs Were Updated

- Summary: the ticket's implementation stage already updated the docs that describe its behavior (see "Docs Updated"). Delivery checked every long-lived doc against the final state and made two small corrections the implementation could not know about: the iOS hosted ATS test is a release-pipeline step the release guide's workflow reference did not name, and the testing guideline's row for a change to the iOS `Info.plist` named what the contract check covers without its new ATS checks.
- Why this should live in long-lived project docs: the next change to the iOS `Info.plist`, to `release-ios.yml` or to Phone Setup's address ways must know that ATS's exceptions are pinned to four ranges by a contract check and by a test that only the runner executes, and that Tailscale Serve is read, never changed.

## Long-Lived Docs Reviewed

| Doc Path | Why It Was Reviewed | Result (`Updated`/`No change`/`Needs follow-up`) | Notes |
| --- | --- | --- | --- |
| `DESIGN.md` | The project's architecture and design rules | No change | No mention of Phone Setup, ATS or Tailscale. The hosted test target is test code only (rule 11); the new `GET /rest/remote-access/network/tailscale-serve` route and the web store changes sit inside existing owners (the node-facts seam, Phone Setup's store), documented in the feature docs below. No rule or design case is added by this ticket |
| `TESTING.md` | The testing guideline: the iOS row and the "Info.plist" row of Choosing the path | Updated | The `Info.plist` row's contract-check description now also names the four ATS ranges and the hosted ATS test's wiring, and says only `release-ios.yml` runs that test. The iOS layer row (`Release contract, core unit tests, simulator smoke`) is left as it is: it points to `autobyteus-ios/README.md`, which describes the hosted target (TESTING.md's own rule: one suite's description belongs with that suite) |
| `RELEASE.md` | The release guide: finalization target (PFU-005, REQ-010) and the iOS workflow reference | Updated | PFU-005's text (ticket-branch wording, main-checkout path) was written by implementation and was merged with the base's own correction of the same lines; the merged text holds both. Delivery added one bullet to the iOS part of the Workflow Reference for the hosted test (see below) |
| `autobyteus-ios/README.md` | PFU-002 changes the app's ATS policy and adds the hosted test | No change (already updated) | "Private HTTP and ATS" names the four ranges, `AutoByteusMobileAppHostedTests`, the `-1022` meaning, and that it proves the ATS decision, not that a phone can open a node |
| `docs/ios_mobile_access.md` | Where the iOS app may use plain `http://` | No change (already updated) | One paragraph naming the four ranges and the hosted test |
| `docs/android_mobile_access.md` | Phone Setup's Advanced step (step 4) | No change (already updated) | Step 4 says the port is usually 443, can differ when Serve already maps a port or the port is used, with the caution when Serve was unreadable |
| `autobyteus-server-ts/docs/features/remote_access.md` | The new owner route and the Serve read | No change (already updated) | "Tailscale Serve Status": the response shape, exactly `tailscale serve status --json`, no shell, 2 s timeout, `TAILSCALE_BE_CLI=1` and why, `unreadable` rules, never changes Serve |
| `autobyteus-web/docs/remote_access.md` | Phone Setup's port choice, node name and the allow on a refusal (D-4, D-5, D-6) | No change (already updated) | Includes the `403 NODE_NETWORK_REFUSED` → Allow offer and the re-check and take-back (CRR-001 CR-002) |
| `GLOSSARY.md` | "Node network" | No change (already updated) | One sentence: Serve's status is read separately and is not part of the report. The base's own additions to the file merged without conflict |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Network admission; the base changed it for the LAN self-admission fix | No change | This ticket changes no admission rule (D-6 is web only) |

## Docs Updated

| Doc Path | Type Of Update | What Changed | Why |
| --- | --- | --- | --- |
| `TESTING.md` (one table cell) | Correction | The "iOS app `Info.plist`" row now says `ios-release-contract-check.py` also checks the four private ranges in ATS `NSExceptionDomains` (and nothing else) and the wiring of the hosted ATS-decision test, which only `release-ios.yml` runs; points to the README's "Private HTTP and ATS" | The row named what the contract check covers; a future `Info.plist` change would not learn that an ATS exception has its own check and its own runner-only test |
| `RELEASE.md` (one bullet in the iOS part of the Workflow Reference) | Addition | The `build-ios` core-test step also runs `AutoByteusMobileAppHostedTests`: the four private ranges must not be refused (`-1022`); a public address, an address just above the Tailscale range and a host name must be; it runs only on the runner, so the contract check does not replace it; the contract check pins the four ranges and the step's wiring | The guide lists what the release workflow validates; this step can fail a release run and the bullet says what its failure means |
| `RELEASE.md` (Finalization Target, merge conflict) | Merge resolution | The base's line "Ticket branches are `codex/<ticket-name>` or `task/<ticket-name>-<yyyymmdd>`. A release request has no ticket branch to merge: create `finalize/<ticket-name>`…" and this ticket's `<ticket-branch>` wording were combined into one bullet; the base's main-checkout wording (with "`git worktree list` shows it first") replaced this ticket's shorter text | Both sides fixed PFU-005's same lines (the base after the beta.11 release); the merged text keeps the ticket's `<ticket-branch>` commands and the base's release-request sentence |

Docs the implementation stage updated, and delivery checked as the final state: see the first table's "No change (already updated)" rows.

## Durable Design / Runtime Knowledge Promoted

| Topic | What Future Readers Need To Understand | Source Ticket Artifact(s) | Target Long-Lived Doc |
| --- | --- | --- | --- |
| ATS policy | Plain `http://` is allowed to four ranges, each only `NSExceptionAllowsInsecureHTTPLoads`; everything else stays on ATS. The proof is ATS's decision (error `-1022` before any connection), not reachability; the runner cannot make a private address answer (the ticket's investigation P-6, P-9) | `design-spec.md` D-1, D-2; `investigation-notes.md` P-2, P-6, P-9; DEC-012 | `autobyteus-ios/README.md`; `docs/ios_mobile_access.md`; `RELEASE.md`; `TESTING.md` (above) |
| Tailscale Serve is read, never changed | The embedded node runs `tailscale serve status --json` read-only, with `TAILSCALE_BE_CLI=1`, because the macOS app-bundle binary enters GUI mode with no shell ancestry, which is the real production launch | `design-spec.md` D-3; `investigation-notes.md` P-1; `code-review-report.md` CRR-003; API-01 evidence | `autobyteus-server-ts/docs/features/remote_access.md` |
| Phone Setup's port, name and allow rules | The Serve port table (mapping exists, no mapping, range exhausted, unreadable, with or without a preferred port); the phone-facing name table; the allow, re-check and take-back sequence | `design-spec.md` D-4, D-5, D-6 | `autobyteus-web/docs/remote_access.md` |

## Removed / Replaced Components Recorded

| Old Component / Path / Concept | What Replaced It | Where The New Truth Is Documented |
| --- | --- | --- |
| The alias-based iOS transport check (`ios-transport-check.sh`, `PrivateAddressTransportUITests.swift`, the UI-test `Info.plist` keys, the smoke's skip line, the old workflow step), added and reverted inside this ticket; never on `personal` | The hosted unit test `TransportSecurityPolicyTests` in `AutoByteusMobileAppHostedTests` and the rewritten `check_transport_security` / `check_transport_wiring` | `autobyteus-ios/README.md`, `RELEASE.md` (above). A `grep` of the tree finds no reference to the removed names outside `tickets/` |
| Advanced's blind port (443, or 8443 plus position) and the bare-address node name | The Serve-aware port choice and the phone-facing name rule | `autobyteus-web/docs/remote_access.md` |
| `RELEASE.md`'s `codex/<ticket-name>` and `autobyteus_org/…-superrepo` | `<ticket-branch>` (`task/<ticket-name>-<date>`) and `/Users/normy/autobyteus-org/autobyteus-workspace` | `RELEASE.md`, Finalization Target |

## No-Impact Decision (Use Only If Truly No Docs Changes Are Needed)

Not used: two long-lived docs were updated by delivery.

## Delivery Continuation

- Result: `Pass`
- Next delivery action: the post-merge reruns' results, the handoff summary, then the ticket's move to `tickets/done/`, the Secret Gate, the final commit, the merge into `personal` and the push.
- Notes:
  - Discrepancy in a ticket artifact, not in a long-lived doc: `design-spec.md` l.393 (Final File Responsibility Mapping) still describes the old alias-based `check_transport_wiring`, and D-3 and the investigation's P-1 do not name the `TAILSCALE_BE_CLI=1` runtime requirement (the shell prototype that P-1 ran did not need it). Both are the Solution Designer's documents, the long-lived docs state the truth, and no code depends on them. Reported to the Solution Designer in the terminal message.
  - `autobyteus-server-ts/docs/features/remote_access.md` carries two ticket IDs ("PFU-004", "API-01") in prose. They are accurate; the project's docs elsewhere cite ticket IDs the same way. No change.

## Blocked Or Escalated Follow-Up (Use Only If Docs Sync Cannot Complete)

Not applicable.
