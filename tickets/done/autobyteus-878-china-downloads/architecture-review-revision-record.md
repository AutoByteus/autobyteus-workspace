# Architecture Review Revision Record

The latest `design-review-report.md` is authoritative; this file records each round's result.

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | 1 / design handoff | SR-001 | N/A | Fail (`Design Impact`) | 9.0; 7 | AR-001 to AR-008 |
| ARCH-REV-002 | 2 / SR-002 | SR-001, SR-002 | Fail | Fail (`Design Impact`) | 9.8; 8 | AR-001, AR-002, AR-004 to AR-008 resolved; AR-003 open |
| ARCH-REV-003 | 3 / SR-003 | SR-001 to SR-003 | Fail | Pass | 10; 10 | AR-003 resolved |
| ARCH-REV-004 | 4 / SR-004 | SR-001 to SR-004 | Pass | Pass | 9.9; 9.5 | AR-009, AR-010 (`Low`) |
| ARCH-REV-005 | 5 / SR-007 | SR-001 to SR-008 | Pass | Pass | 10; 10 | AR-009, AR-010 resolved |

## Revision Entries

### ARCH-REV-001 — The structure holds; going on after a break and keeping the server's copy right are not finished

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 1, the Solution Designer's handoff of SR-001
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: `SR-001`
- Prior authoritative decision: N/A
- Current authoritative decision: `Fail`, `Design Impact`
- What baseline was established: the address C-1, ownership, dependencies and interfaces pass. The resume repeats work of the paused autobyteus-843, fails after some restarts and gives up after 4 s offline. The script's choice of releases, handling of replaced files and give-up rule need decisions. Two server facts were wrong

#### Prior Finding Resolution

None

- New or remaining finding IDs: AR-001 (`Medium`), AR-002 (`High`), AR-003 to AR-007 (`Medium`), AR-008 (`Low`)
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: first score
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a home connection in China and the way from the website's host to our server are not measured

### ARCH-REV-002 — Everything but the clock for giving up is ready

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 2, SR-002
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-001 to AR-008
- Relevant solution revision IDs: `SR-001`, `SR-002`
- Prior authoritative decision: `Fail`
- Current authoritative decision: `Fail`, `Design Impact`
- What changed in the review result: seven findings are resolved. The new rule of AR-003 counts the time the PC sleeps

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-001 | Open (`Medium`) | Resolved | SR-002; 843's SR-008 | The reuse check lists what is taken and what is not; 843's record on its branch (006fe802f2) says what it drops and keeps |
| AR-002 | Open (`High`) | Resolved | SR-002 | `missingBytes` per drive and the order of preselection; both restart cases and the tight drive walked again |
| AR-003 | Open (`Medium`) | Open (`Medium`), narrowed | SR-002 | Short breaks and the `.json` limits are answered; a sleep ends the download at once |
| AR-004 | Open (`Medium`) | Resolved | SR-002 | Stale files go first, the list is read before each file, `Content-Range` and `wrongBytes` |
| AR-005 | Open (`Medium`) | Resolved | SR-002 | The definition applied to the real list gives v1.5.21, v1.5.20, v1.5.19; pages are read until three are found |
| AR-006 | Open (`Medium`) | Resolved | SR-002 | DS-005; the prototype ran again with the results of E-37 |
| AR-007 | Open (`Medium`) | Resolved | SR-002 | E-35 and E-36 agree with the server; place, hook, proof and comparison are named |
| AR-008 | Open (`Low`) | Resolved | SR-002 | Searched all documents of the package; this report's own details are removed too |

- New or remaining finding IDs: AR-003 (`Medium`)
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: categories 1, 2, 3 and 5 from 8 to 10 (AR-001, AR-004 to AR-008 resolved); category 11 from 7 to 8 (AR-002 resolved, AR-003 open)
- Recommended recipient: `/solution_designer`
- Remaining risks or uncertainty: a home connection in China, the way from the website's host to our server, and the behavior after a real sleep are not measured

### ARCH-REV-003 — Time asleep doesn't count; ready for implementation

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 3, SR-003
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; AR-003
- Relevant solution revision IDs: `SR-001`, `SR-002`, `SR-003`
- Prior authoritative decision: `Fail`, `Design Impact`
- Current authoritative decision: `Pass`
- What changed in the review result: the last finding is resolved. The round was stopped for some minutes because the user was changing how the app chooses its source; he took that back, and the race stays (`investigation-notes.md`, The user's answers)

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-003 | Open (`Medium`) | Resolved | SR-003 | DS-003 adds up the time spent trying; a step more than 10 s over its limit sets the sum to zero. I ran the prototype: it goes on after an hour of sleep in all three cases, and gives up after 2 minutes when offline for good. Both clock jumps are in the test inventory; AC-009 and AC-013 say the same |

- New or remaining finding IDs: none
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: category 11 from 8 to 10 (AR-003 resolved)
- Recommended recipient: `/implementation_engineer`, then a notice to `/solution_designer`
- Remaining risks or uncertainty: a real sleep on a Windows PC, a home connection in China and the way from the website's host to our server are not measured

### ARCH-REV-004 — Outside China nothing contacts the mirror; two Low findings

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 4, SR-004: the user's requirement REQ-009 after the pass of round 3
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: `SR-001` to `SR-004`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result: C-2, I-0, DS-006 and the changed DS-002 and DS-003 were reviewed and hold. ARCH-REV-003 no longer applies to the app and website parts, because the app could contact the mirror from anywhere under SR-003

#### Prior Finding Resolution

None were open.

- New or remaining finding IDs: AR-009 (`Low`), AR-010 (`Low`)
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: category 7 from 10 to 9.5 (AR-010), category 11 from 10 to 9.5 (AR-009)
- Recommended recipient: `/implementation_engineer`, then a notice to `/solution_designer`
- Remaining risks or uncertainty: the address list ages; the website's answer time on a home connection in China, a real sleep on a Windows PC and the way from the website's host to our server are not measured

### ARCH-REV-005 — The mirror's address is www.niuzhirui.tech

- Canonical design review report: `design-review-report.md` in this folder
- Review round and trigger: 5, SR-007 (DEC-008), limited to that change. SR-005, SR-006 and SR-008 are evidence and release decisions and leave the design as it was
- Triggering role, report path, and finding IDs: Solution Designer, `solution-handoff.md`; none
- Relevant solution revision IDs: `SR-001` to `SR-008`
- Prior authoritative decision: `Pass`
- Current authoritative decision: `Pass`
- What changed in the review result: the new name, the one permitted change to the bare domain's site file, the load order, certificate and removal were checked against the real server and hold

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR-009 | Open (`Low`) | Resolved | Implementation | `releaseFiles.ts`: a question or race the PC slept through leads to a new question before the mirror is touched |
| AR-010 | Open (`Low`) | Resolved | Implementation | `download-mirror.ts` reads the setting once and offers `baseUrl` |

- New or remaining finding IDs: none
- Material classification changes: none (`Medium`, `High`)
- Score change and the resolved or new findings behind it: categories 7 and 11 from 9.5 to 10 (AR-010, AR-009)
- Recommended recipient: `/implementation_engineer`, then a notice to `/solution_designer`
- Remaining risks or uncertainty: the domain is in an account the user can't open; the checks on the real server (DEC-006) are still open
