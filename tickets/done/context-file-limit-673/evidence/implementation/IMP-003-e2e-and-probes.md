# IMP-003 — Built-server E2E, phone probe and desktop probe

- Date: 2026-11-29. Files: synthesized only (zero-filled or sparse, with the right extension and MIME); never the
  founder's documents.
- Every stack was owned by its run and removed at its end. No disk image is left attached (`hdiutil info`).

## Built server (`autobyteus-server-ts/tests/e2e/context-files/context-file-size-limits-built-server.e2e.test.ts`)

Command:

```
pnpm build
env -i PATH HOME=<fresh> TMPDIR USER RUN_LARGE_CONTEXT_FILE_E2E=1 RUN_DISK_FULL_CONTEXT_FILE_E2E=1 \
  pnpm exec vitest run tests/e2e/context-files/context-file-size-limits-built-server.e2e.test.ts --no-watch
```

Result: `Tests 11 passed (11)`. The default run without the gates passed 9, with 2 skipped.

| Case | What it shows |
| --- | --- |
| BS-01…BS-07 | A set limit still limits (from the environment and from GraphQL), on the owner and phone credentials. `/upload-file` keeps its 25 MiB |
| BS-08 | Default settings: `size-limits` answers `null` for both types; a 40 MiB `.pptx` is accepted and stored whole through the real composition's multipart registration (AR-001) |
| BS-09 | AC-002 and DEC-004: other-file limit set to 100 MiB through GraphQL, then 99 MiB 200 and 101 MiB 413 `maxBytes` 100 MiB. Saved empty, `size-limits` is null and 101 MiB is 200, with no restart |
| BS-10 (gated) | AC-001: default settings, after checking for 4 GiB of free disk. A 600 MiB `.pptx` took 1 s, with server RSS 346 → 346 MiB. A 3 GiB `.mp4` took 5 s, with RSS 346 → 347 MiB. Each stored file has the sent size and SHA-256, and each is removed after |
| BS-11 (gated, macOS) | AC-005 on a real full disk: the node's data folder is a 64 MiB HFS+ image (`hdiutil`). A 100 MiB document answers 507 `CONTEXT_FILE_DISK_FULL`, "The node has no free disk space for this file.", with no draft left; then a 1 MiB file is accepted and health is 200. The image is detached and removed |

## Phone (`mobile-shell-probe.mjs --cases=MSP-53,MSP-54,MSP-55,MSP-122`, after `pnpm build:mobile-web`)

Result: **Pass**, 4 of 4, with no unknown browser error. Data: `IMP-003-phone-cases.json`.

- **MSP-122 (new, AC-001 and REQ-001):**
  - default settings, both limits saved empty;
  - a 600 MiB `.pptx` and a 3 GiB `.mp4` (sparse) were picked on the paired phone at 390×844 (zh-CN);
  - both attached with no line;
  - two uploads, each 200, each with `Authorization: Bearer <phone credential>` and no key in its address
    (`<phone origin>/rest/context-files/upload`);
  - the node's drafts hold 629145600 and 3221225472 bytes;
  - the node's RSS went 324 → 332 MiB;
  - the drafts and sources were removed after.
- Screenshot: `IMP-003-phone-MSP-122-600MiB-and-3GiB-attached.png`.
- **MSP-53…55 still pass.** Their "defaults" are now saved empty (no limit): a 26 MiB video with progress, sent and
  opened by the agent; set limits refused before upload and by the node (the zh-CN lines now name Settings → Server
  Settings); cancel and a dropped link.

## Desktop (`composer-context-file-removal-probe.mjs --cases CF-013,CF-014`, `nuxt dev` against a built node)

Result: **Pass**. Data: `IMP-003-desktop-composer-cases.json`.

- **CF-013:** set limits refuse before upload with the new English lines ("… limit set on this node (Settings → Server
  Settings)."); progress, cancel and retry.
- **CF-014:**
  - the node starts with `null` limits, and an invalid value (`abc`) is refused and leaves no limit;
  - limits added on the Settings page (3 MiB and 1 MiB) apply to the open composer with no reload, giving the zh-CN
    lines;
  - **both fields cleared and saved through the page give `null` again (DEC-004)**, and the same over-limit files are
    then sent.
- Screenshots: `IMP-003-desktop-CF-014-settings-saved-empty.png` and `IMP-003-desktop-CF-014-set-limits-refusal-zh-CN.png`.
