# Handoff Summary — Ticket `followups-685` (autobyteus-685), all rounds

This is the ticket-level summary, written with the last round's delivery. Each round's own summary follows it, unchanged (Round A to Round E3).

Paths in the earlier sections and in the other records that name `tickets/in-progress/followups-685` were true when written; the ticket now lives at `tickets/done/followups-685` (archived by Round E3's delivery; moved back to `tickets/in-progress/` for Round H and archived again by Round H's delivery, 2026-12-07). One pointer outside the ticket is stale: `tickets/done/release-v1.5.15-beta.6/follow-ups.md` (FU-008) names the in-progress path; delivery left that release record alone.

## Ticket Summary

- Ticket: `followups-685` (Project Task `autobyteus-685`; requested by `/project_task_manager` for the founder, 2026-12-01: one Task for the small follow-ups of 654, 677, 661 and others). Branch `codex/followups-685`; archived to `tickets/done/followups-685` by Round E3's delivery. No release was made by this ticket; `release-notes.md` (Rounds B to E3 and H) is for the next stable release.
- Rounds delivered, each by a `--no-ff` merge into `origin/personal` (`DR-001` to `DR-009`, `delivery-revision-record.md`; each round's record is in `release-deployment-report.md`):

| Round | Delivery | What it was | Merge on `personal` | API/E2E |
| --- | --- | --- | --- | --- |
| A | `DR-001` | Test code: 654 and 677 flakes (`languageDetector.spec.ts`, the two-server RC and PRS files); TESTING.md Rule 11 (with the founder) | `08dae358b0` (record `a7ebb6042d`) | `API-REV-A1` Pass 95 % |
| B | `DR-002` | Org permanent delete also deletes its unit runs' ad-hoc Tasks; the five Org-root journeys on CM-3; the live Claude suites on the test vault | `4adaadc514` | `API-REV-B1` Pass 95 % |
| C | `DR-003` | A tap on a live Team's member always opens it; the add-node band wraps by its own width; a Projects Refresh error stays until a read succeeds; the stop probe's frame capture | `443ec73473` | `API-REV-C1` Pass 95 % |
| D1 | `DR-004` | Platform notices on earlier trace pages (`EventMonitorNoticeVisual`) | `936a060f01` | `API-REV-D1` Pass 95 % |
| D2 | `DR-005` | A run another node holds labels each person message by writer (`peerRunNode`, `admitsOwner`); the first design (SR-009, Large / High) failed its architecture review (ARCH-REV-001) and was withdrawn (SR-010; design case 36) | `2223276ce6` | `API-REV-D2` Pass 95 % |
| E | `DR-006` | A failed AGY Stop names its `ps` cause; direct peer requests without keep-alive; the RC-57, RC-33 and stop-probe fixes; the live suites skip with the missing capability | `dd6a503c1a` | `API-REV-E1` Pass 94 % |
| E2 | `DR-007` | 661's test and doc follow-ups; the registry-order test on its own released list (BASE-E1); strict live mode | `63ceab0627` | `API-REV-E2` Pass 95 % |
| E3 | `DR-008` | Remove/Unpair outcome and the credential revocation as a step; a desktop node's server version; the ticket archived | `fda2356f0a` | `API-REV-E3` Pass 95 % |
| H | `DR-009` | A tab picked while no run is shown stays when the run arrives; one stale doc bullet | `93f09088f5` | `API-REV-H3`/`H3a` Pass 95 % |

- What a user sees (all of it in `release-notes.md`): Rounds B to E3 and H. Rounds A and E2 are tests, test tooling and one doc; nothing stored changed in any round. Two rounds touched a build input and got a fresh-start check: Round B (`typecheck-baseline.json`; delivery's clean-clone check, `DEL-B04`) and Round D1 (`autobyteus-web/generated/graphql.ts`; API/E2E's full packaged-desktop build, `API-D01`). No other round changed a build input.
- Classification: every round was direct (no independent review of its final design): `Small` to `Medium`, `Low` architectural risk. Round D2's first design was the one exception, a `Large / High` change that went to architecture review, failed (AR-001 Requirement Gap, AR-002 and AR-003 Design Impact) and was replaced. The review's two documents (`design-review-report.md`, `architecture-review-revision-record.md`) were never committed on the ticket branch; delivery found them untracked in the ticket's worktree and archived them byte-identically with the ticket (the solution revision record's SR-010 cites ARCH-REV-001).
- Project rule files: **only TESTING.md Rule 11** (Round A, `9f39fa40e3`, with the founder); it is with the founder for a decision (a revert is `git revert 9f39fa40e3`). Rounds B to E3 changed none (PM rule, 2026-12-01). The proposals delivery recorded instead are in the release/deployment report ("Proposed guide fixes"): one TESTING.md statement in Round E, withdrawn in Round E2 (strict mode now holds).
- The Solution Designer's own records: design case 36 (`docs/design-cases.md`, from Round D2) and the dated clarification line in autobyteus-661's archived REQ-014 (Round E2) stay on `personal`.
- Open follow-ups (`follow-ups.md`): **FU-D2-1** (a peer run's queued messages are missing from the delegating node's window after a reload until forwarded; autobyteus-540 D-8, `peer-agent-stream.ts:35`, a deliberate omission) and **FU-E3-1** (a design question: a successful Remove lists no steps; `NodeChangeDialog.vue:19`, the extensions-ui-516 decision). Round H added **FU-H-1** (a web test that failed once in a whole-suite run) and **FU-H-2** (after browser Back the run tree highlights a row under the Team as well as the Org; unverified on the base), both non-urgent. Every other follow-up the rounds found (FU-A1 to A4, FU-B1, FU-C1, FU-E1, BASE-E1) is resolved.
- What was not tested across the ticket: the Remove flow and the packaged desktop on Linux and Windows; a node that actively refuses a removal (specs only); a Remove against a node whose address answers nothing at all, for the full 20 s (not timed); the queued-message reload case (FU-D2-1); E2-1's original flake under load (five quiet passes).

---

# Handoff Summary — Round A

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`; requested by `/project_task_manager` for the founder, 2026-12-01: one Task for the small follow-ups of 654, 677 and others). This summary covers **Round A, test code only**. Rounds B (test code and test infrastructure), C and D (web items) are not delivered here; the ticket stays in `tickets/in-progress/` until the last round.
- Date: `2026-12-01`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct (no architecture review, no source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-A1` `Pass`, confidence 95 %.
- Current Status: `Round A verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/followups-685`, base `origin/personal` `b835c56f5c` at bootstrap; the base had not moved before delivery, so nothing was merged into the ticket branch.
- Delivery rounds: `DR-001` (Round A) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (three test files; no product code, no shared fixture, no GraphQL document):
  - **`languageDetector.spec.ts`** (REQ-A1, 654 FU-008): the cold import of Monaco's editor API gets its own 120 s hook timeout (`MONACO_COLD_IMPORT_TIMEOUT_MS`) instead of failing at the default 10 s when the machine is loaded. No global change.
  - **`remote-delegation-two-server.e2e.test.ts`** (REQ-A2, REQ-A3; 677 FU-004):
    - RC-50 sends its messages with no spacing, so same-millisecond ties are forced, and asserts the whole order against the node's own log by the product's rule (`participantMessageOrder`: newest `createdAt`, then message ID);
    - RC-35 sets up its own remote run instead of reading RC-31's `ids.treeRun`, which RC-31 set only at its end;
    - RC-31 records its run as soon as it exists, and RC-37 names its precondition;
    - RC-12 wakes the Team's coordinator first and asserts its premise (both members run when the busy task starts), so it no longer depends on how long the earlier cases took.
  - **`peer-runtime-switch-two-server.e2e.test.ts`** (REQ-A4; 677 FU-005): PRS-01 waits (`until`, 30 s, labelled) for the Antigravity agent's `assistant` trace before it reads the run's records.
  - Both two-server files refuse to start a node on data under `~/.autobyteus` (the PM's isolation rule after autobyteus-675).
- Docs synced (`docs-sync-report.md`): no product doc is affected; **delivery added Rule 11 to `TESTING.md`** (assert the product's order and wait for what the assertion reads; a heavy `beforeAll` gets its own hook timeout), committed on its own as `docs(testing)`.

## Verification Summary

- Verified from evidence by delivery. Every Round A acceptance criterion (AC-A1 to AC-A5) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met).
- What I opened myself, and what it showed:
  - AC-A1: on the base at load 273 to 322 the spec's hook fails (`Hook timed out in 10000ms`, 38 skipped); the changed spec passes 38 of 38 at load 290 to 378 and when quiet; API/E2E's runs at load 222 and 54 pass too;
  - AC-A4: PRS passes without and with 677's 600 ms CLI delay (PRS-01 3320 ms, so the delay applied), and **the base's test file with the same delay fails PRS-01 at `:359`**: 677's reproduction is red before and green after;
  - AC-A2 and AC-A3: the whole RC file `62 passed (62)` in 742 s at load 82 falling to 18; RC-50's receipt shows `ownLogTies 46` and `mateRowTies 36`, so the ties the old assertion could not survive were present and the new assertion held; RC-12's premise was live; and the implementation's classification of the four heavy-load runs (`IMP-A3-00`) names each failure's cause (test-side causes fixed; three remain, below);
  - AC-A5: the diff from the base lists exactly the three test files.
- Delivery's own checks on the ticket commit, in a separate worktree (`evidence/delivery/`): web typecheck at baseline (85 in 35 files, production 0), server typecheck at baseline (971 in 298 files, production 0), `languageDetector.spec.ts` 38 of 38 at load 70.
- Not tested here: heavy-load behavior beyond the implementer's four runs (API/E2E's runs were at load 18 to 82); the whole RC file and PRS on delivery's own build (the base is unchanged and the test code is the code API/E2E ran); Round B to D.

