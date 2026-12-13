# Design Spec — autobyteus-792

Part A only, the engine's setup record fix (ex-autobyteus-819). Part B (Windows) is designed after its investigation and the founder's approval.

## Solution And Approval Basis

- Current solution revision ID: `SR-003` (SR-002 the genuine 770 record; SR-003 Part A2, the boot's network wait).
- Approved requirements baseline: Part A of `requirements-doc.md` (REQ-A1, REQ-A2, AC-A1…AC-A4). Approved 2026-12-13 by the Solution Designer within the founder's direction: "the urgent fix also in windows ticket". The founder is informed.
- User approval of the design: not required for Part A. It is a defect fix inside the package, with no contract or visible-flow change beyond the failure text.
- Design status: `Ready`.
- Investigation: `investigation-notes.md` § Part A.
- Authorities read (2026-12-12/13, this conversation): `.claude/skills/solution-designer/references/design-principles.md`; the project's `DESIGN.md` (rule 7 bad data contained, rule 9 second exception); 808's `design-spec.md` C-D and DS-015 (archived at `tickets/done/autobyteus-808-share-any-folder/`).

## Current-State Read

Package `autobyteus-extensions/computer-engine/server/index.mjs` at `origin/main` `43c5911aff`:
- `readStamp` (l. 229-240): `try { JSON.parse(readFile) … valid ? stamp : null } catch { return null }`. Every failure reads as "no stamp".
- `install` (l. 499-515): `if (!stamp) await clearUnfinished(ctx)` → `deleteVm` (`limactl stop --force`, `limactl delete --force`, `rm instance`) and the removal of `lima/`, `cli/`, `home/`, `docker/`, `create.yaml`. Then `list = stamp ? PROGRAMS.map(pins) : Object.values(pins)`, so all three programs are downloaded when a stamp exists.
- `setUpStamp` → `readStamp`; used by `start` (l. 565: throws `TEXT.notSetUp`) and `status` (l. 622: `{ready:false, message: TEXT.notSetUp}`).
- `download` skips a file already present with the right SHA-256.

## Task Size And Architectural Risk

- `task_size`: Small (one function's error handling, one list, their tests; one file).
- `architectural_risk`: Low. Same owner (the package's set-up section). No contract change: C-2 and C-D's shape are unchanged, and the stamp's meaning narrows from "absent or unreadable" to "absent". No core, web or persisted-data migration.
- Escalation trigger: if the fix needs a change outside `index.mjs` and its tests, or a new field in the stamp, stop and return it as Design Impact.
- Route: direct implementation (handoff rule: Small, Low).

## Intended Change

1. **`readStamp` classifies** (REQ-A1). It returns:
   - `null` when the file does not exist (`ENOENT`);
   - `null` for the **genuine** unreleased 770 record only (corrected SR-002): parsed JSON whose own keys are exactly `pins`, where `pins` has exactly the four keys `lima`, `image`, `engine`, `cli`, each a 64-character lowercase hex SHA-256. That is what 770 wrote (`ac4ed3d` l. 232 `ownPins` over all four pins, l. 431 `{ pins: ownPins }`). 808's writer never puts `image` inside `pins`, so this shape can only come from 770 (808 C-D "Discard or Rebuild"). SR-001 said "a `pins` object and no `image` key", which also matched `{"pins":{}}`, three pins with no image and `"replacing"` records, and so deleted a kept machine (the Linux Solution Designer's static review of `d46741823d`, 2026-12-13);
   - the stamp when it has the current shape (as today; `"replacing"` values are valid strings).

   Anything else throws `new Error(TEXT.stampUnreadable(reason))`: another read error (`EACCES`, `EIO`, `EISDIR`…), unparseable JSON, or any other shape. `reason` is the error code, or "it is not valid JSON", or "its content is not a setup record".
2. **The text**: `stampUnreadable: (reason) => \`Its setup record cannot be read: ${reason}. Nothing was deleted.\``.
3. **`status`** catches only this error from `setUpStamp` and returns `{ ready: false, message }` with its text. **`start`** lets it throw. **`install`** lets it throw before `clearUnfinished` or any download.
4. **Downloads** (REQ-A2): `const list = stamp ? changedPrograms(stamp).map((name) => pins[name]) : Object.values(pins)`. With nothing changed, the list is empty. The cleanup of `downloads/` at the end keeps today's keep-set.
5. The file header's stamp line says "its absence (not an unreadable one) means not set up".

## Part A2 (SR-003): the network wait at boot

- Change: in `vmYaml`, after `ssh:` and before `hostResolver:`, add
  ```yaml
  param:
    internal_netplanOptional: "true"
  ```
  This is Lima 2.3.1's own `_images/ubuntu-26.04.yaml` setting, consumed by `pkg/cidata/cidata.TEMPLATE.d/network-config` (l. 9-10: `optional: true`). Lima's `validate.go` l. 719 accepts the key.
- Why both platforms: the setting belongs to the image (Ubuntu 26.04, LP #2136392), not to vz or QEMU, and upstream sets it for every architecture.
- Owner and order: my team changes main's `vmYaml` (the Mac description) and lands it first. The Linux team rebases onto that hash and sets the same param in its own x64 description on its branch; it does not edit main's `vmYaml`.
- `mountsOf`'s regex reads `mounts:` up to the next top-level key, which stays `containerd:`, so it is unaffected.
- Size: +2 lines.
- Classification: Small / Low; direct route. A real-VM proof is required (AC-A5) because the cause cannot be shown in a scripted test.

## Change Scope

- Modify: `autobyteus-extensions/computer-engine/server/index.mjs` (the set-up section, `status`), `autobyteus-extensions/tests/computer-engine.test.mjs`.
- Left alone: core (`ExtensionManager` already shows a failed Install or Update with the package's message and keeps `updateFailure`), the web, the extension contract, the catalog, the Linux build (it takes the fixed package), and Part B.
- Size: about +12 effective lines, to ~502 of the 600 bound (808 SR-019/SR-025). The guardrail is not made worse beyond the bound.
- Follow-ups: none.

## Design Walk

| Case | Result |
| --- | --- |
| Engine installed, `engine.json` unreadable (permission or I/O), user presses Update | `install` throws "Its setup record cannot be read: EACCES. Nothing was deleted."; Update fails with the steps (808 C-J); VM, image and kept computers stay |
| Same, the app starts | `status` not ready with the text; a computer start is refused with it; nothing deleted |
| `engine.json` torn or edited by hand (not JSON) | as above, reason "it is not valid JSON" |
| No `engine.json` (first install, or a set-up cut short) | `null` → `clearUnfinished` and `setUp`, as today (AC-A2) |
| Genuine 770 record (`{pins:{lima,image,engine,cli}}`, four hex hashes) | `null` → set up again, as today (808 C-D) |
| `{"pins":{}}`, three pins with no `image`, three pins with `"replacing"` and no `image`, four pins with a non-hex value, or extra top-level keys (SR-002) | refuse with "its content is not a setup record"; nothing deleted |
| Update with only the engine changed, Lima and CLI archives deleted from `downloads/` | only the engine archive downloaded (AC-A3) |
| Update after a failed one (`"replacing"` values) | those programs differ from the pins → downloaded and replaced (808 SR-025 unchanged) |
| Nothing changed (same pins) | nothing downloaded; "the virtual machine is kept" |

## Guidance For Implementation

- Workspace: `autobyteus-extensions`, a new worktree and branch `codex/autobyteus-792-stamp-read` from `origin/main` `43c5911aff`. Finalization: its own merge into the extensions `main` (the PM sends the hash to the Linux team). The ticket's documents stay on the superrepo branch `codex/autobyteus-792-windows-computer-engine`.
- SR-002 tests: `{"pins":{}}`, three pins with no image, and three pins with `"replacing"` and no image each refuse (no `limactl stop/delete`, the folders remain). The genuine 770 record (four hex pins including `image`) is still cleared and set up again.
- Tests with the existing scripted `limactl`/`docker` harness. Unreadable cases: a directory at `engine.json` (`EISDIR`) and `chmod 000`, skipped when running as root. Assert no `stop`/`delete` call in the scripted `limactl` log and that the folders remain.
- TESTING.md applies: test data in temporary folders only; no real VM is needed for Part A.
