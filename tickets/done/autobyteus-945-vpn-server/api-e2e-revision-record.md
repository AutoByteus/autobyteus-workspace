# API/E2E Revision Record — autobyteus-945

## Revision Index

| Revision ID | Triggering Role / Report / Round | Related Upstream Revision IDs | Prior Result / Confidence | Current Result / Confidence |
| --- | --- | --- | --- | --- |
| API-REV-001 | code reviewer, `code-review-report.md`, round 1 | `IR-005`, `IR-006`, `CRR-004`, `CRR-005`, `SR-012` | N/A | Fail / 82% |
| API-REV-002 | code reviewer, `code-review-report.md`, round 2 of API/E2E (review `CRR-007`) | `IR-007`, `CRR-007`, `SR-014`, `SR-015` | Fail / 82% | Pass / 94% |

## Revision Entries

### API-REV-001 — first validation: real server, macOS node, phone and launcher

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, round 1
- Triggering finding or case IDs: `CRR-004` pass; `CRR-005` pass of the Windows addition, added during the round
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-012`,
  `IR-005`, `IR-006`, `CRR-004`, `CRR-005`
- Why this baseline or coverage/execution revision was recorded: first completed result
- Coverage decisions or durable test paths changed: no durable test changed; repository results reused (API-01,
  03–07); everything else run on real nodes
- Cases added, changed, removed, or rechecked: API-01–32 (no API-09); added during the run: API-26–32
- Commands, environment, fixture, or broader-validation delta: own Linux and macOS VMs, isolated apps, emulator; all
  deleted after the round

#### Prior Failure Resolution

None.

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log,
  `follow-ups.md`, `evidence/API-*`
- Prior result and confidence: `N/A`
- Current result and confidence: `Fail`, 82%
- New or remaining failure IDs: API-24, API-29, API-31
- Recommended owner: implementation engineer (API-29, API-31); Solution Designer (API-24, API-32), after
  failure-origin review
- Remaining risks, blocked evidence, or untested scope: AC-007 and the user's phone; AC-013; a real Windows PC;
  signed macOS build; real router and domain provider

### API-REV-002 — the fixes: firewall sentence, start race, one press one code, last answered address, computer name

- Triggering role, report path, and round: code reviewer, `code-review-report.md`, API/E2E round 2
- Triggering finding or case IDs: `CRR-007` pass on `IR-007`; rerun of API-24, API-29, API-31, API-32; new `AC-015`,
  `AC-016`, `AC-017`; try once whether macOS asks again after a program update
- Related architecture-design, architecture-review, implementation, code-review, or delivery revision IDs: `SR-012`,
  `SR-014`, `SR-015`, `IR-007`, `CRR-007`
- Why this baseline or coverage/execution revision was recorded: completed rerun on changed code
- Coverage decisions or durable test paths changed: no durable test changed; repository results reused (API-03–06,
  API-08); round 1 results kept for unchanged behavior (API-01, 02, 07, 13, 15–19, 25–28)
- Cases added, changed, removed, or rechecked: rechecked API-10, 11, 12, 14, 20–24, 29–32; added API-33 (`AC-017`),
  API-34 (update question), API-35 (control: the lab shows the old fault), API-36 (unsigned build), API-37 (PowerShell
  launcher cases that had been skipped), API-38 (the automated 20-restart and new-port tests)
- Commands, environment, fixture, or broader-validation delta: the joined node now sits behind a router that drops
  unknown packets; the macOS VM's address lookup is stood in for; all VMs, apps and keys deleted after the round

#### Prior Failure Resolution

| Case | Round 1 | Round 2 | Evidence |
| --- | --- | --- | --- |
| API-24 | Fail: macOS asks at the first join and nothing says why (`Design Impact`, became `DEC-013`, `REQ-018`, `AC-015`) | Pass: said before the question; the help's path leads to the blocked entry | `API-24-r2-macos-firewall.txt` |
| API-29 | Fail: `vpn` on a stopped node exits 1, "turned off" (8 of 9) | Pass: 10 of 10 exit 0, also after a port change | `API-29-r2-vpn-start.txt` |
| API-31 | Fail: coming back to Phone Setup makes another code and cuts the repaired phone off | Pass: 3 presses, 3 requests; 30 steps of leaving made none | `API-31-r2-one-press-one-code.txt` |
| API-32 | No verdict: a wrong server name cuts joined computers off for good (`Requirement Gap`, became `DEC-014`, `REQ-015`, `AC-016`) | Pass | `API-32-r2-wrong-name.txt` |

- Canonical artifacts and sections updated: coverage investigation, execution coverage report, progress log,
  `evidence/API-*-r2*`, `API-33`, `API-35`
- Prior result and confidence: `Fail`, 82%
- Current result and confidence: `Pass`, 94%
- New or remaining failure IDs: none
- Recommended owner: none
- Remaining risks, blocked evidence, or untested scope: `AC-013` (published releases, Delivery); `AC-007` and the user's
  phone; a real Windows PC (`DEC-012`); an Intel Mac; a signed release build; a real router and domain provider
