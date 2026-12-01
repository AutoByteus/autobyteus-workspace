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
