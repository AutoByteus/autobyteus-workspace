# Handoff Summary — autobyteus-945, AutoByteus VPN

## Summary Meta

- Ticket: autobyteus-945 (Project Task), `task_size=Large`, `architectural_risk=High`, reviewed route
- Delivery revision: `DR-001`
- Validated code: workspace `9040f2c0ea` (branch head `fcc4a04f74`), program `316b242`, extensions `209cd1f`
- Integrated: workspace `83958f1eb6` (with `origin/personal` `250b265b04`), extensions `72fe959` (with `origin/main`
  `e971730`), program `316b242` (its `main` had not moved)
- Release outcomes (versions, runs, checks): see `release-deployment-report.md`

## What Changes For A User

- A new extension, **AutoByteus VPN**: one computer runs a WireGuard VPN, others join with a code, a phone connects
  after one scan and one tap. No other server software and no administrator password.
- A server without a window: the Docker launcher's new `vpn` command.
- "Your VPN" and Tailscale work as before.

## Evidence Judgement

The evidence proves the change (release/deployment report, "Verification"). Not proven before release: `AC-013` (the
published parts; delivery's check). Only the user can check: `AC-007` and `AC-010` on his own phone, and `AC-012` on his
own server. Accepted unverified: a real Windows PC (`DEC-012`, `SR-012`).

## Known Limits

No real Windows PC, iPhone, home router, domain provider or Intel Mac was tried, and no signed release build before the
release itself.

## Follow-ups

`follow-ups.md`, `FU-001` to `FU-014`; delivery adds none. The one test failure delivery saw is `FU-004`. `FU-003` and `FU-004` (urgent, also on the base) were
sent on 2026-12-24.

## Not Released On Purpose

The Tailscale package 1.2.0 and the "Your VPN" package 1.1.0 are merged in the extensions repository and not released:
their only change is the card's "Not set up" state, and the user's word in this ticket covers the new extension and
AutoByteus.
