# Implementation Handoff

## Test Impact Plan

Written before the source change (base `19397e0ec8`).

| Group | Reason | Cross-cutting kind (or `—`) |
| --- | --- | --- |
| `remote-collaboration` | Peer record, its GraphQL API, the node connector, the Nodes page row and list store | — |
| `node-access` | One new owner-only mutation: who may call it | — |
| `build-release` | Only `mobileBuildChecks.spec.ts`: a new GraphQL operation (demo coverage) | 5 |
| `others` | Always | — |

Unaffected areas:

- No agent execution, run, history, tool or prompt code changes: the runtime groups and the run, conversation,
  team, org, project, memory, file, terminal, application and `ts-*` groups.
- No startup order, migration or persisted shape change (`relation` keeps its values): `server-lifecycle`, `migrations`.
- No text is added or changed: `web-shell`. `phone`: its surface sweep lives in `node-access`.

| Name Or Owner | Command | Tests Found |
| --- | --- | --- |
| `teammate`, `ownerActions`, `rowTeammate`, `unpairTeammate`, "Agents on both nodes" | `git grep -n -E … -- '*/tests/**' '*/__tests__/**' 'test-support/**'` | Node hits: `NodeRow`, `NodeSections`, `PrivateNetworkCard`, `privateNetworkNodesStore`, `nodeListStore` specs, `remote-nodes-page-probe.mjs`, `peer-directory`, `node-access-model.e2e`. Their teammate records have no entry. The other hits are agent teammates |
| `nodeListStore`, `windowNodeCollaborationConnector`, `NodeCollaborationApi`, `NodeCollaborationConnectorDependencies` | same | `nodeListStore.spec` (mocks the connector), `nodeCollaborationConnector.spec` (typed fakes), `nodeCollaborationApi.spec`, the one-click integration test |

| Test Path Or Case | Group | Decision | Behavior / AC IDs | Reason |
| --- | --- | --- | --- | --- |
| web `components/…/remote-collaboration/NodeRow.spec.ts` | remote-collaboration | Add | AC-001, AC-004, AC-005, AC-007 | An entry with a `teammate` record: the reproduction. No-entry cases stay |
| web `stores/__tests__/remote-collaboration/nodeListStore.spec.ts` | remote-collaboration | Needs Update, Add | AC-003, AC-004, AC-007 | Mock gains `markOwn`; when `ask` corrects and when not |
| web `services/nodeCollaboration/__tests__/nodeCollaborationConnector.spec.ts` | remote-collaboration | Needs Update, Add | AC-003, AC-007 | Typed fakes gain the method; which side is written |
| web `services/nodeCollaboration/__tests__/nodeCollaborationApi.spec.ts` | remote-collaboration | Add | AC-003 | The mutation at the other node |
| web `stores/__tests__/remote-collaboration/remoteCollaborationStore.spec.ts` | remote-collaboration | Add | AC-003 | This node's record replaced |
| web `tests/integration/remote-collaboration/` (new file) | remote-collaboration | Add | AC-002, AC-003, AC-006 | The page's own path against two built servers, both orders |
| server `unit/…/remote-collaboration/peer-directory.test.ts` | remote-collaboration | Add | AC-003, AC-007 | Only `relation` changes; nothing written otherwise |
| server `unit/…/remote-collaboration/pairing-settings-resolver.test.ts` | remote-collaboration | Add | AC-003 | The mutation's answer and refusal |
| server `e2e/node-access/node-access-model.e2e.test.ts` | node-access | Add | QR-001 | A peer's signed `markPeerNodeOwn` is refused |
| server `e2e/node-access/phone-list-surface.e2e.test.ts` | node-access | Add | QR-001 | The sweep refuses it to a phone; named among the owner's operations |
| web `scripts/__tests__/build-release/mobileBuildChecks.spec.ts` | build-release | Still Valid (rerun) | — | The demo lists the new operation |
| web `tests/e2e/remote-collaboration/remote-nodes-page-probe.mjs` | remote-collaboration | Still Valid (rerun) | AC-007, UC-008 | Drives Pair, Accept, Unpair and a teammate against built servers |
| `test:conversation-order` | — | Still Valid (rerun if imports reach a changed file) | — | TESTING.md |

- Electron tests not planned: no Electron file changes.
