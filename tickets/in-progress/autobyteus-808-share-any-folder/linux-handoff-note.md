# Note for the Linux Solution Designer (autobyteus-27)

Delivery: 2026-12-12, the Project Task Manager sent this note and design-spec.md to the Linux PTM (run `project_task_manager_cc9f793c7e8c4d0ab0f38c5097b48805` on ryan-ai-linux) for its team when it resumes (FU-808-05). Confirmed the same day: the Linux Solution Designer has it and put old-contract builds and tests on hold, to review against SR-018. Any Linux Design Impact comes to the 808 Solution Designer through the Linux PTM. **At 808's merge:** the Solution Designer tells the Project Task Manager, which sends the Linux PTM both final hashes (origin/personal and AutoByteus/autobyteus-extensions main).

Attempted 2026-12-12 after ARCH-REV-002 passed SR-018. Not delivered: run `solution_designer_3a220ce1701e4564aa6f792827b2ecbc` on node `ryan-ai-linux` was not running (`REMOTE_TARGET_NOT_RUNNING`). Send this when the Linux team runs again.

The final package-side contracts the Linux build takes are in design-spec.md:
- C-C: C-2 `start { hostFolders: [{ path, writable, mountPoint }] }`, with `mountPoint = vmPathOf(path, writable)` = `/host/w<path>` or `/host/r<path>`. The package validates it (absolute, under `/host/r/` or `/host/w/`, normalized, no `..`). AutoByteus-Shared and the computers folder are always `/host/w`. Bind sources are VM paths. There are no more roots.
- C-D: the stamp `{ pins: { lima, cli, engine }, image: { file, sha256 } }`. `isSetUp` compares lima, cli and engine only. A stamp without `image` means set up again.
- DS-015: in-place update. Download the changed pins only; unpack into `*.new` and rename over; for a new engine, start the kept VM, `systemctl stop docker`, untar into `/usr/local/bin`, `systemctl start docker`, wait, stop the VM; write the stamp last. The VM is never deleted; the QEMU build checks the same steps.
- Kept computers: named volumes labelled `autobyteus.computer=<id>` plus the host label. `removeLeftovers(keep)` also removes labelled volumes that are not kept. Every stop only stops kept computers; only a successful Remove forgets them.
- Status text "Stopped: starts when a computer starts"; the page posts `{resize}`.
- Code review CR-6 (extensions `d2bf61e`): `start` on a VM that is already running with other folders stops it and starts it again with the new list, so the list a start is given is always the list the VM has.
- AC-012 is the Linux build's own acceptance gate (DEC-041): AC-001, AC-003, AC-004, AC-005 and AC-010 on Linux against this C-2, before that build releases.
- AC-012 (the Linux PTM run): AC-001, AC-003, AC-004, AC-005 and AC-010 on Linux against this C-2. A refusal of `/host/r` or `/host/w` mount points, or a different in-place Docker swap under QEMU, is a Design Impact for the 808 Solution Designer.

## Added at SR-025 (send at 808's merge, not before: the founder's word)
- AR27-005 and AR27-006 are taken into 808 (DEC-043). The stamp rule (design-spec C-D) is part of the shared package: `"replacing"` before the first replacement, atomic stamp writes. Core's `swapIn` restore and leftover warning, and Install clearing `updateFailure`, are in core. The Linux build takes them as merged; no Linux core fork is needed.

## Added at SR-027 (send at 808's merge, not before)
- The Computer Engine role now needs extension contract version 4 (DEC-045). Released apps v1.5.16-beta.6…8 support `[1, 2, 3]` and send `{path, writable}` with no `mountPoint`. The Linux engine's `extension.json` must declare `contractVersion: 4`; the packer refuses `computer-engine` below 4. C-2 itself is as written.
