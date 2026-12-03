# API/E2E Coverage Investigation — autobyteus-703 (episodic-catalog-703)

- Package: `requirements-doc.md` (REQ-001…004, AC-001…006; SR-003), `design-spec.md`, `implementation-handoff.md`
  (IR-002; code `d4bf21186d`, documents to `3113204da8`; base `origin/personal` `251999bb7f`).
- Classification: Medium / Low, direct route (SR-003). Output on Pass: `/delivery_engineer`.
- **Validated tree:** my own checkout of `3113204da8` (`git clone --no-local` of the worktree into `/tmp/api703/clone`):
  frozen install (`CI=true`), `prepare:source`, the server build, `test:integration:prepare`.
- Testing guideline: `TESTING.md`. Server source changed (`run-folder-discovery.ts`, `episodic-catalog.ts`, a GraphQL
  comment), so these whole suites are due once:
  - the web guards and the localization audit ("anything");
  - the whole server E2E, `pnpm test:e2e` (mine);
  - the whole server unit suite and `test:integration` (implementation's row). Implementation ran three unit suites, not
    the whole one, and handed the whole unit run to me, so I run both.

## The change and what it reaches

- `RunFolderDiscovery.rootOf` is now async. It returns the Org root for an Org unit's folder when the unit's own record
  names the Org (`containedIn`), the Org is admitted and its tree lists the folder. Otherwise it returns the family root,
  including when a record read fails.
- Its one caller is `EpisodicCatalog.journalChanged`, now a promise with a logged failure path.
- `request` ignores a resolution that lands after `stop()` (`if (this.stopped) return`).
- Other users of `RunFolderDiscovery` (memory search's index pipeline, the Memory page's explorer) use `findRuns()` only,
  which is unchanged; the full pass's own `folderRun` now calls `familyRootOf`, the same code as the old `rootOf`. The
  other `rootOf` calls in `src/` belong to the running-agents registry, a different class.
- So the impact is the episodic catalog (EC-01…EC-07 on a real server), memory search and the Memory page (through
  `findRuns()`, unchanged), and the unit suites of those modules.

## Reuse decisions

| Check | Decision | Why |
| --- | --- | --- |
| IMP-02a/b (the bisect: EC-06 passes at `cb5e1c80f3`, fails at `dc9df13941`) | Reused | fixed commits, each built from its own tree; logs name the lines |
| IMP-03 (EC-05 3 of 6 failed at the base) | Reused | the base's behavior, fixed commit |
| IMP-05 (the two AC-006 tests red on the base code) | Rerun once in my checkout | the red-first claim is the fix's proof; cheap |
| IMP-07/08 (the whole gated file 7/7 four times on the fix) | Reused for AC-006's repeats | same source (`d4bf21186d`); I add the whole run and one run alone |
| IMP-09 (three unit suites 272/272) | Superseded by the whole unit suite | — |

## Plan

| Case | Proves | How |
| --- | --- | --- |
| API-001 | gates | the server typecheck; the web guards and the localization audit |
| API-002 | AC-002 (first half), regression | the whole server E2E, `pnpm test:e2e`, `env -i`, the AGY failure gate on |
| API-003 | AC-002 (second half), AC-006's repeats | `tests/e2e/memory/episodic-catalog.e2e.test.ts` alone, gated |
| API-004 | AC-006 red first | the two new unit tests on the base's two source files, then on the fix |
| API-005 | regression | the whole server unit suite and `test:integration` |
| API-006 | AC-001, AC-003, AC-004 | the bisect (Reused), the report's 527 sentence, `git diff` for the comment commit and TESTING.md |
