# Architecture Review Revision Record — autobyteus-792 Part B

### ARCH-REV-001: Round 1, SR-009

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md`
- Review round and trigger: round 1. Architecture Design Complete, SR-009 @ `6c32603c17`, Large / High. SR-010 @ `ea9993eb98` (DEC-015, the Windows app without `resources/server`) arrived during the review, and the package was reviewed cumulatively at `ea9993eb98`.
- Triggering role, report path and finding IDs: Solution Designer, `handoff-design-round-1.md`
- Relevant solution revision IDs: SR-010, SR-009 (SR-008 shape B)
- Prior authoritative decision: N/A
- Current authoritative decision: Fail
- What changed in the review result: first review.

#### Prior Finding Resolution

N/A (first round).

- New finding IDs:
  - AR-001 (High, the embedded window's same-computer flows);
  - AR-002 (High, the engine install at first start);
  - AR-003 (High, the stop through `wsl.exe`);
  - AR-004 (High, the starter's update and socket preconditions);
  - AR-005 (Medium, the desktop ↔ renderer messages);
  - AR-006 (Medium, the 2 GiB release asset limit);
  - AR-007 (Medium, `/.dockerenv` and the image ENV in the archive);
  - AR-008 (Medium, the `electron/server ↔ electron/server/wsl` pair);
  - AR-009 (Medium, DS-B3's driver and order);
  - AR-010 (Low, stale text; also the DEC-015 row placed outside the table);
  - AR-011 (Medium, SR-010's reader inventory: the base start sequence, `AppDataService`, the dispatch branch and `npm-before.mjs` are missing, and the workflow lines cited belong to Linux ARM64);
  - AR-012 (Medium, where the devkit's Windows refusal appears).
- Material classification changes: none (Large / High confirmed)
- Score: 8.6 overall. Category 1 = 7, 2 = 8, 3 = 7, 6 = 8, 10 = 8, 11 = 7; the rest are 10.
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty:
  - MP-1 (`/.dockerenv` in the export) was not verified on the founder's PC.
  - The drvfs namespace without systemd has a decided fallback.
  - AC-B2 needs an evidence decision.

### ARCH-REV-002: Round 2, SR-011

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 2: SR-011 Resolution Review")
- Review round and trigger: round 2. SR-011 @ `2500a020fe`, re-review after ARCH-REV-001. It adds DEC-016…DEC-018, UC-B10/UC-B11, REQ-B12/REQ-B13 and AC-B13/AC-B14.
- Relevant solution revision IDs: SR-011
- Prior authoritative decision: Fail (ARCH-REV-001, 8.6)
- Current authoritative decision: Fail
- What changed in the review result:
  - all twelve round-1 findings are resolved, each checked against the code and P-25…P-29;
  - DS-B11's additive core change checked: only `DesktopStream` reads `DesktopTarget`'s fields;
  - one new High finding, AR-013 (phone and remote access to the node from the LAN), which round 1 missed;
  - one new Low finding, AR-014.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| AR-001 | Resolved | B.9 consumer table checked against my search; DEC-017 and DEC-018 |
| AR-002 | Resolved | DS-B10; `notAvailableReason` exists |
| AR-003 | Resolved | DS-B5; P-27 and P-28 |
| AR-004 | Resolved | DS-B2 prepare step; P-26 |
| AR-005 | Resolved | C-W5 |
| AR-006 | Resolved | C-W1 parts |
| AR-007 | Resolved | C-W1 export and environment; P-25 |
| AR-008 | Resolved | `electron/windows/` with one direction; B.10 edges |
| AR-009 | Resolved | DS-B3 |
| AR-010 | Resolved | requirements and design texts |
| AR-011 | Resolved | `NativeServerManager`, B.11 inventory |
| AR-012 | Resolved | B.11 devkit rule |

- New finding IDs:
  - AR-013 (High, Requirement Gap: phone access and pairing from the LAN do not reach a node in WSL);
  - AR-014 (Low: the supervisord path; `stores/sharedFoldersStore.ts` as the branching owner).
- Score change: 8.6 → 9.7. Category 1 = 7 (AR-013); category 11 = 9.5 (AR-014); every other category 10.
- Recommended recipient: Solution Designer (for the founder's decision on AR-013)
- Remaining risks or uncertainty: implementation notes 1–4 in the report (the stop timeout, where the start rule sits, the tar member name and the archive check, the picker's refusal shape).

### ARCH-REV-003: Round 3, SR-012

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 3: SR-012 Resolution Review")
- Review round and trigger: round 3. SR-012 @ `d6f885f37f`, re-review after ARCH-REV-002. It adds DEC-019 (WSL's mirrored networking, configured by the user), UC-B12, REQ-B14, AC-B15, P-30, DS-B12 and an additive `node-network-service` branch.
- Relevant solution revision IDs: SR-012
- Prior authoritative decision: Fail (ARCH-REV-002, 9.7)
- Current authoritative decision: Fail
- What changed in the review result:
  - AR-013 is resolved as a requirement (DEC-019), and AR-014 is resolved. Implementation notes 1–4 are in the design;
  - DS-B12 checked against `node-network-service.ts`, `phoneAccessStore.ts`, `phoneConnectionWays.ts`, `privateNetworkNodesStore.ts`, the Windows Docker launcher and C-W5;
  - three new Medium findings in the design of DEC-019's answer.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| AR-013 | Resolved (requirement) | DEC-019, REQ-B14, AC-B15, P-30; its design has AR-015…AR-017 |
| AR-014 | Resolved | DS-B2 `/usr/local/bin/supervisord`; B.5 `stores/sharedFoldersStore.ts` |

- New finding IDs:
  - AR-015 (Medium, Design Impact): the mode comes from `.wslconfig` (the requested setting), not the running WSL (`wslinfo --networking-mode`). A saved setting without a WSL restart, or a build without the feature, leads to `172.x` addresses offered (MP-5);
  - AR-016 (Medium, Design Impact): the panels' rules are left open:
    - no field carries the mode to the renderer;
    - readiness and the first-time allow when the PC cannot probe its own mirrored address;
    - "Restart AutoByteus": its channel, and the order DS-B5 stop → `wsl --shutdown` → DS-B2;
    - the readers and components (`privateNetworkNodesStore`, local-network visibility) are not named;
  - AR-017 (Medium, Requirement Gap): a Windows Docker node's phone access (`local_container`) takes this computer's facts from the embedded node, which in NAT reports nothing. Its working Tailscale way is lost, and nothing decides it.
- Score change: 9.7 → 8.9. Categories 1, 2, 3, 5, 7 and 11 = 8; category 9 = 9.5; 4, 6, 8 and 10 = 10.
- Recommended recipient: Solution Designer (AR-017 needs the founder's decision; AR-015 and AR-016 are design updates in DS-B12, DS-B2, C-W5, B.5, B.13 and B.14)
- Remaining risks or uncertainty: mDNS through mirrored mode and Tailscale through mirrored mode are untested (AC-B15).

### ARCH-REV-004: Round 4, SR-013

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 4: SR-013 Resolution Review")
- Review round and trigger: round 4. SR-013 @ `ec40df59a9`, re-review after ARCH-REV-003. It adds P-31, DEC-020, DEC-019's "the user runs the steps", and DS-B12 rewritten.
- Relevant solution revision IDs: SR-013
- Prior authoritative decision: Fail (ARCH-REV-003, 8.9)
- Current authoritative decision: Pass
- What changed in the review result: AR-015…AR-017 are resolved and checked against the design and the code (`starter.mjs:131`, the named components, no import pair between `components/settings/nodes` and `components/settings/phone`). There is one new Low.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| AR-015 | Resolved | DS-B2 prepare step (`wslinfo`, fail to NAT); DS-B12; B.13; P-31 |
| AR-016 | Resolved | `NodeNetwork.wslNetworking`; `phoneConnectionWays.ts` rule; C-W5 `your-autobyteus:restart-wsl` with DS-B5 → `wsl --shutdown` → DS-B2; B.5 files |
| AR-017 | Resolved | DEC-020 (under the founder's delegation); DS-B12; AC-B15 |

- New finding IDs: AR-018 (Low):
  - scope the no-probe readiness rule to kind `embedded`;
  - `get-info`'s example and reader column.
- Score change: 8.9 → 9.95. Category 11 = 9.5 (AR-018); every other category 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty: AC-B15's real-PC checks (Tailscale and mDNS through mirrored mode, Docker Desktop under mirrored mode, the device's address in the node's log); UC-B6 waits on 800's `linux-x64` build; AC-B2 needs an evidence decision.

### ARCH-REV-005: Round 5, SR-015

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 5: SR-015 Resolution Review")
- Review round and trigger: round 5. SR-015 @ `3b7664c186` (with SR-014), the Solution Designer's answer to implementation's IR-004 Design Impact (IR4-F1…F4) after ARCH-REV-004's Pass.
- Relevant solution revision IDs: SR-014, SR-015
- Prior authoritative decision: Pass (ARCH-REV-004, 9.95)
- Current authoritative decision: Fail
- What changed in the review result:
  - IR4-F1…F4 are resolved, checked against the starter (`starter.mjs`, `server-supervisor.mjs`, `cli.mjs`), the release-version readers and `phoneAccessStore`. DS-B3's invariant was walked at every step boundary;
  - one new Medium and one new Low, both in SR-015's start-script and starter text;
  - the base is 1 commit ahead (`TESTING.md` only).

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| IR4-F1 | Resolved | DS-B2 3a, the start script, C-W1's two environments, DS-B5; `server-supervisor.start()`; P-32; FU-792-07 |
| IR4-F2 | Resolved (scope of the detach step in AR-019) | DS-B3 narrow-first and widen-last, the load check, C-W5 `list`; `computer-composition.ts:92` |
| IR4-F3 | Resolved | `server-supervisor.start()`; `computer-images.ts:30-35`; `node-update-routes.ts:11-40` |
| IR4-F4 | Resolved | C-W5 `this-computer:addresses`; `phoneAccessStore.ts` l.169-185 |
| AR-018 | Open (Low, carried) | left for implementation |

- New finding IDs:
  - AR-019 (Medium, Design Impact; MP-6): the root start script's detach sweep covers all of `/mnt`, including WSL's shared `/mnt/wsl` and `/mnt/wslg`. Root also writes `starter.pid` into `vncuser`'s `/run/autobyteus` (it can follow a symlink there) and signals the pid the file holds;
  - AR-020 (Low): the flag's file is `starter.mjs`, not `cli.mjs`, and needs ESM-safe removal; the starter has no "crash restart".
- Score change: 9.95 → 9.5. Categories 4 and 5 = 8 (AR-019); 9 = 9.5 (AR-020); 11 = 9.5 (AR-018); every other category 10.
- Recommended recipient: Solution Designer
- Remaining risks or uncertainty: FU-792-07 (same-user `/proc` reads and the control socket); AC-B15's real-PC checks; UC-B6 waits on 800.

### ARCH-REV-006: Round 6, SR-016

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 6: SR-016 Resolution Review")
- Review round and trigger: round 6. SR-016 @ `1bb57fcd40`, re-review of ARCH-REV-005's AR-019 and AR-020; adds P-33.
- Relevant solution revision IDs: SR-016 (on SR-014, SR-015)
- Prior authoritative decision: Fail (ARCH-REV-005, 9.5)
- Current authoritative decision: Pass
- What changed in the review result: AR-019 (both parts) and AR-020 are resolved and checked against DS-B2, DS-B5, B.13 and P-33. No other section changed. AR-018 is carried as a Low.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| AR-019 | Resolved | the detach step is scoped to `/mnt/[a-z]` and AutoByteus-Shared, with `-xdev`; `/mnt/wsl` and `/mnt/wslg` are untouched (P-33); `starter.pid` is in root's `/run/autobyteus-root`, written without following links; `--stop` checks the pid; B.13 |
| AR-020 | Resolved | `starter.mjs` through a small entry with a dynamic import; no crash restart; B.13 |
| AR-018 | Open (Low, carried) | left for implementation |

- New finding IDs: none.
- Score change: 9.5 → 9.95. Category 11 = 9.5 (AR-018); every other category 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty: FU-792-07; AC-B15's real-PC checks; UC-B6 waits on 800; AC-B2 needs an evidence decision.

### ARCH-REV-007: Round 7, SR-021

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 7: SR-021 Resolution Review")
- Review round and trigger: round 7. SR-021 @ `118ffd042b`, answering CRR-005's Design Impact findings CR-9 and CR-10 (API-REV-005 on the real PC). Reviewed cumulatively from `1bb57fcd40`, including SR-017…SR-020 (DEC-021…DEC-023, approved).
- Relevant solution revision IDs: SR-017, SR-018, SR-019, SR-020, SR-021
- Prior authoritative decision: Pass (ARCH-REV-006, 9.95)
- Current authoritative decision: Pass
- What changed in the review result:
  - CR-9 is resolved, checked against P-34, `open-vnc-browser-url.sh` and `computer-readiness.ts`;
  - CR-10 is resolved, checked against `shared-folders.ts` `view()` and the REST route, which do not depend on the engine, and against `ExtensionsManager.vue` and `ComputerEnginePanels.vue`;
  - SR-017…SR-020 were checked for structure;
  - one new Low.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| CR-9 | Resolved | C-W1 allowlist and checks; the DS-B2 wall; AC-B14; P-34 |
| CR-10 | Resolved | DS-B10 and its card rule; core Shared folders without an engine |
| AR-018 | Open (Low, carried) | left for implementation |

- New finding IDs: AR-021 (Low: B.5 l.223 still says "`cli.mjs` or `starter.mjs`").
- Score change: 9.95 → 9.9. Category 9 = 9.5 (AR-021); category 11 = 9.5 (AR-018); every other category 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty:
  - the listener check must name the server's descendants (implementation note 1);
  - UC-B6 waits on 800;
  - FU-792-07 and FU-792-11;
  - the base is 2 commits ahead (release version 1.5.16).

### ARCH-REV-008: Round 8, SR-025

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 8: SR-025 Resolution Review")
- Review round and trigger: round 8. SR-025 @ `fcf137d2da`, answering CRR-009's Design Impact finding CR-13, with DS-B5's premise for CR-12 corrected. Reviewed cumulatively from `118ffd042b` (SR-022…SR-025).
- Relevant solution revision IDs: SR-022, SR-023, SR-024, SR-025
- Prior authoritative decision: Pass (ARCH-REV-007, 9.9)
- Current authoritative decision: Pass
- What changed in the review result:
  - CR-13 is resolved, checked against `shared-folders.ts` (`view`, `ensureSharedRoot` and its five callers) and the web readers of `sharedRoot`;
  - CR-12's premise is resolved (P-35);
  - AR-018 and AR-021 are resolved;
  - one new Low.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| CR-13 | Resolved | DS-B2 (the script alone makes the mount point; the name is made right without following it); DS-B3a (`sharedRoot.missing`; no `mkdir` on a WSL node; mount-based presence; Restart) |
| CR-12 (premise) | Resolved | DS-B5 step 1 uid sweep; Quit text; P-35 |
| AR-018 | Resolved | DS-B12 kind `embedded`; C-W5 get-info |
| AR-021 | Resolved | B.5 `starter.mjs` |

- New finding IDs: AR-022 (Low: B.4, B.5's "Left alone" and the escalation trigger do not record DS-B3a's additive core change, and B.5 lacks its files).
- Score change: 9.9 → 9.95. Category 9 = 9.5 (AR-022); every other category 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty: implementation notes 1–4 (the flag inside `ensureSharedRoot`, mountinfo unescaping, the computer dialogs, the order of the uid sweep); FU-792-07, -11 and -12; UC-B6 waits on 800.

### ARCH-REV-009: Round 9, SR-026

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 9: SR-026 Resolution Review")
- Review round and trigger: round 9. SR-026 @ `9b5e510031`, answering CRR-011's Design Impact finding CR-15 (P-36 measures its Hold (a)–(d)), with CR-16's rule stated in DS-B5.
- Relevant solution revision IDs: SR-026
- Prior authoritative decision: Pass (ARCH-REV-008, 9.95)
- Current authoritative decision: Pass
- What changed in the review result:
  - CR-15 is resolved, checked against `server-process.mjs` `portInUse`, `server-supervisor.mjs` and P-36;
  - CR-16's rule and AR-022 are resolved;
  - one new Low: part (1) closes only `defaultSession`, while the main process also reaches the node through the `NODE_REQUEST_PARTITION` session and through `axios`'s kept-alive agent.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| CR-15 | Resolved (AR-023 for part 1's transports) | DS-B12 "the node's port across a stop"; P-36; B.5 |
| CR-16 (rule) | Resolved | DS-B5 |
| AR-022 | Resolved | B.4, B.5, escalation trigger |

- New finding IDs: AR-023 (Low).
- Score change: 9.95 → 9.95. Category 11 = 9.5 (AR-023); every other category 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty:
  - a restart can still take up to about 2 minutes when a connection opens during the stop window (part 2 bounds it);
  - FU-792-07, -11, -12;
  - UC-B6 waits on 800.

### ARCH-REV-010: Round 10, SR-029

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 10: SR-029 Resolution Review")
- Review round and trigger: round 10. SR-029 @ `69453a66e6`, answering CRR-013's Design Impact findings CR-17 (the desktop's Windows bind preflight refuses a WSL node's restart after the mirrored switch) and CR-18 (the window's WebSockets stay open; no notice on the Windows screen). Also checked: SR-027 (IR-011, AR-023's transports) and SR-028 (DEC-026). The base drift (15 commits of autobyteus-98) touches none of Part B's files.
- Relevant solution revision IDs: SR-027, SR-028, SR-029
- Prior authoritative decision: Pass (ARCH-REV-009, 9.95)
- Current authoritative decision: Fail (Design Impact)
- What changed in the review result:
  - AR-023 is resolved (DS-B12 part 1 names all three transports; no `Connection: close`);
  - CR-18 is resolved (the wait is accepted with its screen; the 300 s bound fits a start with no desktop deadline; `startup-delayed` already reaches the window as `statusMessage`);
  - CR-17's direction is right (the Linux owns the port; the desktop asks only whether a Windows program holds it), but its rule keys on `netstat`'s localized `LISTENING` and leaves a failed read undecided (AR-024), and the existing `PortConflictError`/`PortConflictDiagnostic` contract is not named (AR-025).

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| AR-023 | Resolved | DS-B12 part 1; B.5 |
| CR-17 | Open as AR-024, AR-025 | DS-B2 step 0; `backendPortAvailability.ts`; `portOwnerInspector.ts`; `types/serverStatus.ts` |
| CR-18 | Resolved | DS-B12 part 2 and the waiting note; `baseServerManager.ts` l.47, 440-452; `serverStore.ts` l.320-328 |

- New finding IDs: AR-024 (Medium), AR-025 (Low).
- Score change: 9.95 → 9.77. Category 11 = 8 (AR-024); category 5 = 9.5 (AR-025); every other category 10.
- Recommended recipient: `/solution_designer`.
- Remaining risks or uncertainty:
  - the switch's ~120 s wait, accepted once per PC (CR-18);
  - FU-792-07, -11, -12;
  - UC-B6 waits on 800.

### ARCH-REV-011: Round 11, SR-030

- Canonical design review report: `tickets/in-progress/autobyteus-792-windows-computer-engine/design-review-report.md` (section "Round 11: SR-030 Resolution Review")
- Review round and trigger: round 11. SR-030 @ `804f5292d2`, answering ARCH-REV-010's AR-024 and AR-025 in DS-B2 step 0.
- Relevant solution revision IDs: SR-030 (with SR-029)
- Prior authoritative decision: Fail (ARCH-REV-010, 9.77)
- Current authoritative decision: Pass
- What changed in the review result: the listener read no longer depends on Windows' display language, a failed read has a stated rule, and the refusal reuses `PortConflictError` / `PortConflictDiagnostic`.

#### Prior Finding Resolution

| ID | Status | Evidence |
| --- | --- | --- |
| AR-024 | Resolved | DS-B2 step 0 (fields, 5 s limits, failure rule, parser tests) |
| AR-025 | Resolved | DS-B2 step 0 (the reused contract; `windowsPortHolder.ts` imports; `portOwnerInspector.ts` unchanged) |

- New finding IDs: none.
- Score change: 9.77 → 10. Every category 10.
- Recommended recipient: `/implementation_engineer`; then the informational notice to the Solution Designer.
- Remaining risks or uncertainty:
  - a failed `netstat` read plus a real holder under NAT stays on Starting (accepted);
  - the switch's ~120 s wait, accepted once per PC;
  - FU-792-07, -11, -12;
  - UC-B6 waits on 800.
