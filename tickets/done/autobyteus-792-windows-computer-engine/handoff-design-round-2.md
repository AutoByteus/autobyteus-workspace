# Handoff — autobyteus-792 Part B, design round 2 (SR-011)

- Package: autobyteus-792-windows-computer-engine. Worktree `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-792-windows-computer-engine`, branch `codex/autobyteus-792-windows-computer-engine`, base `personal`; finalization target `personal`.
- Classification: `Architecture Design Complete`, `task_size` Large, `architectural_risk` High (design-spec B.3). Route: architecture re-review.
- Basis: requirements `Approved` (SR-005, SR-008, SR-010 by the founder; SR-011 adds UC-B10/REQ-B12/AC-B13 under DEC-017 within his direction and UI delegation, UC-B11/REQ-B13/AC-B14 on his word (DEC-018: Your AutoByteus runs its own desktop and sign-in browser like a Docker node and shows as a computer), and DEC-016, his beta release).
- What changed since ARCH-REV-001: design-spec B.15 maps each finding AR-001…AR-012 to its resolution. New evidence: investigation-notes "Design investigation, round 3" (code read; P-25 `/.dockerenv` present in the export; P-26 the root prepare step gives the starter its packages mount and socket, and `wsl -u root` mounts are seen by the user's sessions; P-27 SIGTERM through `wsl.exe` stops the node with exit 0; P-28 the image's desktop, sign-in browser and the starter run under supervisord as the ordinary user `vncuser` (sudo removed, mount refused), and SIGTERM to supervisord ends with 0 in 3.1 s; P-29 the screen served on a private Unix socket instead of an unauthenticated TCP port that WSL would forward to Windows `localhost`). One additive core change: the node-desktop target may be a Unix socket (DS-B11).
- Request to the reviewer: re-review Part B (design-spec B.1–B.15) and the SR-011 requirement changes. Pass counts as the founder's design approval.
- Open risks: the archive's parts and unpacked size are measured in the `build_only` run; a real node update in this Linux is proven in validation (AC-B5) because no newer release than `v1.5.16-beta.9` exists; AC-B2 (WSL off) needs an evidence decision later; UC-B6 waits for 800's `linux-x64` build.
- Product: `windows-engine-card-792` accepted (design `personal` `7df845f8`); SR-011's copy (B.12 item 4, the "Your AutoByteus" tile) requested from Product as a result correction.
- Documents: `requirements-doc.md`, `investigation-notes.md`, `design-spec.md`, `solution-revision-record.md`, `follow-ups.md` (FU-792-01…05, not yet sent), prior review `design-review-report.md` (ARCH-REV-001 on `ea9993eb98`).

- Route (2026-12-13): sent to `/architecture_reviewer` (run `architecture_reviewer_8e7ac7acc7d0497096f82025eafb6c3e`) at head `2500a020fe`, per the handoff rule for Large/High. Product correction for SR-011 copy sent to the Product UI/UX Designer the same day.
- Round 3 (SR-012, 2026-12-13): ARCH-REV-002's AR-013 answered by DEC-019 (the founder: configuration first; WSL's mirrored networking plus one Hyper-V firewall rule, with the app's steps and warnings; DS-B12; P-30 shows a device on his Wi-Fi reaching the node) and AR-014 fixed with the reviewer's notes 1–4. Re-review requested from `/architecture_reviewer`.

