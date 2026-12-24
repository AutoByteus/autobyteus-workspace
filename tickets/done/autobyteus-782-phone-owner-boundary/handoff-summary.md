# Handoff Summary — autobyteus-782 (what a paired phone may do)

## What this delivers

- A paired phone may use only what one list names (REST, WebSocket, GraphQL). Everything else is refused before it
  runs, also what is added later.
- AutoByteus's own files are closed to a phone: the data folder except the content folders, the system's process
  information on Linux, and the server packages folder of a Docker or WSL node.
- The desktop app works as before.

## Classification and route

- `task_size` Medium, `architectural_risk` High. Reviewed route.
- Requirements SR-006; source review CRR-004 (pass, 10.0/10); API/E2E API-REV-002 (pass, 95%); test-code review
  CRR-005 (pass). No open finding.

## Integrated state

- Ticket branch `codex/autobyteus-782-phone-owner-boundary`, handed over at `8132a63455`; `origin/personal`
  `9705dc1c2d` (release records) merged as `89bf757247`, then `805db5c193` (autobyteus-153, test repairs) as
  `2ce1b0aa25`; the rerun plan passed.
- The branch holds stable `v1.5.20` (`5d5d110536`).

## Verification

Verified from the evidence; no user check needed. The per-criterion record is in `release-deployment-report.md`.

## Release

Beta, by Ryan's word (DEC-006, 2026-12-23): "So just release the beta." A stable release is not approved.

- Merged into `personal` as `c1ff364228`; released as `v1.5.21-beta.1` (release commit `9e4924fa17`).
- All four pipelines succeeded. The iOS upload needed four attempts, because GitHub three times assigned no runner to
  a job (none of its steps ran). TestFlight 1.5.21, build 424.
- The beta's notes carry the "Security" and "What you need to do" text: update the computer and every node; if a phone
  that is no longer trusted was ever paired, remove it and replace the saved keys.
- Until a stable release, installs on stable `v1.5.20` do not have this change.
- Release checks and pipeline results: `release-deployment-report.md`.

## What stays reachable with a phone

As in the requirements, "What Stays Reachable With A Phone After This": a run or application started from the phone
works as the node's user; the node's desktop, where there is one; files outside the data folder, read-only, except
AutoByteus's own; copies of the server's output outside the data folder; file names in live change messages. A lost
phone must still be removed in AutoByteus right away.

## Not proven

- A running WSL node (accepted unverified risk, DEC-008).
- Linux x64, a Windows desktop node, an Intel Mac, the Android app, node desktop `Control` mode. The iOS demo phone
  build was built only.
- A successful Claude reply from the phone (the test key was at its usage limit).

## Follow-ups

`follow-ups.md`: FU-782-02 and FU-782-06 are sent; the others are listed there for the Solution Designer.
