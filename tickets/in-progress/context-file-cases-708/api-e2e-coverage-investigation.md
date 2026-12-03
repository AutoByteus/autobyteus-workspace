# API/E2E Coverage Investigation — autobyteus-708 Round 1 (context-file-cases-708)

- Package: requirements-doc.md (Round 1: REQ-001…004, AC-001…005; Round 2 follows), design-spec.md (SR-001…003),
  implementation-handoff.md (IR-001, commit `91019ace0d`, on the Round 2 design `51b294c049`; base `b8dc529f70`).
- Classification: Round 1 is Small–Medium / Low, direct route. Two server E2E test files change; no product source.
- Testing guideline: `TESTING.md`. No source changed, so no whole suite applies. The cheap gates (the server typecheck, as
  the test files are typechecked) and the guards ("anything") do.
- **Validated tree:** my own checkout of `91019ace0d` under `/tmp/api708`.

## What Round 1 must prove

- Case 1 green on the current model (AC-002), with its assertions kept.
- Case 2 left red: the accepted product defect (an interrupted `20260926` followed by `20261111` within its lease leaves old
  `/members/%2Fworker/` locators). Its fix is Round 2 (REQ-R2-1/2). So AC-001 is `Next Round`, waiting for Round 2's
  runner change and repair.
- The token-usage E2E without `DB_TYPE`/`DATABASE_URL` (AC-003).
- The red ranges (AC-004).

## Reuse decisions

| Check | Decision | Why |
| --- | --- | --- |
| IMP-02 (the bisect points `p437` green, `m469a` red for case 1) | Reused | the commits do not change; each point was built from its own worktree |
| IMP-04 (case 2 staged in the released shape: the crash fires, the defect shows) | Reused, and seen again in API-001 | — |
| IMP-08/09 (the whole file; case 1 twice alone) | Rerun once (API-001) | own checkout |

## Plan

| Case | Proves | How |
| --- | --- | --- |
| API-001 | AC-002; case 2's documented state | the gated file, `RUN_CONTEXT_FILE_PROCESS_E2E=1`, after the server build |
| API-002 | AC-003 | the token-usage file; the file's remaining database references |
| API-003 | gates | the server typecheck; the web guards |
| API-004 | AC-004 | Reused IMP-02 |

# API/E2E Coverage Investigation — Round 2 (IR-003, code at `04a9ab356e`)

- Classification: Large / High, reviewed route (code review CRR-001 passed). Source changed: the migration runner
  (`app-data-migration-runner.ts`), the registry, and the new repair `20261203_old_team_member_attachment_links_v1`.
- Testing guideline: server source changed, so the whole server unit suite and `test:integration` (implementation's row,
  not run in IR-003: "heavy") and the whole server E2E (mine) are due once; the server typecheck is a cheap gate.
- **Validated tree:** my own checkout of `04a9ab356e` (`/tmp/api708/clone-r2`). The branch head `307cb1fd0d` adds only
  documents.

## Reuse decisions

| Check | Decision | Why |
| --- | --- | --- |
| IMP-R2-13 (the spec set 113/113), IMP-R2-14/15 (the gated E2E file 4 + 5 on `04a9ab356e`), IMP-R2-01/06/12 (the reds) | Reused | ran on this commit, or on the bases they name; logs with their lines |

## Plan (what no record covers)

| Case | Proves | How |
| --- | --- | --- |
| API-R2-04 | AC-R2-3 on real released data | 677's upgrade E2E with a released v1.5.15-beta.4 build writing real Team and Org runs; this build upgrades them (the chain now ends with the repair); UP-001 asserts every other byte is kept |
| API-R2-05 | gate | the server typecheck |
| API-R2-06 | regression | the whole server unit suite and `test:integration` |
| API-R2-07 | regression | the whole server E2E |

# API/E2E Coverage Investigation — Round 2 revalidation (IR-004, code at `0bc3bd009f`)

- Trigger: CRR-003 passed (CR-001 resolved). The fix `0bc3bd009f` changes only the four registry-position test files
  (17+/6−); no source changed since `04a9ab356e` (`git diff --stat 04a9ab356e 0bc3bd009f` outside `tickets/`).
- **Validated tree:** my own checkout `/tmp/api708/clone-r2`, moved to `0bc3bd009f`. Its server build is from
  `04a9ab356e`, whose source is the same.

## Reuse decisions

| Check | Decision | Why |
| --- | --- | --- |
| IMP-R2-16 (the whole server `test:unit` at `0bc3bd009f`: 1,151 files, 9,640 tests passed) | Reused | ran on this commit; the log names its totals |
| API-R2-04, -05 and the integration result of API-R2-06 (on `04a9ab356e`) | Reused | the source they exercise is unchanged; only four unit test files differ |
| IMP-R2-13/14/15 (Round 2's spec set and gated E2E) | Reused | as before |

## Plan (what no record covers)

| Case | Proves | How |
| --- | --- | --- |
| API-R2-08 | AC-R2-5, closes API-R2-06 | the four fixed files with `tests/unit/app-data-migrations`, on `0bc3bd009f` |
| API-R2-07 | regression | the whole server E2E (`pnpm test:e2e`), run as its own task |

# API/E2E Coverage Investigation — Round 2, IR-005 (fix `182ddfc860`)

- Trigger: CRR-005 Pass (CR-002, my API-R2-09, resolved). Outside `tickets/`, `0bc3bd009f..182ddfc860` changes one E2E
  file (`custom-provider-readable-id-startup-migration.e2e.test.ts`, 10+/31−), and no source.
- Reuse: everything in API-REV-003 except API-R2-09 stands (same source, same other tests); IMP-R2-17 (the file 5/5,
  `tsc` of the file exit 0) reused for the typecheck of the file.
- Plan: API-R2-10, the file on my checkout at `182ddfc860`, plus the restated case against the base server (the
  15-minute window) to show it tells the two behaviors apart.
