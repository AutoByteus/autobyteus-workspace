# Handoff Summary

## Summary Meta

- Ticket: `autobyteus-661-private-network` (Project Task autobyteus-661; requested by `/project_task_manager` for the founder). **Stage 2 of AutoByteus Extensions: Private Network (Tailscale first)**, one ticket for the whole build: slices T-2…T-7 and the PoC phase C package.
- Date: `2026-12-01`
- Classification: `task_size: Large`, `architectural_risk: High`; route: reviewed (architecture review ARCH-REV-001…002; source reviews CRR-001…051 across the slices; API/E2E API-REV-001…020; test-code reviews).
- Current Status: `Verified from evidence; finalized on personal; no release` (the finalization record is in `release-deployment-report.md`). The founder's word is needed for every release (below).
- Three repositories (heads at delivery):
  - **Workspace** `AutoByteus/autobyteus-workspace`: branch `codex/autobyteus-661-private-network`, validated head `a9c73e6ec5` (code `143bb50790`), base `origin/personal` `fb362a7e57` at delivery (merge 4 `532a917b52`). The finalization commits are in `release-deployment-report.md`.
  - **`AutoByteus/autobyteus-network`** (the network program): branch `codex/autobyteus-661-network-program`, tested head `cd8421a` (PC-F1; CI run 46578636079 green on three operating systems and the five-platform build) plus delivery's README-only commit `25f22aa` (CI result in `release-deployment-report.md`). `main` untouched, no tag, no release.
  - **`AutoByteus/autobyteus-extensions`** (the Private Network package): branch `codex/autobyteus-661-private-network` `5c6380a` (pushed, 2 commits past `main` `5427a1a`: `56b006b`, `5c6380a`). Not merged, no tag, no release.
- Delivery rounds: `DR-001` (blocked at the base refresh: three conflicts with autobyteus-685 and autobyteus-688, sent to implementation), `DR-002` (resumed on merge 4; delivered). See `delivery-revision-record.md`.

## Delivery Summary

