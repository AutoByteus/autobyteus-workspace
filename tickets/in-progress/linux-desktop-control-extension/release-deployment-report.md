# Delivery / Release / Deployment Report: Desktop Control (autobyteus-60)

Status: **Blocked, `Design Impact`**. Nothing was merged, pushed, released or deployed. Route: `/solution_designer`.
Task size `Large`, architectural risk `High`, reviewed route (unchanged). Delivery revision: `DR-001`.

## The finding: contract version 5 is already taken

autobyteus-834 (Shared File System) was merged while this ticket was in validation. It is in `v1.5.21-beta.4` and
`beta.5`, and it took **extension contract version 5**. This ticket also uses version 5, for the role `desktop-control`.

- On beta.4 and beta.5 a Desktop Control package with `contractVersion: 5` counts as supported, but its role reads as
  none. It would install and show as on, and no agent would have the tools.
  Proof: `evidence/delivery/DR-001-contract-version-probe.log` (the released parser on the real `extension.json`;
  beta.4 has the same supported versions and roles).
- That breaks AC-011 ("a node on an older version shows 'Needs a newer AutoByteus'") and is the case the design
  rejected (Backward-Compatibility Rejection Log, "Role under contract version 4").
- Publishing the catalog entry as built would put this on every beta.4/beta.5 node that installs it.

**The next number is also contested.** `origin/codex/autobyteus-945-vpn-server` (unmerged, 62 commits ahead of
`personal`, last commit 2026-12-24 20:22) already uses **version 6** for owner-run private networks
(`SUPPORTED_CONTRACT_VERSIONS [1..6]`, `OWNER_RUN_CONTRACT_VERSION = 6`). Versions are cumulative ("6 is 5 plus …"), so
the two tickets need one agreed order.

**Delivery's recommendation (the decision is the Solution Designer's):** Desktop Control takes **6**, since it is
validated and likely to merge first, and autobyteus-945 is told now, through the Project Task Manager, to take 7. If 945
merges first instead, Desktop Control takes 7. Decide before implementation resolves the merge.

Where "5" is written for this ticket:

- Documents: `design-spec.md` (Data Contract, mapping, sequence, rejection log), `requirements-doc.md` DEC-009.
- Core: `extension-description.ts`, `docs/modules/extensions.md`, `extension-availability.test.ts`,
  `desktop-control-tools-built-server.e2e.test.ts`.
- Extensions: `desktop-control/extension.json`, `server/index.mjs` header, `scripts/lib/extension-package.mjs`
  (role rule; also decide whether "pack all of `server/`" moves with it), `scripts/pack.mjs` header, `README.md`,
  `DESIGN.md`, `tests/desktop-control.test.mjs`, `tests/pack-and-catalog.test.mjs`.

## Release / Publication / Deployment Scope