- Round 4 (SR-013, 2026-12-13): ARCH-REV-003 AR-015…AR-017 answered (the running mode from wslinfo, P-31; the panels rules and restart order in DS-B12; DEC-020 Docker nodes on the PC use the same setup). Re-review requested from /architecture_reviewer.
- Review result (2026-12-13): ARCH-REV-004 `Pass` (9.95) at `ec40df59a9`. AR-018 (Low: scope the no-probe readiness rule to kind `embedded`; correct the C-W5 get-info example and reader) is left for implementation in passing. The reviewer sent the implementation handoff to `/implementation_engineer`; recorded here, not repeated.
- Round 5 (SR-015, 2026-12-13): IR-004 (`/implementation_engineer`, Design Impact, IR4-F1…F4) answered: the credential over the held process's stdin and the starter alone (P-32); DS-B3 narrows first and widens last, with a load check and a clean start; the starter sets the running release; the PC's own addresses from the desktop for recognizing Docker nodes. Re-review requested from /architecture_reviewer.
- Round 6 (SR-016, 2026-12-13): ARCH-REV-005 AR-019 (the start script only on `/mnt/[a-z]` and the AutoByteus-Shared mount point; `starter.pid` in root's own folder; `--stop` checks the pid) and AR-020 (the starter's entry) answered; P-33. Re-review requested from /architecture_reviewer.
- Review result (2026-12-13): ARCH-REV-006 `Pass` (9.95) at `1bb57fcd40`. AR-018 (Low) left for implementation in passing. The reviewer sent the implementation handoff to `/implementation_engineer`; recorded here, not repeated.
- Round 7 (SR-021, 2026-12-13): CRR-005's CR-9 (the WSL desktop's program allowlist without chrome, socat and websockify; the archive check of programs and listeners; AC-B14 explicit) and CR-10 (the Windows own window's Computer Engine card from a local fallback, with Your AutoByteus's row and Shared folders whatever the engine's state) answered; P-34. CR-8 stays with implementation. Re-review requested from /architecture_reviewer.
- Review result (2026-12-13): ARCH-REV-007 `Pass` (9.9) at `118ffd042b`. AR-021 corrected in B.5; AR-018 carried. The reviewer sent the implementation handoff to `/implementation_engineer`; recorded here, not repeated.
- Evidence Decision (2026-12-13): DEC-024 for API-REV-007's AC-B15 request; FU-792-12 added. Sent to `/api_e2e_engineer`.
- Evidence Decision (2026-12-13): DEC-025 (AC-B13 drop; AC-B3 note; FU-792-12 widened). Sent to `/api_e2e_engineer`.

## Round 8 (2026-12-13): CRR-009

- Trigger: CRR-009 at 3129fa5b26 (CR-12, CR-13, CR-14).
- Changed: DS-B2 (AutoByteus-Shared's mount point and recovery; the host flag), DS-B3a (new), DS-B5 (uid stop; Quit text), B.15, investigation P-35; SR-025.
- Classification: Large / High, unchanged. Route: `/architecture_reviewer` (Design Impact re-review). Implementation of CR-12 and CR-14 can proceed with CR-13 once the review passes.
- Review result: ARCH-REV-008 `Pass` (9.95). AR-022 corrected (B.4, B.5 Modify/Left alone, escalation trigger). Implementation handoff sent by the reviewer; recorded here, not repeated.
- IR-010 (2026-12-13): B.5 aligned (starter `server-process.mjs` portInUse for CR-14; DS-B3a web files sharedFoldersStore, SharedFoldersPanel, ComputerDialogs; WindowsServerManager logs `--stop`'s names). No behavior change.

## Round 9 (2026-12-13): CRR-011

- Trigger: CRR-011 at f220a2e3f5 (CR-15 Design Impact, CR-16 Local Fix).
- Evidence: P-36 (two probes on the PC with the test Linux; `.wslconfig` restored, all distributions Stopped).
- Changed: DS-B12 (the node's port across a stop), DS-B5 (CR-16), B.5, B.15; SR-026.
- Classification: Large / High, unchanged. Route: `/architecture_reviewer`.
- Review result: ARCH-REV-009 `Pass` (9.95). AR-023 corrected in DS-B12. Implementation handoff sent by the reviewer; recorded here, not repeated.
- IR-011 (2026-12-13): DS-B12 part 1 names every desktop transport (two sessions; one owned agent for C1 and the axios probes, destroyed client-side; no `Connection: close`); portFreeMs owner `starter-paths.mjs`. No behavior change.
- IR-011 final (2026-12-13): the private-network proxy's embedded polling joins the owned agent on Windows; B.5 lists its three files.
- Evidence Decision (2026-12-13): DEC-026 (AC-B11, Docker-mode starter). Sent to `/api_e2e_engineer`.

## Round 10 (2026-12-13): CRR-013

- Trigger: CRR-013 at bbb04e94cb (CR-17, CR-18; both Design Impact).
- Changed: DS-B2 step 0 (Windows port check), DS-B12 parts 1-2 and the waiting note, B.5, B.15; SR-029.
- Classification: Large / High. Route: `/architecture_reviewer`.
- ARCH-REV-010 `Fail` (9.77): AR-024, AR-025. Fixed in SR-030 (DS-B2 step 0); re-review requested.
- Review result: ARCH-REV-011 `Pass` (10/10). Residual written in step 0. Implementation handoff sent by the reviewer; recorded here, not repeated.
- Note for the next merge of personal (PM, 2026-12-13): autobyteus-823 (test catalog) is on personal. Merging gives 4 conflicts, plus 8 test files that `pnpm check:test-catalog` refuses until they are moved into group folders; keep this branch's deletion of `npm-before.spec.ts`. Details: `tickets/done/autobyteus-823-test-selection/handoff-summary.md` on personal (DEL-11). For `/delivery_engineer`.
- O-1 decided (2026-12-14, SR-031): Windows guidance variant. Sent to `/implementation_engineer`; `/code_reviewer` informed.
