## Improvements

- After you install a newer version of an application, its agents work with the new instructions. A continued conversation keeps its history, and you no longer have to restart AutoByteus.
- After you edit an agent team, new and continued runs use the new team instructions, also without a restart.
- An application's existing team conversations follow the new version's members and handoff rules: new members can be reached, removed members leave, and the others are told.
- A team member that is removed or replaced while it works finishes its turn, and its result still reaches the application.

## Changes

- Installing over a running application (Update, Reinstall, Reload or Replace) now stops the application and its agents first. It starts again when you open it. The Replace question says so.
- If you build an application with Studio mode, each rebuild now stops the running application. Open it again to see the new build.

## Known limitation

- A continued conversation on Grok Build or Antigravity keeps the instructions it began with. New conversations use the new ones.
