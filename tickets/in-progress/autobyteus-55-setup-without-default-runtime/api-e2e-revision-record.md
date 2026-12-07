# API/E2E Revision Record

The coverage investigation and execution coverage report are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | Implementation engineer, `implementation-handoff.md`, round 1 | SR-005..SR-009, IR-003 | N/A | `Fail` / 92% |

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
