# API/E2E Revision Record

One canonical file across rounds. The latest coverage investigation and execution coverage report remain authoritative; this file records the baseline and the delta of each completed round.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | `/implementation_engineer`, `implementation-handoff.md` IR-001, round 1 (direct Small / Low route) | SR-001 (requirements), SR-002 (design), ARCH-REV-001 (Pass 10/10), IR-001, CRR-001 (Pass 9.5/10, parallel, DEC-004) | N/A | Pass / 95.2% |

## Revision Entries

### API-REV-001 — Baseline: independent validation of the frontend-SDK source mapping in the server tests project

- Triggering role, report path, and round: `/implementation_engineer`; `implementation-handoff.md` (IR-001), round 1; commit validated `f38743e5da8cdd386a698d589f84b7c4432f5d3b`.
- Triggering finding or case IDs: urgent FU-001 of autobyteus-98 Rounds 2 to 4 (the server type gate failed on a fresh checkout with one production TS2307 at `applications/brief-studio/frontend-src/generated/graphql-client.ts(1,40)`); acceptance criteria AC-001..AC-004.
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: SR-001, SR-002, ARCH-REV-001, IR-001, CRR-001 (code review CR-001 Low, optional). No delivery revision.
- Why this baseline or coverage/execution revision was recorded: first validation result of this ticket. The implementer asked for my own investigation and group pick before I read their plan, and for AC-001..AC-004 in my own fresh clone of the final commit with the SDK `dist` absent before the first gate run.
- Coverage decisions or durable test paths changed: none. The durable check is the gate itself; no test was added, updated or removed. Group pick: `others` (all), `build-release` (3 folders), `app-runtime` (one file); the union with the implementer's plan (which left `others` and `typecheckGate.spec.ts` to me) is in the investigation.
- Cases added, changed, removed, or rechecked: API-01..API-14 (see the report). New relative to the implementer's IMP set: my own AC-001..AC-004 runs (API-02/03/05/08), the base-config negative control in the same clone (API-04), the stale-`dist` probe (API-06), the three-entry resolution probe (API-07), the whole `others` group by layer key (API-10), the `build-release` subset (API-11), one real-host integration file (API-12). Reused: IMP-07 (API-09).
- Commands, environment, fixture, or broader-validation delta: fresh `git clone --no-local` of the commit into `/tmp/api98fu1/gate/clone` (about 11 GB), unprivileged uid 65534, private loopback-only network namespace, `env -i`, disposable HOME with offline caches. Broader validation `Not Required` (type-gate configuration and one docs line).

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (Independent Group Pick, Union, Planned Cases), `api-e2e-execution-coverage-report.md` (all sections), `api-e2e-test-progress.md`, `follow-ups.md` (FU-002), `evidence/API-*.log` and `evidence/API-scripts/`.
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: Pass, 95.2%
- New or remaining failure IDs: none in scope. Out of scope: `pnpm test:native-input-history` fails at load (pre-existing; FU-002, already sent as autobyteus-823 FU-001 → Task autobyteus-827).
- Recommended owner: `/delivery_engineer` (direct route)
- Remaining risks, blocked evidence, or untested scope: `Not Tested`: `web-probe` `native-video-node.mjs` (needs a built node, ffmpeg and a phone), desktop-package, electron-*, isolated-app, linux-install (Go), server-starter and application-sdk release tests (none reads the server tests config), live provider suites, Docker, desktop packaging. `Next Round`: none. Residual risks: the design's R1 (a new SDK entry without a `paths` line fails visibly only on a tree without the SDK `dist`), the latent `/computer-screen` TS7016 cost, one platform. The code reviewer's CR-001 (Low, optional comment wording in `tsconfig.tests.json`) is open for the implementer; a comment-only edit needs only API-02 and API-08 rerun.
