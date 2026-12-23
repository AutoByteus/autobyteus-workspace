# Code Review Report (autobyteus-782)

> **Do not push this folder before the fix is on `personal`: the repository is public.** It describes a hole that released versions still have (QR-002).

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 4), after the failure-origin review of round 3. The source review of round 2 below stands: no source changed since
- Requirements Doc Reviewed As Context: `requirements-doc.md` (SR-006)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: none that define behavior
- Relevant Solution Revision IDs: SR-001 to SR-006; this round SR-006
- Design Review Report Reviewed As Context: `design-review-report.md` (Pass)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-004, ARCH-REV-005
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003 (no code change); IR-002 is the reviewed code
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-004`
- Current Review Round: 4
- Review Scope: `Targeted Delta Review`: the new text of QR-001, AC-006 and DEC-009 against the unchanged code
- Review Scope Evidence of round 4: `git diff 4c7de0e943..HEAD` outside the ticket folder holds only API/E2E's two test files
- Review Scope Evidence of round 2: the delta `329d3e853a..4c7de0e943` changes the behavior of one source file, `phone-file-access.ts`, where CR-001 is, plus two comments, docs and tests. Its four callers, its interface and its imports are unchanged. The merge of `origin/personal` (`329d3e853a`) has no file changed on both sides.
- Trigger: implementation handoff IR-003, HEAD `771ffe9481`. Round 3: API/E2E round 1, `Fail`, at `5b3f944398`. Round 2: implementation handoff IR-002, code at `4c7de0e943` (HEAD `a0b334d20e`, documents only)
- Prior Review Round Reviewed: 3 (CRR-003, `Fail`)
- Latest Authoritative Round: 4
- Coverage Investigation Reviewed: `api-e2e-coverage-investigation.md`
- Execution Coverage Report Reviewed: `api-e2e-execution-coverage-report.md`
- API/E2E Revision Record Reviewed: `api-e2e-revision-record.md`
- Relevant API/E2E Revision IDs: API-REV-001
- Delivery fields: N/A
- Failing Case IDs (with their acceptance-criteria IDs): API-13 (AC-006, QR-001; AC-007 through "As AC-006")
- Exact Failing Commands / Execution Mode: the gated Docker suite `tests/e2e/node-access/phone-closed-system-files-docker.e2e.test.ts`, case "QR-001 a refused request leaves neither the path nor the content …"; 5 passed, 1 failed
- Failure Evidence Paths: `evidence/API-03-docker-suite.log`
- Reality check of each failing case: the holder of a phone's credential asks for a closed file. Normal use of UC-004, no coincidence; the test held, delayed and scripted nothing. The run is valid.

## The Code Against SR-006 (Round 4)

QR-001 now says: a refusal does not answer the path or the content, and writes no log line of its own that holds them; the node's existing request log is unchanged (DEC-009).

| Way | A closed file's refusal | Own log line |
| --- | --- | --- |
| The three REST file routes | `sendUserFile` answers 403 with a fixed sentence; it throws nothing, so the routes' own warnings (`src/api/rest/workspaces.ts:57-75`) are not reached | none |
| `fileContent` | A `GraphQLError` with the fixed sentence, passed on before the only log call (`src/api/graphql/types/file-explorer.ts:83-91`) | none |
| `searchFiles` | Left out of the result | none |
| `folderChildren`, live view | The fixed sentence; close code 4004 | none |

The code meets the text as it is. A path that leaves its workspace with `..`, or that names no file, gets the workspace route's older refusal, with its own warning that holds the path. That is another refusal than a closed file's and is not changed here.

**Correction to round 3.** I wrote that the log lies in the data folder, closed to phones. Two copies of the server's output lie outside it: the desktop app's `~/.autobyteus/logs/app.log` and a Docker node's `/var/log/supervisor/autobyteus_server.log` (AR-005). A phone can read those. They hold addresses, not content, and the architecture review found no log call that writes a credential. DEC-009 weighs this and it is named under "What Stays Reachable", so the decision stands on true reasons.

## Failure Origin (Round 3)

**What happens.** A phone asks for a closed file over one of the three REST file routes and gets 403. The node's general request log then writes one line for that request with its address, and the address holds the path. The file's content is not logged, and a refused `fileContent` leaves no line.

**Where it comes from.** `autobyteus-server-ts/src/logging/http-access-log-policy.ts`: by default it writes a line for every answer of 400 or more, with the address (`:69-76`). It does so for every route and every client. The branch does not change it. The branch does cause the new lines: the same reads answered 200 before, and those are not logged.

**The code does what the design says.** The refusal itself writes nothing. The design does not mention the request log.

**The requirement is the open point.**

| Text | Says |
| --- | --- |
| This ticket, QR-001 and AC-006 | "A refusal never answers or logs the path or contents of a file"; "no path in the reply or log" |
| autobyteus-436, QR-001, the ticket that added this file route (`tickets/done/phone-registered-folders-436/requirements-doc.md:106`) | "no path in a log **beyond the existing access log policy**" |

In 436 the same kind of line (a refused file request with its path) was seen and passed (its API-03), and its code review rejected it as a finding (C-05). The wording of 782 drops that exception. Neither the requirements, the design nor the investigation says that this was meant to change the request log. So the literal text fails, and whether it was intended is not settled.

**Consequence of the line.** I found nobody who learns anything from it. The path is the one the phone sent. The log lies in the data folder, which is closed to phones; on a Docker node `docker logs` is the owner's. For the owner the line is of use: it shows what a lost phone tried to open.

**Classification: `Requirement Gap`, Solution Designer (CR-003).** Not a `Local Fix`: changing the code first would settle an open question in the requirement by adding a mechanism. The request log knows only the address and the status, and in the static route the path is part of the address itself, not a `path` parameter. To hide it, the file reply would have to tell the log that this 403 is a closed file. The lines for a missing or unreadable file would still hold their paths.

**Review gap.** Yes, mine. In both rounds I accepted "the closed-file answer is not logged" and never compared QR-001 with the request log, although its default could be read in the source. The text conflict could have been raised in round 1.

**Not reopened.** The rest of the source review stands. The two changed test files get their own review after API/E2E passes.

## Routing Classification Review

- Task size: `Medium`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed; a security boundary of every node.

## Review Scope

- Changed implementation and behavior reviewed: this round `329d3e853a..4c7de0e943`: the file rule, its unit test and Docker test, CR-002's places, the access model. Round 1 reviewed the rest of the change (`dd3f17beb8..79bd8d7bae`); its results are carried.
- Files / areas reviewed: `phone-file-access.ts` and its four callers; the starter's update order; the images and the WSL start script, for who creates the server packages folder; evidence IMP-09 to IMP-21; SR-003 and SR-004.
- Explicit exclusions: untracked `dist/` folders; `origin/personal` after `5d5d110536` (release records only).

## Use Cases And Behavior Basis

- Approved requirements basis understood: a phone may do only what one list says, and the data folder is closed to it except the content folders. Success (`requirements-doc.md:23`): everything not listed is refused, and "the data folder's own files cannot be read or changed with a phone's credential"; since SR-003 also "no file a phone may read gives it a credential of the node" (UC-009, REQ-008).
- Design spec's use cases and production paths verified against the implementation: yes, all nine.
- Design review report and round confirmed: ARCH-REV-004.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none new; UC-009 (from CR-001) is now approved.
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | `Confirmed` | Gate -> `node-route-permissions.ts` (listed) -> `graphql-operation-permissions.ts` (listed field) -> resolver. The list equals what the web sends (`phone-permissions-match-phone-page.test.ts`) | No refusal reached the phone's browsers (IMP-16, IMP-19). Screens the probe does not drive are API/E2E's |
| UC-002 | `Confirmed` | Each Query and Mutation field is wrapped; a phone passes only for a listed one, a missing identity is refused | |
| UC-003 | `Confirmed` | `listed ? OWNER_AND_PHONE : OWNER` at the end of `node-route-permissions.ts` | |
| UC-004 | `Confirmed` | REST `user-file-reply.ts:82`; GraphQL `file-explorer.ts:32,112`; WebSocket `file-explorer.ts:31`, all through `isClosedToPhone` | |
| UC-005 | `Confirmed` | Default workspace compared first, then the content folders in `isAutoByteusOwn` (`phone-file-access.ts`) | |
| UC-006 | `Confirmed` | Outside the data folder the rule answers "open", as approved | |
| UC-007 | `Confirmed` | The owner passes each check first | |
| UC-008 | `Confirmed` | 403 with the existing viewer message | |
| UC-009 | `Confirmed` | The rule closes what lies on the process file system (`statfs` type), what lies in the server packages folder, and a path whose real path is missing or another file. Shown on two Linux containers: fails before (IMP-09), passes after (IMP-13) | |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SC-1 | UC-002 to UC-004, NA-7, NAS-86 | `Contract` | Holder of a phone credential that is lost, stolen or lent | Do what the phone may not: keys, settings, own files | The node's HTTP and WebSocket surface | `Normal` | Credential -> gate -> list -> file rule | Refused | The requirements' own premise | `Supported Normal Scenario` | `Use` |
| SC-2 | UC-001, UC-005, UC-006 | `User` | Owner with his phone | Everyday use | Phone page | `Normal` | As above, listed | As before | Requirements | `Supported Normal Scenario` | `Use` |
| SC-3 | REQ-007 | `Contract` | Whoever adds or changes a route or operation | Know the rule that holds | Docs and comments | `Normal` | Reads the doc, follows it | The docs state the new rule | REQ-007 | `Supported Normal Scenario` | `Use` |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-8 | The absence of the server packages folder is remembered (judgment call 11) | SC-1, UC-009 | It would need the folder to appear while the server runs. An update takes the copy after it stopped the server and before it starts the new one (`docker/starter/update-run.mjs:128,137,141`), so the new process looks again. The image creates the folder at build (`docker/Dockerfile.monorepo:167`) | None | Read | `Reject` | | The choice is right; the reason is stronger than the one recorded |
| C-9 | On macOS, `/dev/fd/<n>` opens a file the server itself has open, and `/.vol/<device>/<number>` opens a file by its number; both reach the data folder | SC-1, UC-004 | The same holder | Both are closed: the real path is missing or another file (the SR-004 step) | Run with the built rule on macOS with a test file: both readable by the process, both closed to a phone | `Reject` | | Works |
| C-10 | On a node whose user may not enter `/home/autobyteus`, a phone is refused every file | UC-006 | Someone who has another account named `autobyteus` on his Linux computer | Refused, not leaked | Handoff, Known Risks | `Reject` | | Contrived; it fails closed |
| C-11 | A file replaced between the rule's two looks at it is refused once | UC-005 | An agent saving exactly within microseconds | One refused request; the next one works | `phone-file-access.ts`, `isClosedToPhone` | `Reject` | | Timing not realistic |
| C-4 | `isPhone` answers "no" when the GraphQL context has no identity | SC-1 | Nobody: the field check refuses a missing identity first | None | `graphql-operation-permissions.ts` | `Reject` | | Not reachable |
| C-5 | GraphQL subscriptions are not wrapped | SC-1 | Nobody: the schema has none, and the `/graphql` WebSocket is refused and tested | None | Schema; boundary E2E | `Reject` | | Not reachable |
| C-6 | Data folder reached through `/proc/self/root/…` or `/proc/1/cwd/…` | SC-1 | The same holder | Closed: the rule follows the real folder | Container run of CRR-001 | `Reject` | | Works |
| C-7 | A default workspace configured to be the data folder itself | SC-1 | No owner has a reason to do it | None | | `Reject` | | Contrived |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness | 1 | `Pass` | The rule follows the design's five steps in order. Only the first look at the given path may answer "nothing there"; every later error closes | |
| Matches approved behavior-defining supplemental artifacts | 1 | `N/A` | None | |
| Data contract followed | 2 | `Pass` | No stored shape; the refusal codes are the approved ones | |
| Persisted-data decision followed | 2 | `Pass` | No migration, none added | |
| Reusable owned structures | 2 | `Pass` | One list file for the three surfaces | |
| Shared-structure tightness | 2 | `Pass` | Plain lists, no optional flags | |
| Data-flow spine preserved | 3 | `Pass` | DS-001 to DS-003 run through the planned owners in the planned order | |
| Off-spine concern clarity | 3 | `Pass` | Refusal logging goes through the existing `logRequestRefusal` | |
| Design health assessment present and preserved | 4 | `Pass` | The per-operation checks are gone, not kept beside the list | |
| Ownership boundary preservation | 4 | `Pass` | The list decides "may"; `phone-file-access.ts` decides "which file" | |
| Existing capability reuse | 4 | `Pass` | The gate's identity and refusal are reused | |
| Repeated coordination ownership | 4 | `Pass` | 31 `requireOwner` calls and the two owner-action lists replaced by one list | |
| No unjustified duplication | 4 | `Pass` | | |
| Empty indirection | 4 | `Pass` | | |
| Authoritative Boundary Rule | 4 | `Pass` | Callers ask `isClosedToPhone`, none looks at the data folder itself | |
| Dependency graph | 5 | `Pass` | Imports of the changed files compared between base and branch with an import parser: 13 new file edges, 9 removed. The only new module direction is `node-files -> config` (`phone-file-access.ts` -> `app-config-provider`), the design's planned edge. `check:module-cycles --ticket` (IMP-07): its three findings have a recorded disposition, which I accept: no new reciprocal pair. This round adds no import (IMP-14) | |
| Visible dependencies | 5 | `Pass — deviation recorded, reason holds` | `phone-file-access.ts` reads fixed configuration through its provider; a missing one fails closed (unit test). `hasNoServerPackagesFolder` is a remembered fact about the computer, with its reason beside it; see C-8 | |
| Interface clarity | 6 | `Pass` | `isClosedToPhone(absolutePath)`: one subject, one question | |
| Separation of concerns | 7 | `Pass` | | |
| File placement | 7 | `Pass` | | |
| Flat vs over-split | 7 | `Pass` | | |
| Naming | 8 | `Pass` | | |
| Patch-on-patch | 9 | `Pass` | | |
| Test scenarios clear and requirement-aligned | 11 | `Pass` | Unlisted operations and routes are read from the running server. The Docker test starts a node as the desktop app does, first shows that the credential is really there, and fails before the fix | |
| Fixtures and helpers | 11 | `Pass` | `registerTestOwnerAccess` has one job | |
| No stale tests | 11 | `Pass` | | |
| Test Plan And Placement: tests outside the picked groups | 11 | `Pass` | `None` | |
| Test Plan And Placement: folder and name | 11 | `Pass` | | |
| Test Plan And Placement: catalog | 11 | `Pass` | `check:test-catalog` passes (IMP-14) | |
| API/E2E readiness | 11 | `Pass` | Ready | |

## Source File Size And Structure Audit

Non-empty lines; no changed source is over 500 and no change is over 220 lines.

| Source File (`autobyteus-server-ts/src/`) | Before | After | `>500` | `>220` Delta | SoC / Ownership | Placement | Classification | Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `api/security/phone-permissions.ts` | new | 144 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/security/graphql-operation-permissions.ts` | new | 39 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/security/node-route-permissions.ts` | 133 | 65 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `node-files/phone-file-access.ts` | new | 112 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/rest/user-file-reply.ts` | 87 | 97 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/graphql/types/file-explorer.ts` | 193 | 212 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/websocket/file-explorer.ts` | 103 | 119 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| `api/graphql/index.ts` | 25 | 28 | `Pass` | `Pass` | `Pass` | `Pass` | none | |
| The other ten | 13 to 236 | 3 to 219 | `Pass` | `Pass` | `Pass` | `Pass` | none | |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | `Pass` | |
| No legacy old-behavior retention in changed scope | `Pass` | |
| Dead code removed in the touched files and modules | `Pass` | |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change
- Why: REQ-007. The access model (NA-7, NA-15, NAS-98), the remote access docs and the glossary state the rule; CR-002's six places are corrected.
- Files or areas likely affected: none left

