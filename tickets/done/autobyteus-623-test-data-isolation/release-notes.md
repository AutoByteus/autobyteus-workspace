## Tests, probes and isolated launches can no longer touch your live AutoByteus data; a server's data folder decides where its data lives

(For the release that includes this change. User-facing. No release is made with this ticket. Docker users get a "What you need to do" section.)

## What you need to do

- **Docker nodes: update the launcher; each node is recreated once.** Run `autobyteus-docker install`. The first time the new launcher starts a node (for example `autobyteus-docker upgrade --all`), it recreates that node once to give it the label that says which launcher state folder it belongs to. Names, volumes, ports and workspaces stay as they are.
- **If you ever pointed a server's database somewhere else** with `DATABASE_URL` (in the environment or in the data folder's `.env`): that setting is no longer read. The server opens `<data folder>/db/production.db` (`development.db` or `test.db` when `APP_ENV` says so). Move or link your database file there before you update. The desktop app and the Docker launcher never set it, so most installs are not affected.

## What's New

- **A server's data folder is the one source of its database, memory and logs.** `DATABASE_URL`, `DB_TYPE`, `AUTOBYTEUS_MEMORY_DIR`, `AUTOBYTEUS_LOG_DIR` and `AUTOBYTEUS_DATA_DIR` are no longer inputs. The server derives `<data folder>/db/<name>.db`, `<data folder>/memory` and `<data folder>/logs` itself, so a stray variable in a shell, a test or an agent's tool can no longer send a server to another database.
- **The desktop app and the Docker image clean up after themselves.** The first start removes the retired `DATABASE_URL`, `DB_TYPE` and `AUTOBYTEUS_LOG_DIR` lines from the data folder's `.env`. The database files and their contents are unchanged.
- **The Docker launcher manages only its own nodes.** `upgrade --all`, `stop --all`, `destroy`, `reset`, `storage` and the other all-node commands act only on the nodes of the launcher state folder you run them from. A second state folder (a scratch `HOME`, or `AUTOBYTEUS_DOCKER_STATE_DIR`) never acts on your nodes; its own new nodes are named `autobyteus-server-<state id>-<n>`.
- **The launcher no longer passes `DB_TYPE` to a node.** The published server images already default to SQLite, so nothing changes for a node.

## Good to know

- Nothing in the app's screens changes.
- Going back to an older version: an older server derives the same default database file (`production.db`) and does not need the removed lines.
