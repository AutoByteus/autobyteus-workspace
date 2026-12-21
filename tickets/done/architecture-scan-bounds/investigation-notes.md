# Investigation Notes · autobyteus-144 · architecture-scan-bounds

## Initial Request And Clarifications

- Task **autobyteus-144**, from /project_task_manager, standalone (not part of autobyteus-98). Title: "Whole-tree architecture scan tests time out under load at vitest's 5 s default (application-framework-boundaries AFB-001–005 again): give each a named per-case bound sized to its measured work".
- Direction (Task text):
  - Every test in `autobyteus-server-ts/tests/architecture/` that scans the whole tree gets a named per-case bound sized to its measured work, as autobyteus-137 did. Assertions stay unchanged.
  - First measure which architecture cases are whole-tree scans and how long each takes alone and under load.
  - Check whether one scan shared by the cases is cheaper than a bound. The team chooses.
- Done when (Task text):
  - merged on `personal` and verified: every whole-tree architecture case has its named bound or a shared scan, the architecture suite is green under load as in a normal round, and typecheck is at baseline;
  - the ticket, worktree and branch are cleaned up and the follow-ups recorded;
  - the proposed TESTING.md wording is sent to the Project Task Manager, not applied.
- Constraints:
  - test-only; no production change; no assertion changed, skipped or removed;
  - no rule-file change; no release or tag; no running node touched;
  - bounded testing (the scans are heavy: run them alone);
  - NAS-80 and the seven app-data-migration order tests are known Mac autobyteus-827 failures, to be recorded, not fixed.
- Base: origin/personal `2e9eb4e7d22312cc7b510b598515f563fcdb5b3f`, fetched right before the worktree was created.

## Evidence

