# Code Review Report: autobyteus-878

**Decision: `Pass`, 9.95/10, one `Low` finding (CR-001, wording in documents).** I found no path in the code on which the app or a visitor's browser reaches the download mirror without a yes the website has just given.

"W" is the website worktree. App paths are under `autobyteus-web/electron/windows/`.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-004)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (by ID)
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: `follow-ups.md`; the prototypes only through the findings that cite them
- Relevant Solution Revision IDs: `SR-004`
- Design Review Report Reviewed As Context: `design-review-report.md` (Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md` (by ID)
- Relevant Architecture Review Revision IDs: `ARCH-REV-004`
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: `IR-001`
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: `/implementation_engineer`, implementation ready for source review
- Prior Review Round Reviewed: none
- Latest Authoritative Round: 1

The failure-origin and delivery re-entry fields do not apply.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. None of the design's escalation triggers occurred

## Review Scope

- Changed implementation and behavior reviewed: workspace `origin/personal...40610b444f`, website `origin/main...80c9c444ff`. Both branches were 0 commits behind their base when I decided
- Files / areas reviewed: all changed source, server files, tests and documents; the evidence logs IMP-01 to IMP-08, IMP-10 and IMP-12 (01 to 03 by their results)
- Checks I ran: a randomized probe of the permission rule (`evidence/CRR-001-permission-probe.txt`), the secret gate, and a search of all added lines for addresses, accounts and keys. I repeated no recorded check: after the merge the suites ran on (`902f3b7670`), only `RELEASE.md` changed outside the ticket folder
- Explicit exclusions: the real server, a real Windows PC, a packaged app

## Use Cases And Behavior Basis

- Approved requirements basis understood: yes
- Design spec's use cases and production paths verified against the implementation: yes
- Design review report and round confirmed: ARCH-REV-004, round 4
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence |
| --- | --- | --- |
| UC-001 | Confirmed | W `download-service.ts` `resolveRedirect`: limit, resolve, count, then `mirrorFor` and `DownloadMirror.urlFor`. `holds` ends after 3 s, follows no redirect, compares the size and never throws, so the redirect always happens |
| UC-002 | Confirmed | `mirrorFor` returns `null` for an address outside the list, an unknown or an invalid one; then `urlFor` is not called. Only the redirect and the C-2 answer carry the mirror's address |
| UC-003 | Confirmed | `WindowsSetup.check` → `WslArchive.describe` → `ReleaseFiles.json`; `proceed` → `fetch` → `receive` → `ReleaseFiles.bytes` → `source` → GitHub, or race and winner |
| UC-004 | Confirmed | A break clears `chosen` and leads back to the question, at the next byte. Two minutes of trying end with the last error. `preselect` takes the chosen drive, then the one that misses fewest bytes. Only bytes proven wrong are cut |
| UC-005 | Confirmed | Timer → `run()`: list, withdraw, next missing file, fetch, check, rename, state; older releases go only when all files of the newest three are public |

### Every Way To The Mirror (REQ-009, I-0)

| Contact | What must come before it | Holds |
| --- | --- | --- |
| Description (`json`) | GitHub's failed, then a yes from `mirror()` | Yes |
| Speed sample (`faster`) | A yes from `mirror()` in the same pass of `source()` | Yes |
| The winner's stream | The same yes, at most one race old; after a sleep in the race, a new question | Yes (AR-009) |
| The next part, source kept | A new yes with the same address | Yes |
| A part whose bytes were wrong | Bound to the description's source; if that is the mirror, a new yes | Yes |
| After a break, silence or sleep | `chosen` is cleared and the question asked again; a stream that was open across a sleep is dropped | Yes |
| No answer, error, redirect, odd content, `http:` address | Three tries, then `null`: GitHub | Yes |

The mirror's address is nowhere in the app's code. My probe ran 400 downloads with random faults and random answers: 536 requests to the mirror, none without a yes as the last answer, no wrong byte, at most two requests per yes.

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related IDs | Kind | Actor / Initiator | Goal Or Event | Entry Surface | Shape | Forward Path | Expected Outcome | Independent Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-01 | UC-001, UC-002 | User | Website visitor | Get the installer | Download button | Normal | Redirect path above | Mirror in China, GitHub elsewhere | The user's request | Supported Normal Scenario | Use |
| SC-02 | UC-003, REQ-009 | User | Windows user | First start | Setup | Normal | As UC-003 | Faster source in China; no contact elsewhere | The user, 2026-12-30 | Supported Normal Scenario | Use |
| SC-03 | UC-004 | System | Wi-Fi drop, PC sleep, app closed | Finish 2.8 GB | Running download, next start | Normal | As UC-004 | Goes on at the same byte | MP-001, MP-002 | Supported Normal Scenario | Use |
| SC-04 | UC-004, AC-018 | User | User who switches a VPN on or off | Another connection | A break in the download | Explicit Edge | Break → question → new answer | The new place counts | AC-018 | Supported Explicit Edge Scenario | Use |
| SC-05 | UC-005 | Operational | Stable release, or a republished one | Files offered | systemd timer | Normal | As UC-005 | Checked files only | MP-003, `RELEASE.md` | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check | Consequence | Evidence | Disposition | Scope | Reason / Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | Documents say the app asks "before every connection"; one question covers the speed sample and the winner's stream | REQ-009 as documented | N/A, wording | A reader who checks the user's strictest rule against a network record sees two connections to the mirror after one question and takes it for a fault | CR-001 | `Promote` | This ticket | Correct four sentences |
| C-02 | A VPN is switched on within the race of at most 8 s; the winner's stream then goes to the mirror | SC-04 | Two coincidences: the switch falls into those seconds, and the connections survive it | One connection | `releaseFiles.ts` `source` | `Reject` | - | The architecture review accepted one answer per race; only sleep makes it old |
| C-03 | An older release is published while the newest is being republished; the newest one's folder could be removed | SC-05 | The older one's 4.5 GB would have to finish in the minutes in which the new one is incomplete | None: GitHub serves | `mirror_releases.py` `run` | `Reject` | - | Walked by the design; the next run repairs it |
| C-04 | GitHub allows 60 list requests an hour; the script reads the list before each file | SC-05 | Only when many files fail at once | The run ends, changes nothing, and the next one goes on | `RELEASE.md`, "When something is wrong" | `Reject` | - | Bounded and documented |
| C-05 | A download without any source now fails after 2 minutes instead of at once | AC-009 | Normal | The approved behavior | AC-009 | `Reject` | - | Approved |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | Pass | The two tables above; probe | None |
| Matches approved supplemental artifacts | 1 | N/A | No behavior-defining supplement | None |
| Data contract followed | 2 | Pass | C-1: path, 206 and `Content-Range` checked in `range`, 404 seen in the rehearsal. C-2: both sides read, run together in IMP-04. `state.json` has one writer and reader | None |
| Persisted-data decision followed | 2 | Pass | `Directly Usable`: versioned name, prefix kept, hashes decide; no version branch | None |
| Reusable owned structures | 2 | Pass | One `range` serves sample and stream; one `Trying` counts all steps | None |
| Shared-structure tightness | 2 | Pass | `setupDrives` takes `missingBytes` beside the disk; `WindowsDrive` unchanged | None |
| Spines preserved | 3 | Pass | DS-001 to DS-006 run through the owners the design chose, in its order | None |
| Off-spine concerns | 3 | Pass | nginx, certificate and timer files serve the script's folder only | None |
| Task design health | 4 | Pass | Transport moved out of `wslArchive.ts`, as decided | None |
| Ownership boundaries | 4 | Pass | `mirrorFor` alone decides who; `DownloadMirror` alone reads the setting (AR-010); `ReleaseFiles` alone picks the source | None |
| Existing capability reuse | 4 | Pass | `isMainlandChinaIp`, `clientIp`, `ReleaseDownload` reused; no second list | None |
| Repeated coordination | 4 | Pass | Retry and giving up only in `ReleaseFiles` | None |
| No unjustified duplication | 4 | Pass — deviation recorded, reason holds | The address stands in the website and in nginx (`design-spec.md`): separate deployables | None |
| Empty indirection | 4 | Pass | Every new piece decides something; the route is a transport entry | None |
| Authoritative Boundary Rule | 4 | Pass | `windowsSetup.ts` imports no source; the route calls only the service | None |
| Dependency graph | 5 | Pass | App: IMP-12, no new pair, no cycle finding. Website: the only new edges are route → service, `client-ip`; service → `download-mirror`, `mainland-china-ips`; `download-mirror` → `download-catalog` (type). All planned; `mainland-china-ips.ts` imports only its data | None |
| Visible dependencies | 5 | Pass | Constructor arguments with defaults, as their siblings | None |
| Interface clarity | 6 | Pass | As the design's interface table | None |
| File responsibility | 7 | Pass | One owner per file | None |
| File placement | 7 | Pass | As the change inventory | None |
| Layout | 7 | Pass | No over-split | None |
| Naming and readability | 8 | Pass, with CR-001 | "Download mirror" everywhere, in `GLOSSARY.md` | CR-001 |
| Patch-on-patch | 9 | Pass | None | None |
| Test scenarios and assertions | 11 | Pass | Local servers; any mirror request fails the "no" cases. IMP-10: 22 broken rules, all caught | None |
| Fixtures and helpers | 11 | Pass | One `Source` stand-in per spec; one GitHub stand-in for the script | None |
| No stale tests | 11 | Pass | The truncation case became a resume case | None |
| Plan: tests outside the picked groups | 11 | Pass | None | None |
| Plan: folder and name | 11 | Pass | `desktop-shell`, `scripts/tests/`, W `downloads` | None |
| Plan: catalog entries and check | 11 | Pass | IMP-08 `OK`; W catalog names the address list as a cross-cutting kind | None |
| Plan: Group Evaluation | 11 | Pass | Three groups answered; the files bear it out | None |
| API/E2E readiness | 11 | Pass | What is open is listed with its reason | None |

## Source File Size And Structure Audit

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership | Placement | Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `releaseFiles.ts` | 0 | 211 | Pass | Under | Pass | Pass | None | None |
| `wslArchive.ts` | 105 | 104 | Pass | Under | Pass | Pass | None | None |
| `windowsSetup.ts` | 185 | 204 | Pass | Under | Pass | Pass | None | None |
| `scripts/release/download-mirror/mirror_releases.py` | 0 | 276 | Pass | Over; one owner, installed as one file, in clear sections | Pass | Pass | None | None |
| W `download-mirror.ts` | 0 | 49 | Pass | Under | Pass | Pass | None | None |
| W `download-service.ts` | 157 | 170 | Pass | Under | Pass | Pass | None | None |
| W `routes/rest/download-mirror.get.ts` | 0 | 9 | Pass | Under | Pass | Pass | None | None |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | GitHub as second source is approved behavior |
| No legacy old-behavior retention in changed scope | Pass | - |
| Dead code removed in the touched files and modules | Pass | `releases`, `get`, `matches` and the `request` argument are gone |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in this change except CR-001
- Why: a new public address, a new server part, a changed first start
- Files or areas likely affected: `RELEASE.md`, `GLOSSARY.md`, `electron_packaging.md`; W `DESIGN.md`, `README.md`. No other document still describes the old download

## Additional Material Premise Validation

- Upstream MP-001, MP-002, MP-003: `Confirmed`
- New or reclassified: None

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | - |
| 2 | `Data Contract And Data-Model Tightness` | 10 | - |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | - |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | - |
| 5 | `Dependency Graph And Direction` | 10 | - |
| 6 | `API / Interface / Query / Command Clarity` | 10 | - |
| 7 | `Separation Of Concerns And File Placement` | 10 | - |
| 8 | `Naming Quality And Local Readability` | 9.5 | CR-001 |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | - |
| 10 | `Cleanup Completeness` | 10 | - |
| 11 | `Tests And API/E2E Readiness` | 10 | - |

Overall: 9.95/10.

## Findings

### CR-001 — Four sentences say the app asks "before every connection"

- Severity and category: `Low`, category 8
- Protects: REQ-009 as documented; candidate C-01
- Problem: the app asks before each part and after every break. That one answer covers both connections to the mirror that follow: the speed sample and the winner's stream. The code is as designed; the sentences promise more:
  - `RELEASE.md:687`
  - `autobyteus-web/docs/electron_packaging.md:267`
  - W `DESIGN.md:35`, "asks before every connection to it"
  - W `server/routes/rest/download-mirror.get.ts:2`, a comment
- Required action: say when it asks, for example "before each part and after every break, before it picks a source". No code changes
- Classification and owner: documentation sync, `/delivery_engineer`. It does not hold up API/E2E

## Follow-ups

- Follow-ups this review added: None. FU-878-01 to FU-878-03 are placed rightly

## Classification

N/A: the review passed.

## Recommended Recipient

- `/api_e2e_engineer`; then `/implementation_engineer` for information

## Residual Risks

- **REQ-009 is proven in the code and against stand-ins, not on the shipped app.** AC-016's network record of a packaged app outside China is still needed.
- **Not run by anyone:** a real Windows PC (sleep, restart, another drive); the installation on the server (AC-011, AC-012, AC-015), which waits for the DNS record.
- **Not measured:** how long the website's host needs for a `HEAD` to the mirror. If it is over 3 s, visitors in China get GitHub, silently apart from a warning in the log. Measure it once the mirror is installed.
- **The address list decides who is "in China"** (ASM-002, FU-878-02).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.95/10; category 8: 9.5 (CR-001, `Low`)
- Recommended Recipient: `/api_e2e_engineer`
- Notes: a pass of the source, not of the running product
