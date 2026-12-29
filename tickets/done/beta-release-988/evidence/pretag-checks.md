# Pre-tag checks for v1.5.22-beta.1 (2026-12-27)

Run in the release worktree on `b1339d12ed` (= `origin/personal`), after `pnpm install --frozen-lockfile`,
`prebuild` and `build` of the server. **Result: the release smoke check failed, on the Codex rows only.** No
tag at that point; the user then waived those rows and the beta was tagged (see the report).

| Check | Result |
| --- | --- |
| Desktop signing readiness (`check-release-trust.mjs`) | PASS, exit 0; witness `v1.5.21`, signing code `2be8978256` |
| `scripts/check_licensing.py` | PASS |
| `scripts/check_repository_artifact_hygiene.py` | PASS |
| `scripts/check_secrets.sh v1.5.21..HEAD` (57 commits) | PASS |
| Grok plan headroom, before and after | PASS (at most 80% used, no partial failure); on-demand use did not increase |
| Release smoke check (`scripts/release_smoke.py`, 12:06 to 12:15) | **FAIL, exit 1**: the 3 Codex rows; the other 12 rows passed |
| Separate signed-in Grok 2.x check (2.0.25) | PASS: exit 0, 1 test passed, instruction marker present, one successful `list_available_agents`, turn completed, tokens equal Grok's total |
| Extensions catalog | PASS: key in the code equals the repository's; `extensions-catalog.json` and `.sig` published; `voice-input` listed |
| Applications listing | PASS: key equals the published one; both assets present; a built server: `status: verified`, 2 entries |

## Release smoke summary as printed

The three Codex reasons are shortened here (turn identifiers removed).

```text
Release smoke check
runtime     scenario                                      result
claude      new run + restore, linked workspace           PASS
claude      brand-new team member                         PASS
claude      different same-named skill                    PASS
codex       new run + restore, linked workspace           FAIL
codex       brand-new team member                         FAIL
codex       different same-named skill                    FAIL
grok        new run + restore, linked workspace (2.0.25)  PASS
grok        brand-new team member (2.0.25)                PASS
grok        different same-named skill (2.0.25)           PASS
Grok 1.x    real CLI + local model, tool call (1.0.116)   PASS
Grok 2.x    real CLI + local model, tool call (2.0.25)    PASS
antigravity brand-new run, linked workspace               PASS
antigravity brand-new team member, linked workspace       PASS
autobyteus  brand-new run, linked workspace               PASS
autobyteus  brand-new team member, linked workspace       PASS

reason (each Codex row): turn errors: RUNTIME_ERROR "You've hit your usage limit. Visit
https://chatgpt.com/settings/usage to purchase more credits or try again at Jan 2nd, 2027 11:33 PM."

commit    b1339d12ede6bb426a2190fcbb35533f8b3d5e91
models    {"claude": "haiku", "codex": "gpt-5.6-luna", "grok": "grok-4.7"}
duration  live 87s, antigravity 19s, autobyteus 8s, grok-versions 421s
result    FAIL
```