## Residual Risks For The User

- Test code only; nothing the product does changed. At heavy load (250 to 485 on 10 cores) RC-57, RC-33 and RC-60 each failed once in the implementer's runs: follow-ups FU-A1, FU-A3 and FU-A4 below, each with its cause recorded.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet):

- **FU-A1 (test):** RC-57's oversize-piece check can fail with `fetch failed: write ECONNRESET` under load, because the route refuses the body before reading it and closes while the client is still writing.
- **FU-A2 (product):** a Stop of an AGY run can fail with "AGY exact background ownership discovery remains unconfirmed." when the process table cannot be read; the underlying error is not named in the message (677's RC-31 failed so at load 184 to 197; not reproduced).
- **FU-A3 (test):** RC-33's 30 s wait for the studio coordinator's live answer ran out at load 400 to 485 (the wait includes a restore).
- **FU-A4 (product candidate):** RC-60's first delegation, seconds after beta restarted on the same port, was refused "could not be reached (fetch failed)" at load about 450: a possibly stale pooled connection.
- Round A **resolves** 677's FU-004 and FU-005 and 654's FU-008. 677's FU-003 (the five Org-root journeys) is Round B's.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope), `RELEASE.md` makes none the default, and Round A changes no behavior a user sees (so there is no `release-notes.md`).

---

# Handoff Summary — Round B

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). This summary covers **Round B**: test code and test infrastructure, plus one product fix (REQ-B3, confirmed by the founder, SR-005). Rounds C and D (web items) are not delivered here; the ticket stays in `tickets/in-progress/` until the last round.
- Date: `2026-12-01`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-B1` `Pass`, confidence 95 %.
- Current Status: `Round B verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: `codex/followups-685` at `fc1295007e` (implementation `e470f42603`, handoff `5ea653f641`, API/E2E `fc1295007e`); `origin/personal` was `373d9e42cd` at delivery, 40 commits past it (Round A's merge, autobyteus-684 and -43, and the v1.5.15-beta.6 release), merged cleanly into the delivery branch.
- Delivery rounds: `DR-002` (Round B) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (server code and tests; no web, contract, GraphQL or migration change):
  - **Product fix, REQ-B3** (`agent-org-run-service.ts`, +8 −3): deleting an Org run permanently now also deletes the ad-hoc Tasks its **unit runs** delegated, after the committed delete, best effort. Under CM-3 a unit run is the delegating run of its members' delegations, so those Tasks name the unit run, and the delete had called the cleanup only for the Org run. `projects.md` Retention already said "every permanently deleted run": the code was wrong, the doc right. Found by tracing `ad-hoc-task-delegation` "Agent Org root" ("Timed out waiting for own ad-hoc Tasks deleted").
  - **The five Org-root journeys on the current Org model** (REQ-B1, REQ-B4; 677 FU-003), each expectation changed only where the Collaboration Model says the product's answer is right, and citing it: `project-change-feed` (the delegating run is the unit run, CM-3), `owner-scoped-member-file-changes` (an Org's direct agent is an agent run of its own, CM-3 and § 3), `task-existing-copy-assignment` EXC-E2E-003 (another unit is another run, so a helper in another unit is not the Team copy's assigner), `collaboration-contract-stories` §5.3 O0 to O9 (asserted directly under CM-3, with a map of what each step's existing journey already proves; the S and U stories still compare with the 461 model), and `ad-hoc-task-delegation` (passes unchanged with the fix). The three causes 677 had not traced are written down in `evidence/implementation/IMP-B1-00-trace-notes.md`.
  - **The three gated live Claude suites on the test vault** (REQ-B2; 654 FU-006): a throwaway `HOME` and `CLAUDE_CONFIG_DIR`, `CLAUDE_AGENT_SDK_AUTH_MODE=api-key`, the in-process vault from the test vault (`tests/helpers/live-claude-home.ts`, new); the backend-factory suite's setup error fixed; the server's `typecheck-baseline.json` shrank by 2 (41 to 39 for that suite). Without the gate or without a vault they skip.
  - **API/E2E's own durable change:** §5.3's "the receiver saw it" check now reads the **named receiver's** conversation. The old check searched every agent's, and O1 and O2 (and O6 and O7) send identical headers, so O2's and O7's checks passed on the earlier step's message.
