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
- Relevant Solution Revision IDs: SR-007, SR-008
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-005, ARCH-REV-006
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-003 (CR-006) and IR-004 (CR-008)
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-004
- Current Review Round: 3
- Review Scope: `Targeted Delta Review`
- Review Scope Evidence (round >1): the change since round 2 is bounded: creates in the file server, one field (`system`) in the extension's opening, no product file in AutoByteus. Each changed file was read whole with its callers; the rest stands from CRR-001 and CRR-002
- Trigger: Implementation Engineer, IR-003 and IR-004, CR-006 and CR-008
- Prior Review Round Reviewed: 2 (CRR-002, corrected by CRR-003, Fail)
- Latest Authoritative Round: 3
- Failure-origin and delivery re-entry fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new network protocol server, a new process and an extension contract version.

## Review Scope

- Changed implementation and behavior reviewed (this round; round 1 covered the whole ticket):
  - file server `917c3e1..d2b23db` (last product code `ff25524`)
  - extensions `79820d8..28cffb6`
  - AutoByteus `070691b156..7d07dfc871`: ticket files and `docs/design-cases.md` only; the last product code is still `6f62379da8`
- Files / areas reviewed: every file changed since round 2, its tests, and the evidence IMP-28 to IMP-38. A trial merge with `origin/personal` (`9e4924fa17`), without a commit.
- Explicit exclusions: generated GraphQL files; macOS end to end, which the handoff names as open.

## Use Cases And Behavior Basis

