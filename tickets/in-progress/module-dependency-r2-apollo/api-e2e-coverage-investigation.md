# API/E2E coverage investigation · autobyteus-98 · Round 2 Apollo ownership

## Basis — current validation, 2026-12-12

Implementation Complete (IR-001). Worktree /home/autobyteus/workspace/.codex/worktrees/module-dependency-r2-apollo, branch codex/module-dependency-r2-apollo. Root for commands. Ticket records here, web paths relative to autobyteus-web/. API-REV-002 after API-REV-001; see api-e2e-revision-record.md.

- requirements-doc.md SR-001 (e29838d7cf), investigation-notes.md UC-001–004 and A1–5, design-spec.md SR-002 (e07b6b9da5), solution-revision-record.md and solution-handoff.md through SR-004. DEC-001/002: one owner for the definition, no behavior redesign. No normative supplement.
- architecture-review-request.md SR-003, design-review-report.md and architecture-review-revision-record.md ARCH-REV-001 Pass (5345dfaae6). implementation-handoff.md and implementation-revision-record.md IR-001 at 5b6140ea87; product/test commit f625bc712c. Small / Low direct; user-requested code-review-report.md and code-review-revision-record.md CRR-001 Pass at 5f9e412de4 during API-04, no findings or code delta. No delivery record. follow-ups.md: FU-001 local SDK build prerequisite, FU-002 unisolated tests; already reported. Do not rely on IMP-12 or interrupted IMP-13 for acceptance.
- No compatibility or legacy obligation. One typed field, no alternate slot or fallback. Persisted-data transition Not Affected (design current state, IR-001 design health); no migration, recovery or storage tests needed.

## Scenarios, change and coverage consequence

| UC / design | Status | Real trigger, preserved outcome or required change | Coverage |
| --- | --- | --- | --- |
| 001 / DS-1 | Changed | Maintainer imports client getter; field name and optional type have one definition. Getter neither installs nor reaches setup; no replacement reciprocal pair. | AC-001: compare parsed imports, reach, literal ownership and pair identities. |
| 002 / DS-2 | Refactored | Window or phone starts; plugin installs once after bootstrap. Repeated reads observe current app's own instance. A different or unbound app cannot inherit it. | AC-002: test actual registration/getter across A, A, B, A and explicit failure. AC-003: actual Nuxt startup (selection not mocked). |
| 003 / DS-3 | Passing through | Open Runs on desktop, pair and reload phone, expand older rows. After readiness, workspace and collaboration queries must produce the same seeded agent/Team/Org rows. Open Projects, create/edit, rebind; preserve query/mutation, auth, cache and stale response handling. | AC-003: MSP-01/15 and full probe, controlled endpoint and store tests, inspect link chain. |
| 004 / DS-4 | Passing through | GraphQL or connection error, remote 401 invalid vs required, embedded/browser or phone. Preserve approved report vs no-report distinction and user message. | AC-003: plugin controls and unchanged policy; real authenticated successes also needed. |

Additional concrete scenario under UC-003: paired phone reload in MSP-01 exercises session restoration before current-app reads; MSP-15 checks history request windows when switching desktop views. No missing UC. No invented user flow for early reads, simultaneous in-window app switching or rebinding on failure. Two-app selection is a contract test only.

## Boundaries and durable coverage inventory

| Surface / durable source | Validity and decision | What remains to prove |
| --- | --- | --- |
| Module ownership: scripts/module-cycles/check.mjs and investigation diagnostic | Still Valid: compare clean trees including type edges; count alone cannot show whether setup remains reachable. | Ticket mode mandatory also here, strict on integrated commit at Delivery. Not claiming runtime speed or fixing unrelated file cycles. |
| Client startup, transport and errors: plugins/__tests__/apollo.client.spec.ts | Still Valid as updated in IR-001. vi.importActual bypasses tests/setup/websocket.ts's getter double (vitest.config.mts); client identity, unbound message, per-request URLs, GraphQL/network/refusal cases check real getter or links. No remaining callers of string-only test API found. | Stubbed fetch, window and app selector do not prove framework wiring. |
| Store/cache: stores/__tests__/{projectStore,projectRunsStore}.spec.ts and whole Nuxt | Still Valid: creation/list/cache invalidation, readiness, error and late response controls. Getter doubles do not prove binding. Reuse isolated run only. | Desktop renderer and browser, production phone, actual authorization and remote reads. |
| Browser integration, auth and renderer: tests/e2e/mobile-shell-probe.mjs:877–981 and mobile-*-cases.mjs | Still Valid: seeded cross-node histories via real backend, two browser identities, startup plus reload; run all, not --cases. | DOM ordering and request windows, errors and cleanup; no Electron claim. |
| Native shell/lifecycle, backend domain/schema, persistence, distributed protocols, queues, external providers | Out Of Scope: not changed. Scripted agents and test nodes exercise existing substrate only. | No real inference, installation, OS, physical device, public-network or shell operation required. |

## Project execution discovery and fixture plan

