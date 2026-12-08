# Handoff: architecture review, autobyteus-752 "Computers for applications" (SR-002)

- From: Solution Designer, 2026-12-08
- To: `/architecture_reviewer` (rule: Architecture Design Complete, task_size=Large, architectural_risk=High)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/computers-for-applications-752`
- Branch: `codex/computers-for-applications-752`, base `origin/personal` `7d7e6b621d` (no code changed yet)
- Ticket folder: `tickets/in-progress/computers-for-applications-752/`

## Package

| File | What |
| --- | --- |
| `requirements-doc.md` | Approved by the founder 2026-12-08 (SR-001): REQ-001–014, AC-001–011, QR-001–004, DEC-001–008 |
| `investigation-notes.md` | Evidence, including "Architecture Investigation Findings" and "Prototype" |
| `design-spec.md` | SR-002: data contract C1–C5 and its validation, spines DS-001–DS-010, **Spine Validation Per Use Case**, **Ownership Validation O-1–O-16**, file mapping, sequence |
| `solution-revision-record.md` | SR-001, SR-002 |
| `follow-ups.md` | FU-752-01–03 |
| `prototype/` | The page contract with the real `autobyteus/chrome-vnc:1.5.0` and noVNC in an opaque-origin page (`run.log`, `server.log`) |

## What the founder asked for this round

"Do the design and create the data flow spine for each use case, then validate it, validate the ownership as well;
make sure that we have really good ownership, no overlapping of ownership … after it passes you can send for review."
The two sections he asked for are in `design-spec.md`: *Spine Validation Per Use Case* (timer spines included: idle
sweep and start sweep) and *Ownership Validation* (two overlaps found and removed: O-12 close codes, O-13 record
projection).

## Classification

- Large: four packages, a new server area, page routes, engine path, compositions, a demo application.
- High: new public SDK contracts and events, a new security boundary (a page reaching a computer's screen; a backend
  removing computers), lifecycle change (Stop and package removal remove computers; the start sweep now starts after the
  application side subscribes), node-access route change.

## Points that most need an independent look

1. Ownership of "which application a computer belongs to" is derived (`createdByRunId` → run lookup) in one place
   (`StudioApplicationComputerService.ownerOf`), never stored (O-4); the lookup's "no row" as the explicit "user's own
   computer" answer (Task Design Health Assessment, *Behavior by absence*).
2. No bootstrap change: the SDK derives the page's computer URLs from `backendBaseUrl` and
   `agentCommunicationWebSocketBaseUrl` (C3), because pages built with SDK ≤ 0.1.2 reject any new bootstrap key (QR-002).
3. The manager announces `ready`/`removed(reason)` to a listener the runtime subscribes; `computers` never depends on
   applications; the start sweep moves behind the subscription (DS-009, DS-010).
4. Two screen routes for one capability: gates compared (O-5).
5. Removal reasons and where each is produced (DS-004); `application_removed` produces no event.

## After the review

The Task requires the founder's approval of the design before anything is built. On **Pass**, report to the Solution
Designer (run this handoff came from); do not start implementation. On **Fail**, report the findings to the Solution
Designer as usual.

## Round 2 (SR-003), 2026-12-08

ARCH-REV-001 failed at 9.3 with AR-001–AR-004. All four are addressed in `design-spec.md` (SR-003); the summary per
finding is in `solution-revision-record.md` SR-003. Where to look:

- AR-001: Data Contract → "Identities, relationships, invariants" (the lifecycle rule), Ownership Validation O-8, Spine
  Validation (row "UC-007 / UC-006 with a `starting` computer"), Final File Responsibility Mapping (`computer-manager.ts`,
  `computer-refusal.ts`), Change Sequence step 7 (required tests), Terminology (removal reasons), Risks.
- AR-002: C4 "What `list()` throws", C3 (null agent-communication base), step 7 (SDK test).
- AR-003: O-12, Removal plan, file mapping (`src/api/websocket/computer-desktop-closes.ts`).
- AR-004: DS-002, Interface Boundary Mapping (`desktopOf` → `ApplicationComputerDesktop`), file mapping row for
  `api/websocket/index.ts` (shared `DesktopViewers`, log label `application-computer-desktop`).

Same as before: on Pass, report to the Solution Designer; the founder approves the design before building.
