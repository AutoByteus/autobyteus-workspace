# Round 2 proposal (for the founder, through the PM): attached files of some upgraded runs

## What is wrong, in plain words

When AutoByteus upgrades your data, it runs a list of one-time conversions ("migrations") in a fixed order.
- One of them, from 26 September (`20260926_team_context_file_execution_locators_v1`), rewrites how old Team runs point to their attached files.
- A later one, from autobyteus-461 (`20261111_delegated_runs_own_runs_v1`, released 17 November), reshapes how runs are stored.

If an upgrade from a version older than 26 September is interrupted in the middle of the September conversion, for example by a crash or a quit, and the app is restarted within 15 minutes:
1. The app skips the September conversion, because it still looks "in progress".
2. It runs the November one anyway.
3. When the September conversion resumes later, it no longer recognises the reshaped runs, and skips them.

The run's older history files then keep their old file references. **Those attached files no longer open in that run's history. Nothing is deleted: the files are still on disk.** It happens silently, and only in that interrupted-upgrade case.

**Releases that contain the defect:** every release since autobyteus-461's merge on 2026-11-17. That is v1.5.13-beta.7 to beta.10, **stable v1.5.13**, **stable v1.5.14**, v1.5.14-beta.1 to beta.10, and v1.5.15-beta.1 to beta.7.

## Proposal (two parts; nothing ships before your word)

**(a) Stop it happening again: the migration runner.**
- When a conversion is still "in progress" (its lock is held, including a crash less than 15 minutes ago), no later conversion runs in that start. The later ones run in order once the earlier one has finished, at the next start or when its lock is released.
- The released conversions stay exactly as released (sealed).
- *Trade-off:* "unfinished" could also mean "failed". Holding back every later conversion behind one that failed (for example on one unreadable file) would lock users out of later fixes, which the Data Migration Guideline forbids, and 461 decided against it. **Recommendation:** a held lock blocks later conversions; a failure does not. The audit below covers what a late, failed-then-retried conversion can still do. The architecture review decides how a crashed process's lock is recognized at start-up, so a restart soon after a crash doesn't wait the full 15 minutes.

**(b) Repair installs that may already be affected: one new conversion.**
- A new one-time conversion, run at start-up, finds run history files that still hold a Team member's old file reference and rewrites each to the run's own current reference.
  - It uses the same mapping the September conversion used, from the member's address in its Team to that member's run.
  - It touches only those references, and every other byte stays as it was.
- Each file it rewrites is backed up first and verified, and the backup is removed automatically after success (your rule from autobyteus-677).
- Where nothing is affected, it does nothing. Its status line reports "scanned N, converted M", which the PM can read after a release. **No one reads your data to size it.**
- **What you see:** affected runs' attached files open again.
- It cannot be undone by installing an older version (as with every conversion), and the release notes say so.
- **Proof:** on synthetic data only, an interrupted September conversion followed by the November one: red before, green after. A second start changes nothing.

## Audit: other pairs with the same hazard (first pass, from the code)

The pattern: a later conversion reshapes run data, while an earlier one, if it runs late, reads only the old shape and skips what it doesn't recognise. 461 classified its earlier conversions only by what they *write* late, not by whether they can still *run* on the new shape.
- **Confirmed:** `20260926` (team context-file locators) versus `20261111`.
- **Same frozen pre-461 validators, to verify:** each would have to run late, after a failure or interruption, past `20261111`:
  - `20260905` (Org history first-message summary);
  - `20261015` (collaborators → delegated runs);
  - `20261017` (task agent's own run);
  - `20261019` (delegated copy's own file).

  461 added follow-ups for `20261015`, `20261017` and `20261019`, but those follow-ups convert what such a conversion *produces* late; they don't cover it *skipping* a reshaped run.
- **autobyteus-29's Org conversion** (`20261122_agent_org_units_own_runs_v1`) has follow-ups after each earlier conversion, `20260926` included. The same question applies to them: can each earlier one still run on Org-reshaped data?
- **Plan:** the design work checks each pair with a synthetic "late predecessor" run. Each one that skips gets a repair in the same new conversion, or a separate one.

## Route

- On the founder's word:
  1. A full design.
  2. **Architecture review**, because it changes stored data and the runner.
  3. Implementation, with red then green on synthetic data.
  4. Then delivery, with the release-notes lines.
- Round 1 of autobyteus-708 (case 1, a test that drifted; the dead `.env` lines) continues meanwhile.
