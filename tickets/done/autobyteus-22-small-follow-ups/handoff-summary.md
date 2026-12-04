# Handoff Summary — autobyteus-22 (small follow-ups: A, B, C, D.1, D.2, E)

## Status

- Delivery state: verified from the evidence. The branch is current with origin/personal `130b3056fa` and the checks rerun after the merges pass.
- The PTM gave the go-ahead on 2026-12-04, with the Mac PTM, on three conditions. Their results are in the release report: no TURN_STARTED or `origin` finding; the architecture and backend unit tests pass; the server unit suite's one failure is the base's own (FU-010). The merge plan is in `merge-plan.md`.
- Check the user owes: after the next release that carries this change, check Phone Setup for docker-8001, the Docker node added at this computer's Tailscale address (AC-D2a).
- Classification: task size `Medium`, architectural risk `High`; route `Reviewed` (architecture review ARCH-REV-002..004, code review CRR-001..003, API/E2E API-REV-001..002, test-code review CRR-004)
- Release decision: no release (CON-005; RELEASE.md default). The change ships with the next release.
- D.3: not implemented; it waits for the user's DEC-005.

## What changed

- **A:** `AUTOBYTEUS_PROVIDER_RELAY_LOGIN_TOKEN_RUNTIMES` and `…_LOGIN_TOKENS` save and list from Settings and GraphQL, checked when saved. Every other secret-pattern name is still refused (exact-name exemptions in `server-setting-secret-names.ts`).
- **B:** one shared not-signed-in error for Codex App Server, Claude Agent SDK, Grok Build and Antigravity CLI, with glossary names. A signed-out runtime ends the turn at once (Codex: no reconnect series; Antigravity: no 60 s wait). The launch check refuses a signed-out runtime as `signed_out` with the shared detail (SR-004).
- **C:** the package-folder watcher test waits on conditions. The Claude race test is unchanged.
- **D.1:** the Needs-connecting hint names `autobyteus-docker status` (with the node's port) and `access-code --name <node>`, in en and zh-CN.
- **D.2:** a container node reached at this computer's own address counts as on this computer in Phone Setup.
- **E:** `CHROME_DEVEL_SANDBOX` reaches an isolated launch, and `docs/isolated-app-instances.md` documents the sandbox-preserving launch.

## Integration

- Method: merge (two refreshes): `6baae4664f` brings in origin/personal `c0f7cfe7b0`, then `3fcfdcc0a2` brings in `02f76dacb0`. No conflicts. The last validated code commit is `e59cd3e6b5`.
- Post-integration checks: Pass (release-deployment-report.md, Rerun plan; evidence `DEL-01`..`DEL-08`).

## Verification

- Every critical acceptance criterion is proven from the evidence (release-deployment-report.md, Verification).
- AC-B6, the live same-node form: Accepted Unverified Risk (DEC-012).
- AC-D2a at this computer's Tailscale address: only the user can check it. The merge plan asks for the PTM's and the user's decision.

## Documents

- `docs-sync-report.md`, `release-deployment-report.md`, `delivery-revision-record.md`, `release-notes.md`, `merge-plan.md`
- Long-lived docs updated by delivery: `autobyteus-server-ts/docs/modules/credential_proxy.md`, `autobyteus-web/docs/settings.md`, `autobyteus-web/docs/remote_access.md`
