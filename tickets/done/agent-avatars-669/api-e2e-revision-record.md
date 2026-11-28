# API/E2E Revision Record

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` CRR-001 Pass, round 1 | SR-002, IR-001, CRR-001 | N/A | Fail / 93% |
| API-REV-002 | Code Reviewer, CRR-003 delta Pass (IR-002), round 2 | CRR-002 (CR-001), IR-002, CRR-003 | Fail / 93% | Pass / 95% |
| API-REV-003 | Delivery Engineer, DR-001 evidence request, round 3 | CRR-004, DR-001 | Pass / 95% | Pass / 96% |

## Revision Entries

### API-REV-001 — Baseline: every surface proven; F-1, a same-size same-time replacement keeps the old version

- Triggering role, report path and round: Code Reviewer, `code-review-report.md` (CRR-001 Pass), round 1, code
  `950061c296`.
- Triggering finding or case IDs: none (baseline). The reviewer's C-2 (an input `avatarUrl: null` now clears) and held
  C-3 (no retry on the phone).
- Related revision IDs: SR-002, IR-001, CRR-001.
- Coverage decisions or durable test paths changed:
  - new `autobyteus-server-ts/tests/e2e/agent-definitions/definition-avatars-github.e2e.test.ts` (AV-01, AV-02);
  - `definition-avatars-probe.mjs`: D-002, D-003 (C-2 through the agent and team forms), P-002, P-003 (C-3 measured);
  - new `mobile-definition-avatar-cases.mjs`: MSP-121 (a peer row's fallback), run by `mobile-shell-probe.mjs`.
- Cases: API-001…018.
- Commands, environment, fixture or broader-validation delta:
  - the whole server e2e suite needs `test:integration:prepare` (Brief Studio) and a HOME that is a real path (the
    terminal spec compares `$PWD`);
  - the prepare's build folders were removed after the run.

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution report, progress log, follow-ups (FU-001),
  `evidence/api-e2e/`.
- Prior result and confidence: N/A.
- Current result and confidence: `Fail`, 93%.
- New or remaining failure IDs:
  - F-1: a package update that replaces a picture with one of the same size and the same whole-second time keeps the old
    address version. Clients revalidate to 304 and keep the old picture. This is design S-1 N-3's change signal, pinned
    by its unit spec;
  - FU-001 (base).
- Recommended owner: `/code_reviewer` (failure-origin review). Preliminary: `Design Impact`, with a small local fix in
  view.
- Remaining risks:
  - C-3 is measured as CRR-001 describes it: no recovery without a definition change or a reload. The fallback is
    correct, so the picture is only absent.

### API-REV-002 — F-1 resolved; the replace journey proven rendered; Pass

- Triggering role, report path and round: Code Reviewer, `code-review-report.md` "Round 3 Delta Verification" (CRR-003
  Pass of IR-002), round 2, fix `da2500e220`.
- Triggering finding or case IDs: F-1 (AV-02), CR-001.
- Related revision IDs: CRR-002 (CR-001, Local Fix), IR-002, CRR-003.
- Coverage decisions or durable test paths changed: `definition-avatars-probe.mjs` R-001, a rendered replace with other
  bytes of the same size and whole-second time, on the open desktop and phone (it fails on IR-001's cache, API-021).
- Cases rechecked: AV-02 pinned ×10 and natural ×3; the whole probe (without the installed window); the server unit
  suite; the server e2e `agent-definitions` folder (API-019…022).

#### Prior Failure Resolution

| Prior Case / Failure Reference | Previous Classification | Current Resolution | Case IDs Now Proving It |
| --- | --- | --- | --- |
| F-1: a replaced picture of the same size and whole-second time keeps the old version | Design Impact (preliminary); CRR-002 classified it Local Fix with N-3's signal refined | Resolved by `da2500e220` (the cache reuses a hash only while size, mtime, ctime and inode are unchanged) | API-019, API-020, API-021 |

- Canonical artifacts and sections updated: execution report, coverage investigation, progress log,
  `evidence/api-e2e/API-019-round2/`.
- Prior result and confidence: Fail, 93%.
- Current result and confidence: Pass, 95%.
- New or remaining failure IDs: none in scope; FU-001 (base), FU-002 (the shared user-file ETag, the code reviewer's).
- Recommended owner: `/code_reviewer` (proportional test-code review).
- Remaining risks: E-001 ran on round 1's installed build (the fix is server-side cache logic it does not exercise); C-3
  as CRR-001 holds it.

### API-REV-003 — Fresh-start build of the final head; E-001 on its app

- Triggering role, report path and round: Delivery Engineer, DR-001 (evidence requested before finalization), round 3,
  head `221ade5034` (product code `da2500e220`).
- Triggering finding or case IDs: the TESTING.md "Fresh-start build" rule (contract packages' `src/`/`dist/` and
  `autobyteus-web/generated/graphql.ts` changed) had no evidence; E-001 had run on a build from before the CR-001 fix.
- Related revision IDs: CRR-004, DR-001.
- Coverage decisions or durable test paths changed: none.
- Cases: API-023 (fresh clone, frozen install, the release job's macOS ARM64 build, its two verify steps), API-024 (the
  probe with the fresh app: 11 of 11, E-001 on IR-002's packaged server).

#### Prior Failure Resolution

None in this round.

- Canonical artifacts and sections updated: execution report, progress log, `evidence/api-e2e/API-023-fresh-start/`.
- Prior result and confidence: Pass, 95%.
- Current result and confidence: Pass, 96%.
- New or remaining failure IDs: none in scope; FU-001, FU-002 as before.
- Recommended owner: the Delivery Engineer resumes (this was its request; no test code changed).
- Remaining risks: signing, notarization, macOS x64, Windows, Linux and the Docker image are not tested (the runner's).
