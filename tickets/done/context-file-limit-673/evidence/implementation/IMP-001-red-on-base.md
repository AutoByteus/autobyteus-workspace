# IMP-001 — The new and changed specs fail on the base

- Date: 2026-11-29. Worktree `<worktree>`, branch `codex/context-file-limit-673`.
- Base: the design commits (`69a7dcfd83`, SR-003, with no code change since `8625dd2787`).
- Method:
  1. Copy the changed production files aside.
  2. Write the base's versions in their place (`git show 69a7dcfd83:<file> > <file>`).
  3. Keep the additive `ContextFileDiskFullError` (in the errors module).
  4. Run the specs.
  5. Copy the files back and check each with `cmp`: all restored.
- Every run used `env -i PATH HOME TMPDIR USER`.

## Server

- Base versions swapped in: `context-file-size-limit-settings.ts`, `context-file-upload-policy.ts`,
  `context-file-upload-writer.ts`, `api/rest/context-files.ts`, `api/rest/project-task-context-files.ts`,
  `project-task-context-store.ts` and `server-settings-service.ts`.
- Specs run:
  - `context-file-size-limit-settings.test.ts`;
  - `context-file-upload-writer.test.ts`;
  - `project-task-local-context-files.test.ts`;
  - `context-file-size-limits.integration.test.ts`.
- Result: `Test Files 4 failed (4)`, `Tests 29 failed | 43 passed (72)`.
- Failing on the base:
  - **Settings:** no default; invalid means no limit, logged once; blank saves as empty (DEC-004); the Infinity cap.
  - **Writer:** a null limit writes any size; ENOSPC and EDQUOT give the disk-full error, drained and with no file
    left.
  - **Routes:** 40 MiB under defaults; a set cap of 100 MiB (99 and 101), then unset; null `size-limits`; 507 on both
    routes.
  - **Local copies:** a 26 MiB document under defaults, and the refusal naming Settings → Server Settings.

## AR-001: the spec catches an omitted route cap

For one run, `request.file()` in `api/rest/context-files.ts` was called without `limits`, then the file was restored and
checked with `cmp`. "default settings: a 2 MiB document …" and "a 40 MiB document …" then both fail: the plugin cuts
each file at its 1 MiB fallback. With the explicit `Infinity` cap both pass.

## Web

- Base versions swapped in:
  - `contextFileSizeLimits.ts`, `contextFileUploadFailure.ts`, `contextFileFailureMessage.ts`;
  - `useContextAttachmentComposer.ts`, `useProjectTaskDraft.ts`, `projectTaskContextClient.ts`;
  - the en and zh-CN `agentInput.generated.ts`.
- Specs run: `utils/contextFiles/**`, `useProjectTaskDraft.spec.ts`, `projectTaskContextClient.spec.ts` and
  `ContextFilePathInputArea.spec.ts`.
- Result: `Test Files 6 failed | 4 passed (10)`, `Tests 16 failed | 78 passed (94)`.
- Failing on the base:
  - null limits read as published, and a file of any size sent with no message;
  - the 507 → `disk_full` mapping and its line, also in the Project Task client;
  - the size line naming Settings → Server Settings (en, zh-CN).
