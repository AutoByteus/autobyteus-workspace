# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code reviewer, `code-review-report.md` CRR-002 Pass, round 1 | SR-001…SR-004, ARCH-REV-002, IR-002, CRR-002 | N/A | Fail / 60% |
| API-REV-002 | code reviewer, `code-review-report.md` CRR-004 Pass (CR-002 fix), round 2 | IR-003, CRR-003, CRR-004 | Fail / 60% | Blocked (evidence decisions) / 91% |
| API-REV-003 | Solution Designer, evidence decisions DEC-010, DEC-011 (`requirements-doc.md`, `f22c4c0b49`), round 3 | DEC-010, DEC-011 | Blocked / 91% | Pass / 94% |

## Revision Entries

### API-REV-001 — Real image nodes: concurrent installs break the shared npm cache

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-002 Pass, Large / High), round 1
- Triggering finding or case IDs: baseline; failures API-10 and API-05 (NI-02)
- Related revision IDs: SR-001…SR-004, ARCH-REV-002, IR-002 (`3260c9deb0`), CRR-002
- Why this baseline was recorded: first validation of node installs on real image nodes
- Coverage decisions or durable test paths changed:
  - added the gated container e2e `autobyteus-server-ts/tests/e2e/runtime/runtime-management/agent-runtime-node-installs-container.e2e.test.ts`;
  - updated the `runtime-management` group in `TEST-CATALOG.md`.
- Cases added, changed, removed, or rechecked:
  - API-00…API-09 as planned; API-10 added during execution.
  - API-05 was redesigned after run 1. The node reads the newest version from the vendor directly, so the cases use real vendor versions and a broken copy of Codex's newest.
  - NI-02 holds Grok's download open so the overlap is deterministic.
- Commands, environment, fixture, or broader-validation delta: the Server Docker, Desktop and Windows launcher build-only workflows on the ticket branch; containers from the built image and from `:beta` with this server package; a Nuxt dev page against a node.

#### Prior Failure Resolution

None

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (scenarios, API-05, API-10, reroute), `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/api-e2e/`
- Prior result and confidence: N/A
- Current result and confidence: Fail / 60%
- New or remaining failure IDs: API-10, API-05 NI-02 (one defect: every install removes the shared `<store>/.npm-cache` while installs of other runtimes may be running)
- Recommended owner: implementation engineer (`Local Fix`, preliminary); failure-origin review by the code reviewer
- Remaining risks, blocked evidence, or untested scope: evidence decisions pending (AC-001's dsh agent run, U-02; AC-003's Computer Engine create); a strictly newer store copy than the image's (no-downgrade) not constructible with today's versions

### API-REV-002 — CR-002 fix: concurrent installs pass on real nodes

- Triggering role, report path, and round: code reviewer, `code-review-report.md` (CRR-004 Pass), round 2
- Triggering finding or case IDs: API-10, API-05 NI-02 (round 1 Fail, CR-002)
- Related revision IDs: IR-003 (`6405ebe65a`, evidence `101dad6637`), CRR-003, CRR-004
- Why this coverage/execution revision was recorded: rerun after the fix
- Coverage decisions or durable test paths changed: none (the container e2e unchanged)
- Cases added, changed, removed, or rechecked: rechecked API-05 (all), API-10; API-07 rerun with default settings (concurrent first pass as uid 1000); added API-10b (a server killed mid-install)
- Commands, environment, fixture, or broader-validation delta: server package rebuilt from `101dad6637` (`/tmp/ab344/server-package-r2`); reused API-01…API-04, API-04b, API-06, API-08 (the fix touches none of their paths)

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| API-10 (ENOTEMPTY on the shared `.npm-cache`, staging left, a good codex skipped) | Local Fix (CR-002, confirmed by CRR-003) | Fixed in `6405ebe65a`: a cache per install, staging removed on every failure path | API-10, API-10b, API-07 |
| API-05 NI-02 (grok `ENOENT` rename in the shared cache while others finished) | same | Passes with the deterministic overlap | API-05 NI-02 (run 4) |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (rerun plan, API-10b), `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/api-e2e/` (`API-05-run4-*`, `API-10-r2-*`, `API-10b-*`, `API-07-r2-*`, `API-R2-server-package-build.log`)
- Prior result and confidence: Fail / 60%
- Current result and confidence: Blocked (waiting for evidence decisions) / 91%
- New or remaining failure IDs: none
- Recommended owner: Solution Designer (evidence decisions AC-001 U-02, AC-003)
- Remaining risks, blocked evidence, or untested scope: U-02 (a real dsh turn on an image node); AC-003 through a real Computer Engine create

### API-REV-003 — Evidence decisions executed: a real dsh turn and the real Computer Engine

- Triggering role, report path, and round: Solution Designer, `requirements-doc.md` Decisions DEC-010 and DEC-011 (founder: "No worries can use any keys"), round 3
- Triggering finding or case IDs: AC-001 (U-02), AC-003, waiting for evidence decisions in API-REV-002
- Related revision IDs: DEC-010, DEC-011; code unchanged since IR-003 (`6405ebe65a`)
- Why this coverage/execution revision was recorded: the decided checks ran
- Coverage decisions or durable test paths changed: `autobyteus-server-ts/tests/e2e/computers/computer-live.e2e.test.ts` updated (CMP-01 asserts AC-003 for a temporary computer; new CMP-09 for a kept computer)
- Cases added, changed, removed, or rechecked: added API-11 (a real dsh turn with the vault's DeepSeek key on a node from the built image), API-12 (`computer-live.e2e.test.ts` in a test Computer Engine with the built image, 9/9)
- Commands, environment, fixture, or broader-validation delta: ENV-6 (test Computer Engine, host built from `f22c4c0b49`); keys from the test vault only, never printed; every round-2 result reused (no code change)

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| AC-001 U-02 (no real dsh turn) | Blocked (evidence decision) | DEC-010: ran, TURN_COMPLETED on the image's dsh | API-11 |
| AC-003 (no Computer Engine create) | Blocked (evidence decision) | DEC-011: temporary and kept computers created in a real engine; both use the image's five copies, no installs; switches off on temporary, on on kept | API-12 |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md` (API-11, API-12 planned), `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `evidence/api-e2e/` (`API-11-*`, `API-12-*`)
- Prior result and confidence: Blocked / 91%
- Current result and confidence: Pass / 94%
- New or remaining failure IDs: none
- Recommended owner: code reviewer (proportional test-code review of the durable tests)
- Remaining risks, blocked evidence, or untested scope: WSL on a Windows PC itself and the desktop window, both covered by the plan's stated evidence
