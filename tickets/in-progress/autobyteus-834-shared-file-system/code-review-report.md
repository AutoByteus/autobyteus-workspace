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
- Relevant Solution Revision IDs: SR-007
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-005
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md`
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: CRR-001
- Current Review Round: 1
- Review Scope: `Full Review`
- Review Scope Evidence (round >1): N/A
- Trigger: Implementation Engineer, IR-001 ready for source review
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin and delivery re-entry fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: none. Three repositories, a new network protocol server, a new process and an extension contract version.

## Review Scope

- Changed implementation and behavior reviewed:
  - AutoByteus `0b243f0d3e..941c742a3f` (last product commit `dfbd5f6a19`)
  - extensions `16d283b..8a03ffb`
  - file server `6fe01d6..fa59c1b`
- Files / areas reviewed: every changed product file in the three repositories; the documentation; the file server's workflows and its signing script (skimmed); the tests of the channel, the extension, the file shares, the workspace manager and the file server (the others by their case names).
- Explicit exclusions:
  - the uncommitted change to `docs/design-cases.md` in the AutoByteus worktree, which is not this ticket's;
  - generated GraphQL files;
  - macOS end to end, which the handoff names as open.

## Use Cases And Behavior Basis

- Approved requirements basis understood: one computer shares one chosen folder; the owner's other nodes use it at the same path, with the contents that were written (REQ-004), errors instead of hangs, and return without a click (REQ-005).
- Design spec's use cases and production paths verified against the implementation: yes, by the handoff's behavior trace, each followed in the code.
- Design review report and round confirmed: ARCH-REV-005, Pass.
- Behavior-basis status: `Confirmed`. The approved behavior is clear; the code breaks it in the places the findings name.
- Changed or newly discovered behavior, if any: none
- Remaining material ambiguity, if any: none

| UC ID | Current Status | Current Implementation Path And Lifecycle Evidence | Contradicting Or Newly Discovered Supported Behavior Evidence |
| --- | --- | --- | --- |
| UC-001 | Confirmed | `E:ui/page.js` → page bridge → `share` in `E:server/index.mjs` → `F:internal/folder`, `share`, `nfs` | — |
| UC-002 | Confirmed | `connect` → `door` → `ctx.ownNodes.open` → `S:remote-collaboration/channel/peer-extension-client.ts` → carrier → `inbound/extension-channel-receiver.ts` → mount | — |
| UC-003 | Confirmed; the code breaks it (CR-001, CR-002, CR-004) | `S:file-shares/`, `S:workspaces/workspace-manager.ts`; file work in `F:internal/share/operations.go` | — |
| UC-004 | Confirmed; the code breaks it (CR-003, CR-004) | states in `E:server/index.mjs`, `S:file-shares/share-unavailable-text.ts` | — |
| UC-005 | Confirmed | `stopSharing`, `disconnect`, `stop(ctx)`, `W:ExtensionDialogs.vue` | — |
| UC-006 | Confirmed; the code breaks it when the clocks differ (CR-003) | `start(ctx)`, `S:restart-resume/runs-back-after-restart.ts` | — |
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

### Candidate Finding And Mechanism Gate

| Candidate ID | Observation Or Mechanism | Scenario / Contract ID | Reality Check: Who Does This Whole Sequence, And Why; Coincidences It Needs | Forward Path / Lifecycle / Consequence | Evidence | Disposition | Scope, if promoted | Reason / Proportionate Response |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| C-1 | A create with size 0 on an existing file is not applied | S-1 | Every program on a current Linux that saves over a file it has not looked at. No coincidence | The old end of the file stays after the new text | `cr-001-truncate.log` | Promote | This ticket | CR-001 |
| C-2 | Removing one name of a file ends its flush | S-2 | Git, for every object. One event, which the requirements name | After a power cut an object written long before can be empty | `cr-002-link-unlink_test.go.txt`; git's source | Promote | This ticket | CR-002 |
| C-3 | A 401 ends a connection for good | S-3 | The storage node restarts and the other computer retries every second. One condition: its clock is behind by more than the start takes (seconds), or five minutes off | Unmounted, "stopped sharing", never tried again | Reading; `extension-channel.test.ts` fixes 401 → `notOwnNode` | Promote | This ticket | CR-003 |
| C-4 | The folder is looked at before the share check | S-4 | The owner, with the first agent in that share. No coincidence beyond AC-022's own | He reads "No folder exists at the workspace path" or a raw I/O error | `cr-004-first-start.log` | Promote | This ticket | CR-004 |
| C-5 | Collaborators decided by their absence | DESIGN.md, "A second instance of a service told apart by what it was not given"; Principle 13 | Engineering contract: the next developer who adds a runtime | Shared workspaces silently break for that runtime | Lines in CR-005 | Promote | This ticket | CR-005 |
| C-6 | A 404 from something else at the node's address ends the connection | S-3 | Another web server at the same address and port | — | Reading | Reject | — | Not a real sequence |
| C-7 | A carrier stream stuck for 6 s by back-pressure is ended | S-1 | A very slow storage disk with a full window | It reconnects by itself | Reading | Reject | — | Speculative; a residual risk |
| C-8 | Another account on the computer guesses the request numbers at the door | REQ-002 | An attacker with a local account; 2³² guesses within seconds | — | Reading | Reject | — | Not practical |
| C-9 | `Find` reads the device number without the lock | S-1 | — | None: the value does not change while it is read | Reading | Reject | — | No consequence |
| C-10 | Two small maps in the extension only grow | S-3 | — | A few bytes per connection | Reading | Reject | — | No consequence |
| C-11 | The check for a run's folder is reached by every runtime separately | S-4 | — | Every runtime goes through it | Reading | Reject | — | No defect |

## Structural / Design Checks

| Check | Category | Result | Evidence | Required Action |
| --- | --- | --- | --- | --- |
| Runtime correctness of each confirmed use case | 1 | Fail | CR-001, CR-002, CR-003, CR-004 | As the findings say |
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
| Dependency graph | 5 | Pass | IMP-17: no new reciprocal pair, no group grows; the six listed edges are in the design's graph or recorded | — |
| Visible dependencies | 5 | Fail | CR-005 | Make them required |
| Interface clarity | 6 | Pass | `ask`, `open`, `fromOwnNode`: one subject each | — |
| Separation of concerns, file responsibility | 7 | Pass — deviation recorded, reason holds | The extension's server part is one file of 1,359 non-empty lines: decision f, the design, and that repository's convention | — |
| File placement | 7 | Pass | — | — |
| Flat or over-split layout | 7 | Pass | — | — |
| Naming | 8 | Pass | GLOSSARY has the new words; no version number in a name | — |
| Patch-on-patch complexity | 9 | Pass | — | — |
| Test scenarios clear and requirement-aligned | 11 | Pass, except the tests named in the findings | Two tests fix wrong behavior (CR-001, CR-003) and one skips the first start (CR-004); they change with those fixes | With the fixes |
| Fixtures reusable, structure coherent | 11 | Pass | `F:internal/nfstest`, the extension's two joined computers | — |
| No stale tests | 11 | Pass | The NFS Guide's specs are gone | — |
| Test plan: tests outside the picked groups | 11 | Pass | None found | — |
| Test plan: folder and name of each new test | 11 | Pass | New folders under `file-shares` | — |
| Test plan: catalog | 11 | Pass | New group `file-shares`; `pnpm check:test-catalog` run by me: OK (3721 files, 66 groups) | — |
| API/E2E readiness | 11 | Pass | Handoff lists what is open | — |

## Source File Size And Structure Audit

Non-empty lines. Listed: every changed source file above 400 lines, and every other one with a delta above 220. All others are below both.

| Source File | Before | After | `>500` Check | `>220` Delta Check | SoC / Ownership Check | Placement Check | Preliminary Classification | Required Action |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `S:extensions/services/extension-manager.ts` | 500 | 499 | Pass | 67 | Pass: calls moved to `ExtensionCalls` | Pass | — | — |
| `S:agent-execution/backends/shared/workspace-skill-materializer.ts` | 463 | 498 | Pass, two lines below the limit | 87 | Pass | Pass | — | — |
| `S:remote-collaboration/channel/peer-client.ts` | 497 | 494 | Pass | 33 | Pass | Pass | — | — |
| `S:compositions/build-studio-server.ts` | 473 | 485 | Pass | 26 | Pass | Pass | — | — |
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
| `F:internal/share/operations.go` | 0 | 356 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/share/identity.go` | 0 | 318 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/nfstest/client.go` | 0 | 297 | Pass | Above: test client, not in the program | Pass | Pass | — | — |
| `F:internal/door/door.go` | 0 | 292 | Pass | Above: new | Pass | Pass | — | — |
| `F:internal/nfs/reading.go`, `share/share.go`, `folder/folder.go`, `cmd/.../main.go` | 0 | 265, 234, 205, 212 | Pass | Above: new | Pass | Pass | — | — |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms in changed scope | Pass | Contract 5 grows by optional fields, as DESIGN.md rule 9 allows |
| No legacy old-behavior retention in changed scope | Pass | The old NFS tool is removed whole |
| Dead code removed in the touched files and modules | Pass | The `\| null` branches no host reaches are part of CR-005 |

## Dead / Obsolete / Legacy Items Requiring Removal

None beyond the branches CR-005 names.

## Docs-Impact Verdict

- Docs impact: `Yes`
- Why: `file_shares.md` says "`WorkspaceManager` asks before it touches the workspace's folder". That becomes true with CR-004. The contract's words for `notOwnNode` may need one sentence after CR-003.
- Files or areas likely affected: `autobyteus-server-ts/docs/modules/file_shares.md`, `extensions.md`

## Additional Material Premise Validation

Upstream decisions: unchanged. New or reclassified: None; S-1 to S-4 hold what the findings need.

## Review Scorecard

| # | Category | Score | Open finding IDs |
| --- | --- | --- | --- |
| 1 | `Runtime Correctness And Behavioral Fidelity` | 7 | CR-001, CR-002, CR-003, CR-004 |
| 2 | `Data Contract And Data-Model Tightness` | 10 | — |
| 3 | `Data-Flow Spine Clarity And Preservation` | 10 | — |
| 4 | `Ownership Clarity And Boundary Encapsulation` | 10 | — |
| 5 | `Dependency Graph And Direction` | 8 | CR-005 |
| 6 | `API / Interface / Query / Command Clarity` | 10 | — |
| 7 | `Separation Of Concerns And File Placement` | 10 | — |
| 8 | `Naming Quality And Local Readability` | 10 | — |
| 9 | `No Backward-Compatibility / No Legacy Retention` | 10 | — |
| 10 | `Cleanup Completeness` | 10 | — |
| 11 | `Tests And API/E2E Readiness` | 10 | — |

Overall: 9.5. The pass bar is 9.2 in every category, so this round fails on categories 1 and 5.

## Findings

### CR-001 — Saving over an existing file from a current Linux computer leaves the end of the old text

- Severity and category: `High`, 1 (data corruption)
- Protects: UC-003, REQ-004 ("with the contents that were written"), AC-008, AC-009; candidate C-1
- Problem: `F:internal/share/operations.go:176-178`. For an unchecked create on a file that exists, `Create` returns the file and ignores the attributes the call carries; the comment says the client empties the file "with its own call". Newer Linux clients do not. For `open(O_CREAT|O_TRUNC)` on a file the client has no entry for, they send one CREATE with size 0 and nothing after it (`nfs_atomic_open_v23`; in v6.12 and v6.17, not in v6.8).
- Evidence: a real mount in a VM with Ubuntu 24.04's kernel 7.0.0-44, `review-evidence/crr-001/cr-001-truncate.sh` and `.log`. A shell `>`, Node's `writeFileSync` and Python's `open("w")` each left:

  ```text
  {"name":"short"}
  onfiguration","items":[1,2,3,4,5,6,7,8,9]}
  ```

  The computer's own file was damaged the same way once its cache was dropped. A file the program had looked at just before was right, which is probably why the 200 MB, git and P-tests did not show it.
- `TestACreateNeverEmptiesAFile` (`F:internal/nfs/server_test.go:194`) fixes the wrong behavior.
- Required action:
  - When an unchecked create on an existing regular file carries a size, apply that size, and only the size (RFC 1813, and what Linux's own server does).
  - Without a size, keep the content. The case behind the present rule, P-3's "a create emptied the other's file", stays solved: an append sends no size.
  - Correct the comment and the test: no size keeps the content, size 0 empties it.
  - Add a check on a real mount with a file the client has not looked at, on the 7.0 kernel.
- Why proportionate: one branch; without it, ordinary saves damage files.
- Classification and owner: `Local Fix`, Implementation Engineer

### CR-002 — A file that is written, linked and loses its first name is never put on the disk

- Severity and category: `High`, 1 (data loss)
- Protects: REQ-005, DEC-834-10 ("on the disk within a second"), UC-003; candidate C-2
- Problem: `F:internal/share/operations.go:247`. `Remove` takes the file from the list of files to flush, though it lives on under another name. `Rename` does the same at line 273 for the file it replaces. Git writes every object this way: temporary name, `link` to the final name, `unlink` of the first (`finalize_object_file_flags`, v2.51). So no git object made in the share is flushed by the server; the operating system writes it some time later.
- Consequence: a power cut of the storage computer can empty or lose objects of commits much older than the accepted last second.
- Evidence: `review-evidence/crr-001/cr-002-link-unlink_test.go.txt`, which fails with: `the file still exists as 'final' but nothing waits to be flushed: map[]`. The power cut itself was not run.
- Required action: keep the file on the list while it has another name (its link count before the removal was above 1), in `Remove` and in `Rename` over a file, with a test for each. The flush must then still find the file by its remaining name.
- Classification and owner: `Local Fix`, Implementation Engineer

### CR-003 — A passing 401 ends a connection for good

- Severity and category: `High`, 1. It breaks approved behavior on a supported path. It is the rarest of the four: the two clocks must differ by seconds.
- Protects: REQ-005 ("It goes on by itself"), UC-004, UC-006; candidate C-3
- Problem: `S:remote-collaboration/channel/peer-extension-client.ts:46` turns every 401 into `notOwnNode` ("unpaired there"). `E:server/index.mjs:750` answers `notOwnNode` by unmounting, saving `ended: true` and never trying again. But the gate gives the same 401 for causes that pass (`S:remote-collaboration/channel/node-key-peer-verifier.ts`):
  - line 76: the request's time is before this node started. After a restart of the storage computer this holds for every request of a computer whose clock is behind by more than the start takes; the extension tries every second.
  - line 76: the clocks are more than five minutes apart, for example until a woken computer has set its clock.
  - line 90: the peers file could not be read just now.
- Consequence: the share does not come back; the folder goes away and the page says it is no longer shared, until the owner connects again.
- Evidence: by reading, not run. `extension-channel.test.ts` fixes 401 → `notOwnNode`.
- Required action: read a 401 as `unreachable`, so that the extension goes on trying, and test that a 401 that later becomes an answer reconnects. Unpairing still ends the connection: it removes the record on both nodes (EC-08), and this node's own list then gives `notOwnNode`; the codes `NOT_AN_OWN_NODE` and `PEER_NOT_REGISTERED` keep doing so.
- Known effect of this fix: if the other node unpairs while this one is off, this one shows "can't be reached" instead of "ended" until the owner disconnects. No access is given: the other node refuses. If you prefer to keep "ended" there, use a cause the gate can prove, not the bare 401. That would be a wider change, and I do not ask for it.
- Classification and owner: `Local Fix`, Implementation Engineer. The design's table keeps its meaning: `notOwnNode` is "not paired, or not own".

### CR-004 — The first start in a share that cannot be used shows the wrong error

- Severity and category: `High`, 1
- Protects: REQ-011, AC-022, UC-003, UC-004, DS-013 ("before anything touches it"); candidate C-4
- Problem: `S:workspaces/workspace-manager.ts`, `createWorkspace`: a folder that is not yet a registered workspace goes to `assertWorkspaceFolder`, which calls `stat`, before `getOrCreateRunWorkspace` can ask the share check. The runs' services call `ensureWorkspaceByRootPath` first (for example `agent-run-provisioning-service.ts:259`, `team-run-service.ts:161`, `agent-org-run-service.ts:314`). The workspace menu lists an unusable share and lets the owner choose it.
- Consequence: he reads "No folder exists at the workspace path. (…)", or, while the mount is dead, a raw I/O error after up to 5 s, in place of "“projects” on … can’t be reached. Check that it is on and connected, then try again."
- Evidence: `review-evidence/crr-001/cr-004-first-start.test.ts.txt` and `.log`: expected the sentence, received `No folder exists at the workspace path.` The share check was not asked. The existing test writes the folder into `workspaces.json` first, and so does not see this.
- Required action: for a folder that is not registered, ask the run folder check before the `stat`, and refuse with `RunFolderUnavailableError`. Test it with an unregistered folder.
- Classification and owner: `Local Fix`, Implementation Engineer

### CR-005 — Collaborators that decide by being absent

- Severity and category: `Medium`, 5 (Principle 13; DESIGN.md, "A second instance of a service told apart by what it was not given")
- Protects: engineering contract; candidate C-5
- Problem:
  - `S:agent-execution/backends/shared/workspace-skill-materializer.ts:50, 98`: `fileShares?` is optional, and without it no workspace is a shared one. All four runtimes pass it; only tests leave it out. A fifth runtime that forgets it writes links of its own computer into a shared workspace and breaks the skills of the others, with no error.
  - `S:remote-collaboration/remote-collaboration-services.ts:94, 152`: `extensions?()` with `?? null`: a host that forgets it answers "not installed" to its own nodes, which ends their connections for good.
  - `S:agent-collaboration/execution/remote/outgoing-files.ts:70`, `S:remote-collaboration/inbound/received-files.ts:83, 211` and `S:compositions/remote-files-composition.ts:25`: `fileShares()` may be `null`, "on a host without them". Every host gives a `FileShares`; the branch is never taken and the comment is wrong.
  - `S:compositions/build-studio-server.ts:311`: `fileShares?.changed(…)` drops a change without a word when the value is not set yet.
- Required action: make them required. Where the order of the composition needs a late value, read it through a function that throws when it is not there, as `processFileShares()` does. Tests pass a `FileShares` without shares, as `tests/setup/no-file-shares.ts` does.
- Classification and owner: `Local Fix`, Implementation Engineer

## Follow-ups

- Follow-ups this review added: None

## Classification

`Local Fix`. The five findings are bounded and need no change to the requirements or the design.

## Recommended Recipient

- `/implementation_engineer` (rule: source review identifies an implementation-owned Local Fix). The fixes return for source review before API/E2E.

## Residual Risks

- macOS was never run end to end, and what macOS asks with a signed app (N-1) is open. It blocks the release, not this review.
- The real network program's relay (N-8) was shown through a stand-in only.
- AC-022 with real agents on the page, and UC-007 between two real nodes, are still to be run in API/E2E.
- CR-001 shows that clients of different kernels send different calls. AC-008 and AC-009 should run on both the 6.8 and the newer Ubuntu 24.04 kernel, with files the client has not looked at.
- A very slow storage disk could hold a stream longer than the 6 s limit; it would reconnect by itself. Not seen.
- I did not rerun the server, web and extension suites, the typechecks, the module check or the secret gate; the handoff's results stand. I ran the file server's Go tests from a scratch copy: all passed except `TestAnOrdinaryFolderMayBeShared`, which fails only because the copy was under `/tmp`, a system place on macOS.

## Latest Authoritative Result

- Review Decision: `Fail`
- Review Entry Point: `Implementation Review`
- Supported Product Scenario Gate: `Pass`
- Material-Premise Gate: `Pass`
- Score: overall 9.5 `/10`; category 1: 7 (CR-001, CR-002, CR-003, CR-004); category 5: 8 (CR-005)
- Failure Origin (when applicable): N/A
- Recommended Recipient: `/implementation_engineer`
- Notes: nothing in the product worktrees was changed by this review.
