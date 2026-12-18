# Use the native stack trace for recognition errors

[Patch](native-stack.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for invalid input. Missing colons cost less to recover. JSON gained 36.30%, CSS 23.19% and ECMA5 4.42% in parse mode.

`RecognitionException` extends `Error`. V8 records the stack in `super(message)`.
The constructor calls `Error.captureStackTrace` again to hide constructor frames after an ES5 build.
The package targets ES2015. This patch removes only the second call. It retains the prototype repair.
In `parse` mode with missing colons, the reference spent 51.49% of JSON samples in `RecognitionException`.
The same constructor accounted for 35.35% of CSS samples and 7.98% of ECMA5 samples.

The [invalid inputs](../../../README.md#invalid-inputs) exercise two cases. Each missing colon can trigger an error.
Each truncated input gives one error. The 24-pair repeats show the effect of this difference:

| Input          | Scenario |    JSON |     CSS |  ECMA5 |
| -------------- | -------- | ------: | ------: | -----: |
| Missing colons | `parse`  | +36.30% | +23.19% | +4.42% |
| Missing colons | `cst`    | +30.84% | +18.11% | +2.30% |
| First half     | `parse`  | +11.68% |  +4.05% | +0.76% |
| First half     | `cst`    |  +4.88% |  +2.21% | +0.74% |

All 12 intervals exclude zero in those repeats. Valid inputs skip this constructor.
The valid JSON parse interval with recovery off excluded zero in the six-pair sample. Treat that result as noise.

The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) matched the reference.
The [234 recovery comparisons](../../../README.md#recovery-comparisons) also matched.
A separate test compared stack strings from the same call site for all four recognition errors and their subclasses.
It used `Error.stackTraceLimit` values of 0, 1, 10 and 50. All 32 comparisons matched on Node.js 24.
Each exception retained its name, prototype and `instanceof` behavior.

The tests do not cover ES5 output from a downstream transpiler or custom implementations of `Error.captureStackTrace`.
Examine stack frames on other supported runtimes before adoption.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| colon-screen  | parse    | on       |     6 | JSON    |           929.52 |         1,268.64 | +36.55% | +34.83% to +38.93% |   6/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,241.78 |         1,543.68 | +24.01% | +22.82% to +24.59% |   6/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           365.10 |           383.10 |  +4.71% |   +4.15% to +6.87% |   6/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           810.34 |         1,054.37 | +31.29% | +29.04% to +31.93% |   6/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           910.05 |         1,089.94 | +19.23% | +17.74% to +20.79% |   6/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           202.58 |           209.20 |  +3.38% |   +2.01% to +5.33% |   6/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,849.94 |        23,163.74 | +10.65% |  +9.97% to +12.71% |   6/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,898.29 |         7,195.04 |  +4.19% |   +3.62% to +5.88% |   6/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,134.94 |         1,150.38 |  +1.53% |   +0.93% to +2.10% |   6/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,200.41 |         9,659.54 |  +5.02% |   +4.09% to +6.93% |   6/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,902.96 |         3,982.59 |  +2.19% |   +0.46% to +3.77% |   6/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           682.74 |           685.00 |  +0.70% |   −1.55% to +1.39% |   4/6 |
| screen        | parse    | off      |     6 | JSON    |        20,951.41 |        21,063.14 |  +0.55% |   +0.15% to +6.55% |   5/6 |
| screen        | parse    | off      |     6 | CSS     |         6,298.94 |         6,299.30 |  +0.11% |   −0.27% to +0.50% |   3/6 |
| screen        | parse    | off      |     6 | ECMA5   |           965.26 |           962.05 |  −0.40% |   −1.99% to +0.19% |   2/6 |
| screen        | parse    | on       |     6 | JSON    |        20,700.71 |        20,734.34 |  +0.44% |   −0.12% to +0.87% |   5/6 |
| screen        | parse    | on       |     6 | CSS     |         5,930.50 |         5,937.39 |  +0.09% |   −0.83% to +0.77% |   3/6 |
| screen        | parse    | on       |     6 | ECMA5   |           921.47 |           912.46 |  −1.07% |   −2.74% to +1.29% |   2/6 |
| screen        | cst      | off      |     6 | JSON    |         6,096.83 |         6,085.43 |  −0.53% |   −1.47% to +1.35% |   3/6 |
| screen        | cst      | off      |     6 | CSS     |         2,604.97 |         2,598.61 |  +0.27% |   −1.83% to +4.32% |   3/6 |
| screen        | cst      | off      |     6 | ECMA5   |           474.43 |           474.52 |  −0.44% |   −1.41% to +0.82% |   2/6 |
| screen        | cst      | on       |     6 | JSON    |         6,079.15 |         6,052.73 |  −0.06% |   −0.58% to +1.44% |   3/6 |
| screen        | cst      | on       |     6 | CSS     |         2,577.48 |         2,572.15 |  −0.19% |   −1.08% to +0.62% |   1/6 |
| screen        | cst      | on       |     6 | ECMA5   |           464.80 |           459.30 |  −0.85% | −17.94% to +23.82% |   3/6 |
| colon-repeat  | parse    | on       |    24 | JSON    |           929.74 |         1,266.39 | +36.30% | +35.48% to +37.39% | 24/24 |
| colon-repeat  | parse    | on       |    24 | CSS     |         1,248.37 |         1,539.20 | +23.19% | +22.97% to +23.64% | 24/24 |
| colon-repeat  | parse    | on       |    24 | ECMA5   |           367.60 |           383.26 |  +4.42% |   +3.89% to +4.94% | 24/24 |
| colon-repeat  | cst      | on       |    24 | JSON    |           804.32 |         1,054.65 | +30.84% | +30.25% to +31.55% | 24/24 |
| colon-repeat  | cst      | on       |    24 | CSS     |           916.57 |         1,078.97 | +18.11% | +16.38% to +19.91% | 23/24 |
| colon-repeat  | cst      | on       |    24 | ECMA5   |           203.55 |           208.17 |  +2.30% |   +1.23% to +2.89% | 20/24 |
| prefix-repeat | parse    | on       |    24 | JSON    |        20,681.87 |        23,070.76 | +11.68% | +11.00% to +12.11% | 24/24 |
| prefix-repeat | parse    | on       |    24 | CSS     |         6,821.84 |         7,109.24 |  +4.05% |   +3.86% to +4.55% | 24/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,129.80 |         1,137.27 |  +0.76% |   +0.21% to +1.25% | 18/24 |
| prefix-repeat | cst      | on       |    24 | JSON    |         9,148.61 |         9,575.18 |  +4.88% |   +4.37% to +5.37% | 24/24 |
| prefix-repeat | cst      | on       |    24 | CSS     |         3,866.08 |         3,948.19 |  +2.21% |   +1.74% to +2.64% | 23/24 |
| prefix-repeat | cst      | on       |    24 | ECMA5   |           682.29 |           687.88 |  +0.74% |   +0.50% to +1.27% | 20/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `47d452a343fa2e3f32554dfeea653f31945182094ca2e4fc7a0f5ae829a4940f`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (03:02:36 UTC, 41.8 s)

| Round |    JSON |     CSS |  ECMA5 |
| ----: | ------: | ------: | -----: |
|     1 | +36.75% | +24.72% | +4.58% |
|     2 | +37.70% | +22.45% | +4.85% |
|     3 | +40.16% | +24.35% | +7.77% |
|     4 | +34.50% | +24.46% | +5.98% |
|     5 | +36.36% | +23.67% | +4.16% |
|     6 | +35.17% | +23.18% | +4.14% |

**colon-screen, cst, recovery on** (03:03:18 UTC, 42.8 s)

| Round |    JSON |     CSS |  ECMA5 |
| ----: | ------: | ------: | -----: |
|     1 | +31.86% | +20.33% | +2.39% |
|     2 | +31.36% | +19.20% | +1.63% |
|     3 | +31.99% | +17.99% | +3.05% |
|     4 | +28.43% | +17.48% | +3.72% |
|     5 | +29.64% | +19.26% | +4.35% |
|     6 | +31.22% | +21.26% | +6.32% |

**prefix-screen, parse, recovery on** (03:04:00 UTC, 41.4 s)

| Round |    JSON |    CSS |  ECMA5 |
| ----: | ------: | -----: | -----: |
|     1 | +10.94% | +3.98% | +1.01% |
|     2 | +11.84% | +7.28% | +0.85% |
|     3 | +10.37% | +4.49% | +1.73% |
|     4 |  +9.71% | +3.93% | +1.83% |
|     5 | +13.58% | +3.31% | +2.38% |
|     6 | +10.24% | +4.41% | +1.32% |

**prefix-screen, cst, recovery on** (03:04:42 UTC, 41.8 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +7.82% | +3.89% | −2.94% |
|     2 | +4.39% | +0.38% | +0.59% |
|     3 | +5.04% | +2.23% | +0.82% |
|     4 | +3.80% | +3.66% | +0.80% |
|     5 | +5.00% | +2.15% | −0.16% |
|     6 | +6.05% | +0.55% | +1.95% |

**screen, parse, recovery off** (03:05:24 UTC, 41.4 s)

| Round |    JSON |    CSS |  ECMA5 |
| ----: | ------: | -----: | -----: |
|     1 |  +0.41% | +0.78% | −0.34% |
|     2 |  +0.70% | −0.07% | +0.31% |
|     3 | +11.93% | +0.22% | −0.46% |
|     4 |  −0.02% | +0.22% | −3.03% |
|     5 |  +1.16% | −0.47% | +0.07% |
|     6 |  +0.32% | −0.01% | −0.95% |

**screen, parse, recovery on** (03:06:05 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.60% | +0.63% | −1.74% |
|     2 | +0.16% | −0.89% | +1.26% |
|     3 | +0.29% | +0.61% | +1.32% |
|     4 | +0.65% | −0.44% | −1.96% |
|     5 | −0.40% | +0.92% | −0.39% |
|     6 | +1.09% | −0.76% | −3.52% |

**screen, cst, recovery off** (03:06:47 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.04% | −2.70% | −0.82% |
|     2 | −1.10% | +7.38% | +0.63% |
|     3 | +0.63% | +1.26% | +1.01% |
|     4 | −1.83% | −0.95% | −0.06% |
|     5 | +2.06% | +0.67% | −1.73% |
|     6 | −1.11% | −0.14% | −1.08% |

**screen, cst, recovery on** (03:07:29 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.49% | −0.11% |  −2.42% |
|     2 | −0.57% | −1.55% | −33.45% |
|     3 | +0.37% | −0.60% |  +2.33% |
|     4 | +0.68% | −0.06% |  +0.59% |
|     5 | +2.20% | +1.31% | +45.32% |
|     6 | −0.58% | −0.27% |  −2.29% |

**colon-repeat, parse, recovery on** (03:08:28 UTC, 165.0 s)

| Round |    JSON |     CSS |  ECMA5 |
| ----: | ------: | ------: | -----: |
|     1 | +37.16% | +24.25% | +5.50% |
|     2 | +35.48% | +23.64% | +4.54% |
|     3 | +38.05% | +23.31% | +4.90% |
|     4 | +34.89% | +23.52% | +3.98% |
|     5 | +38.80% | +23.74% | +3.91% |
|     6 | +38.38% | +23.19% | +4.20% |
|     7 | +35.72% | +25.46% | +4.31% |
|     8 | +37.71% | +23.05% | +5.54% |
|     9 | +33.56% | +23.19% | +1.92% |
|    10 | +34.80% | +24.36% | +3.66% |
|    11 | +36.47% | +23.70% | +5.32% |
|    12 | +38.05% | +22.00% | +3.39% |
|    13 | +36.70% | +23.29% | +1.52% |
|    14 | +33.63% | +22.98% | +3.58% |
|    15 | +32.57% | +22.87% | +5.66% |
|    16 | +36.79% | +23.13% | +4.97% |
|    17 | +36.10% | +22.63% | +3.55% |
|    18 | +35.96% | +23.88% | +4.94% |
|    19 | +34.48% | +22.13% | +3.79% |
|    20 | +39.40% | +25.71% | +3.93% |
|    21 | +34.66% | +22.68% | +5.19% |
|    22 | +37.39% | +21.66% | +6.89% |
|    23 | +37.49% | +22.55% | +4.54% |
|    24 | +36.12% | +22.97% | +4.75% |

**colon-repeat, cst, recovery on** (03:11:14 UTC, 168.9 s)

| Round |    JSON |     CSS |  ECMA5 |
| ----: | ------: | ------: | -----: |
|     1 | +30.25% | +17.96% | +0.38% |
|     2 | +31.28% | +16.37% | +0.47% |
|     3 | +32.78% | +18.25% | +2.82% |
|     4 | +31.01% | +40.73% | +2.71% |
|     5 | +30.66% |  −2.57% | +1.35% |
|     6 | +31.81% | +18.71% | −2.72% |
|     7 | +29.56% | +14.84% | +3.10% |
|     8 | +28.67% | +16.91% | +1.98% |
|     9 | +30.14% | +16.61% | +1.23% |
|    10 | +30.16% | +21.30% | +1.10% |
|    11 | +30.67% | +19.91% | +3.66% |
|    12 | +31.62% | +17.84% | +2.79% |
|    13 | +31.55% | +16.29% | +3.07% |
|    14 | +22.00% | +20.02% | +1.25% |
|    15 | +32.13% | +18.60% | +3.96% |
|    16 | +30.32% | +15.71% | +6.05% |
|    17 | +29.06% | +18.77% | +5.04% |
|    18 | +31.90% | +43.65% | −5.27% |
|    19 | +27.28% | +16.38% | −0.51% |
|    20 | +31.15% | +16.13% | +8.57% |
|    21 | +30.57% | +22.73% | −1.94% |
|    22 | +32.45% | +22.01% | +1.30% |
|    23 | +31.15% | +12.85% | +2.86% |
|    24 | +33.62% | +22.97% | +2.61% |

**prefix-repeat, parse, recovery on** (03:14:02 UTC, 163.5 s)

| Round |    JSON |    CSS |  ECMA5 |
| ----: | ------: | -----: | -----: |
|     1 | +12.79% | +4.02% | +0.91% |
|     2 | +10.66% | +4.62% | −0.01% |
|     3 | +13.98% | +3.43% | +0.14% |
|     4 | +12.02% | +4.70% | −0.37% |
|     5 | +11.78% | +3.89% | +0.81% |
|     6 | +12.11% | +3.88% | +0.47% |
|     7 | +11.31% | +3.78% | +1.75% |
|     8 |  +8.80% | +4.56% | +0.23% |
|     9 | +10.12% | +3.77% | +0.92% |
|    10 | +11.74% | +4.44% | +0.71% |
|    11 | +11.29% | +4.78% | −0.09% |
|    12 | +11.52% | +4.13% | +1.01% |
|    13 | +11.34% | +5.27% | +1.25% |
|    14 | +10.59% | +3.30% | +1.94% |
|    15 |  +8.95% | +3.94% | +0.34% |
|    16 | +13.97% | +4.08% | −4.07% |
|    17 | +11.61% | +4.00% | −0.46% |
|    18 | +12.50% | +3.19% | +1.65% |
|    19 | +11.79% | +4.55% | +1.26% |
|    20 | +10.62% | +5.99% | +1.87% |
|    21 | +12.38% | +4.18% | +2.50% |
|    22 | +13.10% | +5.20% | +0.21% |
|    23 | +10.27% | +3.35% | +3.68% |
|    24 | +12.27% | +3.68% | −0.27% |

**prefix-repeat, cst, recovery on** (03:17:01 UTC, 165.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +3.56% | +5.78% | +2.03% |
|     2 | +1.17% | +1.91% | +0.50% |
|     3 | +3.57% | +3.29% | +0.64% |
|     4 | +6.10% | +2.77% | +0.67% |
|     5 | +4.98% | +1.55% | +0.09% |
|     6 | +2.46% | +1.73% | −1.26% |
|     7 | +5.77% | +1.46% | +2.52% |
|     8 | +5.12% | +1.74% | +0.78% |
|     9 | +4.37% | +1.12% | −1.99% |
|    10 | +4.61% | +1.80% | +2.12% |
|    11 | +5.35% | +2.78% | +1.87% |
|    12 | +4.37% | +2.37% | +1.21% |
|    13 | +6.38% | −0.18% | +0.51% |
|    14 | +7.92% | +3.59% | +1.13% |
|    15 | +5.01% | +1.88% | +1.09% |
|    16 | +4.21% | +2.56% | +0.75% |
|    17 | +7.01% | +2.59% | +0.73% |
|    18 | +4.83% | +2.05% | +0.41% |
|    19 | +3.88% | +0.97% | −0.15% |
|    20 | +6.36% | +2.50% | +0.45% |
|    21 | +4.89% | +1.12% | +2.38% |
|    22 | +4.87% | +3.15% | +1.46% |
|    23 | +4.54% | +2.96% | −2.07% |
|    24 | +6.16% | +2.45% | +1.45% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/native-stack.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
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
