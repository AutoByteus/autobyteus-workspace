# Handoff Summary — small-reds-725-round-c (autobyteus-725, Round C: the test-only tree)

## Summary Meta

- Ticket: `small-reds-725-round-c` (Project Task `autobyteus-725`, Round C). It carries 709 (C1), 714's rest (RC-12), the Round B follow-up D1, the gate headers, D3 (the PM's) and D5 (the PM's). Rounds A and B are `tickets/done/small-reds-725/` and `tickets/done/small-reds-725-round-b/`.
- **This delivery is partial by design.** It finalizes the **test-only tree**. **C1's product change (phase C-2) is not in it** and is not delivered: it is `Medium` / `High` (DEC-C4), so it waits for the independent architecture review, a plain-words design for the founder and the founder's word (DEC-C5), and then implementation and validation as its own round. The package therefore stays open.
- Date: `2026-12-03`
- Classification of this tree: `task_size: Small`, `architectural_risk: Low`, direct route. C-2 is `Medium` / `High`. Architecture review, source review and test-code review for this tree: `Not Applicable`.
- Route: direct (implementation C-1 → API/E2E API-REV-001 `Pass` 93.7% → delivery DR-001).
- Closure note (2026-12-04): phase C-2 was delivered as `small-reds-725-c1` and this folder moved to `tickets/done/` with it; the statements below describe the test-only tree as delivered on 2026-12-03.
- Current Status: `Test-only tree verified from evidence / finalized on personal; no release; ticket stays in tickets/in-progress (C-2 pending)`. Merge `3376bd2f8e` (`76049d5fe1..3376bd2f8e`, `--no-ff`, 2026-12-03). Record copy: `autobyteus-delivery-records/small-reds-725-round-c-test-only-20261203/`. Details in `release-deployment-report.md`.
- Branch: `codex/small-reds-725-round-c`, base `origin/personal` @ `76049d5fe1`; the base had not moved since the implementation's refresh, so delivery made no merge. Commits: `c3407672f4` (the implementation head; earlier `266694c2c6`, `d6c9a4736c`, `dcbde3b6b0`, `d07c667ebf`, `d19a353e1a`) and `fe452a9ac6` (API/E2E): seven in all.

## Delivery Summary

- **Test code and comments only: 9 files, no product source** (`git diff 76049d5fe1 HEAD` outside `tickets/` holds no `src`, `scripts` or `.github` file). The RC-12 diagnostics were removed from `src` and `dist` (delivery found no `725-RC12` marker in either); the patch is kept in `evidence/RC12/` for a later validation run.
- **C1's rule tests (REQ-C1)**: two new unit files, `delegated-run-idle-shutdown-rules.test.ts` and `delegated-team-idle-shutdown-rules.test.ts`, 16 cases that pin the four proposed idle rules for a delegated agent and a delegated Team (DEC-C1). Twelve are plain cases that pass today and pin today's behavior. **Four are marked `it.fails`**: rule 1 (quiet after quiet must not restart the grace period) and rule 3 (a fire that finds the copy not quiet must arm one more grace period), each for both owners. They are red against today's code by design, and `it.fails` keeps the suite green while they are. When C1 is built they turn red at once, and C-2 must change them back to `it`; the files say so. Delivery does not count them as passes of the rules: they are the red-first record of C1.
- **D1 (Round B FU-002):** `skill-update-notice-live` expects the notice with the path and file names as inline code, as the product writes them (`skill-update-notice-builder.ts`, `inlineCode`). Live Claude 2/2.
- **D3 (688 FU-007):** the AGY Solution Designer Org probe checks its precondition in `references/` (still links into `shared/`), uses the package's current Team name (`Product Team`), and checks the link design of the run capsule (the capsule's `skills/solution-designer` is a directory link to the source skill, before and after the restore; DEC-C6) in place of the copied-files assertions that `e5edfafdfd` retired. Live pass: 1 root, 3 Teams, 14 agents, first turn and restore.
- **D5 (REQ-C7):** `tests/architecture/application-framework-boundaries.test.ts` approves `agent-run-follower.ts` as a fifth ambient importer of `getAgentRunService`, with its reason (DEC-D5). It was the red that autobyteus-688 Part B merged with. The whole folder: 14 files, 73 tests.
- **Headers (REQ-C4):** the four live-gate headers cite autobyteus-701 DEC-005 for the start bound of 40 and say it is not TESTING.md's general 20 (comments only). This closes 701's FU-004 and 702's FU-002 as to the wording.
- **RC-12 (714), recorded and not fixed:** it passes at low load (61/61 at load 15.58, RC-12 152 s; Round A at load 11) and failed in 219's runs at loads 12 to 80. The cause was not seen: the second run (R2) never started because the natural load was outside the (20, 40] band at every reading (DEC-C8). Rule 3 of C1 is the **candidate** cause, not proven.
- **FU-002 of Round A:** a design note only (`evidence/design-note-turn-started-origin.md`, DEC-C3); not built.

