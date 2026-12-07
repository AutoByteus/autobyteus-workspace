# Delivery / Release / Deployment Report — autobyteus-736

## Release / Publication / Deployment Scope

- Finalize the validated "Your VPN" provider and provider switch into both repositories. No release (the ticket handoff: "the extension, the catalog and the app each on the founder's word").
- `task_size` `Large`, `architectural_risk` `High`; reviewed route.

## Project Release Guide

- Release guide path and revision: `RELEASE.md` as on `origin/personal` @ `4bc91e634e`. Extensions order: the extensions repository `README.md`.
- Deviations from the guide and why: none.
- Proposed guide fixes: none.

## Handoff Summary

- Handoff summary artifact: `handoff-summary.md`
- Handoff summary status: `Updated`
- Delivery revision record: `delivery-revision-record.md`
- Current delivery revision ID: `DR-001`

## Initial Delivery Integration Refresh

- Bootstrap base reference: `origin/personal` @ `4bc91e634e`; extensions `origin/main` @ `7df8b5c`.
- Latest tracked remote base reference checked: the same, fetched 2026-12-07T23:32Z.
- Base advanced: `No`. New base commits integrated: `No`. Local checkpoint commit: `Not needed`. Integration method: `Already current`.
- Rerun plan for the integrated base commits: `Not needed — already current`.
- Delivery edits started only after the integrated state was current: `Yes`.

## Verification

