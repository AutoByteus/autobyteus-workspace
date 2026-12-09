## What's New

- **Computers in apps:** an app whose agents use computers can now show you their screens inside the app. Watch, or switch to Control and use the computer yourself, for example to sign in to a website. The app is told when a computer is ready or gone, and can remove it. Needs a Mac with Docker Desktop.

## Improvements

- Stopping or removing an app, or deleting one of its runs from the app, now also removes the computers those agents created.
- An app sees only the computers its own agents created, never yours or another app's.
- All agents and apps share the limit of four computers and four screens at a time. What you sign in to inside a computer is gone when that computer is removed.
- For app developers: computers need an Application SDK newer than 0.1.3. An app run on its own, outside AutoByteus, has no computers.
