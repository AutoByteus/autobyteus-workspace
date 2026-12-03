# Code Review Report

## Review Round Meta

- Review Entry Point: `Implementation Review`
- Requirements Doc Reviewed As Context: `requirements-doc.md` (Round 2: REQ-R2-1…6, AC-R2-1…6)
- Investigation Notes Reviewed As Context: `investigation-notes.md` (as the design cites it)
- Solution Revision Record Reviewed As Context: `solution-revision-record.md`
- Design Spec Reviewed As Context: `design-spec.md` (Round 2: R2-a…R2-d; the SR-004 revision: MP-001, AR-003…AR-006; SR-005: AR-007; SR-006: K4, DI-R2-1 a follow-up, the `memory/episodic/` exclusion)
- Supplemental Task Artifacts Reviewed As Context: `round-2-proposal.md`, `follow-ups.md` (FU-001, FU-002 = autobyteus-713)
- Relevant Solution Revision IDs: SR-003…SR-006
- Design Review Report Reviewed As Context: `design-review-report.md`
- Architecture Review Revision Record Reviewed As Context: ARCH-REV-001…003 (Pass at 003)
- Relevant Architecture Review Revision IDs: ARCH-REV-003
- Implementation Handoff Reviewed As Context: `implementation-handoff.md` (IR-003)
- Implementation Revision Record Reviewed As Context: IR-001…IR-003
- Relevant Implementation Revision IDs: IR-002, IR-003
- Code Review Revision Record: `code-review-revision-record.md`
- Current Code Review Revision ID: `CRR-007`. Round 6 is a `Targeted Delta Review` of IR-006 (`de4503a0af`, K5; delivery's DEL-O05). CRR-006 was the test-code review (`api-e2e-test-review-report.md`).
- Round 5 (`CRR-005`) was a `Targeted Delta Review` of IR-005 (`182ddfc860`, one E2E file, no source), the fix for CR-002.
- Round 4 (`CRR-004`) was the `API/E2E Failure-Origin Review` of API-R2-09 (API-REV-003, evidence commit `1d1ee5139a`; code tested `0bc3bd009f`).
- Round 3 (`CRR-003`) was a `Targeted Delta Review` of IR-004 (`0bc3bd009f`, tests only), the fix for CR-001.
- Round 2 (`CRR-002`) was the `API/E2E Failure-Origin Review` of API-R2-06 (API/E2E evidence commit `6c9257fceb`; code tested `04a9ab356e`). Round 1 (`CRR-001`, below) stays as recorded.
- Current Review Round: `6` (round 1 was the first code review on 708; the ticket's Round 1 went the direct route)
- Review Scope: `Full Review` of Round 2's code: `git diff 76954a6776 04a9ab356e`, where `76954a6776` is the base merged at `5e3c05c0a9`. The branch head `307cb1fd0d` changes only ticket documents after `04a9ab356e`.
- Trigger: implementation engineer, IR-003, Large / High
- Prior Review Round Reviewed: N/A
- Latest Authoritative Round: 1
- Failure-origin and delivery fields: N/A

## Routing Classification Review

- Task size: `Large`
- Architectural risk: `High`
- Selected route: `Implementation Review`
- Independent source review required by the classification: `Yes`
- Classification evidence or correction required: confirmed. The change alters the start-up migration runner, and a new registered migration rewrites stored user data.

## Review Scope

- **Changed implementation and behavior reviewed:**
  - R2-a, the runner: `inFlight` is the only owner of "running"; an interrupted `RUNNING` record resumes; the recovery action.
  - R2-b, the repair `20261203_old_team_member_attachment_links_v1`: K1–K4, the backup rule, the status.
  - The registry entry.
  - The guideline's §8 paragraph.
  - R2-c's audit and the changed specs and E2E, as test readiness.
- **Files read:**
  - `app-data-migration-runner.ts` in full: `runPending`, `runMigration`, `runDefinition`, `runDefinitionWithRecordLock`, `classifyRecoveryAction`, `executeDefinition`, `writeLog`.
  - `app-data-migration-registry.ts`.
  - The five files of `migrations/old-team-member-attachment-links-v1/`.
  - For comparison: `20260926`'s `team-context-file-locator-transition.ts` and `context-file-current-locator-validator.ts`; `20261119`'s `attachment-link-conversion.ts`.
  - Today's serving route `api/rest/context-files.ts:200-224` and `agent-run-metadata-store.ts:39-47`.
  - The runner spec diff, and `late-predecessor-audit.test.ts:330-479`.
- **Checks:** not re-run. Every recorded check ran on `04a9ab356e`, and no code changed after it (`git diff --name-only 04a9ab356e 307cb1fd0d` lists only ticket files). The evidence matches the handoff:
  - IMP-R2-13: 113/113;
  - IMP-R2-09: tsc exit 0;
  - IMP-R2-14: 4 passed;
  - IMP-R2-15: 5 passed;
  - IMP-R2-01: runner spec red 4/26 on the base runner;
  - IMP-R2-06 and IMP-R2-12: red on the base and before K4.
- **Explicit exclusions:**
  - autobyteus-713 (DI-R2-1), and links in Team task records and message logs (SR-006);
  - released migrations, which are sealed and unchanged.

## Upstream Behavior And Production-Path Basis Confirmation

- Approved requirements basis understood: yes. REQ-R2-1's wording still describes the old lease window; SR-004 and SR-005 replace it in the design (see Residual Risks, note N-1).
- Design-spec behavior map verified against the implementation: yes (table below).
- Design review report and round confirmed: ARCH-REV-003 Pass.
- Behavior-basis status: `Confirmed`

| Behavior | Status | Evidence |
| --- | --- | --- |
| R2-a / AR-007: `inFlight` is the only owner of "running" | Confirmed | `runDefinition` refuses a duplicate by `inFlight` (`runner.ts:123-125`). `runDefinitionWithRecordLock` no longer refuses on the record; it reads `RUNNING` only to mark the log `resumed=after an interrupted start`. The time window, its option and `isCurrentlyRunning` are gone: a repository-wide search finds no `staleRunningMs`, `DEFAULT_STALE_RUNNING_MS` or `isCurrentlyRunning` |
| R2-a: an interrupted migration resumes first, in order | Confirmed | `runPending` walks the definitions in registered order and skips only `SUCCEEDED*`. A `RUNNING` record therefore runs at its place, sequentially, before every later definition, which is case 2's defect fixed (IMP-R2-14). `runMigration` reaches the same path (it is `ANYTIME`-only) |
| R2-a: the recovery action | Confirmed | `RUNNING` with an `inFlight` entry → `NONE`; otherwise the `FAILED`/`NOT_RUN` answer (`runner.ts:167`) |
| R2-b / AR-003: owner proof by folder and file | Confirmed | `convertOldMemberLink`. K1 and K3: one selector match in the folder's Team tree (`members` and `formerMembers`), then the file in that member's `context_files` under a valid stored name, giving `buildFinalContextFileLocator(team_member_final)`. K2: the file in the run's own `context_files`, giving `agent_final`. `<X>` is never read as authority. Anything else is `unprovable`, kept, with a reason |
| SR-006 K4 | Confirmed | `convertOwnTeamRouteLink` converts only a Team-route link whose run segment is the folder's own run, with K2's proof. Another run's Team-route link is `not_old`, so it is untouched and unreported. Today's route answers 404 for it (IMP-R2-12). `20261119` converts only `/agent-collaborations/` links, so K4 does not overlap it |
| R2-b: the 677 backup rule | Confirmed | Per file: pre-check, then the frozen transform, a copy, an atomic rewrite, a re-read, and the copy deleted. A failure restores and checks the original byte for byte; only a copy whose restore failed is kept, and then the backup folder stays. A leftover temporary file and a leftover copy are handled on retry |
| R2-b: frozen | Confirmed | Imports are `frozen/…` and Node only; `app-data-migration-boundaries` is in IMP-R2-13 |
| AR-005: the status | Confirmed | `scannedCount` (files), `migratedCount` (files rewritten), one `SKIPPED` detail per unprovable link (`<file> line N.media…`), `SUCCEEDED_WITH_WARNINGS` when any link is unprovable or a file unparseable, `FAILED` when a file failed |
| REQ-R2-5: appended last | Confirmed | Registry entry last; registry-order test in IMP-R2-13 |
| REQ-R2-3: untouched installs | Confirmed | E2E byte-identical case (IMP-R2-14), with `memory/episodic/` excluded as SR-006 accepted |
| R2-c / AR-004: the audit | Confirmed | 48 pairs through the real registry, in order against late. `heldWith` takes the transitive closure of `prerequisiteMigrationIds`, so P's indirect dependents are held with it. Each pair asserts its decided outcome; the four "lost" Ps are autobyteus-713's evidence |

## Supported Product Scenario And Reachability Gate (Mandatory)

| ID | Scenario | Validity | Use |
| --- | --- | --- | --- |
| S-1 | An upgrade interrupted during `20260926` (crash or quit) and restarted (case 2) | Supported Normal (the ticket's defect) | Use |
| S-2 | An install already left in the defect state (`20261111` done, `20260926` skipped) upgrades to this build | Supported Normal | Use |
| S-3 | An ordinary in-order upgrade where `20260926` gave a task run its Team-route link and `20261017` moved it (K4) | Supported Normal (SR-006; IMP-R2-12 shows 404) | Use |
| S-4 | A fresh or fully migrated install starts on this build | Supported Normal | Use |

### Candidate Finding And Mechanism Gate

| ID | Observation | Disposition | Reason |
| --- | --- | --- | --- |
| C-1 | `20260926` also converted absolute local URLs (this origin or localhost) and links with a `?…#…` suffix (`localContextFileRoute`). The repair matches only the exact relative `/rest/team-runs/<X>/members/<s>/context-files/<f>`, so such a link stays, reported as "not the stored link form" | Reject | No released writer stored them. Before `20260926` (`e06080b002`), the server built the final link as relative `/rest/team-runs/…/members/…` (`context-file-owner-types.ts:94`), and the web sent `attachment.locator` as returned. `20260926`'s absolute handling was defensive. If one exists, it is named in the status, not altered |
| C-2 | Two members matching one selector: `20260926` narrowed them by the file's presence and the trace's provenance; the repair reports it as unprovable | Reject | AR-003 decided this ("two members matching one selector is unprovable too"). It is conservative and named |
| C-3 | Could today's runtime still write a Team-route link into a trace under `memory/agents/<run>/`, so that K4's one-time conversion would not cover later ones? | Reject | No evidence of such a writer. The predecessors file reasons that a run reaches `memory/agents/` only through the three prerequisites. The handoff's Known Risk covers the open-Task case, where both links serve the same file |
| C-4 | The conversion decodes a candidate file as UTF-8, so an invalid byte on an untouched line would be re-encoded | Reject (note) | As in 677's migration: the server's writers produce valid UTF-8, and only files that hold the marker bytes are decoded |
| C-5 | `20261017` run late leaves the standalone hub's `run_metadata.json` without `address` ("inert residue") | Reject | The metadata store treats `address` as optional and checks it only for an Org-contained unit (`agent-run-metadata-store.ts:41-47`). The fixture's hub is a standalone root (`released-task-agent-layout-fixtures.ts:51`) |
| C-6 | A crash during a restore leaves `.<file>.<id>-restore.tmp`, which the retry does not remove (it removes only `.<file>.<id>.tmp`) | Reject | It needs a crash inside the failure path's restore. The name does not match `raw_traces_*.jsonl`, so nothing reads it |

## Structural / Design Checks

| Check | Result | Evidence |
| --- | --- | --- |
| Data-flow spine | Pass | Runner: one owner (`inFlight`) and one path (`runDefinition` → `runDefinitionWithRecordLock` → `executeDefinition`). Repair: list folders, then for each source pre-check, transform, then copy, write, verify, delete |
| Ownership and boundaries | Pass | The repair owns its frozen readers: tree members, folders, conversion. Its prerequisites are the three folder placers, and every earlier migration is classified in the predecessors file |
| Interfaces | Pass | `resumed` is a parameter, not state. `OldLinkConversion` is a discriminated union. Nothing is added to the record schema |
| File placement | Pass | Its own frozen folder of five files, each with one job |
| Shared structures | Pass | `buildFinalContextFileLocator` and `assertStoredFilename` come from `frozen/`; the targets are `20261119`'s forms |
| Naming and readability | Pass | The doc comments state K1–K4 and why `<X>` is not authority |
| No legacy retention | Pass | The time window is removed, not kept beside `inFlight` (rule 11); the runner tests that pinned it were rewritten |
| Cleanup | Pass | No dead code in touched files |

## Source File Size And Structure Audit

No changed source file is near the 500-line limit, and no change is large:
- the runner: 268 non-empty lines, down from 271 on the base (+17/−22);
- the repair's largest file: 178 non-empty lines; the conversion file: 83;
- the registry: +6.

## Legacy / Backward-Compatibility Verdict

Pass. No compatibility path is added. The repair is a forward one-time migration (`Migration Required`), and the historical shapes live only in its frozen folder.

## Dead / Obsolete / Legacy Items Requiring Removal

None. `isCurrentlyRunning`, `DEFAULT_STALE_RUNNING_MS`, the `staleRunningMs` option and their tests were removed.

## Docs-Impact Verdict

- Docs impact: `Yes`, done in the change.
- Why: the runner rule changed.
- Files: `docs/design/data_migration_guideline.md` (MP-001 and the resume rule). The release notes (REQ-R2-6) are delivery's.

## Additional Material Premise Validation

- MP-001 (one live server per data root) was decided by the designer in SR-004 and confirmed by ARCH-REV-003. The runner depends on it, and the guideline now states it. No new premise.

## Review Scorecard (Mandatory)

- Overall score: 9.5 / 10

| Priority | Category | Score | Why This Score | What Is Weak / Holding It Down | What Should Improve |
| --- | --- | --- | --- | --- | --- |
| 1 | Data-Flow Spine Inventory and Clarity | 9.6 | One owner of "running"; a linear per-file pipeline in the repair | — | — |
| 2 | Ownership Clarity and Boundary Encapsulation | 9.5 | Frozen, self-contained; prerequisites and the predecessors classification are explicit | — | — |
| 3 | API / Interface / Query / Command Clarity | 9.5 | `resumed` as a parameter; a typed conversion result; no schema change | — | — |
| 4 | Separation of Concerns and File Placement | 9.5 | Five small files, one job each | — | — |
| 5 | Shared-Structure / Data-Model Tightness | 9.4 | Reuses the frozen locator builder and validator; targets match `20261119` | `isFile` is duplicated from `20261119` | Acceptable: frozen migrations do not share code |
| 6 | Naming Quality and Local Readability | 9.4 | Doc comments carry the K1–K4 rules | `execute()` packs eight counters on one line | — |
| 7 | API/E2E Readiness | 9.6 | Specs plus gated E2E cases red on the base (or before K4) and green after; the audit is self-describing | — | — |
| 8 | Runtime Correctness And Behavioral Fidelity | 9.4 | Matches AR-003 and SR-006. Unprovable links are kept and named; the backup rule matches 677's | C-1, C-2: conservative choices that leave rare forms unconverted, but named | — |
| 9 | No Backward-Compatibility / No Legacy Retention | 9.6 | The window was removed outright | — | — |
| 10 | Cleanup Completeness | 9.5 | No leftovers of the window anywhere | — | — |

## Round 2 Failure-Origin Finding (CRR-002)

### CR-001 (API-R2-06): four registry-position tests still pin `20261201_peers_to_node_keys` as the registry's tail

- **Failure:** the server unit suite gives `4 failed | 9636 passed`. The four files alone pass 37/37 on Round 1's tree `91019ace0d` and fail 4 on `04a9ab356e`, so this change caused it. Evidence: `evidence/api-e2e/R2/API-R2-06-server-unit-FAIL.txt`.
  - `peers-to-node-keys-migration.test.ts:54-58`: "is registered last" (`listDefinitions().at(-1)` is `PeersToNodeKeysMigration`);
  - `delegated-run-own-attachment-links-app-data-migration.test.ts:197-205`: `ids.slice(at - 1)` ends at `20261201_peers_to_node_keys`;
  - `delegated-copy-own-file-complete-v1-app-data-migration.test.ts:144-…`: `definitions.slice(at + 1)` lists the tail;
  - `collaborators-to-delegated-runs-v1-app-data-migration.test.ts:124-…`: the tail list after `index`.
- **The approved behavior still holds:** REQ-R2-5 appends the repair last. These tests assert the previous tail, which this change replaced, so they are stale. The product is not wrong.
- **Origin:** implementation, `Local Fix`. The repository's practice is that the change appending a migration updates these pins: 677 did it in `67f9349d08` ("pinned migration lists"), and 661 did it for `20261201`. IMP-R2-13's spec set ran the registry-order test but not these four.
- **Required action:**
  - Append `20261203_old_team_member_attachment_links_v1` after `20261201_peers_to_node_keys` in the three tail lists, with a one-line comment in their style.
  - Restate peers-to-node-keys' "is registered last" test as its position: right after `20261130_message_sender_marks`, followed only by the repair. Rule 11: a test of the old tail is rewritten to today's order, not loosened.
  - Rerun the four files, and record the server's whole `test:unit`.
  - My sweep for tests pinning the tail (`listDefinitions().at(-1)` and lists ending at `20261201_peers_to_node_keys`) finds exactly these four.
- **Review gap I own:** in CRR-001 I reused IMP-R2-13 and did not sweep for tests that pin the registry's tail, although the change appends to the registry. The pattern was known from 677's `67f9349d08`.
- **Not this change:** `file-system-watcher.integration.test.ts` timed out twice, then passed 2/2 on `04a9ab356e` and 3/3 on Round 1's tree, with `fseventsd` near 80% CPU. That is TESTING.md's "File watching on a busy Mac"; Round 2 touches no watcher code. No follow-up: it does not fail on the base.
- **Not affected:** typecheck; `test:integration` otherwise (550 passed); 677's released-build upgrade E2E through this build's chain, with the repair (UP-001, UP-002); the reused gated E2E and spec set.

## Round 3 Targeted Delta Review (CRR-003): IR-004

- **Delta read:** `0bc3bd009f` changes four test files and no source (`git diff --name-only 04a9ab356e d35039a1cd` outside `tickets/`).
  - The three tail lists end with `20261203_old_team_member_attachment_links_v1` after a one-line comment in their style.
  - peers-to-node-keys' test now states its position: the entry before it is `20261130_message_sender_marks`, and after it only the repair. That is today's order restated exactly, not loosened (rule 11).
- **Sweep repeated:** no test still pins `.at(-1)` or a list ending at `20261201_peers_to_node_keys`.
- **Checks:** reused, not re-run. IMP-R2-16 ran the server's whole `test:unit` at `0bc3bd009f`: 1,151 files and 9,640 tests passed, exit 0. Every other recorded check stands, because no source changed after `04a9ab356e`.
- **Result:** CR-001 resolved. No new findings. The CRR-001 scorecard is restored (9.5 / 10).

## Round 4 Failure-Origin Finding (CRR-004)

### CR-002 (API-R2-09): an E2E case still asserts the removed 15-minute window

- **Failure:** `autobyteus-server-ts/tests/e2e/secret-management/custom-provider-readable-id-startup-migration.e2e.test.ts:835-889`, "serves while a fresh recent RUNNING record holds custom providers back, then converges through the ordinary stale retry".
  - The case stages a `RUNNING` record with `startedAt: now` and expects the first start to leave it `RUNNING`, attempts 1, with custom providers pending.
  - It then backdates the record 16 minutes (`:875`) and expects the second start to retry it.
  - At `0bc3bd009f` the first start already runs it again: `SUCCEEDED`, attempts 2 (`:864`). The case fails in both whole runs and alone, and passes alone on the base.
  - Evidence: `evidence/api-e2e/R2/API-R2-09-custom-provider-running-record.txt`.
- **The approved behavior holds:** under MP-001 and AR-007 (SR-004, SR-005), a `RUNNING` record found at start-up was left by a gone process and runs again at once. The case asserts the window that SR-005 removed, so the test is stale, not the product.
- **Origin:** implementation, `Local Fix`. Existing tests of the removed window belong to this ticket and are rewritten to the approved behavior (DESIGN.md rule 11; ticket-scope: "Existing tests assert behavior this change removed").
  - SR-005 named only the runner spec's three cases, and the implementation updated those.
  - This E2E case pins the same window by value (`16 * 60 * 1000`), not by the option's name.
- **The capability gate stays proven:** the case's first half was the E2E proof that custom providers are held back while the migration has not succeeded. The case at `:892` of the same file already proves that through the reachable state: the migration ends `FAILED`, custom providers refuse with `CUSTOM_PROVIDERS_MIGRATION_PENDING` while built-in runs start, and a Settings retry makes them available. So nothing needs `/solution_designer`.
- **Required action:**
  - Rewrite the case to today's rule: a `RUNNING` record found at start-up (from a process that is gone) runs again in that start: `SUCCEEDED`, attempts 2, V3 `{ version: 3, providers: [] }`, the selector restored, and the server serving. No backdating step and no second start.
  - Remove the "held while RUNNING at start-up" half, with a one-line reason: that state no longer exists at start-up, and `:892` proves the gate.
  - Rename the case to what it proves.
  - Rerun this file under the E2E gate after the server build, and record it.
- **Sweep:** by value as well as by name, I searched `tests/` for `16 * 60`, `15 * 60 * 1000`, "stale" and backdated `startedAt`. Only this case depends on the window. Every server suite has now run whole on this change:
  - unit: IMP-R2-16;
  - integration: API-R2-06;
  - e2e: API-R2-07.

  This case is the only one of their failures that the change caused.
- **Review gap I own:** in CRR-001 I searched for the removed window by its names and by `15 * 60 * 1000`, but not by a backdating value such as `16 * 60 * 1000`. My own lessons say to search for a removed behavior by its values, not just its names.
- **Not this change (API/E2E's classification, which I agree with):**
  - EC-06 is the known base red (696 FU-003);
  - DCF-E2E-007 is an FSEvents environment timeout that passes alone;
  - RC-13's file passes whole alone (61/61).

## Round 5 Targeted Delta Review (CRR-005): IR-005

- **Delta read:** `182ddfc860` changes only `custom-provider-readable-id-startup-migration.e2e.test.ts`. `git diff --name-only 0bc3bd009f ec0796f2a1` outside `tickets/` lists only that file.
- **The rewritten case (`:835`)** stages the released V2 file, the selector fixture and a `RUNNING` record (attempts 1, `startedAt` now). One start must show:
  - health 200;
  - no `CUSTOM_PROVIDER_READABLE_ID_STARTUP_BLOCKED`;
  - `SUCCEEDED` with attempts 2;
  - `{ version: 3, providers: [] }`;
  - the selector restored to `READABLE_IDENTIFIER`.
- **Removed:** the backdating and the second start. The "held at start-up" half is gone, with a one-line reason pointing to the `FAILED` gate case. The case's name says what it proves.
- **Rule 11:** the case is rewritten to the approved rule, not loosened. Its helpers (`expectCustomProvidersPending`, `OLD_IDENTIFIER`, `PrismaClient`) are still used elsewhere in the file, so nothing is left dead.
- **Checks:** reused. IMP-R2-17 ran the file alone under `env -i` on the server built from the same source: 5/5, and `tsc` of the file exits 0. Every other suite stands as CRR-004 recorded.
- **Result:** CR-002 resolved. No new findings. The scorecard is restored (9.5 / 10).

## Round 6 Targeted Delta Review (CRR-007): IR-006, K5

- **Delta read:** `git diff 182ddfc860 de4503a0af` outside `tickets/` lists six files. The 23 unrelated files that a replace briefly touched are not in it.
  - `old-member-link-conversion.ts`: `COLLABORATION_ROUTE` matches the Team or the Org route, and `convertOwnCollaborationRouteLink` applies to a run of its own whose link names that run, with K2's proof.
  - The predecessors file and the main file change only comments and texts.
  - Tests: a K5 spec, the audit's `20261017` world, and a new E2E case.
- **Evidence read:** IMP-R2-18, the probe on the built server:
  - Org-route links of an Org member's delegated runs (`c5-analyst`, `c6-helper`, in `agents/`) answer 404;
  - an Org agent unit (`director-o`, in `agents/`) answers 200 at the Org route and at `/rest/runs/`;
  - a Team unit's member (`eng-lead-o`) answers 200 at the Org route.
  - IMP-R2-24 (10/10) and IMP-R2-25 (151/151) are reused.
- **What is right:** converting a delegated run's own Org-route link, which today answers 404, with K2's proof, fixes a real lost-attachment case. The code is a small, consistent extension of K4.

### CR-003: K5 rewrites the Org-route links of Org agent units, the form today's app still writes for them

- **Supported scenario:** in today's app, a user messages an Org agent unit with an attachment.
  - The web finalizes it with `buildOrgMemberFinalContextFileOwner` (`autobyteus-web/stores/agentOrgContextsStore.ts:338`).
  - The server builds `/rest/agent-org-runs/<org>/agent-runs/<unit>/context-files/<file>` (`context-file-owner-types.ts:162`).
  - The unit's folder is `memory/agents/<unit>/`, which IMP-R2-18 shows for `director-o`.
- **Forward path:** `listOldLinkOwnerFolders` lists the unit as `own_run`. `mayHoldConvertibleLink` matches `/agent-runs/`, and `COLLABORATION_ROUTE` matches its own link. Its file is in its `context_files`, so the trace is backed up and rewritten to `/rest/runs/<unit>/…`. The E2E asserts exactly this for `director-o`.
- **Consequence:** on every install whose Org agents received an attachment, even an install with no defect:
  - The repair rewrites, with a backup, user data that is current and served. That breaks REQ-R2-2 ("it changes nothing else"; it converts links not served) and REQ-R2-3. A fully migrated install is no longer byte-identical; AC-R2-3's fixture holds no Org-route link, so it cannot show this.
  - The unit's trace then mixes two forms, because the app keeps writing the Org-route form for the same run.
  - Start-up rewrites grow with Org use.
  - Files still open, so this is not data loss, but it is a rewrite the approved behavior excludes.
- **The rule it breaks:** SR-006 settled K4 by "if it is not served, add K4; if it is served, K4 is not needed". The design's data contract names an Org unit's target as autobyteus-29's form, which is the Org route.
- **Why it is not a Local Fix:** K5 itself has no recorded design basis.
  - No SR entry or design-spec section covers it. IR-006 cites SR-006, which approved K4 only.
  - The fix needs an owner rule the design must set: how the frozen repair tells an Org agent unit, which stays, from an Org member's delegated run, which converts. Candidates are `run_metadata.json`'s `containedIn` (a unit) against `delegatedFrom` (a delegated run), as `agent-run-metadata-store.ts:41-47` distinguishes them, or the Org's tree.
  - The implementer asked for this choice to be weighed.
- **Classification:** `Design Impact`, for `/solution_designer`:
  - record K5's behavior and its owner rule (an SR entry and the design spec);
  - leave Org units' served Org-route links unchanged;
  - extend AC-R2-3's untouched-install proof with an Org agent unit holding a current Org-route link.
  - Then a targeted delta review, and API/E2E.
- **Minor, for the same revision:** the migration's `description` now says "a moved task run's Team or Org route", but K5's runs are an Org member's delegated runs, not task runs.

## Findings

Round 1: none. Round 2: CR-001. Round 3: CR-001 resolved. Round 4: CR-002. Round 5: CR-002 resolved. Round 6: CR-003 (above).

## Follow-ups

- Follow-ups this review added: None. FU-002 (autobyteus-713) stands as SR-006 decided.

## Classification

N/A (Pass).

## Recommended Recipient

Round 6: `/solution_designer` (CR-003, `Design Impact`). Round 5 was `/api_e2e_engineer`; round 4 was `/implementation_engineer` (CR-002); round 3 was `/api_e2e_engineer`; round 2 was `/implementation_engineer` (CR-001); round 1 was `/api_e2e_engineer`.

## Residual Risks

- N-1: REQ-R2-1's text in `requirements-doc.md` still speaks of an "active lease within the stale window". SR-004 and SR-005 replace that in the design, and the code follows the design. The Solution Designer may want to align the requirement's wording before delivery.
- The handoff's Known Risks stand:
  - DI-R2-1 (autobyteus-713);
  - the repair scans traces only;
  - `20261017`'s inert residue;
  - K4 also converts an open Task's own Team-route link (both links serve);
  - the `memory/episodic/` exclusion.
- The C-1, C-2 and C-4 notes.

## Latest Authoritative Result

- Review Decision: `Fail` (round 6, CRR-007: Targeted Delta of IR-006). CR-003, `Design Impact`: K5 has no recorded design basis, and it rewrites Org agent units' current, served Org-route links.
- Review Entry Point: `Implementation Review`
- Score Summary: Runtime Correctness And Behavioral Fidelity 8.6 (CR-003); the other categories are as CRR-001.
- Recommended Recipient: `/solution_designer`. Then implementation, a targeted delta review, API/E2E, the test-code review and delivery.
- Round 5 result (CRR-005, superseded): `Pass`, 9.5 / 10, to `/api_e2e_engineer`.
- Round 4 result (CRR-004, superseded): `Fail`, CR-002, `Local Fix`, to `/implementation_engineer`.
- Round 3 result (CRR-003, superseded): `Pass`, 9.5 / 10, to `/api_e2e_engineer`.
- Round 2 result (CRR-002, superseded): `Fail`, CR-001, `Local Fix`, to `/implementation_engineer`.
- Round 1 result (CRR-001, superseded): `Pass`, `Implementation Review`, 9.5 / 10, to `/api_e2e_engineer`. Its cleanup-completeness score falls below 9.2 until CR-001 is fixed.