- Docs synced (`docs-sync-report.md`): delivery updated `projects.md` (Retention), `agent_orgs.md` (the Org delete) and `agent_execution.md` (the live Claude check's vault); no project rule file was changed (PM rule), and delivery's proposals for them are in the release/deployment report.

## Verification Summary

- Verified from evidence by delivery. Every Round B acceptance criterion (AC-B1 to AC-B5) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met).
- What I opened myself, and what it showed:
  - AC-B3, the fix: with it reverted, "Agent Org root" fails `Timed out waiting for own ad-hoc Tasks deleted` (the Agent and Team roots pass) and the unit spec fails 2 tests; with it, 13 of 13 and the journey passes;
  - AC-B4, §5.3: the new receiver check passes; with a wrong receiver it fails (`qa_… sees: … expected false`); with O2 sending nothing the **old** check still passes and the **new** one fails (`dev_lead_… sees … expected false`); with O5 expecting the Org as the delegating run it fails (`expected { kind: 'agent' } to deeply equal { kind: 'agent_org' }`): every control reverted and `cmp`-checked;
  - AC-B2, the live suites: with the vault and the gate 22 passed; without the vault or without the gate 1 passed, 21 skipped (the one is a fake-client test); with a fake key 21 failed; with a vault lacking the Anthropic key 21 failed; the CLIs' own folders show they wrote only under the throwaway config, and no `~/.claude/projects` folder was added in any run;
  - AC-B1: the five files pass (22 passed, 2 skipped, the file's own skips); AC-B5: the only product file is `agent-org-run-service.ts` (and the baseline number);
  - the trace notes (each journey's first divergence and the CM section that judges it) and the product diff itself, read by delivery.
- Delivery's own checks on the merged delivery tree (`evidence/delivery/`, `DEL-B01` to `DEL-B04`), under the PM's machine-load rule (one heavy run at a time, `--maxWorkers=2`, wait while load is 40 or more):
  - both typechecks at baseline (server 969 in 298 files, web 85 in 35, production errors 0);
  - a targeted server unit run (`tests/unit/projects`, `agent-org-execution`, `available-agent-runtimes`, `tests/architecture`): 65 files, 501 tests passed;
  - the five Org-root journeys: `Test Files 5 passed`, `Tests 22 passed | 2 skipped`, the same as API/E2E's;
  - the fresh-start check, because Round B changes `typecheck-baseline.json`, a build input (TESTING.md "Fresh-start build"): a fresh `git clone --no-local`, `pnpm install --frozen-lockfile`, server typecheck at baseline, server build `exit 0`, web typecheck at baseline.
- Not tested here: the live Claude suites on the merged tree (the base changed Codex runtime code only; API/E2E ran them once, on haiku, with the isolation proof); the whole server unit, integration and web suites; the desktop packaging of the fresh-start build (the change touches no web, Electron or packaging input); an E2E journey that deletes an Org whose Team unit delegated (the unit spec proves it with the real task service); Rounds C and D.

## Residual Risks For The User

- Round B changes one product behavior: deleting an Org now removes the ad-hoc Tasks its unit runs delegated, as the docs always said it should for every deleted run. It runs after the committed delete, is best effort and never fails the delete. Reverting the merge restores the earlier behavior; nothing stored is rewritten.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet): FU-A1 to FU-A4 (Round A, unchanged) and
- **FU-B1 (test, not urgent, API/E2E's OBS-B1):** with a vault lacking `provider.anthropic.api-key`, the three live Claude suites fail (21 failed) instead of skipping with `missing capability …`, as TESTING.md § Test vault says. Never a pass, so safe.
- Round B **resolves** 677's FU-003 (the five Org-root journeys) and 654's FU-006 (the live Claude suites on the vault).

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope), `RELEASE.md` makes none the default, and Round B changes no behavior a user sees outside deleting an Org's history (so there is no `release-notes.md`).

---

# Handoff Summary — Round C

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). This summary covers **Round C**: four small web items. Round D1 (notices on earlier trace pages) is later; its code is already on the ticket branch (`da270178b0`) and was deliberately **not** delivered here. The ticket stays in `tickets/in-progress/` until its last round.
- Date: `2026-12-01`
- Classification: `task_size: Small–Medium`, `architectural_risk: Low`; route: direct (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-C1` `Pass`, confidence 95 %.
- Current Status: `Round C verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: Round C is the ticket branch `codex/followups-685` up to `7655314faf` (code `1e65bd1989`, handoff `700ed967d8`, DEC-C2 `dcc2d33854`), plus API/E2E's report commit `3a90f79594` (applied to the delivery branch as `bc9e6fa451`). `origin/personal` was `aa6427ed70` at delivery (Round B's merge and record), merged into the delivery branch without conflict.
- Delivery rounds: `DR-003` (Round C) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (web app only; no server, contract, GraphQL, build-input or migration change):
  - **C-1, a member tap on a live Team always opens it** (REQ-C1; 654 FU-007): when another caller, such as the history sync that mounts every active Team, mounts the same Team before or while the tap's own open loads, `openTeamRun` now says so with a typed `TeamMountedElsewhereError` (at the start, or while loading). A selecting caller continues once on the mounted Team, as if it had found it mounted, and a non-selecting one ignores it; the open's own hydration is discarded because the mounted context is the one owner. Before, the tap failed silently and needed a second tap. Desktop, mobile selection mode and delegated runs are covered.
  - **C-2, the Nodes page's add-node band wraps by its own width** (REQ-C2; 654 FU-005): below 48 rem the address and name inputs each take the whole width and the capsule and Add node share the line beneath; from 48 rem one line. It was a window-width grid that left the inputs slivers at the smallest window and the largest Display size.
  - **C-3, a Projects Refresh error stays until a read of the Task list succeeds** (REQ-C3; 654 FU-002): a read in flight no longer clears a loaded list's error or replaces its status with a loading state (DEC-C1, SR-008), so a background re-read cannot hide a failed Refresh. During "Try again" the Refresh button's pending state is the feedback.
  - **C-4, the stop and send probes' frame capture also keeps `ROOT_EXECUTION_EVENT` frames** (REQ-C4; 684 FU-01): by type and event kind only, never content, so a stalled run's evidence shows whether live frames arrived.
- Docs synced (`docs-sync-report.md`): delivery updated `projects.md` (the Refresh error) and `settings.md` (the add band); no project rule file was changed (PM rule).

## Verification Summary

