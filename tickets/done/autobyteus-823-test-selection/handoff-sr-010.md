# Handoff — autobyteus-823, SR-010 and SR-011 (after code review CRR-003 and ARCH-REV-006)

## SR-011 (current, after ARCH-REV-006 AR-014)

- An import is not a run: three probes run a case module only behind a flag (`--settings=all`, `--voice-input`, or `--cases` naming the SSR, RXM and WVC ids).
- Each non-phone case module declares one `// test-catalog-run: <arguments>` line (`(none)` when the plain probe runs it); `runnersIn` reads it; row 9's key is `web-probe-case:<probe> <arguments>`, command `node <probe> <arguments>` exactly; the `test:e2e:<name>` alternative is dropped.
- `check:test-catalog` refuses a non-phone case module with zero or two run lines (presence); AC-004's proof checks the effect: the module's case ids appear as run in the probe's results for that command, or the gate is read and the arguments satisfy it.
- The 13 values at `843d3ec180` are in design-spec.md "SR-010 delta", "The run declaration"; the gates are in R19.
- Approved at SR-011 by the Solution Designer within the founder's direction; the founder is told.

The SR-010 text below stays as written; where it says `web-probe-case:<probe>` with `--cases` or `node <probe>`, SR-011's declared arguments replace it.

## SR-010

- **Package:** `autobyteus-823-test-selection`. Task autobyteus-823, Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`, requested by `/project_task_manager` for the founder.
- **Classification:** `Architecture Design Complete`, revised. task_size `Large`, architectural_risk `High` (the ticket as a whole; the SR-010 delta is local to `scripts/test-catalog/` and TESTING.md's key list).
- **Workspace:** worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-823-test-selection`, branch `codex/autobyteus-823-test-selection`, HEAD `843d3ec180` (code review CRR-003). Base `origin/personal` at `2da2ce0824`. Finalization target `origin/personal`.
- **Approval:** requirements Approved at SR-010 by the Solution Designer within the founder's direction (DEC-006, DEC-007); REQ-005 and AC-004 sharpened to REQ-005's stated intent (DEC-016); no `Needs user` decision; the founder is told in the conversation.

## Why this round

API/E2E (API-REV-001, Fail) and the code reviewer's failure-origin review CRR-003 found CR-004 (High, Design Impact): 18 files get a layer key whose TESTING.md command does not run them. The implementation followed the design's rows exactly; the design keyed a file by its path alone.

- 13 desktop-probe case modules keyed `web-phone-case`; the phone probe imports only 38 of the 51 (`--cases=MSP-01,SIR-001` passes with only MSP-01 run, API-06).
- 4 devkit `application-config-*` tests run only through `test:engine-config`.
- The devkit template's `src/backend/index.test.ts` runs only inside a created starter; in place `vitest` is missing (API-05).
- R19 adds a 19th: `autobyteus-server-ts/tests/release/record-released-migration-order.test.ts` is not selected by `test:unit`; only the release step `migrations:record-released` runs it (API-05's one "not selected" server-unit file).

## Decision (DEC-016) and design (design-spec.md "Layer-key rule" and "SR-010 delta")

A key's command must run every file listed under it. `layerOf(path, runners)` reads the path first and the runner where the path does not decide it:

| Row | Files | Key | Command |
| --- | --- | --- | --- |
| 3 (new) | `autobyteus-server-ts/tests/release/` | `server-release-record` | Release only: `pnpm -C autobyteus-server-ts migrations:record-released` (RELEASE.md); a ticket does not run it |
| 9 (changed) | `*-cases.mjs` under web `tests/e2e/` | `web-phone-case` when the phone probe imports it; else `web-probe-case:<probe>` | `test:e2e:mobile-shell --cases=<ids>`; `node <probe> --cases <ids>` (or `node <probe>` where the probe takes no `--cases`) |
| 19 (new) | `autobyteus-application-devkit/templates/` | `devkit-template` | `pnpm application-sdk:verify-packed --installed-pnpm-only` |
| 20 (changed) | the package walk | `package:<dir>`, or `package-script:<dir>#<script>` when only a non-`test` script names the file | `pnpm -C <dir> test`; `pnpm -C <dir> <script>` |

- `runnersIn(root, files)` builds `probeOf` (static `from` and dynamic `import()` of `-cases.mjs`, resolved against the importer, followed through case-to-case imports), `scriptsOf` and `hasPackageJson`.
- `check:test-catalog` refuses a case module that no probe imports (none today).
- R19: 38 phone, 13 desktop case modules, each with exactly one probe; a prototype of row 20 moves exactly the 4 devkit files and changes no other package key.
- AC-004 now requires API-05's per-key comparison over every key after the change, with 0 files whose command does not run them.

## What changed (read these)

- `requirements-doc.md`: REQ-005, AC-004, DEC-016, Approval, Traceability.
- `design-spec.md`: basis, Terminology, DS-002 and DS-003, the `layerOf` table (20 rows and its `runners` input), "SR-010 delta", Interface mapping, file mapping, Design Walk.
- `testing-md-proposal.md` section 2: the four new key forms, in `layerOf` order.
- `investigation-notes.md`: R19. `solution-revision-record.md`: SR-010. `follow-ups.md`: FU-010.

## For the implementation round after review

- The SR-010 delta.
- The code reviewer's Local Fixes from CRR-003 (`code-review-report.md`, API/E2E evidence):
  - CR-005: 7 `Code:` paths in TEST-CATALOG.md that do not exist (API-08 gives each real location).
  - CR-006: `listTestFiles` counts a test deleted from disk but not committed; count only files that exist, with a test case (API-07 J6).
  - CR-007: 29 relative paths in comments of 25 moved server E2E files point to nothing (API-04).
- O-3 (merging other open branches) stays with delivery and the merging engineer.

## Open risks and follow-ups

- FU-009 (no script runs the `node-test` files), FU-010 (the phone probe passes silently on an unknown case id; older than this ticket), FU-003, FU-005, FU-006 and FU-007 go out with the ticket's result. FU-001, FU-002 and FU-008 were sent (autobyteus-827, 828, 829). FU-004 was withdrawn into CR-002.
- No iOS or Android run in this ticket.

## Expected next step

Architecture review of SR-010 (ARCH-REV-006). On a Pass: implementation (SR-010 delta, CR-005 to CR-007), source review, API/E2E again.

## Route

`get_handoff_rules`: Large/High → `/architecture_reviewer` (SR-010 2026-12-13, ARCH-REV-006 Fail; SR-011 2026-12-13 for ARCH-REV-007).
