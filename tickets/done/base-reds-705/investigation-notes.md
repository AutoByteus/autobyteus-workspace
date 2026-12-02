# Investigation Notes

## Meta

- Package: `base-reds-705`. Task autobyteus-705: autobyteus-697's urgent FU-001…003, three whole-probe reds of `delegated-launch-defaults-probe.mjs`, all on the base.
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/base-reds-705`, branch `codex/base-reds-705`, base `origin/personal` @ `f63dbee98d`.
- Evidence so far:
  - 697's `evidence/implementation/IMP-I5-lrl/IMP-I5-02-full-run.log` (now in `tickets/done/base-reds-697/`);
  - 623's `tickets/done/autobyteus-623-test-data-isolation/evidence/api-e2e/probes/delegated-launch-defaults/delegated-launch-defaults-evidence.json`.
- The PM's instruction: each is a **regression suspect** until proven otherwise. 697's reds were all tests; do not assume that here.

## Leads (code read, not yet reproduced)

| Item | Failure | Lead |
| --- | --- | --- |
| I-1 SIR-002 (`skill-improvement-removal-cases.mjs:294`) | ".env is back to its exact pre-feature bytes": after = before + a trailing newline | `autobyteus-server-ts/src/config/environment-assignment-lines.ts`:<br>- `upsertEnvironmentAssignment` **adds a line ending before appending** a setting to a file that doesn't end with one;<br>- `removeEnvironmentAssignment` **only drops the line**.<br>So removing the last line leaves the newline the append added: the removal is not the inverse of the add. The case removes the feature's setting (`ENABLE_SKILL_IMPROVEMENT`, a retired setting dropped through `AppConfig.delete` / `discardRetiredSettings`, or 623's `removeEnvironmentAssignmentFromFile` for retired location lines).<br>**A product matter:** a writer that changes the bytes of the user's `.env`.<br>When it turned red is still open: whether a change made the case reach this path (623's `.env` rewrite, or a fixture change) is for the bisect |
| I-2 DLP-006 | "runs saved before this change reopen: Settings shows Source not recorded": "Agent run: /squad_team_… source not recorded", `rows: []` | A Team run's rows are missing in the run's Settings. Suspects: the Team run history listing or projection since the probe's last green run (`autobyteus-29`'s Org units, 461's run lists, 623's data folder) |
| I-3 G5-001 (`stored-model-not-offered-cases.mjs`) | "Timed out waiting for team run row" (a Team member on a retired model) | The Team run's row never appears. **It may share I-2's cause** (a Team run row not listed) |
