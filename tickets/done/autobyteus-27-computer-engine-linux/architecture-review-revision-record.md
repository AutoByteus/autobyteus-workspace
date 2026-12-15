# Architecture Review Revision Record — autobyteus-27 Computer Engine on Linux hosts

## Revision Index

| Revision ID | Review Round / Trigger | Related Solution Revision IDs | Prior Decision | Current Decision | Score (overall; lowest category) | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- | --- |
| ARCH-REV-001 | Round 1: SD handoff (SR-005), revised to SR-006 during the round | SR-004, SR-005, SR-006 | N/A | Fail (Design Impact) | 9.8; Design Walk 8 | AR27-001, AR27-002 |
| ARCH-REV-002 | Round 2: SR-007 | SR-007 | Fail | Pass | 10; all 10 | AR27-001, AR27-002 (resolved) |
| ARCH-REV-003 | Round 3: SR-008 (file-size deviation) | SR-008 | Pass | Pass | 10.0; Owner-To-File Mapping 9.5 | AR27-003 (new, Low) |
| ARCH-REV-004 | Round 4: renewed Linux x64 review for 808 + CR-6 | SR-012 | Pass | Fail (Design Impact) | 9.2; Data Contract And Persisted Data, Data-Flow Spines, Design Walk 7 each | AR27-003 resolved; AR27-004, AR27-005, AR27-006 new |
| ARCH-REV-005 | Round 5: post-rebase v4 recovery, Mac -819 hold and DEC-013 | SR-013 | Fail | Pass | 10.0 rounded; Use Cases And Behavior Basis 9.5 | AR27-004…006 resolved; AR27-007 new Low |
| ARCH-REV-006 | Round 6: DI-27-boot after API-11b, pinned Lima guest description | SR-019 (approved SR-012, prior design SR-013, evidence SR-014…018) | Pass | Pass | 10.0; all 10 | AR27-007 resolved; none open |
| ARCH-REV-007 | Round 7: DI-27-probe, private guest readiness after API-11f | SR-027, SR-012 approval; SR-020…026 evidence | Pass | Pass | 10.0 rounded; Data-Flow Spines 9.5 | AR27-008 new Low |
| ARCH-REV-008 | Round 8: DI-27-pair, computer pairing retry and per-address reasons after RLY-02 | SR-036; SR-012 approval; SR-034…035 evidence | Pass | Fail (Design Impact) | 9.4; Data Contract, Interface Boundaries, Owner-To-File Mapping, Design Walk 8 each | AR27-008 resolved; AR27-009, AR27-010 new Medium; AR27-011 new Low |
| ARCH-REV-009 | Round 9: SR-036 revised for ARCH-REV-008 | SR-036 (revision W 9006a4e090); SR-012 approval | Fail | Pass | 10.0 rounded; Use Cases And Behavior Basis 9.5 | AR27-009, AR27-010, AR27-011 resolved; AR27-012 new Low |
| ARCH-REV-010 | Round 10: SR-037 after CRR-007 (CR27-003 High, C2) | SR-037 (W b1ce433456), revising SR-036; SR-012 approval | Pass | Pass | 10.0; all 10 | AR27-012 resolved; none open |

## Revision Entries