## Verification Summary

- Verified from evidence by delivery. No user check is needed: every critical criterion of this tree is directly proven. Delivery opened the logs and receipts, read the diffs, checked D1's wording and D5's entry against the product source, checked D3's Team name against the package, and ran its own checks on the committed tree.
- Key evidence (under `evidence/`):
  - REQ-C1 tests: `C1/IMP-C1-01` (red first: four cases fail with `expected [ 1600 ] to deeply equal [ 1000 ]` and `expected [] to deeply equal [ 2000 ]`), `C1/IMP-C1-03` (marked), `api/API-01` (`12 passed | 4 expected fail (16)`), and `api/API-02`: with `it.fails` flipped to `it` in temporary copies, each of the four fails at its own rule assertion with no harness error, so the marks hide nothing else.
  - REQ-C3 (D1): `D1/IMP-D1-01` (`Tests 2 passed (2)`, claude_agent_sdk, busy and idle, and a stopped run), run after the test file's last commit.
  - REQ-C6 (D3): `D3/IMP-D3-01` and its `evidence.json` (`fullOrg`, `firstTurn`, `restore`: `Pass`), load 13.61; the probe is identical between the commit it ran on and HEAD.
  - REQ-C7 (D5): `api/API-03` (14 files, 73 tests, started at load 17.9 after the implementation's run had started at 44.62, above the bound).
  - REQ-C2 (RC-12): `RC12/IMP-RC12-04-R1-two-server.log` (`Tests 61 passed (61)`, load 15.58).
- Delivery's own checks on the committed tree (`evidence/delivery/`): the server typecheck `925 in 291 files (baseline 925 in 291)` and the web typecheck `85 in 35 (baseline 85 in 35)`, no production error; the three web guards; the two C1 rule files `12 passed | 4 expected fail (16)`; `node --check` of the D3 probe.
- Final confidence 93.7% (API-REV-001), no category below 90%, under the 95% target because RC-12's cause is unseen by decision and the live greens were single runs. Delivery accepts it for this tree.
- Accepted unverified risks (`DEC-*`): none for the tree. RC-12's unseen cause is recorded by decision (DEC-C7, DEC-C8), not an accepted risk against an acceptance criterion; it belongs to C-2.

## Residual Risks For The User

- **If the founder does not approve C1, four `it.fails` cases remain in the unit suite as expected failures with nothing to flip them** (FU-002 says to delete them then, and keep the twelve plain cases). Until then they cost nothing: the suite stays green.
- **A later change to either idle owner turns an `it.fails` case red.** That is the point, and the message to the next developer is in the files.
- **RC-12 can still fail under load on `personal`**: the cause is not seen. Its two-server file is not edited by this tree.
- **The RC-12 R1 run and the D3 run ran with the temporary diagnostics built into the servers** (log-only, absent from the committed tree and from `dist`); the two-server file and the probe are unchanged between those runs and HEAD.
- **D3 ran once** and uses the host `agy` login, adding conversations to the user's history.
- **The implementation's own run of `tests/architecture` started above the load bound (44.62)**; API/E2E reran it at 17.9 and delivery relied on that run.
- **Documents of the product change are in the ticket, not in `DESIGN.md`**: `design-for-founder-c1.md` is a draft for the founder and `design-spec.md` is a Draft for C1.

## Follow-ups

`follow-ups.md`: FU-001 (four `TESTING.md` proposals wait for the founder's one question; this round drafted the fourth, `evidence/proposals/architecture-folder-wording.md`) and FU-002 (conditional: delete the four `it.fails` cases if C1 is declined). Both are from delivery and not urgent. The Solution Designer sends them. Design case 37 (the lesson DEC-D5 names) is the Solution Designer's.

## Release

- No release. Not asked for, and RELEASE.md's default is no release; API/E2E recorded "release only on the founder's word". No `release-notes.md`: the tree is tests and comments. **C1, when built, soaks in a beta first and goes into the stable only if the founder says so (DEC-C5).**
