# Linux check of autobyteus-961, on the released beta

Decision: DEC-010 (the user, 2026-12-26): done by the Linux side after the release. Proves the Linux half of AC-007 (REQ-005). The earlier request, before the release, was stopped before anything ran.

**Question:** on Linux x86_64, does a computer that stays keep its file and its browser login when Computer Engine 1.0.0 is updated to 2.0.0, and do an agent's five computer tools work there? The same test passed on a Mac.

## What is needed

- Linux x86_64, not inside a container, with `/dev/kvm` usable by the user and `qemu-system-x86_64` installed. About 10 GB of memory and 40 GB of disk free, Node 22 and pnpm.
- Nothing is installed on or changed in the system. When something is missing, stop and say what.
- Never use the node, the engine or the computers the user has there. The test starts its own node with its own data folder and its own engine. That data folder's path may have at most 69 bytes: work in a short folder such as `/var/tmp/l961`, not on tmpfs.
- One heavy run at a time.

## Steps

`<BETA>` is `v1.5.21-beta.16`, the released tag that carries this ticket (repository `AutoByteus/autobyteus-workspace`).
The engine tags are `computer-engine-v1.0.0` and `computer-engine-v2.0.0`. Everything is public: no bundle is needed.

1. In the short folder: a clone of autobyteus-workspace-superrepo at `<BETA>`, and two clones of autobyteus-extensions, one at `computer-engine-v1.0.0` and one at `computer-engine-v2.0.0`.
2. `pnpm install --frozen-lockfile`, then `pnpm --filter "autobyteus-server-ts..." run build`.
3. Copy `evidence/IMP-20-temporary-case.ts.txt` from this ticket's folder to `autobyteus-server-ts/tests/e2e/computers/zz-engine-update.e2e.test.ts`. It starts its agent with `runtimeKind: "antigravity_cli"`. If that program is not installed there, use an installed runtime and one of its models, and say so.
4. Run it from the repository root. The first run downloads about 1 GB for each engine and an image of 1.1 GB.

   ```bash
   env -i PATH="$PATH" HOME="$HOME" USER="$USER" LOGNAME="$LOGNAME" TMPDIR=<private short folder> \
     RUN_COMPUTER_ENGINE_LIVE_E2E=1 ZZ_RELEASED_PACKAGE=<extensions 1.0.0>/computer-engine \
     COMPUTER_ENGINE_LIVE_E2E_PACKAGE=<extensions 2.0.0>/computer-engine \
     COMPUTER_ENGINE_LIVE_E2E_EVIDENCE_DIR=<evidence folder> \
     pnpm -C autobyteus-server-ts exec vitest run tests/e2e/computers/zz-engine-update.e2e.test.ts --no-watch
   ```

5. Then `tests/e2e/computers/computer-engine-live.e2e.test.ts` with the same variables, without `ZZ_RELEASED_PACKAGE` (its head comment says how; about 30 minutes). CEL-02 to CEL-13 need a private `TMPDIR` on a second disk. Without one, run CEL-01, and also create, use and destroy one temporary computer through the tools.
6. Clean up: no process of the test, no virtual machine of it, and the short folder deleted. Compare the process list and the user's computers before and after.

## Done when

- UPD-01 to UPD-03 pass: the kept computer has the same name, the file and the login after the update, and the tick gives the tools.
- An agent's create, run and destroy work on engine 2.0.0.
- The user's own node, engine and computers are as before.

A failure is a result too: keep its output and do not change the code. If a kept computer loses its file or login, say so at once: users on Linux get this update.

## Send back

To the Project Task Manager: pass or fail per case, the output and the JSON files, the system (distribution, kernel, QEMU version), the tags, and what was changed or not run. No real address, computer name or account in these files.
