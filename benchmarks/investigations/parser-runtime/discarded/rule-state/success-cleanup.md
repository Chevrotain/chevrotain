# Move successful rule cleanup outside the finally block

[Patch](success-cleanup.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the original cleanup. All parse intervals include zero. The JSON CST result changed direction with recovery.

This patch retains both rule wrappers. Each wrapper cleans up after a successful call before it returns.
Only the error handler uses `finally`. This also restores the stacks after a recovery callback throws.
The [earlier direct action](../../for-human-eval/rule-arguments/inline-action.md) bypassed a nested wrapper. This version keeps the original calls.

The JSON CST median changed by −2.40% with recovery off and +1.50% with recovery on.
The duplicate cleanup code adds a maintenance cost without a consistent benefit.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.
The [nested JSON test](../../../README.md#nested-input) reached depth 781 in both parsers for both builds.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        20,790.64 |        20,786.45 | −0.13% |  −1.96% to +0.14% |  2/6 |
| screen | parse    | off      |     6 | CSS     |         6,196.46 |         6,192.43 | +0.07% |  −0.15% to +0.17% |  4/6 |
| screen | parse    | off      |     6 | ECMA5   |           941.47 |           944.81 | +0.02% |  −0.18% to +0.42% |  3/6 |
| screen | parse    | on       |     6 | JSON    |        20,547.92 |        20,642.72 | +0.10% |  −0.36% to +0.56% |  4/6 |
| screen | parse    | on       |     6 | CSS     |         5,811.31 |         5,793.04 | +0.16% |  −1.56% to +4.40% |  3/6 |
| screen | parse    | on       |     6 | ECMA5   |           887.33 |           881.36 | −0.43% |  −2.80% to +1.10% |  2/6 |
| screen | cst      | off      |     6 | JSON    |         5,990.05 |         5,832.91 | −2.40% |  −4.40% to −0.02% |  1/6 |
| screen | cst      | off      |     6 | CSS     |         2,583.57 |         2,603.31 | +0.74% |  −0.28% to +1.33% |  5/6 |
| screen | cst      | off      |     6 | ECMA5   |           469.38 |           472.12 | −0.06% | −18.55% to +1.52% |  3/6 |
| screen | cst      | on       |     6 | JSON    |         5,965.39 |         6,055.88 | +1.50% |  +0.99% to +2.39% |  6/6 |
| screen | cst      | on       |     6 | CSS     |         2,566.92 |         2,576.26 | +0.44% |  −0.09% to +0.54% |  5/6 |
| screen | cst      | on       |     6 | ECMA5   |           460.36 |           464.14 | +1.31% |  −1.53% to +1.59% |  4/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `31af5347401ea90827679a72af3b21fed33037e75fc6c7665ac82de3834e1f8f`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:21:32 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.26% | +0.21% | +0.10% |
|     2 | −0.21% | +0.13% | −0.24% |
|     3 | −3.03% | −0.10% | −0.03% |
|     4 | +0.03% | +0.11% | −0.13% |
|     5 | −0.05% | −0.21% | +0.08% |
|     6 | −0.88% | +0.03% | +0.74% |

**screen, parse, recovery on** (02:22:14 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.19% | +1.76% | +1.34% |
|     2 | −0.15% | +0.78% | −0.20% |
|     3 | +0.77% | +7.05% | −0.66% |
|     4 | +0.35% | −1.77% | −2.25% |
|     5 | +0.01% | −0.46% | +0.87% |
|     6 | −0.57% | −1.35% | −3.35% |

**screen, cst, recovery off** (02:22:55 UTC, 42.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −1.47% | −0.82% |  +1.06% |
|     2 | −4.84% | +0.62% |  −0.12% |
|     3 | −1.19% | +1.69% |  −0.27% |
|     4 | +1.15% | +0.26% |  +1.98% |
|     5 | −3.97% | +0.97% | −36.84% |
|     6 | −3.34% | +0.85% |  +0.01% |

**screen, cst, recovery on** (02:23:38 UTC, 42.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.40% | +0.46% | +1.63% |
|     2 | +1.50% | −0.40% | +1.54% |
|     3 | +2.65% | +0.43% | −1.37% |
|     4 | +2.13% | +0.47% | +1.48% |
|     5 | +0.58% | +0.21% | −1.68% |
|     6 | +1.51% | +0.61% | +1.13% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-state/success-cleanup.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
