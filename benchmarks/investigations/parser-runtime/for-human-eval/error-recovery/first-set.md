# Collect the first token types in one set

[Patch](first-set.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for recovery. With missing colons, parse throughput rose 4.59% on JSON, 7.23% on CSS and 4.86% on ECMA5.

The reference builds a new array and removes duplicates at each level of a grammar walk.
`firstForSequence` accounted for 5.86% of CSS samples in the `parse` profile with missing colons.
`firstForBranching` accounted for another 2.47%.

This patch uses one `Set` per call to `first`. The recursive visitor adds each token type to that set in traversal order.
At the end, `first` returns an array. The [alternative walker](walk-alternatives.md) changed the traversal of sibling branches in `RestWalker`.
This experiment changes only the collection of token types in `first.ts`.

With [missing colons](../../../README.md#invalid-inputs), the patch won 142 of 144 pairs in the repeat.
The gain on truncated input varied by grammar. The JSON parse interval includes zero. The CSS parse gain was 5.70%.
The timer excludes the initial computation of the resynchronization sets.

All [4,530 grammar comparisons](../../../README.md#grammar-paths) and [234 recovery comparisons](../../../README.md#recovery-comparisons) matched the reference.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) also matched.
The patch removes three internal exports. The public API does not export those functions.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ---------------: | ----: |
| colon-screen  | parse    | on       |     6 | JSON    |           927.23 |           977.27 | +5.61% | +4.31% to +6.53% |   6/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,249.01 |         1,331.38 | +6.84% | +5.93% to +7.21% |   6/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           368.73 |           385.20 | +4.28% | +2.89% to +5.14% |   6/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           801.87 |           841.34 | +5.05% | +3.78% to +5.87% |   6/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           920.60 |           966.70 | +5.24% | +3.96% to +6.07% |   6/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           201.41 |           209.01 | +4.25% | +1.45% to +5.60% |   6/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,822.62 |        20,724.43 | −0.72% | −0.99% to +0.94% |   2/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,830.84 |         7,212.43 | +5.52% | +4.61% to +5.89% |   6/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,127.39 |         1,147.03 | +1.15% | +0.90% to +4.09% |   6/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,235.62 |         9,194.12 | −0.43% | −1.36% to +1.87% |   1/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,869.52 |         3,976.03 | +2.71% | +2.06% to +3.57% |   6/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           681.61 |           692.56 | +1.51% | +0.39% to +2.41% |   6/6 |
| screen        | parse    | on       |     6 | JSON    |        20,570.21 |        20,596.13 | +0.12% | −0.23% to +0.66% |   3/6 |
| screen        | parse    | on       |     6 | CSS     |         5,868.71 |         5,884.52 | +0.01% | −0.82% to +1.22% |   3/6 |
| screen        | parse    | on       |     6 | ECMA5   |           904.94 |           909.69 | +0.52% | +0.20% to +0.99% |   5/6 |
| screen        | cst      | on       |     6 | JSON    |         6,038.48 |         6,066.23 | +0.26% | −0.75% to +1.49% |   3/6 |
| screen        | cst      | on       |     6 | CSS     |         2,558.42 |         2,559.21 | −0.22% | −1.40% to +0.93% |   2/6 |
| screen        | cst      | on       |     6 | ECMA5   |           464.03 |           461.55 | −0.75% | −1.79% to +0.84% |   1/6 |
| colon-repeat  | parse    | on       |    24 | JSON    |           930.77 |           972.78 | +4.59% | +4.08% to +5.31% | 24/24 |
| colon-repeat  | parse    | on       |    24 | CSS     |         1,244.86 |         1,332.86 | +7.23% | +6.58% to +8.02% | 24/24 |
| colon-repeat  | parse    | on       |    24 | ECMA5   |           367.64 |           385.43 | +4.86% | +4.49% to +5.35% | 24/24 |
| colon-repeat  | cst      | on       |    24 | JSON    |           803.00 |           838.49 | +4.33% | +3.93% to +4.59% | 24/24 |
| colon-repeat  | cst      | on       |    24 | CSS     |           918.13 |           978.42 | +6.78% | +5.70% to +7.61% | 24/24 |
| colon-repeat  | cst      | on       |    24 | ECMA5   |           204.02 |           209.47 | +3.09% | +1.86% to +3.91% | 22/24 |
| prefix-repeat | parse    | on       |    24 | JSON    |        20,667.22 |        20,695.26 | +0.08% | −0.58% to +0.40% | 13/24 |
| prefix-repeat | parse    | on       |    24 | CSS     |         6,830.70 |         7,217.70 | +5.70% | +5.29% to +6.26% | 24/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,131.34 |         1,152.33 | +1.75% | +1.49% to +2.22% | 23/24 |
| prefix-repeat | cst      | on       |    24 | JSON    |         9,189.46 |         9,234.67 | +0.50% | +0.33% to +0.77% | 18/24 |
| prefix-repeat | cst      | on       |    24 | CSS     |         3,872.82 |         3,950.40 | +1.97% | +1.84% to +2.27% | 24/24 |
| prefix-repeat | cst      | on       |    24 | ECMA5   |           682.87 |           690.59 | +0.96% | +0.55% to +2.53% | 20/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `1fce1e266a78b73f8231ed080833661350b09f8da42f467d574a46031aedc2a8`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (04:03:15 UTC, 41.8 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +6.69% | +7.06% | +4.07% |
|     2 | +4.54% | +6.08% | +4.87% |
|     3 | +4.08% | +7.31% | +2.60% |
|     4 | +6.37% | +6.61% | +4.50% |
|     5 | +6.10% | +7.12% | +3.17% |
|     6 | +5.12% | +5.77% | +5.41% |

**colon-screen, cst, recovery on** (04:03:57 UTC, 42.8 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +3.57% | +3.88% | +5.89% |
|     2 | +5.19% | +6.62% | +1.01% |
|     3 | +5.71% | +5.18% | +5.31% |
|     4 | +4.91% | +4.04% | +1.88% |
|     5 | +3.99% | +5.52% | +4.20% |
|     6 | +6.03% | +5.30% | +4.30% |

**prefix-screen, parse, recovery on** (04:04:40 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.27% | +4.33% | +1.22% |
|     2 | −0.57% | +5.19% | +1.09% |
|     3 | −0.88% | +5.89% | +5.06% |
|     4 | −0.92% | +5.85% | +3.11% |
|     5 | −1.06% | +5.88% | +0.86% |
|     6 | +1.62% | +4.88% | +0.94% |

**prefix-screen, cst, recovery on** (04:05:21 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +3.88% | +3.80% | +1.56% |
|     2 | −0.47% | +1.83% | +2.09% |
|     3 | −0.45% | +2.30% | +0.17% |
|     4 | −2.25% | +2.51% | +2.74% |
|     5 | −0.40% | +3.33% | +1.47% |
|     6 | −0.14% | +2.91% | +0.61% |

**screen, parse, recovery on** (04:06:03 UTC, 41.4 s)

| Round |     JSON |    CSS |  ECMA5 |
| ----: | -------: | -----: | -----: |
|     1 |   −0.22% | −0.28% | +0.43% |
|     2 | −0.0010% | −0.74% | +0.61% |
|     3 |   −0.25% | +1.17% | +0.43% |
|     4 |   +0.50% | −0.90% | +1.37% |
|     5 |   +0.81% | +1.27% | −0.03% |
|     6 |   +0.24% | +0.29% | +0.61% |

**screen, cst, recovery on** (04:06:44 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.76% | −0.12% | −0.60% |
|     2 | +1.33% | +1.00% | −0.13% |
|     3 | −0.75% | −2.39% | −0.93% |
|     4 | +1.66% | −0.40% | −0.89% |
|     5 | +0.96% | −0.32% | +1.82% |
|     6 | −0.45% | +0.86% | −2.65% |

**colon-repeat, parse, recovery on** (04:11:46 UTC, 165.5 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +6.95% |  +8.41% | +4.77% |
|     2 | +5.31% |  +7.04% | +7.11% |
|     3 | +4.75% |  +7.37% | +4.45% |
|     4 | +3.98% |  +6.20% | +8.24% |
|     5 | +3.29% |  +5.22% | +4.59% |
|     6 | +7.12% |  +8.77% | +5.35% |
|     7 | +4.06% |  +7.09% | +5.64% |
|     8 | +1.77% |  +7.77% | +4.49% |
|     9 | +3.58% |  +7.63% | +3.54% |
|    10 | +4.42% | +13.47% | +5.61% |
|    11 | +4.92% |  +6.02% | +3.84% |
|    12 | +4.28% |  +8.74% | +4.94% |
|    13 | +5.24% |  +9.99% | +5.02% |
|    14 | +5.84% | +10.54% | +5.81% |
|    15 | +5.00% |  +5.79% | +3.96% |
|    16 | +6.97% |  +6.58% | +4.41% |
|    17 | +6.16% | +12.09% | +5.43% |
|    18 | +4.43% |  +6.94% | +3.90% |
|    19 | +4.28% |  +5.42% | +5.69% |
|    20 | +3.74% |  +7.78% | +5.16% |
|    21 | +5.73% |  +7.67% | +4.21% |
|    22 | +6.12% |  +6.20% | +5.13% |
|    23 | +3.30% |  +6.72% | +4.50% |
|    24 | +4.08% |  +6.08% | +4.50% |

**colon-repeat, cst, recovery on** (04:14:32 UTC, 169.2 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 |  +3.37% |  +6.81% |  +3.08% |
|     2 |  +4.80% | +24.90% |  +3.11% |
|     3 |  +1.87% |  +7.09% |  +4.41% |
|     4 |  +4.17% |  +6.64% |  +1.21% |
|     5 |  +3.26% | +32.35% |  +3.91% |
|     6 |  +7.06% |  +8.12% |  +1.33% |
|     7 | +10.88% | +10.33% |  +4.70% |
|     8 |  +5.41% |  +6.75% |  +5.44% |
|     9 |  +5.02% |  +7.69% | +34.05% |
|    10 |  +4.17% |  +5.99% |  +5.57% |
|    11 |  +2.75% |  +7.61% |  +3.18% |
|    12 |  +3.69% |  +4.19% |  +2.40% |
|    13 |  +4.41% |  +5.70% |  +1.86% |
|    14 |  +2.30% |  +1.41% |  +1.25% |
|    15 |  +4.23% |  +3.98% |  +2.76% |
|    16 |  +5.48% |  +6.51% |  +1.87% |
|    17 |  +4.58% |  +7.60% |  +4.46% |
|    18 |  +5.30% |  +8.91% | −45.81% |
|    19 |  +4.59% |  +7.31% |  +1.78% |
|    20 |  +4.32% |  +5.53% |  +3.26% |
|    21 |  +4.36% |  +2.79% |  +1.48% |
|    22 |  +4.33% |  +2.38% |  +4.67% |
|    23 |  +3.81% |  +4.93% |  +3.64% |
|    24 |  +3.93% | +30.56% |  −3.88% |

**prefix-repeat, parse, recovery on** (04:17:21 UTC, 163.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.22% | +5.28% | +1.08% |
|     2 | +0.86% | +5.24% | +0.74% |
|     3 | −0.05% | +5.60% | +2.59% |
|     4 | +0.28% | +5.29% | +2.05% |
|     5 | +0.47% | +4.96% | +2.55% |
|     6 | +1.56% | +6.25% | +1.56% |
|     7 | +0.40% | +5.11% | +1.48% |
|     8 | +2.30% | +6.20% | +2.51% |
|     9 | −0.04% | +6.38% | +1.57% |
|    10 | +0.55% | +5.41% | −0.07% |
|    11 | −2.20% | +6.78% | +2.15% |
|    12 | −0.87% | +6.81% | +2.36% |
|    13 | +1.71% | +4.95% | +1.49% |
|    14 | +0.08% | +6.26% | +3.08% |
|    15 | +0.35% | +6.21% | +1.30% |
|    16 | −0.58% | +6.41% | +3.20% |
|    17 | −1.01% | +5.07% | +1.68% |
|    18 | −1.40% | +6.29% | +2.22% |
|    19 | −0.58% | +4.22% | +0.86% |
|    20 | −1.80% | +6.86% | +1.68% |
|    21 | −1.00% | +5.37% | +0.81% |
|    22 | +0.66% | +6.30% | +1.81% |
|    23 | +0.09% | +5.69% | +1.91% |
|    24 | −1.41% | +5.71% | +2.96% |

**prefix-repeat, cst, recovery on** (04:20:21 UTC, 165.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.47% | +2.14% | +0.53% |
|     2 | +0.31% | +1.86% | +0.67% |
|     3 | +0.63% | +2.38% | −0.18% |
|     4 | +1.66% | +5.45% | +0.22% |
|     5 | +1.45% | +2.80% | +1.03% |
|     6 | +0.65% | +2.27% | +4.65% |
|     7 | +0.37% | +1.95% | +3.89% |
|     8 | −1.11% | +1.72% | +3.17% |
|     9 | +1.43% | +1.42% | +0.55% |
|    10 | +0.92% | +0.43% | −0.02% |
|    11 | +0.36% | +1.92% | +1.96% |
|    12 | +0.33% | +2.01% | −1.07% |
|    13 | +3.03% | +1.97% | +1.23% |
|    14 | +1.29% | +2.08% | +3.43% |
|    15 | −0.84% | +2.95% | +0.81% |
|    16 | +0.49% | +2.67% | +0.77% |
|    17 | +0.67% | +1.19% | +3.33% |
|    18 | +0.51% | +2.72% | −0.43% |
|    19 | −1.16% | +3.44% | +0.43% |
|    20 | −0.69% | +1.97% | +0.90% |
|    21 | −1.17% | +1.75% | +1.88% |
|    22 | +2.89% | +1.75% | +4.24% |
|    23 | +0.39% | +1.84% | +3.22% |
|    24 | +0.72% | +1.63% | +1.91% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/first-set.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
