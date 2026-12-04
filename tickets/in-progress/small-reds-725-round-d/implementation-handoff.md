# Implementation handoff: autobyteus-725 Round D (D6)

Author: implementation engineer, 2026-12-04. Branch `codex/small-reds-725-round-d`, base `origin/personal` @
`130b3056fa`. Classification: `Small` / `Low`, direct route, test code only. **No product source change.**

## D6: the application stream's Team fake follows 688's observer shape

- `autobyteus-server-ts/tests/unit/application-agent-streaming/application-agent-runtime-source.test.ts`:
  - The Team run fake's listener now receives the event itself. The `{ changeSequence, event }` envelope is gone, at the
    listener's type (L9) and at both calls (L24, L40).
  - This follows `809acffadb` (688): `RootTeamRun.subscribeToEvents` observes every event, each delivered as itself.
- **No `origin` added.** The code under test (`application-agent-stream-runtime-source.ts:39-49`) reads only
  `eventSourceType` and `execution`, and the mapper's expected output is `{ type: "TURN_STARTED" }`.
- **Red on base, green with the fix:**
  - Base, with the fix stashed: 1 failed / 1 passed, "expected [] to have a length of 1 but got +0" at L57
    (`evidence/IMP-D-02-base-red.log`).
  - With the fix: the whole `tests/unit/application-agent-streaming` folder passes, **3 files, 25 tests**
    (`evidence/IMP-D-01-application-agent-streaming-folder.log`).

## The grep for other same-cause fakes: none

Scope: every test file that mentions `subscribeToEvents`, in `autobyteus-server-ts/tests/**` (unit, integration and
e2e, gated files included) and in `autobyteus-web` (excluding `node_modules`), in `.ts`, `.mjs` and `.js`.

- Files with both `subscribeToEvents` and `changeSequence`: only this file.
- I also searched those files for the envelope written any other way (`({ event })`, `listener({ event…`, `{ event: `,
  `RootEventListener`). Nothing else is same-cause. The other hits:
  - AGY stream messages (`{ event: "result" … }`, `{ event: "step_update" … }`) in `agent-run-input-row-order-runtimes`
    and `agent-run-background-task-status`;
  - fakes that already send the event itself (`team-remote-delegation`, `usage-limit-detector`, `agent-run-follower`).
- Other red: none in the folder.

## Not done, and why

- The server typecheck was not run. The change only widens a test fake's listener type to `any`, and vitest compiled
  and ran the file.

## Environment

- `pnpm install --frozen-lockfile --offline`: OK (`evidence/IMP-D-00-install.log`).
- Runs went through the guard runner (`env -i` allowlist; refuses above load 40). One run was refused at 42.69 and ran
  after a single wait.
- The C1 worktree was not touched.