- Verified from evidence by delivery. Every Round C acceptance criterion (AC-C1 to AC-C4) is directly proven, with the two load clauses covered by the Solution Designer's evidence decision below; nothing needs the user's check.
- **Accepted unverified risk, `DEC-C2`** (Solution Designer, 2026-12-01, requested by API/E2E, after the PM's machine-load rule forbade a load of about 100): AC-C1's "MSP-105 passes under load (about 100)" is **not run** (the 9 deterministic specs force both race points, red on the base and green on the change, and MSP-105 passes at load 40 or less; remaining risk stated as low), and AC-C3's load clause rests on the implementer's recorded run at load 166 to 335 (IMP-C3-05, made before the rule) plus API/E2E's quiet run. I checked that the decision covers exactly these two clauses and nothing else.
- Final confidence 95 % (the 95 % default target met).
- What I opened myself, and what it showed:
  - AC-C1, C-3, C-4 specs (`API-C01-specs/`): the seven spec files pass 148 of 148; with the seven product and fixture files reverted to `1e65bd1989^` (the new error module kept) 13 fail: C-1's nine (both race points, desktop, mobile, at start, a rejected inspection, a Team-only link, delegated runs, the history sync), C-3's three, C-4's one;
  - AC-C2 (`API-C03-add-node-form/`, `NP-C2-facts.json`): the whole nodes probe 15 of 15; I looked at the smallest window, Extra Large, zh-CN, before (`../implementation/IMP-C2-01-add-node-form-before/`, slivers) and after (both inputs full width and readable, the capsule and Add node on one line); the first one-line width is 1420 px (48.25 rem), placeholders whole, in both languages;
  - AC-C3 (`API-C04-projects-probe/`): the projects probe 17 of 17, PT-E2E-008 `backgroundTaskReadsInWindow: 0`, the prior rows retained;
  - AC-C4 (`API-C06-phone/`, `API-C05-stop-probe/`): MSP-82's wire log has 160 `ROOT_EXECUTION_EVENT` entries each holding only `{at, dir, link, url, type, eventKind}`, no content (taken with a temporary dump that API/E2E reverted and `cmp`-checked); MSP-82 and MSP-105 pass; the desktop stop probe passes 8 of 8;
  - the first desktop stop-probe run failed SGD-06 (b): the probe reads the button once at a fixed 300 ms and the reconnect finished at 263 ms; the product's sequence was right, C-4 was not involved (0 `ROOT_EXECUTION_EVENT` on those sockets), SGD-06 then passed 3 of 3 alone and the next whole run 8 of 8: classified as a probe timing race (FU-C1).
- Delivery's own checks on the merged delivery tree (`evidence/delivery/`, `DEL-C01`, `DEL-C02`), under the PM's machine-load rule (every heavy run at load 40 or less, `--maxWorkers=2`):
  - the web typecheck at baseline (85 in 35 files, production errors 0); `guard:web-boundary`, `guard:localization-boundary` and `audit:localization-literals` passed (zero unresolved findings);
  - the whole web suite: `Test Files 836 passed (836)`, `Tests 6515 passed | 2 skipped (6517)`, the same counts as API/E2E's, with the Round C specs among them.
- Not tested here: the web probes on the merged tree (API/E2E ran them on `700ed967d8` with the same beta.6 base; the only content added since is Round B's server test code and one service, which no web probe exercises); the "about 100" load clauses (DEC-C2); a physical phone; Round D1.

## Residual Risks For The User

- Web changes only. The Team-open race fix changes what a tap does when the Team is already mounted (it selects that Team instead of failing); the Refresh error now stays until a read succeeds; the add-node band's layout changes at narrow widths. Reverting the merge restores each; nothing stored is touched.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet): FU-A1 to FU-A4 and FU-B1 (already in Round E), and
- **FU-C1 (test, not urgent, API/E2E's OBS-C1):** the desktop stop probe's SGD-06 (b) reads the Stop button once at a fixed 300 ms and fails when the reconnect finishes first, although the product's sequence was right (`stop-generation-probe.mjs` line 358). Observe the button from the click on instead.
- Round C **resolves** 654's FU-002, FU-005 and FU-007 and 684's FU-01.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope), `RELEASE.md` makes none the default, and Round C's changes are small presentation and race fixes; no `release-notes.md` was written.

---

# Handoff Summary — Round D1

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). This summary covers **Round D1**: notices on the event monitor's earlier trace pages (677 FU-001). Round D2 (a web label rule; its design is on the ticket branch, its code uncommitted in the shared worktree) and Round E are later; the ticket stays in `tickets/in-progress/` until its last round.
- Date: `2026-12-01`
- Classification: `task_size: Small–Medium`, `architectural_risk: Low` (an additive contract between the web and the server of one release, no stored data change); route: direct (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-D1` `Pass`, confidence 95 %.
- Current Status: `Round D1 verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: Round D1 is the ticket branch's `da270178b0` (code) and `3fabaf9827` (handoff), on top of Rounds A to C, plus API/E2E's commit `9703e726de` (applied to the delivery branch as `e7b8eb6800`). The Solution Designer's Round D2 design commits (`c6ade71900`, `ead949c2bc`, `95fa3c5a49`, `0c2eef3293`, the last with design case 36) are **not** in this delivery. `origin/personal` was `fd23fe4326` at delivery, merged into the delivery branch in two steps without conflict.
- Delivery rounds: `DR-004` (Round D1) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (server projection, GraphQL, the web feed and presentation; no stored data, wire-breaking or migration change):
  - **A platform notice is a visual of the earlier trace pages** (REQ-D1; 677 FU-001): the server's event-monitor projection turns a stored `system_task_notification` event into one `notice` visual `{ senderId, content, messageId }`, and `EventMonitorNoticeVisual` joins the GraphQL union. It used to leave every notice out, so a delegated run whose first turn was on an earlier page showed no "New task" there (and, before 677, a "You" row).
  - **The browse feed draws it as the latest feed does**: the query fragment carries the notice's fields (generated types regenerated), the browse presentation makes a notice its own item and ends the agent's run of visuals at it (the turn's next visual starts a new row with its own key), and the feed renders it with `SystemTaskNotificationSegment`, labelled by the same sender rule ("New task" for `system.task_delegation`, "Background tasks finished" for a background-task notice, en and zh-CN). A notice stored without a sender is labelled as the conversation replay labels it.
  - **API/E2E's durable case** in `AgentConversationFeed.spec.ts`: a browse page's background-task notice and its "New task" notice render through the real notice component with those two labels; green on the change, red without the feed change.
  - The new probe case `MSP-685-1` (`earlier-page-notice-cases.mjs`, run by the mobile-shell probe).
- Docs synced (`docs-sync-report.md`): delivery added one paragraph to `agent_execution_architecture.md` (the browse projection carries a notice); no project rule file was changed (PM rule).

## Verification Summary

- Verified from evidence by delivery. Every Round D1 acceptance criterion (AC-D1) is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk. AC-D1's own verification column names "Specs; a rendered probe with screenshots", and API/E2E's evidence is exactly that, so the one part not seen in a rendered run (a real background-task notice, which needs a live Claude background task) is covered by the specs the criterion itself names.
- Final confidence 95 % (the 95 % default target met).
- What I opened myself, and what it showed:
  - AC-D1 specs (`API-D02-specs/`): the server unit and GraphQL e2e files 23 passed and the web presentation and feed specs 26 passed; with the seven D1 product files reverted 8 server and 2 web tests fail; API/E2E's new feed case is green on the change and red without it (`TypeError … 'phase'`: the old feed draws the notice as a compaction row);
  - AC-D1 rendered (`API-D03-probe/`): `MSP-685-1` and `MSP-102` pass; I looked at the first page of a synthetic delegated run past 100 events: "新任务" (and "New task") is its own row first on the desktop in zh-CN and in English, then the packet body, then the agent's "OK", and the phone shows the same at 390 px; **red** (only the four web files reverted, the server notice kept, the phone bundle rebuilt): `MSP-685-1` fails on the desktop en, zh-CN and phone checks while the API check holds, and the first page starts at the filler messages with no notice and no first "OK";
  - the fresh-start build (`API-D01-fresh-start/`): `git clone --no-local` of `3fabaf9827`, `pnpm install --frozen-lockfile`, `build:electron:mac -- --arm64` `exit 0`, "Verify bundled Prisma ARM64" (`schema-engine-darwin-arm64 ok`, `libquery_engine-darwin-arm64 ok`) and "Verify packaged terminal runtime ARM64" (`resources ok`, `app ok`, the node-pty spawn probe ok), started at load 39. It was required because Round D1 changes `autobyteus-web/generated/graphql.ts`, a build input; signing and notarization need the runner;
  - API/E2E's correction to its own Round B check: `autobyteus-server-ts/typecheck-baseline.json` (Round B) is also a build input; this fresh-start build of `3fabaf9827` contains it, so Round B is now covered by a full packaging run too (delivery's Round B check had run the typecheck gates and the server build on a fresh clone and left the packaging out).
- Delivery checked that API/E2E's fresh-built tree covers the delivery tree: `git diff` of non-ticket, non-markdown files between `3fabaf9827` and the first delivery tree is one spec file, and no build input differs.
- Delivery's own checks on the merged delivery tree (`evidence/delivery/`, `DEL-D01` to `DEL-D05`), under the PM's machine-load rule (every heavy run at load 40 or less, one at a time, `--maxWorkers=2`):
  - first merge (`origin/personal` `a337db18e7`, `037e097a44`): both typechecks at baseline (969 in 298, 85 in 35), `codegen:check` current, both guards and the literal audit passed, the demo coverage spec 8, the server targeted run (the run-history unit folder, the recent-run projection GraphQL e2e and the architecture tests: 80 files / 457 tests), the whole web suite (836 files / 6518 passed, 2 skipped) and the demo build (`The demo answers all 266 compiled operations`, `exit 0`);
  - second merge (autobyteus-688 Part A, `fd23fe4326`, `4ae9a04b9f`; one probe file and one doc in common with this round, both sides' additions checked present): both typechecks at baseline, the guards and the audit, the server targeted run again (80 files / 457) and the whole web suite (837 files / 6522 passed, 2 skipped).
- Not tested here: the rendered background-task notice on an earlier page (it needs a live Claude background task; the specs and API/E2E's feed case cover it); the probes on the merged tree (API/E2E ran them on `3fabaf9827`; the second base adds a probe case of its own, `MSP-688-1`, which delivery did not run); signing and notarization; a physical phone; Round D2.

## Residual Risks For The User

- The server and the web app must be the same release: the web query now asks for a new union member, and an older server would reject the fragment (additive within one release; the desktop app ships both, and a phone is served by its node). Nothing stored is touched. Reverting the merge restores today's earlier pages without notices.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet): FU-A1 to FU-A4, FU-B1 and FU-C1 (Round E). Round D1 added none. Round D1 **resolves** 677's FU-001.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope), `RELEASE.md` makes none the default, and Round D1's change is a missing row appearing on earlier pages; no `release-notes.md` was written.

---

# Handoff Summary — Round D2

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). This summary covers **Round D2**: who wrote each person message when a window views a run that another node holds (677 FU-002). Round E (the Solution Designer's design `0dbe78f161`; the implementer's work uncommitted in the shared worktree) is later; the ticket stays in `tickets/in-progress/` until its last round.
- Date: `2026-12-01`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-D2` `Pass`, confidence 95 %.
- Current Status: `Round D2 verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: Round D2 is the ticket branch's `863bc94abd` (code, handoff and the implementer's doc edit) with the Solution Designer's design commits before it (`c6ade71900`, `ead949c2bc`, `95fa3c5a49`, `0c2eef3293`), plus API/E2E's commit `b35ca9c69b` (applied to the delivery branch as `c51e505802`). Round E's design commit `0dbe78f161` is **not** in this delivery. `origin/personal` was `ac389c4c3a` at delivery, merged into the delivery branch with one conflict (the header comment of `mobile-shell-probe.mjs`, resolved keeping every side's lines).
- Delivery rounds: `DR-005` (Round D2) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (web app only; no server, contract, GraphQL, build-input or stored-data change):
  - **A run another node holds labels each person message by who wrote it** (REQ-D2; 677 FU-002). The web had one boolean, `peerRun`, which made every person message in such a run show the default icon and ignored 677's peer-owner marks there. It is now `peerRunNode`, and `UserMessage.vue` applies one rule: in a run another node runs, only the node whose delegation started the run can post an owner message into it or read it (`admitsOwner`, proven on every route by RC-35), so a message the run's node marks with a peer owner was written by **this** node's person ("You", with the picture), and an unmarked one by the run's node's owner ("Owner of node <name>", with the icon). Live and after a reload, desktop and phone; the live pending entries and the Team-member rows follow it too.
  - **The rule depends on the access model.** The code and `agent_management.md` say so: if the server ever admits another poster into a peer's run, the rule changes with it.
  - **The design changed on the way** (SR-009 to SR-010): a stored `user` trace field with cross-node marking (a Large / High change) was withdrawn when the access model showed the case it guards cannot occur; the Solution Designer recorded the lesson as design case 36 in `docs/design-cases.md`.
  - **API/E2E's durable probe case MSP-685-3** (`mobile-person-avatar-cases.mjs`): a peer Team member run (beta's Studio Team at `/lead`), and queued messages while beta's run is held, each keeping its writer.
