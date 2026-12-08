# Code Review Report: Computers (autobyteus-739)

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Approved, SR-009)
- Investigation Notes Reviewed As Context: `investigation-notes.md`
- Solution Revision Record Reviewed As Context: `solution-revision-record.md` (SR-009)
- Design Spec Reviewed As Context: `design-spec.md` (SR-009), read in full
- Supplemental Task Artifacts Reviewed As Context: `data-contract.md`, `rename-inventory.md`, `follow-ups.md`, the skills PR (`AutoByteus/autobyteus-skills#12`, local worktree `autobyteus-computers-739` at `a06a1eb`)
- Relevant Solution Revision IDs: SR-009
- Design Review Report Reviewed As Context: `design-review-report.md` (ARCH-REV-002 Pass; MP-001, MP-002; AR-006 Low)
- Architecture Review Revision Record Reviewed As Context: `architecture-review-revision-record.md`
- Relevant Architecture Review Revision IDs: ARCH-REV-002
- Implementation Handoff Reviewed As Context: `implementation-handoff.md`
- Implementation Revision Record Reviewed As Context: `implementation-revision-record.md` (IR-001)
- Relevant Implementation Revision IDs: IR-001
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-001`
- Current Review Round: 1
- Review Scope: `Full Review`
- Trigger: `/implementation_engineer` IR-001 (code `e180c02607`, panel probe `cb0b5db523`, docs `0912e2f186`; base `origin/personal` `7bba46634d`). The worktree is clean apart from the untracked `*/dist` folders; the commits were read with `git show`/`git diff`.
- Failure-origin fields: N/A

## Round 3 — Targeted Delta Review of IR-003 (CRR-004)

- Scope: `git diff c73d9198ed 1884520f82`: three files, no product code.
- **CR-001 resolved.** 739's rows are now NAS-68 and NAS-69 (`node_access_model.md:189-190`; 736's NAS-64..67 untouched; no other use of NAS-68 or NAS-69 anywhere). The test title in `node-route-permissions.test.ts:95` matches. `node-access-boundaries.test.ts:91-95` now fails on an ID defined twice, before the coverage check; IMP-19's negative check shows it fail with `['NAS-64']`. My run of the two files gave 13 passed.
- Result: **Pass**. Naming Quality is back to 9.4. CRR-001's evidence for the ticket's code and CRR-003's merge review stand.

## Round 2 — Base Merge Review (CRR-003)

- Trigger: `/implementation_engineer` IR-002, the Local Fix for DR-001 (merge conflicts). Merge `3a662cec26` of origin/personal `74c8df2408` into `25eaacb0c7`; handoff and evidence `6ecdf69a9b`. The base brought stable 1.5.15 (autobyteus-756) and Your VPN (autobyteus-736): 85 non-ticket files.
- Review Scope: `Targeted Delta Review` of the merge's meeting points. The ticket's own code is unchanged since CRR-001, so CRR-001's evidence for it stands.
- Hand resolutions (`git show --remerge-diff 3a662cec26`): two.
  - `peer-pairing.ts:218`: 736's `on?.provider ?? await this.routedProviderFor(address)` with 739's `computer: input.computer ?? false`. Correct. `routedProviderFor` catches its own errors and answers `null` (`:407-409`), so a computer's pairing gains no new failure. A computer's node address is `127.0.0.1:<port>`, which is outside every VPN's accepted ranges, so its record keeps `provider: null`.
  - `docs/modules/remote_collaboration.md`, the peer record paragraph: correct, with no `sandbox` left.
- Other meeting points checked:
  - The incoming files name no `sandbox` concept: grep over the 85 base files, apart from other meanings.
  - The migration registry and `released-migration-order.json` are unchanged by the base, so 739's migration stays appended after every released one.
  - 736's admission change adds VPN ranges only; the loopback path computer nodes use is unaffected.
  - `api/rest/index.ts` merged both changes.
  - My run of `tests/unit/{node-access,private-network,remote-access,remote-collaboration,extensions}` on the merged tree: 69 files, 582 tests passed. This adds to the implementer's IMP-16/17/18.
- **CR-001 (Local Fix, implementation; this ticket): duplicate node-access scenario IDs after the merge.**
  - 736 added NAS-64 to NAS-67 (Your VPN), and 739 added NAS-64 and NAS-65 (the computer routes). `docs/design/node_access_model.md:184-190` now has two rows each for NAS-64 and NAS-65.
  - The tests cite them ambiguously: `network-admission.test.ts:113` and `private-network-resolver.test.ts:123` for 736, `node-route-permissions.test.ts:95` for 739.
  - The guard `tests/architecture/node-access-boundaries.test.ts:91` collects the IDs into a `Set`, so the duplicate passes, and each side's tests "cover" the other side's rows.
  - Consequence: one ID with two meanings (Principle 15) in the contract every node-access test cites. A later change to "NAS-64" cannot tell which scenario it touches, and coverage of either row is no longer proven.
  - Required action:
    - renumber 739's rows to the next free IDs, NAS-68 and NAS-69, in `node_access_model.md:189-190`;
    - change the 739 test title in `node-route-permissions.test.ts:95`;
    - change any 739 ticket text that cites them (the handoff).
  - Per the team rule (project-documents: the local check for a problem a later stage caught), also make the architecture test refuse duplicate IDs in the contract table: compare the matched IDs with their `Set`.
- Round result: **Fail**, with one Local Fix owned by implementation. After it: a targeted source review. API/E2E's results stand, because no product code changes; API/E2E decides by its reuse rules.

## Routing Classification Review

- Task size: `Large`; architectural risk: `High`; route: Implementation Review; independent source review required: `Yes`.
- Classification evidence: confirmed. A stored-data migration that removes containers, a new screen-streaming route with input, a base-image change, a cross-repository release order, and about 218 files.

## Review Scope

- Changed implementation reviewed: every changed source file of the server (`computers/`, `agent-tools/computers/`, the MCP provider, journal converters, `desktop-streams/`, `node-desktop/`, `api/{rest,websocket,security}`, the migration folder and registry, compositions, peers, GraphQL, settings, package "files") and the web (`ComputersPanel`, `DesktopTile`, `useRunComputers`, `useComputerFocus`, `useDesktopConnection`, `useVncSession`, `desktopStreamClient`, `computerToolResult`, `toolCardPresentation`, `ToolCallIndicator`, `RightSideTabs`, phone label, endpoints, localization). The browser-docker change is judged by its evidence (IMP-12) and the design's walk; the skills PR's `SKILL.md` was checked against the tool contract.
- Explicit exclusions: none. Step 11 (publish, pin, release) is the founder's gate (DEC-008) and has no code yet.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved basis understood: Yes. Design behavior map verified against the code: Yes. Architecture review: ARCH-REV-002 Pass, MP-001 and MP-002 resolved by DS-009 and the migration's retry statuses, both found in the code.
- Behavior-basis status: `Confirmed`.

| Behavior ID | Status | Implementation path and evidence |
| --- | --- | --- |
| BEH-001 | Confirmed | One manifest (`computer-tool-manifest.ts`) → native tools and `ComputerToolsMcpAdapterProvider`; `COMPUTER_*` codes; no old names in code (IMP-14, my spot search) |
| BEH-002 | Confirmed | `ComputerManager.create` plain branch: image `plainComputerImage()` from the shipped `docker/system-level.json`; env only `CHROMIUM_NO_SANDBOX=1`; no anonymous volumes, no node port (`computer-manager.ts:131-157, 319-344`) |
| BEH-003 | Confirmed | Node branch: release/setting image, relay offer env, pairing, `record.node.nodeId`, package import (`:351-363`), plus the screen port |
| BEH-004 | Confirmed | `ComputerReadiness.waitForBrowser` (`curl` to `127.0.0.1:9222/json/version` inside, 60 s, `COMPUTER_START_FAILED`) after pairing and import, before `ready` (`:364-365`) |
| BEH-005 | Confirmed | `runIn`: `timeout --signal=TERM --kill-after=5 N …argv` in `-w /home/autobyteus/workspace`, backstop N+15 s, `timedOut` = backstop or (124/137 and elapsed ≥ N) (`:193-206`) |
| BEH-006 | Confirmed | DS-004 (`ComputersPanel`, `useRunComputers` triggers: mount/run change, settled create/destroy, tile stream end gone/disconnected) and DS-005 (`/ws/computer-desktop` → `desktopTarget` → shared `DesktopViewers` → `DesktopStream` → `onInput` → `noteControlInput`) |
| BEH-009 | Confirmed (pending step 11) | browser-docker `186fbd6` (IMP-12, IMP-13); the pin waits for the publish |
| BEH-010 | Confirmed | One `removeRecord` for destroy, idle sweep and start sweep; DS-009 hook in the remote routes' child scope; the sealed migration |

## Supported Product Scenario And Reachability Gate (Mandatory)

| Scenario | Related | Kind | Actor | Goal | Entry | Shape | Path | Outcome | Evidence | Validity | Use |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| SCN-001 | REQ-002..007 | User | Agent + Studio user | Browse with a login handoff | tools; Computers tab | Normal | DS-001, 002, 004, 005, 006 | Task done, computer gone | requirements; PLC, CP probes | Supported Normal | Use |
| SCN-003 | REQ-003 | System | Agent | Evaluate a package | `create_computer({autobyteus})`, `delegate_task` | Normal | DS-001, 003, 009 | As today's sandbox | CMP live | Supported Normal | Use |
| SCN-004 | REQ-005, 011 | Operational | Node | No leftovers | destroy, idle, start, upgrade | Normal | DS-003, 006, 007 | Folders only | MIG-01, unit | Supported Normal | Use |
| SCN-005 | REQ-010 | Operational | Maintainer | Clean base image | release | Normal | DS-008 | Switch in use | IMP-12/13 | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Scenario / contract | Trigger | Path / consequence | Evidence | Disposition | Reason |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C-01 | The handoff says the idle sweep "re-reads `lastUsedAt` before it removes"; the code reads the records once per sweep and removes every ready record that was idle in that read (`computer-manager.ts:266-282`) | SCN-004, DS-006 | An agent calls `run_in_computer` on a computer exactly at its 30-minute mark, between the sweep's read and its `removing` write | Container removed while the command starts | code | Reject (no mechanism required) | The window is the moments around the 30-minute boundary that idle removal itself defines; no product goal makes that timing normal (Principle 6). During a command `lastUsedAt` is at most about 11 minutes old (start write, a 600 s limit plus backstop), so a running command is never idle. The handoff's sentence is wrong and should be corrected (noted for delivery) |
| C-02 | The forced `lastUsedAt` write at the end of each command (outside the throttle) | DS-002, data-contract §3.1 | A command near its 600 s limit | Without it, the last write could be the start's | code `:199` | Reject as a finding; deviation holds | Keeps "use" true after long commands; one extra write per command |
| C-03 | The input filter reports types 4, 5 and 255 as use; they are forwarded only in Control | DS-005, REQ-005 | User operates the screen | `onInput` → `noteControlInput` | `rfb-viewer-input-filter.ts:37, 210`; `desktop-stream.ts:126` | Reject; deviation holds | Exactly the messages View drops; watching sends none, so View never keeps a computer alive, as AC-004 requires |
| C-04 | The panel refreshes on any `gone` or `disconnected` end, not only 4404 and 4502 | DS-004 | A tile stream ends | One extra `GET /rest/computers` | `ComputersPanel.vue:107-109` | Reject; deviation holds | `disconnected` also covers 1005 and unlisted codes; a refresh is cheap and catches removal during reconnects |
| C-05 | The migration's `containers` trigger also fires on `sbx_*` folders under `sandboxes/` or `computers/` | DS-007, MP-002 | A node whose records file was lost | One `docker ps` call | `sandboxes-to-computers-migration.ts:231-240` | Reject; deviation holds | Records files of past sandboxes always exist in practice (written at create, rewritten on removal), so this adds only the lost-record case, and it keeps a retried run finding the node after item 4 moved the folders |
| C-06 | `20261207_sandboxes_to_computers` is not appended to `released-migration-order.json` (the design said it is) | Data Migration Guideline; RELEASE.md "Cutting The Release" | Release | The recorder writes the registry's order at release | RELEASE.md: "Nobody edits the list by hand"; `e787c3a0dd` added the last ID at a release | Reject; deviation holds | The design's step was wrong and the implementation follows the release rule; the registry-tail tests were updated (`peer-private-network-provider…test.ts:58`, five chain tests) |
| C-07 | Frozen readers are named `released-sandbox-data.ts` and `released-node-identity.ts`, not as the design names them; `isReleasedNodeId` comes from the shared pre-290 frozen file | Guideline §4 | — | Only names | migration folder | Reject; deviation holds | Same content as designed; the shared file holds only the ID shape, the new file the post-290 path |
| C-08 | `computer-manager.ts` is 446 effective lines (sandbox-manager was 329 at base) | Size rule | — | ≤ 500 | measured | Reject | One governor for both kinds; readiness, records, images, Docker and folders are their own files, as the design's file mapping says |
| C-09 | Idle sweep started after `sweepAtStart` resolves, in the background; a create during the start sweep, or a `close()` before it resolves, interleaves | DS-003/006 | A create within seconds of node start; a shutdown within seconds of start | A new container swept, or an unref'd interval after close | `computer-composition.ts:47` | Reject | Same artificial-timing premise rejected in 581 CRR-001 C-03; unchanged by this ticket |
| C-10 | A record stuck in `removing` after a failed `docker rm` still counts toward the limit of four until node start | REQ-005 | The user stops Docker Desktop while computers exist, then the idle sweep fires | Limit reached early | `removeRecord`, `create` `:158-164` | Reject (pre-existing) | Identical in 581's `sandbox-manager`; needs a user action against a running computer; noted as a residual risk |
| C-11 | The MCP structured result drops `node: null` and empty `teams` (the platform's "no empty fields" rule) while data-contract §1.1 lists `node: null` | AC-002 | MCP runtimes | An absent key reads as null | skill line 66 says so | Reject | Platform rule since 581; the skill documents it; doc note for the contract |
| C-12 | `ToolCardPresentation` gained `action`; specs that pin the presentation outside the changed ones | Lesson (exact shapes) | — | — | ran `toolLifecycleHandler.spec.ts`, `teamTaskApprovalHydration.spec.ts`: 22 passed | Reject | No stale pin |

## Structural / Design Checks

| Check | Result | Evidence | Required Action |
| --- | --- | --- | --- |
| Task design health assessment preserved | Pass | Desktop pipe generalized into `desktop-streams/`; full rename | — |
| Matches approved supplements | Pass — deviations recorded, reasons hold | data-contract §1–§3 as built; deviations C-02..C-07 | — |
| Data-flow spine clarity | Pass | DS-001..009 each traced to code lines (table above, Upstream section) | — |
| Ownership boundary preservation | Pass | `ComputerManager` only reader/writer of records; Docker only in `ComputerDocker` (runtime) and the migration's sealed caller; routes thin | — |
| Off-spine concerns | Pass | readiness, images, folders, records store, throttle maps | — |
| Capability reuse | Pass | node-desktop pipe moved and reused; pairing reused | — |
| Reusable owned structures | Pass | `DesktopTarget`, `DesktopStreamCloses`, `parseDesktopStreamQuery` shared by both routes | — |
| Shared-structure tightness | Pass | `ComputerRecord.node` null or block; `expiresAt`, `nodeId`/`image` result fields gone | — |
| Repeated coordination | Pass | One `removeRecord` for every removal | — |
| Empty indirection | Pass | `DesktopStream` options carry per-route closes and input (second subject) | — |
| Separation of concerns, file responsibility | Pass | as mapped | — |
| Dependency direction | Pass | `remote.ts` gets a `(nodeId) => void`; `desktop-streams` imports only node-access types; the migration imports only `app-data-migrations` | — |
| Visible dependencies (P16) | Pass | Routes get the manager by argument; the one process binding kept and renamed (loud on absence) | — |
| Authoritative boundary | Pass | No caller reads `computers.json` or calls Docker besides the manager | — |
| File placement / layout | Pass | `src/computers/` flat; `desktop-streams/` new | — |
| Interface clarity | Pass | `listForRun`, `desktopTarget`, `noteControlInput`, `notePeerActivity`; `/ws/computer-desktop` separate from `/ws/node-desktop` | — |
| Naming / vocabulary | Pass | One word "computer"; other "sandbox" meanings only (IMP-14; spot search) | — |
| No unjustified duplication | Pass | — | — |
| Patch-on-patch | Pass | — | — |
| Dead code in touched files | Pass | `tsc --noUnusedLocals --noUnusedParameters --rootDir .`: no hit in changed source; every new localization key has a reader; `VncViewer`, `nodeDesktopClient`, `includeVnc` removed | — |
| Test scenarios requirement-aligned | Pass | manager (fake Docker and clock), desktop streams, routes, permissions NAS-64/65, migration fixtures per shape, web specs, live PLC/CMP/MIG, panel probe | — |
| Test helpers / structure | Pass | — | — |
| No stale tests | Pass | Registry-tail pins updated; my extra runs of the two unchanged presentation specs pass | — |
| API/E2E readiness | Pass | Committed and clean; images kept for reruns; "Not run" list is clear | — |

## Source File Size And Structure Audit

| Source file | Base | After | `>500` | `>220` | Note |
| --- | --- | --- | --- | --- | --- |
| `computers/computer-manager.ts` | 329 (as sandbox-manager) | 446 | Pass | Over 220 | One governor (C-08) |
| `app-data-migrations/migrations/sandboxes-to-computers/sandboxes-to-computers-migration.ts` | 0 | 265 | Pass | Over 220 | One sealed migration, five items |
| `compositions/build-studio-server.ts` | 500 | 500 | Pass (not grown) | — | New argument folded into existing lines |
| `components/workspace/tools/DesktopTile.vue` | 0 (NodeDesktopTile) | 277 | Pass | Over 220 | Mostly the moved tile; one owner |
| `app-data-migration-registry.ts` | 263 | 269 | Pass | — | One line plus comment |
| Others changed | ≤ base or small | — | Pass | — | Measured: `services/server-settings-service.ts` 479, `peer-pairing.ts` 415, `baseServerManager.ts` 458, unchanged in size |

## Legacy / Backward-Compatibility Verdict

| Check | Result | Notes |
| --- | --- | --- |
| No backward-compatibility mechanisms | Pass | No aliases; old names only inside the sealed migration |
| No legacy behavior retained | Pass | `lifetimeMinutes` refused as an unknown argument |
| Dead code removed | Pass | — |
| Persisted-data decision followed | Pass | `Migration Required`, sealed, STARTUP_ONLY, gating nothing, retry statuses as designed |
| No dual reads/writes | Pass | `PeerStore` reads only `computer` |
| Migration mechanics | Pass | Items, statuses, timeouts, idempotence, atomic writes with file mode, `.env` byte-preserving rename |

## Dead / Obsolete / Legacy Items Requiring Removal

None.

## Docs-Impact Verdict

- Docs impact: `Yes`; the implementation updated GLOSSARY, TESTING, server and web module docs and the Node Access Model. Lines for delivery's doc sync (no source change needed):
  - `implementation-handoff.md`, Environment Or Dependency Notes: the idle sweep does not re-read `lastUsedAt` before removing (C-01); say "skips computers that are not `ready`".
  - `design-spec.md` Migration Plan: "Its ID is appended to `released-migration-order.json`" → the release records it (C-06); the frozen file names (C-07); the `containers` trigger includes `sbx_*` folders (C-05).
  - `data-contract.md` §1.1: MCP results leave out `node` when null and empty `teams` (C-11), as the skill already says.
  - AR-006's stale `remote.ts` line citations in the design.

## Additional Material Premise Validation

None new; MP-001 and MP-002 confirmed resolved in code (DS-009 hook; `FAILED` with retry, Docker timeouts 20 s / 60 s).

## Review Scorecard (Mandatory)

- Overall: 9.4 / 10 (simple average; not the decision rule)

| Priority | Category | Score | Why | Weak | Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.5 | Every spine maps onto code, both kinds through one governor | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | Manager owns records; Docker one owner; routes thin; DS-009 through a passed function | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.4 | Subject-specific routes and manager methods | — | — |
| 4 | Separation of Concerns and File Placement | 9.3 | `desktop-streams/` and `computers/` clear | The manager is near its limit (446) | Keep new behavior out of it in ticket 2 |
| 5 | Shared-Structure / Data-Model Tightness | 9.4 | Record and result tightened | — | — |
| 6 | Naming Quality and Local Readability | 9.4 | One vocabulary; rename complete | — | — |
| 7 | API/E2E Readiness | 9.2 | Committed, evidence rich | Plain computers need the new base published before a real release (step 11); packaged-app and real-route browser checks not run | API/E2E as listed |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.3 | Timeout, readiness, idle, migration retry all as designed | Handoff text on the sweep guard is wrong (C-01) | Correct the text |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | Clean cut; sealed migration | — | — |
| 10 | Cleanup Completeness | 9.4 | No dead code or orphan keys found | — | — |

## Findings

None blocking. Non-blocking notes are the candidate rows above and the doc lines in the Docs-Impact Verdict.

## Follow-ups

- Follow-ups this review added: None.

## Classification

N/A (Pass).

## Recommended Recipient

`/api_e2e_engineer` (primary), then the informational notice to `/implementation_engineer`.

## Residual Risks

- **Release order (DEC-008, step 11):** the shipped pin is still the old base, which reads only `mobile-safe`; a plain computer on it would start Chromium with its own sandbox and fail. Every live check used `autobyteus-local/chrome-vnc:739-default`. Merge and release wait for the publish and the pin.
- **Packaged app:** `docker` on the packaged server's PATH (IMP-15 code path only) and `docker/system-level.json` in the staged server (architecture test only) are unproven in a real package.
- **The real `/ws/computer-desktop` in a browser through a built host**, the browser-automation skill in a live agent run, and a computer with AutoByteus kept alive through a long delegated run on a host with a shortened idle time (CMP-06 proves only that `lastUsedAt` advances) are left to API/E2E.
- **CMP-01's Codex turn** waits for the user to renew the test vault's OpenAI key.
- **A `removing` record after a failed `docker rm`** keeps counting toward the limit until the node restarts (pre-existing since 581, C-10).
- My own check (CR-739-CHK-01): the server integration suite, which implementation did not run, at `0912e2f186` (code `e180c02607`): `vitest run tests/integration .integration.test.ts` gave 551 passed, 21 failed, 72 skipped. All 21 failures are Brief Studio and standalone-package tests that read `applications/brief-studio/dist/importable-package`, which this worktree has not built (`test:integration:prepare` not run; `ENOENT`), so they are environment, not this change. The files this change touches gave 101 passed: `tests/integration/credential-proxy` (including the two-node relay through the restructured `remote.ts`), `desktop-streams`, `node-desktop`, `tool-list-updates` and `agent-tools`. API/E2E runs the whole suite with its prerequisites prepared.

## Latest Authoritative Result

- Review Decision: **Pass** (round 3, CRR-004). The base merge is correct, CR-001 is fixed, and the ticket's code is as passed in CRR-001.
- Review Entry Point: Implementation Review (Targeted Delta Review)
- Supported Product Scenario Gate: Pass; Material-Premise Gate: Pass
- Score Summary: 9.4 average, every category ≥ 9.2
- Recommended Recipient: `/api_e2e_engineer` (no product code changed since API-REV-001; the merge's meeting points are listed in CRR-003 for its reuse decision)
