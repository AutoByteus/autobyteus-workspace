# The built parts joined on two Linux VMs (IMP-16, IMP-19)

The scripts of the build's joined run: the built server, the packed extension and the built file server program on
`linux-c` (stores, "office") and `linux-d` (connects, "laptop") in `~/.cache/mac-vm-834`. Nothing is mounted on the Mac.
They are a probe, not a test suite: copy this folder to a temporary folder first, because they write `state.json`, `rel/`
and logs beside themselves.

## What the VMs need

Both VMs still hold the setup of the run under `~/j` (stopped). From empty:

- Node 22 unpacked at `~/n`; `build-essential` installed (`apt`).
- `~/j/ab`: the AutoByteus workspace files an install needs (root `package.json`, `pnpm-workspace.yaml`,
  `pnpm-lock.yaml`), the built `dist/` of `autobyteus-server-ts`, `autobyteus-ts` and the contract packages, the server's
  `prisma/` and `application-packages/`, and the `scripts/` folders of the server and `autobyteus-ts` (its postinstall).
  Then `bash install.sh`.
- `~/j/rel`: on the Mac, put the packed extension (`shared-file-system-1.0.0.tar.gz`) and the linux/arm64 program
  (`autobyteus-file-server`) beside these scripts, run `node prepare.mjs <this folder> <extensions worktree>`, and copy
  `rel/` into each VM.

`start.sh` generates each node's test owner credential inside its VM and starts the node under `env -i`.

## Steps

1. Start both VMs headless; on the Mac keep `node forward.mjs` running (the VMs cannot reach each other).
2. `node drive.mjs <step>`, one step each: `setup`, `ready`, `pair`, `share`, `connect`, `files`, `unseen` (SR-008; its
   failing case needs the connecting VM on kernel 6.8), `away`, `back`,
   `crash`, `ends`, `stop`.
3. Thirty share and stop-sharing cycles: `node outside.mjs` (runs `inside.mjs` and `inside-office.mjs` in the VMs).
4. Power cut right after Share: `node powercut.mjs`.

`start.sh` and `forward.mjs` carry the two VMs' addresses (192.168.64.10 and .13); change them if Tart gives others. Do not
poll a VM with `tart exec` several times a second: the guest stops with "Internal Virtualization error".
