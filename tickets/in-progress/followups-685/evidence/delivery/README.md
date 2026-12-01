# Delivery evidence — autobyteus-685 (followups-685), Round A, round DR-001

Checks the Delivery Engineer ran for Round A on the ticket commit `f28a43f145` (the implementer's `5b0a723b0d` and API/E2E's validation commit, which changes no code), in a **separate delivery worktree** (`followups-685-delivery`, its own install): the ticket's own worktree is shared with the implementer's Round B work, which was running e2e processes in it, and a typecheck there would rebuild the shared packages' `dist/` under those runs. `origin/personal` `b835c56f5c` had not moved since bootstrap, so there was no integration refresh and nothing merged into the ticket branch.
macOS arm64, Node v22, pnpm 10.28.2; machine load 30 to 70 during the checks. API/E2E's evidence is in `../api-e2e/` (API-001 to API-003), the implementation's in `../implementation/` (`IMP-A1-01` to `IMP-A4-02`).

| File | Check | Command | What it shows |
| --- | --- | --- | --- |
| `DEL-01-web-typecheck.log` | the web typecheck: Round A changes a web test file (`languageDetector.spec.ts`), and the implementation handoff lists only the server typecheck | `pnpm -C autobyteus-web typecheck` | at baseline: `production errors: 0; test-file errors: 85 in 35 files (baseline 85 in 35 files)`, `exit 0` |
| `DEL-01-server-typecheck.log` | the server typecheck, which covers the two changed server test files (the implementation's own run is on the same test code) | `pnpm -C autobyteus-server-ts typecheck` | at baseline: `production errors: 0; test-file errors: 971 in 298 files (baseline 971 in 298 files)`, `exit 0` |
| `DEL-02-language-detector-spec.log` | the one cheap spec of the round, run on delivery's own tree | `NUXT_TEST=true pnpm -C autobyteus-web exec vitest run utils/highlighting/__tests__/languageDetector.spec.ts` | `Tests 38 passed (38)` at load 70 |

What delivery opened itself (not only the report's summary):

- **AC-A1** (`../implementation/IMP-A1-01-red-base-under-load.log`, `IMP-A1-02-green-load-and-quiet.log`; `../api-e2e/API-001-a1/`): on the base at load 273 to 322 the spec's hook fails with `Hook timed out in 10000ms` and 38 tests are skipped; the changed spec passes 38 of 38 at load 290 to 378 (55 s, which is why the hook's 120 s is the right size) and quiet; API/E2E's own runs pass at load 222 and 54.
- **AC-A4** (`../api-e2e/API-002-a4/`): PRS without the delay `2 passed`; with the 600 ms CLI delay `2 passed` (PRS-01 3320 ms, so the delay applied); the base's test file with the same delay `PRS-01 … the Antigravity agent answered: expected false to be true` at `:359`, which is 677's reproduction. The first delayed attempt (a copy of the CLI under `/tmp`) failed because of the copy's location, not the branch: `a4-delayed.txt` and the report's deviation say so; the passing delayed run used a copy beside the original.
- **AC-A2 and AC-A3** (`../api-e2e/API-003-rc/`): the whole `remote-delegation-two-server` file `62 passed (62)` in 742 s at load 82 falling to 18; the receipt's RC-50 shows `ownLog 59`, `ownLogTies 46`, `mateRowTies 36`, pages 50 + 9, so the ties the old assertion could not survive were present and the new one (the full order against the node's own log, by the product's rule) passed; RC-12's `teamLiveAtStart` and `teamLiveAtBusy` are both live (the premise assertion held); RC-31, RC-35 and RC-37 are recorded.
- **AC-A5**: `git diff --name-only b835c56f5c f28a43f145 -- . ':!tickets'` lists exactly the three test files; `git diff 5b0a723b0d f28a43f145 -- . ':!tickets'` is empty (API/E2E changed no code).
- The test diffs themselves, read by delivery: RC-50's expectation is stronger than before (the whole order, not three rows); RC-12 gains a premise assertion; RC-37 names its precondition; PRS-01 waits for the trace it asserts on (`until`, 30 s, labelled); both server files refuse to start a node on data under `~/.autobyteus`. No assertion was weakened. PRS-02's two other reads after a `receives` assert the switch marker and segments, written when the switch starts, so they were rightly left alone (the design's own condition for A-4).

Not run, with the reason:

- the two-server e2e files, whole (about 13 minutes with the heaviest case 90 s of waiting) and PRS on delivery's tree: the base is unchanged, the test code is the code API/E2E ran (PRS twice, without and with the delay; the RC file once, 62 of 62) and the implementer ran (PRS with and without the delay; the RC file four times), and delivery's own build in a second worktree would add no information. RELEASE.md: delivery audits and does not redo what the evidence already proves;
- the server unit, integration and web suites, the guards, the demo and the builds: no product code, no GraphQL document, no shared foundation changed (TESTING.md "Rerun by impact");
- the fresh-start build: no build input changed;
- Round B: not delivered here.
