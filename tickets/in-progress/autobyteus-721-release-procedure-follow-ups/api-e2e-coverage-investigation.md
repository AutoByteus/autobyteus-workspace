# API/E2E Coverage Investigation — autobyteus-721

## Meta

- Ticket autobyteus-721 (the beta.8 release-procedure follow-ups). Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-721-release-procedure-follow-ups`, branch `codex/autobyteus-721-release-procedure-follow-ups`, base `origin/personal` `251999bb7f`. Nothing pushed.
- Code under test: `362c25e0cb` (`9a68c5a725` gate and tests, `394f4eaf76` workflows and TESTING.md row, `2280db8890` RELEASE.md (held for the founder's yes), docs). Medium / High. Trigger: `/code_reviewer` CRR-001 (Pass). Revision `API-REV-001`.
- Guidelines: root `TESTING.md` (Rules; "Choosing the path"), `RELEASE.md` (the signing gate), `AGENTS.md`. Design "Verification (for API/E2E)". Constraints: no tag, release, key or Docker daemon; the gate's reads are GitHub (`gh`, the real HOME's login, read-only) and `git`; the process-only HTTPS rewrite for the `github.com-ryan` alias; macOS needs a resolved `TMPDIR` (FU-721-01).

## Surfaces

The release gate CLI (`check-release-trust.mjs`, run by `desktop-release.sh` before any bump or tag), its repository test (`desktop-signing-witness.test.mjs`), two GitHub Actions trigger blocks, RELEASE.md and TESTING.md wording.

## Reused and planned

| Need | Decision | Case |
| --- | --- | --- |
| AC-003, AC-004, AC-010 (unit: older-version witness, mixed versions refused, every existing refusal, rotation's `check()`) | **Reused** IMP-01 (84/84, `9a68c5a725` content; later commits touch no test or gate code) plus my own clean run as the control of AC-006 | API-721-04 |
| AC-001: the real CLI on a commit changing `release-desktop.yml` | A never-pushed scratch worktree/branch of the head, one comment line appended and committed; the CLI with the HTTPS rewrite; then the worktree and branch removed | API-721-01 |
| AC-002: the real CLI on the head | The ticket worktree, read-only | API-721-02 |
| AC-006: drift through the full suite | In the scratch worktree, one byte of `sign-release.mjs` (another file than IMP-03's) uncommitted; `node --test scripts/desktop-package/*.test.mjs`; reverted | API-721-03 |
| AC-008: `gh workflow run` both workflows | `--ref` the ticket branch (not on GitHub: nothing is pushed, and pushing is not this stage's) and `--ref personal` (no `workflow_dispatch` there before the merge): record the refusals; delivery proves it on `personal` after the merge (the design's named alternate) | API-721-05 |
| AC-005, AC-007, AC-009, QR-001, QR-002, AC-010 callers | Read: investigation notes' table and probe result; the RELEASE.md commit; the workflow diffs (`permissions: contents: read`, no `secrets.`); the CLI's reads; `desktop-release.sh` L184/L234 unchanged | API-721-06 |
| TESTING.md signing-file rule (API/E2E's) | A "Choosing the path" row, its own `docs(testing)` commit | API-721-07 |

Durable test changes by API/E2E: none needed (the implementation's (a)…(g) cover the unit behavior; the CLI and drift proofs are real runs).
