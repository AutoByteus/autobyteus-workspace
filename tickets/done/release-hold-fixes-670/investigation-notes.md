# Investigation Notes

## Meta

- Package: `release-hold-fixes-670`. Task autobyteus-670 (the Project Task Manager's release hold; with autobyteus-667), Project `project_a1377344-25db-482a-97cc-ecfdb0fb495a`.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/release-hold-fixes-670`
- Branch: `codex/release-hold-fixes-670`
- Base: `origin/personal` @ `730ccd18bb` (2026-11-28). Finalization target: `origin/personal`.
- Authorities read: the solution-designer skill, its requirement, design and scope references, `DESIGN.md`, `TESTING.md` (the GraphQL and demo row, Fresh-start build).

## What I ran on the unchanged base (Measured; a clean `pnpm install --frozen-lockfile` in a new worktree)

| Check | Result | Log |
| --- | --- | --- |
| `pnpm -C autobyteus-web build:mobile-web --demo` | exit 1, before its own check: "Failed to resolve entry for package `@autobyteus/application-sdk-contracts`" | `evidence/investigation/base-demo-build.log` |
| `guard:web-boundary`, `guard:localization-boundary`, `audit:localization-literals` | exit 0 | `base-*-tail.txt` |
| `typecheck` (web) | exit 0; production 0, tests 85 in 35 files (baseline) | `base-typecheck-tail.txt` |
| `check:contract-dist` | exit 0 | `base-contract-dist-tail.txt` |
| `test:nuxt --run` | 2 failed of 6401 (821 files): the font audit and the demo coverage spec | `base-test-nuxt-summary.txt` |
| `test:electron --run` | 1 failed of 543: `PortOwnerInspectorFaults` "enforces the real 1000ms subprocess deadline", `ENOENT …/child-pid`, at load average 113–122 | `base-test-electron.log` |

## Item 1: the demo's operation coverage (autobyteus-669 FU-001)

- **The coverage spec on the source** (`scripts/__tests__/mobileBuildChecks.spec.ts`, autobyteus-584) fails with `unanswered: ["SetUsageLimitSwitchEnabled"]`. Nothing is stale or unexplained.
- **The operation:** `graphql/mutations/modelRoutingMutations.ts:11`, from autobyteus-646 (`ffa2041c20`). Its only user is `components/settings/model-routing/ModelRoutingManager.vue:117`, mounted only by `pages/settings.vue:242`.
- **The phone never sends it.** The phone has no Settings page. The list's reason `settings` already names "model routing", and its sibling operations (`SetModelRoutingEnabled`, `SetModelRouterLaunch`, `OpenModelRouterAgent`, `ModelRoutingStatus`) are listed under it.
- **The demo build's failure on a fresh install is not a defect.**
  - `build:mobile-web --demo` imports the workspace packages' `dist/`.
  - TESTING.md names `autobyteus-ios/scripts/prepare-demo-web.sh --build` as the authority: it builds those packages first (`pnpm --filter "{./autobyteus-web}^..." run build`), then the demo build. The iOS workflow runs that script.
  - The Task's command works in a prepared tree, which is where 669's delivery ran it. **The proof here is the script, from a clean clone.**

## Item 2: the font audit (autobyteus-541 FU-001)

- `components/settings/nodes/NodeRow.vue:39` uses `text-[11px]`, from autobyteus-581 (`aba07b35e3`). The audit (`tests/integration/app-font-size-fixed-px-audit.integration.test.ts`) refuses pixel font sizes in Settings, so the text follows the user's Text size.
- The app's equivalent elsewhere in Settings is `text-[0.6875rem]` (11 px at the default size): `PhonesPanel.vue:66`, `VoiceMicrophonePanel.vue:75` and the token-usage views. The look is identical at the default Text size.

## Other red items of the same kind

- **`PortOwnerInspectorFaults` (Electron suite):**
  - It failed once, with the child's pid receipt missing after the real 1000 ms deadline. The machine's load average was 113–122, from other agents.
  - Alone it passes 3 of 3 (`/tmp/sd670/base-portowner-{1,2,3}.log`).
  - The test already uses a shell child so that it starts fast. At that load even the shell had not run its first line within 1 s.
  - This is load-dependent and not a product defect, and any fix changes the test's design (for example, taking the child's pid from the spawn rather than from the child's own receipt). **Listed, not fixed:** FU-001.
- Nothing else is red in what I ran.

## Why the two items reached the base

- Each change merged with its suite's check red. The checks exist and named the exact cause: the coverage spec, and the font audit.
- No new check is needed. Running the whole web suite before merging is already TESTING.md's rule.
