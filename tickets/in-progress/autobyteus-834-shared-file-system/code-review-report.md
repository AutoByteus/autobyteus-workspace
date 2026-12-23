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
- Relevant Solution Revision IDs: SR-007; SR-008 (in architecture review, not built yet)
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-005
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-002 (after IR-001)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-003 (a correction of CRR-002; no new code was reviewed)
- Current Review Round: 2
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the change since round 1 is bounded to the five findings: 11 product files in AutoByteus, 3 in the file server, a README in the extensions. Each changed file was read with its callers; the rest stands from CRR-001
- Trigger: Implementation Engineer, IR-002, CR-001 to CR-005
- Prior Review Round Reviewed: 1 (CRR-001, Fail)
- Latest Authoritative Round: 2
- Failure-origin and delivery re-entry fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new network protocol server, a new process and an extension contract version.

## Review Scope

- Changed implementation and behavior reviewed (this round; round 1 covered the whole ticket):
  - AutoByteus `941c742a3f..070691b156` (last code `6f62379da8`)
  - extensions `8a03ffb..79820d8` (README only)
  - file server `fa59c1b..917c3e1`
- Files / areas reviewed: every product file changed since round 1, its tests, and the evidence IMP-20 to IMP-27. Round 1: every changed product file in the three repositories; the documentation; the file server's workflows and its signing script (skimmed); the tests of the channel, the extension, the file shares, the workspace manager and the file server (the others by their case names).
- Explicit exclusions:
  - the uncommitted change to `docs/design-cases.md` in the AutoByteus worktree, which is not this ticket's;
  - generated GraphQL files;
  - macOS end to end, which the handoff names as open.

## Use Cases And Behavior Basis

