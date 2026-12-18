# Read the current rule ID from the stack on demand

[Patch](read-current.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the cached ID. All 12 intervals show a loss with the getter.

The [earlier caller experiment](../../for-human-eval/rule-state/caller.md) kept a cached ID and changed how the wrapper restored it.
This patch removes the cache. A getter reads the current stack slot at each use.
The getter uses slot zero after the root returns. This preserves the rule name for redundant input errors.
Reset sets that slot to `-1`.

The wrapper saves two writes per nested invocation. Each lookahead decision now needs the stack index and the array read.
An extra [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        20,096.91 |        18,546.41 | −7.85% |  −8.12% to −6.46% |  0/6 |
| screen | parse    | off      |     6 | CSS     |         5,939.63 |         5,527.02 | −7.11% |  −7.37% to −6.47% |  0/6 |
| screen | parse    | off      |     6 | ECMA5   |           901.56 |           829.21 | −7.50% |  −9.33% to −5.02% |  0/6 |
| screen | parse    | on       |     6 | JSON    |        19,762.71 |        17,984.96 | −8.92% |  −9.21% to −8.71% |  0/6 |
| screen | parse    | on       |     6 | CSS     |         5,573.15 |         5,012.15 | −9.90% | −11.01% to −9.76% |  0/6 |
| screen | parse    | on       |     6 | ECMA5   |           853.81 |           779.17 | −8.66% |  −9.22% to −8.27% |  0/6 |
| screen | cst      | off      |     6 | JSON    |         5,702.23 |         5,593.54 | −2.01% |  −3.78% to −0.16% |  1/6 |
| screen | cst      | off      |     6 | CSS     |         2,448.23 |         2,371.02 | −3.17% |  −3.84% to −2.55% |  0/6 |
| screen | cst      | off      |     6 | ECMA5   |           435.42 |           417.91 | −3.93% |  −7.13% to −3.12% |  0/6 |
| screen | cst      | on       |     6 | JSON    |         5,772.69 |         5,552.70 | −3.58% |  −9.80% to −0.41% |  1/6 |
| screen | cst      | on       |     6 | CSS     |         2,423.23 |         2,335.33 | −3.63% |  −5.09% to −2.35% |  0/6 |
| screen | cst      | on       |     6 | ECMA5   |           458.25 |           430.53 | −5.83% |  −7.47% to −2.81% |  0/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `71f03fa36bb3d6761dbb057b03be07349fc4a9edeb3d66566333f1b05e55fa1b`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (01:34:52 UTC, 42.0 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −5.54% | −7.09% | −4.41% |
|     2 | −8.19% | −7.12% | −6.94% |
|     3 | −8.05% | −6.64% | −5.63% |
|     4 | −7.98% | −6.30% | −8.98% |
|     5 | −7.38% | −7.35% | −9.67% |
|     6 | −7.72% | −7.39% | −8.05% |

**screen, parse, recovery on** (01:39:21 UTC, 42.2 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | −9.10% |  −9.77% | −8.32% |
|     2 | −9.16% |  −9.81% | −8.72% |
|     3 | −8.73% |  −9.74% | −8.67% |
|     4 | −8.74% | −10.00% | −9.71% |
|     5 | −8.68% | −11.45% | −8.22% |
|     6 | −9.26% | −10.58% | −8.65% |

**screen, cst, recovery off** (01:40:03 UTC, 42.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −1.08% | −4.17% | −3.83% |
|     2 | −2.49% | −3.28% | −3.43% |
|     3 | −4.16% | −2.19% | −5.32% |
|     4 | −1.53% | −2.91% | −2.82% |
|     5 | +0.77% | −3.51% | −4.02% |
|     6 | −3.39% | −3.06% | −8.95% |

**screen, cst, recovery on** (01:40:46 UTC, 42.5 s)

| Round |    JSON |    CSS |  ECMA5 |
| ----: | ------: | -----: | -----: |
|     1 |  −2.98% | −6.18% | −5.70% |
|     2 |  −3.10% | −3.93% | −2.32% |
|     3 |  −5.94% | −3.32% | −3.30% |
|     4 |  +2.15% | −2.81% | −6.57% |
|     5 | −13.66% | −3.99% | −5.95% |
|     6 |  −4.07% | −1.89% | −8.37% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-state/read-current.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
