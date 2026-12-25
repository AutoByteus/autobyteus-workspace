# Solution Revision Record — autobyteus-834

## Revision Index

| Revision ID | Phase | Trigger | Finding IDs | Prior Status | Current Status | Affected | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements, Evidence | First coherent baseline after the approved screens and the prototypes | N/A | N/A | Approved | UC-001 to 011, REQ-001 to 010 | Requirements approved; design may start |
| SR-002 | Design | The approved basis SR-001 | N/A | No design | Design complete; founder's yes pending, before the review | All; new DEC-834-19 | `design-spec.md`, Large / High |
| SR-003 | Evidence, Design | autobyteus-916 merged | N/A | Design complete; founder's yes pending | Design approved by the founder, 2026-12-23 | Channel (D-1), access rows | Checked: the channel stays; one shared function reused, access rows renumbered |
| SR-004 | Design, Evidence | ARCH-REV-001 (Fail, Design Impact) | AR-001 to AR-008 | Design approved (SR-003) | Revised, ready for round 2 | UC-002 to 004, 006 to 008; AC-003, 016, 017, new AC-021 | The stream runs in a child process of the node; seven further corrections |
| SR-005 | Requirements, Design, Evidence | ARCH-REV-002 (Fail, Design Impact); the founder's request of 2026-12-23 | AR-004 (rest), AR-009 to AR-011 | Revised (SR-004) | Reviewed in round 3 | UC-003, 004, 006, 008; REQ-011; AC-012, 017, new AC-022, 023; DEC-834-20 | Core keeps which folders are shares; an agent starts in a share only when it is there, else the chat says why |
| SR-006 | Design | ARCH-REV-003 (Fail, Design Impact) | AR-012 | Reviewed in round 3 (SR-005) | Reviewed in round 4 | `KnownShares`' file write | No import from the server's import cycle |
| SR-007 | Design | ARCH-REV-004 (Fail, Design Impact) | AR-013 | Reviewed in round 4 (SR-006) | Passed (ARCH-REV-005) | The place of `carrier-process.ts` | A folder of its own; no new import pair |
| SR-008 | Evidence, Design | CRR-002, CR-007 and its accepted limit on AC-009 | CR-007 | Passed (SR-007), in implementation | Passed (ARCH-REV-006), with S-1 taken | UC-003; AC-009; the opening of a stream | Rule for creates corrected; a mixed file is prevented instead of accepted |
| SR-009 | Requirements, Evidence | CRR-005 (Requirement Gap) after the API/E2E pass | TR-001 | Passed (SR-008), built, API/E2E passed | Approved; ready for its review | REQ-004, 005; AC-009, 011; DEC-834-10, new 21 and 22 | Three measured limits accepted and named for the user; no technical change |
| SR-010 | Design, Requirements, Evidence | ARCH-REV-007 (Fail, Design Impact) | AR-014 | Approved (SR-009), review failed | Passed (ARCH-REV-008) | UC-003; REQ-004; AC-009; DEC-834-21; Mac mount options; the door | A Mac asks again about each file; the door repeats an answer for 50 ms |
| SR-011 | Requirements, Evidence | API/E2E round 2: a question on QR-002 | N/A | Passed (SR-010), built, in API/E2E | Approved | QR-002; AC-008; DEC-834-21, new 23 | The price on a Mac corrected and accepted; no technical change |
| SR-012 | Requirements | The founder, 2026-12-24 | N/A | Approved (SR-011), API/E2E passed (API-REV-002) | Approved by the founder | REQ-012, AC-024, DEC-834-24, DEC-834-18 | The release is part of the ticket |
| SR-013 | Requirements, Design, Evidence | Delivery DR-001: Blocked, partial release | N1-A, N1-B | Approved (SR-012), beta released | Passed (ARCH-REV-009) | REQ-001; AC-001, 013; DS-007; DEC-834-25 | Unmount also when macOS refuses; a network drive is refused in words |
| SR-014 | Requirements | CRR-008 (Fail, Design Impact) | CR-011 | Passed (SR-013), built (IR-006) | Approved | AC-013; DEC-834-26 | About 5 s accepted for one rare case; no technical change |
| SR-015 | Design, Requirements, Evidence | CRR-010 (Fail, Design Impact) after API-REV-003 | CR-012 to CR-014 | Approved (SR-014), API/E2E failed | Passed (ARCH-REV-010) | UC-005, 004; AC-013, 014; DS-007; DEC-834-27 | A connection ends with the unmount; a refused mount says so; always a button |