- Approved requirements basis understood: one computer shares one chosen folder; the owner's other nodes use it at the same path, with the contents that were written (REQ-004), errors instead of hangs, and return without a click (REQ-005).
- Design spec's use cases and production paths verified against the implementation: yes, by the handoff's behavior trace, each followed in the code.
- Design review report and round confirmed: ARCH-REV-005, Pass.
- Behavior-basis status: `Confirmed`. The approved behavior is clear; the code breaks it in the places CR-006 and CR-008 name.
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `E:ui/page.js` → page bridge → `share` in `E:server/index.mjs` → `F:internal/folder`, `share`, `nfs` | — |
| UC-002 | Confirmed | `connect` → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/peer-extension-client.ts` → carrier → `inbound/extension-channel-receiver.ts` → mount | — |
| UC-003 | Confirmed; the code breaks it in two cases (CR-006, CR-008). CR-001, CR-002 and CR-004 are resolved | `S:file-shares/`, `S:workspaces/workspace-manager.ts`; file work in `F:internal/share/operations.go` | — |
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

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A create with size 0 on an existing file is not applied | S-1 | Every program on a current Linux that saves over a file it has not looked at. No coincidence | The old end of the file stays after the new text | `cr-001-truncate.log` | Promote | This ticket | CR-001, resolved |
| C-2 | Removing one name of a file ends its flush | S-2 | Git, for every object. One event, which the requirements name | After a power cut an object written long before can be empty | `cr-002-link-unlink_test.go.txt`; git's source | Promote | This ticket | CR-002, resolved |
| C-3 | A 401 ends a connection for good | S-3 | The storage node restarts and the other computer retries every second. One condition: its clock is behind by more than the start takes (seconds), or five minutes off | Unmounted, "stopped sharing", never tried again | Reading; `extension-channel.test.ts` fixes 401 → `notOwnNode` | Promote | This ticket | CR-003, resolved |
| C-4 | The folder is looked at before the share check | S-4 | The owner, with the first agent in that share. No coincidence beyond AC-022's own | He reads "No folder exists at the workspace path" or a raw I/O error | `cr-004-first-start.log` | Promote | This ticket | CR-004, resolved |
| C-5 | Collaborators decided by their absence | DESIGN.md, "A second instance of a service told apart by what it was not given"; Principle 13 | Engineering contract: the next developer who adds a runtime | Shared workspaces silently break for that runtime | Lines in CR-005 | Promote | This ticket | CR-005, resolved |
| C-12 | A create that names a size also sets it on a file the owner made read-only | S-5 | An agent or script saves over a file somebody protected; that is what the protection is for. One condition: this computer has not looked at the file. No other coincidence | The protected text is gone and the program is told that all went well | `review-evidence/crr-002/cr-006-readonly.log` | Promote | This ticket | CR-006 |
| C-13 | "A create never empties a file that is there" is no longer true | Engineering contract: `DESIGN.md` is what later changes follow | The next developer who reads the rule and takes the size out again | The rule contradicts the code and REQ-004 | `F:DESIGN.md:24`, `design-spec.md:842` | Promote | This ticket | CR-007 |
| C-14 | An older Linux client, and macOS for about 3 s, name no size when the name was looked up and not found just before | S-1 | Agent A looks for a file, agent B on another computer makes it, A saves its own: several agents in one folder, which is what the feature is for. On Linux 6.8 the time between does not matter | The file holds a mix of both texts and nobody is told | IMP-20; `evidence/14-look-again-before-a-create.txt` | Promote | This ticket | CR-008. CRR-002 rejected it because "the server cannot know it". I had not tested that, and it is wrong |
| C-15 | An append to a read-only file this computer has not looked at goes through on Linux 7.0 | S-5 | As C-12, with an append | One text is added | By reading: such a create names no size, and looks like a permitted opening for reading | Reject | — | The server cannot tell it apart; a residual risk |
| C-16 | Two calls remove both names of one file at the same moment, and it stays open for a while | S-2 | Nobody does this | — | Reading | Reject | — | Contrived |
| C-6 | A 404 from something else at the node's address ends the connection | S-3 | Another web server at the same address and port | — | Reading | Reject | — | Not a real sequence |
| C-7 | A carrier stream stuck for 6 s by back-pressure is ended | S-1 | A very slow storage disk with a full window | It reconnects by itself | Reading | Reject | — | Speculative; a residual risk |
| C-8 | Another account on the computer guesses the request numbers at the door | REQ-002 | An attacker with a local account; 2³² guesses within seconds | — | Reading | Reject | — | Not practical |
| C-9 | `Find` reads the device number without the lock | S-1 | — | None: the value does not change while it is read | Reading | Reject | — | No consequence |
| C-10 | Two small maps in the extension only grow | S-3 | — | A few bytes per connection | Reading | Reject | — | No consequence |
| C-11 | The check for a run's folder is reached by every runtime separately | S-4 | — | Every runtime goes through it | Reading | Reject | — | No defect |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each confirmed use case | 1 | Fail | CR-006, CR-008. The fixes of CR-001 to CR-004 were traced and hold | As the findings say |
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
| Test scenarios clear and requirement-aligned | 11 | Pass | The tests CRR-001 named now prove the right behavior; CR-006 needs one more | With CR-006 |
| Fixtures reusable, structure coherent | 11 | Pass | `F:internal/nfstest`, the extension's two joined computers | — |
| No stale tests | 11 | Pass | The NFS Guide's specs are gone | — |
| Test plan: tests outside the picked groups | 11 | Pass | None found | — |
| Test plan: folder and name of each new test | 11 | Pass | New folders under `file-shares` | — |
| Test plan: catalog | 11 | Pass | New group `file-shares`; IMP-27: OK (3721 files, 66 groups) | — |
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
| `F:internal/share/operations.go` | 0 | 379 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/share/identity.go` | 0 | 333 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/nfstest/client.go` | 0 | 297 | Pass | Above: test client, not in the program | Pass | Pass | — | — |
| `F:internal/door/door.go` | 0 | 292 | Pass | Above: new | Pass | Pass | — | — |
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

- Docs impact: `Yes`
- Why: `F:DESIGN.md:24` (CR-007). `file_shares.md` ("asks before it touches the workspace's folder") is true now, and `extensions.md` says what a 401 means.
- Files or areas likely affected: `F:DESIGN.md`, `design-spec.md`

## Additional Material Premise Validation

Upstream decisions: unchanged. New or reclassified: None; S-1 to S-5 hold what the findings need.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-006, CR-008 |
| 2 | `Data Contract And Data-Model Tightness` | 10 (carried from CRR-001) | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 (carried from CRR-001) | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 (carried from CRR-001) | — |
| 5 | `Dependency Graph And Direction` | 10 | — |
| 6 | `API / Interface / Query / Command Clarity` | 10 (carried from CRR-001) | — |
| 7 | `Separation Of Concerns And File Placement` | 10 (carried from CRR-001) | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 (carried from CRR-001) | — |
| 10 | `Cleanup Completeness` | 9.5 | CR-007 |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.7. Category 1 is below the pass bar of 9.2.

## Findings

CR-001 to CR-005 are resolved; the evidence is in `code-review-revision-record.md`, CRR-002.

### CR-006 — On a current Linux computer, a save over a read-only file goes through

- Severity and category: `High`, 1 (the user's file is overwritten)
- Protects: UC-003, REQ-004, AC-008 ("the same results and contents as on a local disk"), and the file server's rule "The user's files come first"; candidate C-12
- Problem: `F:internal/share/operations.go`, `Create`, the branch for a file that is there. It calls `SetAttributes`, which opens the file through `use(…, write)`. That lifts a read-only mode for the moment of opening, which is right for a file a program still has open (git), but not here. The Linux 7.0 client does not check the permission itself after such a create. So nobody does.
- Evidence: a real mount, kernel 7.0.0-44, `review-evidence/crr-002/cr-006-readonly.sh` and `.log`, with a file of mode 444:

  | Where | Not looked at | Looked at before |
  | --- | --- | --- |
  | Local disk | Permission denied, text kept | Permission denied, text kept |
  | Our server | **no error, text replaced** | Permission denied, text kept |
  | Linux's own server | no error, text replaced | Permission denied, text kept |

  A shell `>` and Node's `writeFileSync` gave the same.
- When it began: before CR-001's fix the same save also went through and damaged the file (by reading: the write lifts the mode too). I missed it in round 1; the fix did not cause it.
- Why it is a finding although Linux's own server does the same: here the server can know. A client names a size in a create only when a program opens the file to empty it, and that always needs the right to write. The case the handoff reports is a finding of its own (CR-008).
- Required action: in that branch, when a size is named and the owner may not write the file (mode without `0200`), answer "permission denied" (`EACCES`) and change nothing. Add a Go test, and the case to `probes/fix-crr-001/saves.sh`.
- Tried by me in a scratch copy, three lines: all read-only cases then matched the local disk, `saves.sh` gave `failed: 0`, `git-flush.sh` 202 of 202 (`cr-006-readonly-with-refusal.log`). The Go tests passed there too, apart from `TestAnOrdinaryFolderMayBeShared`, which only fails because the copy is under `/tmp`.
- Classification and owner: `Local Fix`, Implementation Engineer

### CR-007 — The design rule on creates contradicts the code

- Severity and category: `Low`, 10
- Problem: `F:DESIGN.md` and `design-spec.md` said "A create never empties a file that is there"; REQ-004 and AC-009 need the opposite for a create of size 0.
- State: reworded by the Solution Designer in both files (SR-008), not committed yet. It is closed when the committed text is checked in the next round.

### CR-008 — A save can mix two agents' texts in one file

- Severity and category: `High`, 1 (the user's file is damaged, and nobody is told)
- Protects: UC-003, REQ-004, AC-009 ("No text of another is lost"); candidate C-14
- Problem: a computer looks for a name and finds nothing, another computer makes the file, and the first saves a shorter text over it. The client then sends a create without a size. `Share.Create` gives it the file as it is, and the end of the other text stays. Linux 6.8 does this at any time later, macOS within about 3 s.
- Evidence: IMP-20 (`failed: 2` on 6.8, `LIMIT` on macOS); `evidence/14-look-again-before-a-create.txt`, the Solution Designer's runs. I did not repeat them.
- Correction: CRR-002 accepted this as a limit. That was wrong. The prototype in `probes/look-again/` answers such a create once with an error that makes the client look again, and passed all save cases on Linux 7.0, Linux 6.8 and macOS 26.
- Required action: build SR-008 after its architecture review, and remove the limit from both READMEs and from the handoff's Known Risks. The checks are the save cases of AC-009 on Linux 6.8, Linux 7.0 and macOS.
- Classification and owner: `Design Impact`, Solution Designer (SR-008); then built by the Implementation Engineer

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix` for CR-006. `Design Impact` for CR-008, answered by SR-008. CR-007 is reworded.

