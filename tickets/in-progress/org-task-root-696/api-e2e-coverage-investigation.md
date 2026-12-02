# API/E2E Coverage Investigation — autobyteus-696 (org-task-root-696)

- Package: requirements-doc.md (REQ-001, REQ-002; AC-001…004), design-spec.md (SR-001), implementation-handoff.md
  (IR-001, commit `e17fe407b7`, base `origin/personal` `b624aea78f`).
- Classification: Small / Low, direct route. Server source only (`listed-top-run.ts`, the collaboration composition, the
  Task views); the web is unchanged.
- Testing guideline: `TESTING.md` (rerun by impact, cheap gates and whole suites, machine load).
- **Validated tree:** my own checkout of `e17fe407b7` (`/tmp/api696/clone`): frozen install, server build,
  `test:integration:prepare`.

## Scenarios

The founder's journey (SR-080 under CM-3): a Task that an Org delegated, through an agent unit or a Team unit at any
depth, opens its worker from its card. This works on the Workspace page's Projects panel and on the Projects page, as it
does for an Agent or Team delegator.

## Existing coverage and reuse

| Check | Decision | Why |
| --- | --- | --- |
| IMP-01 (new `listed-top-run.test.ts` 4/4, projects unit specs 308/308, typecheck) | rerun the two changed spec files myself (cheap); typecheck as a cheap gate | own checkout, rule 3 |
| IMP-02 (`project-change-feed.e2e.test.ts`, red with the base resolver, green 8/8) | green rerun myself; the red **Reused** (ran with the base resolver on this change; nothing it exercises changed since) | evidence `IMP-02-feed-topRun.log` has the header and the failing line |
| IMP-03 (SDV-06 on `cb5e1c80f3` Pass, `dc9df13941` Fail on the Org, the fix Pass) | the bisect commits' runs **Reused** for AC-003 (those commits do not change); the fix run **rerun** on my checkout; plus a red of my own with only the server fix undone on the same tree | it proves the fix is what makes SDV-06 pass, not other differences between the bisect commits |

## Plan

| Case | Proves | How |
| --- | --- | --- |
| API-001 | AC-002 | `listed-top-run.test.ts`, `task-root-view.test.ts`, `project-change-feed.e2e.test.ts` (8) on my checkout |
| API-002 | AC-001 | `stopped-delegator-views-probe.mjs --cases SDV-06` on my checkout: 12 openings; I look at the Org pictures |
| API-003 | AC-001 (red), REQ-002 | SDV-06 with `collaboration-composition.ts`'s `topRun` resolver back to `tree.topOf` (server rebuilt), Org only red; restored and rebuilt |
| API-004 | AC-003 | Reused IMP-03 (`cb5e1c80f3` Pass, `dc9df13941` Fail) |
| API-005 | AC-004 | once per ticket (server source changed): `pnpm -C autobyteus-server-ts typecheck` (gate); the whole server unit suite and `test:integration` (implementation left them to me); **the whole server E2E suite, `pnpm test:e2e`** (API/E2E); web unchanged, so no web suite |

Load: `uptime` before each heavy run; above 20 or with two heavy runs going, a narrower check first, never a wait loop.
The PM's quiet window (13:25 to about 14:15 CET) holds every build, suite and probe.
