# Architecture Design Complete — small-reds-725, Round B (Project Task autobyteus-725)

- From: Solution Designer, 2026-12-03 · To: `/implementation_engineer` (direct route: `Medium` / `Low`)
- Worktree: `/Users/normy/autobyteus_org/autobyteus-worktrees/small-reds-725-round-b` · Branch: `codex/small-reds-725-round-b` · Base: `origin/personal` @ `bade199959` · Target: `origin/personal`
- Ticket folder: `tickets/in-progress/small-reds-725-round-b/` — requirements (Approved), investigation notes, design spec, revision record; sources in `evidence/source/`

## Round B

- **B1 (722):** `claude-self-started-turn-lifecycle.e2e.test.ts` reads `SEGMENT_CONTENT_BATCH` as its items (`agentStreamFramesOf`); fix every other same-cause `SEGMENT_CONTENT` reader in the tests (list them); live green with Claude at load ≤ 40. Grok order (695 FU-002): only if Grok usage is available now, a few runs with the input queue recorded; else "not run: Grok usage".
- **B2 (724):** the release-script tests resolve their own temp folders (27 cases in `desktop-trust-provision.test.mjs`, 2 subtests in `test_desktop_release_clean_image_step.py` L141); answer whether beta.8's pre-tag checks ran them and with which `TMPDIR` (RELEASE.md, the release helper, the workflows, the beta.8 record); `launcher-access-code-smoke.ps1:112`: the cause (several adapters returned) and a deterministic fix, proven on the Windows runner by the sanctioned way (a branch run if allowed without pushing to `personal`, else the push-triggered run after merge).
- **B3 (723):** check the Gemini/Vertex model list read-only with the vault; if `gemini-3.8-flash` is gone, one shared constant with one env override for the three native suites. The three web AGY probes: 706's model and preflight through ONE shared default both packages read (e.g. `test-support/agy-live-model.mjs`), no second copy of the string.

## Rules

No product source; no rule file (the `TMPDIR` command wording goes to `evidence/proposals/` only). A product defect: stop and report to me. New base reds: one list. The vault: never changed; the OpenAI key and GitHub token are expired (say what could not run and what the founder must renew). Live at load ≤ 40, one at a time, no wait loops, `env -i`. One committed tree, one result, background tasks stopped before routing.

## Route

- 2026-12-03: Round B `Architecture Design Complete` → `/implementation_engineer`.

## Revision SR-002 (2026-12-03): B2c out

- B2c's cause is in the product launcher (`Commands.ps1:117-140`), confirmed: B2c leaves Round B and becomes product follow-up FU-001 (in this round's one list). The smoke file stays unchanged; no product change here.
- Continue Round B: B1 (typecheck, live lifecycle run with Claude at load ≤ 40, Grok only if usage is available), B2a and B2b (done), B3; then one committed tree and your result.
