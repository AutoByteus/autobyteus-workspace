## What you need to do

- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
- **To use Agent Builder, install or update the AutoByteus agent package.** Without it, the page says so and takes you
  to Settings > Agent Packages with the address filled in. If you installed it before, update it there.

## What's new

- **Agent Builder.** A new page in the main menu where you create an agent or team, or have one you already have tested
  and improved, by talking to a builder. Say what you need, or drag an agent or team into the field and send it: the
  builder tries it in real test runs, writes a better version where it finds a reason, compares old and new, and asks
  before it keeps the new one. Several pieces of work can run at the same time. They are listed under Agent Builder, not
  under Workspaces.

## Improvements

- **Agent tests keep out of each other's way.** A tested agent now works as if it were alone on the computer: it sees
  only the programs of its own temporary copy of AutoByteus, and it can't read or change the visible folders of your home
  folder, your workspaces, your AutoByteus data or another test copy. Sign-ins, tools and network are still your
  computer's. This is not protection against a hostile agent.
- The agent that starts a test gets a work folder inside the copy for the project the tested agent works on.

## Known limits

- The answer names the report of a test. The outputs of the single test runs are kept as archives in the conversation's
  folder, which the app can't open yet.
- On Linux and in the Windows app, a test that works on project files can fail, because the builder's package is not yet
  adjusted to this separation.
- A computer that can't make this separation starts the test copy without it and says so; run one test at a time there.
  This includes a Docker node on a Linux computer with AppArmor, such as Ubuntu or Debian.
- On a Mac, a program that a tested agent left running in the background keeps running after the test copy is removed.
- Agent Builder has not been tried on Windows yet.
- The phone app has no Agent Builder page; it lists these conversations with your other runs.
- An older version of AutoByteus on the same data shows these conversations in Workspaces.
