# Solution Revision Record — autobyteus-27 Computer Engine on Linux hosts

## Revision Index

| Revision ID | Phase | Trigger / Report / Round | Finding IDs | Prior Status | Current Status | Affected Behavior / Requirement IDs | Result |
| --- | --- | --- | --- | --- | --- | --- | --- |
| SR-001 | Requirements | Initial baseline after Phase 1 read-only probes (P-2 items 1–3, 7, 8) | N/A | N/A | Ready for Approval | UC-001…UC-006, REQ-001…REQ-007, AC-001…AC-009, DEC-001…DEC-007 | Recommendation sent to the PTM; waits for DEC-001, DEC-004, DEC-006, DEC-007 |
| SR-003 | Mixed | Lima system-path finding; founder FR-1/FR-2 moved to the Mac | P-2b run 1 | Approved (linux-x64) | Approved (engine); folders waiting for the Mac | DEC-004, DEC-008, REQ-005, AC-007 | handoff to the Mac via the PTM |
| SR-002 | Mixed | Founder go-ahead; Mac PTM review | Mac PTM 1–5 | Ready for Approval | Approved (linux-x64) | DEC-001, DEC-004, DEC-006, DEC-007, DEC-008, REQ-005 | P-2b next |
| SR-011 | Evidence decision | API/E2E round 1 requests | API/E2E 2026-12-12 | Design Ready | unchanged; DEC-010, DEC-011 | AC-002 (with AutoByteus), Phase 2 location | decisions to API/E2E; vault asked of the founder |
| SR-010 | Design (note) | 808's revised mechanism (draft, 808 SR-003) | PTM 2026-12-12; P-2d | Design Ready, except the folder layout | Design Ready; folder layout per 808's draft, within the escalation trigger | UC-004 (VM side) | note; PTM and implementation told |
| SR-009 | Mixed (note) | the founder rejected 808's `/host/<dir>` | PTM 2026-12-12 | Design Ready | Design Ready, except the folder layout (waits for 808) | UC-004 (VM side), AC-002/003/007 live | revision note; PTM and implementation told |
| SR-008 | Design | Implementation Design Impact: file size | implementation 2026-12-12 | Design Ready | Design Ready (revised) | none (structure only) | exception recorded; reviewer told |
| SR-007 | Design | ARCH-REV-001 Fail (Design Impact) | AR27-001, AR27-002 | Design Ready | Design Ready (revised) | REQ-002, AC-006, UC-002; AC-002/003/007 verification | design-spec revised; back to review |
| SR-006 | Design | 808's planned C-2 form; one package version | PTM 2026-12-12 | Design Ready | Design Ready | UC-004 (VM side) | design-spec revised; reviewer told |
| SR-005 | Design (evidence) | 808's freshness question (REQ-010) | P-2c | Approved (engine) | Approved; DEC-009 added | DEC-009, REQ-005 | design spec Ready |
| SR-004 | Requirements | 808 first (founder); folder rules out of 27 | PTM 2026-12-12 | Approved (engine) | Approved (linux-x64), scope narrowed | UC-004, REQ-004, REQ-005, AC-007, DEC-004, DEC-008 | design spec next |
| SR-012 | Mixed | PTM 808 HOLD, IR-001 | C-C/D, CR-6, DS-015, DEC-041, SR-023 | SR-011; previous Linux design withdrawn | x64 requirements Approved, design Ready | UC-001…009, DEC-012 | Medium/High; renewed review only, no integration |
| SR-013 | Design + evidence | Linux ARCH-REV-004 Fail; 808 merged, PTM resume | AR27-004,005,006 High; L10–18 | SR-012 x64 Approved, design Needs Revision | Approved unchanged, design Ready for review | UC-001…009, DEC-013 | Medium / High; independent review now; shared package on hold for Mac -819 |
| SR-014 | Landing evidence | Mac -792 A d46741823d | L19–20, A1/A2 | SR-013 ARCH-REV-005 Pass | Design unchanged, integration Blocked | UC-001/005/009, REQ-008/009, AC-005/012 | A1 incomplete; A2 selection confirmed; corrected landing required |
| SR-015 | Landing evidence | Mac -792 A correction 331725ecd9 | L21, SR-014 rerun | A1 gap, port blocked | A1/A2 isolated findings cleared; PTM hold remains | UC-001/005/009 | 31/31; no Linux build or acceptance |
| SR-016 | Execution gate | PTM after SR-015 | L22 / DEC-014 | Port held | Bounded port/build and keyless validation after review | UC-001…009, environment only | Strict ab27 scratch, DEC-014/015 |
| SR-017 | Evidence Decision | API/E2E API-13/14/15 prerequisites | L26, DEC-016…018 | Reviewed IR-003, live in progress | Renderer and synthetic boundary specified, node image hold | UC-001/002/003/005/007…009, AC-002/011/012/013 | No shell or node waiver |
| SR-018 | Evidence Decision | API-11 first Install stop; founder direction and 808 owner | L27, DEC-018/019 | Stopped, teardown complete | One diagnostic retry by API/E2E; node step still gated | UC-001/003/004/005/007…009, Linux AC-001/002/003/007/011/012 and 808:AC-012 | Unchanged intent and safety boundaries |
| SR-019 | Design | API-11b, DEC-019 exhausted; Mac -792 A2 coordination | DI-27-boot, L28, DEC-020 | SR-013 design needs revision at VM description | x64 requirements Approved unchanged, revised design Ready | UC-001/003/004/007/009; AC-001/003/007/010/012, QR-003, 808:AC-012 | Medium / High; renewed review. No E edit before verified A2 rebase, no stale run. |
| SR-020 | Landing evidence | Mac -792 Part A2; ARCH-REV-006 Pass | L29, DI-27-boot / DEC-020 | Implementation held for exact landing | Rebased; existing implementation assignment cleared | UC-001/003/004/007/009, AC-001/003/007/010/012, 808:AC-012 | Design unchanged. Source review and real Linux evidence outstanding. |
| SR-021 | Evidence Decision | Mac 792 owner API-REV-003 clarification | L30, DEC-021 | SR-020 reconciled; DEC-020 pending real proof | Same gates, specify Linux guest evidence | UC-001/003/007/009, AC-001/010/012, QR-003 | Report optional NIC + condition skip, readiness and actual deltas, no bypass |
| SR-022 | Evidence Decision | API/E2E STOP API-11c, W 30f3d643c5; founder reports unstable connection | L31, P-22, DEC-022, FU-27-03 | L1 installed, L2 failed; DEC-020 consumed | One focused safe reproduction; prior failure retained | UC-001/003/004/007, AC-001/002/003/007, QR-003, 808:AC-012 | Better evidence, not a bypass or product change |
| SR-023 | Evidence Decision | API-REV-001 Fail; CRR-005 failure-origin Blocked | L32, F27-IMAGE, F27-SUPERVISION, DEC-023 | DEC-022 spent, live STOP | STOP retained; inert supervision proof only | UC-001/003/004/007, AC-001/002/003/007, QR-003, 808:AC-012 | Local validation recovery before any new live decision |
| SR-024 | Evidence environment | API-16 / W 818e4ff5ea | L33, F27-SUPERVISION, DEC-024 | Live STOP; inert proof | 6/6 isolated controls; user directs continuation after narrow runtime question | UC-001/003/004/007, AC-001/002/003/007, QR-003, 808:AC-012 | Inert outer-loss proof; one requested retry still subject to SD assessment |
| SR-025 | Evidence Decision | W 2845f3a087, API-16 4/4 inert | L34, DEC-025, F27-SUPERVISION | Live STOP | One protected retry after preflight | UC-001/003/004/007, AC-001/002/003/007, QR-003, 808:AC-012 | No approval or release inference |
| SR-026 | Evidence Decision | API-11e STOP, W a0c857988e | L35, DEC-026, F27-SUPERVISION | DEC-025 spent | Exact probe/guest role proof; conditional replacement | UC-001/003/004/007, AC-001/002/003/007, QR-003, 808:AC-012 | No more than one replacement within remaining limits |
| SR-027 | Design Impact | API-11f W a2b10f29d1 | L36 DI-27-probe, DEC-027/028 | DEC-026 consumed, live STOP | Design ready for re-review; execution hold | UC-001/003/004/005/007/008/009, REQ-001/008/009, AC-001/002/003/007/012, QR-003, 808:AC-012 | Same x64 approval, independent Medium / High review; no blanket process allowance |
| SR-028 | Execution authority | Founder directs correction after time-limit explanation | L37, DEC-028 | ARCH-REV-007 Pass held | Implementation hold lifted, live gate separate | SR-027 private readiness; timing only | 300 cumulative active minutes, all other limits unchanged |
| SR-029 | Evidence Decision | IR-005, CRR-006 Pass | L38, DEC-029 | E5 live hold | Protected first E5 trial after preflight | UC-001/003/004/007, AC-001/002/003/007, QR-003, 808:AC-012 | Actual signed guest and unchanged pinned desktop, same-machine grants, no waiver |
| SR-030 | Evidence environment | API-11g blocked W 24d45bd285 | L39, DEC-030 | DEC-029 spent | Direct Linux host check missing in monitor; user directed one protected replacement | UC-001/003/004/007, AC-001/002/003/007, QR-003, 808:AC-012 | No asserted parent attribution, no additional time or acceptance |
| SR-031 | Blocked: safety prerequisite | API-11h W 18cfa196df | L40 DEC-031 | DEC-030 dispatched | Host swap stop, fully disposed | UC-001/003/004/007; AC-001/002/003/007, QR-003, 808:AC-012 | No attribution, no accepted gap or new execution |
| SR-032 | Evidence policy | Founder direct / API-11h | L41 DEC-032 | Swap-growth stop and insufficient time | Linux withdraws automatic delta stop only; no launch | UC-001/003/004/007; AC-001/002/003/007, QR-003, 808:AC-012 | No behavior, risk acceptance or release change |
| SR-033 | Evidence Decision | Founder direct follow-up to DEC-032 | L42 DEC-033 | API-11h disposed | Resume Linux validation; swap observational, cumulative time cutoff superseded | UC-001/003/004/007; AC-001/002/003/007, QR-003, 808:AC-012 | Keep actual fault stops, product checks and isolation |
| SR-034 | Evidence Decision | API-13 RLY-02 Fail | L49 DEC-034 | Pairing refused on Linux | Diagnostic before design | UC-003; AC-002 | Design revision expected after the result |
| SR-035 | Evidence Decision | DEC-034 DIAG-02 paired | L50 DEC-035 | RLY-02 intermittent | Measure DNS hypothesis H1 | UC-003; AC-002 | Fix design follows confirmation |
| SR-036 | Design Impact | DEC-035 V0 clean; RLY-02 intermittent | L51 DI-27-pair | Pairing fails on one transient miss, without a reason | Per-address reasons, preserved code, bounded retry in ComputerPairing | UC-003; AC-002 | Independent architecture review; Small change in a Medium / High package |
| SR-037 | Design Impact | CRR-007 Fail 9.7, CR27-003 High, C2 | L52 | Request-ID form of an exempt route would reveal per-address probe reasons; peer `code` cast unchecked | Reasons only on the grant form; fixed answer on request-ID form; known-code check | UC-003; AC-002 | ARCH-REV-010 Pass 10.0; then implementation and targeted code review |
| SR-038 | Evidence Decision | API/E2E stop: pairing-requests-real-servers 3 nodes at 120 s | L53 DEC-037 | Supplementary 661 check cannot start in its budget on this HDD | Cause measured (disk-bound, healthy at about 180 s); scratch-copy run with raised deadlines; primary retest proceeds | UC-003; AC-002 | Evidence Decision to API/E2E; FU-27-11 urgent |
| SR-039 | Evidence Decision | API/E2E stop: RLY-06 stage 3 no reply | L54 DEC-038 | Test host restarted on another port; kept computer's stored host address stale | Harness keeps the port across RLY-06's restart; rerun from RLY-06 | UC-003; AC-011 | Evidence Decision to API/E2E; FU-27-12 |
| SR-040 | Evidence Decision + user decision | Delivery DR-001 Blocked | DEC-039, DEC-040 | Final evidence incomplete; QR-001 undecided; no merge authorization | Rerun relay suite at merged base; evidence standard for partial parts; final report; evidence into ticket; QR-001 to founder | AC-005/010/011/012, QR-001 | Evidence Decision to API/E2E; founder asked directly |
| SR-041 | Evidence Decision | Delivery DR-002 Blocked | DEC-041 | AC-006 and QR-003 partial without DEC | AC-006 bounded risk accepted; QR-003 by measured parts (≥ about 36 Mbit/s) | AC-006, QR-003 | To API/E2E per rule; delivery when the founder answers |

