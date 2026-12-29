## What you need to do
- **Update AutoByteus on your computer and on every node together.** Until both have this version, a window cannot read that node's applications.
- **Updating from a version before 1.5.14?** Open AutoByteus once with 1.5.21, then update.
- **If you use AutoByteus on your phone:** update AutoByteus on the computer or Docker node your phone is paired with. The phone app itself needs no update for this.
- **If you build applications:** Application SDK 0.10.0 is published. `translations` in `application.json` needs it and AutoByteus 1.5.22-beta.6 or later. The type `ApplicationLaunchIssueCause` and the `cause` field on a launch issue are removed, so code that uses them no longer compiles.

## What's New
- Pictures an agent puts in its answer by file path now show on your phone, in a browser window and in a desktop window connected to another node. Before, they showed as a broken picture.
- Several pictures in one answer appear one after another, so the first one is there sooner on a slow connection.
- Pictures arriving do not move what you are reading. At the latest message the chat stays at the latest message.

## Known gaps
- Pictures of a run that another node runs still show only the icon and the name.
- A picture named by a path relative to the run's folder, or written as an HTML image, still does not show.
- Pictures in the Messages view still do not show.
- A conversation picture cannot be opened larger on the phone.
- Not tried on a physical iPhone or Android phone.
