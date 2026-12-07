# Implementation Revision Record: Computers (autobyteus-739)

The current code and [implementation-handoff.md](implementation-handoff.md) are authoritative. This record locates
each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, [design-review-report.md](design-review-report.md), ARCH-REV-002 Pass | N/A | `Initial Baseline` | SR-009, ARCH-REV-002 | Design Change Sequence steps 1–10 implemented; step 11 (release gate) waits for the founder |

## Revision Entries

### IR-001 — Sandboxes become computers: two kinds, the Computers tab, idle removal, the sealed upgrade

- Triggering role, report path, and round: the architecture reviewer's ARCH-REV-002 Pass on SR-009
  ([design-review-report.md](design-review-report.md)).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: implemented and locally validated. The independent code review is next (Large / High).
- Related solution revision IDs: SR-009.
- Related architecture-review revision IDs: ARCH-REV-002 (and ARCH-REV-001's AR-001 to AR-004, as resolved in SR-009).
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the first implementation of the reviewed design.
- Approved behavior or requirement IDs affected: REQ-001 to REQ-007, REQ-010 to REQ-013; BEH-001 to BEH-006,
  BEH-009, BEH-010; DS-001 to DS-009; AC-001 to AC-006, AC-009 to AC-012; QR-001 to QR-004.
- Implementation delta (by Change Sequence step):
  1. browser-docker `codex/chromium-no-sandbox-switch` `186fbd6`: `CHROMIUM_NO_SANDBOX=1`, tests, README, VERSION
     1.5.0; default and zh built locally, not published.
  2. The server rename `src/sandboxes` → `src/computers`, `agent-tools/sandboxes` → `agent-tools/computers`, with
     codes, labels, tool names and records path.
  3. The manager's two kinds, images, readiness, screen port, `timeout` inside, idle removal with `lastUsedAt`,
     `listForRun`, `desktopTarget`, `noteControlInput`, `notePeerActivity`.
  4. `src/desktop-streams/` (the shared stream, viewers, input filter, query) behind `/ws/node-desktop` (unchanged)
     and the new `/ws/computer-desktop`, `/rest/computers`, the remote-routes peer-activity hook.
  5. Peers' `computer` mark, `PeerNodeGql.computer`, settings, journal converters.
  6. The sealed migration `20261207_sandboxes_to_computers` with fixtures and registry.
  7. Web: desktop client, `DesktopTile`, `ComputersPanel`, `useRunComputers`, `useComputerFocus`, the tab rename,
     Open computer, the phone label, localization, the peer chip, generated GraphQL.
  8. Docs, GLOSSARY, TESTING, Electron comments; the classified search in
     [rename-inventory.md](rename-inventory.md#final-search-design-change-sequence-step-8-recorded-by-the-implementation).
  9. Live validation on the locally built base and server images: plain computers (PLC-01..04), computers with
     AutoByteus (CMP-01..08), the upgrade (MIG-01), the Computers tab (CP-01..06), the Docker node regression (AC-009).
  10. The skills PR https://github.com/AutoByteus/autobyteus-skills/pull/12 (`a06a1eb`, not merged).
- Changed files or areas: commits `e180c02607` (the implementation) and `cb0b5db523` (the panel probe's CP-06); see
  the handoff's Key Files.
- Local validation and result: IMP-01..15 pass (the handoff's Checks Run), except CMP-01's Codex turn: the test
  vault's OpenAI key is expired at OpenAI; CMP-01 passes without that turn.
- Next recipient or routing: by `get_handoff_rules` (expected: code reviewer, Large / High).
- Remaining limitations or risks: see the handoff's Known Risks and the "Not run" list.
