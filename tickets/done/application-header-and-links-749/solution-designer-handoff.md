# Solution Designer Handoff: autobyteus-749 (SR-003)

- Result: `Architecture Design Complete`, `task_size=Medium`, `architectural_risk=High`, so it goes to architecture review.
- Package: `application-header-and-links-749`; Task autobyteus-749, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Requested by: `/project_task_manager` (run `project_task_manager_7c8dce0c4a8b44f88e776a83809dee03`), for the founder.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/application-header-and-links-749`; branch `codex/autobyteus-749-application-header-and-links`; base `origin/personal` @ `032c69e8e1`; finalization target `origin/personal`. No product code changed; the ticket documents are not committed.

## Request

The founder's two problems with an entered application:
1. The app's name and icon show twice: AutoByteus's bar sits above the app's own header.
2. Links inside an app don't open in his browser (Lead Radar's leads).

The Task asked for reproduction, one recommendation each, his yes, a test-first build verified in the packaged desktop app, and finalization on personal. No release.

## Approval

- Header: the Product Team's design, approved by the founder after round 6 on condition of my consistency check, which passed. Integrated in the design repository at `40ba3040`: `/Users/normy/autobyteus_org/autobyteus-web-design/tickets/done/application-header-and-links-749/ui-ux-spec.md`, VIS-001…VIS-020 (normative).
- Links: the founder chose the SDK route over a host-only loosening ("i dont mind the wait, we just need to do it right").

## Documents (this folder)

- `requirements-doc.md` (SR-002, Approved)
- `investigation-notes.md` (R1 reproduction; P1 and A-01…A-03 measurements)
- `design-spec.md` (SR-003)
- `solution-revision-record.md`
- `product-design-request.md`
- `follow-ups.md` (FU-749-01)
- `evidence/`

## Look at first

1. **Links trust path:** page (untrusted) → SDK router → iframe event L (contract "4", additive) → host check (activation, scheme, not AutoByteus's origin, 1/s per app) → desktop main re-check → `shell.openExternal`; or `window.open(noopener)` in a browser. The sandbox is unchanged (P1: Electron's popup handler cannot tell a click).
2. **Full screen:** the window's own full screen. Esc is left to Chromium (A-02: the native input path leaves it; CDP keys do not).
3. **Controls:** one composable over the host store for the row and strip menus; the bar and the floating control are removed.

## Constraints

- Isolated instances only.
- Never the founder's apps, data or nodes.
- Do not edit Lead Radar or Proofline.
- No release.
- DESIGN.md and TESTING.md apply.

## Route

- Rule "Architecture Design Complete with task_size=Large or architectural_risk=High" → `/architecture_reviewer`.
- Sent 2026-12-07 with `send_message_to` to `/architecture_reviewer` (run `architecture_reviewer_60a2b9a340d146faa604b9f62ca34e99`): delivered.

## Round 2 (SR-004, 2026-12-07)

- Input: ARCH-REV-001, findings AR-001 and AR-002. The resolutions are marked (SR-004) in `design-spec.md` ("The Click Proof") and listed in `solution-revision-record.md` SR-004.
- New evidence: A-10…A-12 and `evidence/premise3/`.
- Route: `/architecture_reviewer`, round 2.
- Sent 2026-12-07 to `/architecture_reviewer`: delivered.

## Round 3 (SR-005…SR-007, 2026-12-07)

- The founder decided DEC-003 (b'): AutoByteus asks in its own box, with "Don't ask again for <app>". The Product Team designed it, and it is integrated at `ff58c087`.
- The link part of `design-spec.md` is rebuilt as SR-007: "Link Opening Rules", contract T and T-API, DS-003, ownership and files. The SR-004 click gate is withdrawn.
- Route: `/architecture_reviewer`, round 3.
- Sent 2026-12-07 to `/architecture_reviewer` (round 3): delivered.
- Round 4 (SR-008, 2026-12-07): AR-006 and AR-007 answered; sent to `/architecture_reviewer`.
- ARCH-REV-004: Pass, 10/10; handed to `/implementation_engineer`. FU-749-02 (urgent) recorded and sent to the PM.
- Release added by the founder (2026-12-07): AutoByteus beta + Application SDK npm release after finalization (requirements-doc.md, Scope). The delivery engineer carries it out at the end.
- SR-009 (2026-12-07): FU-749-02 moved in (REQ-008). The implementation engineer was told; `/architecture_reviewer` got a narrow re-review. PM note: before delivery updates node 8001, message the PM, who agrees a quiet window with the two project managers who work there.
- ARCH-REV-005 (SR-009): Pass, 10/10. FU-749-03 recorded (sent with the final result).
- DEC-005 evidence decision (2026-12-07) sent to `/api_e2e_engineer`.
- SR-010 (2026-12-07): CRR-005 CR-004 answered with option (a). Sent to the implementation engineer and to `/architecture_reviewer` (narrow). Design case 42 added to docs/design-cases.md.
