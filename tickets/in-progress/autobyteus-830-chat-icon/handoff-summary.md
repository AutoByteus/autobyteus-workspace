# Handoff Summary — autobyteus-830

State at finalization, before the releases. Release results are in `release-deployment-report.md`.

## What Changes

- The application SDK's chat button is a round, icon-only button; its label is its name and tooltip. Working: white
  with a spinner. Unseen reply: a dot on its edge. The input hint stays on one line.
- Lead Radar 1.2.1: the grey title line is gone, the hint is "Ask about these leads".

## Scope And Route

- `task_size` Small, `architectural_risk` Low; direct route. Review documents: `N/A — not applicable`.
- Requirements SR-001..SR-003. SR-002 (the founder, 2026-12-14: "This ticket should release thanks") puts the four
  releases in scope; SR-003 keeps the listing minimum at `1.5.16-beta.9` and adds AC-007 (stable 1.5.16).

## Integrated State

- AutoByteus: `codex/autobyteus-830-chat-icon`, merged `origin/personal` @ `a6116f224e` (`b5e54a5f91`, no conflicts).
- Lead Radar: `codex/autobyteus-830-chat-icon` @ `b3ac3bd`, `origin/main` unchanged at `245a813`.

## Verification

Sufficient from the evidence for AC-001..AC-005 (table in `release-deployment-report.md`). AC-006 and AC-007 are
release-stage criteria that delivery proves on isolated nodes.

## Still To Do In This Delivery

AutoByteus merge; beta `v1.5.17-beta.1`; SDK `application-sdk-v0.4.2`; Lead Radar 1.2.1 on `^0.4.2`; the listing
entry, after AC-007; AC-006; ticket archive and cleanup.

## Not Checked Automatically

A physical phone; the packaged desktop app's window; a real model provider (the change does not reach it).

## Follow-ups

`follow-ups.md`: FU-001, FU-002, FU-003 (none urgent).