Planned (REQ-013, DEC-009): AutoByteus beta, then the public `desktop-control` package and its catalog entry, then the
agents commit. None of it started.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` on `origin/personal`, last changed `56c2cb48ea` (2026-12-23)
- Deviations from the guide and why: `None`
- Proposed guide fixes: `None`

## Handoff Summary

- Handoff summary artifact: not written; there is no integrated state yet
- Handoff summary status: `Blocked`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

| Repository | Ticket head | Base validated on | Base now | New on the base |
| --- | --- | --- | --- | --- |
| core | `b01742bebb` (product code `62359603f4`) | `3060fe3960` | `674938a23c` | 81 commits: autobyteus-834, -944, -59, betas 3 to 5 |
| extensions | `1b917e5` | `16d283b` | `b3ec7c6` | 9 commits: autobyteus-834 |
| agents | `f0de009` | `3342df0` | `3342df0` | none |

- Base advanced since bootstrap: `Yes` (core, extensions)
- New base commits integrated into the ticket branch: `No`
- Local checkpoint commit result: `Not needed` (the candidate is fully committed and was not touched)
- Integration method: trial merge only (`git merge-tree --write-tree`), no ref or worktree changed
- Integration result: `Blocked`
- Post-integration verification result: `Blocked`
- Delivery edits started only after integrated state was current: no docs or product edits made
- Handoff state current with latest tracked remote base: `No`

Conflicts:

- core (8): `autobyteus-server-ts/docs/modules/extensions.md`, `src/compositions/build-studio-server.ts`,
  `src/extensions/domain/extension-availability.ts`, `src/extensions/domain/extension-description.ts`,
  `tests/e2e/computers/computer-engine-live.e2e.test.ts`, `tests/unit/extensions/extension-availability.test.ts`,
  `tests/unit/extensions/extension-manager.test.ts`, `autobyteus-web/types/extensions.ts`
- extensions (2): `README.md`, `scripts/lib/extension-package.mjs`

Besides the version number they are two features added at the same places: keep both (both roles, both "needs this
computer" entries). `releaseRemoteCollaboration` is now `async` on the base; `desktopControl.release()` goes inside it.
`extension-manager.ts` merges by itself (537 lines, base 538, no growth). `server-part-host.ts` merges by itself.
The 834 cross-node calls reach only a `fromOwnNode` export, which Desktop Control does not have.

### Rerun plan for the merge (implementation records the plan it runs)

1. Cheap gates (`TESTING.md`, "Cheap gates and whole suites"): web and server typecheck; web `codegen:check` (the base
   changed GraphQL operations); `check:contract-dist` only if a contract package changed; licensing; artifact hygiene;
   `check:test-catalog`; `check:module-cycles` against the current `origin/personal`.
2. Resolved by hand: `extension-availability.test.ts`, `extension-manager.test.ts`, the desktop-control composition and
   built-server tests (API-D02, API-D01), the web extension specs; `computer-engine-live` only has to compile (gated).
   Extensions repository: `npm test`, and pack `desktop-control` and `shared-file-system`.
3. This ticket's tests whose code the base changed (`server-part-host.ts`, `extension-manager.ts`,
   `build-studio-server.ts`): `extension-parts.test.ts`, `extension-manager.test.ts`, API-D01, API-D02, API-R02, API-R03.
4. Incoming tests that use code this ticket changed: `extension-own-nodes-role.test.ts`,
   `voice-input-availability.test.ts`, `extensions-routes.test.ts`, `extension-channel*.test.ts`,
   `studio-start-declares-mcp-startup-load.test.ts`, `file-shares-composition.test.ts`, the web `ExtensionsManager`,
   `ExtensionCard`, `ExtensionDialogs`, `extensionPageBridge` and `extensionsStore` specs; extensions
   `tests/shared-file-system.test.mjs`.

Stands: the session program and its live suite (IMP-16) and the desktop journeys that do not depend on the version
number. API/E2E judges which of its own cases the new number reaches.

## Verification

Final verification happens on the integrated state. A first audit of the validated tree found the lines the execution
report cites for AC-001 to AC-006, AC-008 and AC-009; no evidence gap to send back for that tree.

- Evidence judged: not final (the tree will change)
- AC-007, AC-010, last part of AC-002: `User Check`, on the final build, with him present. Delivery arranges it after
  the reworked package returns.
- AC-011: delivery, after the releases.
- More evidence requested: `None`

## Release Decision

- Decision: `Beta` (AutoByteus), then the extension package and catalog entry; **not executed**
- Decided by: the user, DEC-009 (the Solution Designer chose beta)

## Docs Sync Result

Not started (blocked). No docs sync report yet.

## Ticket State Transition

- Ticket moved to `tickets/done/`: `No`

## Repository Finalization

- Finalization target: `origin/personal` (core); `main` (extensions, agents)
- Ticket branches pushed: `No`. Targets updated: `No`. Status: `Blocked`
- User's checkouts: not touched
- Before any merge into `origin/personal`: tell the Project Task Manager (DEC-009)

## Checks made now on the unpushed commits

- Secret Gate (gitleaks 8.30.1): pass; core 37 commits, extensions 4, agents 1
- Core artifact hygiene and licensing on the ticket head: pass
- The 69 pictures in the core ticket commits show only the Docker test desktop, the virtual machine, or rendered pages;
  none shows a real desktop

## Release / Publication / Deployment

- Applicable: `Yes`. Result: `Blocked`. No pipeline triggered. Release notes: not written yet.

## Post-Finalization Cleanup

Not started. To remove when the ticket is done: the three ticket worktrees, and the powered-off test machine at
`/var/tmp/ab60-vm-round2` (8.2 GB, kept by API/E2E for another round).

## Escalation / Reroute

- Classification: `Design Impact`
- Recommended recipient: `/solution_designer`
- Why final handoff could not complete: the latest base uses the contract version this ticket uses

## Note for follow-ups

FU-006 (status line in English only): contract version 5 from autobyteus-834 added `messageTranslations`, so a
translated status line is now possible. The row can be updated when the follow-ups are sent.

## Safety

Nothing was run on the user's desktop or against his application.

## Final Status

- Verification complete: `No`
- Repository finalization complete: `No`
- Release/deployment complete: `No`
- Unresolved blocker: contract version 5 is taken by autobyteus-834
- Successful terminal package eligible for return: `No`
