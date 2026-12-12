# Implementation Revision Record: autobyteus-808

The current code and `implementation-handoff.md` are the authority. This record shows where each implementation round
changed the code.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec after ARCH-REV-002 (Pass), round 1 | N/A | `Initial Baseline` | SR-001…SR-019, ARCH-REV-001, ARCH-REV-002 | Implemented in three repositories; handed to code review |

## Revision Entries

### IR-001 — Shared folders list, kept computers, the engine's in-place update

- Triggering role, report path, and round: Solution Designer (`/solution_designer`), `design-spec.md` and
  `design-review-report.md` (ARCH-REV-002 Pass), round 1; SR-019 (option A: `computer-engine/server/index.mjs` up to
  580 effective lines).
- Triggering finding IDs: N/A.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: implemented as `implementation-handoff.md` describes; ready for code review.
- Related solution revision IDs: SR-001…SR-019.
- Related architecture-review revision IDs: ARCH-REV-001, ARCH-REV-002.
- Related code-review revision IDs: N/A.
- Related API/E2E revision IDs: N/A.
- Related delivery revision IDs: N/A.
- Why this baseline is recorded: the first implementation of the approved design.
- Approved behavior or requirement IDs affected: UC-001…UC-018, UC-020…UC-022 (UC-008, UC-009, UC-023, UC-024
  passing through); the requirements doc's REQ and AC IDs as the handoff's trace lists.
- Implementation delta: the Shared folders list (`SharedFolders`, its store, the folder refusals by identity, the
  routes); computers' folders from the list at `/host/r|w` places in the engine's machine (C-2 `mountPoint`); kept
  computers (records under `computer-lists/`, the owner union, the start generation, rebuilds with named volumes,
  image pulls with progress, the access code); the owner routes (C-E); the fourth agent tool and the computer selector;
  the engine package's stamp and in-place update; the web's Shared folders and Computers panels, the Computers tab's
  kept computers, the engine's Update and Remove questions, the Electron folder opener; the skill text; the docs.
- Changed files or areas: `autobyteus-server-ts/src/computers/`, `src/agent-tools/computers/`, `src/api/rest/`
  (computers, shared folders), `src/api/security/node-route-permissions.ts`, `src/application-computers/`,
  `src/compositions/`; `autobyteus-web/` stores, `components/settings/sharedFolders/`, the extension card and
  dialogs, the Computers tab, `NodeRow.vue`, Electron preload and IPC, en and zh-CN texts;
  `autobyteus-extensions/computer-engine/`; `autobyteus-skills/autobyteus-computers/SKILL.md`; docs and GLOSSARY.
- Found while validating, inside this round: the temporary computer's create step returned the engine's start
  promise bare, so the serialized record queue waited on the engine's start (fixed in `computer-temporary.ts`,
  wrapped as `{ engineReady }`); the Computers tab's title tiebreak (removed in `ComputersPanel.vue`).
- Local validation and result: the handoff's Checks Run (IMP-01…IMP-20): server typecheck, unit (IMP-05) and
  integration (IMP-08, the one watcher failure Inconclusive and passing alone in IMP-09) suites; web typecheck,
  guards and 21 focused specs; Electron specs and build typecheck; the extensions' tests; the rendered self-check
  (IMP-19).
- Next recipient or routing: the recipient `get_handoff_rules` returns for a Large/High implementation (code review).
- Remaining limitations or risks: the handoff's Known Risks; UIS-006 (the computer window's empty Agents view) not
  built, an open point for the Solution Designer; the live Mac run (the release gate) waits for the founder's word.
