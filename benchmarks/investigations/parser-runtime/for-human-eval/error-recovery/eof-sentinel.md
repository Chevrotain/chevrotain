# Return EOF before building the resynchronization set

[Patch](eof-sentinel.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for truncated input. ECMA5 gained 26.87% in parse mode and 13.65% in CST mode over 24 pairs.

The [failed repair experiment](failed-repair.md) changed how token repair signals failure.
This patch addresses the next step. During resynchronization, each enclosing rule can search for a token that permits recovery.
The flattened follow set starts with EOF. The parser already pads each input with a frozen EOF sentinel.
If the next token is that sentinel, the patch returns EOF immediately. Other tokens still use the complete search.
The caller still decides whether the current rule can recover at EOF.

### Cost at the end of input

The table counts searches and rule stack entries that the reference copied into follow keys.
Every search started at the sentinel. The patch skipped every copy in these cases.

| Input                    | Searches | Entries before | Entries after |
| ------------------------ | -------: | -------------: | ------------: |
| First half of JSON       |        3 |              5 |             0 |
| First half of CSS        |        5 |             14 |             0 |
| First half of ECMA5      |       44 |            990 |             0 |
| Nested rule at depth 160 |      160 |         13,040 |             0 |

The nested case ended after a leaf token with no closing tokens. It used `maxLookahead: 1` and enabled resynchronization.
The first half of ECMA5 won all 48 repeat pairs across the two parser types.
The JSON and CSS parse gains were 2.86% and 1.53%. The JSON CST interval includes zero.
All initial intervals for valid input and [missing colons](../../../README.md#invalid-inputs) include zero.

The patch tests the root recovery value and error context after a nested mismatch at EOF.
All [387 resynchronization cases](../../../README.md#resynchronization), [234 recovery comparisons](../../../README.md#recovery-comparisons) and [126 reuse cases](../../../README.md#cst-reuse) matched the reference.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch), 14 nested recovery cases and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) also passed.
Extensions that replace the private `flattenFollowSet` method lose its call at the sentinel.

The package passed 795 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| colon-screen  | parse    | on       |     6 | JSON    |           925.60 |           925.45 |  +0.25% |   −0.75% to +1.62% |   3/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,245.84 |         1,245.62 |  −0.76% |   −1.41% to +0.42% |   2/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           368.52 |           367.49 |  −0.12% |   −1.00% to +1.04% |   2/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           804.83 |           807.51 |  +0.27% |   −1.11% to +1.83% |   3/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           922.06 |           916.95 |  −0.09% |   −1.56% to +1.11% |   2/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           204.35 |           206.20 |  +0.30% |   −1.05% to +5.86% |   3/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,730.05 |        21,239.73 |  +2.34% |   +1.34% to +3.30% |   6/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,858.74 |         6,977.48 |  +1.47% |   +0.82% to +2.34% |   6/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,131.11 |         1,431.55 | +26.49% | +25.33% to +27.30% |   6/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,187.72 |         9,216.52 |  −0.15% |   −3.34% to +0.31% |   1/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,847.50 |         3,896.40 |  +1.06% |   +0.10% to +1.80% |   5/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           680.21 |           770.62 | +13.70% | +11.54% to +14.76% |   6/6 |
| screen        | parse    | on       |     6 | JSON    |        20,553.70 |        20,504.85 |  −0.21% |   −0.61% to +0.44% |   2/6 |
| screen        | parse    | on       |     6 | CSS     |         5,888.24 |         5,857.73 |  −0.44% |   −0.97% to +0.53% |   2/6 |
| screen        | parse    | on       |     6 | ECMA5   |           909.66 |           904.19 |  −0.74% |   −0.99% to +1.15% |   1/6 |
| screen        | cst      | on       |     6 | JSON    |         6,029.98 |         6,042.64 |  −0.02% |   −1.37% to +1.09% |   3/6 |
| screen        | cst      | on       |     6 | CSS     |         2,552.80 |         2,560.73 |  +0.38% |   −0.57% to +1.19% |   4/6 |
| screen        | cst      | on       |     6 | ECMA5   |           453.69 |           462.75 |  +2.53% |  −0.38% to +49.78% |   4/6 |
| prefix-repeat | parse    | on       |    24 | JSON    |        20,638.82 |        21,196.31 |  +2.86% |   +2.11% to +3.20% | 24/24 |
| prefix-repeat | parse    | on       |    24 | CSS     |         6,833.14 |         6,935.87 |  +1.53% |   +1.26% to +1.69% | 24/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,126.78 |         1,427.89 | +26.87% | +26.47% to +27.09% | 24/24 |
| prefix-repeat | cst      | on       |    24 | JSON    |         9,159.88 |         9,162.43 |  +0.04% |   −0.50% to +0.38% | 12/24 |
| prefix-repeat | cst      | on       |    24 | CSS     |         3,854.59 |         3,870.08 |  +0.46% |   +0.03% to +0.73% | 17/24 |
| prefix-repeat | cst      | on       |    24 | ECMA5   |           679.45 |           770.96 | +13.65% | +13.03% to +14.14% | 24/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `3705ad5bf891e8cdf7b544ce0d0d823da20b9dce2b5a59e239a78d7fd9d5dcb2`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (07:48:44 UTC, 41.8 s)

| Round |   JSON |    CSS |    ECMA5 |
| ----: | -----: | -----: | -------: |
|     1 | −0.42% | +0.01% |   −1.07% |
|     2 | −0.82% | −0.92% |   +0.10% |
|     3 | −0.67% | −0.71% |   +1.98% |
|     4 | +0.91% | −0.80% | −0.0031% |
|     5 | +2.30% | −1.90% |   −0.92% |
|     6 | +0.93% | +0.84% |   −0.24% |

**colon-screen, cst, recovery on** (07:49:26 UTC, 42.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.81% | −1.15% | +4.88% |
|     2 | +2.03% | +0.56% | −0.07% |
|     3 | +0.85% | −1.97% | −0.45% |
|     4 | −0.30% | +1.65% | −1.65% |
|     5 | −1.41% | −0.17% | +0.67% |
|     6 | +1.63% | −0.01% | +6.85% |

**prefix-screen, parse, recovery on** (07:50:08 UTC, 41.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +3.55% | +0.83% | +26.83% |
|     2 | +1.65% | +1.38% | +25.52% |
|     3 | +2.21% | +2.41% | +27.73% |
|     4 | +2.46% | +2.26% | +26.15% |
|     5 | +1.02% | +0.81% | +26.88% |
|     6 | +3.05% | +1.56% | +25.14% |

**prefix-screen, cst, recovery on** (07:50:50 UTC, 41.8 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.27% | +1.58% | +10.97% |
|     2 | +0.64% | +0.51% | +12.11% |
|     3 | −0.02% | +2.01% | +14.62% |
|     4 | −0.04% | −0.30% | +14.03% |
|     5 | −2.24% | +0.81% | +14.91% |
|     6 | −4.44% | +1.31% | +13.37% |

**screen, parse, recovery on** (07:51:32 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.18% | −0.61% | −1.07% |
|     2 | −0.56% | +1.00% | −0.70% |
|     3 | −0.12% | −0.45% | −0.78% |
|     4 | −0.29% | −0.42% | −0.20% |
|     5 | +0.70% | −1.33% | +2.51% |
|     6 | −0.67% | +0.05% | −0.90% |

**screen, cst, recovery on** (07:52:13 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −2.05% | +0.65% | +46.42% |
|     2 | −0.22% | +1.03% |  −0.09% |
|     3 | +1.45% | +0.10% |  +4.10% |
|     4 | +0.73% | −1.02% | +53.15% |
|     5 | +0.19% | +1.36% |  +0.96% |
|     6 | −0.70% | −0.13% |  −0.67% |

**prefix-repeat, parse, recovery on** (07:53:07 UTC, 163.7 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +8.77% | +0.80% | +27.38% |
|     2 | +3.05% | +2.96% | +26.01% |
|     3 | +1.88% | +2.40% | +25.95% |
|     4 | +7.57% | +1.65% | +26.59% |
|     5 | +2.13% | +0.72% | +27.65% |
|     6 | +1.68% | +1.69% | +26.87% |
|     7 | +1.93% | +2.40% | +27.10% |
|     8 | +3.35% | +1.27% | +26.87% |
|     9 | +4.15% | +0.53% | +26.54% |
|    10 | +2.58% | +1.73% | +26.92% |
|    11 | +6.80% | +1.57% | +24.55% |
|    12 | +3.09% | +1.75% | +25.26% |
|    13 | +2.11% | +1.70% | +27.09% |
|    14 | +5.51% | +1.17% | +25.93% |
|    15 | +3.13% | +1.49% | +26.99% |
|    16 | +2.82% | +1.45% | +26.77% |
|    17 | +0.53% | +1.72% | +27.62% |
|    18 | +3.96% | +1.19% | +27.19% |
|    19 | +0.85% | +1.65% | +26.47% |
|    20 | +2.06% | +1.26% | +26.93% |
|    21 | +2.90% | +1.38% | +27.36% |
|    22 | +1.95% | +1.65% | +26.44% |
|    23 | +3.12% | +0.90% | +28.20% |
|    24 | +2.57% | +1.19% | +24.58% |

**prefix-repeat, cst, recovery on** (07:55:50 UTC, 165.8 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.68% | +0.24% | +15.09% |
|     2 | −0.61% | +0.97% | +13.88% |
|     3 | −0.44% | +0.92% | +16.22% |
|     4 | +1.35% | −0.33% | +14.14% |
|     5 | +0.36% | +1.21% | +13.98% |
|     6 | −0.01% | −0.18% | +14.34% |
|     7 | −0.01% | +1.21% | +15.45% |
|     8 | +1.34% | +4.47% | +12.62% |
|     9 | +1.52% | +1.87% | +12.23% |
|    10 | +0.63% | +0.67% | +14.02% |
|    11 | +0.09% | +0.46% | +13.54% |
|    12 | −0.95% | −2.14% | +12.65% |
|    13 | −0.50% | +0.28% | +13.27% |
|    14 | −4.90% | −0.56% | +10.67% |
|    15 | +0.42% | +0.74% | +13.29% |
|    16 | +1.08% | −0.27% | +15.34% |
|    17 | −0.66% | −0.53% | +12.97% |
|    18 | −0.62% | +0.46% | +10.48% |
|    19 | −0.55% | +0.03% | +13.03% |
|    20 | +0.30% | +0.73% | +13.75% |
|    21 | +0.38% | −0.45% | +15.14% |
|    22 | +0.53% | +0.64% | +10.94% |
|    23 | +0.20% | +0.51% | +14.39% |
|    24 | −0.05% | +0.13% | +13.08% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/eof-sentinel.patch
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
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
