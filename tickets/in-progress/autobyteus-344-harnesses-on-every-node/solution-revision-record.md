# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Project Task autobyteus-344 (founder's words 2026-12-14) | N/A | N/A | Approved | UC-001…UC-013, REQ-001…REQ-012 | Requirements drafted; the founder set the scope (DEC-002: harnesses in the AutoByteus image, not on the Mac/Linux desktop); DEC-004 asked |
| SR-002 | Design | Architecture design after the approved SR-001 basis | N/A | Approved requirements | Design Ready; approved by the founder | UC-001…UC-013; DEC-005 wording; FU-001, FU-002 | Node installs in the data folder, image copies with dsh after the system part (no system-level raise), one installer port, one node policy; launcher follow-ups |

## Revision Entries

### SR-001 — Every supported harness on every node, updating itself

- Phase and classification: Requirements (new request).
- Trigger: Task autobyteus-344, the founder's three voice messages of 2026-12-14.
- Prior status: N/A. Current status: requirements `Ready for Approval`; design not started.
- IDs: UC-001…UC-012, REQ-001…REQ-012, AC-001…AC-012, DEC-001…DEC-009.
- Evidence: investigation notes F-01…F-11 (the image lacks dsh and runs Node 22; dsh needs Node ≥ 24.22.3; updates only on the desktop's own node, off by default, no recovery; vendor terms; FU-006 already fixed).
- Approval: asked DEC-002…DEC-004 in the Solution Designer conversation, 2026-12-14. The founder answered DEC-002 with the computer approach ("for Mac or for Linux, the user normally installed by themselves but for our docker and for the computer feature … we make it available especially … Windows"); DEC-003 follows from it; DEC-004: the founder, "of course anti-gravity should be there" (keep it in the image). Requirements `Approved` by the founder's answers, 2026-12-14.
- Next action: architecture design; the design is shown to the founder before implementation (the Task: "Design first; show him").

### SR-002 — Architecture design

- Phase and classification: Design (technical design on the approved basis); a wording alignment of the requirements with no change of intent.
- Trigger: the approved SR-001 requirements.
- Prior status: requirements `Approved`. Current status: design `Ready`, approved by the founder on 2026-12-14 ("That's great … sent for architecture review kick off it"), after he was shown it as the Task asked.
- Requirements wording: UC-007, DEC-005 and QR-003 now say "nodes that run the image", matching DEC-002 (the Mac/Linux desktop keeps today's switch, off by default). Intended behavior unchanged, so the SR-001 approval stands.
- Design: `design-spec.md`.
  - The node installs and updates its own harness copies in `<data>/agent-runtimes` (versioned folders, a private Node 24, always-present shims first on the server's `PATH`, `state.json` with active, previous and skipped).
  - The image adds dsh and its Node after the end-of-system-part marker, so the system level stays 3 and existing Windows and Docker nodes get dsh from a server update.
  - The update path gets one installer port (user installs: today's vendor commands; node installs: the store).
  - One node policy replaces the desktop-only gates.
  - Launcher: FU-004 (mount only when the volume exists), FU-009 (published revision), FU-006 (pwsh test).
- Evidence: investigation notes F-13…F-20, RT-01…RT-04 (probes in `probes/`, logs in `evidence/`).
- Follow-ups: FU-001 (Windows has no path to a newer image), FU-002 (four harnesses stay in the system part).
- Classification: Large / High.
- Next action: the configured handoff for Large / High: architecture review.
