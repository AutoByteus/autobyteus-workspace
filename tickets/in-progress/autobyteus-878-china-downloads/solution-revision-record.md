# Solution Revision Record

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected IDs |
| --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Mixed (requirements and design) | Initial coherent baseline after the user's pause ended | N/A | N/A | Failed review (ARCH-REV-001) | All |
| SR-002 | Mixed (evidence, requirements detail, design) | ARCH-REV-001, `Design Impact` | AR-001 to AR-008 | Design failed review | Failed review (ARCH-REV-002, AR-003 left) | REQ-004, 006, 008; AC-005, 006, 009, 012 to 015; DS-002 to DS-005 |
| SR-003 | Mixed (evidence, requirements detail, design) | ARCH-REV-002, `Design Impact` | AR-003 | Design failed review | Passed review (ARCH-REV-003) | REQ-006; AC-009, AC-013; DS-003 |
| SR-004 | Mixed (requirements, evidence, design) | The user's new requirement, 2026-12-30 | N/A | Passed review | Passed review (ARCH-REV-004) | REQ-005, REQ-009 (new); UC-003, UC-004; AC-007, AC-016 to AC-018 (new); C-2, I-0, DS-002, DS-003, DS-006 |
| SR-005 | Evidence | API/E2E's request, 2026-12-30 | N/A | Passed review | Unchanged | AC-004 (real server), AC-011, AC-012, AC-015: DEC-006 |
| SR-006 | Evidence | API/E2E's second request, 2026-12-30 | N/A | Unchanged | Unchanged | AC-008, 009, 010, 013, 016, 018 on Windows: DEC-007 |
| SR-007 | Mixed (requirements detail, design) | The user's decision, 2026-12-30 | N/A | Passed review, delivery under way | Approved requirements, design ready | REQ-008, AC-012; C-1, C-2, server installation: DEC-008 |
| SR-008 | Evidence (release decision) | The user's word, 2026-12-30 | N/A | Unchanged | Unchanged | DEC-009 |

## Revision Entries

### SR-001 — Initial baseline

- Classification: `Initial Baseline`
- Trigger: the user's request of 2026-12-28 and his answers up to 2026-12-30; website-47 released
- Requirements approval: by the Solution Designer within the user's direction, user informed in the conversation on 2026-12-30
- Recorded: `requirements-doc.md`, `design-spec.md`, `investigation-notes.md` (E-01 to E-31), two prototypes in `evidence/`
- Changed from the direction in the notes before: the archive's description stays a release file instead of being built into the Windows app, so the release pipeline doesn't change
- Task size / risk: `Medium` / `High`
- Remaining: the DNS record (user), before the installation on the server; a faster connection (user, optional)
- Next action: independent architecture review

### SR-002 — Going on after a break, and keeping the server's copy right

- Classification: `Design Impact`; trigger ARCH-REV-001 (9.0, `Fail`), all eight findings accepted
- Requirements approval: by the Solution Designer within the user's direction. They now say what "goes on after a restart" needs: the same drive, and only the missing bytes counted. No screen or text changes. The user is informed in the conversation

| Finding | Answer |
| --- | --- |
| AR-001 | This ticket delivers the resume and takes only the download code from 843's `2a8aa1c0d7` (DEC-004). 843 stays paused; its documents say what changes for it (SR-008 there) |
| AR-002 | `WslArchive.missingBytes` says what a folder holds; `WindowsSetup` counts and preselects (DS-002) |
| AR-003 | Gives up after 2 minutes without a written byte; both descriptions have 8 s (DS-002, DS-003) |
| AR-004 | Stale files go before any fetch, and the list is read before each file; `Content-Range` start and size checked; `wrongBytes` binds the file to the description's source (DS-002 to DS-004) |
| AR-005 | "Complete" defined, pages read until three are found, nothing old removed before the three are there (I-2, DS-004) |
| AR-006 | New spine DS-005 with limits and kept pieces, tried in a prototype (E-37) |
| AR-007 | Facts corrected (E-35, E-36); file place and name, own deploy hook with a test renewal (AC-015), wider comparison (AC-012) |
| AR-008 | Private details removed from all documents of this package |

