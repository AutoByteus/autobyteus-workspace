# Handoff Summary — autobyteus-834, Shared File System

## Status

**Blocked, partial release.** Finalized in all three repositories and released as AutoByteus `v1.5.21-beta.4`. The
check of step 2 (signed `v1.5.21-beta.5`) found two failures, so the file server `v0.3.0` and the extension were **not**
released. Details: `release-deployment-report.md`.

- N1-A: after "Don't Allow" on macOS's question, Disconnect fails and the connection stays stuck.
- N1-B: a folder on a network volume cannot be shared, and the page only says "It didn't work".
- The network question and a later "allow" without restart are as designed. The external-disk question is unverified.

- `task_size=Large`, `architectural_risk=High`, reviewed route (architecture review, code review, test-code review)
- Repositories and targets: AutoByteus → `origin/personal`; file server `AutoByteus/autobyteus-nfs` → `main`;
  extensions `AutoByteus/autobyteus-extensions` → `main`
- Finalized: AutoByteus merge `58d0740f99`; extensions `main` `b3ec7c6`; file server `main` `80d22c0`
- Integration: `origin/personal` `cb88731622` merged into the ticket branch (`d22c1200ad`). The new base commits are
  another ticket's records only, so no earlier result is reached and nothing was rerun. The other two repositories
  already contain their targets.

## What Was Delivered

One folder of a Mac or Linux computer is shared with the owner's other computers at the same path,
`/Volumes/autobyteus-files/<name>`, through the new Shared File System extension. It replaces the earlier NFS tool and
the NFS Guide under Nodes.

## Verification From Evidence

Every acceptance criterion AC-001 to AC-023 is proven by the API/E2E evidence (API-REV-002, 94.6 %, below the 95 %
target because no durable test makes a real mount: FU-834-11). AC-024 is the release itself. The files opened for the
critical criteria are listed in `release-deployment-report.md`.

Accepted limits (the requirements' decisions):

- DEC-834-21: on a Mac, an edit begun less than 0.05 s after another computer's save can remove that save, and can leave
  a NUL byte in the file.
- DEC-834-23 (FU-834-12): writing many small files on a connected Mac is slower, 14 to 21 s for 500 files.

Not covered by any test: restart and force-kill with the new Mac mount options; a real x86-64 computer, USB disk,
Tailscale account, slow network or phone; the packaged desktop app end to end (the release exercises parts of it). The
phone app has no Shared File System group.

## Documentation

`docs-sync-report.md`: `file_shares.md` and `node_access_model.md` corrected; `chat.md` and `settings.md` extended.

## Release

The founder's yes for the whole release is DEC-834-24. Release notes: `release-notes.md`. Order: AutoByteus beta →
macOS permission check with the signed beta on a Mac virtual machine → file server v0.3.0 → extension package
`shared-file-system-v1.0.0`, catalog entry, catalog, install from the public catalog (AC-024).
