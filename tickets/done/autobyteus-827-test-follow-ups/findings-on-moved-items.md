# What this ticket had found on the items that moved out (2026-12-29)

Read on origin/personal `1b88350f44`. "Run" means a check was run; everything else is from reading code or a log, and still needs a run.

| Item | Finding | Established by |
| --- | --- | --- |
| 822 server typecheck on a fresh checkout | Already fixed: right after `pnpm install`, with nothing built, `pnpm -C autobyteus-server-ts typecheck` exits 0 (0 production errors, 712 test errors, the baseline). `tsconfig.tests.json` maps the frontend SDK to its source since `51ed07d940` | Run: `evidence/INV-822-server-typecheck-fresh-install.log` |
| M, devkit Ctrl-C test | CI run 52347438477: the stand-in process ended by SIGINT (`code: null, signal: 'SIGINT'`). `tests/helpers/engine-host-parent.mjs` prints `READY` before `waitForDevelopmentShutdown` installs the SIGINT handler, and the test sends SIGINT on `READY`. `src/commands/start.ts:61-66` has the same order. Fix: install the wait first, then print. No harm to a user: in a terminal the engine gets the same SIGINT and closes itself | Read (CI log and code) |
| H, MRP-07 (`agent-runtimes-now-probe.mjs:519`) | Probe outdated: `accounts.json` stores reported account e-mails by design (`docs/modules/agent_runtimes.md:117`, 0600). ARP-10 in `agent-runtimes-settings-probe.mjs:728` already excuses exactly this file for e-mails only; the same exception fits, still refusing keys and tokens | Read |
| H, S-001 (`person-avatar-probe.mjs:404,422`) | Probe: `nav li > button` also matches the hidden narrow breadcrumb button 779 added, so `menu[1]` is no longer Profile. Scope the selector | Read |
| H, INT-011 (`integrations-page-probe.mjs:343`) | Probe: "Web Search Configuration" no longer exists; 779 (`deafd36340`) moved web search to the Key Vault | Read |
| H, WEB-627-01 and MRD-04 | Cause unknown | Read |
| D, two setting descriptions | Still missing in en and zh-CN: `AUTOBYTEUS_MODEL_ROUTING_TIME_LIMIT_MINUTES`, `OWNER_RUN_NETWORK_VISIBLE` | Read |
| E, endpoint discovery | Still broken: the fake response at line 125 has no `text()` | Read |
| F, Team context-file cases | Probably fixed by 204 (`2d7d8a4293`) | Read |
| B, NAS-80 | Probably fixed (`voice-input-routes.test.ts:132`) | Read |
| N and `test-results/` | Confirmed: after a build the four SDK `dist/` folders are untracked; `.gitignore` has none of them, nor `.tmp-tests/`, nor `autobyteus-web/test-results/` | Run (`git status` after the build) |
| 936, MSP-106/107 | `helpers/history-entries.mjs` still returns no `ts`; the time is in the frame's `payload.occurred_at` | Read |
| DCM-729 | The test reads what a program being ended still logged (lines 837, 845) | Read, and the attached evidence |
| 833, 842 | Still open: `test:e2e:team-task-conversation` and `generate:icons` point at missing files; nothing runs the `*.node-test.mjs` files or `docker/wsl/tests/*.test.mjs` | Read |