- Delivered scope (workspace; details in `design-spec.md`, `docs-sync-report.md`):
  - **Node keys and one pairing model on every connection.** Each node has its own Ed25519 key pair; a pair stores the other's public key and, over the private network, its machine. Own nodes pair in one click with a one-time grant; any other pair needs Pair → Accept; Unpair ends both sides. Every request between paired nodes is signed. The invite text, the shared secret, `ENABLE_REMOTE_COLLABORATION` and the collaboration switch are gone; a sealed migration (`20261201_peers_to_node_keys`) drops the secrets and shows every old pair as "Pair again".
  - **The Private Network extension** (second repository) and **the AutoByteus Network program** (third repository: a Tailscale `tsnet` userspace build, no logs to Tailscale, no port on the computer's interfaces): the node joins the owner's tailnet as its own machine; the program hands each connection to the node with the caller it proved; a local relay with a per-start credential carries the node's and the desktop's requests to private addresses.
  - **Discovery:** "Visible on my private network" and "Visible on my local network" (off by default); Found on your private network / local network (DNS-SD).
  - **Access codes** (`abps_…`, replacing `setup-code`) from the node's launcher and CLI or **Create access code** on an owner desktop; **Controlled by** with Revoke.
  - **The desktop's route:** its windows and its main process reach private addresses through the embedded node's relay (an Electron PAC and a proxy login), everything else direct.
  - **Manage Nodes rebuilt:** the approved sections, one action per row, UI-001 (an unpaired node's line is information only), parts laid out by their card's width (36 rem, add band 56 rem), en and zh-CN.
- Durable coverage added by the slices: server unit and integration suites for pairing, the private network, node access, the migration and the launcher; two-server and three-server E2E (`private-network-two-server`, `pairing-requests-real-servers`, `remote-delegation-two-server` 61/61); a Windows-runner job for the PowerShell launcher; the network program's Go suites against Tailscale's in-process test control, with a listener guard and a no-log-upload guard (both proven red without their fix); the Manage Nodes probes `remote-nodes-page-probe.mjs` (MN-01…08, MN-P, MN-C2) and `nodes-sections-layout-probe.mjs`.
- Docs synced by delivery (`docs-sync-report.md`): `settings.md` (card-width layout, UI-001, the stale switch wording), `agent_tools.md`, `private_network.md` (status-route row), `remote_access.md`, `RELEASE.md` (a section for the network program and the release order), the program README (hand-over line, IPv6).
- Release notes: `release-notes.md` (user-facing; "What you need to do": pair again, update the launcher with the nodes, allow the local network, the switch is gone).

## Delivery's rounds

- **DR-001:** read the evidence; fetched the base: 64 commits (autobyteus-685 Rounds C, D1, D2; autobyteus-688 Part A) with three conflicts: `AddNodePanel.vue` (685 made the add form wrap by its own width at 48 rem with the collaboration switch; 661 rebuilt it with the access code and card rules at 36/56 rem), `remote-nodes-page-probe.mjs` (661 rewrote the probe; 685 added a wrap case) and `settings.md`. Code, a UI decision and a rewritten probe are not delivery's to resolve: it aborted its trial merge and sent a Local Fix with a recommended resolution and the semantic checks; the Solution Designer confirmed keeping 661's form and UI-001.
- **DR-002:** merge 4 came back reviewed and validated (CRR-049 Pass, CR-PC-03 found and fixed, CRR-050 Pass, API-REV-020 Pass 94%, CRR-051 Not Applicable). Delivery re-fetched (base unchanged), ran both typechecks, `codegen:check`, the add-form specs and the migration and architecture suites on the merged head, synced the docs, wrote the release notes and finalized.

## Verification Summary

- Verified from evidence by delivery. Every acceptance criterion is directly proven except what is named below; no user check is needed beyond the founder's own PoC, which he ran.
- Final confidence: 94% (API-REV-019 and API-REV-020; categories 92 to 95); the gap API/E2E names (a real tailnet) is closed by PoC phase C rounds 1 and 2 on the founder's own devices.
- The criteria, the cases that prove them and what delivery opened are in `release-deployment-report.md` (Verification). In short: AC-001, 009 and 012 (restart) rest on the PoC (phases A to C); AC-002, 003, 013 on the node-side suites plus the program's Go suites with their mutations and the PoC's listener and forgery checks; AC-004…008 and 011 on the two-server suites, the packaged-desktop pairing over the private network (API-PC-10) and the migration on released data (API-PC-07); AC-010 (phone) on the PoC's reachability check.
- Evidence decisions accepted as unverified risk: **DEC-661-01** (AC-012's network change, Wi-Fi to another network, not tested; the founder's words), **DEC-661-02** (device approval and key expiry proven by the test control only), **DEC-661-03** (the PowerShell launcher: Windows runner job plus a PowerShell 7 container run; the one LAN branch the runner cannot exercise stays unproven).
- Integrated-state checks by delivery on `a9c73e6ec5`: server typecheck (production 0; tests 969/298 = baseline), web typecheck (production 0; tests 85/35 = baseline), `codegen:check`, 9 add-form specs, 95 files / 771 migration and architecture tests, `check_licensing.py`, `check_repository_artifact_hygiene.py`. The removed names of autobyteus-675 (`UsageLimitSwitchEnabled` and its setting) appear only in 675's own docs and tests that assert they are gone; `peer-client.ts` is under 500 effective lines; no source file this ticket changed exceeds 500.

## Residual Risks For The User

- **No release is made.** The order, each step on the founder's word: network program `v0.1.0` (`release.yml` with `publish`) → the archives' SHA-256 into `private-network/server/index.mjs` (`PROGRAM_SHA256`; it holds placeholders now, so every install refuses until then) → package `private-network-v1.0.0` → catalog entry and catalog → the app. Until the catalog lists `private-network` an app that carries this change has a Private Network card with nothing to install. Run the Extensions catalog check before the app tag.
- **Pair again, once.** Every existing pairing shows "Pair again" after the update; the launcher and nodes must be updated together (`setup-code` is gone). Both are in `release-notes.md`.
- **The real tailnet beyond the founder's.** The PoC used the founder's own account and devices. A teammate's node and the Accept path ran only on Tailscale's test control (API-T6D-02, a real fake teammate account); case 2 (Pair → Accept between accounts) was not a PoC check. Check 10 (the owner's access rules blocking nodes) was excluded for lack of agreement: the "online but doesn't answer AutoByteus; your access rules may block it" text is a heuristic (REQ-017) proven on the test control only.
- **AC-010, the phone:** reachability and admission are proven on home Wi-Fi and 4G; the phone page and a credentialed phone request over the private address were not opened (FU-661-16).
- **AC-009 on a computer with no system Tailscale:** the test Mac has the Tailscale app, so the proof is that the desktop's helper held connections to the relay and none direct to the private address, and that Off returns everything to DIRECT (Solution Designer's pass criteria of 2026-12-01).
- **Not run in the integrated state:** the whole `remote-delegation-two-server` file after merge 4 (61/61 on merge 2; its file and the server's peer routes did not change in merge 4); live-provider restore and timing suites (skipped by design); 3 pre-existing Electron failures (FU-661-08); two `os-file-event-probe` timeouts under parallel full-suite load (pass alone, 4/4).
- **Disclosure (CRR-030):** before `4d9d0f7` of the network program, tests and probes that ran `leave` and then a join reached `login.tailscale.com` with made-up keys (no account, no real key). Not user-facing.
- **Environment incidents recorded by other roles:** a macOS Keychain dialog during API/E2E rounds 16 and 17 and during the PoC (FU-661-12); a 675 test server that reached the founder's live database (autobyteus-623). Delivery's own runs started no server and no desktop.

## Follow-ups

`follow-ups.md` lists the follow-ups for the Solution Designer to send when the ticket leaves the team: FU-661-01…16 as recorded (some resolved or merged into the ticket), including phase C's FU-661-10, 12, 13 and 14, the mobile-probe order dependency FU-661-15 and delivery's FU-661-16.
