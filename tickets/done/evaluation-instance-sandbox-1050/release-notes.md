## Improvements

- **Several agent tests can run at the same time.** When an agent tests another agent in a temporary copy of AutoByteus,
  the tested agent now works as if it were alone on the computer: it sees only that copy's programs, and it can't read or
  change the visible folders of your home folder, your workspaces, your AutoByteus data or another test copy. Sign-ins,
  tools and network are still your computer's. This keeps tests out of each other's way; it is not protection against a
  hostile agent.
- The agent that starts a test now gets a work folder inside the copy for the project the tested agent works on.

## Known limits

- A computer that can't make this separation starts the test copy without it and says so; run one test at a time there.
  This includes a Docker node on a Linux computer with AppArmor, such as Ubuntu or Debian.
- On a Mac, a program that a tested agent left running in the background keeps running after the test copy is removed.