### ARCH-REV-001 — Initial review of the Linux engine build (SR-006)

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md`
- Review round and trigger: round 1. The Solution Designer handed off SR-005, then sent SR-006 (808's planned C-2 `mountPoint` owned by core; one package version) during the round. The round reviewed the design spec at `113fd2e16f`.
- Triggering role, report path, and finding IDs: Solution Designer, `handoff-architecture-review.md`; N/A.
- Relevant solution revision IDs: SR-004, SR-005, SR-006.
- Prior authoritative decision: N/A.
- Current authoritative decision: `Fail` (Design Impact).
- Baseline established:
  - behavior basis confirmed: UC-001…UC-006 against the package @ `ac4ed3d` and core @ `a8d348cd22`;
  - module graph built with the TypeScript parser: the part is a leaf, and no edges are added;
  - SR-006 settles the folder's place in the VM with one owner (core's `vmPathOf`);
  - the computer images are verified multi-arch (amd64 included).

#### Prior Finding Resolution

None.

- New or remaining finding IDs:
  - AR27-001 (Medium, Design Walk): no step designed for a missing `ssh` client or a QEMU older than 6.2 (REQ-002, AC-006, UC-002);
  - AR27-002 (Low, Owner-To-File Mapping): the live-suite inventory leaves the CEL-03 macOS probes and the Linux R-F folder location unclear.
- Material classification changes: none (Medium / High kept).
- Score change and the findings behind it: baseline. Category 11 is 8 (AR27-001); category 9 is 9.5 (AR27-002).
- Recommended recipient: Solution Designer.
- Remaining risks or uncertainty:
  - 808's C-2 is final only after the founder approves 808's DEC-004 and 808's review;
  - DEC-006 (arm64);
  - the residual risks listed in the report.

### ARCH-REV-002 — SR-007 resolves AR27-001 and AR27-002

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md`
- Review round and trigger: round 2. SR-007 from the Solution Designer, branch head `db1d1895da`.
- Triggering role, report path, and finding IDs: Solution Designer; `design-spec.md` § The host check's steps and the live-suite table; AR27-001, AR27-002.
- Relevant solution revision IDs: SR-007.
- Prior authoritative decision: `Fail` (ARCH-REV-001).
- Current authoritative decision: `Pass`.
- What changed:
  - the host check's full step table (`HOST_STEPS`) with six exact texts;
  - the live suite inventoried line by line, split between 808 and this ticket.

  The behavior basis is unchanged. The module graph from ARCH-REV-001 still applies: the base did not change, and no edge was added.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-001 | Open (Medium) | Resolved | SR-007 | § The host check's steps sets the facts, the family rule, the packages with `ssh`, the too-old text with the found version, and the joining rule. I derived examples 1–6 from the rules, plus the combinations they leave out (too-old QEMU with `ssh` missing; `other` with KVM denied). There is one administrator line at most. Test 3 asserts the texts. |
| AR27-002 | Open (Low) | Resolved | SR-007 | The line-by-line table splits 808's layout lines from this ticket's Linux values. Each cited line matches `computer-engine-live.e2e.test.ts` at `a8d348cd22`. The R-F folder is created with `mkdtemp` under `os.tmpdir()`, with no personal path. `test-engine-host.mjs` is split. |

- New or remaining finding IDs: none.
- Material classification changes: none (Medium / High).
- Score change and the findings behind it:
  - category 11 rises from 8 to 10 (AR27-001 resolved);
  - category 9 rises from 9.5 to 10 (AR27-002 resolved);
  - overall rises from 9.8 to 10.
- Recommended recipient: Implementation Engineer. The Solution Designer gets the informational notification.
- Remaining risks or uncertainty: the residual risks in the report (808's final C-2, DEC-006, R-L4, the status budget, AC-007's drive case).

### ARCH-REV-003 — SR-008: the part's file-size deviation

- Canonical design review report: `/home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/design-review-report.md`
- Review round and trigger: round 3. SR-008 (commit `76e7ef5492`), after implementation raised a Design Impact: `server/index.mjs` will grow to about 600–620 non-empty lines, above the 500-line rule.
- Triggering role, report path, and finding IDs: implementation via the Solution Designer; design-spec § Task Design Health (deliberate deviations), § Folder Boundary Check; N/A.
- Relevant solution revision IDs: SR-008.
- Prior authoritative decision: `Pass` (ARCH-REV-002).
- Current authoritative decision: `Pass`, with one `Low` finding.
- What changed: a recorded deviation from Principle 15 and the 500-line rule. I accept it because the reason holds:
  - the package layout fixes the server part to one `server/index.mjs` (`extensions.md:59`);
  - `packageFiles` ships only that file (`extension-package.mjs:39-42`);
  - the rejected split would add a pack-time build step and ship the same file;
  - the module stays one owner in fixed, headed sections.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-001 | Resolved | Resolved | SR-007 | unchanged in SR-008 |
| AR27-002 | Resolved | Resolved | SR-007 | unchanged in SR-008 |

