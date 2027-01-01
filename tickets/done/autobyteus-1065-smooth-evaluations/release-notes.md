## Improvements

- Testing agents in a temporary second server takes less handwork: the start now also hands its result over as a file, and says the app version and the package folders in use.
- Agent Orgs can be tested the same way: a package that holds only Agent Orgs can be used for a test, and the test lists its Orgs.
- The Agent Package Creator's evaluation skill uses this to run a whole test with one command. To get the new skill, update that package under Settings > Agent Packages.

## Fixes

- A package that holds only Agent Orgs can now be imported. The package list in Settings does not count Agent Orgs yet, so such a package shows zeros there.
- On Grok, a command that runs without asking for approval is now in the run's records and the Work Journal from the moment it starts, not only once it prints or ends.
