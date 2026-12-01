## What you need to do
- If you build your own applications: an application's page now runs in a sandbox, so `localStorage`, `sessionStorage`, IndexedDB and cookies are no longer available to it. Keep state in the application's backend and read it through the SDK. Applications that already keep their state in their backend, such as Brief Studio and Socratic Math Teacher, need no change and do not need to be rebuilt.

## What's New
- Application pages are now isolated from the node they are installed on. A page can reach only its own application's backend, notifications and agent communication; it can no longer call the node's own APIs (settings, provider keys, runs, files) or another application's backend, even though the desktop attaches your owner credential to the page's requests.

## Improvements
- The page address an application is served from now changes each time the node restarts, and is not shown in the desktop's logs.
- The author guide describes what an application page can and cannot do.
