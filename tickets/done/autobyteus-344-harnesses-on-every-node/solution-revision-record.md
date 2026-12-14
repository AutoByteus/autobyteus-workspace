# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Project Task autobyteus-344 (founder's words 2026-12-14) | N/A | N/A | Approved | UC-001…UC-013, REQ-001…REQ-012 | Requirements drafted; the founder set the scope (DEC-002: harnesses in the AutoByteus image, not on the Mac/Linux desktop); DEC-004 asked |
| SR-002 | Design | Architecture design after the approved SR-001 basis | N/A | Approved requirements | Design Ready; approved by the founder | UC-001…UC-013; DEC-005 wording; FU-001, FU-002 | Node installs in the data folder, image copies with dsh after the system part (no system-level raise), one installer port, one node policy; launcher follow-ups |
| SR-003 | Design | ARCH-REV-001 (Fail, Design Impact, round 1) | AR-001…AR-010 | Design Ready (SR-002) | Design Ready | DS-002, DS-003, DS-005, DS-008, DS-009; C-1…C-11 | Technical revision within the approved requirements; no behavior change |
| SR-004 | Design | The founder asked about `AGY_CLI_DISABLE_AUTO_UPDATE` | U-05 | Design Ready (SR-003, ARCH-REV-002 Pass) | Design Ready | C-4 | Fact correction: agy's documented value is `true`, not `1` |
| SR-005 | Requirements | The founder added a beta release (2026-12-14), during delivery | N/A | Approved (SR-002 basis) | Approved | REQ-013, AC-014, DEC-012; Out Of Scope | Delivery requirement added; no software, design or test change |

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

### SR-003 — Architecture review round 1 corrections

- Phase and classification: Design. A technical revision after ARCH-REV-001 (`Fail`, `Design Impact`, AR-001…AR-010, all within the approved requirements). No requirement and no behavior the founder was shown changes, so neither the requirements approval nor his design approval needs renewing.
- Trigger: `design-review-report.md` round 1.
- Corrections in `design-spec.md`:
  - AR-001: the skipped-version rule (C-11). A failed check keeps latest N, so the `AUTO_FAILED` record stays until a newer version replaces it. Every update of a skipped version is refused with `VERSION_SKIPPED`, which records nothing. For a version the owner left, latest reads as installed. DS-005 is walked after the rollback.
  - AR-002: each installer settles a verified outcome (C-10). The node installer owns its pre-check, switch, check through the shim, rollback and skip. `UserInstalls` owns today's success rule, moved. The status service applies one rule. `revertFailedSwitch` is removed.
  - AR-003: DS-008, the copies-changed event (payload: runtime kind; only for DS-002's switches; dropped harmlessly before the listener is set). DS-009 is now the one row-visible path that installs a missing agent runtime; DS-002 installs nothing.
  - AR-004: no `schemaVersion`; tolerant reader, exact writer.
  - AR-005: `install.json` removed (the version is the folder name; entry and runner are in the catalog). Private Node lifecycle in C-6.
  - AR-006: DS-002 refreshes image references and drops a `previous` equal to `active`.
  - AR-007: the running-agent invariant states what holds.
  - AR-008: "agent runtime" throughout; the new terms go into `GLOSSARY.md`.
  - AR-009: `persistence/file` owns atomic writes, extended with `writeAtomicTextSync`.
  - AR-010: citations `:328-359`, `:273-305`.
- Evidence: investigation notes F-21 (records, pass, atomic write, glossary, guideline).
- Follow-ups: FU-003 (added by the architecture reviewer: the kept cycle), not extended by this design.
- Classification: Large / High (confirmed by the review).
- Next action: back to architecture review (round 2).

### SR-004 — agy's self-update switch value

- Phase and classification: Design, an evidence-only fact correction. No requirement, behavior or structure changes, so no review round is needed.
- Trigger: the founder asked why `AGY_CLI_DISABLE_AUTO_UPDATE` exists (2026-12-14).
- Finding: Google's Antigravity CLI troubleshooting page documents `export AGY_CLI_DISABLE_AUTO_UPDATE=true`. The design had `=1`, read from the binary's strings without a value (U-05).
- Change: C-4 and Guidance For Implementation say `true`; U-05 is resolved in the investigation notes.
- Next action: the implementation engineer, who is building SR-003 now, is told to use `true` in the catalog and the docker README.

### SR-005 — Beta release added

- Phase and classification: Requirements. The founder added a delivery requirement; he approved it in his own words. No use case, design, code or test changes, so no review round is needed.
- Trigger: the founder, 2026-12-14, while the ticket was with the delivery engineer: "Let's add requirement to do beta release for this ticket".
- Change: REQ-013 (beta release by RELEASE.md after finalization on `personal`), AC-014, DEC-012. The Out Of Scope line now excludes only a stable release, and the Architecture Phase Input constraint now allows publication through the beta.
- Next action: the delivery engineer, who holds the ticket, is told to release the beta after finalization and report the tag, workflows and assets in Delivery Completed.
