# Architecture Review Revision Record — autobyteus-808

### ARCH-REV-001 — Round 1: SR-017

- Canonical design review report: `tickets/in-progress/autobyteus-808-share-any-folder/design-review-report.md`
- Review round and trigger: round 1; Architecture Design Complete, SR-017 @ `cc2ac38877` (Large / High)
- Triggering role, report path, and finding IDs: Solution Designer; `architecture-handoff.md`
- Relevant solution revision IDs: SR-017 (design), SR-016 (approved requirements)
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed in the review result: first result. The contract, persistence decisions, ownership, folder security model and dependency direction pass; module reachability checked with a TypeScript import parser (no new edge closes a cycle). Walks against the code found undecided rules around kept computers.

#### Prior Finding Resolution

N/A (first round).

- New or remaining finding IDs:
  - AR-001 (Medium, Design Walk): a kept start in flight when an engine stop (Restart now, Off, start sweep) moves its record to `stopped`; the state-only CAS (`updateStarting`, `computer-manager.ts:508-516`) passes for a second start of the same computer. Needs a start generation per kept record and walk rows (MP-1).
  - AR-002 (Medium, Design Walk): Delete when the engine cannot start (Off, provider unavailable): no rule (MP-2). Option: drop the record and leave container/volumes to `removeLeftovers(keep)`.
  - AR-003 (Medium, Data-Flow Spines): DS-016 forgets kept computers at the stopping notice for `remove`; a Remove whose stop fails (770's `EXTENSION_STOP_FAILED`) then loses them (MP-3). Forget on the existing successful-Remove notification.
  - AR-004 (Low, Dependency Graph): the row `shared-folders.ts → computer-manager.ts` (type) contradicts the `onRemoved` listener and closes a type-import cycle; C-B's "same step".
  - AR-005 (Medium, Design Walk): REQ-020's "told before he confirms" is met only in Edit; the list's access change and Remove rebuild kept computers without notice.
- Material classification changes: none
- Score change and the resolved or new findings behind it: N/A → 9.6 (Data-Flow Spines 8, Dependency Graph 9.5, Design Walk 8)
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: Lima and `/host/r|w` mount points (final Mac run); the image path of the in-place update (package tests); implementation notes 1–3 in the report.

### ARCH-REV-002 — Round 2: SR-018, answers ARCH-REV-001

- Canonical design review report: `tickets/in-progress/autobyteus-808-share-any-folder/design-review-report.md` (section "Round 2: SR-018 Resolution Review")
- Review round and trigger: round 2; SR-018 @ `507a322ab2`
- Triggering role, report path, and finding IDs: Architecture Reviewer (ARCH-REV-001: AR-001…AR-005)
- Relevant solution revision IDs: SR-018 (DEC-038), SR-017
- Prior authoritative decision: Fail (ARCH-REV-001)
- Current authoritative decision: Pass
- What changed in the review result: every finding is resolved by a stated rule and walk rows; the planned graph has no cycle; `ExtensionManager` is now unchanged. Checked against code: `docker rm` tolerates "No such container" (`computer-docker.ts:109-113`); `onRemoved` fires only after a successful Remove (`extension-manager.ts:68, 170`).

#### Prior Finding Resolution

| Finding | Status | Evidence |
| --- | --- | --- |
| AR-001 | Resolved | C-B "Start generation"; DS-008 waits for the previous sequence before its first Docker call; `COMPUTER_START_INTERRUPTED`; `applied = null` across a rebuild; walk rows |
| AR-002 | Resolved | DS-011 never starts the engine; leftovers via `removeLeftovers(keep)`; walk rows (Off, start in flight) |
| AR-003 | Resolved | DS-016 stops kept on every stop; DS-016b forgets on `onRemoved`; C-H `reason` withdrawn |
| AR-004 | Resolved | Forbidden row; `SharedFolderRemovedListener` owned by `shared-folders.ts`; C-B reworded |
| AR-005 | Resolved | DEC-038 texts in the access menu and the Remove dialog |

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: 9.6 → 10
- Recommended recipient: Implementation Engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: implementation notes 4 (an ended sequence notices the end in its non-Docker waits) and 5 (`engineRemoved` never rejects); Lima and `/host/r|w` mount points (final Mac run); the in-place update's image path (package tests).

### ARCH-REV-003 — Round 3: SR-025, update-failure recovery

- Canonical design review report: `tickets/in-progress/autobyteus-808-share-any-folder/design-review-report.md` (section "Round 3: SR-025 Delta Review")
- Review round and trigger: round 3; SR-025 @ `dd98ab1d03` (Architecture Design Complete, Large / High), from the Linux team's review of the shared contract (AR27-005, AR27-006), confirmed in 808's code
- Triggering role, report path, and finding IDs: Solution Designer; `architecture-handoff.md` "Round 3: SR-025"
- Relevant solution revision IDs: SR-025 (DEC-043)
- Prior authoritative decision: Pass (ARCH-REV-002)
- Current authoritative decision: Pass
- What changed in the review result: the delta was walked against the package (`index.mjs` at `d2bf61e`) and core (`swapIn`, `install`, `runInstall`, the item, the start sweep): every crash point of the in-place update leaves a valid stamp that certifies no replaced program and converges on the next `install`; no path reaches the VM-deleting `setUp`/`clearUnfinished` from a kept machine; each `swapIn` outcome leaves a state the next Update or Install converges from; the texts hold in both outcomes.

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: 10 → 10
- Recommended recipient: Implementation Engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: implementation notes 6 (marker before the first `placeProgram` or VM start) and 7 (a double publish failure shows Install without the failure line); the real-VM runs wait for the SR-025 build.

### ARCH-REV-004 — Round 4: SR-027, extension contract version 4

- Canonical design review report: `tickets/in-progress/autobyteus-808-share-any-folder/design-review-report.md` (section "Round 4: SR-027 Delta Review")
- Review round and trigger: round 4; SR-027 @ `efa4fc5d82` (Architecture Design Complete, Large / High), from delivery DR-003 (released apps v1.5.16-beta.6…8 support contract `[1, 2, 3]` and would install a version-3 engine that refuses every start)
- Triggering role, report path, and finding IDs: Delivery Engineer through the Solution Designer; `release-deployment-report.md`, `evidence/delivery/published-host.log`
- Relevant solution revision IDs: SR-027 (DEC-045)
- Prior authoritative decision: Pass (ARCH-REV-003)
- Current authoritative decision: Pass
- What changed in the review result: checked at tag `v1.5.16-beta.6` that an unsupported `contractVersion` is refused as `newerAutoByteus` first (`extension-availability.ts:23`) and that the role rule gives a below-minimum description no role (`extension-description.ts:94`); version 4 is the change DESIGN.md rule 9's second exception requires; no other 808 change needs the boundary; the proof set covers released apps, this app and the Linux build. My rounds 1–3 accepted SR-017's "contract v3 unreleased" without checking the released apps either.

#### Prior Finding Resolution

None open.

- New or remaining finding IDs: none
- Material classification changes: none
- Score change and the resolved or new findings behind it: 10 → 10
- Recommended recipient: Implementation Engineer (primary); Solution Designer (informational)
- Remaining risks or uncertainty: implementation note 8 (find every engine fixture by search; the packer's check to `>= 4`); the delivery check re-run on the three tags and the real-VM mounts on the final pair are the proof.
