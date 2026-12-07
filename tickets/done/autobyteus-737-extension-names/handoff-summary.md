# Handoff Summary — autobyteus-737

## Summary Meta

- Ticket: `autobyteus-737-extension-names` (Task `project_task_70edc789-f2bf-449e-b17e-3187f1ecd7ad`, requested by `/project_task_manager`): name each network extension by its provider.
- Date: `2026-12-06`
- Classification: `task_size: Large`, `architectural_risk: High` (two sealed startup migrations on installed data, an admission rule in the node's gate, a rename across three repositories). Route: architecture review (ARCH-REV-002 `Pass`, 10/10) → implementation → code review (CRR-001 `Pass`) → API/E2E (API-REV-002 `Pass`, 95%) → test-code review (CRR-002 `Pass`, no findings) → delivery.
- Current Status: `Delivered, not released`. Merged: this repository `personal` `64ba10aa8e` (merge of the ticket branch); program `autobyteus-network` `main` `c0ab487`; extensions `main` `390eb8d`. The founder's three checkouts are fast-forwarded. See `release-deployment-report.md`, "Final Status".
- Delivery round: `DR-001`.
- Repositories, bootstrap and integrated bases:
  - This repository: branch `codex/autobyteus-737-extension-names`; bootstrap base `origin/personal` @ `b441ecbb5c`; integrated base `origin/personal` @ `032c3423ec` (autobyteus-741), merge `e94b60c383`; target `origin/personal`.
  - `AutoByteus/autobyteus-extensions`: branch `codex/autobyteus-737-extension-names` (`52f1cd2`, `390eb8d`) on `origin/main` @ `0f3077a`, which did not move; target `origin/main`.
  - `AutoByteus/autobyteus-network` (to be renamed `autobyteus-tailscale`): branch `codex/autobyteus-737-extension-names` (`c0ab487`) on `origin/main` @ `25f22aa`, which did not move; target `origin/main`.
- Release decision: `No release`. The founder has not asked for one; every release step is his, each as its own step. A release is available (see "Release" below).

## Delivery Summary

- **The extension is `private-network-tailscale`, named Tailscale** (version 1.1.0, prepared, not released). "Private network" now names only the app's own slot and the Nodes card. The app finds the network extension by its role (`provides: private-network`), never by its id, and labels the network with that extension's own name.
- **The program is AutoByteus Tailscale** (repository `autobyteus-tailscale`, binary `autobyteus-tailscale`, `AUTOBYTEUS_TAILSCALE_PROGRAM_URL`, version 0.2.0). The extension pins it (`PROGRAM_SHA256` still holds placeholders, so an install refuses until the release fills them). The 1.1.0 update replaces `autobyteus-network` and keeps `state/`.
- **Two sealed startup migrations:**
  - `20261206_extension_private_network_tailscale_id`: renames the installed folder, rewrites only the package `id`, moves the `state.json` key. Each step is recognized on a retry. Both folders present: both left, with a warning.
  - `20261206_peer_private_network_provider`: a `peers.json` row with a `machine` gains `provider: "private-network-tailscale"`. The write is atomic and keeps the file mode.
- **NAS-47 by provider and machine:** a peer paired over the private network is taken only from its machine on its own provider's network.
- **The Nodes card lists installed providers only** ("No network provider is installed on this node." with "Install one in Extensions"; "Provider: Tailscale"); the Extensions page has a "Network providers" group; a paired node shows "Paired over Tailscale" and "Tailscale is not on".
- **Rename completeness (REQ-017)** across the three repositories: every remaining old name is classified (history, a migration's released id, the role value, or `RELEASE.md` lines 869/871/873/885 held for the founder's yes, DEC-737-12).
- **Not in scope:** provider switching (moved to autobyteus-736), Phone Setup, any other id, role or setting.

## Verification Summary

- **Verified from evidence by delivery; no user check needed.** The proof table is in `release-deployment-report.md`, "Verification". What I opened: the API/E2E execution report and its cases, `released-shape-probe.json`, `r2-two-server.log`, `ui-probe/result.json`, `r2-rename-search.log`, the implementation's checks IMP-11…19, and the code reviews. I also re-ran, on the merged state, the checks listed under "Integrated state".
- **Integrated state:** `origin/personal` had advanced to `032c3423ec` (autobyteus-741, configured MCP tools across restarts); the merge was clean (only `GLOSSARY.md` changed on both sides, and merged without a conflict). Rerun plan and results: `release-deployment-report.md`, "Initial Delivery Integration Refresh".
- **The catalog check (AC-010, DEC-737-08)** was repeated on the final package: with the real SHA-256 of the packed 1.1.0 and an injected fetch, `checkCatalog: PASS ["voice-input 1.0.0","private-network-tailscale 1.1.0"]`; the prepared catalog, unchanged, is refused by the repository's own check (`sha256 must be 64 hex characters`) until the package is released, so the catalog cannot be released before the package.
- **Not tested, and the confidence consequence:**
  - A real tailnet across the update (the founder's own nodes). API/E2E ran the real start on a node folder in the released shape (the released 1.0.0 package, its own data, a scripted program that keeps its membership inside `state/`): joined before, joined after the update, `state/` byte-identical. A real Tailscale network is unproven until the founder updates his nodes. Design checklist item 9 lists it as `Unverified`.
  - The releases and the catalog run (all wait for the founder's word, DEC-737-13).
  - The Windows hand-over workflow after its rename: see "Windows hand-over" below.

## Windows Hand-over Workflow

The workflow `private-network-windows.yml` ("Private network hand-over (Windows)") tests the caller hand-over over a named pipe on a Windows runner (nobody on the team has a Windows device). This ticket changed what it tests: `private-network-listener.ts` now stamps the provider on the caller. It runs on a pull request only when that file, its test or the workflow itself changes, and I run it by hand on the pushed ticket branch (`gh workflow run private-network-windows.yml --ref codex/autobyteus-737-extension-names`).

- **Run `47685188629`** on the ticket branch at `6fce0c9e37`: job "Caller hand-over over a named pipe" **success** (about 4 minutes), 2026-12-06. This closes the open item both reviewers named.
- A second dispatch, made by my mistake because the first printed nothing, was cancelled at once (`47685198984`).
- TESTING.md rule 11 is about the PowerShell launcher; this workflow is governed by its own header (autobyteus-661 AR-005), so the run is recorded here and in the report.

## Residual Risks

- **R-1:** zh-CN wording quality of the new texts.
- **R-2:** the update on a real tailnet (above).
- **Older apps after the catalog:** an app older than this version, once the new catalog lists the renamed extension, shows a second entry, Tailscale. DEC-737-13 mitigates it: app first, catalog immediately after in the same session, the founder's nodes updated promptly, and the release-note line telling users not to install it. Users on older apps stay exposed until they update.
- **No rollback after the migration.** The release notes say so. A defect found after the release is fixed forward.
- **A migration that fails at start** is logged and retried at the next start (`requiredOnStartup`, no hold on any capability): the node starts, and Tailscale is listed under its old id until the retry succeeds.

## Follow-ups

- `FU-737-02` (**urgent**, fails on the base; the Solution Designer sends it on, and the PM's base-red rule applies): PN-08 in `private-network-two-server.e2e.test.ts` calls the removed `getRunProjection`; the sibling suites' alias `getRunProjection: agentRunHistoryPage(agentRunId: …) { conversation: frames }` is the likely fix. Confirmed on the merged state: PN-08 fails with "Cannot query field \"getRunProjection\"", and `origin/personal` has the same call.
- `FU-737-03` (not urgent): the Nodes card's "Install one in Extensions" link ends in `#network-providers`, which no code handles; whether a longer list scrolls to the group was not tested.
- `FU-737-01` was taken into this ticket (REQ-015).
- For the Solution Designer's own documents (not a follow-up Task): the design §2 checklist says `requiredOnStartup: false`; the migration is `requiredOnStartup: true` with no `holdsBackCapabilities`.

## Paths

- Ticket: `tickets/done/autobyteus-737-extension-names/` (after the move). Delivery's own evidence: `evidence/delivery/`.
- The untracked `*/dist/` folders in the worktree are build output and were not committed (`RELEASE.md`: never commit build output).
- Names and paths of the committed files passed `python3 scripts/check_repository_artifact_hygiene.py` (RELEASE.md's cross-OS check) before the final commit.

## Release

- **No release was made.** The founder has not asked for one; no tag, no catalog workflow run, no repository rename and no package, program or app release happened. Each is a separate step on his word, in this order (design SR-003/SR-004, DEC-737-13):
  1. rename the GitHub repository `autobyteus-network` → `autobyteus-tailscale` (public and awkward to undo: ask him at that moment);
  2. release the program `v0.2.0` from its repository;
  3. fill each platform's archive SHA-256 into the package's `PROGRAM_SHA256`, from that release's `SHA256SUMS`;
  4. release the package `private-network-tailscale-v1.1.0` (not yet listed in any catalog);
  5. **release the app** (its notes carry `release-notes.md`: no rollback, and the DEC-737-13 line);
  6. **release the catalog immediately after, in the same session**;
  7. update the founder's own nodes promptly.
- **The release guide differs for step 5/6:** `RELEASE.md` ("AutoByteus Network program", Order) puts the app after the catalog; this release must put the app first. See the proposed guide wording (DEC-737-12) in `release-deployment-report.md`, "Project Release Guide".
