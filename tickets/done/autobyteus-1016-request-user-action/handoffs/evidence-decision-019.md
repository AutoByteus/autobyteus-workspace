# Evidence decision DEC-019: the final test with real models

- Package: `autobyteus-1016-request-user-action`; solution revision SR-017; Large, High risk
- Result: `Evidence Decision`, for `/api_e2e_engineer`
- Decided by: the user, 2026-12-30, asked whether the tester may use his Codex, Claude and Gemini sign-ins on this Mac for this test:
  "Yeah, of course the tester will use my signed ones", "Signed in runtime, You should ask the tester to write it in its memory."
- Criteria: AC-012, and the parts of AC-001, AC-002, AC-003 and AC-010 that need a real model (API-03, API-10)
- Workspace: `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-1016-request-user-action`, branch `codex/autobyteus-1016-request-user-action`,
  target `origin/personal`, not pushed

## What to run

`autobyteus-server-ts/tests/e2e/user-action-requests/request-user-action-live.e2e.test.ts`, once per runtime: 30 short chats, then ask, restart, answer. In all 90 chats and three
longer checks. Pass: each runtime asks in at least 9 of 10 cases where it should, and AC-012 holds as written.

**When:** in your next round, on the build with the fix of CR-005, after its source review. Not while implementation is changing the worktree.

## How, by `TESTING.md` ("Test-only runtime CLI settings")

| Runtime | Sign-in |
| --- | --- |
| Codex | A temporary `CODEX_HOME` with its own `config.toml` and a symlink to his `auth.json`; `gpt-6.1-terra`, effort `medium` |
| Gemini (Antigravity) | A throwaway `HOME` with a copy of `antigravity-oauth-token` only; delete the copy afterwards |
| Claude | The sign-in needs the real `HOME`, `USER` and `LOGNAME`. No setting is changed |

- The test file as it stands takes a provider key for Claude, and its head comment forbids a personal login. Give it a signed-in way that has to be chosen explicitly, and correct the
  comment. It is your file; the prompts and the count stay as they are.
- The server's own data stays in a throwaway folder for all three. Never use the running AutoByteus or `~/.autobyteus` data.
- `env -i` with an allowlist. Never print, log or commit a token, and never edit `~/.codex`, `~/.claude` or `~/.gemini`.
- One runtime at a time. When a plan limit is reached, stop and report it; do not go on with another account or a key.
- Say in the report which chats stay in his own histories (Claude's will).

## For your memory

He asks you to write it down, so that he is not asked again: for tests with real models, the tester uses the runtimes he is signed in to on this Mac.
What stays as it was: `TESTING.md` says how (above), a real-model run only where the change needs that proof, tokens never shown, his settings never changed. He was asked about Codex,
Claude and Antigravity.
