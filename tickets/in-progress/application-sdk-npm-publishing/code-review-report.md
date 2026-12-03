# Code Review Report — application-sdk-npm-publishing (autobyteus-45)

Latest result: round 6 (`CRR-006`), the **API/E2E failure-origin review** of API-REV-003. The last implementation-review result is `CRR-004` (Pass, full scorecard), the report at commit `accb11f6c3`. Its structural checks and scorecard stand. As this entry point requires, this round repeats neither the source audit nor the scorecard. Earlier reports:
- `CRR-001`: commit `feb098e3c2`;
- `CRR-002`: commit `e994f45b01`;
- `CRR-003`: commit `f10291d2b6`.

## Review Round Meta

- Review Entry Point: `API/E2E Failure-Origin Review`
- Trigger: API/E2E `API-REV-003` Fail. Delivery's pre-tag devkit run (DR-002, `evidence/DEL-16`) failed 1 of 72 cases: "Ctrl-C on dev and on start force-stops an engine whose close never yields". API/E2E made the failure deterministic (API-27) and reproduced it on the GitHub runner (API-29, run 47066818772: 69 pass, 3 fail).
- Requirements Doc Reviewed As Context: `requirements-doc.md` (AC-009; REQ-006/QR-003 for the stop rule)
- Design Spec Reviewed As Context: `design-spec.md` at SR-006:
  - R4 `ready`: "The host serves at `url`";
  - DS-002;
  - the tests row ("Ctrl-C …", "engine crash after `ready` … `dev` keeps watching").
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md` (FU-003), `release-deployment-report.md` (DR-002), `TESTING.md` (`99044f1c67`)
- Relevant Solution / Architecture / Implementation / API/E2E / Delivery Revision IDs: `SR-006` / `ARCH-REV-004` / `IR-002` (the force-kill case), `IR-001` (the restart and crash cases) / `API-REV-003` / `DR-002`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-006`
- Current Review Round: `6`
- Review Scope: `N/A` (failure-origin round)
- Task size: `Large`; Architectural risk: `High`. Unchanged.

## Failure Context

- Failing scenarios: three `dev` cases in `autobyteus-application-devkit/tests/autobyteus-cli-engine.test.mjs`:
  - "dev packs, serves …, restarts the host on a source change …" (IR-001);
  - "dev reports an engine crash, keeps watching and starts a new host on the next change" (IR-001);
  - "Ctrl-C on dev and on start force-stops an engine whose close never yields …" (IR-002, the CR-001 test).
- Command: `env -u NODE_ENV pnpm -C autobyteus-application-devkit test`
- Expected: passes at any machine speed. Observed: a case appends to `src/frontend/app.ts` as soon as `dev` prints `Standalone application ready` (or the crash report). The watcher is not up yet, so the edit is never noticed, and the case times out.
- Product source since CRR-004: only `minimum-autobyteus-version.ts` (beta.7 → beta.8). The rest of the devkit `src/` is byte-identical. The other changes are the base merge (docker, launcher, dev-runtime scripts) and API/E2E's test fault (`eefbea40df`).

## Origin Analysis

**The mechanism, confirmed in the source.** `standalone-development-session.ts` l.70 prints `ready` inside `buildAndStart(false)`. Only afterwards does l.81 `await watchApplicationProject(...)` run, and chokidar starts with `ignoreInitial: true` (`application-project-watch.ts` l.15). An edit made before the watcher's `ready` event is never reported. API-25 matches this exactly:
- across 20 unloaded runs, `ready` → watcher up took 6–13 ms (median 9);
- the single lost edit (run 7) was made 6 ms after `ready`, with the watcher up at 8 ms;
- every edit made after the watcher was up was noticed.

**Does the product break approved behavior?** No:
- **The contract holds.** The design defines `ready` as "the host serves at `url`" (R4, DS-002). That is true when it is printed. Neither the requirements nor the design promise that `ready` means "watching". `dev` does keep watching, and the next change does start a new host, once the watcher is up.
- **No supported product scenario reaches the window.** The actor who edits sources under `dev` is a developer saving a file. Saving 6–13 ms after `ready` appears is `Technically Possible but Unsupported/Contrived` for that actor. Only a script that edits on the `ready` line reaches it, and the tests are that script. A test cannot establish its own scenario (Principle 6, independent origin). So the lost edit *in this window* supports no finding against the product.
- **The ordering is the base's.** `5dd41fbd33` also runs `buildAndStart(false)` and then `watchApplicationProject`. The adjacent windows that a developer *can* reach are recorded as follow-ups:
  - an edit saved while `dev` starts up (pack, engine start) is not picked up: **FU-007**, new;
  - Ctrl-C before the handler is registered: **FU-003**.

**So the origin is invalid test synchronization in durable tests this ticket added.** All three cases act on a state that the line they wait for does not announce:
- the restart case edits right after the first `ready`;
- the crash case edits right after the crash report, which prints as soon as the engine exits and can come before the watcher;
- the force-kill case edits right after the first `ready`. Its own comment says `dev` "registers its Ctrl-C handler only after its file watcher is up, a moment after it prints 'ready'", yet it makes its first edit without waiting for that moment.

On an unloaded machine the edit normally lands after the watcher, so the cases passed in CI. DEL-16 lost the race once, and API-27's 1.5 s late watcher loses it every time.

