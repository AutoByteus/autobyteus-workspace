# Linux check of autobyteus-961: the Computer Engine's update and its tools

Decision: DEC-009. Requested by the Solution Designer of autobyteus-961. Proves the Linux half of AC-007 (REQ-005).

**Question:** on Linux x86_64, does a computer that stays keep its file and its browser login when Computer Engine 1.0.0 is updated to 2.0.0, and do an agent's five computer tools work there? The same test passed on a Mac.

## What is needed

- Linux x86_64, not inside a container, with `/dev/kvm` usable by the user and `qemu-system-x86_64` installed. About 10 GB of memory and 40 GB of disk free, Node 22 and pnpm.
- Nothing is installed on or changed in the system. When something is missing, stop and say what.
- Never use the node, the engine or the computers the user has there. The test starts its own node with its own data folder and its own engine. That data folder's path may have at most 69 bytes: work in a short folder such as `/var/tmp/l961`, not on tmpfs.
- One heavy run at a time.

## Files that come with this request

| File | What it is |
| --- | --- |
| `superrepo-961.bundle` | Branch `codex/autobyteus-961-computer-engine-agent-kit` of autobyteus-workspace-superrepo, at `3b1ad430c5`. Needs `a7fef927d4` from `origin/personal` |
| `extensions-961.bundle` | The same branch name of autobyteus-extensions, at `1d26e8f`. Needs `86347b6` and `ae4dba9` from `origin/main` |
| `engine-update-case.ts.txt` | The test, cases UPD-01 to UPD-03 |

The branches are not pushed: do not push them.

## Steps

1. In the short folder, make fresh clones of both public repositories, `git fetch <bundle> codex/autobyteus-961-computer-engine-agent-kit`, and check out the two commits above. In a second clone of autobyteus-extensions check out tag `computer-engine-v1.0.0`: this is the released engine.
2. `pnpm install --frozen-lockfile`, then build the server and what it needs: `pnpm --filter "autobyteus-server-ts..." run build`.
3. Copy the test to `autobyteus-server-ts/tests/e2e/computers/zz-engine-update.e2e.test.ts`. It starts its agent with `runtimeKind: "antigravity_cli"`. If that program is not installed there, use an installed runtime and one of its models, and say so.
4. Run it from the repository root. The first run downloads about 1 GB for each engine and an image of 1.1 GB.

   ```bash
   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR=<private short folder> \
     RUN_COMPUTER_ENGINE_LIVE_E2E=1 ZZ_RELEASED_PACKAGE=<extensions at the tag>/computer-engine \
     COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<extensions at 1d26e8f>/computer-engine \
     COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=<evidence folder> \
     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/zz-engine-update.e2e.test.ts --no-watch
   ```

5. Then `tests/e2e/computers/computer-engine-live.e2e.test.ts` with the same variables, without `ZZ_RELEASED_PACKAGE` (its head comment says how; about 30 minutes). CEL-02 to CEL-13 need a private `TMPDIR` on a second disk. Without one, run CEL-01, and also create, use and destroy one temporary computer through the tools.
6. Clean up: no process of the test, no virtual machine of it, and the short folder deleted. Compare the process list and the user's computers before and after.

## Done when

- UPD-01 to UPD-03 pass: the kept computer has the same name, the file and the login after the update, and the tick gives the tools.
- An agent's create, run and destroy work on engine 2.0.0.
- The user's own node, engine and computers are as before.

A failure is a result too: keep its output and do not change the code.

## Send back

To the API/E2E engineer of autobyteus-961, run `api_e2e_engineer_df71eb78e5bb4087b80d61111591f94f`, and to the one who gave you this: pass or fail per case, the output and the JSON files, the system (distribution, kernel, QEMU version), the two commits, and what was changed or not run. No real address, computer name or account in these files: the ticket folder becomes public.
