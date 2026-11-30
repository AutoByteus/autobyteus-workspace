# IMP-005 — CTX-E2E-002 rewritten to no size limit (Local Fix from delivery DR-001)

- Date: 2026-11-29. Test code only. Delivery's block: `evidence/delivery/DEL-BLOCK-server-e2e-project-task-boundaries.log`.
- Every run used `env -i PATH HOME TMPDIR USER`.

## The failure

`autobyteus-server-ts/tests/e2e/projects/project-task-boundaries.e2e.test.ts`, CTX-E2E-002, still listed
`["over 25 MiB", huge, "TASK_CONTEXT_INVALID"]` among the invalid `context_files`. SR-004 removed that refusal, so the
tool call succeeded and attached `huge.txt`. IR-002 changed this file at line 280 (the upload route) but missed the tool
path. Neither implementation's runs nor API/E2E's included the `projects` E2E folder.

## The change

- The "over 25 MiB" row is removed from `fileCases`: removed behavior's test is removed, not loosened (rule 11). The
  other invalid cases (relative, non-normalized, missing, directory, unreadable, unsupported types, extensionless, the
  duplicate, argument shapes) are unchanged.
- The fixtures are renamed to say what they are now: `oldLimit` (the old 25 MiB default), `exact` (25 MiB) and `huge`
  (25 MiB + 1).
- The end of the case attaches both through the native tool, which reports `attachedContextFiles` for `exact.txt` and
  `huge.txt`. The Task saves both whole: 26214400 and 26214401 bytes, `text/plain`.
- A comment in my writer spec ("like an over-limit file") is corrected; that path no longer exists. That spec passes 8 of
  8.

## The search for the same pin

I searched `autobyteus-server-ts/tests` (unit, integration, e2e and gated suites), `autobyteus-server-ts/src`,
`autobyteus-ts/tests`, and `autobyteus-web` specs and probes. The patterns were: "25 MiB", `25 * 1024 * 1024`,
`too_large`, `TOO_LARGE`, `MAX_MB`, `size-limits`, `sizeLimits`, `maxBytes`, "larger than the", "size limits as the app",
"over-limit", "limit set on this node", "other-file limit" and "audio/video limit".

No other stale case. The remaining hits are intended:
- the new-behavior checks: the 404, old keys being ignored, and over-25-MiB accepted;
- the avatar route's own 25 MiB (`upload-file`, BS-07);
- other features' unrelated limits (`REFERENCE_FILE_TOO_LARGE` for received files, the relay body, AGY output, the
  import source, message logs);
- one intentional web mapping: an old node's 413 is generic.

## Run

`pnpm -C autobyteus-server-ts exec vitest run tests/e2e/context-files tests/e2e/projects`, both folders whole, with a
fresh HOME:

- `Test Files 8 passed | 35 skipped (43)`, `Tests 58 passed | 145 skipped (203)`. The skipped ones are behind their
  gates.
- Delivery's run had 57 passed and 1 failed on the same set.