| ID | Finding | Source |
| --- | --- | --- |
| E1 | The reported case: AFB-001–005, `application-framework-boundaries.test.ts:1716`, ran 17,992 ms in a full run and 7,667 ms focused, against the 5,000 ms default. On base it ran 1,733 ms alone. No assertion failed. It was found before as autobyteus-108 FU-001 and autobyteus-111 FU-002. | Task context files `IMP-05*.excerpt.log`, `r142-follow-ups.md` |
| E2 | Server unit config: `testTimeout` is not set, so vitest's default of 5,000 ms applies. The architecture suite is part of `test:unit`. | `autobyteus-server-ts/vitest.config.ts` (no `testTimeout`), `package.json:25` `test:unit` |
| E3 | The bounds that exist on base are four different local forms, all for the same reason. | base source; SD-01 column 4 |
|  | `tracked-imports.test.ts` has a named local `REPOSITORY_SCAN_TIMEOUT_MS = 60_000`, from autobyteus-137. | |
|  | `agent-provider-composition-boundaries.test.ts` has a named local `WHOLE_SOURCE_SCAN_TIMEOUT_MS = 30_000` on 3 of its 10 whole-tree cases. | |
|  | AFB :1736 has a bare `30_000`, and AFB :2818 a bare `15_000`. | |
|  | So 6 of the 27 whole-tree cases carry four local forms, and 21 have no bound. | |
|  | AFB :1735 has a comment explaining its bare bound: "Scans the whole source tree: well under a second alone, but slower under full-suite load". Its fact is wrong: 2.8 s alone (M2). | |
| E4 | Classification of all 86 cases under `tests/architecture/`. A TS-AST walk (`/tmp/144/classify.cjs`, `roots.cjs`) follows each `it()` body and the same-file helpers and checker methods it calls. It records whether the case walks a folder (`WALK`), whether it builds a fixture repository, and its existing bound. SD-01 has no root column: the root of each walk was read from the case code. The architecture review's probe counted the files and folders each case reads on base and confirmed the same 27 (`evidence/AR-02-files-read-per-case.txt`). SD-01 also marks AFB :2305 and :2536 `WALK`, but they read named files or in-memory sources, so they are neither whole-tree nor subfolder walks. | `evidence/SD-01-classify.tsv`, `evidence/AR-02-files-read-per-case.txt` |
|  | 27 cases read a whole source root synchronously: the server's `src` or `tests`, the web app, or the repository. They are listed in design-spec.md. | |
|  | Other cases walk only a subfolder (projects-boundaries, user-file-replies' REST folder, agent-tool-result adapters, application-agent-addressing, node-access :52/:62, e2e-node-credential-paths `tests/e2e`, AFB :2383/:2900/:2915/:2927/:2937), or build a small fixture repository (AFB :2285, 51 ms, keeps its bare 30_000), or do no walk. | |
|  | Two have their own unrelated bounds: web-generated-graphql-current spawns codegen with 180_000, and server-package-contents' `beforeAll` builds with 120_000. | |
| E5 | M2, base, architecture suite alone, 1 worker: 86 tests, 1 failure (NAS-80, the known Mac 827 B). | `evidence/SD-02-durations.md` |
|  | The slowest whole-tree cases: APC :569 4.3 s, two more APC cases 3.6 s each, AFB :1736 2.8 s, tracked-imports 2.5 s, AFB :2573 2.2 s, AFB :1716 1.9 s. | |
|  | The slowest subfolder walk is AFB :2900 at 414 ms. | |
| E6 | M3, base, full `test:unit` under the host's normal load (load average about 2.5–3.9, default workers): 11,201 tests in 1,237 s. 8 failures, all known: the seven migration-order tests (827 C) and NAS-80. The slowest architecture case was 4.8 s, just under the 5 s default. No timeout this time. | `evidence/SD-02-durations.md` |
| E7 | The same cases ran about 10 times slower in a loaded round (E1: 1.7 s alone, 18 s in the round), so 5 s is too low for this work. | E1, E5 |
|  | The worst observed is 18 s. A 60 s bound leaves more than 3 times that margin and still fails a scan that finishes past it within about a minute. A case that never returns is not interrupted at any bound (E13). | |
|  | autobyteus-137 chose 60 s for the repository scan, measured at 2.5 s alone here. | |
| E8 | A shared scan cannot replace a bound. | measured 2026-12-21 |
|  | A bare walk and read of the server `src` takes about 0.55 s (2,396 files, 11.9 MB). | |
|  | Most of each case's cost is its own TypeScript parse and checks of the files it reads. | |
|  | A shared cache would make later cases cheaper, but the first case still pays the full scan: about 4 s alone, about 40 s at the 10× load of E7. So that case still needs a bound above 5 s. | |
|  | Sharing would also change how 9 files read source, which is a larger test refactor than the Task's fix. | |
|  | Decision: bounds now; a shared parsed-source cache is recorded as a not-urgent suite-speed follow-up (FU-001). | |
| E9 | Trial: one shared constant in `tests/helpers/whole-tree-scan-timeout.ts`, set on the 27 cases (`evidence/SD-00-trial.diff`, 10 files, 44+/35−). Checks: | `evidence/SD-02-durations.md`, `SD-M6-trial-1s.log`, `SD-M7-base-1s.log` |
|  | Typecheck: production 0; tests 845 in 274 (the baseline). | |
|  | M4, trial alone: only NAS-80 fails. | |
|  | M5, trial full `test:unit` under load: only the 8 known failures; the slowest architecture case is 4.8 s. | |
|  | M6, trial with `--testTimeout=1000`: only NAS-80 fails. Every case slower than 1 s therefore has a bound of its own. | |
|  | M7, base with `--testTimeout=1000`: 6 timeouts (APC :457, app-data-migration :117 and :121, AFB :1716 and :2573, runtime-labels :25) plus NAS-80. That count belongs to this run: the architecture review's two base runs at 1 s gave 0 and 1 (AFB :2573 at 1,040 ms). The base count is contrast, not the check; the check is the trial's result. | |
|  | The JSON reporter hides the timeout message. The base runtime-labels case run alone at 1 s prints `Test timed out in 1000ms`. | |
|  | So the bounds cover every slow whole-tree case, and only bound, import and constant lines changed. | |
| E10 | Placement for the proposed rule: TESTING.md Rule 12 already says "A `beforeAll` that loads something heavy (a Monaco import) gets its own hook timeout, not the default 10 s" and "a failure that only a slow machine causes is the test's to fix". The whole-tree sentence belongs right after the Monaco sentence. | TESTING.md Rules, Rule 12 |
| E11 | Whole-file dead-code check of the touched files (architecture review AR-001; `tsc --noUnusedLocals --noUnusedParameters` repeated until nothing changes, plus a scan for write-only properties). | design-review-report.md, Removal; `evidence/AR-01-dead-declarations.diff` |
|  | APC holds 22 declarations nothing calls, 268 lines: 15 found first, then 7 that become unused once those go. AFB holds 8, 118 lines (4, then 4). Names: requirements-doc.md In Scope. | |
|  | I confirmed it on base: each name occurs only in its own file. The first-round names occur once, their declaration; the others occur only in their declaration and in the removed code. | `grep -w` per name, 2026-12-21 |
|  | Their last callers went in `37d05c7f71` (2026-09-01). `sr013RequiredObjectProperty` holds 3 `expect` calls that no case runs. The other 8 touched files have none, and no file has a write-only property. | |
|  | With the removal: typecheck production 0; tests 840 in 272, from 845 in 274. The 5 errors that go were inside the dead code; the remaining set is identical. APC and AFB pass 39/39. | |
| E12 | The server typecheck gate (`pnpm -C autobyteus-server-ts typecheck`) fails when a test file's error count goes down, until `typecheck:update-baseline` shrinks `typecheck-baseline.json`; the update refuses growth. The baseline has APC 4 and AFB 1, all inside the removed code, so the removal needs the shrink. A shrink-only baseline is a build input that needs only the typecheck gate on a fresh clone (frozen install, both typechecks), not the packaging. My design ran `node ./scripts/typecheck.mjs` and missed this (IR-001 DI-001). | TESTING.md:42 and :354–356; `typecheck-baseline.json:24–25`; `evidence/IMP-04-typecheck.excerpt.log` |
| E13 | vitest's timeout fails a synchronous case that returns after its limit. It cannot interrupt a case that never returns, because the test runs on the same thread (for example a `spawnSync` that hangs, autobyteus-137 SR-003). The bound turns a slow scan that finishes into a failure, but not a true hang. | IR-001; autobyteus-137 SR-003 |

## Assumptions

- "Loaded as in a normal round" means the host's usual load with the default workers (E6), not generated load. TESTING.md forbids generating load to provoke a failure. The 10× case (E1) is past data, not something rerun here.
- One host only (linux-arm64 container, 10 CPUs). A slower machine scales every case alike, and 60 s leaves the margin of E7.

## Known Failures (not this Task)

- NAS-80 (`node-access-boundaries.test.ts`, "names every scenario…"): Mac autobyteus-827 B. It fails on base and on the trial alike.
- The seven app-data-migration registration-order tests: Mac autobyteus-827 C. They fail on base and on the trial alike.