- New or remaining finding IDs: AR27-003 (Low, category 9). The deviation cites contract §4 for "one self-contained ES module"; the text is in §2.
- Material classification changes: none (Medium / High).
- Score change and the findings behind it: category 9 drops from 10 to 9.5 (AR27-003). The overall average stays 10.0 at one decimal (9.95).
- Recommended recipient: Solution Designer (confirmation; AR27-003 to fix in passing). Implementation continues: the code shape is unchanged.
- Remaining risks or uncertainty: as in ARCH-REV-002.

### ARCH-REV-004 — Linux x64 integration with 808: authorized starts and retained Update

- Canonical report: [design-review-report.md](design-review-report.md). Round 4, 2026-12-12, Solution Designer [renewed handoff](handoff-architecture-review.md) after the old-contract hold; not an IR-001 approval or a response to a new test failure.
- Relevant revision: Linux SR-012 (`2e77051eda`); external Mac 808 ARCH-REV-002/SR-018 with SR-019 size, SR-020 header, CR-6 `d2bf61e` and requirements correction SR-023 `fd8519f495`. External references are not landing SHAs.
- Prior authoritative decision: Pass with a Low (ARCH-REV-003, SR-008). Current decision: **Fail — Design Impact**. No previous pass carries into this build.
- Rechecked UC-001…009, corrected four exports, access-specific VM paths, Running/list equality, kept ownership and selective cleanup, C-D/DS-015, readers and real gates. New 740 nonempty single-part ceiling justified only as a review bound. The installed recovery instructions and failed Update transitions are incomplete.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-001 | Resolved | Resolved | SR-007, SR-012 | Linux design:99–152 preserves ordered prerequisites, QEMU version and ssh cases, one command line and six exact fresh Install examples. AR27-004 concerns a different state. |
| AR27-002 | Resolved | Resolved | SR-007, SR-012 | Design:199–220,233–237 and investigation L4 include CEL anchors, helpers, OS-specific expectations and a genuine second-disk gate, not a temp-dir substitute. |
| AR27-003 | Open Low | Resolved | SR-008 → SR-012 | Design:187 now cites section 2; server docs/modules/extensions.md:59 and extensions scripts/lib/extension-package.mjs:39–42 confirm the single shipped server module. |

- New findings (High): **AR27-004** installed host denial names an unavailable Install action; **AR27-005** old C-D can match after program changes on a failed Update; **AR27-006** package publication failures do not all leave a retryable Update. Distinct from FU-27-01. No recurring finding.
- Classification unchanged: Medium / High. Score 10.0 → **9.2/10**; category 9 restored 9.5 → 10. Category 2 → 7 (AR27-005), 3 → 7 (AR27-006), 11 → 7 (AR27-004); all others 10. All reassessed.
- Recommended recipient: Solution Designer for correction and shared dependency reconciliation with PTM/808. No implementation handoff.
- Risks: **HOLD** including all old-contract builds/tests/probes and keyless work. Await both confirmed landings, both rebases, reconciliation and renewed review. No new QEMU evidence; exact fixtures, timing, real upgrade and combined size unverified. No merge or release without founder, 808 and Mac gates.

### ARCH-REV-005 — SR-013 post-808 v4 design and recovery (2026-12-13)

- Round 5; Solution Designer [fresh handoff](handoff-architecture-review.md) on Linux SR-013 `6e7e8e07fb` after ARCH-REV-004 Fail (AR27-004…006). Canonical [design-review-report.md](design-review-report.md).
- Prior authoritative decision: **Fail — Design Impact**. Current: **Pass**, one Low. Rechecked UC-001…009, target and actual reader paths after both rebases (personal 631ac539d6, extensions 43c5911aff); M = merged 808 SR-027 design, not drafts. Approved intent unchanged. C-C/CR-6, retention, v4 and DEC-013 fit the revised design. Sole 790 nonempty-line budget accepted, not a measured integrated size.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-001 | Resolved | Resolved | SR-007/013 | D:127–188 keeps ordered host facts, distro handling, one line and six fresh examples. |
| AR27-002 | Resolved | Resolved | SR-007/013 | D:236–254,276–285 covers landed CEL/SKL, shared helpers, six gates and real device proof. |
| AR27-003 | Resolved | Resolved | SR-012/013 | D:224 now grounded in current extensions.md section 2:64 and packer:39–42. |
| AR27-004 | High | Resolved | SR-013 | D:171–179 fresh vs installed status/start vs retained hook agrees with EM:111–136,332–365 and ExtensionCard:67–110. |
| AR27-005 | High | Resolved in design | SR-013, M SR-025/DEC-043 | D:100–112; J:229–250,473–495,565–569,621–625. All changing programs marked before replacement, atomic writes, both readers refuse and retry. Separate -819 stamp-read and cache fixes still held. |
| AR27-006 | High | Resolved | SR-013, M SR-025/C-J | D:114–125; installer:59–78, EM:117–119,343–364,444–482, sweep:22–39. Restore → Update, double failure → verified Install clearing old error, cleanup after publish → success with warning. |

