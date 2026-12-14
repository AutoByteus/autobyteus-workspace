# Delivery / Release / Deployment Report — autobyteus-840

## DR-001 · Part 1, "Restart now" (FU-792-14) · 2026-12-14

Scope: merge part 1 into `personal`, then a new beta (requirements DEC-1).
Small / Low, direct route; independent reviews not applicable.

### Release guide

`RELEASE.md` at the repository root, unchanged since `960f5cdd2f`.
Deviations: none. Proposed guide fixes: none.

### Integration refresh

- Bootstrap base `960f5cdd2f`; `origin/personal` checked at `64ff07346d`
  (advanced). Merged into `delivery/autobyteus-840-part-1` as `b98555daca`; no
  conflict; no checkpoint needed (the candidate was committed).
- Rerun plan: the incoming commits change files under `tickets/` only
  (`git diff --name-only 960f5cdd2f origin/personal -- . ':!tickets'` is empty),
  and `git diff 0a1df2b7b1 b98555daca -- . ':!tickets'` is empty. No group
  reaches anything: no code rerun; API/E2E's and implementation's results stand.
- Run on the merged tree: `pnpm install --frozen-lockfile --offline`,
  `check_licensing.py`, `check_repository_artifact_hygiene.py`,
  `pnpm check:test-catalog` (3588 files, 65 groups), Secret Gate on
  `origin/personal..HEAD`: all passed.

### Verification

Evidence judged **sufficient**. Relied on the execution report's proof table
(API-REV-001, 95.7%, no category under 90%) and these files, opened:
`API-840-06-real-restart.log`, `-reopened-after-restart.png`,
`API-840-01-real-pc-shutdown.log`, `API-840-03-electron-ipc.log`, and the source
diff against `origin/personal`.

| AC | Cases and files | What I saw | Judgement |
| --- | --- | --- | --- |
| AC-1 | API-840-06, -01 | On the founder's PC, unelevated: the installed beta.2 `run()` exits 203, the fix's is accepted; the real `/r /t 0` logged event 1074 at 09:56:11, boot 09:56:23, AutoByteus reopened 09:57:03 with `--resume-wsl=D`; the screen reads "Welcome back. Setup continues." and downloads | Proven |
| AC-2 | API-840-02, -03, -04 | A real Windows refusal (1190) kept `RESTART_PENDING` with Windows's text; two clicks through real Electron IPC did not reject and the window stayed | Proven |
| AC-3 | API-840-05 | No spec line removed; head adds only `tickets/` to the validated source | Proven |

Not tested: the button press and the new line on an installed build with the
fix (none exists). More evidence requested: none. User check: not needed.

### Release decision

**Beta.** The founder, 2026-12-14 (requirements DEC-1): "after it's fixed though
then we can release a new beta they are no user for the beta".

The range since v1.5.17-beta.2 holds this fix, module-dependency-r5-trace-types
(literals replaced by constants of the same values) and ticket files of
autobyteus-830. No ticket in it has a "What you need to do" section.

**Codex.** A plain `codex exec` on 2026-12-14 was refused: usage limit, reset
2026-12-19 11:26. The beta.2 waiver covered that release only. A waiver for this
beta was asked of the founder through the Solution Designer.

### Repository finalization

Ticket branch pushed at `912763fb8c`; merged `--no-ff` from
`finalize/autobyteus-840-windows-follow-ups` as `f46baa9511` and pushed to
`personal` (tree equal to the ticket branch's). Secret Gate passed before both
pushes. The ticket folder stays in `tickets/in-progress/` (parts 2 to 5).

### Checks before tagging, on `f46baa9511`

| Check | Result |
| --- | --- |
| Licensing, artifact hygiene | Passed |
| Secret Gate `v1.5.17-beta.2..HEAD` | Passed (37 commits) |
| Desktop signing readiness | Passed (witness v1.5.17-beta.2, run 49235763400) |
| Extensions catalog | Passed: keys equal, release `catalog` complete, lists `voice-input` |
| Applications listing | Passed: keys equal, built node prints `status: verified`, 2 entries |
| Release smoke | **Only Codex failed** (3 of 3, usage limit until 2026-12-19); Claude 3/3, Grok 3/3, Antigravity 2/2, AutoByteus 2/2 passed |

[Smoke summary](evidence/DEL-01-release-smoke-f46baa9511.txt).

**Release: held before tagging** until the founder waives Codex for this beta.
Nothing is tagged.