## Additional Material Premise Validation

### Upstream Design-Review Material-Premise Decisions

Unchanged; none reclassified.

`MP-1` stays confirmed; REQ-008 and the design's step 2 now cover it.

### `MP-1` — The Linux kernel shows a process's start environment as a file, also after the process deletes the variable

- Origin: `New`
- Related approved requirement or established contract: NA-7, NAS-86, NA-15; Success (`requirements-doc.md:23`)
- Relevant use case(s): UC-002, UC-003, UC-004
- Coherent product goal or governing event: a phone's credential gives only what the list says
- Scenario validity: `Supported Normal Scenario`
- Initiating basis kind: `Contract`
- Independent product-supported initiating trigger or applicable governing contract: the promise this ticket makes against the holder of a phone's credential
- Support evidence: the requirements name that holder as the actor of UC-002 to UC-004
- Forward path: a listed file route or `fileContent` on `/proc/<pid>/environ`
- Lifecycle preconditions and material consequence at the claimed point: the node was started by the desktop app on Linux, or on Windows (its node runs in WSL); the holder becomes the owner
- Reachability: `Reachable`
- Review consequence / proportionate response: closed in the file rule (DEC-007)

## Review Scorecard (Mandatory)

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | |
| 2 | `Data Contract And Data-Model Tightness` | 10 | |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | |
| 5 | `Dependency Graph And Direction` | 10 | |
| 6 | `API / Interface / Query / Command Clarity` | 10 | |
| 7 | `Separation Of Concerns And File Placement` | 10 | |
| 8 | `Naming Quality And Local Readability` | 10 | |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | |
| 10 | `Cleanup Completeness` | 10 | |
| 11 | `Tests And API/E2E Readiness` | 10 | |

