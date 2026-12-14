# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this file records the baseline and the delta of each completed round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, implementation handoff (direct Small / Low route), round 1 | requirements `Approved`, design SR-002, ARCH-REV-001 (Pass 10/10), IR-001 (implementation), CRR-001 (Pass 10/10, parallel, DEC-004) | N/A | Pass / 95.0% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of moving the chat composer menu helpers to `utils/chat/chatComposerMenus.ts` (autobyteus-100, Task 98 Round 7)

- Triggering role, report path, and round: `/implementation_engineer`; implementation handoff, round 1; commit validated `2edae062794c44bbd7addb8ca4e9f2bdc45b21c3` (product tree identical to the implementer's product commit `f1c24425b7`).
- Triggering finding or case IDs: autobyteus-100 / Task 98 Round 7 (the four helpers `ChatTargetOption`, `initialsFor`, `filterTargets`, `filterWorkspaceOptions` move from `components/chat` to `utils/chat`; two module-cycle pairs removed; behavior identical); acceptance criteria AC-001..AC-004; the implementer's ask: validate the target menu, workspace menu, mention menu and run-settings rows in the rendered web app.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-002 (design), ARCH-REV-001 (Pass 10/10), IR-001, CRR-001 (Pass 10/10, no findings, review commit `2edae06279`, documents only). No delivery revision.
- Why this baseline or coverage/execution revision was recorded: first validation result of this ticket. I picked groups independently before reading the implementer's plan, then ran the union, and added what the implementer left to me: a fresh clone, the parity run at both sides of the move, my own mutations, the rendered base-versus-HEAD comparison of every surface that reads the module, the production phone bundle, the open-upward cases, the other fixture probes with the cause of each red one, and the `others` group.
- Coverage decisions or durable test paths changed: none by me. The implementer's parity block (`describe('initialsFor')`, seven cases, in `components/chat/__tests__/composer/chatComposerMenus.spec.ts`) is the one durable addition; I judged it (API-06, API-07). Group pick: `composer`, `run-settings`, `workspaces` (web-nuxt, whole), the 68-spec import-graph closure across 12 other groups, the fixture probes that reach the module, the phone case MSP-738-1, open-upward U01/U02, `others` (all); `build-release` and the server-side groups not picked (reasons in the investigation). Union with the implementer's 98 specs: 131 files.
- Cases added, changed, removed, or rechecked: API-01..API-15 (API-06 to API-14 added to the first five as the evidence required; none dropped). New relative to the implementer's IMP set: the independent inventory and fresh clone (API-01..API-04), the 34 specs they did not run (API-05), the parity run at the old-path module (API-06), nine mutations and the survivors against the composer layer (API-07), the cause of their FU-001 (API-08), ten fixture probes, each red one rerun at the base (API-09), the rendered differentials (API-10), the phone production bundle (API-11), the open-upward cases (API-12), the `others` group (API-13). No result of the implementer was reused.
- Commands, environment, fixture, or broader-validation delta: fresh `git clone --no-local` of the commit into `/tmp/api100r7/gate/clone`, unprivileged uid 65534, private loopback-only network namespace, `env -i`, disposable HOME with offline caches, no provider key, no user node or data. Broader validation `Required` and executed (rendered probes in headless Chromium, a real node for the phone bundle, a real backend for the open-upward cases).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (all sections), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md`, `follow-ups.md` (FU-001 diagnosis appended; FU-002, FU-003, FU-004 added), `evidence/API-*.log`, `evidence/API-*-output/` and `evidence/API-scripts/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 95.0%
- New or remaining failure IDs: none in scope. Out of scope, each with its cause and a row in `follow-ups.md`: FU-001 (the mention probe B03: stale probe, API-08), FU-002 (six browser probes red on the base commit too, API-09a/b/d/f/g and API-12; urgent), FU-003 (the `filterTargets` spec gap; not urgent), FU-004 (`native-input-history`, Task autobyteus-827, already sent in round 6). One sandbox-only item with a passing control: `web-generated-graphql-current.test.ts` (offline pnpm, API-13a/13a2).
- Recommended owner: `/delivery_engineer` (direct route)
- Remaining risks, blocked evidence, or untested scope: `Not Tested`: open-upward U03 to U06 (a Claude login), the `runtime-error-transport` probe (real-server AGY suite), `web-probe` `native-video-node.mjs`, `pnpm release:test` (design: not applicable), Electron and a desktop production build, a second platform or browser engine. `Next Round`: none. Residual risks: the durable rendered regression net is thin (six probes red on base, FU-001/FU-002; `filterTargets` id-only and trim unpinned, FU-003); delivery runs the strict module-cycles check on the integrated commit after refreshing to origin/personal `76002e753d`.
