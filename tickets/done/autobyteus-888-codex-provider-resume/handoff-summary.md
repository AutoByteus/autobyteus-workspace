# Runtime sign-in and Codex session recovery — autobyteus-888

Approved SR-006, Medium / Low, direct. IR-001, API-REV-001 Pass 97.3%, DR-001. Architecture, source and test review N/A on this route. The older account-switch proposal and its review are withdrawn. Merged personal 2591938857 into 8db525d4ee at d1911b33fa; [integrated gates and evidence](release-deployment-report.md) pass for AC-015–024.

- On non-relayed nodes, Codex, Claude, Antigravity and Grok use their own sign-ins, never a choice of Key Vault key. The Account column still supports the existing sign-in actions. Only local DeepSeek Harness exposes a key label or problem. Native provider keys and peer routing stay intact.
- A saved Codex thread that cannot use its provider renews once, with a work-journal handover in the same run. A key-started Claude session continues without a marker. Ordinary network and authentication errors are not renewals.
- Ship server and web together. No new migration or manual cleanup. Old beta choices are ignored; incomplete saved-key migration removes the old Claude mode without copying it. See [future user actions](release-notes.md).
- Finalize to personal only. No release, live repair, restart or user-data change. Evidence includes a signed-in Terra case and synthetic Claude replies, not a paid Anthropic call or a live peer account. [Follow-ups](follow-ups.md): FU-001 withdrawn; FU-002 belongs to the future multiple-account design; FU-003 is the known 827 B architecture test failure.

Merged into personal as 5d9ba16204 and pushed. This is a source change, not an update to the running app.