**Review gap (mine).**
- CRR-002 passed the force-kill test, and its comment states the gap in plain words: the handler and the watcher come "a moment after" `ready`. I should have asked what makes the first edit safe.
- CRR-001 passed the restart and crash cases with the same pattern.

This was detectable from the test source. It does not change any score of the implementation source, because the defect is in the tests and the product path is unchanged. It lowers the test-readiness evidence behind CRR-002's "API/E2E Readiness 9.4": that score had counted these cases as reliable proof of the dev restart and force-kill paths. Once the tests synchronize on the watcher, the original rationale stands.

## The Remedies API/E2E Probed (API-28)

- **(A) Product reorder** (print `ready` after the watcher and handler): this fixes FU-003/FU-007 too. But it changes product code just before a publish for a window that no supported scenario reaches. The behavior is base behavior, outside the Change Scope, and it would reopen source review and the released-engine lifecycle reruns. It is not required by this failure, so it belongs to FU-007 and FU-003.
- **(B) Tests only**, which is the owning fix. Two shapes:
  - **Preferred:** extend the existing test preload (`slow-watcher-hooks.mjs`, which already wraps `watchApplicationProject` and prints a notice) to print a second marker once `start(input)` has resolved, e.g. `[slow-watcher] the project watcher is up`. Each `dev` case waits for that marker before its first edit, and the crash case waits for both the crash report and the marker. This is deterministic, needs no retries, and keeps the exact start/close counts the cases assert. It also matches the real actor, who saves long after the watcher is up.
  - **Acceptable:** re-saving until `dev` prints `Application source changed`, the shape API-28 probed (13/13), with an interval well above the notice latency. But a late notice from save N after save N+1 queues a second restart (the watcher's `pendingPath` loop). The restart case asserts exactly one `close` before Ctrl-C, so under load this can flake the same way. Prefer the marker.
- Either way, keep the 1.5 s late watcher. It is a good forcing check: it asserts it was applied (`SLOW_WATCHER_NOTICE`), so a module rename that silently disabled it would fail loudly. Without the fix, all three cases fail every time.

## Findings

| Finding ID | Where | Evidence | Required Action | Classification / Owner |
| --- | --- | --- | --- | --- |
| CR-007 | `autobyteus-cli-engine.test.mjs`: the restart, crash and force-kill `dev` cases make their first edit on a line (`ready` or the crash report) that does not announce the watcher | Session l.70 vs l.81; watcher `ignoreInitial: true`; API-25 run 7; API-27 3/13 fail with the late watcher; API-29 on the runner | The cases wait until the watcher is up before the first edit (preferred: a "watcher is up" marker from the existing test preload). Keep the late-watcher fault on | `Local Fix`, API/E2E |

## Classification

- **Failure origin:** invalid/stale test (test-synchronization defect in durable tests this ticket added), plus an earlier review gap (CRR-001/CRR-002). It is not an implementation defect: the product meets its `ready` contract, and the window is not reachable by a supported scenario.
- **Classification:** `Local Fix` owned by **API/E2E** (test code). This differs from API/E2E's preliminary reading (implementation): no product change is needed or recommended for this ticket.
- **After the fix:**
  - API/E2E runs API-30: the devkit suite from a fresh start with the late watcher on, and the GitHub `verify` run. Because product source does not change, the beta.8 lifecycle evidence (API-26) stands.
  - Then a proportional test-code review of the changed test files, including `slow-watcher.mjs` and `slow-watcher-hooks.mjs`.
- **Affected criterion:** AC-009 remains Not Proven until the `verify` run is green. AC-001..AC-008 and AC-010 are unaffected.

## Follow-ups

- **FU-007** (new, not urgent): `dev` misses edits saved while it starts up. It has the same ordering as FU-003, and the suggested fix covers both.
- **FU-008** (new, not urgent): three ticket-added test files leave `/tmp/abx-*` folders (API/E2E's observation, placed here). This is unrelated to the failure, so it is a follow-up at this entry point; it sits next to FU-005.
- FU-003, FU-004, FU-005 and FU-006 are unchanged.

## Recommended Recipient

- `/api_e2e_engineer` (failure-origin confirms a test-code problem).

## Residual Risks

- Until FU-007/FU-003 are fixed, a script or agent that edits on `dev`'s `ready` line can lose its first edit. People are not affected in practice, and the documented contract (`ready` = serving) holds.
- Carried forward:
  - AC-011 and the publish job;
  - DEC-006;
  - API-23 Not Tested;
  - the `terminal close`, SIGTERM, kill, busy-port and Studio lifecycle cases were last run on beta.7, while beta.8 has only the core `validate`/`start`/`dev`/Ctrl-C set (API-26).

## Latest Authoritative Result

- Review Decision: `Fail` (failure origin confirmed)
- Review Entry Point: `API/E2E Failure-Origin Review`
- Supported Product Scenario Gate: `Pass` for the product. The edit-on-`ready` window is `Technically Possible but Unsupported/Contrived` for a developer, and the start-up edit is recorded as FU-007.
- Material-Premise Gate: `Pass`. The premise "the watcher is up when `ready` prints" is reclassified as false, and it was never part of the contract.
- Score Summary: N/A (failure-origin round; CRR-004 scores stand)
- Failure Origin: invalid test synchronization in ticket-added durable tests; earlier review gap (CRR-001/CRR-002)
- Classification: `Local Fix`, owner API/E2E
- Recommended Recipient: `/api_e2e_engineer`
