# Investigation Notes: autobyteus-923

- Revision: SR-001. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/claude-email-unknown-923`, branch `codex/claude-email-unknown-923`, base `origin/personal` @ `0b243f0d3e`; finalization target `personal`, then a beta release (DEC-001)
- Authorities read: SKILL.md, reality-check.md and the changes to design-principles.md, 2026-12-23; the other gate files, `DESIGN.md` and `TESTING.md` in this conversation on 2026-12-22

| ID | Source | Finding |
| --- | --- | --- |
| E-01 | The Task's screenshot (not copied here: public repository) | Claude: signed in, "Email unknown"; the three others show an email |
| E-02 | Run: the app's accounts file, values masked | The three others have an identity; there is no entry for Claude, so no reading ever reported one. The Task's lead (an identity dropped after a sign-in) would have left an entry: not the cause |
| E-03 | Run: `claude auth status --json` (2.1.354), values masked | Claude reports email and organization for his sign-in |
| E-04 | Run: names only, no values | The running node's child processes (`codex` and others) inherit `ANTHROPIC_API_KEY`; its Claude agents don't. The server doesn't get it at its start, so it comes from the settings the server loads afterwards (`app-config.ts`, `loadEnvironmentInternal`). Settings files and keys were not opened |
| E-05 | Run: `evidence/claude-status-with-inherited-key.{mjs,txt}`; the installed app's own reading with a made-up key | With a key: `loggedIn: true`, `authMethod: api_key`, no email. Through the agents' environment: the email |
| E-06 | `S/runtime-management/claude/client/claude-sdk-client.ts:332`, `claude-sdk-spawn-environment.ts` | Agents, usage and model lists start Claude with `buildClaudeSignInSpawnEnvironment(account.build(process.env))`, which drops the API keys |
| E-07 | `S/runtime-management/agent-runtimes/strategies/claude-agent-runtime-strategy.ts:75` | The check uses `account.build(process.env)` alone; for the user's own account that is the environment as it is. On a relayed node the check is not reached |
| E-08 | The strategies of Codex, Grok, Antigravity | Codex reads through its app-server, which drops keys; Grok and Antigravity give check and agents the same environment. No gap |
| E-09 | `runtime-accounts.ts` `recordIdentity` | A first identity without a sign-in before it makes no run outdated: no agent is stopped |

`S/` is `autobyteus-server-ts/src/`. Not checked: the desktop page itself (it reads the same list); the node's list through its API (it needs a credential).
