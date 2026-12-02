# API/E2E Revision Record — application-sdk-npm-publishing (autobyteus-45)

One entry per completed API/E2E validation result. The latest coverage investigation (`api-e2e-coverage-investigation.md`) and execution coverage report (`api-e2e-execution-coverage-report.md`) remain authoritative; this record holds the baseline or the delta and why.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Code Reviewer, `code-review-report.md` `CRR-002` Pass; round 1 | architecture review `ARCH-REV-004`, implementation `IR-002`, code review `CRR-002` | N/A | Fail / 70% (lowest category; post-repository 75%) |

## Revision Entries

### API-REV-001 — Baseline: real-installation, docs, GitHub-run and fresh-start validation of the application SDK publishing change

- Triggering role, report path, and round: Code Reviewer, `code-review-report.md` (`CRR-002`, Pass on the `Large` / `High` route), round 1
- Triggering finding or case IDs: the review's hand-off list: AC-003, AC-005 and AC-007 against extracted released AppImages (including the v1.5.14 refusal), AC-004 in an empty-folder starter, AC-006 against a running AutoByteus, AC-009 (the GitHub `verify` run), AC-010 (the docs walkthrough), the `TESTING.md` update, and the one residual risk it names (a detached Codex app-server on terminal close, API-23)
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-006`, `ARCH-REV-004`, `IR-002` (checks IMP-01..IMP-25), `CRR-002`; no delivery revision
- Why this baseline or coverage/execution revision was recorded: first API/E2E round on this ticket
- Coverage decisions or durable test paths changed: no repository test was added, updated or removed (the existing devkit, release-script, workflow-structure and server tests stay valid; recorded in the investigation's inventory). `TESTING.md` was updated and committed on its own. A durable check is planned for the rerun: a pnpm-major leg in `scripts/application-sdk/verify-packed-packages.mjs`, because the API-10 failure passed that check and the runner (both use pnpm 10.28.2)
- Cases added, changed, removed, or rechecked: planned API-R1..R4 (reused), API-01, API-02, API-10..API-23; added while running: API-10b, API-17b, API-20c; API-17's first SIGHUP result was rerun as API-17b; API-20 ran twice (run 1 kept as superseded evidence); API-23 not tested
- Commands, environment, fixture, or broader-validation delta: extracted released AppImages `v1.5.15-beta.7` and `v1.5.14` (sha256 checked); a local scoped registry for the packed tarballs; a test-owned beta.7 node with its credential in a 0600 file; the GitHub run of the pushed branch (`46950721229`); a fresh-clone proof of the SDK `verify` job (API-01) and of the desktop `build-linux-arm64` job (API-22)

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: created `api-e2e-execution-coverage-report.md`, `api-e2e-revision-record.md`; updated `api-e2e-coverage-investigation.md` (new cases, durable-coverage decision), `api-e2e-test-progress.md`, `follow-ups.md` (FU-004), `TESTING.md`
- Prior result and confidence (`N/A` for `API-REV-001`): N/A
- Current result and confidence: `Fail`; overall final confidence 70% (post-repository 75%): requirement proof 70%, directness 96%, integration realism 90%, environment fidelity 88%, lifecycle 93%, user surface 85%, durable coverage 75%
- New or remaining failure IDs: API-10 (AC-001), API-20 (AC-010), one cause: the starter's `pnpm install` exits 1 with `ERR_PNPM_IGNORED_BUILDS` (esbuild) on pnpm 11.29.0 and 12.25.1
- Recommended owner: implementation engineer (`Local Fix`), then API/E2E reruns API-10, API-10b, API-20 and adds the durable check
- Remaining risks, blocked evidence, or untested scope: macOS and Windows installations (DEC-006); AC-011 (after the first publish, Delivery); the `publish` job (needs the tag and the credential); API-23 (no Codex credential in the test vault); the controlled Chrome window of `dev` and the Settings import dialog (no display); FU-004 (`dev --host studio` cannot authenticate to a real node, as at the base)
