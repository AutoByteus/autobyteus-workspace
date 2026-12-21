# Key Vault part 2 — autobyteus-779

Large / High, reviewed. Requirements through the beta decision and DEC-043–045; design SR-036, ARCH-REV-008, IR-007, CRR-011 Pass 10, API-REV-007 Pass 96% for beta, CRR-012 retained test Pass. DR-001 resolved; DR-002 integrated 61c1561f6d in 5bbd16bd20.

- Settings → Key Vault: labelled keys, selection per node, owner-managed local secrets, optional HTTPS sharing with revocable access. Sharing trusts clients with every keyring, not just one key. No silent local fallback. Active runs hold their selection; replacement applies to new runs. The MCP gateway reconnects on next use.
- Four runtime authentication choices via Agent Runtimes, scoped proxy passes and key-specific failure messages. Narrow Settings layout. Tests use an HTTPS address plus private grant; the test folder/edit path is retired.
- Startup indexes saved keys as Default without rewriting them. Do not downgrade. See [release notes](release-notes.md) for node updates and Claude sign-in changes.
- [Delivery report](release-deployment-report.md) records evidence and release status. One beta shipped; no stable. Claude and Antigravity API-key tool calls, live Antigravity relay and GitHub connection are not proven (DEC-043/044/045). No physical home network or keyboard claim. See [follow-ups](follow-ups.md) FU-001–008, including separate test node retirement; the old vault and temporary node are not delivery cleanup.

**AC-022 passed.** Merged 459c27f0f4 on personal; [v1.5.20-beta.5](https://github.com/AutoByteus/autobyteus-workspace/releases/tag/v1.5.20-beta.5) at 60e7d2903e. All four workflows passed. Verified 30 release files, Docker amd64/arm64 and user actions. The beta.4 server upgrade preserved all 21 synthetic encrypted records across two starts, with 17 Default selections. Update every sharing and receiving node. Check Claude sign-in if you previously relied on an inherited key in auto mode.
