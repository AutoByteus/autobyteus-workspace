## What you need to do
- If you build your own applications: an application's page now runs in a sandbox, so `localStorage`, `sessionStorage`, IndexedDB and cookies are no longer available to it. Keep state in the application's backend and read it through the SDK. Applications that already keep their state in their backend, such as Brief Studio and Socratic Math Teacher, need no change and do not need to be rebuilt.
- If you use the application devkit's new `autobyteus-app config` command (below): it runs in the AutoByteus you already have installed, and it needs the AutoByteus that ships this release or a newer one. With an older AutoByteus it stops before it asks for anything and tells you to update.

## What's New
- Application pages are now isolated from the node they are installed on. A page can reach only its own application's backend, notifications and agent communication; it can no longer call the node's own APIs (settings, provider keys, runs, files) or another application's backend, even though the desktop attaches your owner credential to the page's requests.
- A standalone application can now be configured from the command line, because it has no setup page: `autobyteus-app config list`, `set <key> <value>`, `set-secret <key>` and `clear <key>`. Values are checked against what the application declares, exactly as in Studio, and a refused value prints one line per field and changes nothing. A secret is typed at a hidden prompt or piped in, never given as an argument, and is stored only in the data folder's secret vault and never printed. A running application host picks up the change on its next read, without a restart.

## Improvements
- The page address an application is served from now changes each time the node restarts, and is not shown in the desktop's logs.
- The author guide describes what an application page can and cannot do, and how to configure a standalone application.
- The setup page and the in-app Configure panel now say what the application actually asks for, in English and Chinese: an application with only settings reads "App setup" and "Before you start" (not "Launch setup"), and the application card and the entry check say the same. Applications that only choose agents, teams or models read as before.
- When a running application and `autobyteus-app config` write to the same application storage at the same moment, the second one now waits up to 5 seconds instead of failing as busy. This needs Node.js 22.16 or newer where the engine is a built server folder; an installed AutoByteus brings its own.

## Fixes
- When an application is removed from its package, by a package update or reload that leaves it out or by deleting its folder, the secrets saved for it are now removed from the secret vault as well. An application whose manifest is present but invalid keeps its secrets, which show as set again once the manifest is fixed. A change that fails and is rolled back removes nothing.