- Root AGENTS.md, TESTING.md (only applicable guideline: path choice, gates, load, setup, browser probes and rules), autobyteus-web/{AGENTS.md,README.md,ARCHITECTURE.md,package.json}, autobyteus-server-ts/{AGENTS.md,package.json}, root package.json. No conflict. Root commands below, Node 22 + pnpm via Corepack. IMP-00 frozen install, Prisma/client prep and Nuxt prepare, local frontend SDK output IMP-05c. Serialize builds/probe after load checks. No change in git diff --name-only ef4ec629c4...HEAD matches fresh-start inputs, including no new inter-workspace import. No schema/operations, conversation, history implementation, backend or Electron change.
- SR-004, IMP-14: use env -i, private HOME/TMPDIR and **verified separate network namespace with only loopback** for every new Nuxt invocation, including builds, and test-owned services only. Never host nodes, 8001, user app/data or live providers. No keys required. Stop affected checks and seek evidence decision if isolation unavailable. Test-owned owner header for desktop only; paired phone's own session. No .env credential lookup.
- tests/e2e/mobile-shell-probe.mjs, tests/e2e/fixtures/probe-node-access.mjs and scripts/build-mobile-web.mjs: current dist/app.js then production dist/public/index.html. Probe chooses ports, allowed origin, private HOME/data per node, health checks and /mobile bundle check, public API seed with scripted AGY + Grok ACP replay; no external network. Desktop Nuxt dev against alpha, cold warmup; phone LAN name routed to alpha in Playwright. Check case ledger, DOM IDs and API reads, screenshots as support only, cleanup receipt (browser, frontend, servers, temp root). Keep sanitized evidence only.

## Planned cases

| Case | UC / REQ / AC | Kind and steps | Why |
| --- | --- | --- | --- |
| API-01 | 001/001/001 | Reused IMP-01–03/11, inspect scope and evidence applicability | Pinned baseline vs product commit; downstream records only. |
| API-02 | 002–004/002–003/002–003 | Reused IMP-04,05c/d,06–10,16 | Check actual spec assertions and isolated whole-suite result; product unchanged. |
| API-03 | 001/001/001 | Existing Test: pnpm check:module-cycles --ticket | TESTING requires API/E2E committed comparison. |
| API-04 | 002–003/003/003 | Journey setup: verify isolation, pnpm -C autobyteus-server-ts build then pnpm -C autobyteus-web build:mobile-web | Current worktree, non-demo, no old output. |
| API-05 | 002–004/002–003/002–003 | Journey: pnpm -C autobyteus-web test:e2e:mobile-shell --output-dir=<fresh> | Prove actual selection and access in both builds, capture MSP-01 plus whole result. |
| API-06 | all | Existing Test: scripts/check_secrets.sh origin/personal..HEAD on committed records | Evidence hygiene. |

Proceed: Yes. Progress log required. No ambiguities, pre-execution reroutes, user-only checks or API-owned durable tests to add/update/remove. Existing tests plus IR-001's focused update cover the change. Strict graph integration deferred to Delivery; no push, merge, dispatch or release permission implied.

### During API-05: offline editor

MSP-08 and MSP-16 fail during text-file display, not during startup. The browser attempted the unchanged Monaco CDN and received ERR_INTERNET_DISCONNECTED (see API-05-offline.log). Do not relax isolation. New API-05b after the full run: temporary focused control on failed cases, same production assets, same test stack in a fresh private net, serve only that static CDN prefix from the exact npm package in Playwright. Diagnostic only: this distinguishes external availability from the changed binding; not a new product fallback, permanent fixture or replacement for the unmodified whole result. Any residual failure needs its own cause. Rule 9: do not use an isolated pass alone to classify.

API-05 exec ended 143 at MSP-102 without a verdict. API-05b must therefore run the **whole** command with static asset fixture, not just the two failed cases. Keep 08/16 explicit. Add a passive Playwright response listener for operation name + status only on the two history reads, to tie actual client requests to DOM. No edits to checkout code or test assertions.

### After API-05b: isolated MSP-781-7 control

Rule 9. The 781 app module samples the latest socket by path even across frame removal, and suppresses a timeout waiting for the current page's echo. The only recorded echo belonged to MSP-781-2, before two restarts in MSP-781-5. The reported failure therefore does not prove a live socket survived. API-05c: rerun the documented MSP-781-7 alone, private setup without the CDN fixture, no earlier frame. Check that the **current case** produces the echo socket, and inspect its completion plus app, session and normal cleanup. No attempts against external or shared services. Preserve the whole-suite failure for review.

### API-REV-002 · resolution after CRR-002

Rechecked the red results first against code-review-report.md and code-review-revision-record.md CRR-002 at 56e95861e6. MSP-08/16 are out of scope (FU-003). MSP-781-7 is out of scope (FU-004); do not infer a live socket from the stale observation. The changed boundary remains covered. Reuse API-01–06 including the original failed rows and controls: only the two review records changed since API-REV-001. No base merge, source or test correction or rerun indicated. Same Small / Low classification, no API-owned durable edits.