## Revision Entries

### SR-001 — Requirements baseline

- **Phase and classification:** Initial Baseline.
- **Trigger:** the Task (2026-12-14), the founder's decisions of 2026-12-14 and 2026-12-22, the Product Team's "Design Completed" (`0c0a91d7`), evidence 01 to 12.
- **Prior status:** N/A (a draft existed since 2026-12-14; it was used for the Product brief and never approved).
- **Current status:** requirements Approved; design not started.
- **Affected IDs:** all. New since the draft: UC-008 to UC-011, REQ-008 to REQ-010, all acceptance criteria, DEC-834-09 to 18.
- **Why recorded:** the design needs an approved basis.
- **Sections changed:** the whole requirements document; in the notes the prototype results, code facts, supplement inventory, "Not proven".
- **Supplements added:** evidence 10, 11, 12; `probes/channel/`, `probes/linux-helper/`.
- **Product decisions incorporated:** the approved screens (DEC-834-08), the page fields and wording agreed with the founder.
- **Intended behavior changed:** Yes, against the draft: the path (DEC-834-07); errors after 5 s instead of "within seconds"; skills and the retired guide are named.
- **Approval:** the direction, screens and DEC-834-01 to 08 by the founder. The rest by the Solution Designer within the direction, the founder informed in the conversation (2026-12-22).
- **Classification of size and risk:** N/A before the design.
- **Remaining gaps:** N-1 to N-7 of the notes.
- **Next action:** `design-spec.md`.

### SR-002 — The technical design

- **Phase and classification:** Refinement (first design), with one small addition to the requirements.
- **Trigger:** SR-001; the design walk.
- **Prior status:** requirements Approved at SR-001; no design.
- **Current status:** requirements Approved with DEC-834-19; design ready for the architecture review; the founder's approval of the design pending.
- **Affected IDs:** UC-004 (the shared folder deleted or moved), AC-016 (one clause removed: nodes of different versions are not supported together, project rule 9), DEC-834-19.
- **Why recorded:** first complete design.
- **Sections changed:** requirements: Decisions, AC-016. New: `design-spec.md`, `follow-ups.md` (FU-834-01).
- **Supplements:** none changed. DEC-834-19 adds one box text and one card line in both languages to what the screens specify.
- **Intended behavior changed:** a gap filled within the direction; nothing the founder decided is changed.
- **Approval:** DEC-834-19 by the Solution Designer within the direction; the founder informed in the conversation (2026-12-22).
- **Classification:** task size Large, architectural risk High; evidence in the design.
- **Handoff:** `/architecture_reviewer`, with the instruction that a Pass returns here and starts no implementation. File: `handoff-architecture-review.md`.
- **Remaining gaps:** N-1 to N-7; the first three premises are step 1 of the build.
- **Next action:** the review; then the explanation to the founder and his answer.
- **Correction, 2026-12-22:** the architecture reviewer returned the handoff as Blocked (Unclear: routing) without reviewing it. The Solution Designer had sent it before the founder's approval, against its own workflow; the founder had been told that order but had not chosen it. The founder is asked now; the package is sent again after his answer is recorded. No findings on the design.

### SR-003 — Check against autobyteus-916

