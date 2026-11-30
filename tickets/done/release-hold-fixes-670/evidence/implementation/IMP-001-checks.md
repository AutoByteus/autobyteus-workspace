# IMP-001 — Red on the base, then the checks

- Date: 2026-11-28. Worktree `<worktree>`, branch `codex/release-hold-fixes-670`.
- Base: `origin/personal` @ `730ccd18bb`. The change is commit `e4b7fba56b`.
- Every run used `env -i PATH HOME TMPDIR USER`, one heavy run at a time. Load averages are given where they matter; other
  agents keep the machine busy.

## Red on the base (`735e66c83d`, the design commit)

`NUXT_TEST=true pnpm -C autobyteus-web exec vitest run scripts/__tests__/mobileBuildChecks.spec.ts tests/integration/app-font-size-fixed-px-audit.integration.test.ts`:

- `Tests 2 failed | 8 passed (10)`.
- The demo coverage names `SetUsageLimitSwitchEnabled` as unanswered.
- The font audit names `components/settings/nodes/NodeRow.vue` line 39, `text-[11px]`.

After D-1 and D-2: `Tests 10 passed (10)`.

## AC-002: the label sizes by rem

- The `NodeRow.spec.ts` sandbox-label case also asserts the label's class:
  - it has `text-[0.6875rem]`;
  - it has no `text-[<n>px]` class.
- With the fix: 19 of 19. With the base's `NodeRow.vue` swapped in (restored after): `1 failed | 18 passed`.
- At the default Text size the root is 100% (`display/fontSize/appFontSizePresets.ts`, `default.rootPercent: 100`),
  which is 16 px, so `0.6875rem` = 11 px, the size before the change. Settings already uses the same class
  (`PhonesPanel.vue`, `VoiceMicrophonePanel.vue`).

## AC-001: the demo build from a fresh clone

Steps:

1. `git clone --no-local --branch codex/release-hold-fixes-670 <worktree> <tmp>/repo`, at head `e4b7fba56b`.
2. `pnpm install --frozen-lockfile`, nothing else (9 s, warm store).
3. `bash autobyteus-ios/scripts/prepare-demo-web.sh --build`.

The script ran to the end. Its own check printed "The demo answers all 265 compiled operations (handled or listed as
unreachable)", the build copied `DemoWeb` (12 M), and it exited 0 (40 s in total). The clone was removed afterwards.

## AC-003: the suites and checks

| Check | Result |
| --- | --- |
| `pnpm -C autobyteus-web typecheck` | PASS: production 0 errors; tests 85 in 35 files (baseline) |
| `pnpm -C autobyteus-web test:nuxt --run` | `Test Files 821 passed (821)`, `Tests 6399 passed \| 2 skipped (6401)`. The load rose from 36 to 224 during the run |
| `pnpm -C autobyteus-web test:electron --run` | `Test Files 65 passed (65)`, `Tests 543 passed (543)`, started when the 1-minute load average was below 40 (39–45 during the run) |
| `guard:web-boundary`, `guard:localization-boundary` | Passed |
| `audit:localization-literals` | Passed with zero unresolved findings |
| `pnpm check:contract-dist` | PASS: 3 contract packages |

No red item remains. `PortOwnerInspectorFaults` (FU-001) passed in this run.
