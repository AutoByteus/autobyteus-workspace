# Implementation Revision Record — application-configuration-follow-ups (autobyteus-39)

The current code and `implementation-handoff.md` remain authoritative. This record locates the baseline and each later delta.

## Revision Index

| Revision ID | Triggering Role / Report / Round | Finding IDs | Classification | Related Revision IDs | Result |
| --- | --- | --- | --- | --- | --- |
| IR-001 | Architecture reviewer, `design-review-report.md` ARCH-REV-001 (Pass), Round A initial implementation | N/A (notes N-1, N-2, N-3 applied) | `Initial Baseline` | SR-001, SR-002; ARCH-REV-001; CRR `N/A`; API-REV `N/A`; DR `N/A` | Round A (REQ-001…REQ-007) implemented; checks IMP-01…IMP-11; routed to Code Review (Medium / High) |

## Revision Entries

### IR-001 — Round A: application pages isolated from the node

- Triggering role, report path, and round: Architecture reviewer, `design-review-report.md`, ARCH-REV-001 (Pass on SR-002).
- Triggering finding IDs: N/A. Review notes applied: N-1 (the token owner goes to the REST and WebSocket page plugins only), N-2 (docs synced), N-3 (admission table tests through the origin hook and the CORS grant; bad-token upgrade; gated page WebSockets), the handshake note (a second ready after bootstrap is ignored) and the `OPTIONS` note (admission reads the path for every `OPTIONS`).
- Classification: `Initial Baseline`.
- Prior authoritative result: N/A.
- Current authoritative result: the design spec's Change Sequence 1-4 is implemented on `codex/application-configuration-follow-ups`; `task_size` `Medium`, `architectural_risk` `High` confirmed.
- Related solution revision IDs: SR-001, SR-002. Architecture review: ARCH-REV-001. Code review, API/E2E, delivery: N/A.
- Why recorded: first implementation round of Round A.
- Approved behavior or requirement IDs affected: BEH-001…BEH-004; REQ-001…REQ-007; AC-001…AC-008 (implementation-scoped checks; the Electron and maintained-app proof is API/E2E's).
- Implementation delta:
  1. Server: `ApplicationPageTokens` (HMAC per application, per process); `application-page-origin.ts` (`admitsApplicationPageOrigin`: route pattern, path for `OPTIONS`) used by one `isOriginAllowed` decision in `node-access-plugin.ts` for the origin hook and the CORS delegator; page REST plugin (descriptor route `GET /rest/applications/:id/page`, token hook, assets with the sandbox policy, backend routes moved under the page base); page WebSocket plugin (the three WebSockets under the page base, same hook); redaction of the token segment; the sandbox CSP on page assets, icon assets and `routes/*` responses (set last); `entryHtmlAssetPath` removed from the bundle model, service, provider and GraphQL type; `getEntryHtmlRelativePath` added to the runtime's asset REST contract; `build-studio-server.ts` creates the token owner (file stays at 503 lines).
  2. Web: `ApplicationSurface` fetches the page descriptor before committing a launch (loading and failure states, retry refetches), builds the transport from `pagePath`, no origin compare; `ApplicationIframeHost` sandboxes the iframe, accepts ready only from its window with origin `"null"`, posts the bootstrap to `*`, and logs no src; the descriptor carries `pagePath` and loses `expectedIframeOrigin`; `entryHtmlAssetPath` removed from the query, store and generated types; the unused `iframeLoad` emit, `resolveApplicationAssetOrigin` and `doesApplicationHostOriginMatch` re-export removed.
  3. Tests: new `application-pages.test.ts` (NAS-18, NAS-47…NAS-50), `application-page-origin.test.ts`, redaction case; existing integration, E2E and web specs moved to the page paths (via the page plugins and the descriptor route); web e2e probe updated.
  4. Docs: node access model (gate row, Application pages section, NAS-18 rewritten, NAS-47…NAS-50, NA-8 status, state table), `remote_access.md`, `application_backend_api_gateway.md`, server `applications.md`, web `applications.md`, `application-bundle-iframe-contract.md`, `custom-application-development.md`, `GLOSSARY.md` (Applications).
- Changed files or areas: see "Key Files Or Areas" in `implementation-handoff.md`.
- Local validation and result: Checks Run IMP-01…IMP-11 in the handoff.
- Next recipient or routing: `/code_reviewer` (architectural risk High), per `get_handoff_rules`.
- Remaining limitations or risks: see "Known Risks" in the handoff.
