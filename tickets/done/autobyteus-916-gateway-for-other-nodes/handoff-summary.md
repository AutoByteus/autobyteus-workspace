# autobyteus-916 · The MCP gateway's addresses for other nodes

**What changed.** The MCP Gateway page lists, under this computer's address, the https addresses other AutoByteus nodes can use (Docker on the same Mac, local network, private network), each with Copy. The example config follows the picked address. An address ends in `#cert-sha256=<fingerprint>`; our MCP client checks that certificate before it sends anything, the token included. Who may reach the gateway, and the token rule, are unchanged.

**Route.** `task_size` Medium, `architectural_risk` High, reviewed: architecture review (ARCH-REV-003 Pass), code review (CRR-002 Pass, test-code CRR-003 Pass), API/E2E (API-REV-001 Pass, 95%).

**Proof.** AC-001 to AC-006 proven; delivery verified them from the evidence. AC-007 is the beta release. No accepted unverified risk, nothing left for the user to check.

**Integrated with** `origin/personal` @ `c5a1c15c5e`, in two merges (`1879bb1ab8`, `ae8db3c52b`); no file changed on both sides. Cheap gates, both typechecks, server build and the affected tests passed: see `release-deployment-report.md`.

**Released** (2026-12-22). AutoByteus beta `v1.5.20-beta.11` (REQ-007, DEC-008); then, on the founder's added instruction, application SDK 0.6.0 and Lead Radar 1.4.0 in the applications list, so that dictation in an application's chat (autobyteus-39) reaches users. Both nodes need the beta before one can use the other's https address. The beta also carries autobyteus-39, autobyteus-902 and autobyteus-150. Still pending: the iOS upload to App Store Connect (GitHub has not given the job a Mac runner).

**For you to try:** the microphone in Lead Radar's chat with a real microphone, on the desktop and on your phone (update Lead Radar to 1.4.0, Voice Input on). It was tried only with a fake device (autobyteus-39 FU-010).

**Not checked.** A second physical computer (a Linux VM with its own address was used); a tool call from a second machine over Tailscale (the private-network row and its certificate were checked from the node's own computer); a signed desktop package; Mac Intel, Linux x64, Windows; a Docker node as the gateway.

**Known limit.** Use the gateway in one direction only between two nodes (FU-001). It is in the beta notes and in `mcp_gateway.md`.

**Known failures, not from this change.** `NAS-86` in the `others` group (autobyteus-782) and `test:native-input-history` (autobyteus-827).

**From the Lead Radar release** (not this ticket's product): its release file carries the build Mac's account name in the archive's metadata and a temporary build path in its README, as 1.3.0 already did; two of its test files were fixed without a code review.

**Follow-ups to send.** [follow-ups.md](follow-ups.md): FU-001, FU-003, FU-004. None urgent. FU-001 and FU-004 become public with this push: the repository is public and they describe an open loop and a token cached on the user's own disk.

[Delivery](release-deployment-report.md) · [Docs](docs-sync-report.md) · [Validation](api-e2e-execution-coverage-report.md) · [Release notes](release-notes.md) · [Revision record](delivery-revision-record.md)