- Approved requirements basis understood: one computer shares one chosen folder; the owner's other nodes use it at the same path, with the contents that were written (REQ-004), errors instead of hangs, and return without a click (REQ-005).
- Design spec's use cases and production paths verified against the implementation: yes, by the handoff's behavior trace, each followed in the code.
- Design review reports confirmed: ARCH-REV-005 and ARCH-REV-006, Pass.
- Behavior-basis status: `Confirmed`
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `E:ui/page.js` → page bridge → `share` in `E:server/index.mjs` → `F:internal/folder`, `share`, `nfs` | — |
| UC-002 | Confirmed | `connect` → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/peer-extension-client.ts` → carrier → `inbound/extension-channel-receiver.ts` → mount | — |
| UC-003 | Confirmed; CR-001, CR-002, CR-004, CR-006 and CR-008 are resolved | `S:file-shares/`, `S:workspaces/workspace-manager.ts`; file work in `F:internal/share/operations.go`; a create that must look again in `F:internal/nfs/again.go` | — |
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
| C-20 | After the merge a phone may not call `fileShares`: autobyteus-782 closed every operation that its phone list does not name | UC-003, `design-spec.md:738` ("phones included") | Every phone, once both tickets are on `personal` | The phone's workspace menu shows no shared folder, without an error | Trial merge; `S:api/security/phone-permissions.ts` on `personal`; `W:stores/fileSharesStore.ts` | Hold | Integration | Not a defect of this source: the list came to the target later. An incoming test stops the merge without it. See Integration With The Target |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each confirmed use case | 1 | Pass | CR-006 and CR-008 are fixed; traced from `F:internal/nfs/changing.go` to `Share.Create`, and shown on Linux 7.0, Linux 6.8 and macOS (IMP-33 to IMP-35) | — |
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
| Test scenarios clear and requirement-aligned | 11 | Pass | I took each fix out in a copy: `TestACreateThatNamesASizeIsRefusedForAReadOnlyFile` fails without the refusal, four tests fail without "look again" | — |
| Fixtures reusable, structure coherent | 11 | Pass | `F:internal/nfstest`, the extension's two joined computers | — |
| No stale tests | 11 | Pass | The NFS Guide's specs are gone | — |
| Test plan: tests outside the picked groups | 11 | Pass | None found | — |
| Test plan: folder and name of each new test | 11 | Pass | New folders under `file-shares` | — |
| Test plan: catalog | 11 | Pass | Group `file-shares`; no test file was added in AutoByteus since IMP-27 | — |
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

- Docs impact: `No` for this source. `F:DESIGN.md`, `F:README.md`, `F:TESTING.md`, the extension's README and `design-spec.md` say what the code does.
- The merge changes two shared documents; see Integration With The Target.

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
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 10.

## Findings

None open. CR-001 to CR-008 are resolved; the evidence is in `code-review-revision-record.md`, CRR-002 and CRR-004.

## Integration With The Target

`origin/personal` (`9e4924fa17`) is 90 commits ahead of this branch and conflicts with it. The handoff's "`git merge-tree` shows no conflict" was true for an older target. The cause is autobyteus-782 (what a phone may call). No product source conflicts. This is not a finding against this source, but the merge needs these steps:

| Where | What the merge must do |
| --- | --- |
| `S:api/security/phone-permissions.ts` (merges without a conflict) | Add `fileShares` to `PHONE_QUERIES`. Without it a phone gets an empty list. The incoming `phone-permissions-match-phone-page.test.ts` should fail without it, because `GetFileShares` is among the demo's operations (by reading) |
| `autobyteus-server-ts/docs/design/node_access_model.md` | Both tickets took NAS-94 to NAS-96, autobyteus-782 up to NAS-98. Give this ticket's three the next free numbers, also in `node-access-model.e2e.test.ts` and `extension-channel.test.ts`. Those two do not conflict, so nothing points them out |
| `docs/design-cases.md` | Both have a Case 63. Give this ticket's Cases 63 and 64 the next free numbers |
| `search-content-http.e2e.test.ts` | Keep both: `registerTestOwnerAccess(app)` and `fileShares` |
| `peer-node-offer-resolver.test.ts` | Take the target's side: the context argument is gone |

The two new routes under `/rest/remote/` need nothing: the merged table still opens them to peers only.

## Follow-ups

- Follow-ups this review added: None

## Classification

`Pass`

## Recommended Recipient

`/api_e2e_engineer`

## Residual Risks

- What macOS asks with a signed app (N-1) is open and macOS was never run end to end. It blocks the release, not this review.
- The real network program's relay (N-8) was shown through a stand-in only.
- AC-022 with real agents on the page, and UC-007 between two real nodes, are still to be run in API/E2E.
- SR-008 was run with one mounted computer at a time. Two or three computers saving in one folder, each with what it remembers, is ARCH-REV-006's open point.
- CR-003 is shown by unit tests only. A real restart of the storage computer with a clock some seconds apart is worth one run.
- `codex-thread-bootstrapper.integration.test.ts` was changed, and its 4 live tests were skipped (typechecked only).
- In IMP-35, `agent-shapes.sh` shows one FAIL on macOS, "read-only, saved over (look, 0 s)". The script's own `chmod` failed there because macOS still thought the name absent. `saves.sh` runs the same case with the mode set on the storage disk, and it passes.
- C-15: a Linux 7.0 computer can append to a read-only file it has not looked at. Accepted in SR-008.
- AC-008 and AC-009 should run on both the 6.8 and the newer Ubuntu 24.04 kernel, with files the client has not looked at.
- A very slow storage disk could hold a stream longer than the 6 s limit; it would reconnect by itself. Not seen.
- Not repeated after IR-004: the N-4 suite, IMP-16's 30 stop cycles, and the AutoByteus server suites, whose code did not change. I ran the Go tests of `internal/nfs`, `internal/share` and `cmd` at `d2b23db`; for the rest IMP-20 to IMP-38 stand.

## Latest Authoritative Result

- Review Decision: `Pass`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 10 `/10`; every category 10
- Failure Origin (when applicable): N/A
- Recommended Recipient: `/api_e2e_engineer`
- Notes: the pass is for the three heads named in Review Scope, not for the merge with `personal`. Nothing in the product worktrees was changed by this review.
