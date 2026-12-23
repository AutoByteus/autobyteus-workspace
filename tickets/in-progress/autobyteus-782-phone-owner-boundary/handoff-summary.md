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
  `9705dc1c2d` (release records only) merged as `89bf757247`.
- The branch holds stable `v1.5.20` (`5d5d110536`).

## Verification

Verified from the evidence; no user check needed. The per-criterion record is in `release-deployment-report.md`.

## Release

Not decided yet (DEC-006, Ryan). Nothing is merged into `personal` or pushed: merging publishes the fix and this folder
while released versions still have the holes, so the release should follow at once. Release notes: `release-notes.md`,
with a "What you need to do" section (update every node).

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
