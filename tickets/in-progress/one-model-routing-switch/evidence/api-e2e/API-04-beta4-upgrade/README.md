# API-04 W8 on data a released build wrote (v1.5.15-beta.4 → this build)

- Commit: e788e74172. Date 2026-12-01. Environment ENV-3: the installed /Applications/AutoByteus.app 1.5.15-beta.4 as an isolated
  instance (`pnpm --silent isolated-app start --app /Applications/AutoByteus.app --data-root /private/tmp/api675/b4-root`),
  then this worktree's `autobyteus-server-ts/dist/app.js` on the same `server-data`.
- Step 1 (`API-04-beta4-ui-seed.mjs.txt`, result `b4-ui-seed.json`, screenshot `API-04a-beta4-page-after.png`): in the
  release's own window, Settings → Model Routing showed two switches; the usage-limit switch was turned off and Model Routing
  on. Its `.env` then held `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED=false` and `AUTOBYTEUS_MODEL_ROUTING_ENABLED=true`
  (`beta4-env-after-seed.txt`). (beta.4's GraphQL refuses calls without its owner credential, so the UI was used.)
- Step 2 (`API-04-upgrade.mjs.txt`, run under `env -i PATH HOME=<temp> TMPDIR USER`; result `upgrade.json`, server log
  `upgrade-server.log`): this build started on that data. Look for: `statusOnStart` has `enabled: true` and no
  `usageLimitSwitchEnabled`; `settingsOnStart` lists `AUTOBYTEUS_USAGE_LIMIT_SWITCH_ENABLED` with value "false",
  description "Custom user-defined setting", `isDeletable: true`; `oldMutationRefused` "Cannot query field
  \"setUsageLimitSwitchEnabled\""; after `deleteServerSetting` the key is gone from the list and from `.env`, and Model
  Routing stays on. `upgrade-server.log`: Datasource `file:/private/tmp/api675/b4-root/server-data/db/production.db`.
- Migration records (`migrations-before.txt` / `migrations-after.txt`): Prisma 27 → 27; app-data 72 → 73. The added record
  is autobyteus-677's message-sender migration from the base: `git diff --name-only 1131b41003 HEAD --
  autobyteus-server-ts/src/app-data-migrations` is empty (this ticket adds none).
- Incident during this case (see the execution report, Temporary Methods And Cleanup): the first start of step 2 ran with
  the caller shell's environment minus `AUTOBYTEUS_*`, so it inherited the shell's `DATABASE_URL` (the real node's
  database). Prisma `migrate deploy` failed at its first step with "database is locked" and the server exited; nothing
  was applied (both builds have the same 27 Prisma migrations, so there was nothing to apply). The script now builds the
  child environment from an allowlist and runs under `env -i`; the log here is from the corrected run.
