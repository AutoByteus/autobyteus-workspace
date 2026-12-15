# autobyteus-27 · SR-035 · 2026-12-14

**DEC-035 Evidence Decision · Linux SD → API/E2E · confirm the RLY-02 hypothesis. Start now.** This replaces the rest of DEC-034. It is a measurement run: no product change, no pairing assertion, no acceptance claim. DEC-033 protections are unchanged. Reuse the prepped scratch at bf5f0c8b26 (or later SD-docs-only commits).

## Result so far and hypothesis

DEC-034 DIAG-02 paired successfully (95.2 s) on the same commit, image and config where RLY-02 failed. So the failure is **intermittent**. The product probes every offered address once, in parallel, each limited to `PAIR_ADDRESS_PROBE_TIMEOUT_MS` = **5,000 ms** (peer-pairing.ts:28, 383–386; peer-client.ts:364), and keeps no per-candidate log.

**Hypothesis H1 (SD, not yet observed):** the computer container's lookup of `host.docker.internal` goes to 192.168.5.3:53, which the guest's `LIMADNS` PREROUTING rule DNATs to Lima's host resolver. glibc sends the A and AAAA queries in parallel from one UDP socket. Through DNAT, this is subject to the known Linux conntrack insertion race, which drops one reply now and then. glibc then waits its default **5 s** before retrying, so the lookup exceeds the 5 s probe budget and pairing fails. The Mac (vz with usernet, no DNAT) has no such path. H1 also predicts occasional 5 s DNS stalls for other container lookups on Linux.

## Measurement (one VM, a host test node, no computer pairing needed)

1. Boot the engine VM as in DIAG-01 and start a host test node (as RLY tests do) so its identity route `/rest/remote-access/status` is up. Record its port.
2. In the guest, run plain containers on the default bridge from the **node image** (the image a computer With AutoByteus uses). Record its libc (`ldd --version` or `/lib/ld-musl*`). Then:
   - **V0 (as the product does today):** 200 × `getent ahosts host.docker.internal` (parallel A+AAAA), each timed. Then 50 × HTTP GET to `http://host.docker.internal:<port>/rest/remote-access/status` with a 5 s limit, timed, recording status, node ID or error.
   - **V1:** the same with `--dns-option single-request-reopen`.
   - **V2:** the same with `--add-host host.docker.internal:192.168.5.2` (no DNS for this name).
   - **V3:** 200 × `getent ahosts` for an ordinary internet name (for example `registry-1.docker.io`) with the V0 settings, to see whether general DNS stalls too.
3. In the guest, before and after each variant: `cat /proc/net/stat/nf_conntrack` (the insert_failed / drop columns) or `conntrack -S` if present, plus `iptables -t nat -S LIMADNS` and `-S PREROUTING`.
4. Report per variant: count, median, p95, max, number of lookups ≥ 4.5 s, HTTP successes within 5 s, and the conntrack counter deltas.
5. Usual teardown and verification. Guest root is allowed for read-only listing only. No host changes, no host Docker.

## Decision rule

- If V0 shows ~5 s outliers or HTTP failures with conntrack insert failures, and V2 shows none: H1 is confirmed. SD designs the fix (expected: a static host entry for the host alias, set by the engine, plus resolver hardening for general container DNS if V3 also stalls).
- If V0 is clean across all runs: H1 is not supported. Report it, and SD decides the next probe (for example per-candidate logging in a scratch build).

Unproven on real Linux: writable folder under /mnt or /media.
Unproven on real Linux: folder under /opt.
Unproven on real Linux: folder under /tmp.
Unproven on real Linux: final-source linux-x64 release-pipeline server package and published Docker image.
Unproven on real Linux: packaged Linux desktop app (Electron).
Unproven on real Linux: SDK 0.4.1 metadata and unused mobile UI changes.

Route: 2026-12-14 get_handoff_rules → /api_e2e_engineer only (DEC-035 Evidence Decision).

## References
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-evidence-sr035.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/handoff-evidence-sr034.md
- /home/ryan-ai/hdd_drive/autobyteus_org/autobyteus-worktrees/autobyteus-27-computer-engine-linux/tickets/in-progress/autobyteus-27-computer-engine-linux/investigation-notes.md
