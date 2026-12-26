# Handoff Summary: autobyteus-935, tests that fail now and then in the extensions repository

## What changed

- **Tests** (`autobyteus-extensions`): the tests that depended on timing now wait for the state they check.
- **Computer Engine:** on a Mac, a stopped or timed-out start can no longer leave a program running.
- **Shared File System:** on a Mac whose user chose "Don't Allow", a folder look that was cut off no longer counts as
  "allowed" when its end is reported late.
- **Tailscale program** (`autobyteus-tailscale`): `ready` is always the first line it writes, as its README says.

## Where it is

- Extensions `main`: merge `86347b6c0d` (branch head `7665027a22`).
- Tailscale `main`: `6a26edb60b` (fast-forward), CI green on macOS, Linux and Windows.
- Release: **none**. No version, catalog, tag or release changed.

## A release is available, on your word only

- `computer-engine` and `shared-file-system` are released and listed at 1.0.0. Their two fixes reach users only with a
  new release of each package and its catalog entry (`computer-engine` 2.0.0 of autobyteus-961 would carry the first,
  if it is built on the current `main`).
- The `ready` order needs a new Tailscale program release and a new package pin. A user sees no difference.
- Nothing here is urgent for users (`DEC-003`). The tests are what mattered: the release job runs all of them for
  every package and catalog release.

## Not covered

- Linux was run on arm64; the release runner is x86_64 and runs at the next release.
- Computer Engine against a real Lima (`limactl` was scripted).
- "No failure in 30 runs" shows the known causes are gone, not that no test can ever fail under any load.

## Follow-ups (`follow-ups.md`), none urgent

- FU-001: Voice Input ends its program group with one signal, as the Computer Engine did.
- FU-002: `npm test` has no time limit, so a fault that leaves a program running can hang it.
- FU-003: two Tailscale and VPN test files leave temporary folders behind.

## State

- Verification: from the evidence, no user check needed (release/deployment report).
- Ticket: `tickets/done/autobyteus-935-timing-tests/`.
