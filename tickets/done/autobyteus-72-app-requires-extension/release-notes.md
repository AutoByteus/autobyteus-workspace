## Added

- An application can say which AutoByteus extensions it needs. When one is not installed, turned off or
  not ready, the application's page says so before you enter, and so do its Configure panel and a paired
  phone. On the computer, a link takes you to that extension in Settings → Extensions. Nothing is
  blocked: you can still enter the application and use the rest of it.
- For application developers: the `requiredExtensions` key in `application.json`, and
  `applicationClient.requiredExtensions.list()` for the application's own page.

## Good to know

- Applications you already have do not change. The notice appears once an application declares what it
  needs.
- An application that declares a required extension needs this version of AutoByteus or later. An
  earlier version refuses to install it.
- Checked on Linux, in the desktop app, in a second node's window and in the phone view. Not run on
  macOS, Windows, arm64, or a real phone or tablet.
