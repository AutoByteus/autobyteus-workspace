# API/E2E Execution Coverage Report

## Round

- Coverage investigation: `tickets/in-progress/context-file-limit-673/api-e2e-coverage-investigation.md`
- API/E2E revision record and current revision ID: `tickets/in-progress/context-file-limit-673/api-e2e-revision-record.md`, `API-REV-001`
- Test progress log: `tickets/in-progress/context-file-limit-673/api-e2e-test-progress.md`
- Round and trigger: round 1; IR-001 (code `7d1dc4bd50`), code review CRR-001 Pass (`7871afa77f`).
- Prior round reviewed: none.
- **Superseded scope:** during this round the Solution Designer's SR-004 (`82693fcd0b`) removed the two settings, the 413,
  `size-limits` and the web pre-check; the 507 and the explicit Infinity cap stay. This report is IR-001's result. The
  set-limit halves of BS-12 and MSP-123 (and CF-013, CF-014, MSP-54, BS-01…BS-09) test behavior SR-004 removes; the
  default-settings halves, BS-13, CF-015 and CF-016 stay valid for SR-004.
- Deviations from the plan: none.
- Evidence folder: `tickets/in-progress/context-file-limit-673/evidence/api-e2e/`

## Routing Classification

- Task size: `Medium`
- Architectural risk: `High`
- Input route: `Reviewed`
- Failure route: `Code Review` (failure-origin review of F-1)
- Proportional test-code review decision: `Required` (with the failure-origin review)

## Tested Builds And Environments

| Env ID | Commit Tested | Platform / OS | Runtime, Browser, Or App Build | Other Settings |
| --- | --- | --- | --- | --- |
| ENV-1 | `7871afa77f` (code `7d1dc4bd50`), plus my test edits | macOS arm64, Node 22 | `pnpm -C autobyteus-server-ts prebuild && build` (dist rebuilt at 14:00), built-server E2E (`startBuiltTestServer`) | `env -i`, HOME a fresh real path; `RUN_LARGE_CONTEXT_FILE_E2E=1`, `RUN_DISK_FULL_CONTEXT_FILE_E2E=1` |
| ENV-2 | same | macOS arm64, headless Chrome | `composer-context-file-removal-probe.mjs`: the built node, `nuxt dev`, scripted AGY CLI | desktop 1440×1000; CF-016 mounts 64 MiB HFS+ images (`hdiutil`) |
| ENV-3 | same | macOS arm64, headless Chrome | `mobile-shell-probe.mjs`: probe nodes, the phone bundle (`build:mobile-web`, 14:00) | phone 390×844 |
| ENV-4 | same | macOS arm64, Node 22 | server unit and integration suites, web suite, both typechecks | load 2.7 at the start, 103 at the end (other work) |

## Cases

