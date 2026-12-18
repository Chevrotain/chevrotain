# Return a failure value after an unsuccessful token repair

[Patch](failed-repair.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate failed repairs. Truncated JSON gained 11.57% in parse mode. Truncated CSS gained 4.42%.

After a mismatch, the parser tries to insert or delete a token.
If both attempts fail, `tryInRuleRecovery` throws an internal exception. Its caller catches that exception and throws the original mismatch.
This patch returns `undefined` for failure. The caller still throws the original mismatch.
Unlike the [native stack experiment](native-stack.md), this patch keeps the original recognition error constructor.

The reference spent 2.42% of CSS samples in `InRuleRecoveryException` with missing colons.
CSS made 25 attempts at token repair. Only 17 calls inserted tokens. The [invalid inputs](../../../README.md#invalid-inputs) also include truncated documents.
All JSON and ECMA5 attempts with missing colons succeeded by insertion. The timed tests omitted those cases.

With missing colons, CSS gained 3.25% in `parse` and 1.96% in `cst` over 24 pairs.
With truncated input, the JSON and CSS gains held in both parser types. The ECMA5 parse interval includes zero.
Valid input skips the change.

The [234 recovery comparisons](../../../README.md#recovery-comparisons) matched the reference.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) also matched.
A separate `getTokenToInsert` test found a behavior change in both parser types.
If a callback throws an error with the name `InRuleRecoveryException`, the reference treats that name as a failed repair.
The candidate propagates that error to the caller. Both builds propagate ordinary `Error` and `SyntaxError` objects.
Both builds parsed valid input after each case. Decide whether to preserve the special name before adoption.
The patch changes an internal return type. A custom `getTokenToInsert` must return a token.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| colon-screen  | parse    | on       |     6 | CSS     |         1,246.10 |         1,293.94 |  +3.91% |   +3.06% to +4.37% |   6/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           912.08 |           944.62 |  +3.20% |  +1.90% to +14.45% |   6/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        21,028.13 |        23,418.75 | +11.29% | +10.88% to +12.87% |   6/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,864.01 |         7,182.07 |  +4.46% |   +3.80% to +5.56% |   6/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,135.98 |         1,135.82 |  −0.08% |   −3.29% to +5.30% |   3/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,176.19 |         9,694.19 |  +5.75% |   +3.63% to +7.20% |   6/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,893.87 |         3,998.64 |  +2.74% |   +1.51% to +4.02% |   6/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           687.32 |           691.27 |  +0.80% |   −0.86% to +1.36% |   5/6 |
| colon-repeat  | parse    | on       |    24 | CSS     |         1,247.24 |         1,288.50 |  +3.25% |   +2.91% to +3.79% | 23/24 |
| colon-repeat  | cst      | on       |    24 | CSS     |           921.14 |           942.90 |  +1.96% |   +1.34% to +2.84% | 19/24 |
| prefix-repeat | parse    | on       |    24 | JSON    |        20,831.84 |        23,294.06 | +11.57% | +11.36% to +12.47% | 24/24 |
| prefix-repeat | parse    | on       |    24 | CSS     |         6,866.23 |         7,170.40 |  +4.42% |   +4.14% to +4.67% | 24/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,137.84 |         1,143.20 |  +0.44% |   −0.09% to +0.85% | 16/24 |
| prefix-repeat | cst      | on       |    24 | JSON    |         9,177.34 |         9,656.58 |  +5.08% |   +3.84% to +5.66% | 24/24 |
| prefix-repeat | cst      | on       |    24 | CSS     |         3,873.71 |         3,961.06 |  +2.09% |   +1.93% to +2.59% | 23/24 |
| prefix-repeat | cst      | on       |    24 | ECMA5   |           681.58 |           686.74 |  +0.51% |   +0.19% to +1.35% | 18/24 |
| screen        | parse    | on       |     6 | JSON    |        20,624.93 |        20,545.41 |  −0.17% |   −0.89% to +0.16% |   2/6 |
| screen        | parse    | on       |     6 | CSS     |         5,865.08 |         5,859.98 |  −0.22% |   −1.17% to +0.96% |   2/6 |
| screen        | parse    | on       |     6 | ECMA5   |           906.23 |           908.01 |  +0.09% |   −0.12% to +1.01% |   5/6 |
| screen        | cst      | on       |     6 | JSON    |         6,053.13 |         5,965.42 |  −1.63% |   −2.44% to +0.45% |   2/6 |
| screen        | cst      | on       |     6 | CSS     |         2,548.89 |         2,562.83 |  +0.69% |   +0.13% to +2.05% |   6/6 |
| screen        | cst      | on       |     6 | ECMA5   |           463.11 |           461.24 |  −0.84% |  −16.47% to +4.10% |   2/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `b96a663e5ddf113129ef7534c41d57434fd9126da3a794acdb2dd794593aa335`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (03:28:21 UTC, 13.9 s)

| Round |    CSS |
| ----: | -----: |
|     1 | +2.72% |
|     2 | +4.31% |
|     3 | +3.92% |
|     4 | +3.40% |
|     5 | +4.43% |
|     6 | +3.90% |

**colon-screen, cst, recovery on** (03:28:35 UTC, 14.1 s)

| Round |     CSS |
| ----: | ------: |
|     1 |  +3.78% |
|     2 |  +2.62% |
|     3 |  +2.01% |
|     4 |  +1.80% |
|     5 | +24.97% |
|     6 |  +3.93% |

**prefix-screen, parse, recovery on** (03:28:49 UTC, 41.4 s)

| Round |    JSON |    CSS |   ECMA5 |
| ----: | ------: | -----: | ------: |
|     1 | +11.33% | +3.40% |  +0.41% |
|     2 | +10.64% | +4.26% |  +0.36% |
|     3 | +12.21% | +5.77% |  −0.53% |
|     4 | +11.26% | +4.66% | +10.19% |
|     5 | +13.53% | +5.36% |  −5.57% |
|     6 | +11.11% | +4.21% |  −1.01% |

**prefix-screen, cst, recovery on** (03:29:31 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +5.99% | +1.38% | +1.31% |
|     2 | +3.05% | +2.93% | +0.22% |
|     3 | +4.22% | +4.72% | +0.38% |
|     4 | +7.31% | +2.55% | +1.22% |
|     5 | +7.09% | +1.65% | +1.41% |
|     6 | +5.51% | +3.33% | −1.95% |

**colon-repeat, parse, recovery on** (03:30:23 UTC, 54.7 s)

| Round |    CSS |
| ----: | -----: |
|     1 | +3.82% |
|     2 | +3.32% |
|     3 | +3.38% |
|     4 | +3.19% |
|     5 | +3.93% |
|     6 | +4.74% |
|     7 | +2.38% |
|     8 | +2.23% |
|     9 | +4.82% |
|    10 | +2.74% |
|    11 | +1.58% |
|    12 | +2.91% |
|    13 | +5.01% |
|    14 | +3.10% |
|    15 | +3.80% |
|    16 | −0.71% |
|    17 | +2.83% |
|    18 | +3.57% |
|    19 | +2.19% |
|    20 | +4.24% |
|    21 | +3.05% |
|    22 | +3.79% |
|    23 | +3.58% |
|    24 | +3.04% |

**colon-repeat, cst, recovery on** (03:31:17 UTC, 55.4 s)

| Round |     CSS |
| ----: | ------: |
|     1 |  +3.95% |
|     2 | −14.57% |
|     3 | +20.90% |
|     4 |  +1.24% |
|     5 | +22.67% |
|     6 |  +3.34% |
|     7 | +26.88% |
|     8 | −12.50% |
|     9 | −12.58% |
|    10 |  +1.85% |
|    11 |  +1.69% |
|    12 |  +2.07% |
|    13 |  +4.81% |
|    14 |  +2.79% |
|    15 |  −0.04% |
|    16 |  +3.03% |
|    17 |  +0.30% |
|    18 | −16.99% |
|    19 |  +2.58% |
|    20 |  +2.51% |
|    21 |  +1.48% |
|    22 |  +2.84% |
|    23 |  +1.80% |
|    24 |  +1.34% |

**prefix-repeat, parse, recovery on** (03:32:13 UTC, 163.8 s)

| Round |    JSON |    CSS |  ECMA5 |
| ----: | ------: | -----: | -----: |
|     1 | +10.45% | +4.86% | +0.70% |
|     2 | +11.41% | +5.90% | +3.03% |
|     3 | +12.21% | +4.14% | −2.04% |
|     4 | +13.41% | +4.49% | −4.17% |
|     5 | +13.60% | +3.00% | −1.04% |
|     6 | +13.34% | +2.82% | −0.58% |
|     7 | +11.42% | +4.36% | +2.02% |
|     8 | +12.72% | +4.52% | −0.60% |
|     9 | +11.59% | +4.62% | +1.45% |
|    10 | +11.55% | +4.94% | +0.74% |
|    11 | +13.07% | +4.27% | +0.17% |
|    12 | +11.46% | +4.95% | −0.34% |
|    13 | +12.33% | +4.13% | +0.58% |
|    14 | +10.62% | +5.63% | +0.93% |
|    15 | +12.47% | +4.57% | +0.04% |
|    16 | +13.01% | +3.55% | +1.66% |
|    17 | +10.91% | +3.53% | −0.16% |
|    18 | +11.83% | +4.35% | +0.30% |
|    19 | +11.17% | +4.88% | −0.09% |
|    20 | +10.95% | +4.67% | +0.85% |
|    21 | +11.41% | +3.79% | +2.28% |
|    22 | +13.07% | +3.10% | +1.69% |
|    23 | +10.46% | +4.82% | +0.76% |
|    24 | +10.84% | +4.20% | +0.12% |

**prefix-repeat, cst, recovery on** (03:34:57 UTC, 165.5 s)

| Round |   JSON |    CSS |    ECMA5 |
| ----: | -----: | -----: | -------: |
|     1 | +5.88% | −0.11% |   −1.65% |
|     2 | +6.21% | +1.35% |   −0.55% |
|     3 | +2.66% | +1.41% |   +0.41% |
|     4 | +3.84% | +4.09% |   +1.35% |
|     5 | +4.89% | +2.07% |   +1.47% |
|     6 | +1.65% | +2.99% |   +1.08% |
|     7 | +6.88% | +1.79% |   +2.34% |
|     8 | +5.52% | +2.36% | +123.98% |
|     9 | +3.03% | +2.11% |   +0.11% |
|    10 | +5.44% | +2.59% |   +0.41% |
|    11 | +4.65% | +1.98% |   −1.42% |
|    12 | +6.12% | +2.94% |   +0.96% |
|    13 | +7.10% | +3.65% |   −0.43% |
|    14 | +3.56% | +3.17% |   +2.75% |
|    15 | +6.17% | +2.08% |   +1.15% |
|    16 | +3.21% | +1.94% |   +0.52% |
|    17 | +5.55% | +2.08% |   +1.70% |
|    18 | +4.16% | +1.17% |   −0.05% |
|    19 | +5.40% | +2.75% |   −0.49% |
|    20 | +6.77% | +2.62% |   +1.94% |
|    21 | +3.59% | +1.25% |   +0.19% |
|    22 | +3.51% | +2.17% |   +0.49% |
|    23 | +5.28% | +1.13% |   +2.79% |
|    24 | +4.61% | +2.40% |   +0.44% |

**screen, parse, recovery on** (03:37:42 UTC, 41.4 s)

| Round |   JSON |      CSS |  ECMA5 |
| ----: | -----: | -------: | -----: |
|     1 | −0.16% | −0.0048% | +0.32% |
|     2 | −0.67% |   +1.81% | +0.01% |
|     3 | +0.07% |   −0.43% | +0.08% |
|     4 | +0.24% |   −1.45% | +1.70% |
|     5 | −1.10% |   −0.88% | −0.24% |
|     6 | −0.18% |   +0.11% | +0.10% |

**screen, cst, recovery on** (03:38:24 UTC, 42.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −2.33% | +1.69% |  +7.41% |
|     2 | −1.80% | +0.75% |  −1.40% |
|     3 | +0.12% | +0.20% | −31.54% |
|     4 | −2.55% | +0.06% |  +0.78% |
|     5 | −1.47% | +0.62% |  −1.24% |
|     6 | +0.78% | +2.41% |  −0.45% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/failed-repair.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar css --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