Overall: 10.0. Categories 2 to 9 are carried from CRR-001, rechecked where the delta touches them; 1, 10 and 11 are scored again.

## Findings

None. CR-001 and CR-002 were resolved in CRR-002. CR-003 is resolved by SR-006, see `code-review-revision-record.md`, CRR-004.

## Follow-ups

- Follow-ups this review added: None. FU-782-03 to FU-782-05 are recorded by others; I agree they are outside this ticket and not urgent

## Judgment Calls Reviewed

All accepted: the route and field existence check in the E2E (it needs the running server); the GraphQL refusal log line; the unlogged closed-file answer (QR-001); the E2E tests written by implementation; `registerTestOwnerAccess`; the moved probe route. Of this round: a size-0 process file sends nothing over REST, to the owner too; the search check on `/proc/self/attr`; the spies in the unit test; the path constant kept equal by a test; the remembered absence (C-8).

**Correction to CRR-001.** It said the REST file reply had the credential in its body. That came from calling the reply code outside a running node. On a running node the three REST routes send 0 bytes (IMP-17); `fileContent` was the leak. The rule refuses all of them now.

## Checks Run By This Review

- The built rule against other names of a data folder file on macOS (`/dev/fd`, `/.vol`, `/System/Volumes/Data`, other letter case), with a test file: all closed; a file outside opens; 0.03 ms per call.
- The merge: no file changed on both sides. No remote branch holds this work.
- `scripts/check_secrets.sh 5d5d110536..HEAD`: `PASS`.
- Recorded results read, not rerun: IMP-09 to IMP-21. IMP-11's one failed file is autobyteus-894's.

## Classification

N/A: `Pass`.

## Recommended Recipient

- `/api_e2e_engineer`; then a note to `/implementation_engineer`

## Residual Risks

- Not shown on a running WSL node; accepted by DEC-008.
- API/E2E ran what round 2 left open, all passed except API-13, which is to be adjusted to SR-006 and run again; see its report for the platforms not checked.
- Any new place outside the data folder where AutoByteus keeps a secret must be added to the rule.
- Released versions have the hole until the release: DEC-006 is to be asked before the merge.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10.0/10, carried from CRR-002 (no source changed); category 1 checked again against SR-006
- Failure Origin: API-13, requirement wording (round 3), settled by SR-006
- Recommended Recipient: `/api_e2e_engineer`
- Notes: no open finding. The two test files API/E2E changed get their own review after it passes.
