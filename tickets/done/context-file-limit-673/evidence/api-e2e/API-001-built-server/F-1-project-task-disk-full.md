# F-1: the Project Task context upload answers 400 TASK_CONTEXT_INVALID on a full disk, not 507

## What

On a real full disk, a Project Task context upload (`POST /rest/projects/:id/task-context-drafts/:draft/context-files`)
answers:

```
400 {"error":{"code":"TASK_CONTEXT_INVALID","message":"The node has no free disk space for this file."}}
```

REQ-005 and the docs (`FILE_RENDERING_AND_MEDIA_PIPELINE.md`: "Project Task upload: the same codes in the route group's
envelope"; `docs/modules/projects.md`: "the upload route answers 413/415/507") require
`507 {"error":{"code":"CONTEXT_FILE_DISK_FULL", …}}`.

- The web client maps only 413, 415 and 507 to typed reasons. The Task editor therefore shows the generic "Couldn't
  attach doc-100m.pdf." instead of "Couldn't attach doc-100m.pdf: the node has no free disk space for this file."
- No part of the file is left (the writer removes it before it throws). The composer route answers 507 correctly.

## Cause

`ProjectTaskContextStore.upload` (`autobyteus-server-ts/src/projects/context/project-task-context-store.ts`, the catch
around `writeContextFileUpload`) re-throws only `ContextFileTooLargeError` and `UnsupportedContextFileTypeError`. Every
other error, `ContextFileDiskFullError` included, becomes
`new ProjectError("TASK_CONTEXT_INVALID", e.message)`, which the route answers 400.

The integration spec (`context-file-size-limits.integration.test.ts`, "default settings: … a full disk answers 507 in
its own envelope") mocks `project-task-context-drafts.js`, so the mock throws the disk-full error straight to the route
and the store is never in the path. That is why every existing spec passes.

## Evidence

- **BS-13 on a 64 MiB HFS+ volume** (`bs13-debug.txt`):
  `AssertionError: {"error":{"code":"TASK_CONTEXT_INVALID","message":"The node has no free disk space for this file."}}: expected 400 to be 507`.
- **CF-016, rendered** (`../API-002-desktop/composer-probe-evidence.json`, `disk-full-task-editor-en.png`):
  `"taskUploads": [400]`, `"taskLine": "Couldn't attach doc-100m.pdf."`, `"taskLeft": []`. In the same run the composer
  shows the exact en and zh-CN disk-full lines.
- **Diagnosis, not committed** (`bs13-diag.txt`): with `ContextFileDiskFullError` added to the store's re-throw, the
  rebuilt server passes BS-11 and BS-13. The source was restored and the server rebuilt; `git status` shows no source
  change.

## Preliminary classification

`Local Fix` (implementation): the design (S-3, S-4) and the docs already say 507 on both routes. A store-level spec
(the real store with a failing write) would have caught it.
