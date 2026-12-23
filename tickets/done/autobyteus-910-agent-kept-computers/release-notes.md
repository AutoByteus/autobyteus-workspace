# Release notes

## New

- An agent can create a computer with a name that stays. Ask it for "a marketing computer", and later ask any of your
  agents, in any conversation, to use it. It appears in your list of computers with its files and sign-ins, and only you
  delete it.
- An agent can now stop one of your computers when it has finished, and start it again later. Files, sign-ins and
  settings stay. To give an agent this, add the `stop_computer` tool to it.

## Improvements

- Up to 8 computers can now stay (it was 4). 4 can run at the same time, as before.
- Stopping one of your computers now closes its browser first, so a sign-in you made just before is not lost. This
  applies when you stop it, when an agent does, and when it stops after 30 minutes without use.
- On a phone, the text in the Settings menu now follows your App font size.

## Good to know

- An agent cannot stop a computer while a command is running in it or while it is starting. Your own Stop always works.
- A computer that an agent creates is a plain one. For a computer with AutoByteus inside, make it yourself in Settings.
- A sign-in made in the last half minute before you quit AutoByteus, or restart, turn off or update the Computer Engine,
  can still be lost.
- Browser tabs that were open do not come back after a computer is stopped and started.
