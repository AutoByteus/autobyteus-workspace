# Probes (autobyteus-880)

Synthetic data only. Each probe prints what happens; it does not assert the fixed behavior. Copy a probe to the place
named here, run it, and remove the copy.

| Probe | Copy to | Run |
| --- | --- | --- |
| `compaction-overrun.probe.test.ts` | `autobyteus-ts/tests/unit/memory/probe880.test.ts` | `cd autobyteus-ts && pnpm exec vitest run tests/unit/memory/probe880.test.ts --maxWorkers=1`; results in `/tmp/compaction-overrun-probe.log` (about 5 s) |
| `meter-stream-order.probe.spec.ts` | `autobyteus-web/stores/__tests__/token-usage/probe880.spec.ts` | `pnpm -C autobyteus-web exec nuxt prepare`, then `pnpm -C autobyteus-web test:nuxt stores/__tests__/token-usage/probe880.spec.ts --run --maxWorkers=2` (about 10 s) |

## Results on `90da83f64` (2026-12-19)

Compaction, one attempt (input budget 871,744, trigger 697,395, target 305,110, observed 699,687; "slack" is target minus
planned size, reserve included):

| Units | Summary characters | Calibrated summary tokens | Slack | Today | With the validator limit moved to the trigger |
| --- | --- | --- | --- | --- | --- |
| small (1,500 chars) | 10,000 / 19,631 | 4,116 / 8,056 | 499 | compacted | compacted |
| small | 30,281 | 12,411 | 499 | `post_compaction_target_exceeded` | compacted, 308,477 |
| medium (12,000 chars) | 30,281 | 12,362 | 53 | `post_compaction_target_exceeded` | compacted, 309,226 |
| large (60,000 chars) | 30,281 | 12,089 | 5,066 | compacted, 303,938 | compacted, 303,938 |

Repeated failures, observation growing by 10,000 per step: attempts at 699,687, 769,687 and 839,687 (each continues), then
the hard-input-cap attempt at 879,687, which holds the turn. No attempt between them. The sequence keeps one history and
raises only the observed size, so it shows the retry policy, not the size after a success.

Token Meter (reading 700,080, compaction, next call 245,776):

| Order of the two copies | Team card | Run summary | Team reports |
| --- | --- | --- | --- |
| member stream first, today | **700,080, no note** | 245,776 | not counted |
| Team stream first, today | 245,776 | never set | 2 |
| either order, one seen-set per stream | 245,776 | 245,776 | 2 |