## Recommended Recipient

- `/implementation_engineer` for CR-006 (rule: source review identifies an implementation-owned Local Fix). It returns for source review before API/E2E.
- CR-008 is with `/architecture_reviewer` as SR-008. **The source does not go to API/E2E before SR-008 is built and reviewed.**

## Residual Risks

- macOS was never run end to end, and what macOS asks with a signed app (N-1) is open. It blocks the release, not this review.
- The real network program's relay (N-8) was shown through a stand-in only.
- AC-022 with real agents on the page, and UC-007 between two real nodes, are still to be run in API/E2E.
- The joined two-VM run (IMP-16) was not repeated on the fixed server and file program. API/E2E runs that path.
- CR-003 is shown by unit tests only. A real restart of the storage computer with a clock some seconds apart is worth one run in API/E2E.
- `codex-thread-bootstrapper.integration.test.ts` was changed and is live-gated: IMP-24 skipped its 4 tests, so they have not run since.
- C-15: an append to a read-only file that a Linux 7.0 computer has not looked at should go through (by reading). The server cannot tell it from a permitted opening for reading. SR-008 should not change this on 7.0, which sends the create again without looking (by reading). To be named in the READMEs.
- AC-008 and AC-009 should run on both the 6.8 and the newer Ubuntu 24.04 kernel, with files the client has not looked at.
- A very slow storage disk could hold a stream longer than the 6 s limit; it would reconnect by itself. Not seen.
- I did not rerun the suites, the typechecks, the module check or the secret scan; IMP-20 to IMP-27 stand.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.7 `/10`; category 1: 7 (CR-006, CR-008); category 10: 9.5 (CR-007)
- Failure Origin (when applicable): N/A
- Recommended Recipient: `/implementation_engineer` (CR-006); CR-008 is with the Solution Designer and `/architecture_reviewer` (SR-008)
- Notes: nothing in the product worktrees was changed by this review.
