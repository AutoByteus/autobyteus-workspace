# autobyteus-27 · SR-040 · Closing the evidence after delivery DR-001 (DEC-039) and QR-001 for the founder (DEC-040)

- **Trigger:** /delivery_engineer DR-001 **Blocked** (W 3e91bbdf0a; base origin/personal 5b7bc71aea merged as f5f9e4695e; nothing pushed). Handoff: [handoff-summary.md](handoff-summary.md), [release-deployment-report.md](release-deployment-report.md).
- **Classification:** Evidence Decision DEC-039 → /api_e2e_engineer. DEC-040 (QR-001) is `Needs user`; the SD asked the founder directly in its own conversation. Delivery's finalization waits for both, and for the founder's merge authorization.

## DEC-039 · decided by the SD within the founder's direction (low risk)

1. **Rerun where the new base meets this ticket** (shared/reusing-test-results.md). autobyteus-344 is in the merged base:
   - Temporary computers' nodes get `AUTOBYTEUS_TEMPORARY_COMPUTER=1` (computer-container-spec.ts).
   - Kept computers' nodes install and update agent runtimes, about 2 GB, downloaded inside the computer.
   - The node image adds DeepSeek Harness (docker/Dockerfile.monorepo).

   That is exactly the computer-node path the relay suite runs inside the Linux VM, and the VM's network and disk are Linux-specific (Lima/QEMU slirp, VM disk on the HDD).
   - **Do:** rebuild the node images from the merged W. Run the relay suite RLY-01…07 once, with RLY-02's five creations and the DEC-038 same-port restart.
   - **Record for the kept computer With AutoByteus:** whether its node's runtime install started, finished or failed, and how long it took, without blocking readiness on it. Also record that relayed turns still work while the install runs.
   - **Why only this:** the folder, lifecycle, update and card results stand. Nothing in 5b7bc71aea touches the engine extension, mounts, the VM or the card, which delivery checked. If the base moves again before the merge, delivery decides where it meets the ticket, as usual.
2. **Evidence standard for the partly proven parts** (delivery item 3).

   Parts:
   - AC-005: cancelled or failed Remove; Off with a kept computer.
   - AC-010: card Confirm/Later/Cancel.
   - AC-011: idle stop of a kept computer; delete with the engine off; leftover sweep beside foreign containers; lost folder omitted.
   - AC-012: the card for Update.

   Classify each part, citing file and test name:
   - **(a) No Linux-specific code** (core in W, or the web card, unchanged by this ticket or changed only in shared form): proven by unit or integration tests run on this Linux host at the final base, plus a one-line statement of why the platform does not matter. No new VM run.
   - **(b) Linux-specific code in E** (the Linux branches of computer-engine/server/index.mjs: Lima/QEMU, the machine directory, stop and remove of the VM): proven by E's tests run on this Linux host where they exercise that branch. Otherwise it needs a live step. Fold any such step into the rerun in 1 if it is cheap and safe there; otherwise list it as **Not proven** with what it would take, and the SD will decide.
3. **One final ticket-wide result.**
   - **Report:** api-e2e-execution-coverage-report.md opens with the final round's result (API-REV-003). Its confidence table and AC proof table cover every AC and QR at the final base: item 5, the CRR-008 retest, DEC-037/038 and the rerun in 1. API-REV-001 and -002 stay as history.
   - **QR-001:** write it exactly as measured. The founder's decision is recorded separately (DEC-040).
   - **Unproven on real Linux:** list everything still unproven, including the six standing items.
4. **Preserve the evidence before any cleanup.** Copy the value-free API-15 card output (W autobyteus-web/test-results/, about 9.5 MB) and the RLY logs and JSON (ab27/harness/logs-13, about 3.2 MB) into this ticket's `evidence/` (for example `evidence/API-linux/API-15/` and `evidence/API-linux/RLY/`). Run the Secret Gate over them, and point the report at the ticket copies. Then the untracked test-results/ can go (FU-27-13).

Then hand on by your rules (code review of any test-code change, then delivery).

## DEC-040 · QR-001 · `Needs user` (asked 2026-12-14 in the SD's conversation with the founder)

- **Measured** (API-08b, API-08c, this host, VM on the HDD per DEC-007):
  - The first computer from a stopped engine was ready in 34.3 s (VM 25.9 s + computer 8.4 s) and 31.9 s (24.5 + 7.3). CEL-13 took 24.8 s (20.3 + 4.6).
  - With the engine running: 5.6 s, within the limit.
  - Limit 30 s (770 QR-001/002).
- **Why it misses:** the VM's own boot, 20–26 s on a spinning disk, dominates. The computer's part is 4.6–8.4 s.
- **Options:**
  - (A) Keep 30 s as the requirement and record Linux on an HDD host as measured over it, with a follow-up to measure on an SSD host and look at VM boot time.
  - (B) Set Linux's limit to 40 s for a stopped engine, with the running-engine 30 s unchanged.
  - (C) Hold the ticket for a design round on VM boot time.
- **SD recommendation: A.** Two of three samples are over the limit only because of the disk. The requirement stays honest, and nothing is hidden. Shortening a Lima/QEMU boot is separate work with uncertain gain and is not this port.
