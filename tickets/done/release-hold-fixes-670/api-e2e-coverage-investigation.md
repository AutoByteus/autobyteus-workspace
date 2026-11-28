# API/E2E Coverage Investigation

## Package

- Ticket: autobyteus-670 (release-hold-fixes-670). Worktree `autobyteus-worktrees/release-hold-fixes-670`, branch
  `codex/release-hold-fixes-670`, base `origin/personal` `730ccd18bb`, code `e4b7fba56b`, handoff `ecb92cbbc2`.
- Upstream: requirements and design SR-001 (REQ-001, REQ-002, AC-001…003), IR-001.
- Route: Small / Low, direct. A Pass goes to `/delivery_engineer`.
- Working root: `/tmp/api670` (mine).

## Existing Coverage Found

| Area | Existing coverage | Gap |
| --- | --- | --- |
| Demo coverage list (REQ-001) | `scripts/__tests__/mobileBuildChecks.spec.ts` (source operations against the demo and the list); the demo build's own check (`scripts/mobile-build-checks.mjs`, compiled operations) | whether the phone can actually reach the operation the list now calls unreachable |
| NodeRow label (REQ-002) | the font audit; `NodeRow.spec.ts` (now pins the rem class) | the rendered size at the default Text size and how it scales |
| Preserved behaviour (AC-003) | web and Electron suites, guards, literal audit, typecheck, `check:contract-dist` | none |

## Coverage Plan

| Criteria | Case | How |
| --- | --- | --- |
| AC-001 | API-001 | a fresh `git clone --no-local` of `ecb92cbbc2`, `pnpm install --frozen-lockfile` alone, then `autobyteus-ios/scripts/prepare-demo-web.sh --build` to the end (its own check included) |
| REQ-001 reason | API-002 | the fresh demo build served statically, phone 390×844: the run list loads; a router push and an address to `/settings?section=model-routing` (where `ModelRoutingManager` sends `SetUsageLimitSwitchEnabled`) do not render the panel |
| AC-002 | API-003 | the real Nodes page (`nuxt dev` of the worktree) with a sandbox peer put into the peer store: the label's computed font-size at the Default, Large and Extra large Text sizes |
| AC-001, AC-002, AC-003 | API-004 | the three targeted specs; both guards, the literal audit, the typecheck, `check:contract-dist`; `test:nuxt --run`; `test:electron --run` with the load recorded |

No durable test change: the implementation's `NodeRow.spec.ts` assertion covers the class; the rendered and phone checks are
evidence scripts kept beside their evidence (`*.mjs.txt`).

## Fresh-start build rule

The changed paths (`autobyteus-web/demo/graphql/unreachable-operations.json`, `components/settings/nodes/NodeRow.vue`, its
spec) match no build input in TESTING.md "Fresh-start build". AC-001's fresh clone covers the one build the ticket changes:
the phone demo build.
