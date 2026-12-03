# Implementation revision record: autobyteus-725 Round B (small-reds-725-round-b)

| ID | Date | Basis | What changed | Result |
|---|---|---|---|---|
| IR-001 | 2026-12-03 | Round B: REQ-B1, B2a, B2b, B3a, B3b; DEC-B1, DEC-B2, DEC-B3; SR-001, SR-002 | Test code and test support only (25 files + 2 new). B1: 16 server e2e files read `SEGMENT_CONTENT_BATCH` (and the Org `agent_presentation_batch`) as their items. B2a: the two release-script tests resolve their temp folders. B3b: one shared live AGY model (`test-support/live-e2e/agy-live-model.mjs`) read by the server helper and the three web probes, with the preflight. The three probes' start is fixed (a base red since autobyteus-623). B3a: no change needed. B2c: out (FU-001, product). | Live Claude lifecycle 4/4. Release-script tests green with both TMPDIRs. Retired-model probe fails at the preflight. Typecheck at baseline (also after the refresh onto `5838dae16b`). Grok not run (usage exhausted). New base red FU-002 (stale skill-notice wording in a live suite) listed, not fixed. |

## IR-001 notes

- **Stop and resume:**
  - B2c showed the launcher's own `Get-NetIPConfiguration` call degrades `--allow-local-network` to `127.0.0.1`. I reported it to the Solution Designer and held the round.
  - SR-002 / DEC-B3: B2c left Round B as product follow-up FU-001, and the round continued. The smoke file is unchanged.
- **Base reds found and fixed in test code:** the three web AGY probes wrote `server-data/.env` before creating `server-data`, then pre-migrated with no `DATABASE_URL`. autobyteus-623 CR-003 (`a28445e787`) removed these probes' `server-data/db` creation (which had also made `server-data`) but kept their `.env` write and pre-migrate. The other probes have neither problem. They now create the folder and let the server migrate its own database, as the others do. Fixed up to and through the preflight. Beyond it, not run: it needs live AGY turns.
- **Superseded evidence kept under clear names:** `evidence/B3/IMP-B3b-02-probe-retired-model-base-red-env-before-folder.log` (the probe failing before its preflight, before that fix).
- **Rule files:** no change. The TMPDIR wording is a proposal: `evidence/proposals/tmpdir-command-wording.md`.
- **Read-only vault use:** `test-vault status` (IDs only); one model list (AI Studio key) and two free `countTokens` calls (Vertex Express key). Nothing was written to the vault.
- **Temporary material, none committed:** `/tmp/impl-725b/` held the guard runner, the two model-check scripts and a temp HOME. Copies are kept in `evidence/B3/scripts/` and `evidence/setup/scripts/guarded-run.sh` (paths shown as `<worktree>`).