- Docs synced (`docs-sync-report.md`): the ticket's own `agent_management.md` edit checked against the code and kept; delivery changed no doc and no project rule file (PM rule).

## Verification Summary

- Verified from evidence by delivery. AC-D2 is directly proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met).
- What I opened myself, and what it showed:
  - the specs (`API-E01-specs/`): the three spec files `35 passed`; with `UserMessage.vue` and the three components at `9703e726de` (D2 undone) `6 failed` (the three D2 cases of the event monitor's message-sender spec and the three peer-run `UserMessage` cases);
  - the rendered two-node probe (`API-E02-probe/`): `MSP-124`, `MSP-685-2` and `MSP-685-3` pass; **red** with D2 undone and the phone bundle rebuilt: `MSP-685-2` fails on phone and desktop, live and after a reload, and `MSP-685-3` fails on the Team member and the queued rows. I looked at the queued picture: alpha's second-window message shows "You" with alpha's picture and "Queued", and beta's owner's shows "Owner of node beta-node" with the default icon and "Queued";
  - RC-35 (`API-E03-rc35/`): the whole `remote-delegation-two-server` file `62 passed (62)` with RC-35 among them; no server file changed in D2. Run alone RC-35 fails with the clear message "Remote collaboration is turned off on this node" (an earlier case turns it on), the named dependence that Round A's REQ-A3 allowed;
  - the observation OBS-D2-1 (below), from the recorded snapshot frames and the after-reload picture.
- Delivery's own checks on the merged delivery tree (`evidence/delivery/`, `DEL-E01`, `DEL-E02`), under the PM's machine-load rule (every heavy run at load 40 or less, one at a time, `--maxWorkers=2`): both typechecks at baseline (969 in 298, 85 in 35, production 0), the three guards passed (zero unresolved audit findings), and the whole web suite `Test Files 837 passed (837)`, `Tests 6529 passed | 2 skipped (6531)`, with the three D2 spec files and `mobile-shell-case-ids.spec.ts` (which checks the merged probe file's case IDs) among them.
- Not tested here: the probes on the merged tree (API/E2E ran them on `863bc94abd`); the Team-member and queued steps on the desktop (rendered on the phone only; the desktop uses the same `AgentEventMonitor` rule as `MSP-685-2`); the queued step **after a reload** (OBS-D2-1); no fresh-start build was needed (no build input among D2's files).

## Residual Risks For The User

- **A peer run's queued messages disappear from the delegating node's window on a reload or reopen** until they are forwarded (OBS-D2-1, FU-D2-1, a server-side gap outside D2): live the rows show correctly. D2's rule labels whatever rows are shown; here the rows themselves are missing.
- Alpha's own rows on a peer run show beta's stored prefix "From the owner of node "alpha-node": …" under "You" (existing 677 content, visible in the pictures, unchanged by D2).
- Web only: reverting the merge restores the old labels (the default icon for every person message in a peer run).

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet): FU-A1 to FU-A4, FU-B1 and FU-C1 (your Round E), and
- **FU-D2-1 (product, not urgent, API/E2E's OBS-D2-1):** alpha's `/ws/peer-run` snapshot of beta's run carries no `input_state`, while beta's own `/ws/agent` snapshot of the same run lists the held and queued entries (alpha's with `sender_peer_node`); a window that reloads a peer run while messages are queued shows none of them until they are forwarded.
- Round D2 **resolves** 677's FU-002.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope), `RELEASE.md` makes none the default, and Round D2 corrects labels on a peer's run; no `release-notes.md` was written.

---

# Handoff Summary — Round E

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). This summary covers **Round E (E-1 to E-9)**: the load-sensitive tests of FU-A1, A3, B1 and C1 fixed by removing their races, and two product changes (FU-A2, FU-A4). Round E2 (autobyteus-661's follow-ups; its design SR-013 and SR-015, the implementer's code in the shared worktree) is later; the ticket stays in `tickets/in-progress/` until its last round.
- Date: `2026-12-02`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-E1` `Pass`, confidence 94 %.
- Current Status: `Round E verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: Round E is the ticket branch up to `c4fbff6be3` (code `71851cea6e`, `960a28f887`, `3890401ff3`, `c4fbff6be3`, the designs SR-011, SR-012 and SR-014, and the implementer's own merge of `origin/personal` `fb5ee68322`, `98530a1f99`) plus API/E2E's report commit `1ea93b1ac6` (applied to the delivery branch as `7e94075b4f`). **Round E2's code and tests (`c66b5f09a2`, `a6ce3141e1`, `1d7b13c589`) and its SR-015 design note (`d489ec733c`) are not in this delivery**; E2's first design commit `8bd90ed4d4` (ticket documents only) sits before the implementer's merge and is part of the history.
- Delivery rounds: `DR-006` (Round E) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (server code and tests, the live Claude suites' helper, the stop probe's fixture and judge; no web component, contract, GraphQL, build-input or stored-data change):
  - **E-2 and E-7, a failed AGY Stop names its cause** (REQ-E2, REQ-E7; FU-A2): `readProcessTable` throws a readable error ("ps did not answer within 2 s", "ps exited with <code>", "ps could not start (<code>)", the original as `cause`), the Stop's error message ends with it, and the Stop's group discovery reads the process table once more on a timeout (not on an exit or a spawn error), with the same 2 s limit.
  - **E-9, direct peer requests without keep-alive** (REQ-E4 as revised by SR-014; FU-A4): API/E2E reproduced the first request after a same-port peer restart failing (`fetch failed [ECONNRESET]`, 3 of 18 and then 11 of 24 worst-case trials) because Node's pooled `fetch` socket goes stale when the client's event loop is busy across the restart. `PeerConnector` now gives every direct target a dispatcher without keep-alive (`new Agent({ pipelining: 0 })`): the built connector failed **0 of 24**. No retry, because not every peer request is deduplicated by its receiver.
  - **E-1** RC-57's oversize piece goes as a raw request that declares its length, writes 64 KiB and reads the answer, so no write races the early refusal; it asserts `413` and `FST_ERR_CTP_BODY_TOO_LARGE`. **E-3** RC-33 wakes the coordinator first and asserts its precondition. **E-8** the RC file's capturing proxy forwards without a pooled agent.
  - **E-5 the live Claude suites skip with the missing capability** ("missing capability provider.anthropic.api-key (test vault <dir>)") when the vault lacks the key; the gate is `RUN_CLAUDE_E2E=1` alone (FU-B1).
  - **E-6 the stop probe judges the Stop sequence** from the button's recorded states (`lostStopSequence`), not one read at 300 ms (FU-C1).
- Docs synced (`docs-sync-report.md`): delivery updated `antigravity_cli_runtime.md` (the Stop's read and its named cause) and `remote_collaboration.md` (a direct request opens its own connection); no project rule file was changed (PM rule), and one `TESTING.md` statement is a proposal.

## Verification Summary

- Verified from evidence by delivery. Every Round E acceptance criterion (AC-E1 to AC-E10) is proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 94 % (API/E2E's; the target is 95 %, see "Not tested" for what lowers it).
- What I opened myself, and what it showed:
  - AC-E2/E8 (`API-F01-ps-cause/`): `process-tree.test.ts` and `agy-stream-process.test.ts` `33 passed`; with the two product files at `b35ca9c69b` `10 failed`, named: the three causes (timeout, exit, spawn error), a first timeout then an answer (the Stop succeeds), two timeouts (the Stop fails with the named cause), an exit and a spawn error not retried;
  - AC-E4/E9/E10 (`API-F03`, `API-F07`): I counted the E-9 trace's rows myself (`trace-e9.txt`): with the client's event loop blocked across the restart, global `fetch` failed 11 of 24 trials (5 graceful, 6 kill), the pooled `http` client 24 of 24, the built `PeerConnector` **0 of 24**, and nothing failed unblocked; the connector's spec `7 passed`, `4 failed` with the product at `c4fbff6be3^`;
  - AC-E1/E3/E9/E10 (`API-F02-rc-file/`): the whole `remote-delegation-two-server` file at `c4fbff6be3` `61 passed (61)` in 829 s, peer WebSockets included; RC-57 asserts `413` and the code, RC-33's receipt has `coordinatorLiveAtStart: true`, RC-60 answered after the restart at its first attempt (`["200 beta"]`);
  - AC-E5 (`API-F04-live-claude/`): with a no-key vault `21 skipped` naming the capability; with no vault and with the real vault but no gate 21 skipped; with the real vault and the gate `22 passed`, before and after the merge; no `~/.claude/projects` folder for the suites' workspaces;
  - AC-E6 (`API-F05-stop-probe/`): the spec `12 passed`; the desktop stop probe `8/8` in four runs, each (b) sequence right (Stopping 40–52 ms, drop 55–74 ms, offered 755–1104 ms); the judge rejects all 24 hand-mutated recordings and accepts Round C's falsely failed one (Stop offered at 263 ms);
  - BASE-E1 (below).
- Delivery's own checks on the Round E delivery tree (`evidence/delivery/`, `DEL-F01` to `DEL-F03`), with `uptime` looked at first and no wait loops (the PM's rule as corrected): both typechecks at baseline (969 in 298, 85 in 35, production 0), the targeted server run (the process-table and AGY Stop units, the remote-collaboration unit folder, the architecture tests: 48 files / 359 tests passed) and the stop probe's spec (12 passed). No new base content came in (`origin/personal` `fb5ee68322` was already merged and validated), so nothing else needed a rerun: API/E2E's runs are on the code of this tree (`c4fbff6be3`); delivery did not repeat the 14-minute RC file, the whole server unit suite or the live Claude runs.
- **BASE-E1, a base failure, not Round E.** The whole server unit suite at `c4fbff6be3` is 9522 passed, 1 failed: `app-data-migration-registry-order.test.ts:57`, whose made-up later date `20261130_a` now dates before beta.7's released `20261201_peers_to_node_keys`. It fails identically on `origin/personal` `fb5ee68322`. The Solution Designer decided to fix it in Round E2 (SR-015, AC-E2-6); it stays failing on `personal` until E2 lands.
- Not tested here: RC-33's wake-from-idle path (the coordinator was already live at the case's start in both runs; the premise is asserted either way); the live Claude suites' fake-key control (Round B proved the key comes from the vault); the stop probe's third run started at load 67 (from other sessions; the AC asks for load 40 or less, which the other runs met; all four passed); the probes and RC file on delivery's own build.

## Residual Risks For The User

- The AGY Stop may now take up to 2 s longer to fail when the process table stalls (a second read with the same 2 s limit), and succeeds where it used to fail. A direct peer request opens a new connection each time (peer traffic is low-rate and the WebSockets are long-lived). Reverting the merge restores both.
- Until Round E2 lands, `personal` has one failing server unit test (BASE-E1), which Round E did not cause.

## Follow-ups

`follow-ups.md` lists, for the Solution Designer to send (none sent yet): FU-D2-1 and the ones Round E resolves.
- Round E **resolves** FU-A1, FU-A2, FU-A3, FU-A4, FU-B1 and FU-C1.
- **FU-E1 (test, not urgent, API/E2E's OBS-E1):** `AUTOBYTEUS_LIVE_STRICT=1` has no effect in the server's integration live suites (the test setup's environment allowlist strips it), so TESTING.md's strict rule does not hold there, and the comment in `live-claude-home.ts` ("`AUTOBYTEUS_LIVE_STRICT=1` fails it instead") is inaccurate. This is Round E's helper, so the comment should be corrected with Round E2 or the follow-up.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope), `RELEASE.md` makes none the default. Round E makes two things a user could notice (a failed AGY Stop says why; the first request to a restarted peer is no longer refused); if the ticket's last round wants release notes, they cover Rounds B to E together. None were written for Round E.

---

# Handoff Summary — Round E2

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). This summary covers **Round E2 (E2-1 to E2-6)**: autobyteus-661's test and doc follow-ups, a base test failure (BASE-E1) and strict live mode (FU-E1). **Round E3** (a Remove/Unpair outcome and a desktop node's version; design SR-017) is later, and its code is already on the ticket branch; the ticket stays in `tickets/in-progress/` until its last round.
- Date: `2026-12-02`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct low-risk (no architecture, source or test-code review; the review documents are `N/A — not applicable`). API/E2E `API-REV-E2` `Pass`, confidence 95 %.
- Current Status: `Round E2 verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: Round E2 is the ticket branch up to `770cc00f6f` (code `c66b5f09a2`, `a6ce3141e1`, `1d7b13c589`, `fe3f7a5c1f`, `770cc00f6f`, the designs SR-013 to SR-017 as they stood, and the implementer's merge of `origin/personal` `9c8ed2856e`, `fb2e509887`) plus API/E2E's report commit `4ed2fe446a` (applied to the delivery branch as `e42d12375b`). **Round E3's design (`3a185a81a3`), code (`8754accb99`) and note (`31dc73d22f`) are not in this delivery.**
- Delivery rounds: `DR-007` (Round E2) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (tests, test helpers and setup, two phone probe files and one module doc; **no product source, no project rule file, no build input**):
  - **E2-1 (661 FU-04) the sandbox expiry test waits on the record's final state** (`vi.waitFor`, a named 5 s limit) instead of 200 event-loop ticks, and still asserts the folders stay.
  - **E2-2 (661 FU-11) the two-server file's liveness helper calls `pgrep` and `lsof` by absolute path** (`tests/e2e/helpers/process-liveness.ts`, with a spec): a missing or failing tool throws naming the tool, never "no process". Under a PATH without `/usr/sbin` the old helper reported a live process as not live.
  - **E2-3 (661 FU-15) the phone probe cases start from the run list** (`startFromRunList`): MSP-124, MSP-685-2 and MSP-685-3 no longer depend on the page MSP-688-1 left open, which was 661's failing selection.
  - **E2-4 (661 / 692) `private_network.md` says what the network program opens**, with 18 file-and-line citations, and autobyteus-661's archived REQ-014 gains a dated clarification line (the original text unchanged).
  - **E2-5 (SR-015, SR-017; BASE-E1) the registry-order test's rule cases use a released list defined in the test**, so beta.7's released `20261201_peers_to_node_keys` (which overtook a hard-coded `20261130_a`) no longer fails it, and no later release can; every assertion is unchanged.
  - **E2-6 (SR-016; FU-E1) strict live mode reaches the server's live suites**: `AUTOBYTEUS_LIVE_STRICT` joins the test setup's allowlist (with a spec), and the comment on `requireLiveClaudeKey` is corrected.
- Docs synced (`docs-sync-report.md`): the ticket's own `private_network.md` subsection and the REQ-014 clarification checked and kept (three citations re-fetched by delivery); delivery changed no doc and no project rule file (PM rule). TESTING.md's strict-mode sentence is now true, so Round E's proposal about it is withdrawn.

## Verification Summary

- Verified from evidence by delivery. Every Round E2 acceptance criterion (AC-E2-1 to AC-E2-7) is proven; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk. Two of API/E2E's checks are `Reused` (declared in its report); I checked by diff that the reuse holds.
- Final confidence 95 % (the 95 % default target met; no category below 90 %).
- What I opened myself, and what it showed:
  - AC-E2-1 (`API-G01`): the sandbox-manager file `10 passed` in each of five runs; the code waits with `vi.waitFor(… toEqual([]), { timeout: EXPIRY_REMOVAL_LIMIT_MS, interval: 5 })` and no tick count is left;
  - AC-E2-2 (`API-G02`): the liveness spec `5 passed` under `PATH=<node dir>:/usr/bin:/bin` (`lsof` only at `/usr/sbin`), covering a missing `lsof` failing with the tool named, a missing `pgrep` and a tool that does not run. The whole RC file under that PATH is **reused** from the implementation's `IMP-E2-2-02` (61/61 at `c66b5f09a2`): `git diff c66b5f09a2 770cc00f6f` over the server's `src`, `tests/e2e`, `tests/fixtures` and `tests/helpers` lists only `tests/helpers/live-claude-home.ts`, which the RC file does not import;
  - AC-E2-3 (`API-G03`): 661's failing selection (`MSP-105`, `MSP-688-1`, `MSP-124`, `MSP-685-2`, `MSP-685-3`) passes 5 of 5 at the head; each case alone is **reused** from `IMP-E2-3-01`: `git diff a6ce3141e1 770cc00f6f -- autobyteus-web` is empty;
  - AC-E2-4 (`API-G04`): the subsection and the dated REQ-014 line are present; I re-fetched `relay.go:104`, `tsnet.go:1349` and `magicsock.go:2354` at the pinned refs and each matches the doc;
  - AC-E2-6 (`API-G05`, BASE-E1): the registry-order file `6 passed`; with a further released entry `20271231_…` appended to a temporary copy of the order file the rule cases still pass; the old test file on the merged branch `1 failed`; I read the diff: the five assertions are the same, only the list and the dates changed;
  - AC-E2-7 (`API-G06`): with a key-less vault and `AUTOBYTEUS_LIVE_STRICT=1` the three live Claude suites fail 21 tests, each "LIVE_PROVIDER_UNAVAILABLE: missing capability provider.anthropic.api-key (test vault …)"; without strict they skip with the reason; with strict but the allowlist line undone they skip again; the isolation spec `2 passed`;
  - AC-E2-5 (`API-G07`): `git diff --name-only origin/personal 770cc00f6f -- . ':!tickets'` lists 11 files (tests, helpers, test setup, `private_network.md`, the two probe files): no `src/` file, no build input, no project rule file; the whole server unit suite at the head `9530 passed | 9 skipped`, so BASE-E1 is gone.
- Delivery's own checks on the Round E2 delivery tree (`evidence/delivery/`, `DEL-G01` to `DEL-G03`), with `uptime` looked at first and no wait loops (every start load 34 to 52): both typechecks at baseline (969 in 298, 85 in 35, production 0), the targeted server run (the sandbox expiry, the liveness helper, the isolation spec, the registry-order test and the architecture tests: 18 files / 96 tests passed) and the mobile-shell case-ID guard spec (4 passed). My first targeted attempt, run before the typechecks had generated the Prisma client and `web/.nuxt/tsconfig.json` in the fresh worktree, failed to load two files and the spec (missing prerequisites, no test failing); I reran exactly those after the typechecks, and both logs are kept.
- Not run by delivery: the whole server unit suite (API/E2E ran it on this code: 9530 passed; I ran its registry-order file), the whole web suite (no web source changed: the probes are `.mjs` and their guard spec passes), the RC file under the minimal PATH, the live Claude suites and the phone probe (API/E2E ran them; no new base content came in). No build input among E2's files, so no fresh-start build.
- Not tested here: E2-1's original flake depended on load, and five quiet passes do not prove it cannot recur under load (the fixed tick count it relied on is gone); Linux tool paths of the liveness helper (macOS only).

## Residual Risks For The User

- Test code and one doc only: nothing a user runs changes. Reverting the merge restores the old tests, including the registry-order test that fails on `personal` (BASE-E1).

## Follow-ups

`follow-ups.md` (with its status table): Round E2 **resolves** FU-E1 and BASE-E1 (and Round E's OBS-E1), and 661's FU-04, FU-11, FU-15 and the 661 / 692 docs item. Open: **FU-D2-1** only (traced by the Solution Designer to autobyteus-540 D-8, goes with the ticket's final follow-ups). Round E2 adds none.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. Round E2 changes nothing a user can see; no `release-notes.md` was written.

# Handoff Summary — Round E3 (the ticket's last round)

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). This summary covers **Round E3 (E3-1, E3-2)**, the last round: Remove/Unpair reports what happened, and a desktop app's node shows its server version. With this delivery the ticket is archived to `tickets/done/followups-685`; the ticket-level summary is at the top of this file and the user-facing release notes are in `release-notes.md`.
- Date: `2026-12-02`
- Classification: `task_size: Medium`, `architectural_risk: Low`; route: direct (no architecture, source or test-code review; the review documents of this round are `N/A — not applicable`). API/E2E `API-REV-E3` `Pass`, confidence 95 %.
- Current Status: `Round E3 verified from evidence; ticket archived; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`).
- Branch: Round E3 is the ticket branch up to `31dc73d22f` (design `3a185a81a3`, SR-018; code `8754accb99`, 27 non-ticket files; note `31dc73d22f`), with `origin/personal` `5dd41fbd33` (Round E2's delivery) merged into the delivery branch (`8d69321301`, ticket documents only) and API/E2E's report commit `6c4092c4d5` applied on top (`f40297fd0f`, clean).
- Delivery rounds: `DR-008` (Round E3) delivered (`delivery-revision-record.md`).

## Delivery Summary

- Delivered scope (web, the desktop's main process and one server route; 15 product files; no stored data, GraphQL, migration, build-input or project-rule-file change):
  - **E3-1, Remove/Unpair says what happened** (REQ-E3-1):
    - A removal step whose goal is already met is done: a node answering `PEER_NOT_FOUND` has no such peer, which happens when this node's unpair told it first (`absentAlready` in `nodeCollaborationConnector.ts`). No other refusal is softened.
    - A failed "remove there" says why: "<node> refused the change: <reason>" when the node answered, "could not be reached" only for `PEER_UNREACHABLE` (`partialText` in `NodeChangeDialog.vue`, en and zh-CN).
    - In the desktop app Remove ends with a step "Revoke this app's access on <node>" (`revokeAccess`) carrying the real outcome. The registry IPC `upsert-node-registry` removes the entry, then awaits `nodeConnectService.nodeRemoved`, and answers `{ snapshot, revocation? }` with `revoked` (204, 404 or 401), `noCredential`, `refused` (code and message) or `unreachable` (message and reason); the credential is forgotten here either way and the list change stands whatever the revocation does. It used to be fired and forgotten.
  - **E3-2, a desktop app's node shows its server version** (REQ-E3-2): `GET /rest/node-update` on a server with no starter answers `{ inPlaceUpdate: "unavailable", version }` with the version from `AUTOBYTEUS_RELEASE_VERSION` (the app starts its server with its own release; null without it). The Nodes page already showed "Server <version>" for a version and "Server version unknown" for none, so the row now reads the app's version with no update button. The answer's shape is unchanged (C1 frozen contract: an existing field filled).
- Docs synced (`docs-sync-report.md`): the implementer's two `settings.md` edits checked against the code and kept; delivery completed one clause (the plan's step list now names the desktop-only revoke step); no project rule file was changed (PM rule).

## Verification Summary

- Verified from evidence by delivery. Every Round E3 acceptance criterion (AC-E3-1 to AC-E3-3) is proven, with two readings flagged below; nothing needs the user's check. No evidence decision (`DEC-*`) accepted an unverified risk.
- Final confidence 95 % (the 95 % default target met; no category below 90 %).
- What I opened myself, and what it showed:
  - AC-E3-1 on the packaged desktop (`API-H03`): with node B paired through a real access code, Remove leaves B's `peerNodes` empty, the desktop's `peerNodes` empty, B's credential rows empty (it held `owncred_c280…`, "MacBookPro", before) and the row gone (`run3-paired-then-removed/facts.json`); with B stopped, the dialog shows "✓ Remove nodeb from your list" and "✗ Revoke this app's access on nodeb — Nothing answers at that address and port." under "Not everything could be done. What was done stays done." (`unreachable-node/remove-result.png`, which I looked at);
  - AC-E3-1 in the browser probe (`API-H02`): the whole nodes probe, 11 cases `Pass`, MN-06 (Remove gamma: no failed step, no record on either side) included;
  - AC-E3-2: the packaged desktop's embedded server answers `{"inPlaceUpdate":"unavailable","version":"1.5.15-beta.7"}`, the app's `package.json` version; the probe renders beta (started with the variable) as "Server 9.9.9-probe" with no update button and gamma as "Server version unknown" (`MN-E3-2-desktop-node-version.png`, which I looked at);
  - red and green (`API-H01`): with exactly the 15 product files reverted (the diff's file list equals the product list) the specs fail 9 (web), 9 (electron) and 2 (server); on the change they pass 81, 22 and 13;
  - AC-E3-3: the 27 non-ticket files include no build input, GraphQL document, migration or project rule file; C1's answer keeps its shape.
- Delivery's own checks on the Round E3 delivery tree (`evidence/delivery/`, `DEL-H01` to `DEL-H05`), with `uptime` looked at first and no wait loops (start loads 60 to 90, so only narrow runs were made): both typechecks at baseline (969 in 298, 85 in 35, production 0), the server targeted run (the node-update route, node-desktop, node-route-permissions, sandboxes and the architecture tests: 21 files / 146 tests passed), the electron specs (5 files / 29 tests), the web specs of the Nodes page and the node-collaboration service (14 files / 144 tests), and the web boundary and localization guards, all passed.
- Not run by delivery: the whole web, electron and server suites, the nodes probe and the packaged desktop (API/E2E ran them on this exact code: web 6617, electron 576, server unit 9533 passed; the web suite began at a 1-minute load of 100, which API/E2E reported as its own slip, and a pass at high load is still a pass); the merge brought in only ticket documents. No build input, so no fresh-start build.
- Two readings, stated rather than hidden:
  - **FU-E3-1 (OBS-E3-1), for the Solution Designer.** On a **successful** Remove the dialog closes in under a second without listing its steps (`observedSteps: []`, `dialogClosedAfterMs: 765`), so nothing is shown "Done", the new revocation step included. REQ-E3-1 and AC-E3-1 say Remove "reports every step Done". API/E2E proved the result instead, and a failed step is shown with its reason. The cause is `NodeChangeDialog.vue:19` (a removal's steps show only when one fails; the comment records the decision "extensions-ui-516 (Solution Designer 2026-11-25)"), which E3 did not change. Whether success should list its steps is a design question (follow-ups).
  - **E3-2 is proven in two halves**: the packaged desktop's server answers its version, and a browser probe renders that answer from a real server started the way the desktop starts its own; no picture shows a packaged desktop's node listed by another node.
- Not tested here: a node that actively refuses a removal (no way to make one from the UI; the "refused: <reason>" wording is covered by specs with a staged refusal); the Remove flow on Linux and Windows (the real desktop run was macOS).

## Residual Risks For The User

- The `upsert-node-registry` IPC changed its answer from the list to `{ snapshot, revocation? }`. The only caller is the web store in the same build, and the window and the desktop's main process are the same build, so nothing sees the old shape (DESIGN.md rule 9: no compatibility between mismatched versions).
- A Remove in the desktop app now waits for the revocation (one request to the node, `REQUEST_TIMEOUT_MS` = 20 s in `nodeConnectService.ts`) before the dialog reports. A refused connection answers at once (92 ms in API/E2E's unreachable-node run); a node whose address answers nothing at all can keep the dialog working for up to 20 s, then shows the failed step. API/E2E did not time that case.
- Reverting the finalization merge restores the previous behavior; nothing stored changes.

## Follow-ups

`follow-ups.md` (with its closing status table): Round E3 adds **FU-E3-1** (a design question for the Solution Designer). **FU-D2-1** stays open (traced by the Solution Designer to autobyteus-540 D-8, `peer-agent-stream.ts:35`, a deliberate omission). Everything else the ticket found is resolved.

## Release

- No release: no release was asked for (the requirements' Scope Guardrail lists "any release" as out of scope) and `RELEASE.md` makes none the default. Round E3 changes what a user sees, so the ticket-level `release-notes.md` (Rounds B to E3) was written for the release that carries these changes.

---

# Handoff Summary — Round H

## Summary Meta

- Ticket: `followups-685` (Project Task `autobyteus-685`). The PM asked for this round on 2026-12-07 (Task comments FU-751-04 and FU-738-005: "your next round, normal route, no release"; SR-019, SR-020).
- Date: `2026-12-07`
- Classification: `task_size: Small`, `architectural_risk: Low`; route: direct (no architecture or source review). Code review took part as failure-origin review (`CRR-001`, `CRR-002`) and test-code review (`CRR-003`, `CRR-004` `Pass`). API/E2E `API-REV-H3` and `H3a` `Pass`, 95 %.
- Branch: `codex/followups-685-round-h`, ticket head `0c5847def1` (product code `0575203b85`); delivery branch `delivery/followups-685-round-h`, `origin/personal` `7a1ae3d340` merged in as `ffc81e87d8`.
- Delivery round: `DR-009`.
- Release decision: `No release`.

## Delivery Summary

- **H1, the defect:** on the desktop, a user who clicked a member of an Org and picked a right-panel tab at once (Artifacts) was moved back to the Org's Messages tab when the Org's run arrived.
- **H1, the fix** (`useRightSideTabs.ts`, one flag): a tab picked while no run is shown (the scope key is null) stays for the next scope; a tab picked while a run is shown is an ordinary pick, and the next different scope gets its default as before. No timer or open tracking.
- **H2:** one stale bullet of `docs/agent_execution_architecture.md` now says what the reconnection does (open the socket; its first snapshot is the catch-up).
- **Durable tests:** the contextual-default spec (14 cases) and two real-stack probe cases in `owner-scoped-file-reads-probe.mjs` (B-009, B-010).
- **How it got there:** the first two forms tracked "the open" and failed (a pick lost in a 10 ms gap under load, then a regression after Back); SR-020 replaced them with the simpler rule above.

## Verification Summary

- Verified from evidence by delivery: AC-H1, AC-H2, AC-H3 `Proven`. No user check needed; no `DEC-*` evidence decision.
- What delivery opened: the spec on the fix (`14 passed`) and on the base's composable (`4 failed | 10 passed`); the real-stack runs (B-008 and B-009 show Artifacts at 0.3, 3 and 15 s; the whole probe 11 of 11); the forced-gap trace (token cleared at 100 ms, pick at 107 ms with no scope, scope at 112 ms, Artifacts kept); B-010 passing on the fix and failing on the earlier regressed composable; two screenshots; the product diff; the doc bullet against the code's header comment and the section's table.
- Integrated state (`ffc81e87d8`, 28 base commits, no file on both sides): both typechecks at baseline, `check:contract-dist` pass, the ticket's spec 14 of 14 (`evidence/delivery/DEL-I01` to `I05`). The real-stack probe was not rerun: the base changed the applications feature, nothing the ticket's code or probe cases drive.
- Not tested: the accepted residual below; browser Back in the packaged desktop app.
- The whole web suite (one unrelated failure, FU-H-1) and the whole phone probe (131 cases) ran on the first form of the change (`c63eb934eb`) and are reused by impact, as TESTING.md prescribes; the later forms changed only `useRightSideTabs`, whose pick path only the desktop panel calls.

## Residual Risks For The User

- Accepted by SR-020: while Org A is still on screen, a tab picked during the opening of Org B can give way to Org B's default, as before the change.
- A tab picked in an empty workspace now stays for the first run opened (intended by the new rule).

## Follow-ups

- `FU-H-1` (test flake, `projectStore.spec.ts`) and `FU-H-2` (the run tree's highlight after browser Back; seen in a screenshot, not reproduced on the base): open, not urgent.
- `FU-D2-1`, `FU-E3-1` and the founder's items (R, F, G) are unchanged by this round.

## Release

- No release, as the PM asked. The fix is in `release-notes.md` for the next stable release.