- Task size / risk: unchanged, `Medium` / `High`
- Next action: architecture review, round 2

### SR-003 — Time asleep doesn't count

- Classification: `Design Impact`; trigger ARCH-REV-002 (9.8, `Fail`), AR-003 narrowed. The other seven findings are resolved
- Answer: DS-003 adds up the time spent trying instead of comparing two clock times, and a step far longer than its limit (the PC slept) sets the sum to zero. This covers both orders and gives the full 2 minutes after waking, also when most of them were used before the sleep. Tried on a simulated clock (E-38)
- Requirements: AC-009 and AC-013 say so; keeping the PC awake is out of scope. Approved by the Solution Designer within the direction; no screen or text changes
- Nothing else changed. Task size / risk: unchanged, `Medium` / `High`
- Next action: architecture review, round 3

### SR-004 — Outside China, the app never contacts our server

- Classification: `Requirement Gap`, found by the user after ARCH-REV-003 (`Pass`)
- Trigger: his words in `investigation-notes.md`, "The user's answers". The design let the app test both sources everywhere
- Intended behavior changed: `Yes`. REQ-009 is his own requirement; how it is met (our website answers, unknown means outside) is decided by the Solution Designer and told to him
- Design: new contract C-2 and invariant I-0. The website's existing China check now serves browser and app. The app no longer contains the mirror's address. Outside China there is no race, only GitHub
- Unchanged: the server part (DS-004, DS-005, C-1), the resume, the 2-minute rule, `missingBytes`, the drive choice, the website's redirect
- Implementation: told to hold the app and website parts; nothing was written there. The server part goes on
- Task size / risk: unchanged, `Medium` / `High`
- Next action: architecture review of the change, round 4

### SR-005 — The real-server checks run at the installation, before the merge

- Classification: `Evidence Decision`; trigger: `/api_e2e_engineer`, checks that need the installed server
- Decision: DEC-006. Requirements and design unchanged; it follows step 3 of the design's Change Sequence
- Evidence so far: script tests (IMP-05), the guide run in a container (IMP-06), the real GitHub (IMP-07)
- Waits for: the DNS record, which the user adds. On 2026-12-30 it still doesn't resolve
- Next action: API/E2E finishes its round; delivery installs and checks

### SR-006 — Windows is proven on GitHub's machines

- Classification: `Evidence Decision`; trigger: `/api_e2e_engineer`, no Windows PC available
- Decision: DEC-007, details in `evidence-decision-dec-007.md`. Requirements and design unchanged
- Accepted untested for the merge: import into WSL on the changed app, and real sleep. Follow-up FU-878-03, before the app's release

### SR-007 — The address is www.niuzhirui.tech

- Trigger: the domain is in an Alibaba Cloud account the user can't open now, so `download.niuzhirui.tech` can't be created soon. He chose `www.niuzhirui.tech` (DEC-008)
- Intended behavior changed: only the address. Who gets which source is unchanged
- New in the design: the name has to leave the bare domain's site file, because that file is read earlier and names it on both ports
- To change: workspace `scripts/release/download-mirror/` (site file renamed, name inside), `RELEASE.md`, `GLOSSARY.md`; website `server/downloads/download-mirror.ts` (default), its test, `.env.web.template`, `README.md`. The app contains no address and doesn't change; nor do the script, its timer and the files already copied
- Checks: the website's download tests; the site file and the guide's install, emergency-off and removal steps in the container as in IMP-06, now with a bare-domain file that names `www` too
- Task size / risk: unchanged for the ticket, `Medium` / `High`
- Next action: architecture review, round 5, limited to this change

### SR-008 — The user wants this ticket released

- Decision: DEC-009. Website first (normal release), then a beta of the app. Requirements for behavior and the design are unchanged
- Limit: a beta can't show the Linux system coming from the mirror, because the mirror copies stable releases only (I-2). FU-878-03 may use the beta
