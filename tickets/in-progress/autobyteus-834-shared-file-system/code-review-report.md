# Code Review Report

`S:` is `autobyteus-server-ts/src/`, `W:` is `autobyteus-web/`, `E:` is `shared-file-system/` in the extensions
repository, `F:` is the file server repository.

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md` (only the entries the other documents cite)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (index)
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: the approved UI/UX specification, `follow-ups.md`
- Relevant Solution Revision IDs: SR-007 to SR-010
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-005 to ARCH-REV-008
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-005
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-006
- Current Review Round: 4
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the change since round 3 is bounded: one rule in the file server's door, one line of Mac mount options, the documents, and the merge of `origin/personal`. The rest stands from CRR-001, CRR-002 and CRR-004
- Trigger: Implementation Engineer, IR-005: SR-010 (AR-014, AR-015) and the merge
- Prior Review Round Reviewed: 3 (CRR-004, Pass)
- Latest Authoritative Round: 4
- Failure-origin and delivery re-entry fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new network protocol server, a new process and an extension contract version.

## Review Scope

- Changed implementation and behavior reviewed (this round; round 1 covered the whole ticket):
  - file server `d2b23db..b8a0b9b`
  - extensions `28cffb6..445864b`
  - AutoByteus `d1fa6e5852..a2b36d98ca`: `file_shares.md`, then the merge `36575baa5d` of `origin/personal` (`13324d3376`)
- Files / areas reviewed: the door read whole with its tests; the mount options; every place the merge resolved by hand or changed (`git show --remerge-diff`), and this ticket's files that the target changed too; the evidence IMP-39 to IMP-47. The target is one commit further now (`cb88731622`, ticket files only), without a conflict.
- Explicit exclusions: the target's own changes, which their tickets reviewed; generated GraphQL files.

## Use Cases And Behavior Basis

- Approved requirements basis understood: one computer shares one chosen folder; the owner's other nodes use it at the same path, with the contents that were written (REQ-004), errors instead of hangs, and return without a click (REQ-005).
- Design spec's use cases and production paths verified against the implementation: yes, by the handoff's behavior trace, each followed in the code.
- Design review reports confirmed: ARCH-REV-005, ARCH-REV-006 and ARCH-REV-008, Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `E:ui/page.js` → page bridge → `share` in `E:server/index.mjs` → `F:internal/folder`, `share`, `nfs` | — |
| UC-002 | Confirmed | `connect` → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/peer-extension-client.ts` → carrier → `inbound/extension-channel-receiver.ts` → mount | — |
| UC-003 | Confirmed; CR-001, CR-002, CR-004, CR-006 and CR-008 are resolved, and so is AR-014 (an edit on a Mac removed another computer's change) | `S:file-shares/`, `S:workspaces/workspace-manager.ts`; file work in `F:internal/share/operations.go`; `F:internal/nfs/again.go`; on a Mac `E:server/index.mjs` `macMountOptions` and `F:internal/door/repeated.go` | — |
| UC-004 | Confirmed; CR-003 and CR-004 are resolved | states in `E:server/index.mjs`, `S:file-shares/share-unavailable-text.ts` | — |
| UC-005 | Confirmed | `stopSharing`, `disconnect`, `stop(ctx)`, `W:ExtensionDialogs.vue` | — |
| UC-006 | Confirmed; CR-003 is resolved | `start(ctx)`, `S:restart-resume/runs-back-after-restart.ts` | — |
| UC-007 | Confirmed | `outgoing-files.ts` → `received-files.ts` → `FileShares.localPath` | — |
| UC-008 | Confirmed | `shared-workspace-skill-entry.ts`, `workspace-skill-materializer.ts` | — |
| UC-009 | Confirmed | guide, texts, document and the old Go packages removed | — |
| UC-010, UC-011 | Confirmed | parsers and tunnel moved, `ExtensionCalls` taken out; logic unchanged | — |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario ID | Related Use-Case / Contract IDs | Kind | Actor / Initiator | Coherent Goal Or Governing Event | Supported Entry Surface / Event | Scenario Shape | Forward Production Path / Lifecycle | Expected Outcome / Consequence | Independent Evidence | Scenario Validity | Review Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S-1 | UC-003, REQ-004, AC-008, AC-009 | User | An agent on a connected Linux computer | Saves a file that exists, with a shorter text | Any program that opens a file for writing (`>`, `writeFileSync`, `open("w")`) | Normal | Linux file client → door → `Share.Create` | The file holds the new text only | Real mount, kernel 7.0 of Ubuntu 24.04 | Supported Normal Scenario | Use |
| S-2 | UC-003, REQ-005, DEC-834-10 | User | An agent runs `git commit` in the share | Git writes each object under a temporary name, links the final name and removes the first | The same | Normal | `Write` → `MakeHardLink` → `Remove` → later a power cut of the storage computer | Everything older than a second is on the disk | git v2.51 `finalize_object_file_flags`; the requirement names the power cut | Supported Explicit Edge Scenario | Use |
| S-3 | UC-004, UC-006, REQ-005 | System | The storage computer or its AutoByteus restarts | The share comes back without a click | Restart | Normal | connection ends → `open` every second → the node's gate | Connected again | Requirements UC-006 | Supported Normal Scenario | Use |
| S-4 | UC-003, UC-004, REQ-011, AC-022 | User | The owner | Starts his first agent in a share whose computer is off | The chat's workspace menu, which lists that share and lets him choose it | Explicit Edge | `ensureWorkspaceByRootPath` → `createWorkspace` | The start is refused with the sentence | REQ-011, AC-022, the UI/UX specification | Supported Explicit Edge Scenario | Use |
| S-5 | UC-003, REQ-004, AC-008 | User | An agent on a connected Linux computer | Saves over a file that its owner made read-only | Any program that opens a file for writing | Explicit Edge | Linux file client → door → `Share.Create` | "Permission denied", as on a local disk; the file stays | Real mount, kernel 7.0; the same on a local disk | Supported Explicit Edge Scenario | Use |
| S-6 | UC-003, REQ-004, AC-009 | User | An agent on a connected Mac | Edits a file that another computer changed a moment ago | Any program that reads a file and saves it again | Normal, one coincidence (the same file within seconds) | macOS → `GETATTR` at the open → door → storage computer | The edit starts from the current text | AR-014; AC-009 as corrected in SR-010 | Supported Normal Scenario | Use |

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A create with size 0 on an existing file is not applied | S-1 | Every program on a current Linux that saves over a file it has not looked at. No coincidence | The old end of the file stays after the new text | `cr-001-truncate.log` | Promote | This ticket | CR-001, resolved |
| C-2 | Removing one name of a file ends its flush | S-2 | Git, for every object. One event, which the requirements name | After a power cut an object written long before can be empty | `cr-002-link-unlink_test.go.txt`; git's source | Promote | This ticket | CR-002, resolved |
| C-3 | A 401 ends a connection for good | S-3 | The storage node restarts and the other computer retries every second. One condition: its clock is behind by more than the start takes (seconds), or five minutes off | Unmounted, "stopped sharing", never tried again | Reading; `extension-channel.test.ts` fixes 401 → `notOwnNode` | Promote | This ticket | CR-003, resolved |
| C-4 | The folder is looked at before the share check | S-4 | The owner, with the first agent in that share. No coincidence beyond AC-022's own | He reads "No folder exists at the workspace path" or a raw I/O error | `cr-004-first-start.log` | Promote | This ticket | CR-004, resolved |
| C-5 | Collaborators decided by their absence | DESIGN.md, "A second instance of a service told apart by what it was not given"; Principle 13 | Engineering contract: the next developer who adds a runtime | Shared workspaces silently break for that runtime | Lines in CR-005 | Promote | This ticket | CR-005, resolved |
| C-12 | A create that names a size also sets it on a file the owner made read-only | S-5 | An agent or script saves over a file somebody protected; that is what the protection is for. One condition: this computer has not looked at the file. No other coincidence | The protected text is gone and the program is told that all went well | `review-evidence/crr-002/cr-006-readonly.log` | Promote | This ticket | CR-006, resolved |
| C-13 | "A create never empties a file that is there" is no longer true | Engineering contract: `DESIGN.md` is what later changes follow | The next developer who reads the rule and takes the size out again | The rule contradicts the code and REQ-004 | `F:DESIGN.md:24`, `design-spec.md:842` | Promote | This ticket | CR-007, resolved |
| C-14 | An older Linux client, and macOS for about 3 s, name no size when the name was looked up and not found just before | S-1 | Agent A looks for a file, agent B on another computer makes it, A saves its own: several agents in one folder, which is what the feature is for. On Linux 6.8 the time between does not matter | The file holds a mix of both texts and nobody is told | IMP-20; `evidence/14-look-again-before-a-create.txt` | Promote | This ticket | CR-008, resolved. CRR-002 rejected it because "the server cannot know it". I had not tested that, and it is wrong |
| C-15 | An append to a read-only file this computer has not looked at goes through on Linux 7.0 | S-5 | As C-12, with an append | One text is added | IR-003's run on 7.0 | Reject | — | The server cannot tell it from a permitted opening for reading. SR-008 names it as a limit; both READMEs say it |
| C-16 | Two calls remove both names of one file at the same moment, and it stays open for a while | S-2 | Nobody does this | — | Reading | Reject | — | Contrived |
| C-6 | A 404 from something else at the node's address ends the connection | S-3 | Another web server at the same address and port | — | Reading | Reject | — | Not a real sequence |
| C-7 | A carrier stream stuck for 6 s by back-pressure is ended | S-1 | A very slow storage disk with a full window | It reconnects by itself | Reading | Reject | — | Speculative; a residual risk |
| C-8 | Another account on the computer guesses the request numbers at the door | REQ-002 | An attacker with a local account; 2³² guesses within seconds | — | Reading | Reject | — | Not practical |
| C-9 | `Find` reads the device number without the lock | S-1 | — | None: the value does not change while it is read | Reading | Reject | — | No consequence |
| C-10 | Two small maps in the extension only grow | S-3 | — | A few bytes per connection | Reading | Reject | — | No consequence |
| C-11 | The check for a run's folder is reached by every runtime separately | S-4 | — | Every runtime goes through it | Reading | Reject | — | No defect |
| C-17 | A file is renamed away and back within 10 s, between the two creates | S-1 | Three programs in one exact order within one save | The first text's end could stay | Reading; named in the handoff | Reject | — | Contrived |
| C-18 | Two saves of one file at the same moment mix their texts | S-1 | Two agents, one file, one moment | As on a local disk | Reading | Reject | — | REQ-004 asks for a local disk's results |
| C-19 | The mark's key holds the birth time, which SR-008 does not name | S-1 | — | None: it makes the key stricter, because ext4 gives a deleted file's number to the next file | `F:internal/share/identity.go`, `Key` | Reject | — | Sound; ARCH-REV-006 S-1 asked for this protection |
| C-20 | After the merge a phone may not call `fileShares` | UC-003, `design-spec.md:738` ("phones included") | Every phone | The phone's workspace menu shows no shared folder | `S:api/security/phone-permissions.ts` | Reject | — | Resolved by the merge: `fileShares` is on the phone's list, and a test holds it |
| C-21 | An answer that was asked before this computer's own save and arrives after it would be repeated, if the second half of the door's rule were lost; no test holds that half | S-6, REQ-004 | A program on the Mac looks at a file while another saves, and the two answers overtake each other: AR-015's sequence with the question first | The Mac would take back its own save for 50 ms, and an edit in that time would remove it | `review-evidence/crr-006/` | Promote | This ticket | CR-009. The code is right; the test is missing |
| C-22 | `file_shares.md` says only the owner may read the list of shares | Engineering contract: that document is what later changes follow | The next developer who takes `fileShares` off the phone's list to match it | The phone loses its shared folders | `autobyteus-server-ts/docs/modules/file_shares.md:24` | Promote | This ticket | CR-010 |
| C-23 | A change that got no answer is counted back while the storage computer may still be doing it | S-6 | A frozen storage computer, a failed save, and a look within 50 ms of its return | The program was told that the save failed | Reading, `door.go` `sweep` | Reject | — | No false success; needs three coincidences |
| C-24 | Within the 50 ms a Mac program can read the old text or a cut one | S-6 | Another computer's save between a look and a read | As AR-016 says | ARCH-REV-008 | Reject | — | Accepted in DEC-834-21 |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each confirmed use case | 1 | Pass | The door's rule traced through `forward`, `take`, `sweep` and a new stream; IMP-46: 0 of 180 edits lost a change, 0 of 40 commits refused, away and frozen as before; Linux keeps nothing (IMP-47) | — |
| Implementation matches approved supplemental artifacts | 1 | Pass | Texts, states, focus and dialogs compared with the UI/UX specification; decisions k and l are recorded | — |
| Data contract followed | 2 | Pass | `known-shares.json`, `share.json`, `connections.json`, the `sharedFiles` wire fields and contract 5 as designed | — |
| Persisted-data transition decision followed | 2 | Pass | New files only; no old shape is read | — |
| Reusable owned structures | 2 | Pass | `peer-request-parsers.ts`, `SentFile`, `ReceivedFile` | — |
| Shared-structure tightness | 2 | Pass | `FileShare` without states; states are asked for when needed | — |
| Data-flow spine preserved | 3 | Pass | Traces above; the bytes never enter the node's main thread | — |
| Off-spine concern clarity | 3 | Pass | Skills and files by reference attach where the design puts them | — |
| Task design health assessment present and preserved | 4 | Pass | Handoff, decisions a to o; none contradicts the design | — |
| Ownership boundary preservation | 4 | Pass | `FileShares` alone decides which share a path is in; `localPath` alone checks containment | — |
| Existing capability reuse | 4 | Pass | Node access gate, `PeerGateway`, connector and relay tunnel reused | — |
| Repeated coordination ownership | 4 | Pass | One wait for a coming share, `FileShares.unavailable` | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | — | — |
| Authoritative Boundary Rule | 4 | Pass | — | — |
| Dependency graph | 5 | Pass | IMP-27: no new reciprocal pair, no group grows; the six listed edges are in the design's graph or recorded | — |
| Visible dependencies | 5 | Pass | CR-005 is resolved: required everywhere; used too early they throw. `composeFileShares` keeps `extensions: … \| null`, which the standalone host passes in words | — |
| Interface clarity | 6 | Pass | `ask`, `open`, `fromOwnNode`: one subject each | — |
| Separation of concerns, file responsibility | 7 | Pass — deviation recorded, reason holds | The extension's server part is one file of 1,359 non-empty lines: decision f, the design, and that repository's convention | — |
| File placement | 7 | Pass | — | — |
| Flat or over-split layout | 7 | Pass | — | — |
| Naming | 8 | Pass | GLOSSARY has the new words; no version number in a name | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios clear and requirement-aligned | 11 | Pass, one test missing | CR-009. The other parts of the door's rule are each held by a test (IMP-39 and my runs) | CR-009 |
| Fixtures reusable, structure coherent | 11 | Pass | `F:internal/nfstest`, the extension's two joined computers | — |
| No stale tests | 11 | Pass | The NFS Guide's specs are gone | — |
| Test plan: tests outside the picked groups | 11 | Pass | None found | — |
| Test plan: folder and name of each new test | 11 | Pass | New folders under `file-shares` | — |
| Test plan: catalog | 11 | Pass | Group `file-shares`; IMP-41 passes on the merge | — |
| API/E2E readiness | 11 | Pass | Handoff lists what is open | — |

## Source File Size And Structure Audit

Non-empty lines. Listed: every changed source file above 400 lines, and every other one with a delta above 220. All others are below both.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S:extensions/services/extension-manager.ts` | 500 | 499 | Pass | 67 | Pass: calls moved to `ExtensionCalls` | Pass | — | — |
| `S:agent-execution/backends/shared/workspace-skill-materializer.ts` | 463 | 498 | Pass, two lines below the limit | 87 | Pass | Pass | — | — |
| `S:remote-collaboration/channel/peer-client.ts` | 497 | 494 | Pass | 33 | Pass | Pass | — | — |
| `S:compositions/build-studio-server.ts` | 473 | 487 | Pass | about 30 | Pass | Pass | — | — |
| `W:components/chat/ChatWorkspaceMenu.vue` | 414 | 439 | Pass | 31 | Pass | Pass | — | — |
| `S:agent-collaboration/execution/communication/root-communication-engine.ts` | 433 | 433 | Pass | 6 | Pass | Pass | — | — |
| `S:standalone-application-host/start-standalone-application-host.ts` | 419 | 425 | Pass | 8 | Pass | Pass | — | — |
| `S:agent-collaboration/execution/task/task-delegation.ts` | 412 | 412 | Pass | 8 | Pass | Pass | — | — |
| `S:remote-collaboration/channel/peer-request-parsers.ts` | 0 | 273 | Pass | Above: moved out of `peer-gateway.ts` (446 → 253) | Pass | Pass | — | — |
| `S:remote-collaboration/channel/carrier-process/carrier-process.ts` | 0 | 271 | Pass | Above: new program | Pass | Pass | — | — |
| `S:agent-execution/backends/shared/shared-workspace-skill-entry.ts` | 0 | 213 | Pass | Above: new owner | Pass | Pass | — | — |
| `S:remote-collaboration/channel/stream-carrier/stream-carrier.ts` | 0 | 208 | Pass | Above: new owner | Pass | Pass | — | — |
| `E:server/index.mjs` | 0 | 1359 | Pass — deviation recorded, reason holds (decision f) | Above: new | Sections by concern | Pass | — | — |
| `E:ui/page.js` | 0 | 496 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/share/operations.go` | 0 | 390 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/share/identity.go` | 0 | 337 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/nfs/again.go` | 0 | 40 | Pass | New owner of the marks | Pass | Pass | — | — |
| `F:internal/door/repeated.go` | 0 | 85 | Pass | New owner of the repeated answers | Pass | Pass | — | — |
| `F:internal/nfstest/client.go` | 0 | 297 | Pass | Above: test client, not in the program | Pass | Pass | — | — |
| `F:internal/door/door.go` | 0 | 302 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/nfs/reading.go`, `share/share.go`, `folder/folder.go`, `cmd/.../main.go` | 0 | 265, 234, 205, 212 | Pass | Above: new | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Contract 5 grows by optional fields, as DESIGN.md rule 9 allows |
| No legacy old-behavior retention in changed scope | Pass | The old NFS tool is removed whole |
| Dead code removed in the touched files and modules | Pass | The `\| null` branches no host reached are gone |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`, one line: CR-010.
- The three limits stand in the file server's `README.md`, the extensions' `README.md` and `file_shares.md`; the door's rule is in the file server's `DESIGN.md`, with AR-015's condition.

## Additional Material Premise Validation

Upstream decisions: unchanged. New or reclassified: None; S-1 to S-5 hold what the findings need.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 10 | — |
| 2 | `Data Contract And Data-Model Tightness` | 10 (carried from CRR-001) | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 (carried from CRR-001) | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 (carried from CRR-001) | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 (carried from CRR-001) | — |
| 7 | `Separation Of Concerns And File Placement` | 10 (carried from CRR-001) | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 (carried from CRR-001) | — |
| 10 | `Cleanup Completeness` | 9.5 | CR-010 |
| 11 | `Tests And API/E2E Readiness` | 9.5 | CR-009 |

Overall: 9.9. Every category is above the pass bar of 9.2.

## Findings

CR-001 to CR-008 are resolved (`code-review-revision-record.md`). Two Low findings are open; neither holds up API/E2E.

### CR-009 — One half of the door's rule has no test

- Severity and category: `Low`, 11 (the code is right)
- Protects: REQ-004, UC-003 and the rule in `F:DESIGN.md`, "A computer never gets an answer from before its own change"; candidate C-21
- Problem: an answer is kept only if no change was without an answer when the question was sent, **and none was sent since**. The second half is `a.changes != r.changes` in `F:internal/door/repeated.go`, `answered`. Without it all tests of `internal/door` still pass. `TestAnAnswerOvertakenByAChangeIsNotRepeated` sends the change first and then the question; the other order is not tested.
- Required action: add `review-evidence/crr-006/question_before_a_change_test.go.txt` (one test, 11 lines) to `repeated_test.go`. It passes as built and fails without the condition (`door-rule.txt`).
- Classification and owner: `Local Fix`; the API/E2E Engineer may add it with its own tests, else the Implementation Engineer
- State: resolved by the file server's `dc633cd` (CRR-007)

### CR-010 — `file_shares.md` says the list of shares is for the owner only

- Severity and category: `Low`, 10
- Problem: `autobyteus-server-ts/docs/modules/file_shares.md:24` calls GraphQL `fileShares` "(owner only)". The design opens it to phones, and `PHONE_QUERIES` now names it. The line was wrong from the start; I missed it in the earlier rounds.
- Required action: "(the owner and his phones)".
- Classification and owner: `Local Fix`, Implementation Engineer, or Delivery Engineer with the documents

## Integration With The Target

Done in `36575baa5d`. Each step CRR-004 listed is taken, and two more places were found and resolved: the test helper `private-network-test-network.ts`, and `phone-owner-boundary.e2e.test.ts`, which needed the file composition's new input. No product source of this ticket was changed by the merge beyond `phone-permissions.ts`.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Pass`

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- What macOS asks with a signed app (N-1) is open. It blocks the release, not this review.
- The Mac results of API-REV-001 are from before SR-010. The handoff's list "To repeat after the build" says what has to run again.
- The built nodes were not joined on two machines with the new extension, program and merge.
- **QR-002 on a Mac:** "500 small files within 5 s" on one network. SR-010 makes this slower: 4.1 s without any delay between the computers and 16 s with 1 ms each way (IMP-46); 3.9 to 4.6 s before it between real nodes in virtual machines (E19). DEC-834-21 accepts the cost, but QR-002 still says 5 s. If API/E2E measures more, that is a question for the Solution Designer.
- AR-016: a Mac program can read a cut text within 50 ms of another computer's save. Accepted.
- The phone's workspace menu was not rendered with a shared folder after the merge.
- The door's rule was tested on a real mount with one storage computer's own edits as "the other computer", not with a third computer.
- C-15: a Linux 7.0 computer can append to a read-only file it has not looked at. Accepted in SR-008.
- I ran the tests of `internal/door` in a scratch copy; for the rest IMP-39 to IMP-47 stand.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.9 `/10`; category 10: 9.5 (CR-010); category 11: 9.5 (CR-009); the others 10
- Failure Origin (when applicable): N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the pass is for the three heads named in Review Scope. Nothing in the product worktrees was changed by this review.
