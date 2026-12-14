# Implementation Revision Record — autobyteus-839

The current code and `implementation-handoff.md` remain authoritative. This record holds the initial baseline and, later, one entry per implementation round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, `handoff-architecture-design-complete.md`, initial | N/A | `Initial Baseline` | `SR-001`, `SR-002` | Ready for direct API/E2E validation |
| IR-002 | Solution Designer, `handoff-design-revision-sr-003.md`, round 2 (after CRR-001 and API-REV-001) | CR-001, CR-002 | `Local Fix` (CR-001) and `Design Impact` resolved upstream (CR-002) | `SR-003`, `CRR-001`, `API-REV-001` | Ready for direct API/E2E validation |

## Revision Entries

### IR-001 — One testing approach in Lead Radar, Proofline and the website

- Triggering role, report path, and round: Solution Designer, `handoff-architecture-design-complete.md`, initial implementation
- Triggering finding IDs: N/A
- Classification: `Initial Baseline`
- Prior authoritative result: N/A
- Current authoritative result: implemented and checked locally; Medium / Low confirmed; direct API/E2E route
- Related solution revision IDs: `SR-001`, `SR-002`
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A
- Why this baseline is recorded: the initial implementation handoff
- Approved behavior or requirement IDs affected: REQ-001–REQ-007 (REQ-008 is delivery's), UC-001–UC-006, AC-001–AC-006
- Implementation delta:
  - **Lead Radar** (`93fdd25` → `bba0c63`):
    - 21 tests moved into 11 groups' folders;
    - `TEST-CATALOG.md`;
    - the reader and the check in `tests/others/`;
    - TESTING.md sections and What Runs;
    - `DESIGN.md`, `RELEASE.md` paths;
    - the reader made `noUncheckedIndexedAccess`-clean, so the same file type-checks in the website.
  - **Proofline** (`bed662f` → `8197053`):
    - 24 tests moved into 7 groups' folders;
    - `package.json` `test` and `test:live` globs;
    - `TEST-CATALOG.md`;
    - the JavaScript reader and the check in `test/others/`;
    - TESTING.md sections and What Runs;
    - the `DESIGN.md` path;
    - a sanitized evidence copy in `tickets/in-progress/test-catalog/`.
  - **Website** (`5827380` → `5705a4f`):
    - 38 tests and 2 helpers moved into 13 groups' folders, with the 2 importers following;
    - `vitest.config.ts` includes `tests/others/`;
    - `TEST-CATALOG.md`;
    - the reader (identical to Lead Radar's) and the check in `tests/others/`;
    - TESTING.md sections, What Runs, and a new After A Merge And Whole Suites section;
    - `DESIGN.md`, `README.md` paths;
    - `RELEASE.md`: the whole browser layer once on the commit to tag;
    - an evidence copy in `tickets/in-progress/test-catalog/`.
  - **Commit identity.** The Lead Radar and Proofline commits were recommitted under the role identity before any push. Their trees are unchanged (IMP-27).
- Changed files or areas: see the handoff's "Key Files Or Areas" and the per-repository commit table
- Local validation and result: IMP-01–IMP-28, all Pass:
  - before and after names, counts and statuses equal in every layer;
  - moved files changed only in paths;
  - refusals proven in each repository;
  - Lead Radar and Proofline fresh-start builds;
  - public-diff scan clean;
  - website strict type-check of the new test files.
- Next recipient or routing: direct API/E2E (per `get_handoff_rules`)
- Remaining limitations or risks:
  - **Not run here:**
    - the slow suites (listed only);
    - Proofline's Linux-only steps;
    - Node 24 for the `!(live)` glob.
  - **Upstream points at `main`.** The Lead Radar and Proofline branches have `origin/main` as upstream; push them by explicit refspec.

### IR-002 — CR-002 (Lead Radar "What Runs") and CR-001 (website base drift)

- Triggering role, report path, and round: Solution Designer, `handoff-design-revision-sr-003.md` (SR-003), after code review `code-review-report.md` (CRR-001) and API/E2E `api-e2e-execution-coverage-report.md` (API-REV-001, Fail); implementation round 2
- Triggering finding IDs: CR-001 (Local Fix, implementation), CR-002 (Design Impact, resolved by SR-003)
- Classification: `Local Fix` plus the implementation of a design revision
- Prior authoritative result: IR-001, ready for direct API/E2E; API/E2E round 1 failed and code review sent CR-001 and CR-002
- Current authoritative result: both findings addressed; Medium / Low confirmed; direct API/E2E route
- Related solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Related code-review and API/E2E revision IDs: `CRR-001`, `API-REV-001`; architecture review and delivery: N/A
- Why this entry is recorded: the second implementation round
- Approved behavior or requirement IDs affected: UC-005, REQ-005, AC-004 (CR-002); AC-001, AC-007, UC-006 (CR-001)
- Implementation delta:
  - **Lead Radar `4e1d1e6`** (CR-002): TESTING.md "What Runs" replaced by design-spec Appendix B "What Runs, Lead Radar" word for word, 21 lines for 3 (each picked group's real-node suites one file at a time, a table of each suite's inputs, a skipped suite or case counts as not run). FU-002 is absorbed, as SR-003 decided.
  - **Website `3e0fb1d`** (CR-001): merge of `origin/main` `6346051`.
    - The 5 Apps-page tests moved into `tests/{server,built,browser}/apps-page/`; only relative imports changed.
    - `TEST-CATALOG.md` gains group `apps-page` and item 11.
    - Item 2 also names `apps-page`, because its browser test asserts the header's current-section mark.
    - DESIGN.md, README.md and TESTING.md keep both sides' text, and every test path they name is a moved path.
  - **Website ticket folder**: an evidence copy and README for the merge (a commit after `3e0fb1d`).
  - **Ticket**: `follow-ups.md` FU-003 (main's Apps-page test fails the strict type check, as on `main`).
- Changed files or areas: Lead Radar `TESTING.md`; website `TEST-CATALOG.md`, `DESIGN.md`, `README.md`, `TESTING.md`, 5 moved tests, `tickets/in-progress/test-catalog/`
- Local validation and result: IMP-29–IMP-37 pass, except IMP-32, which records main's own type error (FU-003):
  - The moves (IMP-29) and the moved diff from main to the merge (IMP-31): 45 files, 98 lines, 0 problems.
  - Lead Radar's What Runs is identical to the design's block (IMP-33).
  - Main against the merge (IMP-34): unit names and statuses equal (plus the check's 15), built and browser names equal (129 and 263), all built tests pass.
  - The `apps-page` and `homepage-apps` browser folders on the merge (IMP-35).
  - The Lead Radar public-diff scan (IMP-36).
  - The base check of all three repositories against a fresh `origin/main` (IMP-37).
  - The strict type check of the moved tests (IMP-32) shows main's own error, FU-003.
- Next recipient or routing: direct API/E2E (per `get_handoff_rules`)
- Remaining limitations or risks: as IR-001, and the website `main` before-state's built layer is compared by names only (its build could not run in the temporary worktree; IMP-34).