- **Phase and classification:** Evidence-only clarification with a small design correction.
- **Trigger:** the Project Task Manager's message of 2026-12-23: autobyteus-916 is merged (`6303ae9239`); does it affect the channel between nodes?
- **Prior and current status:** requirements Approved; design complete, the founder's approval pending.
- **Result:** the decision D-1 and the data contract stay. 916 encrypts one client's way to the MCP gateway with a fingerprint a person copies; requests between paired nodes are unchanged. Using the node's TLS port for the channel was considered and rejected (reuse table of the design).
- **Sections changed:** design: approval basis, contract part 3 (the fingerprint's format), reuse table, documentation rows NAS-94 to 96. Notes: base `0b243f0d3e` and the check. The worktree was moved forward to that commit.
- **Intended behavior changed:** No. **Approval impact:** none. **Classification:** unchanged, Large / High.
- **Founder's approval of the design:** given on 2026-12-23 in the Solution Designer's conversation; words and scope in the design spec's approval basis.
- **Handoff:** `/architecture_reviewer` by the configured rule (Large / High). File: `handoff-architecture-review.md`.
- **Next action:** the architecture review.

### SR-004 — After the architecture review, round 1

- **Phase and classification:** Design Impact.
- **Trigger:** ARCH-REV-001, `design-review-report.md` (Fail, 8.9 / 10, SR-003 reviewed).
- **Prior status:** design approved by the founder at SR-003. **Current status:** revised; ready for round 2.
- **Reality check of the findings:** all eight stand. AR-001 to AR-004 are ordinary use with no coincidence: he starts an agent in the folder; an agent there sends a file to a teammate; a computer restarts; he shares the folder he works in.

| Finding | Correction | Where in the design |
| --- | --- | --- |
| AR-001 | New D-8: the stream runs in a child process of the node, the carrier, on both computers. Contract 5: `open` and `fromOwnNode.open` name a local socket; a part never gets a stream. The node's own calls walked, there and lost. Proven on Linux and macOS (evidence 13); new AC-021 | Contract parts 1, 3; DS-002, 003; ownership; "The node's own calls" |
| AR-002 | Files by reference only between own nodes, checked on both sides; `FileShares.localPath` keeps a path in the share | Contract part 3; DS-009 |
| AR-003 | Records are read by whichever call comes first; new state `starting`; `noShare` only without a record | Contract parts 1, 4 |
| AR-004 | `ctx.sharesChanged`: held links move when sharing begins or ends; entry rules by case; a release removes only its own link | DS-010, 012; the entry table |
| AR-005 | The asking loop: when, whom, how often, its end | DS-011 |
| AR-006 | All refusal and failure codes with values and sentence; `connection`; what the others make of each answer, `folderGone` included | Contract parts 1, 4, 5, 6 |
| AR-007 | Who gets `FileShares` and how; every host gives one, a missing one throws; the node's own ID | Dependency Rules; "Collaborators and process-wide bindings" |
| AR-008 | What is encrypted and what is signed only; the certificate is made when the carrier starts | Contract parts 3, 4 |
| Suggestions | The helper reads the token from its input; what a later helper version means | The Linux step |

- **Decided by the Solution Designer:** the wait of the whole node, once per loss, 5 s or about 12 s when frozen, is accepted (inside AC-010's 15 s); FU-834-02 proposes to remove it.
- **Intended behavior changed:** No. AC-003, 016 and 017 name cases the requirements already cover; AC-021 makes REQ-004 and 005 testable for the node itself. **Approval impact:** none; the founder is told.
- **Sections changed:** as above, plus notes C-19 to C-23, P-13, N-8. N-4 and N-5 stay the build's first step; "the opening line inside TLS" is proven.
- **Supplements added:** `evidence/13-…`, `probes/carrier/`. Project document: `docs/design-cases.md`, Case 63.
- **Classification:** unchanged, Large / High.
- **Next action:** architecture review, round 2.

### SR-005 — How agents start in and beside a shared folder

- **Phase and classification:** Design Impact, and one requirement added by the user.
- **Triggers:** ARCH-REV-002 (`design-review-report.md`, Fail, 9.4 / 10, SR-004 reviewed). The founder, 2026-12-23, in the Solution Designer's conversation: "Yeah, I think you can also put that in the test as well. For example, … make … server offline and then … you can check. … The agents will report error on the front end, maybe a proper error message will appear."
- **Prior status:** SR-004 at the review. **Current status:** revised; ready for round 3.
- **Reality check of the findings:** all four stand. Updates, restarts and turning off are ordinary, and working agents are the purpose of the folder.

| Finding | Correction | Where in the design |
| --- | --- | --- |
| AR-009 | Core keeps itself which folders are shares (`KnownShares`), so an agent outside a share never depends on the extension. D-7 gives way | D-7; contract part 4, "What core stores"; Ownership Map |
| AR-010 | An agent starts in a share only when the folder is there: up to 10 s, then a sentence (DS-013). Agents brought back wait for their share without limit; the others do not wait (DS-014) | D-9; DS-013, 014; `RunsBackAfterRestart`; the sentence table; AC-012 |
| AR-004, rest | Off is not an end of sharing: an agent started meanwhile gets the shared entry at once. `sharesChanged` also at every start | Contract part 1; DS-008, 012; AC-017 |
| AR-011 | The materializers get an access function and register at their first acquire | "Collaborators and process-wide bindings" |
| Suggestion | The sockets' folder is for this user only (0700) | Guidance |

- **The founder's request:** REQ-011, AC-022, DEC-834-20: the same start check gives the sentence in the chat, and a real agent is tested with the storage offline.
- **Also added:** AC-023; additions to AC-012 and 017; notes C-24 to C-28, N-9; FU-834-03; two known limits.
- **Unchanged:** the channel, the carrier, the program, the screens. Contract 5 changes only in when `sharesChanged` is called and what `ok` and `connected` promise.
- **Intended behavior changed:** only by the founder's request; his words are its approval. How it is done is the Solution Designer's decision; he is told.
- **Project document:** `docs/design-cases.md`, Case 64.
- **Stored data:** one new file of core, `known-shares.json`; nothing existing changes, no migration.
- **Not proven:** N-9, how the real agent programs behave when their folder is lost and returns; the first step of the build. DS-014 is by reading.
- **Classification:** unchanged, Large / High.
- **Next action:** architecture review, round 3.

### SR-006 — After the architecture review, round 3

- **Phase and classification:** Design Impact, one dependency.
- **Trigger:** ARCH-REV-003 (`design-review-report.md`, Fail, 9.8 / 10, SR-005 reviewed), AR-012.
- **Prior status:** SR-005 at the review; everything else in it accepted. **Current status:** revised; ready for round 4.
- **Correction of AR-012:** `KnownShares` writes its file itself (temporary file, then rename, as `ExtensionStateStore`). `file-shares/**` imports nothing outside its folder; the row is corrected. I had taken the restart records' writer without running the cycle check on the new edge. The reviewer ran it: without that import, no finding.
- **Suggestions, all taken:** what a waiting delegated run keeps, and what a Team with several shares waits for (DS-014); the dead-folder limit is named where Update is described; this index has SR-005; the Folder Boundary Check says four files.
- **Intended behavior changed:** No. **Approval impact:** none. **Classification:** unchanged, Large / High.
- **Next action:** architecture review, round 4.

### SR-007 — After the architecture review, round 4

- **Phase and classification:** Design Impact, the place of one planned file.
- **Trigger:** ARCH-REV-004 (`design-review-report.md`, Fail, 9.8 / 10, SR-006 reviewed), AR-013.
- **Prior status:** SR-006 at the review; AR-012 resolved, the rest accepted. **Current status:** revised; ready for round 5.
- **Correction of AR-013:** the carrier process moves to `channel/carrier-process/carrier-process.ts`. Its imports and its work stay the same. Corrected in the Ownership Map, Dependency Rules, file mapping and Folder Boundary Check.
- **Evidence:** the reviewer's run of the cycle check with this move and all planned imports: exit 0, no group grows (`review-evidence/arch-rev-004/module-cycles.txt`, C and D).
- **Intended behavior changed:** No. **Approval impact:** none. **Classification:** unchanged, Large / High.
- **Next action:** architecture review, round 5.

### SR-008 — A save never mixes two texts

- **Phase and classification:** Design Impact, one rule of the file server and one field.
- **Trigger:** the Code Reviewer's CRR-002: CR-007 (the rule "A create never empties a file that is there" contradicts REQ-004), and a case accepted there as a known limit against AC-009.
- **Prior status:** SR-007 passed (ARCH-REV-005); in implementation. **Current status:** revised; ready for its review.
- **CR-007:** reworded as proposed, in the design and in the file server's `DESIGN.md`.
- **The limit is not accepted.** Reality check: agent A looks for a file (most tools do before they write), agent B on another computer makes it, A saves its own. That is several agents in one folder, the purpose of the feature; on Ubuntu 24.04's first kernel it can happen at any time later, not only within seconds. The file then holds a mix of both texts and nobody is told. The statement that the server cannot prevent it did not hold: evidence 14.
- **Decision:** such a create is answered once so that the client looks again; the answer differs between Linux and macOS, so the opening of a stream names the system (`system`).
- **Changed:** contract part 4 (open), part 6 (`share`), the file server rules; AC-009 names the case; note P-14. Supplements: `evidence/14-…`, `probes/look-again/`.
- **Intended behavior changed:** No; AC-009 already said that no text is lost. **Approval impact:** none; the founder is told. **Classification:** unchanged, Large / High.
- **Review:** ARCH-REV-006, Pass. Its suggestion S-1 is taken: the mark also names the file's number, so a file deleted and made again within 10 s is not mistaken for the first one. The reviewer tested it on all three systems (`review-evidence/arch-rev-006/`); no new review is needed.
- **Next action:** the Implementation Engineer builds SR-008 with S-1.

### SR-009 — Three measured limits, accepted and named

- **Phase and classification:** Requirement Gap; requirements, evidence, and the known limits in the design.
- **Trigger:** the Code Reviewer's CRR-005, TR-001 (`api-e2e-test-review-report.md`), on API/E2E's questions Q1 to Q3 (FU-834-09).
- **Prior status:** SR-008 passed (ARCH-REV-006), built (IR-004), source review passed (CRR-004), API/E2E passed (API-REV-001). **Current status:** requirements Approved again; ready for the review of this difference.
- **Pulled disk (Q2):** accepted. DEC-834-10 named only a power cut; that was my omission, the window is the designed one. It is smaller than what the system itself risks for a local program.
- **Git on a Mac (Q1):** accepted after a test, because the design's reason ("several times slower") had never been measured. It holds: note P-15. The limit is also stronger than reported: within the 3 s a refusal is the rule.
- **Letter case (Q3):** accepted. The shared disk's own rule.
- **Changed:** REQ-004, REQ-005 by DEC-834-10, AC-009, AC-011, Acceptable loss, DEC-834-10, new DEC-834-21 and 22; `design-spec.md` tradeoffs and known limits with the texts for three documents; note P-15; FU-834-09. Supplements: `evidence/15-…`, `probes/mac-cache-options/`.
- **Intended behavior changed:** Yes, the stated behavior; the built behavior stays. **Approval:** the Solution Designer within the direction (no work is lost without the user's own act or a power cut; no scope, screen or data change); the founder told in the conversation, 2026-12-24. He agreed the same day, after asking whether the three are serious: a power cut is the user's responsibility, and an agent that finds a file missing normally writes it again ("it's not actually quite a big problem").
- **Technical design, code and tests changed:** none. **Classification of the completed solution:** unchanged, Large / High.
- **Next action:** the Architecture Reviewer checks this difference. Then the Implementation Engineer: the texts in the three documents, and the merge with `origin/personal` as `code-review-report.md` describes ("Integration With The Target"), with `fileShares` in `PHONE_QUERIES`.

### SR-010 — An edit on a Mac keeps the other computer's change

- **Phase and classification:** Design Impact: the Mac's mount options, one rule of the door, and the texts.
- **Trigger:** the Architecture Reviewer's ARCH-REV-007, AR-014 (High): on a connected Mac an edit removes, without a word, what another computer changed up to 3 s before.
- **Prior status:** SR-009, review failed on the git limit; its pulled disk and letter case were accepted. **Current status:** passed (ARCH-REV-008, 9.9).
- **Decision:** the recommended change, files not remembered, with two additions from my tests (evidence 16). `nonegnamecache`: costs nothing measurable and protects a file another computer has just made. The door repeats an answer for 50 ms: without it a big file read in small pieces takes up to 37 times longer, which breaks QR-002.
- **My mistake:** I wrote "nothing is lost" after testing one way of committing, and told the founder so. I had taken the 3 s as a delay since the first design. Case 65 in `docs/design-cases.md`.
- **Changed:** REQ-004, AC-009, DEC-834-21; in the design the Mac's mount options, "The door repeats an answer", tradeoffs, the texts for three documents, a row of the walk; note P-16. Supplements: `evidence/16-…`, `probes/mac-cache-options/` with the prototype.
- **Intended behavior changed:** No: AC-009 is again what was approved first ("no text of another is lost"), and names the edit. The acceptance of the git limit in SR-009 is withdrawn. **Approval impact:** none; the founder is told that "nothing is lost" was wrong and is being corrected.
- **Classification:** unchanged, Large / High.
- **To repeat after the build:** AC-009 with edits and commits on a Mac beside Linux; AC-008 and QR-002 on a Mac (500 small files, 200 MB read also in small pieces); AC-010 and AC-011 on a Mac; AC-021 on macOS; evidence 14's save cases on macOS; the extension's test of the mount options; the builds of E26. Linux's options and program behavior do not change.
- **Next action:** the Architecture Reviewer, round 8, AR-014 only. Then the Implementation Engineer.
- **Review:** ARCH-REV-008, Pass. Two Low findings, corrected here in words: AR-015 (when the door may keep an answer; one more test) and AR-016 (what a program can read in the 50 ms). The design's choice does not change. The Implementation Engineer has the code change for AR-015 from the reviewer.

### SR-011 — What a fresh file costs on a Mac

- **Phase and classification:** Requirement Gap on one number of my own (QR-002), and evidence.
- **Trigger:** API/E2E round 2: 500 small files take 14 to 21 s on a connected Mac, QR-002 says 5 s; and an edit saved from a cut text changes the file, which DEC-834-21 denied.
- **Prior status:** SR-010 passed (ARCH-REV-008), built, in API/E2E. **Current status:** Approved; design and build unchanged.
- **Decision:** accepted, DEC-834-23. I had measured one way of writing and generalized it. Tried and not taken: a door that learns from the Mac's own saves (evidence 17, FU-834-12).
- **Intended behavior changed:** one speed limit, for a Mac only. **Approval:** the Solution Designer, whose number it was; the founder told, 2026-12-24.
- **Classification:** unchanged, Large / High. **Review:** no new architecture review: no technical decision changes, and the new limit is what API/E2E measured on the built product.
- **Next action:** API/E2E finishes its round.

### SR-012 — The ticket is released

- **Phase and classification:** a user change to the scope of delivery; no behavior, design or code change.
- **Trigger:** the founder asked whether the ticket says that it must be released. It said only in which order; the Task forbids a release without his word. He gave it (DEC-834-24).
- **Changed:** REQ-012, AC-024, DEC-834-24; DEC-834-18 names the beta as the signed app for N-1; step 8 of the design.
- **Approval:** the founder, 2026-12-24. **Classification:** unchanged, Large / High. No review is repeated.
- **Next action:** the Delivery Engineer delivers and releases by `RELEASE.md` of the three repositories.

### SR-013 — What the signed app showed

- **Phase and classification:** Design Impact (N1-A), Requirement Gap (N1-B), and an evidence decision.
- **Trigger:** the Delivery Engineer's check with the signed beta (DR-001). He stopped before the file server release.
- **Prior status:** SR-012; AutoByteus merged and in beta. **Current status:** passed (ARCH-REV-009, 10), in implementation.
- **N1-A:** "Don't Allow" is macOS's highlighted button, so this is ordinary use. The disk service unmounts what `umount` may not. Tested in a refused test app with macOS's protection on (evidence 18).
- **N1-B:** refused in plain words; the reasons are in DEC-834-25.
- **External disk question:** cannot be tested here; accepted (DEC-834-25).
- **Changed code:** the extension (`server/index.mjs`, the page's words) and the file server (`internal/folder`). AutoByteus itself does not change, so no new beta is needed.
- **Intended behavior changed:** one more refusal in REQ-001. **Approval:** the Solution Designer within the direction; the founder told, 2026-12-24. **Classification:** unchanged, Large / High.
- **To repeat after the build:** Disconnect, Turn off and Remove after "Don't Allow" with the signed app and macOS's protection on; Disconnect on a Mac with access and on Linux once; a folder on a network drive on both systems.
- **Next action:** the Architecture Reviewer, this difference only; then implementation, source review, API/E2E, and delivery goes on at step 3.

### SR-014 — 5.2 seconds instead of 5

- **Phase and classification:** Requirement Gap on one limit of my own (AC-013).
- **Trigger:** the Code Reviewer's CRR-008, CR-011. **Prior status:** SR-013 built (IR-006). **Current status:** Approved; design and code unchanged.
- **Decision:** the limit is adjusted for this case, DEC-834-26. The related case C-26 (the user presses Disconnect while macOS's question is open) falls under the same limit; no evidence is needed for it.
- **Approval:** the Solution Designer, by the founder's guidance of the same day. **Classification:** unchanged, Large / High. **Review:** no new architecture review: no technical decision changes.
- **Next action:** the Code Reviewer closes CR-011; then API/E2E as SR-013 names it.

### SR-015 — Refused by macOS, second correction

- **Phase and classification:** Design Impact (CR-012, CR-013), a limit of my own (CR-014).
- **Trigger:** API-REV-003 (Fail) and the Code Reviewer's CRR-010. **Prior status:** SR-014; built (IR-006). **Current status:** passed (ARCH-REV-010, 10), in implementation.
- **Second failed correction, so the approach was examined first.** SR-013 was proven in a small test app, which did only the unmount. The approach (the disk service) holds; what fails is that removing the empty folder counted as part of Disconnect. Alternative rejected: unmount as soon as macOS refuses and mount again to look. It would mount and unmount every few seconds and ask every program on the Mac each time.
- **Changed:** `drop`, `keep`, the mount's error, one button on the page; the texts are the existing ones. Only the extension changes: not the file server, not AutoByteus.
- **Proven before handing on:** the changed extension in the signed beta with macOS's protection on, every step of UC-005 except Remove, which uses the same code as Turn off (evidence 19).
- **Approval:** the Solution Designer within the direction (DEC-834-27); the founder told. **Classification:** unchanged, Large / High.
- **To repeat after the build, with the signed app:** E35, E35b, E36, E36b, E37, E39, E41 with Dismiss. Not needed: a quit in which macOS refuses `umount`. Two quits in the refused state went through; if one is refused, the next start clears it as after a kill.
- **Design case:** Case 68 in `docs/design-cases.md` (numbered 69 since the merge with `origin/personal`).
- **Next action:** the Architecture Reviewer, this difference only; then the extension's build, source review, API/E2E, and delivery at step 3 of REQ-012.
