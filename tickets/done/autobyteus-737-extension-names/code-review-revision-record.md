# Code Review Revision Record — autobyteus-737

## Revision Index

| Revision ID | Canonical Review Report | Entry Point / Trigger | Prior Result | Current Result | Affected Finding IDs |
| --- | --- | --- | --- | --- | --- |
| CRR-001 | `code-review-report.md` | Implementation Review, Full Review (IR-002; `462d4d0698`, `c674576c49` after `8f0de7ddeb`; extensions `390eb8d`; program `c0ab487`) | N/A (IR-001 took the direct route) | Pass | None |
| CRR-002 | `api-e2e-test-review-report.md` | Test review after API/E2E round 2 (API-REV-002; `d9a1e01bc4`) | Pass (CRR-001) | Pass | None |

### CRR-001 — Implementation Review (IR-002)

- **Result:** Pass. Large / High.
- **Server:**
  - both startup migrations follow the design's order and retry from each partial state;
  - `provider` runs from the listener stamp through the gate, the NAS-47 verifier, pairing, the connector ("`<name>` is not on"), found nodes and GraphQL;
  - the store keeps left-out rows on write.
- **Web:** installed providers only, a "Network providers" group, and "Paired over / is not on".
- **The other two repositories:** the extension's id is `private-network-tailscale` 1.1.0, with placeholder pins until the program's 0.2.0 release; the program is purely renamed to `autobyteus-tailscale`.
- **Deviations:** 1–10 accepted. Design §2 still says `requiredOnStartup: false`, a nit for the Solution Designer.
- **REQ-017:** complete, apart from the held RELEASE.md (DEC-737-12).
- **Checks:**
  - under `env -i`: 92 files and 782 tests pass;
  - no unused code in the changed source;
  - the merge is clean.
- **Held for API/E2E to observe:**
  - migration 1's failure after the rename is finished at the next start (residual risk; the docstring could say so);
  - the `#network-providers` landing.
- **Recipients:** `/api_e2e_engineer`; `/implementation_engineer` informational.

### CRR-002 — Test review after API/E2E round 2

- **Result:** Pass. The only durable change is the two-server suite: `switchProvider`, PN-09 and PN-10.
- **PN-09** isolates the provider. Both stand-ins share one caller line, so its 401 proves the NAS-47 provider check, not a machine mismatch.
- **PN-10** proves the connector refuses before the relay, and that the answer names the provider ("Network Stand-in is not on").
- **FU-737-02** (PN-08 `getRunProjection`) is confirmed as a base red. The likely fix is the sibling suites' `agentRunHistoryPage` alias.
- **Evidence:** the released-shape start and the 1.1.0 update (AC-012, AC-016) hold.
- **Nits:** a duplicate `extension()` read, and cleanup with no `try/finally`.
- **Recipient:** `/delivery_engineer`.
