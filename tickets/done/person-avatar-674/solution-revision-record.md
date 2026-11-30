# Solution Revision Record

## SR-001 (2026-11-30)

- Trigger: autobyteus-674 (the founder: a picture for the person).
- Findings:
  - `UserMessage` already has an unused avatar prop;
  - "You" rows are only the person's own input; inter-agent messages are separate;
  - a peer owner's message is unmarked;
  - 669's base is reusable.
- Decisions:
  - DEC-001: per node;
  - DEC-002: Settings → Profile on the desktop;
  - DEC-003: peer runs get the default;
  - DEC-004: no display name;
  - DEC-005: a peer owner's message shows this node's picture (FU-001).
  - All by the Solution Designer within the direction; the founder told in one line.
- Data contract: a new `person-profile.json` and new GraphQL operations; no migration.
- Classification: `Medium` / `Low`. Routing: direct implementation.
