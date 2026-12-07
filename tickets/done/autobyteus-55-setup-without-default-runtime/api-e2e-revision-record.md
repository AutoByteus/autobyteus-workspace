# API/E2E Revision Record

The coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer, `implementation-handoff.md`, round 1 | SR-005..SR-009, IR-003 | N/A | `Fail` / 92% |
| API-REV-002 | Implementation engineer, `implementation-handoff.md`, round 2 | SR-010, IR-004, CRR-003 | `Fail` / 92% | `Pass` / 95% |

## Revision Entries

### API-REV-001 — first validation: the setup works on a real signed-out node; three faults in the notice

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md`, round 1 (direct Medium / Low)
- Triggering finding or case IDs: none
- Related revision IDs: SR-005..SR-009; IR-003
- Why recorded: baseline
- Coverage decisions or durable test paths changed: added SU-04 (launch after the switch to a native model) and SI-04 (a deleted saved team never quarantines) to the two ticket server E2E files and their helper (commit `40a09f814e`)
- Cases added, changed, removed, or rechecked: API-01..API-20
- Commands, environment, fixture, or broader-validation delta: real signed-out and signed-in Codex and Claude CLIs, Lead Radar 1.0.0 from the public list, whole server E2E suite, fresh-start desktop and SDK jobs

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-012..FU-014), `evidence/API-*`, `probes/`
- Prior result and confidence: N/A
- Current result and confidence: `Fail`, 92% final
- New or remaining failure IDs: F1 (API-11), F2 (API-12), F3 (API-16)
- Recommended owner: implementation engineer (`Local Fix`)
- Remaining risks, blocked evidence, or untested scope: runtime-key-missing (DeepSeek Harness) on a real node (`dsh` not installed; unit and component tests only); the vendor's sign-in consent page; macOS, Windows and x64 builds and signing (runner only); the AppImage run in a clean Ubuntu image (no `docker`); the branch's own GitHub `verify` run (branch not pushed)

### API-REV-002 — IR-004 (SR-010): F1, F2 and F3 are resolved on real nodes

- Triggering role, report path, and round: implementation engineer, `implementation-handoff.md` (IR-004), round 2 (direct Medium / Low)
- Triggering finding or case IDs: CR-004 (F1), CR-005 (F2), CR-006 (F3) from CRR-003 on `API-REV-001`
- Related revision IDs: SR-010; IR-004; CRR-003
- Why recorded: completed round-2 result
- Coverage decisions or durable test paths changed: added `autobyteus-server-ts/tests/e2e/runtime/agent-runtimes-sign-in-before-check.e2e.test.ts` (SB-01..SB-03, commit `50324ace70`), because the existing runtimes suite checks before every sign-in and so cannot reach F2's state
- Cases added, changed, removed, or rechecked: added API-21 (refused starts, real node), API-22 (the durable test); reran API-09..API-18; added to API-16 a team that gained a member (SCN-A4) and to API-18 the two new sign-in lines; reused API-01..API-08, API-19, API-20
- Commands, environment, fixture, or broader-validation delta: server `dist` rebuilt from `4ae48d0fcd`; a held Codex update and a slow version read around the real CLI

#### Prior Failure Resolution

| Prior failure | Resolution | Proof |
| --- | --- | --- |
| F1 (API-11): an unfinished sign-in said nothing | Resolved: Studio's failure text, EN and zh-CN, with the button; it survives a reload | `evidence/API-10-11-12-r2-codex-sign-in.log` |
| F2 (API-12): the button did nothing on a node that had checked no runtime | Resolved: the real login starts (press at 5 s, and at 140 s with update checks off); a refused start now says so | the same log; `evidence/API-22-sign-in-before-check-e2e.log`; `evidence/API-21-r2-refused-starts.log` |
| F3 (API-16): the notice offered a fix the page did not allow | Resolved: a stale saved choice gets only "Press Reset to defaults, or choose again and press Save." | `evidence/API-16-r2-stale-choices.log` |

- Canonical artifacts and sections updated: `api-e2e-coverage-investigation.md`, `api-e2e-execution-coverage-report.md`, `api-e2e-test-progress.md`, `follow-ups.md` (FU-015), `evidence/API-*-r2-*` and `API-22-*`, `probes/`
- Prior result and confidence: `Fail`, 92%
- Current result and confidence: `Pass`, 95% final
- New or remaining failure IDs: none
- Recommended owner: delivery engineer
- Remaining risks, blocked evidence, or untested scope: the vendor's sign-in consent page; runtime-key-missing (DeepSeek Harness) on a real node; macOS, Windows and x64 builds and signing (runner only); the AppImage run in a clean Ubuntu image (no `docker`); the branch's GitHub `verify` run (not pushed); the source review CRR-003 asked for was not requested on this route
