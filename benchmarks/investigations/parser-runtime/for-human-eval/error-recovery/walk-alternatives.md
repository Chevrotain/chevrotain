# Walk each grammar alternative directly

[Patch](walk-alternatives.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for recovery. With missing colons, ECMA5 gained 22.49% in parse mode and 42.96% in CST mode over 24 pairs.

`RestWalker.walkOr` creates an `Alternative` around each existing alternative. This isolates one branch from its siblings.
The patch visits each existing alternative with the suffix that follows the entire choice. The siblings stay separate.
This change affects the grammar walker. It leaves the runtime choice functions intact.

In the ECMA5 `parse` profile with missing colons, `pickOnlyDefined` accounted for 10.66% of samples.
The `Alternative` constructor accounted for another 5.80%. A separate counter measured the temporary wrappers in `walkOr`:

| Grammar | During analysis | Valid document | Missing colons | First half |
| ------- | --------------: | -------------: | -------------: | ---------: |
| JSON    |               9 |              0 |            577 |          4 |
| CSS     |              66 |              0 |             75 |          6 |
| ECMA5   |             105 |              0 |          1,708 |         95 |

The counter used a parser with recovery on and one warmup parse per input. The change removes all these wrappers.
The timer excludes grammar analysis. It includes the grammar walk after a mismatch.

The [invalid inputs](../../../README.md#invalid-inputs) show the largest gains with missing colons.
The ECMA5 CST gain varied across processes. Over 24 pairs, the candidate produced 204 to 295 documents per second.
The medians were +43.06% with the reference first and +42.54% with the candidate first.
One ECMA5 parse pair lost 40.70%. All pairs remain in the tables.

The `colon-long` run used a 1,200 ms warmup and nine 240 ms batches. It used 16 fresh pairs.
The ECMA5 CST gain was 44.52% with a wide interval of +12.96% to +46.14%.
The identical bundles gave −0.44% with an interval of −3.12% to +0.40%.
The effect size needs more input samples. Truncated documents produced much smaller gains.

All [4,530 grammar comparisons](../../../README.md#grammar-paths) and [234 recovery comparisons](../../../README.md#recovery-comparisons) matched the reference.
The [optional decisions](../../../README.md#optional-decisions), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) also matched.
The patch bypasses `walkFlat` for these branches. No internal subclass overrides that method.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| colon-screen  | parse    | on       |     6 | JSON    |           929.20 |         1,095.38 | +18.01% | +17.31% to +18.60% |   6/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,243.05 |         1,281.32 |  +3.07% |   +2.00% to +3.57% |   6/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           368.38 |           449.11 | +22.73% | +21.01% to +24.28% |   6/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           806.15 |           935.68 | +16.69% | +16.07% to +17.66% |   6/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           917.75 |           935.68 |  +1.75% |   +1.39% to +4.05% |   6/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           206.06 |           290.64 | +41.10% |  +7.82% to +44.58% |   6/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,778.55 |        21,374.61 |  +2.79% |   +1.91% to +3.32% |   6/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,888.64 |         6,957.98 |  +1.30% |   +0.34% to +2.35% |   6/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,138.98 |         1,167.25 |  +2.64% |   +2.09% to +4.17% |   6/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,208.47 |         9,291.18 |  +1.21% |   −0.56% to +2.58% |   4/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,864.59 |         3,906.72 |  +0.84% |   +0.13% to +1.92% |   5/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           685.29 |           690.94 |  +0.72% |   −1.81% to +3.51% |   4/6 |
| screen        | parse    | on       |     6 | JSON    |        20,597.95 |        20,536.42 |  −0.13% |   −2.22% to +0.12% |   1/6 |
| screen        | parse    | on       |     6 | CSS     |         5,909.91 |         5,901.46 |  +0.08% |   −1.80% to +1.64% |   3/6 |
| screen        | parse    | on       |     6 | ECMA5   |           912.19 |           911.08 |  +0.26% |   −0.78% to +0.54% |   4/6 |
| screen        | cst      | on       |     6 | JSON    |         6,025.26 |         6,047.58 |  +0.39% |   +0.02% to +4.86% |   5/6 |
| screen        | cst      | on       |     6 | CSS     |         2,554.14 |         2,565.31 |  +0.34% |   −0.54% to +0.93% |   4/6 |
| screen        | cst      | on       |     6 | ECMA5   |           462.66 |           461.41 |  +0.02% | −19.54% to +32.49% |   3/6 |
| colon-repeat  | parse    | on       |    24 | JSON    |           927.94 |         1,093.08 | +17.57% | +17.12% to +18.08% | 24/24 |
| colon-repeat  | parse    | on       |    24 | CSS     |         1,246.99 |         1,280.96 |  +2.68% |   +2.42% to +3.39% | 24/24 |
| colon-repeat  | parse    | on       |    24 | ECMA5   |           364.86 |           447.30 | +22.49% | +21.63% to +22.92% | 23/24 |
| colon-repeat  | cst      | on       |    24 | JSON    |           802.19 |           932.76 | +16.39% | +15.35% to +16.75% | 24/24 |
| colon-repeat  | cst      | on       |    24 | CSS     |           916.62 |           936.25 |  +1.71% |   +1.28% to +3.55% | 22/24 |
| colon-repeat  | cst      | on       |    24 | ECMA5   |           201.29 |           290.40 | +42.96% | +41.15% to +45.34% | 24/24 |
| prefix-repeat | parse    | on       |    24 | JSON    |        20,651.03 |        21,141.08 |  +2.68% |   +2.30% to +3.15% | 24/24 |
| prefix-repeat | parse    | on       |    24 | CSS     |         6,801.14 |         6,885.40 |  +1.15% |   +0.93% to +1.52% | 23/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,121.89 |         1,159.25 |  +3.23% |   +2.75% to +3.83% | 24/24 |
| prefix-repeat | cst      | on       |    24 | JSON    |         9,204.20 |         9,225.01 |  +0.50% |   +0.14% to +1.09% | 18/24 |
| prefix-repeat | cst      | on       |    24 | CSS     |         3,860.47 |         3,869.74 |  +0.34% |   −0.13% to +0.54% | 15/24 |
| prefix-repeat | cst      | on       |    24 | ECMA5   |           682.89 |           688.50 |  +0.74% |   +0.50% to +1.01% | 21/24 |
| colon-long    | cst      | on       |    16 | ECMA5   |           204.84 |           295.88 | +44.52% | +12.96% to +46.14% | 15/16 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `908b59730abe2c470dd9d7e577497466103a467d058eeed951ad3ec74be30c67`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (03:40:29 UTC, 41.9 s)

| Round |    JSON |    CSS |   ECMA5 |
| ----: | ------: | -----: | ------: |
|     1 | +17.56% | +3.65% | +22.38% |
|     2 | +18.58% | +3.49% | +23.07% |
|     3 | +17.50% | +2.82% | +24.93% |
|     4 | +18.46% | +3.32% | +23.63% |
|     5 | +17.12% | +1.87% | +20.83% |
|     6 | +18.62% | +2.13% | +21.19% |

**colon-screen, cst, recovery on** (03:41:11 UTC, 42.8 s)

| Round |    JSON |    CSS |   ECMA5 |
| ----: | ------: | -----: | ------: |
|     1 | +16.26% | +1.92% | +46.40% |
|     2 | +16.48% | +2.77% | +41.59% |
|     3 | +17.37% | +1.37% |  +9.98% |
|     4 | +17.94% | +1.41% | +40.61% |
|     5 | +16.90% | +1.59% | +42.76% |
|     6 | +15.88% | +5.34% |  +5.67% |

**prefix-screen, parse, recovery on** (03:41:54 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.48% | +3.28% | +3.69% |
|     2 | +2.73% | +1.33% | +2.53% |
|     3 | +2.84% | +1.41% | +2.03% |
|     4 | +3.45% | +0.45% | +4.64% |
|     5 | +2.34% | +1.27% | +2.15% |
|     6 | +3.19% | +0.24% | +2.75% |

**prefix-screen, cst, recovery on** (03:42:35 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.49% | +2.41% | +1.96% |
|     2 | −0.64% | +0.39% | −3.48% |
|     3 | +1.30% | +1.43% | +5.06% |
|     4 | +1.13% | +0.67% | −0.14% |
|     5 | +2.71% | +1.01% | +0.80% |
|     6 | +2.44% | −0.14% | +0.65% |

**screen, parse, recovery on** (03:43:17 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −2.89% | −2.09% | +0.47% |
|     2 | −0.14% | +0.65% | +0.05% |
|     3 | +0.26% | +0.40% | +0.57% |
|     4 | −0.02% | −1.50% | −0.17% |
|     5 | −0.11% | +2.63% | +0.51% |
|     6 | −1.56% | −0.24% | −1.40% |

**screen, cst, recovery on** (03:43:59 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +8.03% | −0.53% | −36.84% |
|     2 | +0.33% | +1.15% |  +1.39% |
|     3 | +1.68% | +0.47% | +63.59% |
|     4 | −0.22% | +0.22% |  −2.25% |
|     5 | +0.46% | +0.70% |  −0.49% |
|     6 | +0.26% | −0.55% |  +0.53% |

**colon-repeat, parse, recovery on** (03:44:58 UTC, 165.0 s)

| Round |    JSON |    CSS |   ECMA5 |
| ----: | ------: | -----: | ------: |
|     1 | +17.16% | +1.79% | +21.79% |
|     2 | +16.91% | +2.20% | +20.82% |
|     3 | +17.86% | +2.65% | +22.37% |
|     4 | +14.02% | +4.33% | +23.70% |
|     5 | +18.94% | +2.38% | +22.61% |
|     6 | +16.43% | +5.13% | +22.97% |
|     7 | +17.00% | +1.32% | +22.66% |
|     8 | +17.50% | +4.25% | −40.70% |
|     9 | +19.19% | +2.59% | +24.03% |
|    10 | +17.40% | +3.29% | +22.51% |
|    11 | +17.96% | +3.75% | +20.85% |
|    12 | +16.94% | +2.45% | +21.44% |
|    13 | +17.90% | +3.67% | +22.92% |
|    14 | +16.93% | +2.42% | +20.40% |
|    15 | +18.62% | +3.39% | +21.63% |
|    16 | +17.34% | +2.37% | +23.49% |
|    17 | +17.65% | +1.57% | +22.68% |
|    18 | +20.01% | +2.60% | +23.14% |
|    19 | +19.02% | +3.53% | +21.89% |
|    20 | +17.12% | +2.93% | +21.20% |
|    21 | +18.48% | +4.76% | +20.56% |
|    22 | +18.08% | +0.29% | +24.85% |
|    23 | +19.31% | +2.73% | +23.06% |
|    24 | +16.94% | +2.71% | +22.47% |

**colon-repeat, cst, recovery on** (03:47:43 UTC, 168.5 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | +16.26% |  +3.96% | +45.34% |
|     2 | +14.77% | +18.56% | +40.89% |
|     3 | +13.71% | +22.76% | +45.85% |
|     4 | +13.79% |  +0.64% | +43.65% |
|     5 | +16.59% |  −0.55% | +42.84% |
|     6 | +17.65% |  +4.36% |  +2.32% |
|     7 | +19.00% |  +3.36% | +43.28% |
|     8 | +16.41% |  +1.78% | +41.98% |
|     9 | +15.83% | +24.53% | +44.81% |
|    10 | +15.16% |  +0.53% | +13.52% |
|    11 | +17.82% |  +1.75% | +42.62% |
|    12 | +17.14% |  +1.44% | +47.02% |
|    13 | +16.35% |  +6.66% | +47.56% |
|    14 | +16.75% |  −0.95% | +41.03% |
|    15 | +16.46% | +23.00% | +48.92% |
|    16 | +15.17% |  +1.08% | +46.43% |
|    17 | +15.35% |  +1.33% | +41.15% |
|    18 | +17.51% |  +3.55% | +47.20% |
|    19 | +17.27% |  +2.31% | +42.42% |
|    20 | +16.42% |  +1.28% | +43.09% |
|    21 | +16.36% |  +0.78% |  +2.27% |
|    22 | +17.49% |  +1.67% | +45.70% |
|    23 | +14.81% |  +1.56% |  +9.37% |
|    24 | +13.43% |  +1.08% |  +9.61% |

**prefix-repeat, parse, recovery on** (03:50:31 UTC, 163.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +3.79% | +1.62% | +4.14% |
|     2 | +2.35% | +1.85% | +4.75% |
|     3 | +3.67% | +0.21% | +3.85% |
|     4 | +3.81% | +1.44% | +2.48% |
|     5 | +3.81% | +1.39% | +2.86% |
|     6 | +2.38% | +2.19% | +3.30% |
|     7 | +2.21% | +0.93% | +2.50% |
|     8 | +2.30% | +1.08% | +3.56% |
|     9 | +3.15% | +1.83% | +1.90% |
|    10 | +1.56% | +1.66% | +3.17% |
|    11 | +2.69% | +1.48% | +2.92% |
|    12 | +2.91% | +1.08% | +1.31% |
|    13 | +2.85% | +0.68% | +6.80% |
|    14 | +1.06% | +0.47% | +3.45% |
|    15 | +2.67% | +1.64% | +3.52% |
|    16 | +6.40% | +1.15% | +4.33% |
|    17 | +4.24% | −0.73% | +6.41% |
|    18 | +2.59% | +0.34% | +3.83% |
|    19 | +2.87% | +0.75% | +2.72% |
|    20 | +1.94% | +1.61% | +1.30% |
|    21 | +0.81% | +1.13% | +8.36% |
|    22 | +2.23% | +1.16% | +1.92% |
|    23 | +1.89% | +0.58% | +2.75% |
|    24 | +3.37% | +1.52% | +3.04% |

**prefix-repeat, cst, recovery on** (03:53:33 UTC, 165.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.13% | +0.83% | +1.84% |
|     2 | +0.41% | −0.33% | −2.77% |
|     3 | +0.55% | +0.38% | +0.76% |
|     4 | +1.13% | −2.87% | +0.91% |
|     5 | −0.11% | −0.30% | +4.76% |
|     6 | +0.85% | −0.63% | +0.37% |
|     7 | +2.75% | +0.45% | +2.31% |
|     8 | +1.09% | +0.63% | +0.97% |
|     9 | +1.47% | +0.15% | +1.06% |
|    10 | −0.61% | +0.48% | +1.03% |
|    11 | −3.38% | +0.64% | +3.31% |
|    12 | +1.16% | +0.89% | +0.67% |
|    13 | −0.08% | +4.96% | +0.65% |
|    14 | +1.29% | +0.93% | +0.61% |
|    15 | +0.44% | +0.09% | +1.01% |
|    16 | +0.39% | +0.45% | +2.26% |
|    17 | +0.46% | +0.43% | +1.01% |
|    18 | +0.14% | +0.80% | +0.42% |
|    19 | −1.18% | −0.54% | −0.73% |
|    20 | +0.64% | −0.10% | −0.34% |
|    21 | +1.73% | −0.44% | +0.72% |
|    22 | +1.86% | −0.13% | +0.41% |
|    23 | +0.94% | +0.31% | +0.50% |
|    24 | −0.04% | −0.31% | +0.08% |

**colon-long, cst, recovery on** (04:07:26 UTC, 113.9 s)

| Round |   ECMA5 |
| ----: | ------: |
|     1 | +43.47% |
|     2 | +52.80% |
|     3 | +11.23% |
|     4 | +56.02% |
|     5 | +46.66% |
|     6 | +45.18% |
|     7 | +45.11% |
|     8 | +11.25% |
|     9 | −14.11% |
|    10 | +46.14% |
|    11 | +44.05% |
|    12 | +47.35% |
|    13 | +11.52% |
|    14 | +12.96% |
|    15 | +44.98% |
|    16 | +41.26% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/walk-alternatives.patch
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
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar ecma5 --rounds 16 --warmup-ms 1200 --batch-ms 240 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
