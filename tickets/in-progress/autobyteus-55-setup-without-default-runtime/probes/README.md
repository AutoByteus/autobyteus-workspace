# autobyteus-55 API/E2E probes (temporary executable probes, kept for reproduction)

Real-node journeys: each starts its own built node (`autobyteus-server-ts/dist/app.js`), Nuxt dev server and headless
Chromium, with its own `HOME`, `CODEX_HOME` and data root, and removes them. Build first
(`pnpm -C autobyteus-server-ts test:integration:prepare`), then from this folder:

    env -i PATH="$PATH" HOME=/root TMPDIR=/tmp LANG=C.UTF-8 node <script> <new output folder> [step]

`harness.mjs` holds the worktree path and uses the host's `codex` and `claude` (the signed-in states link, never read, the
host account). The three failing cases:

| Finding | Command |
| --- | --- |
| F1 (API-11) | `journey-codex-signin.mjs <out> signin` (control: `settings-control`) |
| F2 (API-12) | `journey-codex-signin.mjs <out> fresh`, and `checks-off` |
| F3 (API-16) | `journey-stale-controls.mjs <out>` |

`harness.mjs` creates its scratch worlds under `/root/.autobyteus-e2e/a55/` (create it if it is gone).