- Evidence judged: `Sufficient`.
- Evidence relied on (opened, not only the report's summary), in `evidence/api-e2e/` unless said:

| Requirement | Seen in the evidence |
| --- | --- |
| REQ-001 detection | `API-W-wireguard-cases.log` V01 and `API-O-openvpn-cases.log` O01 (address, range, interface); `API-03-04-runner-probe-excerpt.txt` (two `utun` on macOS, one down and up; `wgA` on Windows) |
| REQ-002 use, off/on, different range | V01 403 → V02 200 with no restart; V06 `vpnOff` → `inUse`; V07 `vpnChanged`, `inUse: null`; O06/O06b |
| REQ-003 access code | V03, O03: the created code points to the VPN address and port |
| REQ-004 visible / found | V04, O04: the other node found with `provider` |
| REQ-005 pairing | V05, O05: both records `provider: private-network-own-vpn`, `machine: null`; V06 `PEER_UNREACHABLE` while off |
| REQ-006 switch | V09: failed after the real 60 s (`lastSwitch.at` 23:19:29.151Z), 159 of 159 client samples admitted (`API-W09-client-watch.jsonl.txt`), rolled back; V10 switched, visibility off; V11 switched to Your VPN (one 403, the first sample) |
| REQ-007 container | V00: `notAvailableHere`, `container` |
| REQ-008 removal | V12: visibility off, client refused, extension folder gone |
| Never the LAN; full tunnel (Linux) | V02, O02, V08 and `API-W08b-full-tunnel-rerun.log`: VPN client 200, LAN client 403 in a full tunnel |
| UI | `evidence/implementation/IMP-07-nodes-layout-probe/` offer and in-use cards and the switch dialog, compared with the approved VIS-005, VIS-007, VIS-040: they match; layout probe 60/60; the window-loses-the-node line by component spec (IMP-12) |
| Suites | server E2E 673 passed, 1 stale test fixed (7/7); durable tests 20/20; typecheck at baseline; whole unit, integration and web suites reused from implementation |

- API/E2E confidence 94% (target 95%), no category below 90%; the gap is the platform residuals and the stand-in overlay providers.
- Mocked: the "computers" were Linux containers; the other providers in the switch were stand-ins; the catalog was a throwaway signed one.
- Accepted unverified risks: DEC-736-06 (Windows full-tunnel recognition) and the untested scope of DEC-736-05 (the official macOS WireGuard app).
  - **Note on DEC-736-06:** its wording accepts the gap "if (a) fails", meaning the Windows runner refuses WireGuard or the tunnel. The tunnel came up, but a full tunnel could not be tried there (its kill switch would cut the runner off). I read the decision as covering this, because it names full-tunnel recognition as the untested part and says the LAN refusal holds either way; `vpn-facts.ts` confirms that an unrecognised full tunnel only narrows what is accepted. For the Solution Designer to correct if it meant otherwise.
- Not run: a switch between the real Tailscale extension and Your VPN (needs a real tailnet account).
- More evidence requested: none. User check needed: `No`.

## Release Decision

- Decision: `No release`. A release is available when the founder asks: app first, then the extension package, then the catalog entry.
- Decided by: the ticket handoff's constraint and the release guide's default.

## Docs Sync Result

- Docs sync artifact: `docs-sync-report.md`. Result: `Updated`.

## Ticket State Transition

- Ticket moved to `tickets/done/autobyteus-736-own-vpn`: `Yes`.

## Version / Tag / Release Commit

- None. No version change, no tag.

## Repository Finalization

- Bootstrap context source: `handoff.md` (target `origin/personal`; extensions from `origin/main`).
- Ticket branch: `codex/autobyteus-736-own-vpn` in both repositories.
- AutoByteus: delivery commit `2470c391b0`, pushed to the ticket branch; merged `--no-ff` as `3100da2628` (tree equal to the ticket's) and pushed to `personal` (`4bc91e634e..3100da2628`). The target had not advanced.
- Extensions: `ad34684` (with `5638867`) pushed to the ticket branch, then fast-forwarded to `main` (`7df8b5c..ad34684`). The target had not advanced.
- Gates: Secret Gate on `origin/personal..HEAD` (8 commits) and again on the merged state: pass; gitleaks on the two extension commits: no leaks; artifact hygiene and licensing: pass.
- What the pushes started: no workflow in either repository. Nothing published: the extensions releases and the `catalog` release (last updated 2026-12-06T20:14:42Z) are unchanged.
- The founder's checkouts (fast-forward only): `/Users/normy/autobyteus_org/autobyteus-workspace-superrepo` `4bc91e634e` → `3100da2628`, its 48 uncommitted entries unchanged (status hash `67b7396df539c58c`, diff hash `2e0f0d67ab5bffad` before and after); fast-forwarded once more after this record commit (result in the `Delivery Completed` message). `/Users/normy/autobyteus_org/autobyteus-extensions` `7df8b5c` → `ad34684`, clean before and after.
- Repository finalization status: `Completed` (this record is committed on top of the merge).

## Release / Publication / Deployment

- Applicable: `No`. Release/publication/deployment result: `Not required`.

## Post-Finalization Cleanup

- Ticket worktrees `autobyteus-736-own-vpn` and `autobyteus-736-extensions` under `/Users/normy/autobyteus_org/autobyteus-worktrees/`: removed (no uncommitted files other than build output, no process using them).
- Local and remote ticket branches in both repositories: deleted, after checking they were on their targets.
- No `736` container or network is left in Docker.
- Delivery's own finalize worktree, branch and `/tmp/del736`: removed right after this record commit.
- Not removed: `/tmp/736-api` and `autobyteus-736-scratch` (below).

## Release Notes Summary

- Release notes artifact: `release-notes.md` (for the release that carries this ticket). Status: `Updated`.

## Environment Or Persisted-Data Transition Notes

- Approved persisted-data decision: `Directly Usable — No Migration`.
- Delivery action required: `None`.
- Going back: the released version reads a peer row that has a provider and no machine, and reaches that peer by its plain address (`peer-store.ts` / `peer-connector.ts` on `4bc91e634e`, a code reading).

## Observations For The Coordinator

- During API/E2E's Docker run another team's container `autobyteus-cmp_d5c9c0b196` (an image tagged `739`) and three anonymous volumes disappeared. The run never named them; the founder's `autobyteus-server-0/1/2` and their volumes were unchanged (`evidence/api-e2e/API-docker-listing-before-after.txt`). Its owner may want to know.
- Left in place, not delivery's to delete: API/E2E's `/tmp/736-api` (about 20 GB; it said "kept until delivery"; it holds a throwaway catalog key) and `/Users/normy/autobyteus_org/autobyteus-worktrees/autobyteus-736-scratch` (about 1.3 GB). Their owners can remove them now.

## Final Status

- Verification complete: Yes (from evidence)
- Repository finalization complete: Yes (both repositories)
- Applicable release/deployment/rollout complete: Not required
- Applicable safe cleanup complete: Yes (delivery's temporary worktree right after this commit)
- Unresolved blocker: None
- Terminal package sent to the Solution Designer: the `Delivery Completed` message that follows this commit
