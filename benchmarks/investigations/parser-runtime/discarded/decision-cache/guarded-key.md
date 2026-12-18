# Use a separate key for fractional occurrences

[Patch](guarded-key.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the two indexes. The correction passed the collision test, but JSON CST throughput fell 1.25% with recovery off.

The [flat array](flat-array.md) assigned one index to two decisions.
This correction uses a record per method. It keeps the numeric key for integers and uses `occurrence:rule` for other indexes.
The patch includes a regression test. Both parser types also passed the [fractional index test](flat-array.md#fractional-index-test).

The ECMA5 parse gain reached 1.32% with recovery off and 1.35% with recovery on over 24 pairs.
The JSON CST loss occurred in both execution orders and both recovery modes.
An additional 24 pairs with a 900 ms warmup and nine 200 ms batches gave −0.90% with recovery off.
That interval includes zero. The matching control gave −0.29%.
The [occurrence-first cache](../../for-human-eval/decision-cache/occurrence-first.md) uses less code and avoids the arithmetic key.

The [cache size test](../../../README.md#decision-cache-size) gave a smaller estimate than the reference on all four grammars.
The [192 occurrence cases](../../../README.md#occurrence-indexes), 16 gate cases and [384 repetition cases](../../../README.md#repetition-gates) passed.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../repetition-recovery/matched-separator.md) matched the reference.
The [nested input test](../../../README.md#nested-input) reached depth 781 in both parser types.

The package passed 795 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |       95% interval |  Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | -----------------: | ----: |
| screen | parse    | off      |     6 | JSON    |        21,234.72 |        21,432.71 | +0.97% |   +0.69% to +1.62% |   6/6 |
| screen | parse    | off      |     6 | CSS     |         6,306.66 |         6,338.64 | +0.48% |   +0.31% to +0.95% |   6/6 |
| screen | parse    | off      |     6 | ECMA5   |           967.84 |           976.14 | +0.90% |   +0.71% to +1.80% |   6/6 |
| screen | parse    | on       |     6 | JSON    |        20,904.88 |        21,224.54 | +1.36% |   +1.23% to +1.54% |   6/6 |
| screen | parse    | on       |     6 | CSS     |         5,901.86 |         5,936.60 | +0.69% |   −0.29% to +0.85% |   5/6 |
| screen | parse    | on       |     6 | ECMA5   |           920.52 |           937.16 | +1.67% |   +1.21% to +2.37% |   6/6 |
| screen | cst      | off      |     6 | JSON    |         6,141.36 |         6,082.36 | −0.96% |   −2.49% to +2.61% |   2/6 |
| screen | cst      | off      |     6 | CSS     |         2,629.11 |         2,642.72 | +0.52% |   −0.18% to +1.27% |   5/6 |
| screen | cst      | off      |     6 | ECMA5   |           475.43 |           476.39 | +0.20% |   −0.81% to +0.56% |   4/6 |
| screen | cst      | on       |     6 | JSON    |         6,103.67 |         6,074.27 | +0.23% |   −2.18% to +1.83% |   4/6 |
| screen | cst      | on       |     6 | CSS     |         2,583.30 |         2,617.20 | +1.28% |   +0.77% to +2.34% |   6/6 |
| screen | cst      | on       |     6 | ECMA5   |           462.85 |           462.51 | −0.01% | −16.23% to +53.97% |   3/6 |
| repeat | parse    | off      |    24 | JSON    |        21,195.58 |        21,391.57 | +1.03% |   +0.58% to +1.15% | 22/24 |
| repeat | parse    | off      |    24 | CSS     |         6,291.83 |         6,333.54 | +0.51% |   +0.40% to +0.72% | 21/24 |
| repeat | parse    | off      |    24 | ECMA5   |           964.10 |           976.60 | +1.32% |   +0.90% to +1.73% | 24/24 |
| repeat | parse    | on       |    24 | JSON    |        20,757.12 |        20,986.20 | +0.96% |   +0.66% to +1.47% | 23/24 |
| repeat | parse    | on       |    24 | CSS     |         5,939.89 |         5,927.44 | −0.05% |   −0.62% to +0.52% | 11/24 |
| repeat | parse    | on       |    24 | ECMA5   |           919.27 |           932.72 | +1.35% |   +1.13% to +1.52% | 22/24 |
| repeat | cst      | off      |    24 | JSON    |         6,068.64 |         6,013.28 | −1.25% |   −1.88% to −0.42% |  6/24 |
| repeat | cst      | off      |    24 | CSS     |         2,598.89 |         2,624.72 | +0.71% |   +0.50% to +1.19% | 23/24 |
| repeat | cst      | off      |    24 | ECMA5   |           474.24 |           473.94 | −0.14% |   −0.39% to +0.63% | 10/24 |
| repeat | cst      | on       |    24 | JSON    |         6,118.14 |         6,091.86 | −0.61% |   −1.17% to −0.04% |  7/24 |
| repeat | cst      | on       |    24 | CSS     |         2,570.14 |         2,605.12 | +1.25% |   +0.80% to +1.71% | 21/24 |
| repeat | cst      | on       |    24 | ECMA5   |           461.15 |           464.29 | +0.25% |   −0.02% to +1.00% | 16/24 |
| long   | cst      | off      |    24 | JSON    |         6,085.06 |         6,034.68 | −0.90% |   −1.74% to +0.02% |  8/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `92e9c3a7fe0793d127d78395bbf9bba0096b52b38c4ba2ac43fdfc07925c6861`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (05:20:29 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.03% | +0.55% | +0.99% |
|     2 | +0.86% | +0.43% | +0.62% |
|     3 | +0.53% | +0.41% | +0.81% |
|     4 | +1.02% | +0.20% | +1.28% |
|     5 | +2.22% | +1.35% | +2.31% |
|     6 | +0.92% | +0.53% | +0.79% |

**screen, parse, recovery on** (05:21:10 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.58% | +0.79% | +1.55% |
|     2 | +1.50% | −0.99% | +0.92% |
|     3 | +1.36% | +0.61% | +1.50% |
|     4 | +1.35% | +0.92% | +2.62% |
|     5 | +1.31% | +0.40% | +2.13% |
|     6 | +1.16% | +0.77% | +1.79% |

**screen, cst, recovery off** (05:21:52 UTC, 42.0 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −2.37% | +0.43% | −0.86% |
|     2 | +3.93% | −0.41% | −0.75% |
|     3 | +1.29% | +1.70% | +0.38% |
|     4 | −0.27% | +0.05% | +0.48% |
|     5 | −2.60% | +0.61% | +0.02% |
|     6 | −1.65% | +0.83% | +0.63% |

**screen, cst, recovery on** (05:22:34 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +2.55% | +3.25% | +46.91% |
|     2 | −2.60% | +1.23% |  +0.73% |
|     3 | −1.75% | +0.64% | +61.02% |
|     4 | +0.07% | +1.33% | −31.41% |
|     5 | +0.39% | +0.89% |  −1.04% |
|     6 | +1.10% | +1.44% |  −0.75% |

**repeat, parse, recovery off** (05:24:09 UTC, 163.8 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.15% | +0.62% | +0.67% |
|     2 | +0.87% | +0.52% | +0.65% |
|     3 | +1.24% | +0.33% | +0.90% |
|     4 | +1.15% | +0.08% | +1.83% |
|     5 | +1.05% | +0.50% | +0.85% |
|     6 | +1.24% | +0.40% | +1.02% |
|     7 | +0.46% | +0.77% | +1.64% |
|     8 | +0.37% | +1.10% | +1.88% |
|     9 | +0.77% | −0.12% | +2.01% |
|    10 | +0.02% | +2.41% | +1.14% |
|    11 | +0.50% | +1.28% | +2.84% |
|    12 | +0.95% | +1.03% | +3.05% |
|    13 | +1.53% | −0.46% | +0.66% |
|    14 | +1.16% | +0.44% | +1.49% |
|    15 | −0.16% | +0.45% | +0.83% |
|    16 | +0.58% | +1.08% | +1.01% |
|    17 | +0.56% | +0.62% | +0.14% |
|    18 | −2.11% | +0.72% | +1.62% |
|    19 | +2.71% | +0.56% | +1.73% |
|    20 | +1.16% | −0.17% | +0.80% |
|    21 | +3.51% | +0.46% | +1.56% |
|    22 | +1.03% | +0.96% | +0.93% |
|    23 | +1.12% | +0.31% | +3.06% |
|    24 | +1.04% | +0.27% | +2.10% |

**repeat, parse, recovery on** (05:26:53 UTC, 164.0 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.47% | −1.10% | +1.02% |
|     2 | +0.71% | −0.79% | +1.51% |
|     3 | +0.66% | +1.44% | +1.18% |
|     4 | +2.33% | +0.46% | +1.52% |
|     5 | +1.21% | −1.37% | +1.27% |
|     6 | +0.59% | +1.90% | +0.81% |
|     7 | +0.19% | +5.02% | +1.61% |
|     8 | +1.37% | +1.15% | +1.13% |
|     9 | +0.50% | −0.06% | −0.08% |
|    10 | +2.19% | −1.57% | +1.43% |
|    11 | +1.02% | +1.30% | +1.87% |
|    12 | +0.04% | −0.54% | +1.43% |
|    13 | +0.68% | −1.75% | +1.96% |
|    14 | +0.68% | +0.22% | +1.51% |
|    15 | +2.59% | −0.05% | +2.13% |
|    16 | −0.02% | −0.09% | +1.01% |
|    17 | +1.48% | +0.85% | −1.36% |
|    18 | +0.44% | −1.17% | +1.25% |
|    19 | +1.23% | +0.83% | +2.16% |
|    20 | +0.07% | +0.52% | +1.16% |
|    21 | +1.74% | +0.38% | +1.98% |
|    22 | +3.05% | −1.44% | +2.76% |
|    23 | +0.91% | −0.40% | +0.87% |
|    24 | +2.98% | −0.62% | +0.86% |

**repeat, cst, recovery off** (05:29:37 UTC, 166.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −3.60% | +0.21% | +0.73% |
|     2 | −1.33% | +2.43% | −0.53% |
|     3 | −1.88% | +0.78% | −0.11% |
|     4 | +1.79% | +1.18% | +1.23% |
|     5 | −1.38% | +2.68% | −1.69% |
|     6 | −0.53% | +0.92% | −0.39% |
|     7 | +0.05% | +0.55% | +1.53% |
|     8 | −1.16% | +0.11% | −0.17% |
|     9 | −0.13% | +0.43% | +0.30% |
|    10 | −2.00% | +1.23% | +0.13% |
|    11 | −2.78% | +0.50% | −0.47% |
|    12 | −1.80% | +0.68% | −0.37% |
|    13 | −1.92% | +0.30% | +0.90% |
|    14 | −0.42% | −0.51% | +2.17% |
|    15 | −2.34% | +0.56% | −0.83% |
|    16 | +0.09% | +0.12% | −1.54% |
|    17 | −0.93% | +1.95% | −0.79% |
|    18 | +0.10% | +1.78% | +1.32% |
|    19 | −1.56% | +1.19% | −0.38% |
|    20 | −2.25% | +2.60% | −0.36% |
|    21 | +1.02% | +1.65% | +0.63% |
|    22 | −0.52% | +0.37% | −0.04% |
|    23 | +0.23% | +0.75% | +0.76% |
|    24 | −2.46% | +0.64% | −0.50% |

**repeat, cst, recovery on** (05:33:09 UTC, 166.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −1.87% | +0.86% |  +0.17% |
|     2 | −0.75% | +1.00% |  +1.33% |
|     3 | −2.72% | +2.43% |  −1.13% |
|     4 | −3.98% | +0.59% |  −1.59% |
|     5 | +0.16% | +0.47% |  +0.10% |
|     6 | −1.00% | +1.65% |  +1.23% |
|     7 | −0.04% | +0.74% |  −0.31% |
|     8 | −1.32% | +3.18% |  −1.40% |
|     9 | −1.17% | +1.79% |  +1.71% |
|    10 | +1.10% | +1.71% |  +0.32% |
|    11 | −1.05% | +3.44% | −31.98% |
|    12 | −0.30% | +2.11% |  +0.86% |
|    13 | −2.04% | +1.12% |  +0.76% |
|    14 | −1.35% | +1.37% |  +0.07% |
|    15 | −0.19% | +1.62% |  +0.07% |
|    16 | −0.47% | +1.97% | +47.10% |
|    17 | +1.55% | −0.28% |  −0.23% |
|    18 | +0.97% | +0.80% |  +1.02% |
|    19 | −0.94% | +0.70% |  +1.03% |
|    20 | −0.12% | +1.52% |  +1.00% |
|    21 | +1.96% | −0.14% |  +0.77% |
|    22 | +1.09% | −0.23% | −29.62% |
|    23 | −1.30% | +0.87% |  −0.02% |
|    24 | +0.54% | +1.72% |  +1.50% |

**long, cst, recovery off** (05:35:55 UTC, 134.9 s)

| Round |   JSON |
| ----: | -----: |
|     1 | −1.90% |
|     2 | +0.21% |
|     3 | −0.40% |
|     4 | +0.02% |
|     5 | −1.57% |
|     6 | −0.25% |
|     7 | +1.04% |
|     8 | +0.19% |
|     9 | −0.75% |
|    10 | −1.86% |
|    11 | −0.07% |
|    12 | −1.75% |
|    13 | +2.18% |
|    14 | −1.74% |
|    15 | −1.15% |
|    16 | −2.15% |
|    17 | +0.44% |
|    18 | −1.04% |
|    19 | +0.43% |
|    20 | +1.72% |
|    21 | −2.23% |
|    22 | −3.00% |
|    23 | −1.19% |
|    24 | −2.80% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/decision-cache/guarded-key.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --grammar json --rounds 24 --warmup-ms 900 --batch-ms 200 --batches 9
cd ../..
```
