# Handoff — autobyteus-840 part 3 (the Linux layer update, from FU-792-01)

- Original request: the founder 2026-12-14: "Updating the Linux so why don't you do it now"; "put it in the current tickets … there's already a one version which is been released so we need to do it so now"; "the fixes will go in the next beta" (DEC-7). Context: part 2's fix (840-F3) is in the WSL image, which an existing install never re-imports.
- Goal: an existing Windows install gets the app's version of the Linux's own files before each start, keeping data, without a download (REQ-7…10, AC-7…10).
- Design: design-spec.md "Part 3": one `install-wsl-layer.sh` used by the image build and, from a tar in the app's resources fed over stdin, by `WindowsServerManager.prepareStart` through a new `WslHost.rootWithInput`; stage-and-check first, rename each file, id last; failures logged and retried.
- Documents: requirements-doc.md (part 3, DEC-6, DEC-7), investigation-notes.md (P-8), design-spec.md (Part 3; Part 2 it builds on), solution-revision-record.md (SR-003), follow-ups.md.
- Classification: Medium / High (a new root update path that runs at every start); independent architecture review.
- Out of scope: system packages, the base image, the in-image starter (FU-792-01's base swap, after stable per DEC-8).
- Workspace: worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-840-windows-follow-ups`, branch `codex/autobyteus-840-windows-follow-ups` (part 1 released as v1.5.17-beta.3 by delivery; part 2 with the implementation engineer).
- Next: architecture review; on Pass, implementation of parts 2 and 3 together, API/E2E on the founder's PC (AC-4, AC-7, AC-8), then the next beta.
- Route: sent to `/architecture_reviewer` on 2026-12-14 (rule: Architecture Design Complete with architectural_risk=High).
- ARCH-REV-001 Fail (AR-001, AR-002) answered in SR-004; re-review requested 2026-12-14. DEC-8: the base swap waits until after stable.
