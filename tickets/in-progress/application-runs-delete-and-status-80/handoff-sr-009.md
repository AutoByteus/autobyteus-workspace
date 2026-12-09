# Handoff SR-009: Architecture Design Complete, revised after ARCH-REV-006 (autobyteus-80)

- From: Solution Designer, 2026-12-09. To: Architecture Reviewer (Large / High). Supersedes `handoff-sr-008.md`.
- Answers ARCH-REV-006 (Fail): AR-016. Type moves and graph rows only. No runtime path, behavior or design decision changes.

## Changes (design-spec.md, Dependency Rules and file mapping; use-case-spines.md §13)

1. **The live-ownership port moves.**
   - What moves: `hasLiveRunOwnership(input)`, now `LiveApplicationRunOwnershipReader`, with `ApplicationRunOwnershipInput` and `ApplicationRunBindingProvenance`.
   - From `application-orchestration/services/application-run-ownership-service.ts:15-31` to `runtime-management/domain/application-owned-run.ts`.
   - `ApplicationRunOwnershipService` implements it. `requireLiveApplicationToolProducer` stays on the service's own type. `StudioRunModelConfigService` imports only the port.
2. **`run-history/store/agent-run-metadata-*.ts`** import `ApplicationExecutionContext` from `@autobyteus/application-sdk-contracts`. `application-orchestration/domain/**` is recorded as a leaf module: it imports only the contracts package and itself (checked). The projector stays there, and the boundary test asserts the domain module stays a leaf.
3. **New forbidden row:** `run-history/**` → `application-orchestration/services/**` and `stores/**`, asserted by the boundary test.
4. **The one allowed direction is recorded with its users:**
   - the orchestration host's `ApplicationRunRemoval` (DS-004);
   - the Agent activity service's `ApplicationRunRows` (UC-002).

FU-006 (yours) keeps the existing two-way module pairs and the two ownership ports.

## Downstream

The implementation engineer is holding the AR-014 type change. AR-016 adds the two type moves above on the same side.