## Revision Entries

### SR-001 — Linux slice baseline and Phase 1 recommendation

- Phase and classification: Requirements, Initial Baseline
- Triggering evidence: Task autobyteus-27 (2026-12-12), 770 `linux-slice-handoff.md`, P-2 read-only probes (`evidence/P-2/readonly-probes.md`)
- Triggering finding IDs: N/A
- Prior status: N/A (the parent 770 REQ-011 / UC-011 / AC-010, approved by the founder 2026-12-11, moved here by DEC-013)
- Current status: requirements `Ready for Approval`; design not started
- IDs affected: UC-001…UC-006, REQ-001…REQ-007, AC-001…AC-009, QR-001…QR-003, DEC-001…DEC-007
- Scenario-basis changes: emulation fallback, containers on the host's Docker, a Linux node in a container rejected; linux-arm64 proof `Unclear` (DEC-006)
- Why recorded: the Task asks for a recommendation before building
- Canonical sections: all new
- Supplements: `evidence/P-2/readonly-probes.md`; `phase1-recommendation.md` (the handoff to the PTM)
- Product design: N/A
- Intended behavior changed: No (realizes 770 REQ-011 on Linux); DEC-006 option B would narrow it (founder)
- Approval impact: not approved; needs the founder's answers (Needs user: DEC-001, DEC-004, DEC-006, DEC-007)
- Design / review basis: N/A
- Classification: N/A before design
- Handoff: `phase1-recommendation.md` → `/project_task_manager` (the Task's requested route: recommendation to the PTM before building)
- Remaining gaps: U-L1…U-L5; P-2b after DEC-007
- Next action: on the founder's answers, record approval, run P-2b, write the design spec (narrow revision of 770's design for Linux), classify and route

