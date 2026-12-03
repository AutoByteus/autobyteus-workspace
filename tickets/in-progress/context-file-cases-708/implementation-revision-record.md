# Implementation Revision Record

The current code and `implementation-handoff.md` are authoritative.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Solution Designer, design spec SR-001 (direct); Round 1 per the designer's split of 2026-12-03 | FU-707-01, FU-707-03 | `Initial Baseline` | SR-001 | Case 1 green; case 2 (A), a product defect, reported and left red for Round 2; FU-707-03 done |
| IR-002 | Architecture reviewer, ARCH-REV-003 (Pass); the designer's Round 2 notes; Round 2 | R2-a…R2-d, FU-001; new DI-R2-1 | `Requirement/Design Revision` | SR-003…SR-005, ARCH-REV-003 | Runner and repair done; AC-R2-1…3 green; audit 48 pairs decided; four predecessors lost when late (DI-R2-1), routed as Design Impact |
| IR-003 | Solution Designer, SR-006 (decisions on IR-002); Round 2 | DI-R2-1, the unchecked in-order link | `Requirement/Design Revision` | SR-006, ARCH-REV-003 | DI-R2-1 a follow-up (autobyteus-713, FU-002); the in-order Team-route link answers 404, so K4 added (red then green); the 48-pair table in the handoff |
| IR-004 | Code reviewer, CRR-002 (failure-origin review of API/E2E API-R2-06); Round 2 | CR-001 | `Local Fix` | SR-006, CRR-001, CRR-002, API-REV-002 | Four tests that pinned `20261201_peers_to_node_keys` as the list's end now include the repair; server `test:unit` 9640 passed, 0 failed |
| IR-005 | Code reviewer, CRR-004 (failure-origin review of API/E2E API-R2-09); Round 2 | CR-002 | `Local Fix` | SR-005, CRR-004, API-REV-003 | The custom-provider RUNNING-record E2E proves the resume-first rule; its file 5/5 |
| IR-006 | Solution Designer for the PM (evidence round before the founder's merge decision) and delivery's DEL-O05; Round 2 | DEL-O05; guideline §9; the release bisect | `Requirement/Design Revision` | SR-006, CRR-005 | Org members' delegated runs' Org-route links 404, so K5 added (red, then green); start-up cost measured; first 404 on an ordinary upgrade: v1.5.13-beta.5 (469's `1ee1ea61cf`) |
| IR-007 | Code reviewer, CRR-007 (CR-003, Design Impact); Solution Designer SR-007; Round 2 | CR-003 | `Requirement/Design Revision` | SR-007, CRR-007 | K5 limited to a delegated run (`delegatedFrom`, no `containedIn`) by a frozen reader; Org agent units untouched; AC-R2-3b; red then green |

## Revision Entries

### IR-001 — Round 1: case 1 on the current model; case 2 traced to a migration-order defect; FU-707-03

- Triggering role, report path, and round: Solution Designer, `design-spec.md` (SR-001), direct route; Round 1.
- Triggering finding IDs: FU-707-01, FU-707-03.
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result:
  - **Case 1:** green. Its copy is staged in the released shape; its retained task is served as its own run; it waits for the restart's run resumption.
  - **Case 2:** red, a known product defect, Round 2. An interrupted `20260926` followed by `20261111` within its lease leaves old locators unconverted.
  - **FU-707-03:** done.
- Related solution revision IDs: SR-001.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: N/A.
- Why this baseline or implementation revision is recorded: the initial implementation (Round 1).
- Approved behavior or requirement IDs affected: FU-707-01, FU-707-03.
- Implementation delta: two test files.
- Changed files or areas: see `implementation-handoff.md`, Key Files Or Areas.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: `/api_e2e_engineer` (Round 1); Round 2 after its design.
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

### IR-002 — Round 2: interrupted migrations resume first; the old Team member link repair; the late-predecessor audit

- Triggering role, report path, and round: the architecture reviewer, `architecture-review-revision-record.md` (ARCH-REV-003, Pass with R2-a…R2-d); the Solution Designer's notes on FU-001 and on merging origin/personal; Round 2.
- Triggering finding IDs: R2-a, R2-b, R2-c, R2-d, FU-001.
- Classification: `Requirement/Design Revision`.
- Prior authoritative result: IR-001. Case 2 red (a known product defect).
- Current authoritative result:
  - R2-a and R2-b are implemented; case 2 passes as written; the repair and byte-identical cases pass and are red on the base.
  - The audit decides all 48 pairs. `20260823`, `20260824`, `20260901` and `20260905` are lost when they run late, because `20261111` rewrites their input trees: **DI-R2-1**, routed to the Solution Designer as Design Impact.
- Related solution revision IDs: SR-003, SR-004, SR-005.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: ARCH-REV-003; delivery FU-001.
- Why this implementation revision is recorded: Round 2's implementation.
- Approved behavior or requirement IDs affected: REQ-R2-1…5, AC-R2-1…5.
- Implementation delta:
  - the runner (time window removed, resume first);
  - a new frozen migration `20261203_old_team_member_attachment_links_v1` (five files), registered last;
  - guideline §8;
  - the runner spec; the repair spec; the audit spec; two E2E cases and short evidence keys;
  - Round 1's seven long log names shortened; origin/personal merged.
- Changed files or areas: `implementation-handoff.md`, Key Files Or Areas. Commits `c5d1d9562d`, `5e3c05c0a9` (merge), `c38e933483`, `fc549d793d`, `c198aff3e9` (the audit no longer leaves empty roots in the temp folder).
- Local validation and result: `implementation-handoff.md`, Checks Run; `evidence/implementation-r2/IMP-R2-00-summary.md`.
- Next recipient or routing: `/solution_designer` (Design Impact, DI-R2-1); then `/code_reviewer`.
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks. They are DI-R2-1; the repair covers traces only; `20261017`'s inert residue; an unchecked in-order link form; the `memory/episodic/` exclusion.

### IR-003 — Round 2: SR-006's decisions; K4

- Triggering role, report path, and round: the Solution Designer, `design-spec.md` "Round 2 decisions on implementation's IR-002 (SR-006)"; Round 2.
- Triggering finding IDs: DI-R2-1; the unchecked in-order Team-route link.
- Classification: `Requirement/Design Revision`.
- Prior authoritative result: IR-002. DI-R2-1 was routed as Design Impact, and the in-order link was unchecked.
- Current authoritative result:
  - **DI-R2-1** is out of this ticket, as autobyteus-713. `follow-ups.md` FU-002 records it as sent to `/project_task_manager` on 2026-12-03 (urgent). The audit keeps the four "lost" pairs and the cause test.
  - **The in-order link:** on the built server, the stored Team-route link of a task run that `20261017` moved answers 404 (IMP-R2-12). So K4 was added: a run of its own converts its own Team-route link to its own-run link, with K2's proof. The E2E K4 case was red before K4 (IMP-R2-12) and is green after (IMP-R2-14).
  - The audit's 20260926 pairs now end with the same data in order and late.
  - The handoff lists all 48 pairs.
  - The `memory/episodic/` exclusion is accepted.
- Related solution revision IDs: SR-006.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: ARCH-REV-003.
- Why this implementation revision is recorded: SR-006.
- Approved behavior or requirement IDs affected: REQ-R2-2 (K4), REQ-R2-4 / AC-R2-4.
- Implementation delta: `old-member-link-conversion.ts` (K4, the owner-aware byte pre-check), the migration's description, the predecessors' note on `20260926`; the repair spec (a K4 test); the audit (20260926's outcome); a new E2E case; `follow-ups.md` FU-002. Commit `04a9ab356e`.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: `/code_reviewer`.
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

### IR-004 — Round 2: CR-001, the pinned migration lists

- Triggering role, report path, and round: the code reviewer, `code-review-report.md` "Round 2 Failure-Origin Finding" (CRR-002), from API/E2E's API-R2-06 (`evidence/api-e2e/R2/API-R2-06-server-unit-FAIL.txt`); Round 2.
- Triggering finding IDs: CR-001.
- Classification: `Local Fix`.
- Prior authoritative result: IR-003. The server unit suite had `4 failed | 9636 passed`.
- Current authoritative result: the server's whole `test:unit` passes, `1151 passed | 5 skipped` files and `9640 passed | 9 skipped` tests (IMP-R2-16).
- Related solution revision IDs: SR-006.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: CRR-001, CRR-002, API-REV-002.
- Why this implementation revision is recorded: appending the repair last (REQ-R2-5) made four tests that pin the end of the list untrue. I had not looked for such tests (as 677's `67f9349d08` and 661's fix for `20261201` had).
- Approved behavior or requirement IDs affected: REQ-R2-5 (test only).
- Implementation delta:
  - the three registered-order lists in the collaborators-to-delegated-runs, delegated-copy-own-file-complete and delegated-run-own-attachment-links specs end with `20261203_old_team_member_attachment_links_v1`, with a one-line comment;
  - peers-to-node-keys' "registered last" test now states its place: right after `20261130_message_sender_marks`, with only the repair after it.
  - Commit `0bc3bd009f`. No source change.
- Local validation and result: the four files 37/37; the server's whole `test:unit` under `env -i` (IMP-R2-16).
- Next recipient or routing: `/code_reviewer` (a targeted delta review).
- Remaining limitations or risks: none new.

### IR-005 — Round 2: CR-002, the custom-provider RUNNING-record E2E

- Triggering role, report path, and round: the code reviewer, `code-review-report.md` "Round 4 Failure-Origin Finding" (CRR-004), from API/E2E's API-R2-09 (`evidence/api-e2e/R2/API-R2-09-custom-provider-running-record.txt`); Round 2.
- Triggering finding IDs: CR-002.
- Classification: `Local Fix`.
- Prior authoritative result: IR-004. `custom-provider-readable-id-startup-migration.e2e.test.ts` failed at `0bc3bd009f`: it asserted the 15-minute window SR-005 removed.
- Current authoritative result: the case asserts today's rule (MP-001, AR-007). A RUNNING record found at start-up runs again in that start: `SUCCEEDED`, attempts 2, the file `{ version: 3, providers: [] }`, the selector restored, health 200. There is no backdating and no second start. The file passes 5/5 (IMP-R2-17).
- Related solution revision IDs: SR-005.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: CRR-004, API-REV-003.
- Why this implementation revision is recorded: removing the window left a test of it. I had searched for it by name but not by the values tests backdate with.
- Approved behavior or requirement IDs affected: REQ-R2-1 (test only).
- Implementation delta:
  - the case at `:835` is renamed "runs a RUNNING record found at start-up again in that start: an interrupted readable-identity migration completes and the server serves";
  - its "held while RUNNING at start-up" half is dropped with a one-line reason (that state no longer exists at start-up; the next case proves the capability gate through a FAILED migration).
  - Commit `182ddfc860`. No source change.
- Local validation and result: the file alone under `env -i` on the server built at `04a9ab356e` (the same source), 5/5; `tsc` of the file, exit 0.
- Next recipient or routing: `/code_reviewer` (a targeted delta review).
- Remaining limitations or risks: none new.

### IR-006 — Round 2: K5, the start-up cost, the release bisect

- Triggering role, report path, and round: the Solution Designer, passing on the PM's evidence round and delivery's DEL-O05; Round 2.
- Triggering finding IDs: DEL-O05; guideline §9; the K4 bisect.
- Classification: `Requirement/Design Revision`.
- Prior authoritative result: IR-005.
- Current authoritative result:
  - **DEL-O05:** after an ordinary upgrade, an Org member's delegated run (a run of its own) is not served at the Org route the v1.5.12 web stored; Org units are served (IMP-R2-18). So **K5** is added: a run of its own converts its own Org-route link to its own-run link, with K2's proof. The E2E K5 case was red before (IMP-R2-19) and green after; the whole gated file passes 10/10 (IMP-R2-24).
  - **Start-up cost on 677's size (8.6 GB, 7,514 files), warm:**
    - the first start with 440 links: the server serves at 23.9 s, the repair alone 15.9 s;
    - an unchanged second start: 2.8 s;
    - a resume or an install with no link: about 6.5–6.8 s for the scan.
    - Cold was not measured.
  - **What the app does:** the server listens only after the migrations finish, and the desktop window shows only "Starting AutoByteus..." until health answers.
  - **The release bisect:** v1.5.13-beta.5 is the first release where a retained task's stored link answers 404 on an ordinary upgrade. The change is 469's merge `1ee1ea61cf` (its parent `bff4faa6f6` serves). v1.5.13, v1.5.14 and v1.5.15-beta.8 answer 404; this branch serves it.
- Related solution revision IDs: SR-006.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: CRR-005; delivery DEL-O05.
- Why this implementation revision is recorded: the PM's evidence round and DEL-O05.
- Approved behavior or requirement IDs affected: REQ-R2-2 (K5).
- Implementation delta:
  - `old-member-link-conversion.ts` (K5: the Team- or Org-route pattern), the migration's description and its detail and warning texts, the predecessors' note;
  - the repair spec (a K5 test), the audit's 20261017 world, a new E2E case;
  - commit `de4503a0af`. Harnesses `IMP-R2-21-startup-cost.mjs` and `IMP-R2-22-release-bisect.mjs` under the ticket's evidence.
- Local validation and result: `implementation-handoff.md`, Checks Run and "Evidence round".
- Next recipient or routing: `/code_reviewer` (the K5 delta); the Solution Designer and `/delivery_engineer` get the evidence commit.
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.

### IR-007 — Round 2: CR-003, K5 for an Org member's delegated runs only (SR-007)

- Triggering role, report path, and round: the code reviewer, `code-review-report.md` CR-003 (CRR-007); the Solution Designer, `design-spec.md` "Round 2 revision after CRR-007 (SR-007)" and `requirements-doc.md` AC-R2-3b; Round 2.
- Triggering finding IDs: CR-003.
- Classification: `Requirement/Design Revision`.
- Prior authoritative result: IR-006. K5 rewrote every run of its own's Org-route link, including an Org agent unit's, which is current and served.
- Current authoritative result:
  - **K5 applies only to a delegated run:** its `run_metadata.json` has `delegatedFrom` and no `containedIn`, read by a frozen reader in the repair's folder. An Org agent unit is never touched.
  - **Missing or unreadable metadata:** the link is left and named in a `SKIPPED` detail.
  - **The description** names the three cases.
  - **AC-R2-3's fixtures:** both untouched-install fixtures now hold an Org agent unit, created through today's API, with a current Org-route link. Both still end byte-identical.
  - **Red then green:** the S-5 E2E case and AC-R2-3b were red on the earlier K5 (IMP-R2-26) and are green after.
- Related solution revision IDs: SR-007.
- Related architecture-review, code-review, API/E2E and delivery revision IDs: CRR-007.
- Why this implementation revision is recorded: CR-003.
- Approved behavior or requirement IDs affected: REQ-R2-2 (K5), REQ-R2-3 / AC-R2-3b.
- Implementation delta: commit `368b78561f`.
  - **New:** `old-member-link-run-kind.ts`.
  - **Changed source:** `old-member-link-conversion.ts` (`TEAM_ROUTE` and `ORG_ROUTE`; K5 asks the run's kind), the migration (the run-kind getter, once per file, only when an Org-route link needs it; the description), and the predecessors' note on who writes the two fields.
  - **Changed tests:** the K5 spec test, the audit's K5 assertion, the E2E S-5 case and the byte-identical case.
- Local validation and result: `implementation-handoff.md`, Checks Run.
- Next recipient or routing: `/code_reviewer` (a targeted delta review), then API/E2E, the test-code review and delivery. Everything is held for the founder.
- Remaining limitations or risks: `implementation-handoff.md`, Known Risks.
