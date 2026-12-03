prerelease=true draft=false assets=27
## What you need to do

- **Docker nodes: no action needed.** The existing launcher works with this server, and the in-app node update updates each node's server. Optional: run `autobyteus-docker install` to get the new launcher. Each node is then recreated once at its next `autobyteus-docker upgrade --all` (or `access-code`), to add an ownership label; its name, data volumes, ports and workspaces stay the same.
- **If you ever pointed a server's database, logs or memory somewhere else** with `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_LOG_DIR` or `AUTOBYTEUS_MEMORY_DIR` (in the environment or in the data folder's `.env`): these are no longer read. The server opens `<data folder>/db/production.db` (`development.db` or `test.db` when `APP_ENV` says so) and uses `<data folder>/logs` and `<data folder>/memory`. Move or link your files there before you update. The desktop app and the Docker launcher never set a database location, so most installs are not affected.
- **If you build your own applications:** an application's page now runs in a sandbox, so `localStorage`, `sessionStorage`, IndexedDB and cookies are no longer available to it. Keep state in the application's backend and read it through the SDK. Applications that already keep their state in their backend, such as Brief Studio and Socratic Math Teacher, need no change and do not need to be rebuilt.
- **Nothing to fix, for your information:** removing a setting now puts your `.env` file back exactly as it was; the clean-up of an old setting in v1.5.15-beta.7 may have left one extra line ending at the end of the file.

## Known problems in this beta

- With Antigravity CLI (`agy`) 1.5.22, continuing a run whose Antigravity conversation is gone fails with a generic error instead of continuing on a fresh session.
- A message sent right after the notice "Claude started a turn on its own." can fail with "Provider input result conflicted with the canonical turn identity".

**Full Changelog**: https://github.com/AutoByteus/autobyteus-workspace/compare/v1.5.15-beta.7...v1.5.15-beta.8

