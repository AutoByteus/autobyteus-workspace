# Investigation Notes

## Meta

- Package: `base-reds-697`. Task autobyteus-697: the reds autobyteus-623 found on the base, plus 623's later follow-ups added by the PM.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/base-reds-697`, branch `codex/base-reds-697`, base `origin/personal` @ `9a77fba5bc`.
- Sources:
  - 623's follow-ups (`source-623-follow-ups.md`, attached to the Task);
  - its evidence in the archived `tickets/done/autobyteus-623-test-data-isolation/evidence/api-e2e/probes/`;
  - its kept clone `/tmp/623-api` (base `fb5ee68322`; keep it until this Task ends, then remove it).

## Items and leads (read, not yet bisected)

| Item | What fails (on 623's base `fb5ee68322` and on its branch alike) | Lead |
| --- | --- | --- |
| I-1 FU-623-04 BTR-01 (`blocked-team-root-reason-probe.mjs:152`) | "the run list does not offer the blocked root". The connect answers the right code, `TOKEN_USAGE_EXISTING_RUN_RESTORE_MIGRATION_REQUIRED` | The probe was last changed 2026-11-14 (461's round 10; then 623's data-folder edit). The run list has changed since (461's follow-ups, the run tree, 29's Org units). **A possible product regression:** a Team root blocked by a pending migration should still be listed with its reason |
| I-2 FU-623-04 ARP-11 (`agent-runtimes-settings-probe.mjs`) | "codex_app_server account" in "A remote node window on a node with a desktop browser" | The probe was last changed 2026-11-08. The Agent Runtimes account row and the remote-node path changed since (runtime tickets, 661 private network). **A possible product regression** in the remote node's account step |
| I-3 FU-623-04 MRP-01/02/04/05/06 (`model-routing-settings-probe.mjs`) | "Timed out waiting for rows" while the page shows the rows | The probe waits for **exactly 5** runtime rows (`rowsShown() === 5`, lines 359, 460, 482). A runtime added since 2026-11-08 would explain all five. **Likely page change** (selector or count drift) |
| I-4 FU-623-03 (also 696 FU-002) | `message-sender-upgrade.e2e.test.ts:45`: `realOrEmpty(process.env.MESSAGE_SENDER_UPGRADE_BASE_APP?.trim() \|\| "")` calls `realpathSync("")`, which returns the cwd, so the gate is always open and the file fails in every whole E2E run | My own autobyteus-677 test (design case 21 territory: an omitted value behaves like a default). One-line fix |
| I-5 FU-623-05 LRL-001 (`delegated-launch-defaults-probe.mjs`) | Fails in the probe's full run, passes alone: its Team open also requests projections of member runs earlier cases created | A case-order dependency |
| I-6 FU-623-06 (TESTING.md wording, the PM approved it inside this Task) | `TESTING.md:458–460` "Name every container, volume and image the run creates after the run and remove them afterwards" is ambiguous, and those lines are not wrapped like their neighbours | Wording only |
| I-7 FU-623-07 | No test asserts that the public Docker launchers pass no `DB_TYPE`/`DATABASE_URL`, so re-adding `-e DB_TYPE=sqlite` would pass every test | Add one assertion to `scripts/tests/test_public_docker_launcher_shared_workspace.py` and to the Windows smoke. It runs against the **fake** Docker only (TESTING.md; the PM: no Docker commands against the real daemon) |
