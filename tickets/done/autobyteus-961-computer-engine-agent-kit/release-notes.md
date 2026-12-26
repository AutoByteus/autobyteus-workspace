# Release notes

## What you need to do

- Update the **Computer Engine** under Settings → Extensions.
- Then tick **Computer Engine** under Extensions on each agent that uses computers. Until then those agents have no computer tools.

## What's New

- The Computer Engine itself now gives agents the computer tools and a skill that teaches them: one tick on an agent gives both, as with Desktop Control. Your computers, their files and their logins stay.

## For application authors

- An application's agent gets the computer tools by naming `computer-engine` in `extensionIds`. An agent that still names `create_computer` or another computer tool in `toolNames` no longer starts.

## Good to know

- The Computer Engine update has not been checked on Linux yet.
