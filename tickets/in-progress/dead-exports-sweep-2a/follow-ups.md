# Follow-ups · autobyteus-143 · dead-exports-sweep-2a

No outstanding export flags in scope. Checked: the flag tool on the trial reports only the 9 kept production-used names in the touched folders (E11); the sibling `credential-proxy/provider-relays` and `credential-proxy/provider-relay-peer` folders have no flags; the remaining folders of the sweep are the planned later parts of autobyteus-98, not follow-ups of this round.

| ID | Found by (role, document) | What is wrong, where | Evidence | Why it is outside this ticket | Urgent | Suggested Task description | Sent (to, date) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| FU-001 | Implementation, IR-001 | The optional server unused-locals probe flags 55 items in 42 untouched files. For example, the nested configured-MCP adapter has an unused private `ConfiguredMcpRegistryToolAdapterDeps` at line 13. | [IMP-08](evidence/IMP-08-unused.log) with paths, lines and base comparison | These are not Round 30's 73 export flags or in the 29 modified files. The project does not gate on this option. | No | Triage the 46 non-frozen unused-local diagnostics separately from the export sweep. Check runtime and import side effects before any removal. Leave the 9 frozen diagnostics alone. | — |
