# Handoff — Release Requested: beta from `personal` (2026-12-06)

- **Request (the founder, in the Solution Designer's conversation, 2026-12-06), his words:** "lets release now first" and "basically do a beta release from the original personal". This answered the Solution Designer's proposal to release autobyteus-737 step by step as a beta (yes), with 736 continuing in parallel.
- **Requested by:** the founder (user), through `/solution_designer`.
- **Kind:** beta. The version per RELEASE.md: the last tag is `v1.5.15-beta.11` (2026-12-06 07:18Z), so presumably `v1.5.15-beta.12`. Delivery confirms it with the guide.
- **Base:** `origin/personal` @ `9c35e34df8`. It has 97 commits since `v1.5.15-beta.11`, among them autobyteus-737 (merge `64ba10aa8e`), autobyteus-741 (merge `900a8685d3`) and the RELEASE.md update `9c35e34df8`.
- **Workspace:** `/Users/normy/autobyteus_org/autobyteus-worktrees/release-beta-20261206`, branch `task/release-beta-20261206` (no change; for this handoff file only). Per RELEASE.md, delivery creates `finalize/<name>` from `origin/personal` for the release commit.
- **Include:** everything merged on `personal`. **Leave out:** nothing named.

## autobyteus-737's release steps are part of this beta

autobyteus-737's release steps are part of this beta, in DEC-737-13's order (RELEASE.md "AutoByteus Tailscale program"; `tickets/done/autobyteus-737-extension-names/release-deployment-report.md`, steps 1–7):

1. **Rename the GitHub repository** `AutoByteus/autobyteus-network` → `AutoByteus/autobyteus-tailscale`. It is public and awkward to undo. **STOP before this step:** the Solution Designer asked the founder for an explicit yes in the same message as this handoff and passes it on. Do not rename without it.
2. Program `v0.2.0` (`release.yml`, by hand, after green CI on the release commit).
3. Fill `PROGRAM_SHA256` from that release's `SHA256SUMS` and commit it in the extensions repository.
4. Package `private-network-tailscale-v1.1.0`. Do not list it in any catalog yet.
5. **The app beta**, with 737's release notes: no rollback after the migrations, and the DEC-737-13 line for users on older apps.
6. **The catalog, immediately after, in the same session.** Its description carries the same line. "Release the catalog" runs only after step 4.
7. Update the founder's three Docker nodes (`autobyteus-server-0/1/2`) promptly. This is the first real-tailnet proof of 737's migration (R-2). It is his nodes, so do it only as the release guide allows and as his word covers. If unsure, report and ask through the Solution Designer.

- **Constraints:**
  - RELEASE.md and TESTING.md apply;
  - no signing key is touched or printed;
  - release copy rules: no internal ticket numbers in the notes;
  - Docker only with the founder's word for his nodes (step 7);
  - one result.
- **Open, known:** autobyteus-745 (FU-737-02, PN-08 is red on the base). It is gated `RUN_AGY_FAILURE_E2E=1` and is not part of the default suites; delivery decides with the guide whether it touches the release checks.
- **Route:** `Release Requested` → `/delivery_engineer`, 2026-12-06. Expected back: `Delivery Completed` with the release report.
- **Route recorded:** `/delivery_engineer`, 2026-12-06 (Release Requested). The founder was asked for an explicit yes on the repository rename (step 1) in the same turn.
