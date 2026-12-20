# Follow-ups · autobyteus-143 · dead-exports-sweep-2a

| ID | Urgency | Finding | Evidence | Owner | Sent |
| --- | --- | --- | --- | --- | --- |
| FU-001 | Not urgent (dead surface; no test fails, no risk) | The subfolders of Round 32's folders carry 16 dead-export flags this round leaves alone: `S/src/credential-proxy/provider-relays/` 10 (8 UNUSED-EXPORT, 2 TEST-ONLY), `S/src/credential-proxy/provider-relay-peer/` 3 (UNUSED-EXPORT), `S/src/agent-tools/mcp/configured-mcp/` 3 (UNUSED-EXPORT); `S/src/config` has none. Each needs the same repo-wide verification as this round's flags before removal. SR-002 first wrote that the `credential-proxy` subfolders have no flags: `/tmp/r30-dead.sh` scans only `<folder>/*.ts`, so that check scanned no file (SR-003). | `evidence/SD-02-subfolder-flags.log` | Solution Designer: a later part of the dead-exports sweep (autobyteus-98) | Pending (sent with this round's receipt) |