- Classification stays Medium / High. Score 9.2 → **10.0/10 rounded** (109.5/11). Categories 2, 3 and 11 return to 10 on the verified resolutions above; 1 becomes 9.5 for AR27-007 (Low: stale evidence anchors D:31,71); others 10. No recurring blocker.
- Recommended recipient: Implementation Engineer under the pass route. Mac -819 package hold remains; PTM clearance, fixed SHA verification and reconciliation before E edits or integration. No run authority, stale jobs or Linux runtime result. Carry DEC-013's exact three residual lines forward; no merge/tag/catalog/publication/release without explicit founder authorization via Mac PTM and Mac gates.

### ARCH-REV-006 — SR-019 Linux guest boot recovery (2026-12-13)

- Round 6; Linux Solution Designer [re-review request](handoff-architecture-sr019.md) after API/E2E [paused coverage](api-e2e-execution-coverage-report.md) DI-27-boot. Canonical [design-review-report.md](design-review-report.md). W `c63c5298a2`, E `93885237a9` on corrected Mac -792 A `331725ecd9`. SR-012 x64 approval unchanged; SR-019 amends SR-013 on boot and proof, DEC-020 supersedes consumed DEC-019.
- Prior ARCH-REV-005 **Pass** with one Low → **Pass**, no findings. The real first-boot failure and pinned template justify one root string in the shared writer. Traced fresh, actual-start and retained maintenance paths, grant comparison, cancellation, failure, original image and stamp. No change of permissions, deadlines, migration or release contract. MP-27-08…10 reachable. Rebuilt area graph (66 modules / 183 edges, no mutual pairs or cycles); no proposed new imports.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-007 | Low | Resolved | SR-019 | D:59 now cites computer-engine.ts:103–118 (failed stop), D:99 cites merged 808 design:434–440 (transition). Both anchors and targets checked. |
| AR27-001…003 | Resolved | Resolved | SR-013/019 | D:155–217,252,273–282,304–313 retains examples, correct single-file contract and real HDD/suite inventory. P measured 776, final must be ≤790 nonempty lines. |
| AR27-004 | Resolved | Resolved | SR-013/019 | P:137–146,646,674,763,805–820: fresh, retained and installed recovery guidance distinct. |
| AR27-005 | Resolved in design | Resolved in design | SR-013/015/019 | P:373–402,635–694,745–746: classify before cleanup, mark before replacing, preserve data on failure. [Corrected landing](evidence/P-792A/corrected-landing.md) addresses prior reader/cache dependency; not an A2 or VM result. |
| AR27-006 | Resolved | Resolved | SR-013/019 | D:142–153 and unchanged W installer/manager distinguish restore, failed restore and post-publication leftover; no new publication path. |

- Medium / High unchanged. Category 1 rises 9.5 → 10 only on verified AR27-007 resolution. Other ten remain 10. Overall 10.0 rounded → 10.0 (110/11). No recurring issue.
- Next: Implementation Engineer via pass route, **hold for Linux SD’s explicit verified Part A2 landing/rebase/reconciliation notice**. No parallel E edits or unchanged retry. Then integrated checks, fresh independent source review, API/E2E only under [execution gate](handoff-execution-gate.md). No runtime pass: [observed failure](evidence/API-linux/API-11b-watch.txt) and [model](evidence/P-19-lima-validation.md) do not establish readiness, paired grants or actual upgrade. Carry **91/240** active minutes (83 + 8 conservative review reservation). FU-27-02 open. No merge, tag, publication, catalog change or release without explicit founder authorization via Mac PTM and all 808/Mac gates.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### ARCH-REV-007 — SR-027 private guest version query (2026-12-13)

