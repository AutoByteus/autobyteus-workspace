# autobyteus-27 · SR-034 · 2026-12-14

**DEC-034 Evidence Decision · Linux SD → API/E2E · RLY-02 pairing diagnostic. Start now.** The founder directed SD to own the design until a node computer pairs on Linux (conversation, 2026-12-14). This is a diagnostic to choose the fix. No product change and no acceptance claim. DEC-033 isolation and storage rules are unchanged.

## Why

API-13 RLY-02 failed with `PAIR_ADDRESS_UNREACHABLE`: the computer's node, in a guest container on Docker's default bridge, reached none of the host node's offered addresses. With the host node on loopback, the only workable candidate is `host.docker.internal:<port>`. That depends on Lima's hostResolver (`host.docker.internal → host.lima.internal` = slirp gateway 192.168.5.2 → host loopback) and on the pinned Lima's `LIMADNS` DNAT in PREROUTING. See [L49](investigation-notes.md). The failing step is unknown.

## Diagnostic (one run, same protections as DEC-033)

1. Reproduce RLY-02's state on a fresh candidate: engine installed, node images loaded, one computer With AutoByteus created. Before it pairs (or right after the refusal), **hold teardown** long enough to record the steps below. For this run only, stop filtering "pairing" lines in `keepOutput()` (scratch change; record it). Record the exact candidate list the host offered and each probe's outcome and error (DNS, connect, timeout, wrong node).
2. **Inside the computer's container** (docker exec), record:
   - `cat /etc/resolv.conf`
   - `getent hosts host.docker.internal host.lima.internal`
   - an HTTP request to the host node's identity route at `host.docker.internal:<port>`, then at `192.168.5.2:<port>`, then at `host.lima.internal:<port>`, each with status, body (node ID) or exact error and elapsed time
   - the probe timeout the product uses (`PAIR_ADDRESS_PROBE_TIMEOUT_MS`), for comparison
3. **In the guest itself** (limactl shell, root not needed except iptables listing): the same `getent` and HTTP requests; `/etc/resolv.conf` and `/run/systemd/resolve/resolv.conf`; `iptables -t nat -S LIMADNS`, `-S PREROUTING`, `-S POSTROUTING`; and `nft list ruleset | head -100` if Docker uses nftables.
4. On the host: the host node's listen address and port, and whether it accepts its identity route from 127.0.0.1 without a credential.
5. Tear down as usual and verify. No host changes, no host Docker, synthetic provider only (DEC-017/018).

## Report to SD

One table: each step × (container, guest) → result. Plus the offered candidates and probe errors, and the evidence paths. No fix and no rerun of RLY-03…07 or item 5 until SD's design decision.

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

Route: 2026-12-14 get_handoff_rules → /api_e2e_engineer only (DEC-034 Evidence Decision).

## References
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-evidence-sr034.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-evidence-sr033.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/evidence/API-linux/API-13-results.txt
