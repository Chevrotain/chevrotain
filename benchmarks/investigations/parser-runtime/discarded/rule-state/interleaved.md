# Store each rule ID beside its occurrence

[Patch](interleaved.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Discard this layout. It improved CSS across all four modes, but JSON CST throughput fell 1.34% with recovery off.

The reference writes one entry to each of two arrays on every rule call.
The patch writes the ID and occurrence into consecutive slots of one array. Both values retain their full numeric range.
The parser still caches the current rule ID. Error reporting now copies every second entry to obtain the occurrence stack.
Backtracking saves both entries at each depth.

The 24-pair repeat showed a 1.18% JSON parse gain and a 1.31% CSS parse gain with recovery off.
The JSON CST loss also repeated. Its interval was −2.64% to −0.92%.
All four ECMA5 intervals included zero in the repeat.

The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.
The [nested JSON test](../../../README.md#nested-input) reached depth 781 in both parsers for both builds.
The patch removes an internal array. Extensions that read `RULE_OCCURRENCE_STACK` need a separate review.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval |  Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ----: |
| screen | parse    | off      |     6 | JSON    |        21,160.81 |        21,204.76 | +1.04% |  −1.34% to +1.53% |   4/6 |
| screen | parse    | off      |     6 | CSS     |         6,267.85 |         6,383.21 | +1.78% |  +1.25% to +3.36% |   6/6 |
| screen | parse    | off      |     6 | ECMA5   |           965.50 |           963.35 | −0.26% |  −1.04% to +0.38% |   2/6 |
| screen | parse    | on       |     6 | JSON    |        20,891.04 |        21,041.33 | +1.00% |  +0.55% to +2.96% |   6/6 |
| screen | parse    | on       |     6 | CSS     |         5,952.83 |         6,026.85 | +1.25% |  +0.50% to +1.73% |   6/6 |
| screen | parse    | on       |     6 | ECMA5   |           918.55 |           923.20 | +0.47% |  −0.23% to +1.21% |   4/6 |
| screen | cst      | off      |     6 | JSON    |         6,102.54 |         6,026.21 | −1.41% |  −2.34% to −0.21% |   1/6 |
| screen | cst      | off      |     6 | CSS     |         2,642.75 |         2,644.64 | +0.26% |  −1.36% to +1.73% |   4/6 |
| screen | cst      | off      |     6 | ECMA5   |           473.05 |           476.99 | +0.65% |  +0.03% to +1.64% |   5/6 |
| screen | cst      | on       |     6 | JSON    |         6,137.05 |         6,105.14 | −0.35% |  −2.94% to +0.79% |   1/6 |
| screen | cst      | on       |     6 | CSS     |         2,596.75 |         2,609.39 | +0.64% |  +0.29% to +1.48% |   6/6 |
| screen | cst      | on       |     6 | ECMA5   |           464.43 |           470.13 | +0.97% | +0.31% to +24.09% |   6/6 |
| repeat | parse    | off      |    24 | JSON    |        21,177.76 |        21,407.71 | +1.18% |  +0.98% to +1.43% | 24/24 |
| repeat | parse    | off      |    24 | CSS     |         6,298.84 |         6,383.67 | +1.31% |  +1.13% to +1.52% | 23/24 |
| repeat | parse    | off      |    24 | ECMA5   |           964.22 |           967.03 | +0.39% |  −0.04% to +0.53% | 16/24 |
| repeat | cst      | off      |    24 | JSON    |         6,101.37 |         5,985.06 | −1.34% |  −2.64% to −0.92% |  3/24 |
| repeat | cst      | off      |    24 | CSS     |         2,631.48 |         2,670.11 | +1.29% |  +0.68% to +1.79% | 22/24 |
| repeat | cst      | off      |    24 | ECMA5   |           474.73 |           477.40 | +0.47% |  −0.05% to +1.16% | 15/24 |
| repeat | parse    | on       |    24 | JSON    |        20,884.69 |        21,069.24 | +0.97% |  +0.52% to +1.03% | 23/24 |
| repeat | parse    | on       |    24 | CSS     |         5,911.26 |         6,024.81 | +1.90% |  +1.37% to +2.13% | 23/24 |
| repeat | parse    | on       |    24 | ECMA5   |           899.44 |           902.17 | +0.47% |  −0.01% to +1.28% | 16/24 |
| repeat | cst      | on       |    24 | JSON    |         6,009.68 |         6,024.49 | −0.12% |  −1.25% to +0.75% | 11/24 |
| repeat | cst      | on       |    24 | CSS     |         2,494.31 |         2,516.93 | +0.71% |  +0.10% to +1.66% | 18/24 |
| repeat | cst      | on       |    24 | ECMA5   |           450.59 |           452.08 | +0.35% |  −0.73% to +2.19% | 13/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `934322bff0ccbc10e43cf2cc930901670062bfa95b3118189a0a4f7ad40c341e`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:06:27 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.94% | +0.99% | −0.40% |
|     2 | −1.95% | +1.50% | −0.12% |
|     3 | −0.72% | +1.67% | −1.44% |
|     4 | +1.19% | +3.29% | +0.19% |
|     5 | +1.15% | +3.43% | +0.57% |
|     6 | +1.88% | +1.89% | −0.63% |

**screen, parse, recovery on** (02:07:09 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.30% | +1.50% | +1.07% |
|     2 | +4.83% | +1.71% | +1.34% |
|     3 | +1.09% | +1.01% | −0.44% |
|     4 | +0.99% | +0.37% | +0.82% |
|     5 | +1.02% | +0.63% | −0.02% |
|     6 | +0.81% | +1.74% | +0.12% |

**screen, cst, recovery off** (02:07:50 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.68% | +0.33% | +0.45% |
|     2 | +0.27% | −0.74% | +0.30% |
|     3 | −1.15% | +2.29% | +0.86% |
|     4 | −2.21% | −1.99% | −0.24% |
|     5 | −1.66% | +1.17% | +1.45% |
|     6 | −2.47% | +0.18% | +1.82% |

**screen, cst, recovery on** (02:08:33 UTC, 42.2 s)

| Round |     JSON |    CSS |   ECMA5 |
| ----: | -------: | -----: | ------: |
|     1 |   −3.60% | +0.71% |  +0.49% |
|     2 |   +1.59% | +1.15% |  +1.35% |
|     3 | −0.0023% | +0.09% |  +3.22% |
|     4 |   −0.66% | +1.81% |  +0.12% |
|     5 |   −2.28% | +0.57% | +44.96% |
|     6 |   −0.03% | +0.48% |  +0.60% |

**repeat, parse, recovery off** (02:09:25 UTC, 163.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.43% | +1.13% | +0.35% |
|     2 | +1.03% | +1.14% | +0.51% |
|     3 | +0.65% | +0.93% | −0.58% |
|     4 | +1.44% | +1.64% | +0.50% |
|     5 | +1.29% | +1.82% | −0.50% |
|     6 | +1.15% | +1.31% | −0.06% |
|     7 | +2.15% | +1.06% | +0.59% |
|     8 | +1.06% | +2.00% | +1.20% |
|     9 | +1.21% | +3.10% | +0.61% |
|    10 | +1.57% | +0.74% | +0.08% |
|    11 | +1.47% | −0.74% | −0.91% |
|    12 | +1.28% | +1.20% | −0.04% |
|    13 | +0.32% | +1.32% | +1.09% |
|    14 | +0.61% | +1.82% | +0.21% |
|    15 | +1.79% | +1.32% | +0.54% |
|    16 | +1.30% | +1.12% | −0.10% |
|    17 | +0.08% | +1.07% | +0.42% |
|    18 | +2.24% | +1.46% | +0.08% |
|    19 | +0.36% | +1.62% | −0.49% |
|    20 | +1.04% | +1.50% | +0.80% |
|    21 | +0.82% | +1.52% | +0.53% |
|    22 | +1.14% | +0.44% | +0.45% |
|    23 | +1.51% | +2.00% | +1.03% |
|    24 | +0.36% | +1.19% | −0.60% |

**repeat, cst, recovery off** (02:12:09 UTC, 166.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −3.29% | +2.09% | +0.10% |
|     2 | −1.03% | +2.61% | −0.33% |
|     3 | −2.54% | +0.37% | +1.16% |
|     4 | −1.20% | +1.79% | +0.53% |
|     5 | −3.98% | +1.98% | −0.54% |
|     6 | −1.71% | +0.68% | +0.71% |
|     7 | −1.48% | +2.65% | +1.69% |
|     8 | −0.63% | +1.32% | +0.41% |
|     9 | +0.79% | +1.58% | +0.39% |
|    10 | −0.15% | +0.92% | +2.06% |
|    11 | −3.40% | +0.12% | −0.19% |
|    12 | −1.16% | +1.26% | +1.59% |
|    13 | −0.93% | −0.65% | +2.37% |
|    14 | +0.33% | +2.28% | +1.17% |
|    15 | −3.46% | +0.65% | −0.05% |
|    16 | −0.68% | +0.39% | +1.55% |
|    17 | +5.65% | +1.58% | −0.64% |
|    18 | −1.77% | +1.00% | +0.85% |
|    19 | −3.76% | +1.92% | −0.60% |
|    20 | −2.70% | −0.01% | +0.83% |
|    21 | −3.40% | +1.43% | −0.01% |
|    22 | −0.64% | +3.73% | −1.68% |
|    23 | −2.64% | +1.21% | −0.63% |
|    24 | −1.19% | +0.45% | +1.65% |

**repeat, parse, recovery on** (02:14:55 UTC, 165.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.96% | +2.13% | +0.08% |
|     2 | +1.37% | +1.88% | +1.06% |
|     3 | +1.03% | +1.83% | +0.94% |
|     4 | +0.45% | −1.25% | +0.57% |
|     5 | −4.97% | +2.07% | +1.78% |
|     6 | +0.27% | +1.75% | −0.01% |
|     7 | +3.51% | +2.16% | +0.64% |
|     8 | +0.51% | +2.16% | −1.72% |
|     9 | +0.90% | +0.40% | +6.96% |
|    10 | +0.99% | +0.65% | −1.97% |
|    11 | +1.74% | +3.09% | +2.29% |
|    12 | +0.24% | +2.00% | −1.61% |
|    13 | +0.98% | +1.98% | −0.72% |
|    14 | +0.52% | +1.41% | +3.27% |
|    15 | +1.03% | +3.98% | +1.28% |
|    16 | +1.41% | +0.94% | +1.35% |
|    17 | +1.00% | +1.92% | +0.30% |
|    18 | +1.10% | +1.37% | −0.84% |
|    19 | +0.52% | +1.03% | +0.19% |
|    20 | +0.27% | +1.09% | −0.25% |
|    21 | +0.62% | +2.57% | −0.59% |
|    22 | +1.00% | +2.54% | +1.50% |
|    23 | +1.45% | +0.89% | +0.38% |
|    24 | +0.61% | +3.04% | +1.55% |

**repeat, cst, recovery on** (02:17:58 UTC, 167.3 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +0.64% | +1.76% |  +3.08% |
|     2 | −0.88% | +0.10% | +45.21% |
|     3 | −1.25% | +1.66% |  +1.11% |
|     4 | −1.82% | +0.61% | −30.09% |
|     5 | +1.68% | +2.36% |  −1.39% |
|     6 | −3.55% | −3.55% | +43.39% |
|     7 | +1.08% | +1.81% |  +3.29% |
|     8 | −0.88% | −0.09% |  +2.90% |
|     9 | +0.75% | +2.26% |  −0.70% |
|    10 | −0.23% | +0.33% |  −0.41% |
|    11 | +1.90% | −1.53% |  +1.48% |
|    12 | +0.35% | +0.82% |  −0.28% |
|    13 | −2.04% | −0.78% |  +2.04% |
|    14 | +0.34% | −1.34% | −32.51% |
|    15 | −2.11% | +1.31% | +41.09% |
|    16 | +2.11% | +2.13% |  +0.03% |
|    17 | +4.33% | +2.44% |  +0.68% |
|    18 | −2.14% | +0.47% |  +1.95% |
|    19 | −3.29% | +0.07% |  −0.19% |
|    20 | −0.01% | +2.20% |  −2.60% |
|    21 | −4.38% | +1.48% |  −1.06% |
|    22 | −1.07% | −0.39% |  −2.46% |
|    23 | +1.22% | +1.60% |  −1.78% |
|    24 | +3.20% | +0.41% | +59.48% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-state/interleaved.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
