# Release Notes

## New Features

- **CSV export on the Reports page.** You can now export report data as a CSV file.
- **Dark mode.** A new toggle in Settings lets you switch the app to dark mode.

## Changes

- **"Workspace" is now "Project."** The main navigation uses the term "Project" in place of "Workspace."
- **Larger default search results page.** Search now shows 50 results per page by default, up from 20.

## Bug Fixes

- **Large file uploads no longer crash.** Uploading files larger than 2GB no longer causes a crash.
- **Login button works in Safari.** The login button now responds to clicks in Safari.

## Internal Improvements

- Refactored the authentication module to use async/await internally.
- Migrated internal logging from Winston to Pino.
- Removed unused CSS classes from the admin panel.
- Updated the CI pipeline to cache `node_modules`, which speeds up builds.
- Added unit tests for the billing calculation code.
- Updated the `lodash` dependency from 4.17.20 to 4.17.21.
