# Implementation Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture Reviewer, `design-review-report.md`, round 2 (`Pass`) | AR-005, AR-006 (Low) | `Initial Baseline` | SR-001 to SR-003, ARCH-REV-001, ARCH-REV-002 | Implemented, ready for code review |
| IR-002 | Code Reviewer, `code-review-report.md`, round 1 (`Fail`) | CR-001, CR-002 | `Local Fix` | CRR-001 | Fixed, ready for code review |
| IR-003 | Solution Designer, `requirements-doc.md`, DEC-009 | N/A | `Solution Revision` | SR-004, CRR-002 | Sentence added; to API/E2E |

## Revision Entries

### IR-001 — Extensions bring their own tools and skills (contract 8)

- Triggering role, report path, and round: Architecture Reviewer, `design-review-report.md`, round 2.
- Triggering finding IDs: N/A (baseline). AR-005 and AR-006 are included.
- Classification: `Initial Baseline`
- Prior authoritative result: `N/A`
- Current authoritative result: implemented and checked at implementation scope; see `implementation-handoff.md`.
- Related solution revision IDs: SR-001, SR-002, SR-003
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002
- Related code-review, API/E2E, delivery revision IDs: `N/A`
- Why this baseline is recorded: first implementation of the reviewed design.
- Approved behavior or requirement IDs affected: UC-001 to UC-008, REQ-001 to REQ-010.
- Implementation delta: extension contract 8 (declared agent tools and packaged skills); agent kits and a tool gateway
  in the node; `extensionIds` on agent definitions and in personal settings; extension tools on both tool routes and
  extension skills on every runtime, with live updates; the web pages; Desktop Control 2.0.0 and the operator; desktop
  code removed from AutoByteus.
- Changed files or areas: `autobyteus-server-ts`, `autobyteus-web`, `docs/`, `GLOSSARY.md`, `TEST-CATALOG.md`;
  `autobyteus-extensions` (`899aae1`); `autobyteus-agents` (`da1411d`).
- Local validation and result: IMP-01 to IMP-17 in `implementation-handoff.md`. IMP-04 failed in one file (test fakes
  without `extensionIds`), fixed in `731a49dfc2` and `fc793d3edb` and rerun. The other failures named there are the
  environment's or the base's.
- Next recipient or routing: code review (`Large`, `High`).
- Remaining limitations or risks: AC-002 with the real Claude and Codex and AC-012 are not tried; type and range
  refusals are worded by AutoByteus; `server/index.mjs` of Desktop Control is above 500 lines (FU-001); the base moved,
  with one document conflict.

### IR-002 — "Not installed" only of a list that was read; three untested rules tested

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md`, round 1.
- Triggering finding IDs: CR-001, CR-002.
- Classification: `Local Fix`. Task size Large and architectural risk High are unchanged.
- Prior authoritative result: `Fail` (CRR-001, categories 1 and 11 at 8).
- Current authoritative result: both fixed and checked at implementation scope.
- Related code-review revision IDs: CRR-001. Solution and architecture-review IDs as in IR-001; API/E2E, delivery: `N/A`.
- Why the implementation changed: the agent editor and detail page took "no list yet" for "not in the list" (CR-001);
  AC-008's two sides and the declared-tool handler check had code but no test, although the Test Impact Plan counted them
  as covered (CR-002).
- Approved behavior or requirement IDs affected: REQ-007, AC-001, AC-008, AC-011.
- Implementation delta: `09f35c8ddf`: `extensionUnusableText(t, list, id)` and its two callers; two web cases; one new
  integration test with its catalog folder line; three server cases; two sentences of `agent_management.md` (also the
  reviewer's note on search). Test Impact Plan rows corrected. No server source change.
- Focused validation: IMP-18 to IMP-21; IMP-01, IMP-07, IMP-10 and IMP-16 rerun.
- Remaining limitations or risks: as IR-001. New, seen and not changed: keyboard focus on a row that moves when the list
  arrives (handoff, What To Look At, item 11). The base is now 42 commits ahead, same single document conflict.

### IR-003 — The operator says to update AutoByteus when the agent has no Extensions section

- Triggering role, report path, and round: Solution Designer, `requirements-doc.md` DEC-009 (SR-004).
- Triggering finding IDs: N/A (evidence: `evidence/UPG-04-older-node.json`).
- Classification: `Solution Revision`. Task size Large and architectural risk High are unchanged.
- Prior authoritative result: source review `Pass` (CRR-002). Current: the sentence is in; no new review asked.
- Related code-review revision IDs: CRR-002. Architecture review as in IR-001; API/E2E, delivery: `N/A` here.
- Why: on AutoByteus beta.10 the new operator package has no desktop tools and pointed to a section beta.10 lacks.
- Approved behavior or requirement IDs affected: DEC-009 (with DEC-001 unchanged: the six old names stay out).
- Implementation delta: `autobyteus-agents` `d9fab51`, one sentence in
  `agents/computer-use-operator/skills/computer-use-operation/SKILL.md`, section "Linux with Wayland".
- Focused validation: secret scan of the commit; text only.
- Remaining limitations or risks: as before. The release notes' half of DEC-009 is delivery's.
