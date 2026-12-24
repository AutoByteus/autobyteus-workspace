# Code Review Report

`S:` is `autobyteus-server-ts/src/`, `W:` is `autobyteus-web/`, `E:` is `shared-file-system/` in the extensions
repository, `F:` is the file server repository.

## Review Round Meta

- Review Entry Point: `Implementation Review` (round 7); round 6 was an `API/E2E Failure-Origin Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md`
- Investigation Notes Reviewed As Context: `investigation-notes.md` (only the entries the other documents cite)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (index)
- Design Spec Reviewed As Context: `design-spec.md`
- Supplemental Task Artifacts Reviewed As Context: the approved UI/UX specification, `follow-ups.md`
- Relevant Solution Revision IDs: SR-015 (this round); SR-007 to SR-014 before
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-010 (this round); ARCH-REV-005 to ARCH-REV-009 before
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-007
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-011
- Current Review Round: 7
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the change is four files of one repository: how a connection ends, a refused mount, one button, their tests and the README. The file server and AutoByteus did not change. The rest stands from CRR-001 to CRR-009
- Trigger: Implementation Engineer, IR-007: SR-015, for CR-012 to CR-014
- Prior Review Round Reviewed: 6 (CRR-010, Fail, `Design Impact`)
- Latest Authoritative Round: 7
- Delivery re-entry: `release-deployment-report.md`, N1-A and N1-B; `delivery-revision-record.md`, DR-001
- Failure-origin fields: N/A this round; round 6's are in CRR-010

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new network protocol server, a new process and an extension contract version.

## Review Scope

- Changed implementation and behavior reviewed (this round; round 1 covered the whole ticket): extensions `b56bb72..fc0bbf5`. File server `3842a84` and AutoByteus unchanged.
- Files / areas reviewed: the difference whole; `attempt`, `keep`, `takeUp`, `drop`, `release`, `look`, `connect`, `stop`, `start`, `locate` and `stateOf` together in `E:server/index.mjs`; `shareRow` in `E:ui/page.js`; the tests; evidence 19 and IMP-53 to IMP-55. The branch contains `origin/main`.
- I ran nothing again: the recorded runs are on this commit and answer what I would have asked.
- Explicit exclusions: the target's own changes, which their tickets reviewed; generated GraphQL files.

## Use Cases And Behavior Basis