- Canonical [design-review-report.md](design-review-report.md), round 7. [SD handoff](handoff-architecture-sr027.md) DI-27-probe after [API-11f](api-e2e-execution-coverage-report.md) and L36. W `ace80a3727`, E `92ba78f9c1` on A2 `c279b6aa56`. SR-012 approval unchanged. SR-027 replaces the readiness mechanism only.
- Previous ARCH-REV-006 Pass on SR-019 → **Pass**, one Low. Rechecked actual command paths in CLI 29.10.2 and 29.10.1, system metadata enumeration vs piped built-in, abort/return and confirmation order on DS-001/002/007 and stop. MP-27-11…13 established independently. Rebuilt induced graph 66 modules / 183 in-area edges, no cycles. The source path is actionable without attributing the unknown PID, inferring contact or relaxing supervision.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-001…004 | Resolved | Resolved | SR-013/019/027 | D:143–145,174–236,271,292–301,323–332 preserves host guidance, test coverage, ownership, file cap and fixture split. |
| AR27-005…006 | Resolved in design | Resolved in design | SR-013/019/027 | D:25–27,150–172, P:635–664 and EM:444–482: fail before final stamp or endpoint, no change to publication and retry. |
| AR27-007 | Resolved | Resolved | SR-019/027 | D:78,118 still reference actual stop and migration anchors. |

- New **AR27-008** Low only: D:21 queue shorthand vs D:145, P:700–715. Start is queued; Install/Update register separately. Clarify in passing, no code change from this finding. Category 3 falls 10 → 9.5; other ten remain 10. Overall 10.0 → **10.0 rounded** (109.5/11). Medium / High unchanged. No recurring blocker.
- Next: Implementation Engineer via pass route with **HOLD**, no work until updated Linux SD gate and adequate approved time. 236/240 active minutes carried (232 incoming + 4 charged for review, records and routing from 10:12:24 UTC, rounded up). No additional time assumed. DEC-026 consumed. LIVE STOP. Source re-review and separate API/E2E decision required. API-REV-001 Fail, CRR-005 Blocked, FU-27-02 open. No merge or release authority.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### ARCH-REV-008 — SR-036 computer pairing survives a transient miss (2026-12-14)

- Canonical [design-review-report.md](design-review-report.md), round 8. [SD handoff](handoff-architecture-sr036.md) DI-27-pair, W `27a8dc1dea`, D §SR-036:16–51, [N](investigation-notes.md) L49–L51. SR-012 approval unchanged (AC-002, AC-004). E unchanged.
- Prior ARCH-REV-007 **Pass** → **Fail, Design Impact**. Static review: PP, CP, PC, PPC, ERR, TMP, KEPT, GQL at cited lines; TypeScript import parse of A/src (2,364 files): new implied edges CP → ERR, CP → logger, optional PP → PC are acyclic. Handoff questions answered: retry correctly owned by `ComputerPairing`; sequential grant reuse holds (409 only after probes finish, 20 s send > 5 s probe, delete-once guard); additive shape is compatible both ways and on the Mac. MP-27-14, MP-27-15 Reachable.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-008 | Low | Resolved | SR-036 design text | D:59 states shared wait for queued Start and separately registered Install/Update hook, each with its signal; forbids enqueuing the hook. |
| AR27-001…007 | Resolved | Resolved (not re-opened) | SR-013/019/027 | Sections unchanged by SR-036. |

- New: **AR27-009 Medium** (cats 7, 11): promised cancellation during retry has no signal on `ComputerPairing.pair` (CP:135); KEPT:333 does not pass its signal; TMP:191 has none; KEPT outside file list. **AR27-010 Medium** (cats 2, 9): 409 `addresses[].reason` not total (PC:374, non-settings errors), renames existing codes under the `reason` name already meaning `TransportFailureReason`, wording source private to PC:146, ERR details type omitted from file list, GraphQL extensions exposure unstated. **AR27-011 Low** (cat 6): planned edges not listed.
- Score 10.0 → **9.4** (103.5/11). Medium / High package, SR-036 Small. No recurring finding.
- Recommended recipient: Solution Designer via Fail rule. Next round re-checks AR27-009…011 against revised D §SR-036.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### ARCH-REV-009 — SR-036 revised: signal, closed per-address contract, edges (2026-12-14)

