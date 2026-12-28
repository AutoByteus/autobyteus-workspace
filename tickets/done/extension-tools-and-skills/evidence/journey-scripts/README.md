# Rerun scripts for the upgrade and desktop journeys (UPG-01 to UPG-04, DESK-01, DESK-02, FRESH-01)

They ran from a scratch folder that is removed. They carry no secret: `env.mjs` makes the test node's owner
credential on first use.

Layout they expect (`env.mjs` in `journey/`, its parent is the scratch folder):

- `journey/in/`: `model.mjs`, `static.mjs`, `forward.mjs`, and `catalog.pub.pem` (written by `catalog.mjs`)
- `journey/catalog/`: written by `node catalog.mjs <clean clone of autobyteus-extensions, packed> <journey>`
- `journey/agents-old`, `agents-new`, `agents-live`: the agents repository at `48ab026` and `da1411d`
- `released/pkg`: the published beta.10 server package, unpacked; `newserver/`: the `server-package` build target
- images: `Dockerfile.journey` (on the extensions repository's `tests/desktop-control-live` image) as
  `ets-api-e2e:run`; `Dockerfile.release-build` as `ets-api-e2e:build` (`container-build.sh` runs in it)
- the web client: `BACKEND_NODE_BASE_URL=http://127.0.0.1:8650 pnpm dev --host 127.0.0.1 --port 3650` in
  `autobyteus-web` (`CHOKIDAR_USEPOLLING=true` when inotify instances run out)

Order: `old.mjs` (answer the prompt) → `old-run.mjs` → `upgrade.mjs` → `upg02.mjs` → `upg03.mjs` → `desk01a` to
`desk01d` → `upg03c.mjs`; `desk02a.mjs` → `desk02b.mjs` and `upg04.mjs` each in a fresh container.

`upg03.mjs` is in the form that ran after the card had already been updated (it reads the `UPD-1` results of the
first attempt). `desk01b.mjs` stops at "Forget permission" while the desktop is held; `desk01c.mjs` waits for the
idle release first.