- Approved requirements basis understood: one computer shares one chosen folder; the owner's other nodes use it at the same path, with the contents that were written (REQ-004), errors instead of hangs, and return without a click (REQ-005).
- Design spec's use cases and production paths verified against the implementation: yes, by the handoff's behavior trace, each followed in the code.
- Design review reports confirmed: ARCH-REV-005, ARCH-REV-006, ARCH-REV-008, ARCH-REV-009 and ARCH-REV-010, Pass. ARCH-REV-009's walk did not include "Stop sharing" on the storing computer (CR-011).
- Behavior-basis status: `Confirmed` (AC-013 and AC-014 as SR-015 words them)
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed; N1-B is resolved | `E:ui/page.js` → page bridge → `share` in `E:server/index.mjs` → `F:internal/folder` (`onNetworkDrive`), `share`, `nfs` | — |
| UC-002 | Confirmed | `connect` → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/peer-extension-client.ts` → carrier → `inbound/extension-channel-receiver.ts` → mount | — |
| UC-003 | Confirmed; CR-001, CR-002, CR-004, CR-006 and CR-008 are resolved, and so is AR-014 (an edit on a Mac removed another computer's change) | `S:file-shares/`, `S:workspaces/workspace-manager.ts`; file work in `F:internal/share/operations.go`; `F:internal/nfs/again.go`; on a Mac `E:server/index.mjs` `macMountOptions` and `F:internal/door/repeated.go` | — |
| UC-004 | Confirmed; CR-003 and CR-004 are resolved | states in `E:server/index.mjs`, `S:file-shares/share-unavailable-text.ts` | — |
| UC-005 | Confirmed; CR-012 to CR-014 are resolved, in the signed app still to be shown on this build | `disconnect`, `dismiss` → `drop` → `release` → `location.unmount`, then the record, then the empty folder; `stop(ctx)`; Stop sharing there → `refuse` | — |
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
| S-7 | UC-005, REQ-009, AC-013 | User | The owner of the storing computer | Presses "Stop sharing" while a connected Mac's user has chosen "Don't Allow" | The page's Stop sharing | Explicit Edge, named in AC-013 | the stream ends there → the Mac opens it again after 1 s → `noShare` → `refuse` → `release` → `unmount` | The Mac's folder is gone within 5 s | AC-013 as SR-013 words it; my runs on a real mount | Supported Explicit Edge Scenario | Use |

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
| C-21 | An answer that was asked before this computer's own save and arrives after it would be repeated, if the second half of the door's rule were lost; no test holds that half | S-6, REQ-004 | A program on the Mac looks at a file while another saves, and the two answers overtake each other: AR-015's sequence with the question first | The Mac would take back its own save for 50 ms, and an edit in that time would remove it | `review-evidence/crr-006/` | Promote | This ticket | CR-009, resolved |
| C-22 | `file_shares.md` says only the owner may read the list of shares | Engineering contract: that document is what later changes follow | The next developer who takes `fileShares` off the phone's list to match it | The phone loses its shared folders | `autobyteus-server-ts/docs/modules/file_shares.md:24` | Promote | This ticket | CR-010, resolved |
| C-23 | A change that got no answer is counted back while the storage computer may still be doing it | S-6 | A frozen storage computer, a failed save, and a look within 50 ms of its return | The program was told that the save failed | Reading, `door.go` `sweep` | Reject | — | No false success; needs three coincidences |
| C-24 | Within the 50 ms a Mac program can read the old text or a cut one | S-6 | Another computer's save between a look and a read | As AR-016 says | ARCH-REV-008 | Reject | — | Accepted in DEC-834-21 |
| C-25 | A refused folder is unmounted quickly only while the stream is there. When the storing computer ends it, the disk service waits for the door | S-7 | Two ordinary presses: "Don't Allow" (the highlighted button) on one Mac, "Stop sharing" on the other computer. No coincidence | The folder goes 5.2 s after the press, over AC-013's 5 s | `review-evidence/crr-008/`: 26 of 27 between 5.19 and 5.27 s, one over 15 s | Promote | This ticket | CR-011, resolved by SR-014 |
| C-26 | Disconnect or Turn off while macOS's question is still open: `denied` is not set, so the stream ends first | AC-013 | A user who presses instead of answering. Needs macOS to refuse `umount` before an answer | 5.2 to 5.5 s; Turn off answers at 4.5 s with the folder still mounted (handoff, Known Risks) | Not known: delivery's log has 90 refusals after a reset permission, evidence 18 has 5 of 5 that went through | Reject | — | SR-014 puts it under the same limit as C-25 and asks for no evidence |
| C-27 | After both ways failed, a press of Disconnect has ended the loop, so the row stays "not allowed" also after a later "allow" | UC-005 | Both `umount` and the disk service fail, then the user allows and does not press again | Disconnect still works | Reading | Reject | — | Rejected as \"a second failure nobody has seen\". The same dead end is reached another way: CR-012 |
| C-28 | A Mac disk that a FUSE program mounts without "local" is called a network drive | REQ-001 | A user of such a driver | He is told to choose another folder; nothing is lost | Reading | Reject | — | The design's rule; `disks` already leaves such drives out |
| C-29 | While the administrator step is shown for a connection, its row has the step's Cancel and no Disconnect (decision t) | AC-014 | A user who deletes the shared location and then starts AutoByteus | One press more: the step is asked once at the start, and after Cancel the row says "Connecting…" with Disconnect | Reading: `start`, `locate`, `shareRow` | Reject | — | The row does not say "Connecting…" then, and the way out is there |
| C-30 | Disconnect, Turn off and Turn on within the seconds one unmount takes: `drop` would take the new connection out of `live` | UC-005 | Three contradicting presses within 5 to 15 s on a refused Mac | A mounted folder without a row until the next start | Reading | Reject | — | Contrived |
| C-31 | A late request of an old unmount reaches the disk service after the name was mounted again | UC-005 | Turn off, then at once Turn on, on a refused Mac | The new mount would be taken away | IMP-53, step 9: eight turns, each with one mount and one door at the end | Reject | — | Not seen; the check before the request leaves only a moment |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each confirmed use case | 1 | Pass | Each step after the unmount may fail and the row still goes; both unmounts failing takes the connection up again; a refused mount keeps its state over new streams; the old loop touches nothing once a new one runs. IMP-53: 0 FAIL on real mounts, the refusals stood in | — |
| Implementation matches approved supplemental artifacts | 1 | Pass | Texts, states, focus and dialogs compared with the UI/UX specification; decisions k and l are recorded | — |
| Data contract followed | 2 | Pass | `known-shares.json`, `share.json`, `connections.json`, the `sharedFiles` wire fields and contract 5 as designed | — |
| Persisted-data transition decision followed | 2 | Pass | New files only; no old shape is read | — |
| Reusable owned structures | 2 | Pass | `peer-request-parsers.ts`, `SentFile`, `ReceivedFile` | — |
| Shared-structure tightness | 2 | Pass | `FileShare` without states; states are asked for when needed | — |
| Data-flow spine preserved | 3 | Pass | Traces above; the bytes never enter the node's main thread | — |
| Off-spine concern clarity | 3 | Pass | Skills and files by reference attach where the design puts them | — |
| Task design health assessment present and preserved | 4 | Pass | Handoff, decisions a to t; none contradicts the design | — |
| Ownership boundary preservation | 4 | Pass | `FileShares` alone decides which share a path is in; `localPath` alone checks containment | — |
| Existing capability reuse | 4 | Pass | Node access gate, `PeerGateway`, connector and relay tunnel reused | — |
| Repeated coordination ownership | 4 | Pass | One wait for a coming share, `FileShares.unavailable` | — |
| No unjustified duplication | 4 | Pass | — | — |
| Empty indirection | 4 | Pass | — | — |
| Authoritative Boundary Rule | 4 | Pass | — | — |
| Dependency graph | 5 | Pass | IMP-27: no new reciprocal pair, no group grows; the six listed edges are in the design's graph or recorded | — |
| Visible dependencies | 5 | Pass | CR-005 is resolved: required everywhere; used too early they throw. `composeFileShares` keeps `extensions: … \| null`, which the standalone host passes in words | — |
| Interface clarity | 6 | Pass | `ask`, `open`, `fromOwnNode`: one subject each | — |
| Separation of concerns, file responsibility | 7 | Pass — deviation recorded, reason holds | The extension's server part is one file of 1,424 non-empty lines: decision f, the design, and that repository's convention | — |
| File placement | 7 | Pass | — | — |
| Flat or over-split layout | 7 | Pass | — | — |
| Naming | 8 | Pass | GLOSSARY has the new words; no version number in a name | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios clear and requirement-aligned | 11 | Pass | The stand-in now refuses `rmdir` and the next mount, and the streams end before `stop`, as CRR-010 asked. Fourteen mutations, all caught (IMP-54) | — |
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
| `E:server/index.mjs` | 0 | 1424 | Pass — deviation recorded, reason holds (decision f) | Above: new | Sections by concern | Pass | — | — |
| `E:ui/page.js` | 0 | 499 | Pass, one line below the limit: the next change needs a split | Above: new | Pass | Pass | — | — |
| `F:internal/folder/check.go` | 0 | 225 | Pass | Above: new in this ticket | Pass | Pass | — | — |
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

- Docs impact: none open. `README.md` says what a refusing Mac does, what Remove leaves, and how to undo the setup by hand.

## Additional Material Premise Validation

Upstream decisions: unchanged. New: the design's premise "with the stream there it takes 0.2 s" holds, but AC-013 also covers a case in which the stream is already gone (S-7). SR-014 and SR-015 give the cases without a stream their own limit. SR-015's premises (macOS also refuses the removal and the next mount, and lets go after minutes) were seen in the signed app (evidence 19).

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
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 10. No finding is open.

## Findings

CR-001 to CR-014 are resolved (`code-review-revision-record.md`). Round 7 has no new finding. Round 6's findings are kept below as they were written.

| Finding | Resolved by |
| --- | --- |
| CR-012 | `drop` forgets the connection and its record right after the unmount; a folder that cannot be removed is only logged. If neither way unmounts, the connection is taken up again and keeps its button |
| CR-013 | A mount refused with "Operation not permitted" is `notAllowedHere`, stays so and is tried every 5 s. Disconnect stands beside "Connecting…" for every connection |
| CR-014 | A requirement decision: about 5 s is accepted for Turn off, Update and Remove (DEC-834-27). No code |

**Beyond the design, and right:** an unmount now judges its own mount by the source in the Mac's mount list, not by the folder's name. The source holds the door's random token, so two mounts of one name are never the same. Without it 6 of 8 quick turns off and on left a door program running (`IMP-53-mac-vm-before-fix.log`). That defect came with IR-006; I had not found it.

### Failure origin (round 6)

My own reality check of the failing cases: **passed**. A user presses "Don't Allow", which macOS highlights, and later ends the connection or switches the extension. It needs no coincidence. The tests held or delayed nothing: the signed app, macOS's own window, the page's buttons.

| | F-01 → CR-012 | F-02 → CR-013 | F-03 → CR-014 |
| --- | --- | --- | --- |
| Origin | Design (SR-013), and an earlier review gap in part | Design; the refusal itself is runtime-only | Design (SR-013), and an earlier review gap |
| Owner | Solution Designer | Solution Designer | Solution Designer |

The code does what SR-013 says. SR-013 rests on three premises that do not hold on a real Mac:
1. Once the disk service has taken the folder, Disconnect can finish. (macOS then refuses to remove the empty folder.)
2. The folder can be mounted again afterwards. (macOS refuses that too, for a time.)
3. A refused folder is unmounted while its stream is there. (Turn off, Update and Remove end the stream first.)

### CR-012 — After "Don't Allow", Disconnect and Dismiss fail and leave a row without a button

- Severity and category: `High`, 1. This one hurts: 7 of 7 presses in sessions where macOS had refused the unmount, and a restart does not help.
- Violates: REQ-009, AC-013, AC-014; scenario UC-005
- Production path, `E:server/index.mjs` `drop`: `c.abort.abort()` → `release` succeeds (`umount` refused, disk service takes the folder, stream and door end) → `location.remove` → `rmdir` → `EPERM`. The lines after it, which forget the connection and its record, do not run. The loop has ended through the abort, so nothing tries again. `stateOf` finds no stream and says `connecting`, for which `E:ui/page.js` shows a spinner and no Disconnect.
- Evidence: `R3-E35-disconnect-while-refused.log`: `umount deny file-unmount`, the disk service's `success`, `AutoByteus deny(1) file-write-unlink`, `disconnect failed: EPERM … rmdir`; `R3-E35b-02-second-fresh-refusal-disconnect.png`.
- Could the source review have caught it? In part. That macOS refuses `rmdir` could only be seen on a real Mac with its protection on. That any failure after `release` ends in a spinner without a button can be read in `drop`. I looked at a failed unmount only (C-27) and rejected it.
- Required action: a decision on what Disconnect does when only the empty, locked folder cannot be removed, who removes it later, and what the next Connect does with it. Whatever fails, the row must keep a button that works.

### CR-013 — When macOS refuses the mount, the page says the other computer cannot be reached

- Severity and category: `High` by the rule (a wrong state on a supported path), 1. The harm is smaller: it corrected itself after 37 and 40 s in the two Turn off → on runs. After a kill it had not after 30 s, when Disconnect was pressed; after a failed Disconnect it was still refused at 185 s.
- Violates: AC-014; UC-004's promise to name what is missing
- Production path: Turn on, or a start after a kill → `attempt` → `location.mount` → `mount_nfs` refused by macOS (`deny(1) file-mount`) → `keep` catches it and sets `unreachable` → "Not reachable … until office is back".
- Evidence: `R3-mac-denied-episodes.log` (23, 17, 30 and 33 refused mounts), `R3-E36b-04-page-after-on.png`; the storage computer was up.
- Could the source review have caught it? The refusal: no. The wrong words: yes. `keep` gives every local failure the state `unreachable`, and the design's states have none for "this computer could not mount it". No earlier round, mine included, named that.
- Required action: a decision on what the page says while macOS refuses the mount. "Not allowed by macOS" exists and is true here.

### CR-014 — Turn off and Remove take 5.1 to 5.3 s after "Don't Allow"

- Severity and category: `High` by the rule (AC-013 says 5 s), 1. The harm is as small as CR-011's: 0.1 to 0.3 s, no file at risk. DEC-834-26 does not cover it, because the storage computer is up.
- Production path: Off, Update, Remove or Install again → `ExtensionManager.unload` → `tellStopping` → `endExtensionStreams` (`S:compositions/build-studio-server.ts:317`) → only then the extension's `stop` → `release`. The stream is gone before `release` runs, so its new order has nothing to work with, and the door holds the disk service's call for 5 s.
- Evidence: `R3-E36-turn-off-from-refused.log` and `R3-E37-remove-from-refused.log`: queued, then success 5.17 and 5.04 s later. Disconnect in the same state, where the extension ends the stream itself, takes about 0.1 s. The cause is read from the code and fits those times; nobody instrumented it.
- Could the source review have caught it? **Yes; this is my gap.** The line is this ticket's own (`d1e348f7ce`), and `design-spec.md` itself says that Off ends the stream. IMP-50 called the extension's `stop` directly, without the node, and I took its 0.13 s for Turn off as proof.
- Required action: the Solution Designer's choice, as with CR-011: another order for a refused folder, a door that stops holding when its connection is given up, or DEC-834-26's limit for this case too.

### For the tests, whatever is decided

The extension's stand-in for macOS passes all three. It should refuse `rmdir` and the next mount after the disk service took a folder, and end the streams before `stop`, as the node does. API/E2E proposes the same.

### One limit of the evidence: quitting while macOS refuses the unmount

E38's quit (under 0.8 s) is counted as passed. In that session macOS let `umount` through: `R3-mac-every-unmount.log`, 20:05:37, has no refusal. So nobody has seen a quit in which macOS refused it. By the code it should be fast, because a quit stops the extensions before the streams (`closeProcessResources`). It belongs in the next run.

### CR-011 — "Stop sharing" leaves the folder on a refused Mac for longer than AC-013 allows

- Severity and category: `High` by the rule (an approved criterion fails on a supported path), 1. The harm itself is small: the folder stays about 0.2 s too long, and no file is at risk.
- Violates: REQ-009, AC-013, "Stop sharing, …; the same on a Mac whose user chose "Don't Allow" … Within 5 s the folder is gone"; scenario S-7, candidate C-25
- Production path: Stop sharing on the storing computer → the stream ends → the Mac opens it again after 1 s → `noShare` → `release` → `umount` refused → `diskutil unmount force`. The disk service asks the file client something, and the door holds that call until 5 s after the stream was lost (`holdFor`, `F:internal/door/door.go`).
- Evidence, real mount, refusal stood in (`review-evidence/crr-008/stop-sharing-while-refused.log`):

| Case | The folder is gone after |
| --- | --- |
| Stop sharing, access allowed (4 runs) | 1.05 to 1.09 s |
| Stop sharing, access refused (27 runs) | 5.19 to 5.27 s in 26; more than 15 s in one |
| Disconnect, refused, the storing computer lost 0, 0.5 and 2 s before | 5.2, 4.7 and 3.2 s |

  - The run over 15 s was the first refusal of the first run. It did not come again in 23 rounds, three of them first refusals after a fresh start. I do not know its cause.
  - The handoff's "1.3 s with the storing computer away" was measured 4 s after the loss, so it is the rest of the same 5 s.
- Why no earlier check caught it: SR-013's order (unmount before the stream ends) needs a stream, and here the other computer has ended it. ARCH-REV-009's walk covers Disconnect, Turn off, Remove, quit and a killed node, not Stop sharing. IMP-50 did not time it.
- Required action, the Solution Designer's decision:
  - **Within 5 s.** One way that evidence 18 supports: a door whose connection is being given up stops holding calls and answers them with an error at once. Six seconds after a loss, when the door does that by itself, the disk service took 0.20 s. This would also cover C-26 and Disconnect right after a loss, and might replace the special order for `denied`. I have not built or measured it.
  - **Or** AC-013 gets another limit for this case, as a requirement decision.
  - Either way a test, and one timed run on a real mount.
- Classification and owner: `Design Impact`, Solution Designer. The code does what SR-013 says.
- State: **resolved by SR-014** (`9f66a15899`, DEC-834-26), a requirement decision of the Solution Designer. AC-013 now allows about 5 s, normally within 10 s, on a Mac that macOS refuses when the connection has just ended. 26 of my 27 runs meet it. The run over 15 s does not; the decision names it and asks for nothing more. The code is unchanged.

## Integration With The Target

The two extension targets are contained in their branches. `origin/personal` is 85 commits ahead of the AutoByteus branch (fetched 2026-12-24) and conflicts in one file, `docs/design-cases.md`: both sides added a Case 68. Delivery keeps both and gives this ticket's case the next free number. No other file was changed on both sides.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Pass`

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- Not proven: this build in the signed app with macOS's protection on. Evidence 19 used a prototype with the same rules, without the take up, the check of the mount's source and Remove.
- Remove after "Don't Allow" ran in the signed app on IR-006 (E37), not since.
- When both ways to unmount fail was seen only with stand-ins.
- A mount that macOS holds back for 30 s without an answer is ended by the part and says `unreachable`, or "It didn't work" at a first Connect. Delivery's log has it once ("mounting failed (null)", after a reset permission). In E35 and E42 the mount went through at once and only the look waited.
- About 15 s when another program does not answer macOS's disk service (DEC-834-27).
- Not tried: a real external disk's question (accepted in DEC-834-25); a real NAS.
- Accepted earlier: AR-016 (a cut text within 50 ms), C-15 (an append on Linux 7.0).

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 `/10`; no category below 10
- Failure Origin (when applicable): N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the pass is for extensions `fc0bbf5` with file server `3842a84`. Nothing in the product worktrees was changed by this review.
