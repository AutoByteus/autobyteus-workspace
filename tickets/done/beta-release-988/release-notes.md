## What you need to do

- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.

## What's New
- Added account switching for your agents: give an agent the tool **switch_agent_runtime_account** together with **list_available_agent_runtimes**, and it can tell you what every account of a runtime has left and when it resets, and switch accounts when you ask or agree. It works like the Switch button: agents that were working or had stopped at the usage limit continue on the new account.
- An agent that switches its own account finishes its answer first, for up to a minute, and then goes on with the new account.
- Such an agent sees each account's email address, so that you can name your accounts to it. The addresses stay in that conversation's history on your computer and reach the model that agent uses.

## Improvements

- AutoByteus no longer carries the data upgrades for versions before 1.5.14. **Settings → Migrations** lists only the ones that still apply.

## Known gap

- Codex was not checked with a real account for this beta.
