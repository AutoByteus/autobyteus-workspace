# Implementation Revision Record — context-file-limit-673 (autobyteus-673)

## IR-001 (2026-11-29) — initial implementation

- Trigger: ARCH-REV-002 Pass, SR-002, from `/architecture_reviewer`. During implementation I raised a Requirement Gap
  (no way back to "no limit": the settings are predefined and cannot be removed). The Solution Designer decided it as
  SR-003 DEC-004 (`69a7dcfd83`): saving empty means no limit. W-3 is English only (FU-002).
- Scope: S-1…S-6, W-1…W-3, D-1 and DEC-004.
- Commits:
  - `4d18558ce1`: code, specs and probes;
  - `bb2c369118`: docs;
  - `ecc62f90a2`: the ticket files.
- Choices recorded in the handoff:
  - on a full disk the writer drains the upload (needed for the 507 to reach the client);
  - a real full-disk E2E (BS-11);
  - MSP-122 in the existing phone module.
- Evidence:
  - `evidence/implementation/IMP-001-red-on-base.md`;
  - `IMP-002-checks.md`;
  - `IMP-003-e2e-and-probes.md`, with its JSON and screenshots.
- Classification unchanged: Medium / High. Next: `/code_reviewer`.

## IR-002 (2026-11-29) — SR-004 and Local Fix CR-001

- **Trigger:**
  - SR-004 (`82693fcd0b`, the founder: "In general I don't need this limitation"): no size limit and no setting.
  - CRR-002 CR-001 (API/E2E F-1, `d45e70e1f9`): a full disk on the Project Task upload answered 400.
- **SR-004:**
  - removed: the settings, the per-type limits, the 413s, the tools' size checks, the `size-limits` route, and the web
    limits, pre-checks and `too_large`;
  - kept: one explicit `CONTEXT_FILE_MULTIPART_FILE_SIZE = Infinity`, the 507 and its drain, and `disk_full`;
  - texts and docs as SR-004 says;
  - tests of the removed behavior removed (rule 11); AC-002 and AC-003 cases added.
- **CR-001:** the store re-throws `ContextFileDiskFullError`; a new store-level spec over the real store. BS-13 and
  CF-016 pass on a real full volume.
- **One slip, caught and fixed before the commit:** my CF-014 rewrite first removed API/E2E's helpers that sat between
  CF-014 and CF-015 (`sparseFile`, `freeBytes`, `sampleRss`, `filesWithSizes`). CF-016 then failed with "sparseFile is
  not defined". I restored them verbatim from `d45e70e1f9`. A diff against their commit shows only my intended hunks.
- **Evidence:** `evidence/implementation/IMP-004-sr004-and-cr001.md`, its JSON and screenshots.
- **Classification:** SR-004 Medium / Low. Next: `/code_reviewer`, for the whole SR-004 delta (CR-001's origin), as the
  reviewer asked.

## IR-003 (2026-11-29) — Local Fix from delivery DR-001 (test code)

- Trigger: delivery found CTX-E2E-002 (`tests/e2e/projects/project-task-boundaries.e2e.test.ts`) still expecting the
  Project Task tools to refuse a 25 MiB + 1 local file, a refusal SR-004 removed.
- Change:
  - the refusal row is removed (rule 11);
  - the fixtures are renamed (`oldLimit`);
  - the case now asserts that the old 25 MiB default and one byte over it are both copied whole;
  - a stale comment in the writer spec is corrected.
- Search for the same pin across the server tests (gated included), `autobyteus-ts`, and the web specs and probes: no
  other stale case.
- Evidence: `evidence/implementation/IMP-005-ctx-e2e-002.md`. `tests/e2e/context-files` and `tests/e2e/projects`,
  whole: 58 passed, 145 skipped (gated).
- Lesson: a removal's search must include every E2E folder. IR-002 ran `context-files` and the built server, not
  `projects`, where the tool path is tested.
- Route: the code reviewer's proportional test-code review; then delivery resumes as DR-002. Not pushed: delivery pushes.

