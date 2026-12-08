# Implementation Revision Record: Computers (autobyteus-739)

The current code and [implementation-handoff.md](implementation-handoff.md) are authoritative. This record locates
each implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, [design-review-report.md](design-review-report.md), ARCH-REV-002 Pass | N/A | `Initial Baseline` | SR-009, ARCH-REV-002 | Design Change Sequence steps 1–10 implemented; step 11 (release gate) waits for the founder |
| IR-002 | Delivery engineer, [release-deployment-report.md](release-deployment-report.md), DR-001 `Local Fix` | DR-001's two merge conflicts; CRR-001 C-01 (handoff text) | `Local Fix` (base merge) | SR-009, CRR-001, CRR-002, API-REV-001, DR-001 | `origin/personal` `74c8df2408` merged in `3a662cec26`; conflicts resolved; rerun plan Pass |
| IR-003 | Code reviewer, [code-review-report.md](code-review-report.md) Round 2, CRR-003 `Fail` | CR-001 | `Local Fix` | CRR-003, IR-002, DR-001 | 739's NAS rows renumbered NAS-68/NAS-69; the contract test refuses a duplicate ID (`1884520f82`) |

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

### IR-002 — Merge the base (stable 1.5.15 and Your VPN) into the ticket

- Triggering role, report path, and round: the delivery engineer, DR-001 `Blocked` (`Local Fix`),
  [release-deployment-report.md](release-deployment-report.md), [delivery-revision-record.md](delivery-revision-record.md).
- Triggering finding IDs: DR-001's two conflicts; CRR-001 C-01 (a wrong handoff sentence, no code change).
- Classification: `Local Fix`.
- Prior authoritative result: IR-001, reviewed (CRR-001, CRR-002 Pass) and validated (API-REV-001 Pass) on `cb0b5db523`.
- Current authoritative result: the ticket branch contains `origin/personal` `74c8df2408` (`3a662cec26`); the
  rerun plan passes. `origin/personal` had moved one documentation commit past DR-001's `3100da2628`
  (`74c8df2408`, autobyteus-736's finalization record); the conflicts were the same two.
- Related solution revision IDs: SR-009. Architecture-review: ARCH-REV-002. Code-review: CRR-001, CRR-002.
  API/E2E: API-REV-001. Delivery: DR-001.
- Why this change is recorded: the delivery's merge condition (the base, `v1.5.15` tagged) and its conflicts.
- Approved behavior or requirement IDs affected: none changed; BEH-003 / BEH-010 at the meeting point (pairing).
- Implementation delta:
  - `autobyteus-server-ts/src/remote-collaboration/pairing/peer-pairing.ts`, the new peer record:
    `provider: on?.provider ?? await this.routedProviderFor(address), relation: "own", computer: input.computer ?? false`
    (736's provider expression, 739's `computer` field; the base's `sandbox` field dropped).
  - `autobyteus-server-ts/docs/modules/remote_collaboration.md`, the peer record paragraph: 736's routed-provider
    sentences with 739's `computer: true` wording and the Computers link.
  - `implementation-handoff.md`: the idle sweep sentence corrected (C-01); this round's header and rerun table.
- Changed files or areas: the two files above (merge commit `3a662cec26`); the ticket documents.
- Local validation and result: IMP-16 (typechecks, codegen check), IMP-17 (the meeting-point tests: server 50 files,
  344 tests; web 25 tests), IMP-18 (the rename search: 230 files, 0 unclassified): all Pass. A computer's peer
  record keeps `provider: null`: its address is loopback, outside every VPN's accepted ranges (checked in code).
- Next recipient or routing: by `get_handoff_rules` (a delivery `Local Fix` on a Large / High package: the code
  reviewer).
- Remaining limitations or risks: the live CMP runs were not rerun after the merge (pairing's only change for a
  computer is a `null` provider lookup); the base image publish still waits for the founder (DEC-008).

### IR-003 — Duplicate node-access scenario IDs after the merge

- Triggering role, report path, and round: the code reviewer, CRR-003 `Fail` (Round 2,
  [code-review-report.md](code-review-report.md)).
- Triggering finding IDs: CR-001 (736 and 739 both defined NAS-64 and NAS-65).
- Classification: `Local Fix`.
- Prior authoritative result: IR-002 (`3a662cec26`).
- Current authoritative result: `1884520f82`: one ID, one scenario; the architecture test enforces it.
- Related revision IDs: SR-009; ARCH-REV-002; CRR-001, CRR-002, CRR-003; API-REV-001; DR-001.
- Why this change is recorded: the merge joined two tickets' new rows with the same IDs; the contract test collected
  IDs into a Set, so the duplicate passed and each side's tests covered the other's rows.
- Approved behavior or requirement IDs affected: none (REQ-007's route permissions keep their behavior; only their
  scenario IDs change).
- Implementation delta:
  - `autobyteus-server-ts/docs/design/node_access_model.md:189-190`: 739's rows NAS-64/NAS-65 → NAS-68/NAS-69.
  - `autobyteus-server-ts/tests/unit/node-access/node-route-permissions.test.ts:95`: the test title names NAS-68, NAS-69.
  - `autobyteus-server-ts/tests/architecture/node-access-boundaries.test.ts`: the contract's row IDs must be unique
    ("scenario IDs defined twice in the contract").
  - `implementation-handoff.md`: NAS mentions, header, IMP-19.
- Local validation and result: IMP-19 Pass (13 tests), and its negative check fails on the duplicate as intended.
- Next recipient or routing: by `get_handoff_rules` (a code-review `Local Fix` on Large / High: the code reviewer).
- Remaining limitations or risks: none new. No product code changed, so API-REV-001's results stand under the
  reuse rules.