| Case ID | Criteria | Surface | Command Or Steps | Env | Result | Evidence Files | Look For | Notes |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| API-001 | AC-001…AC-005 (REST) | built server, composer and Project Task routes | `vitest run tests/e2e/context-files/context-file-size-limits-built-server.e2e.test.ts` with both gates (BS-01…BS-13; BS-12 and BS-13 new) | ENV-1 | **Fail** (BS-13: F-1); 12 Pass | `API-001-built-server/built-server-e2e.txt`, `bs13-debug.txt`, `F-1-project-task-disk-full.md` | BS-10 `600 MiB accepted in 1 s … baseline 340 MiB, peak 340`, `3072 MiB accepted in 4 s … peak 341`; BS-11 507 composer; BS-12 the Project Task route stores 40 MiB whole by default (its cap is not the plugin's 1 MiB); BS-13 `{"error":{"code":"TASK_CONTEXT_INVALID","message":"The node has no free disk space for this file."}}: expected 400 to be 507` | no image left attached (`hdiutil info`) |
| API-001b | F-1 diagnosis | as API-001 | `ContextFileDiskFullError` added to the store's re-throw, server rebuilt, BS-11 and BS-13 run; source restored, server rebuilt | ENV-1 | Pass (diagnosis only) | `API-001-built-server/bs13-diag.txt` | `13 tests | 11 skipped`, exit 0 | not committed; `git status` shows no source change |
| API-002 | AC-001, AC-002, AC-004, AC-005 (desktop) | desktop composer, Settings page, Task editor | `composer-context-file-removal-probe.mjs --cases CF-013,CF-014,CF-015,CF-016` (CF-015, CF-016 new) | ENV-2 | **Fail** (CF-016 part C: F-1); CF-013, CF-014, CF-015 Pass | `API-002-desktop/composer-probe-evidence.json`, `large-files-attached.png`, `disk-full-composer-en.png`, `disk-full-composer-zh-CN.png`, `disk-full-task-editor-en.png`, `settings-saved-empty.png`, `size-limit-refused.png` | CF-015: `deck-600m.pptx` 629145600 and `film-3g.mp4` 3221225472 bytes stored, two uploads 200, no line, 5 s, node RSS 278 → 366 MiB. CF-016: composer `507`, "Couldn't attach doc-100m.pdf: the node has no free disk space for this file.", zh-CN "无法附加 doc-100m.pdf：节点没有足够的磁盘空间存放此文件。", nothing left; Task editor `"taskUploads": [400]`, "Couldn't attach doc-100m.pdf." | the images are detached and removed; data root removed |
| API-003 | AC-001, AC-002, AC-004 (phone, tools) | phone run screen; the real `create_task` tool | `mobile-shell-probe.mjs --cases=MSP-53,MSP-54,MSP-55,MSP-122,MSP-123` (MSP-123 new, `mobile-task-context-tool-cases.mjs`) | ENV-3 | Pass | `API-003-phone/phone-cases.json`, `MSP-122-attached.png`, `MSP-54-over-limit-zh-CN.png` | MSP-122: 600 MiB and 3 GiB, `uploadStatuses [200, 200]`, `Bearer <phone credential>`, no key in the address, node RSS 324 → 366 MiB. MSP-123: the tool copies a 600 MiB local `.pptx` whole; a 10 MiB limit refuses 11 MiB with "is larger than the 10 MiB limit set on this node for its file type (Settings → Server Settings)." and no Task; saved empty it copies | `unknownBrowserErrors: 0`; cleanup clean |
| API-004 | AC-006 | docs | read `autobyteus-web/docs/settings.md`, `FILE_RENDERING_AND_MEDIA_PIPELINE.md`, `GLOSSARY.md` "Context Files", `docs/modules/projects.md` | — | Pass (for IR-001) | (this row) | "no size limit unless the node's owner sets one", empty saves as no limit, `507 CONTEXT_FILE_DISK_FULL` on both routes, the shared-disk note | the docs state the Project Task route's 507 that F-1 breaks; SR-004 changes them |
| API-005 | AC-003, preserved | suites | `test:unit`, `vitest run tests/integration`, `test:nuxt --run`, both typechecks | ENV-4 | Pass | `API-005-suites/*` | server unit `9315 passed`; integration `530 passed`; web `6405 passed`; typechecks production 0, tests at baseline | Electron not run (no Electron file changed) |

## Acceptance-Criteria Proof (IR-001)

| Acceptance-Criteria ID | Critical | Proven By | Result | Notes |
| --- | --- | --- | --- | --- |
| AC-001 | Yes | API-001 (BS-08, BS-10, BS-12), API-002 (CF-015), API-003 (MSP-122, MSP-123) | Proven | desktop, phone, REST and the tools; memory flat |
| AC-002 | Yes | BS-09, BS-12, CF-014, MSP-123 | Proven | superseded by SR-004 |
| AC-003 | Yes | specs, BS-08 | Proven | superseded by SR-004 |
| AC-004 | Yes | CF-013, CF-014, MSP-54, MSP-123 | Proven | superseded by SR-004 |
| AC-005 | Yes | BS-11, BS-13, CF-016 | **Not proven (F-1)** | composer route: proven on a real full disk (en, zh-CN). Project Task route: 400 `TASK_CONTEXT_INVALID`, generic line |
| AC-006 | No | API-004 | Proven | |

## Failure F-1

- **What:** on a real full disk, a Project Task context upload answers `400 {"error":{"code":"TASK_CONTEXT_INVALID", …}}`, not
  `507 CONTEXT_FILE_DISK_FULL`. The Task editor then shows "Couldn't attach doc-100m.pdf." with no reason. No part of the
  file is left.
- **Cause:** `ProjectTaskContextStore.upload` re-throws only the too-large and unsupported-type errors, and wraps
  `ContextFileDiskFullError` as `ProjectError("TASK_CONTEXT_INVALID")`. The integration spec mocks the drafts service, so
  the store was never in that path.
- **Diagnosis (not committed):** with the disk-full error re-thrown, BS-11 and BS-13 pass on the rebuilt server.
- **Still relevant under SR-004:** SR-004 keeps the 507 on both routes.
- **Preliminary classification:** `Local Fix` (implementation), with a store-level spec.
- Details: `evidence/api-e2e/API-001-built-server/F-1-project-task-disk-full.md`.

## Test-Code Changes For Review

| File | Change | Under SR-004 |
| --- | --- | --- |
| `autobyteus-server-ts/tests/e2e/context-files/context-file-size-limits-built-server.e2e.test.ts` | BS-12 (Project Task route: default, set limit, saved empty), BS-13 (Project Task route on the full volume); helpers `filesUnder`, `projectDraft`, `draftContextFiles`; BS-13's status assertion prints the body | BS-12's default half and BS-13 stay; its set-limit half goes |
| `autobyteus-web/tests/e2e/composer-context-file-removal-probe.mjs` | CF-015 (large files from the desktop composer), CF-016 (real full disk: composer en/zh-CN, Task editor); CF-013's stale "2 GiB" comment | both stay |
| `autobyteus-web/tests/e2e/mobile-task-context-tool-cases.mjs` (new), `mobile-shell-probe.mjs` | MSP-123 (`create_task` local copies) and its registration | the default half stays; the set-limit half goes |

## Confidence

- Result: **Fail** (F-1). Confidence in this result: **95%**. F-1 reproduces on a real full disk at the REST level and in
  the rendered Task editor, and its cause is located and confirmed by the diagnosis.