- Canonical [design-review-report.md](design-review-report.md), round 9. Solution Designer re-review of SR-036 at W `9006a4e090` (documents only; no source change since ARCH-REV-008), D §SR-036 "Revision for ARCH-REV-008" D:26–86. SR-012 approval unchanged.
- Prior ARCH-REV-008 **Fail (Design Impact)** → **Pass** with one Low. Rechecked prior findings first against current D and code (CP:61–153, KEPT:288–356, TMP:112–191, PP:26,248–255,430–437, PC:366–390, PPC:57, ERR:35–41, GQL:109, web NSE:30–41). Import graph reused from ARCH-REV-008 (source unchanged).

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-009 | Medium | Resolved | SR-036 revision | D:54–60: `pair(session, peerName, signal?)`, checked before each attempt and during pause; KEPT:333 passes signal from :288 (KEPT in file list D:75); temporary path explicitly has none and runs to bound, then TMP:120–134. Walk D:67–68. |
| AR27-010 | Medium | Resolved | SR-036 revision | D:30–52: closed `PairAddressFailure` in ERR, existing codes only, `reason` only from probe, probe's own message ≤300; total source table incl. relay-unavailable (PC:374) and fallback; `refusalOf` validation (≤16, strings, truncation, known reasons); GQL extensions intended, NSE ignores extra keys; ERR in file list D:73. |
| AR27-011 | Low | Resolved | SR-036 revision | D:80 lists CP → ERR, CP → server-app-logger, existing PP → ERR; no PP → PC. Acyclic per ARCH-REV-008 parse. |
| AR27-008 | Resolved | Resolved | SR-027 text | D:59 unchanged. |

- New **AR27-012** Low (category 1): D:86 classification still says "two source files"; revised list names four (one a one-argument change). Size stays Small; fix in passing.
- Score 9.4 → **10.0 rounded** (109.5/11); categories 2, 7, 9, 11 return to 10 and 6 to 10 on the verified resolutions; category 1 9.5. No recurring finding.
- Recommended recipient: Implementation Engineer via pass route; informational notice to Solution Designer. No live execution, merge or release authorized.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

### ARCH-REV-010 — SR-037: pairing reasons only for a grant holder (2026-12-14)

- Canonical [design-review-report.md](design-review-report.md), round 10. Solution Designer [handoff](handoff-architecture-sr037.md) after code review CRR-007 Fail (CR27-003 High: SR-036 gave per-address probe reasons on the open request-ID form of exempt `POST /rest/remote/pair`; C2: unchecked entry `code` cast). D §SR-036 "SR-037 revision" D:29–60, D:91, D:105–132; L52; FU-27-07; design case 54.
- Prior ARCH-REV-009 **Pass** → **Pass**. Verified against implemented source ba5ed1d174: grant check PP:290–296 precedes probe; decision point PP:302; request-ID fixed text equals de78c96233 PP:250; cast at PP:134 to be replaced by complete known-code record (compiler-checked against the union); computer pairing always uses a grant (CP:156–166); retry reads only `refusedCode`. No new edges. MP-27-16 Reachable and addressed.
- **Reviewer miss acknowledged:** ARCH-REV-008/009 traced the 409 detail's readers and compatibility but not the authentication of each entry form of the exempt route (NRP:61–65). Review practice now lists every entry form reaching an enriched answer and who may call it.

#### Prior Finding Resolution

| Finding ID | Prior Status | Current Status | Related Revision References | Verification Evidence |
| --- | --- | --- | --- | --- |
| AR27-012 | Low | Resolved | SR-037 | D:132 now says "four source files and their tests". |
| AR27-008…011 | Resolved | Resolved | SR-036/037 | Unchanged sections; D:126 edges unchanged. |

- No new findings. Score 10.0 rounded → **10.0** (110/11). Small / High this round, inside Medium / High package. No recurring finding.
- Recommended recipient: Implementation Engineer (PP and tests only), then targeted code review of CR27-003/C2, then API/E2E retest. Informational notice to Solution Designer. No live execution, merge or release authorized.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.
