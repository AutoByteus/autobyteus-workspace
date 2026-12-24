# API/E2E Test Progress

- Execution coverage report: `api-e2e-execution-coverage-report.md`
- Planned cases: the coverage investigation's Planned Cases (same case IDs)
- Lab: throwaway VM `av944`, folder `/private/tmp/av944.3CxTtM` on the host (limactl wrapper `tools/lc.sh`)

| Time | Case ID | Event (`Started`/`Checkpoint`/`Completed`) | Result | Note |
| --- | --- | --- | --- | --- |
| 2026-12-24 08:12 | S-00 | Started |  | Install and build in the VM (`tools/build.sh`, log `tools/build.log`) |
| 2026-12-24 08:13 | C-09 | Started |  | Launcher offline tests on the host |
| 2026-12-24 08:16 | C-09 | Completed | Pass | 75 run, 3 skipped, `evidence/API-C-09-launcher-tests.log` |
| 2026-12-24 08:21 | S-00 | Completed | Pass | Packaged linux-arm64 app and server built in the VM (packaging needed a dummy updater repository name) |
| 2026-12-24 08:40 | S-01 | Completed | Pass | `evidence/API-S-01-J-01-found-lists.log` |
| 2026-12-24 08:40 | J-01 | Completed | Pass | same log; en and zh-CN |
| 2026-12-24 08:47 | J-02 | Completed | Pass | `evidence/API-J-02-pair-local-row.log` |
| 2026-12-24 08:55 | J-04, J-05, J-03 | Completed | Pass | `evidence/API-J-03-J-04-J-05-rows-and-requests.log` |
| 2026-12-24 08:56 | J-06 | Started | | Fresh A; B makes a code; lab/j06.sh |
| 2026-12-24 08:58 | J-02 to J-07 | Checkpoint | | The lab's `tailscale0` interfaces carried no traffic; added WireGuard between them (lab/wg.sh) and reran every pairing journey. The logs hold the reruns |
| 2026-12-24 09:14 | J-06 | Completed | Pass | `evidence/API-J-06-control-then-pair.log` |
| 2026-12-24 09:16 | J-07 | Completed | Pass | `evidence/API-J-07-pair-again.log` |
| 2026-12-24 09:19 | J-08 | Completed | Pass | `evidence/API-J-08-other-network.log` |
| 2026-12-24 09:48 | J-09 | Completed | Pass | `evidence/API-J-09-add-node.log` (includes a row added by local address, then given the code) |
| 2026-12-24 09:50 | J-10 | Checkpoint | | Refusal held. The follow-up on the private row failed on a lab gap: the reused test relay only tunnels; autobyteus-network's relay also forwards plain HTTP. Added forwarding in lab/netlab.ts |
| 2026-12-24 09:56 | J-10 | Completed | Pass | `evidence/API-J-10-J-11-changed-address.log` (second run) |
| 2026-12-24 09:57 | J-11 | Completed | Pass | same log (running change) and `evidence/API-J-11-lost-goodbye.log` |
| 2026-12-24 09:58 | J-12 | Started | | Packet loss on B's link; count looks that list B |
| 2026-12-24 10:03 | J-12 | Completed | Pass | `evidence/API-J-12-packet-loss.log` |
| 2026-12-24 10:04 | J-13 | Completed | Pass | `evidence/API-J-13-container.log` |
| 2026-12-24 10:05 | J-14 | Completed | Pass | `evidence/API-J-14-macos-interfaces.log` |
| 2026-12-24 10:10 | J-02, J-09, J-10 | Checkpoint | | The first screenshots showed only the top of the page; retaken with a tall viewport, `evidence/screenshots/` |
| 2026-12-24 10:14 | J-15 | Completed | Pass | `evidence/API-J-15-unaccepted-network-code.log` |