### SR-002 — Founder's go-ahead; Mac PTM's review points

- Phase: Requirements (approval) + evidence. Classification: Refinement.
- Trigger: Mac PTM's points 1–5 via the PTM (2026-12-12); the founder in the Solution Designer's conversation (2026-12-12): "continue to work … make sure that the computer … features completely working on the current system".
- IDs affected: DEC-001, DEC-004, DEC-007 decided; DEC-008 added (a shared folder strictly inside a root, both OS); REQ-005 reworded; DEC-006 still open (option C, a hosted arm64 runner with KVM, found unavailable: actions/runner-images#14062, #14549).
- Intended behavior changed: DEC-008 tightens shared folders on both OS (a root itself refused); no other change.
- Approval: the founder (his words above), for linux-x64; the reading of his words is stated to him.
- Supplements: phase1-recommendation.md §3a (card text per distribution, the container gets no root, 4C), §3b (Phase 2 plan additions).
- Next action: P-2b on this machine (QEMU install by the founder), then the design spec.

### SR-003 — Folder sharing moves to the Mac team

- Phase: Mixed (evidence + requirement change). Classification: Requirement Gap resolved by the founder.
- Trigger: P-2b run 1 (Lima refuses `/home`, `/tmp` as mount points, `validate.go:186`); the founder via the PTM: share any folder (FR-1), create-a-folder-and-share as the main use case (FR-2); then the founder in this conversation: do it on the Mac.
- Affected: DEC-004, DEC-008, REQ-005, AC-007 wait for the Mac team's folder mechanism; the engine build (REQ-001…REQ-004, REQ-006, REQ-007) stays here.
- Supplement: `folder-sharing-handoff-to-mac.md` (findings, a proposed `/host/<dir>` layout and C-2 change, the proposed "New shared folder" flow).
- Next action: the PTM brings it to the Mac PTM; here P-2b reruns with the `/host/<dir>` layout as Linux evidence for the Mac's decision.

### SR-004 — 808 merges first; folder rules leave this ticket

- Phase: Requirements (scope). Classification: Refinement (scope moved to another ticket; no new behavior).
- Trigger: the PTM, 2026-12-12: the Mac SD's order decision, confirmed by the founder: autobyteus-808 owns `computer-folders.ts`, the folder mechanism, C-2 and the Mac package's `hostFolders`, and merges into `personal` first; 27 adds no Linux roots; DEC-004 and DEC-008 out of 27; rebase onto 808 once merged; until then work against `/host/<dir>`; the mechanism is final only when the founder approves 808's design.
- Affected: UC-004 (Linux VM side only), REQ-004 (the VM sees the folders `start` receives), REQ-005 and AC-007 reworded (808's behavior works on Linux, checked live after the rebase), DEC-004 and DEC-008 withdrawn, Prerequisites (808), Scope. ASM-001…ASM-003 confirmed by P-2b run 2.
- Code to drop: none (the branch has ticket documents only, `git diff --name-only origin/personal...HEAD`).
- Approval: scope narrowed by the founder's own decision; no intended behavior of this ticket changed beyond moving its owner.
- Next action: the design spec for the Linux engine build, then classification and routing; implementation does not merge before 808 and the Mac rerun.

### SR-005 — 9p freshness (P-2c) and the design spec

- Phase: Design (evidence-only; no intended behavior changed). Classification: technical decision.
- Trigger: autobyteus-808's Solution Designer asked for a Linux measurement for its REQ-010 (a host change visible in a running computer within 5 s).
- Evidence: `evidence/P-2c/summary.md` (two real-VM runs on this machine, cleaned up).
  - Lima's default `fscache` serves stale contents for changed files (more than 30 s).
  - `mmap` is live (≈0.08 s) at 0.17 s per 100 MB.
  - Lima applies a changed 9p option one boot late.
- Affected: DEC-009 added (`mmap` on every 9p mount); `design-spec.md` written on SR-004 + DEC-009.
- Approval: not needed (no behavior change; it makes REQ-005 hold).
- Next action: the result to the Mac SD (copy to the PTM); classify and route the design.

### SR-006 — 808's planned C-2 form; one package version

- Phase: Design (alignment with 808). No intended behavior changed.
- Trigger: the PTM, 2026-12-12, with the 808 SD's answers:
  - P-2c settles REQ-010 on Linux (mmap);
  - the Mac delta (a)–(d) does not conflict with 808;
  - one package version for both changes;
  - C-2 planned form.
- The planned C-2 form, subject to the founder's approval of 808's DEC-004 and its review:
  - core owns each folder's place in the VM (`computer-folders.ts` `vmPathOf`, `/host<path>`) and sends `hostFolders: [{ path, writable, mountPoint }]`;
  - the package's one exported `mountPointOf(folder)` checks and returns it, called in `vmYaml`.
- Affected: `design-spec.md` (status, Data Contract, overlap check, Ownership Map, Reuse, Risks, walk UC-004). `extension.json` stays 1.0.0.
- Next action: the architecture reviewer gets the revised design spec.

### SR-007 — ARCH-REV-001 findings

- Phase: Design. Classification: Design Impact (the architecture reviewer, ARCH-REV-001, `design-review-report.md`). No intended behavior changed: REQ-002 already names the items and the one-line rule.
- AR27-001 (Medium): the host check's full step table in `design-spec.md` § The host check's steps:
  - the fixed order of facts;
  - the family rule (RHEL-like systems are `other`);
  - packages per family, including ssh (`openssh-client`, `openssh-clients`, `openssh`);
  - the text for a too-old QEMU (found and minimum versions, what to do);
  - the joining rule (one `run:` line at most);
  - six exact example texts;
  - test 3 rewritten to assert them;
  - the version probe bounded to 1 s (the reviewer's residual risk about the status budget);
  - "in /usr/bin" in the QEMU item (the reviewer's residual risk about `TOOL_PATH`).
- AR27-002 (Low): `computer-engine-live.e2e.test.ts` inventoried line by line, split into 808's rewrite and this ticket's Linux values. The suite also has macOS-only probes the review did not list, now named: Lima's cache folder, `virtualMachineCount`, `serialv.log`, `vmType`, `findmnt -t`, `ownedByMacUser`. The Linux R-F folder is created by the suite under `os.tmpdir()`; no personal path.
- Residual risk "Mac delta 2": already verified. The pinned Mac CLI archive (`d014808f…`) holds only `docker/docker`, checked with `tar -tzvf` on 2026-12-12.
- Next action: the architecture reviewer re-reviews.

### SR-008 — the part's size: a recorded exception

- Phase: Design. Classification: Design Impact from implementation. No behavior change.
- Trigger: the implementation engineer measured `computer-engine/server/index.mjs` at 491 non-empty lines today, about 600–620 after the design. That passes the 500-line limit, and the design did not address it.
- Decision: option (a), a recorded deviation in `design-spec.md` § Task Design Health. The contract §4 forces one self-contained module. Splitting it with a bundling step at pack time (option b) adds a build step and changes `pack.mjs` and the test imports for the same shipped file. The section order is kept as the compensation, and code review checks the exception against the record.
- 808 not merged yet: implementation builds against `ac4ed3d` on a local branch and rebases at 808's merge. Phase 2 live runs wait for the rebase. The PTM is asked to tell the implementation engineer when 808 merges.

- AR27-003 (Low, ARCH-REV-003 Pass): the citation is corrected. The rule is in contract §2 (`extensions.md:59`) with `packageFiles` (`extension-package.mjs:39-42`); "Node built-ins only" is the module's own header (`index.mjs:9`). §4 stays cited only where the server part's interface is meant (DS-001's Failed message).

### SR-009 — the founder rejected the `/host/<dir>` approach

- Phase: Mixed (a note on requirements and design). No requirement of this ticket changes.
- Trigger: the PTM, 2026-12-12. The founder said folders reach a computer only through an explicit, user-made list in the UI, not a VM that reads every top-level folder. 808 is revising its requirements with him. The PTM has told the implementation engineer not to build against `/host<path>` and to keep the seam.
- Check of this ticket:
  - REQ-004 and REQ-005 already say "the folders `start` receives" (mechanism-neutral). UC-004 and the Prerequisites are reworded.
  - The design keeps `vmPathOf` → C-2 → `mountPointOf` as the one seam. `/host` mentions are now marked as an example.
  - The 808 rows of the live-suite table wait for the approved mechanism.
  - The build table, pins, host check, 9p `mmap` and socket limit are unaffected.
- Facts sent to the PTM for 808: Lima refuses system paths as mount points (a place in the VM is still needed), and mounts are fixed at each boot (a folder added while the VM runs reaches it at the next engine start). The second is read in Lima's model and 770's design and measured for boots in P-2c; adding a folder to a running VM was not measured.
- Next action: wait for 808's approved mechanism; then revise the folder parts if its C-2 differs, and route as the rules say.

### SR-010 — 808's revised mechanism (draft) and P-2d

- Phase: Design (a note). Classification: within the escalation trigger. Only each folder's mount point comes from C-2, as SR-006 planned and ARCH-REV-002 passed, so no new architecture review.
- Trigger: the PTM, 2026-12-12, with 808's revised requirements (808 SR-003, a draft until the founder approves).
  - Option A is dropped.
  - `~/AutoByteus Shared` is always shared, writable.
  - Other folders are shared only through the user's list, with access "Can read" or "Can read and change".
  - C-2 is `hostFolders: [{ path, writable, mountPoint }]`, with `mountPoint` from core's `vmPathOf` under `/host`.
  - The package's `mountPointOf` returns `mountPoint` after checking it.
- Evidence: P-2d (`evidence/P-2d/summary.md`, Measured). A mount point with a space works on Linux 9p with the pinned image, because its cloud-init escapes it. Lima's own repair is virtiofs-only, and reading it alone had suggested a silent empty mount.
- Code: at the rebase `vmYaml` calls `mountPointOf`. No other change.
- Next action: wait for the founder's approval of 808. If the approved C-2 differs beyond each folder's mount point, the design goes back through review.

### SR-011 — evidence decisions for API/E2E round 1

- Phase: Evidence Decision. Neither the requirements' behavior nor the design changes.
- DEC-010: the vault-dependent cases (CMP-01…08, DSK-06/07).
  - (b), a keyless pairing and relay probe with a scripted provider stand-in, is required now.
  - (a), the founder provisioning the test vault, is requested through the PTM. With it, CMP and DSK-06/07 also run as written.
  - (c) is rejected.
- DEC-011: the Phase 2 clone at `/home/ryan-ai/hdd_drive/w`: on the HDD, test-owned, deleted afterwards.
- Follow-up FU-27-01 (low): after a refused Install, core's relayed message says "Install again" twice (770's composition around the host-check text).

### SR-012 — mixed recovery: 808 approved contract replaces draft (2026-12-12)

- Requirement Gap + Design Impact. PTM HOLD and Task revision; implementation IR-001 static delta; Mac 808 ARCH-REV-002/SR-018, CR-6, DEC-041, direct SR-023 correction. Prior Linux SR-002/004 + SR-010/011 assumed all-Read and accepted VM loss; architecture and code passes historical only. Draft → Ready → Approved for x64, old design Needs Revision.
- Intended behavior changed: UC-004/005, new UC-007…009, preserved UC-001…003/006; REQ-003…006,008/009, AC-003…007,010…013, QR-004, continuity and scope. DEC-012: Linux SD approved SR-012 under founder direction, user notice “I’ve approved Linux x64 requirements SR-012”, 2026-12-12. Adopt 808 approved requirements SR-016 with clarifications 1232126e22 and fd8519f495 (AC-004/005), flow SR-016 copy 507a322ab2 and approved mock 0ef290c6; no Linux product fork. DEC-006 remains open; DEC-010 suspended, DEC-007/011 retained.
- Rebuilt Linux requirements/ACs, investigation L1–5 and supplement inventory, design contract, paths, owners, size ceiling, scope, decommission and gates. Static `ir-001-delta-for-808.md` sent through PTM. No QEMU result on new basis. Data-contract notice to user “The revised start request carries …” (2026-12-12).
- Architecture Design Complete: design Ready for fresh review, Medium / High (bounded existing owners; material isolation, persistence, lifecycle and release risks). ARCH-REV-002/003 on Linux SR-007/008 and CRR-001 on IR-001 are not approval. Route and constraints in `handoff-architecture-review.md`. Need both landings and rebases before integrated work, review pass, safe AC-001 fixture plan and then real gates. Founder/808/Mac gates still apply.

### Pause after ARCH-REV-004 — no completed SR-013 or forward handoff

**FULL HOLD — 2026-12-12, PTM relaying 808 SD.** No further reviews (including architecture, source and test reviews), implementation, builds, tests, keyless, probes or rebases. 808 owns AR27-005 and AR27-006 including shared card/error paths; no separate prerequisite Task or Linux core fork. SR-025 is a draft only. Resume only after 808 merges and PTM relays its reviewed contract and both landing SHAs. Both rebases, reconciliation and renewed Linux review still required before integration; founder, 808 and Mac gates remain.

Linux SR-012 x64 requirements remain approved; design rejected at 9.2, three High findings. AR27-004 wording notes, recovery trace L6–9 and Case 2 edit are unreviewed work-in-progress, not a new baseline. PTM reports draft intentions only: restore rejected publication, cleanup warning after commit, atomic stamp/invalidation, clear stale update error on Install, card retry without data loss. Full hold delivered to architecture and code reviewers, implementation, API/E2E and delivery. Exceptions only.

### SR-013 — merged recovery and Linux evidence ruling (2026-12-13)

- Design Impact + evidence only. The preceding full pause ended on PTM RESUME after 808 merged. Linux ARCH-REV-004 on SR-012 (`2e77051eda`) failed 9.2, three High findings; see [report](design-review-report.md) and [round record](architecture-review-revision-record.md). No earlier pass carries over. Design Needs Revision → Ready for independent review, **not reviewed yet**.
- Intent unchanged. Linux SD x64 approval SR-012 / DEC-012, 2026-12-12 notice above still applies. No renewed product approval needed. M approved requirements SR-016 (merged header SR-028), same approved flow SR-016 and mock 0ef290c6. Technical basis includes M SR-025/027 and CR-6; [investigation](investigation-notes.md) L6–9 (old gaps) → L10–18 (actual landed owners). Verified workspace personal 631ac539d6 (code e57ac88c86), extensions main 43c5911aff and skills main a3a68369a0. Both branches rebased, W ff34f2395a before this round's documents; conflicting Linux parts of 44e7c5be51, c661d70 and 4230519 parked for selective recovery. Backups and PTM notice in L10.
- All UC-001…009 retraced. [Design](design-spec.md) DS-004/R1–3 correct installed vs fresh guidance (AR27-004, REQ-002/003/006, AC-006/013); C-D/C-J, DS-007 and recovery tables cover atomic marker, status/start, retry, restore and actual card actions after publication failures (AR27-005/006, REQ-008/009, AC-004/005/011/012). No shared core fork. See also docs/design-cases.md Cases 2 and 24. Revised v4 reader inventory, L-start/stop/update, 790-line exception, real checks and change scope. User informed “The merged contract requires version 4” (2026-12-13).
- [Requirements](requirements-doc.md) Prerequisites, approved references, Exact 808:AC-012 and DEC-013: under 808 DEC-041, Linux SD adopts 808 SD + PTMs’ evidence ruling for REQ-004/005, Linux AC-003/007 and 808:AC-001/004/005. User informed “The 808 owner accepted a two-start check” (2026-12-13). Test-owned HDD split, no privilege, live device proof and both inventories required. Prefix tests do not establish three real-path cases; carry the exact lines in [handoff](handoff-architecture-review.md) and release report. No real result or waiver.
- **Architecture Design Complete; Medium / High** (bounded package and adapters; grant isolation, retained data and update risk). Fresh architecture review now. L12 read-error and download risks escalated to PTM; Mac -819 owns both, no contract change expected. Package held until fixed hash, PTM clearance and reconciliation. No build/test in this round; all final Linux gates pending. DEC-006 remains open outside x64. No merge or release authorization. Route in handoff.

#### SR-013 review receipt · 2026-12-13

- Linux [ARCH-REV-005 report](design-review-report.md) and [round record](architecture-review-revision-record.md): **Pass** on `6e7e8e07fb`, Medium / High, 109.5/11 (10.0 rounded), minimum 9.5. AR27-004…006 resolved in design. Reviewer already delivered the primary handoff to Implementation. No reroute or new SR.
- AR27-007 Low: at Implementation’s request checked and refreshed only two citations (design lines 31 and 71): W `src/computers/computer-engine.ts:103–118`, M `design-spec.md:434–440`. No change of intent, design or approval. Unaffected static W documentation, unit tests and mechanical harness wiring only; API/E2E owns scenarios, assertions, fixtures and evidence.
- No Linux v4 execution result or run authorization. Mac -819 hold remains until PTM clearance, fixed SHA verification and reconciliation. DEC-013 and all founder/Mac gates continue. Carry into the release report:

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.

### SR-014 — Mac -792 A dependency reconciliation (2026-12-13)

- External landing check, not a Linux design revision. IR-002 open (W 361adc3aa0). [Investigation L19–20](investigation-notes.md) supersedes -819 attribution; Mac -792 A E d46741823d verified and rebased. [Reproduction and result](evidence/P-792A/finding.md). UC-001/005/009; REQ-008/009, AC-005/012. A1 unsafe for malformed no-image records (including incomplete v4), A2 changed-only selection supported. No real VM or acceptance claim.
- Status update to [Prerequisites](requirements-doc.md) and [design header](design-spec.md) only. X64 SR-012 DEC-012 approval and SR-013 ARCH-REV-005 unchanged. No new data contract. **Blocked — external prerequisite**: PTM/Mac blocked Linux build and publication; wait for corrected Mac SHA and clearance before shared port. Verify/rebase safely, repeat both independent checks, reconcile SR-013; return material differences for review. DEC-013 and release conditions unchanged. No forward to implementation yet.

### SR-015 — independent corrected-landing receipt (2026-12-13)

- PTM requested scoped E rebase and SR-014 reproduction only. [Investigation L21](investigation-notes.md), [receipt](evidence/P-792A/corrected-landing.md) and [log](evidence/P-792A/331725ecd9.txt): corrected E 331725ecd9, 6/6 formerly destructive cases now refused, 2/2 expected clears, 7/7 previous refusals retained, 16/16 selections correct. No remaining exception within this reproduction. A1/A2 isolated findings cleared.
- UC-001/005/009, REQ-008/009, AC-005/012. Prerequisite and design status notes only. X64 approval SR-012, design SR-013 ARCH-REV-005 unchanged. No approval of a Linux port or runtime result. One result to PTM; wait for explicit reconciliation and clearance, maintain DEC-013 and founder/Mac gates.

### SR-016 — bounded resumption, no change of intent or architecture (2026-12-13)

PTM relayed founder/Mac direction to resume the existing x64 assignment at E 331725ecd9 only. Approval SR-012, design SR-013 ARCH-REV-005 and IR-002 ownership unchanged. No repeated review or new implementation package. [Execution gate](handoff-execution-gate.md) and [run request](real-run-request.md) supersede earlier holds and DEC-011 location exception. DEC-014 and L22: all test scratch, including any clone, inside ab27 only; verify real ownership and socket lengths or stop. Gate notes updated in requirements, design and historical architecture handoff. No new product behavior or reapproval. The initial port-only gate did not authorize VM runs. The separate DEC-015 below now applies.

PTM space clarification in this round (L23): 25 GB = **25,000,000,000 bytes**, all simultaneous scratch combined. No overlapping clones, no SSD. Port/build owner informed. This is a hard ceiling, not a requirement, additional provisioning or approval for live work.

Final gate DEC-015: founder YES via Mac and Linux PTMs on 2026-12-13 (L24), then explicit confirmation of both guest-only privilege and successive machines. The brief clarification hold is superseded. Only after team gates, under the exact execution handoff. No new design route, product approval, merger or release. Preserve immediate stop and separate milestone reporting.

DEC-014/015 preflight clarification (L25, 2026-12-13, API/E2E request after CRR-003). Evidence Decision: Mac PTM via Linux PTM lifted the temporary holds for incidental /tmp tmpfs internals only and three exact AC-002 command-limit fixtures. Apply [execution gate](handoff-execution-gate.md) including monitored 256,000,000-byte host swap growth stop. No new UC, changed AC, accepted gap, reapproval or design review; preserve all evidence requirements and report genuine timeouts immediately. FU-27-02 still open. No live result.

### SR-017 — Linux evidence limits, 2026-12-13

- API/E2E W 83ff948238: [L26](investigation-notes.md), [DEC-016…018](requirements-doc.md), [decision and next steps](handoff-evidence-sr017.md). Linux SD within DEC-014/015, PTM confirms both affected node images held for Mac ruling, equivalence and peak. Only unaffected checks. Chrome renderer separate from full Electron; synthetic relay input in memory only, actual guest pairing still required. User informed of browser and image limits. No widening of approval or acceptance of unproven checks.
- SR-012 x64 requirements, SR-013 design and ARCH-REV-005 unchanged. No revised requirements, code or new design review. Source pass CRR-003 on IR-003 does not waive FU-27-02 or replace live results. DEC-006 remains open. Decision returns to API/E2E.

### SR-018 — 2026-12-13 · Linux guest startup

First SKL-L1 stopped before Install returned, no causal finding or accepted runtime result ([L27](investigation-notes.md)). Founder directly assigned in-scope technical decisions to solution designer; PTMs closed duplicate question. Linux SD DEC-019: one monitored diagnostic retry after teardown, unchanged stop/report gates. DEC-018: 808 accepts method only with full hash comparison, network and budget gates outstanding. [Handoff](handoff-evidence-sr018.md) to API/E2E. No product, design, review or release change, no fresh approval needed. SR-012/013 and CRR-003 apply to unchanged reviewed source. Keep FU-27-02 open.

### SR-019 — 2026-12-13 · Linux QEMU boot description · Design Impact

[API-11b paused](api-e2e-execution-coverage-report.md) W ebd7337685; second observed guest wait-online failure, not a second attempted code correction. L28 traces the omitted Ubuntu template parameter through real pinned Lima and records [P-19](evidence/P-19-lima-validation.md), not a boot result. [Design](design-spec.md) adds the setting to the three Linux VM description paths via the single writer inherited from Mac -792 Part A2. Mac owns main; verify its exact merge and reconcile, no parallel edits. Earlier ARCH-REV-005, IR-003 and CRR-003 do not cover the change.

REQ-001/003/004/005/008/009, QR-003. DEC-020: same proof and safety boundaries, no unchanged retry. No change to approved SR-012, 808 flow, user-facing behavior, v4 or retained state; no renewed approval required. DESIGN case 21 updated. [Review handoff](handoff-architecture-sr019.md) and [execution gate](handoff-execution-gate.md) supersede earlier run instructions. No waiver or release. FU-27-02 stays with Mac -822.

### SR-020 — 2026-12-13 · Landing receipt only

[ARCH-REV-006](architecture-review-revision-record.md) passed SR-019; Linux SD [verified and rebased](evidence/P-20-792-A2-rebase.md) E on PTM-relayed A2 c279b6aa56 → Linux 612257306e. L29: same shared stanza for x64 with no second edit. REQ-001/003/004/005/008/009, QR-003; no acceptance or scope change to SR-012, no revision of the reviewed design or duplicate route. [Execution gate](handoff-execution-gate.md) and [A2 notice](handoff-implementation-a2-clearance.md) lift only the waiting condition. Fresh checks and independent source review before API/E2E. No claim of Mac or Linux runtime proof or release authority.

SR-020 supplement (L29): [Part A isolated checks repeated on A2](evidence/P-792A/part-a2-recheck.md), 31/31; separately Mac owner reports vz first/update success. No design, approval or routing change; Linux KVM checks remain required.

### SR-021 — 2026-12-13 · First-boot evidence

DEC-021, [L30](investigation-notes.md) and [observer handoff](handoff-evidence-sr021.md): for API-11 the expected skip is evidence, not a failed service or permission to ignore one. Record it directly and keep the original real Install, networking and upgrade proof. REQ-001/003/009. SR-012 intent, SR-019 design, ARCH-REV-006 and DEC-020 unchanged; no reapproval or replacement source route. Only after routed independent source Pass, no execution now.

### SR-022 — 2026-12-13 · Desktop pull evidence under STOP

[DEC-022](requirements-doc.md), [L31](investigation-notes.md), [P-22](evidence/P-22-registry.md) and [API handoff](handoff-evidence-sr022.md). After the API-11c verified stop, arrange the same isolated environment once with pre-positioned failure observations; keep the real pull and exact paired proof. Failure remains distinct from untested rows. REQ-001/004/005; SR-012 x64 approval, SR-019 ARCH-REV-006 and IR-004 CRR-004 unchanged. No reapproval, design revision, bypass of failure-origin review or new permission. Core diagnostics follow-up only; root cause, working desktops, DEC-013, upgrade and -822 gate still open.

### SR-023 — 2026-12-13 · Safe execution before desktop evidence

[DEC-023](requirements-doc.md) and [L32](investigation-notes.md): [API/E2E local fix and inert proof](handoff-evidence-sr023.md) only. CRR-005 found separate loss of supervision, not a proven cause for API-11c. Require independent protection and exit evidence even on loss of the controlling process. Preserve the original unresolved failure, partial startup evidence, all DEC-013 and networking requirements and the open -822 gate. No new real run, waiver or speculative source change. SR-012 x64 REQ-001/004/005, SR-019 ARCH-REV-006, IR-004 CRR-004 unchanged. No reapproval or repeat design review.

SR-023 addendum: API-16 failed at scalar indexing before releasing inert work; see L32 and [correction](handoff-evidence-sr023.md). Verified disposal, one corrected inert proof only. No live authority.

### SR-024 — 2026-12-13 · Guarding loss of the actual launcher

[DEC-024](requirements-doc.md) and [L33](investigation-notes.md): [execution proposal](handoff-evidence-sr024.md). The six corrected controls depend on their collector surviving. The current tool's application scope is not a private runner. Preserve STOP; ask only about transient user-manager contact for a dedicated process group, not about the technical retry. No service installation, reduced proof, additional budget or automatic live retry. API-REV-001 Fail and CRR-005 Blocked stand. No product change: SR-012 x64 REQ-001/004/005 approved, SR-019 ARCH-REV-006 and IR-004 CRR-004 unchanged. Execution approval hold; no implementation or review routing.

**SR-024 hold resolved, 2026-12-13.** User “ask it to continue downloading” directly in response to the stated temporary-group blocker. DEC-024 updated with this limited authority; no blanket service access. [API-16 handoff](handoff-evidence-sr024.md), outer-loss proof first. Preserve one requested real download retry, not yet a live clearance. No approval or review change to the software.

SR-024 base addendum: local incoming-only W merge a1f39bf234, personal de78c96233 (TESTING.md guidance only). L33 records scope, preservation and rerun plan. No change to DEC-024, approval or prior results.

SR-024 inert receipt addendum: s24 failed on duplicate event key after survivor alert. L33 and DEC-024 handoff record disposal and one isolated serialization correction/proof. No product, review or live clearance change.

### SR-025 — 2026-12-13 · One monitored desktop retry

[DEC-025](requirements-doc.md), [L34](investigation-notes.md), [instructions](handoff-evidence-sr025.md). SD decision under L27 and direct user request L33. Approved SR-012 x64 REQ-001/004/005, SR-019 ARCH-REV-006 and IR-004 CRR-004 unchanged. Actual foreground control proof permits a tightly scoped real run, not acceptance of missing tests. Keep API-REV-001 Fail and CRR-005 Blocked distinct from the upcoming evidence; no product change, new review waiver, broader validation or follow-up closure.

SR-025 pre-dispatch addendum: compile and controller setup failures recorded at L34. Actual product runner did not start. SD requires one mapping correction with populated guard-path checks before the single outstanding product attempt. Same DEC-025 scope and stop limits.

### SR-026 — 2026-12-13 · Identify Lima helpers without accepting an unverified VM

[DEC-026](requirements-doc.md), [L35](investigation-notes.md), [handoff](handoff-evidence-sr026.md). Technical recovery in original bounds under L27 and L33, not an automatic retry. Prior real suite stopped before any desktop fetch. Require isolated guard proof and budget decision before any replacement. SR-012 x64 REQ-001/004/005, SR-019 ARCH-REV-006 and IR-004 CRR-004 unchanged. No revised product behavior or acceptance; API-REV-001, CRR-005 and FU-27-02 unresolved.

### SR-027 — 2026-12-13 · Private readiness command · Design Impact

[Investigation L36](investigation-notes.md) separates the unverified PID from the proven plugin discovery path. [DEC-027](requirements-doc.md) by Linux SD, 792 SD agrees shared implementation, user informed of private server-version mechanism. SR-012 x64 DEC-012 approval and all 808 inputs stand. No new Product/UI, stored state or scope. [Design](design-spec.md) revises DS-001/002/007 and proof; W design case 21. Prior ARCH-REV-006 for SR-019 and IR-004 CRR-004 source Pass are not reviews of this correction. [Independent architecture renewal](handoff-architecture-sr027.md), then scoped implementation, source review and protected API proof only under the [current execution gate](handoff-execution-gate.md). No superseding API pass or DR. API-REV-001 Fail, CRR-005 Blocked, FU-27-02 and F27-IMAGE unresolved. No waiver. DEC-028 extra time alone needs founder decision; no additional work time assumed.

**SR-027 review receipt · 2026-12-13.** [ARCH-REV-007](design-review-report.md) / [revision record](architecture-review-revision-record.md) on W ace80a3727: Pass, 109.5/11 (10.0 rounded), one Low AR27-008. Corrected the queue wording only against E 92ba78f9c1:700–721,793–801. No design, behavior or approval change. Reviewer already routed to implementation with HOLD. 236/240 + 1 minute SD record = 237/240. DEC-028 pending; no further execution, duplicate handoff or release.

### SR-028 — 2026-12-13 · Time extension on the existing review route

Founder directly answered the bounded time question in this conversation (L37 / DEC-028); SD confirmed +60 active minutes, not a budget reset. [Gate](handoff-execution-gate.md), [notice](handoff-implementation-sr028.md). No change to SR-012 intent, SR-027 design, ACs, 808 supplements, Medium / High or ARCH-REV-007 Pass. AR27-008 editorial correction recorded. Proceed with scoped implementation and independent source review. No old-build retry, new acceptance, release or supersession of API-REV-001, CRR-005 or FU-27-02. Live evidence decision follows changed source review.

### SR-029 — 2026-12-13 · Changed readiness check, real Linux proof

[DEC-029](requirements-doc.md) by Linux SD within L27/L37 authority. [L38](investigation-notes.md): IR-005 E d633531330, CRR-006 source Pass and sufficient conditional budget. [Handoff](handoff-evidence-sr029.md) and [gate](handoff-execution-gate.md). No change to SR-012 intent, SR-027 design, ARCH-REV-007, 808 supplements or scope. No clearance for unrelated suites, old package or second trial. Preserve API-REV-001, CRR-005, F27-IMAGE, supervision evidence, FU-27-02 and pending test review. No DR or release authority.

### SR-030 — 2026-12-13 · API-11g parent classification and remaining authority

[Evidence L39](investigation-notes.md), [DEC-030](requirements-doc.md), [method](handoff-evidence-sr030.md), [gate](handoff-execution-gate.md). No change to SR-012 x64 intent, SR-027 design, ARCH-REV-007 or IR-005 CRR-006 source Pass. API-11g's guard covers Lima but not the package's own Node version call. The actual rejected parent was not recorded. No completed install assertion, desktop or paired proof. After the hold in b55ab1deeb, founder directly answered the scope question by directing continuation (L39). SD clears one replacement within existing time only after exact role and safety preflight. No automatic retry or added minutes. Prior API-REV-001, CRR-005 and FU-27-02 stand. No waiver or release.

### SR-031 — 2026-12-13 · Linux host swap limit

[DEC-031](requirements-doc.md) by Linux SD, [L40](investigation-notes.md), [blocked assessment](handoff-blocked-sr031.md) and [gate](handoff-execution-gate.md). DEC-030 consumed before any guest proof. No unchanged retry: no current safe execution authority or sufficient time. No change to SR-012 x64 intent, SR-027 design, ARCH-REV-007 or IR-005 CRR-006 source Pass. API-REV-001, CRR-005, FU-27-02 stand. No waiver or release. Return to caller for the external safety prerequisite.

### SR-032 — 2026-12-13 · Linux monitor independence

Founder directly instructed Linux SD to disregard the Mac-suggested swap threshold (L41); [DEC-032](requirements-doc.md) and [gate](handoff-execution-gate.md) now require monitoring only for this counter. [Notice](handoff-evidence-sr032.md). Keep other safeguards. No changes to SR-012 x64 intent, SR-027 design, ARCH-REV-007 or IR-005 CRR-006 source Pass. DEC-030 remains spent; prior API-11h, API-REV-001, CRR-005 and FU-27-02 stand. Time and run authority still separate.

### SR-033 — 2026-12-13 · Linux validation resumes

[DEC-033](requirements-doc.md) by Linux SD on founder's direct instruction L42, [current notice](handoff-evidence-sr033.md), [gate](handoff-execution-gate.md). Replaces SR-031/032 execution hold only. No new behavior or design, SR-012 x64 and SR-027 Medium / High ARCH-REV-007, IR-005 CRR-006 source Pass stand. API-REV-001, CRR-005, FU-27-02 and F27-IMAGE unresolved. No automatic retry after genuine failures, acceptance or release authority.

### SR-034 — 2026-12-14 · RLY-02 pairing diagnostic

[L49](investigation-notes.md), [DEC-034](handoff-evidence-sr034.md). The computer node cannot reach the host node from its guest container. Code and pinned Lima analysis say `host.docker.internal` should resolve; the failing step is unknown. One held diagnostic is cleared. A design revision follows its result, with independent architecture review because it touches shared server and engine code.

### SR-035 — 2026-12-14 · RLY-02 intermittent, H1 measurement

[L50](investigation-notes.md), [DEC-035](handoff-evidence-sr035.md). DIAG-02 paired, so RLY-02 is intermittent. H1 (DNAT conntrack race plus 5 s glibc retry, equal to the 5 s probe budget) is to be measured, together with candidate mitigations, before the design revision.

### SR-036 — 2026-12-14 · DI-27-pair

[L51](investigation-notes.md), [design](design-spec.md), [review handoff](handoff-architecture-sr036.md). The DNS hypothesis is not supported, and the cause of the single RLY-02 miss is not established. The design makes computer pairing tolerate a transient miss (at most 3 attempts with the same unconsumed grant, only for `PAIR_ADDRESS_UNREACHABLE`) and report each address's failure reason. Approved intent SR-012 (AC-002) is unchanged.

**SR-036 revision, 2026-12-14 (ARCH-REV-008 Fail, 9.4).** AR27-009: `pair(session, peerName, signal?)`; the kept start passes its signal (computer-kept.ts:333 is added to the files); the temporary start runs the retry to its bound, then the existing removed-while-starting handling applies. AR27-010: closed `PairAddressFailure {address, code (existing codes), reason?, message}` from the probe's own error, with one fallback and examples per source including relay-unavailable; the details type gains `refusedCode` and `addresses`, with peer-input validation; GraphQL extensions carrying them is stated. AR27-011: edges listed. Intent unchanged.

### SR-037 — 2026-12-14 · CR27-003 and C2 (CRR-007 Fail 9.7, Design Impact)

[L52](investigation-notes.md), [design § SR-036, SR-037 revision](design-spec.md), [code review](code-review-report.md) (W 62b5ac2edd), [review handoff](handoff-architecture-sr037.md). SR-036 Change 1 gave per-address reasons "on every path into `receivePair`". The request-ID form is open to anyone who reaches the node (exempt route), so the reasons would be an address-classification oracle for that node's loopback and LAN. Revision: `receivePair` answers with reasons only on the grant form, whose grant the node's owner made for exactly that node. The request-ID form returns the exact fixed 409 from before SR-036, with no `addresses` and no log. C2: a complete known-code record replaces the cast in `refusalDetails`; an unknown code drops `addresses` and keeps `refusedCode` and the message. The retry, cancellation, files and edges are unchanged; this round changes only peer-pairing.ts and its tests. Approved intent SR-012 (AC-002) is unchanged; no renewed approval. Design case 54 added to docs/design-cases.md. Follow-up FU-27-07 records the pre-existing probe on the request-ID form. Classification Small, High.

**SR-037 review, 2026-12-14:** ARCH-REV-010 Pass 10.0, all categories 10, no open findings ([design-review-report.md](design-review-report.md)). The reviewer recorded that ARCH-REV-008/009 missed the open request-ID form. The reviewer handed off to /implementation_engineer.

### SR-038 — 2026-12-14 · DEC-037, three-node startup on the HDD

[L53](investigation-notes.md), [DEC-037](handoff-evidence-sr038.md). API/E2E stopped on `pairing-requests-real-servers`: three built servers were never healthy in 120 s. The SD measured the cause: concurrent first-start Prisma/SQLite migrations, disk-bound on the rotational scratch disk, with all three healthy at about 180 s. It is not a stall, and the startup path includes no SR-036/037 code. Decision: the primary RLY retest proceeds. The 661 test runs once from an uncommitted copy with only its deadlines at 600 s, and `node-access-model` the same way if it fails the same way. The committed file on the HDD host goes to FU-27-11, urgent, sent at once. Requirements and design are unchanged.

### SR-039 — 2026-12-14 · DEC-038, RLY-06 restart port

[L54](investigation-notes.md), [DEC-038](handoff-evidence-sr039.md). After the retest's RLY-01…05 passed (RLY-02 five times), RLY-06's "after the node's restart" turn got no reply and reached neither the relay nor the provider. Cause: the test host restarted on a new random port, while a kept computer keeps the host address from its first pairing (computer-kept.ts:331–336). The desktop app's port is fixed, so the product never does this. Decision: fix the harness (same port on RLY-06's restart, asserted) and rerun from RLY-06. A host whose address truly changes is FU-27-12. Requirements and design are unchanged.

### SR-040 — 2026-12-14 · Closing the evidence after DR-001

[DEC-039/040](handoff-evidence-sr040.md). Delivery merged origin/personal 5b7bc71aea (f5f9e4695e) and blocked finalization on four items. DEC-039 (SD): rerun the relay suite where autobyteus-344 meets the Linux VM (computer node image, kept runtime install, temporary flag). Prove the partial AC parts by cited tests where the code is not Linux-specific, by E tests or a live step where it is, otherwise Not proven to the SD. One final report, API-REV-003, with the evidence copied into the ticket. DEC-040 (QR-001, 34.3 and 31.9 s against 30 s from a stopped engine, VM boot on the HDD): Needs user, recommendation A (keep 30 s, record the HDD result, follow up on SSD). Merge authorization was asked of the founder in the same message.

### SR-041 — 2026-12-14 · DEC-041 after DR-002

[DEC-041](handoff-evidence-sr041.md). Delivery DR-002 (base 81bc988980, API-REV-003 standing) asked for AC-006 and QR-003. AC-006: the refusal logic is proven, and the real probe's negative outcomes are accepted as a bounded, untested risk (four direct calls with errno mappings). QR-003: the cached Install time (about 87 s) plus 963.7 MB of downloads meets 5 minutes at about 36 Mbit/s or faster; a timed real-connection Install stays unproven. Still with the founder: DEC-040 and the merge authorization.

**SR-040/041 close, 2026-12-15.** The founder answered DEC-040: "You are responsible for that it works on current machine; if it works on current machine then work is done; you report project task manager." QR-001 is accepted as measured on this machine. The work is complete on this machine. The result and the unsent follow-ups FU-27-04…07, 12 and 13 went to /project_task_manager ([handoff-result-ptm.md](handoff-result-ptm.md)). Push, the Mac parity check, merge and release stay behind the founder's word through the PTM (Task constraint 5); delivery DR-002 holds until then.

**SR-042 note, 2026-12-15 (DEC-042).** The founder authorized finalization of the x64 work: "If it works on current machine then we could finalize actually." linux-arm64 (AC-008) is to be tested by the Mac in a VM, which the PTM arranges. Sent to /delivery_engineer (finalize, no release, tell the PTM before the merge) and to /project_task_manager (the arm64 request to the Mac).
