# Index each decision cache by occurrence before rule

[Patch](occurrence-first.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate on valid input. All six parse intervals show gains of 0.53–1.54% at the median over 24 pairs.

The six caches store one row per rule that uses a DSL method. Each row holds the functions for that rule.
The patch stores one row per occurrence of each method. All rules share the row for occurrence zero.
This changes the two indexes on reads and writes. It leaves the lookahead functions intact.
The [earlier one-token array](../../discarded/alternative-lookahead/one-token-array.md) changed the mapping from a token to a choice inside a function.

The three grammars made 859, 1,672 and 11,299 calls to `orInternal` per valid document.
JSON and CSS used occurrence zero for all calls. ECMA5 used it for 10,190 calls.

| Grammar | Functions | Rows before | Rows after | Sum of array lengths before | Sum after |
| ------- | --------: | ----------: | ---------: | --------------------------: | --------: |
| JSON    |         6 |           6 |          3 |                          19 |        16 |
| CSS     |        34 |          30 |          9 |                         159 |       173 |
| ECMA5   |        61 |          53 |          9 |                         296 |       430 |

The sum includes outer arrays and holes. It does not measure bytes.
The [retained heap test](../../../README.md#decision-cache-size) gave 6.37 KiB per ECMA5 cache set. The reference used 12.34 KiB.
The [24-pair repeats](#throughput) gave gains in both execution orders for all six parse comparisons.
ECMA5 won all 48 parse pairs. Its CST gains were 1.08% and 0.80%. Both JSON CST intervals include zero.

The [192 occurrence cases](../../../README.md#occurrence-indexes), 16 gate cases and [384 repetition cases](../../../README.md#repetition-gates) matched the reference.
So did the [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md).
Extensions that inspect private cache rows must reverse their indexes.
The patch kept separate entries in the [fractional index test](../../discarded/decision-cache/flat-array.md).

### Stack exhaustion

The [nested input test](../../../README.md#nested-input) stopped once with `RangeError: Invalid array length` during error reporting.
An instrumented run saw a rule stack index of −2 at that failure. The expected index after root cleanup is −1.
The parser accepted the next short document. The original test then reached depth 781 in three processes per parser type.
In a separate repeat, all six processes per parser type reached 781 for both builds.
The first failure occurred during a search beyond the stack limit.
An [injected error at rule entry](../../discarded/rule-state/enter-before-try.md) reproduced the failure on `master` and this candidate.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ----: |
| screen        | parse    | off      |     6 | JSON    |        21,153.69 |        21,354.54 | +0.76% |  +0.38% to +0.97% |   6/6 |
| screen        | parse    | off      |     6 | CSS     |         6,262.51 |         6,362.14 | +1.68% |  +0.97% to +4.17% |   6/6 |
| screen        | parse    | off      |     6 | ECMA5   |           959.94 |           964.59 | +1.00% |  −2.27% to +1.41% |   4/6 |
| screen        | parse    | on       |     6 | JSON    |        20,865.89 |        21,007.89 | +0.81% |  +0.39% to +1.05% |   6/6 |
| screen        | parse    | on       |     6 | CSS     |         5,959.71 |         6,007.00 | +0.29% |  −0.64% to +1.98% |   4/6 |
| screen        | parse    | on       |     6 | ECMA5   |           920.06 |           935.57 | +1.89% |  +0.93% to +2.24% |   6/6 |
| screen        | cst      | off      |     6 | JSON    |         6,074.51 |         6,094.52 | +0.92% |  −2.36% to +1.75% |   4/6 |
| screen        | cst      | off      |     6 | CSS     |         2,626.69 |         2,617.84 | −0.57% |  −0.96% to +0.89% |   2/6 |
| screen        | cst      | off      |     6 | ECMA5   |           472.90 |           478.28 | +1.11% |  +0.40% to +1.81% |   6/6 |
| screen        | cst      | on       |     6 | JSON    |         6,054.76 |         6,071.31 | +0.34% |  −1.87% to +1.28% |   4/6 |
| screen        | cst      | on       |     6 | CSS     |         2,570.71 |         2,591.22 | +0.66% |  −0.02% to +1.54% |   5/6 |
| screen        | cst      | on       |     6 | ECMA5   |           468.41 |           469.58 | −0.08% |  −0.40% to +0.57% |   1/6 |
| repeat        | parse    | off      |    24 | JSON    |        20,970.39 |        21,086.40 | +0.53% |  +0.31% to +0.99% | 18/24 |
| repeat        | parse    | off      |    24 | CSS     |         6,296.26 |         6,349.33 | +0.96% |  +0.63% to +1.09% | 20/24 |
| repeat        | parse    | off      |    24 | ECMA5   |           957.42 |           971.40 | +1.54% |  +1.14% to +2.17% | 24/24 |
| repeat        | parse    | on       |    24 | JSON    |        20,642.59 |        20,810.48 | +0.85% |  +0.52% to +1.15% | 22/24 |
| repeat        | parse    | on       |    24 | CSS     |         5,907.30 |         5,984.93 | +1.33% |  +1.03% to +1.89% | 22/24 |
| repeat        | parse    | on       |    24 | ECMA5   |           910.83 |           921.11 | +1.34% |  +0.84% to +1.87% | 24/24 |
| repeat        | cst      | off      |    24 | JSON    |         6,084.41 |         6,042.23 | −0.29% |  −0.83% to +0.79% | 10/24 |
| repeat        | cst      | off      |    24 | CSS     |         2,596.74 |         2,606.77 | +0.59% |  +0.09% to +0.80% | 17/24 |
| repeat        | cst      | off      |    24 | ECMA5   |           472.01 |           476.78 | +1.08% |  +0.37% to +1.45% | 21/24 |
| repeat        | cst      | on       |    24 | JSON    |         6,061.71 |         6,054.96 | −0.22% |  −0.83% to +0.19% | 11/24 |
| repeat        | cst      | on       |    24 | CSS     |         2,555.69 |         2,569.32 | +0.58% |  +0.09% to +0.88% | 17/24 |
| repeat        | cst      | on       |    24 | ECMA5   |           464.66 |           468.20 | +0.80% |  +0.36% to +1.42% | 18/24 |
| colon-screen  | parse    | on       |     6 | JSON    |           918.55 |           918.47 | −0.04% |  −0.33% to +0.52% |   3/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,236.90 |         1,236.95 | +0.16% |  −1.15% to +1.26% |   4/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           365.18 |           367.61 | +0.50% |  +0.12% to +1.32% |   5/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           796.86 |           803.81 | +0.52% |  −0.01% to +1.43% |   5/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           909.94 |           921.86 | +1.74% | −0.14% to +19.64% |   5/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           203.50 |           203.91 | −0.55% |  −2.50% to +2.67% |   3/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,676.71 |        20,721.09 | −0.05% |  −0.30% to +0.77% |   3/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,819.81 |         6,848.30 | +0.49% |  +0.12% to +0.85% |   6/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,126.11 |         1,139.28 | +1.03% |  +0.48% to +1.60% |   6/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,121.44 |         9,165.30 | +0.81% |  −0.66% to +1.30% |   4/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,848.18 |         3,875.62 | +0.83% |  −0.15% to +1.82% |   5/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           681.52 |           686.09 | −0.08% |  −1.04% to +1.32% |   2/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `561951c94bd0cee0cca3cb337398d5a7d2512a8ce9467ce30fc6397a7a7d8b6e`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (04:56:37 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.23% | +1.02% | +1.05% |
|     2 | +0.88% | +0.91% | −3.66% |
|     3 | +0.91% | +6.05% | +0.94% |
|     4 | +0.53% | +1.43% | +1.44% |
|     5 | +1.03% | +1.92% | −0.89% |
|     6 | +0.64% | +2.30% | +1.38% |

**screen, parse, recovery on** (04:57:18 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.75% | +0.24% | +1.92% |
|     2 | +0.90% | +2.86% | +2.56% |
|     3 | +0.87% | −0.61% | +1.87% |
|     4 | +0.41% | +0.33% | +1.03% |
|     5 | +1.20% | −0.68% | +0.82% |
|     6 | +0.37% | +1.09% | +1.90% |

**screen, cst, recovery off** (04:58:00 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.47% | +0.45% | +1.99% |
|     2 | −4.13% | −1.07% | +1.62% |
|     3 | +1.41% | +1.33% | +0.09% |
|     4 | +2.03% | −0.70% | +0.97% |
|     5 | −0.59% | −0.86% | +1.25% |
|     6 | +0.43% | −0.45% | +0.71% |

**screen, cst, recovery on** (04:58:42 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.31% | +0.68% | −0.41% |
|     2 | +0.37% | +1.69% | −0.04% |
|     3 | +0.49% | +1.39% | −0.40% |
|     4 | −0.44% | −0.26% | −0.03% |
|     5 | +2.08% | +0.64% | −0.11% |
|     6 | −3.31% | +0.21% | +1.16% |

**repeat, parse, recovery off** (04:59:31 UTC, 163.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.45% | +1.37% | +1.27% |
|     2 | +0.36% | +1.30% | +1.41% |
|     3 | +1.11% | +1.09% | +2.16% |
|     4 | +0.44% | +1.07% | +2.17% |
|     5 | −0.14% | +0.25% | +0.95% |
|     6 | −3.39% | −0.18% | +2.61% |
|     7 | +0.51% | +0.99% | +2.31% |
|     8 | +2.11% | +0.78% | +0.80% |
|     9 | +1.63% | +0.28% | +2.58% |
|    10 | −2.21% | +0.97% | +1.72% |
|    11 | −0.36% | +1.38% | +0.99% |
|    12 | +0.47% | +0.25% | +0.50% |
|    13 | +0.97% | +1.09% | +2.82% |
|    14 | −0.15% | +0.83% | +1.45% |
|    15 | +1.54% | +1.64% | +1.28% |
|    16 | +1.12% | +2.42% | +0.68% |
|    17 | +0.56% | +1.19% | +0.05% |
|    18 | +0.99% | +1.03% | +1.19% |
|    19 | +0.99% | −0.29% | +0.91% |
|    20 | −0.35% | −0.51% | +2.64% |
|    21 | +0.16% | +0.73% | +2.17% |
|    22 | +1.15% | +0.96% | +2.27% |
|    23 | +0.89% | +0.63% | +1.67% |
|    24 | +0.99% | −0.27% | +1.63% |

**repeat, parse, recovery on** (05:02:14 UTC, 163.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.91% | +2.00% | +2.16% |
|     2 | +0.82% | +0.80% | +0.42% |
|     3 | +0.49% | +2.57% | +1.55% |
|     4 | +0.52% | +1.34% | +1.02% |
|     5 | +1.74% | +1.69% | +1.05% |
|     6 | −0.12% | +2.02% | +0.72% |
|     7 | +0.20% | +0.98% | +0.81% |
|     8 | +0.91% | +1.89% | +0.30% |
|     9 | +0.89% | +1.02% | +1.87% |
|    10 | +3.13% | +1.24% | +0.83% |
|    11 | +0.46% | +1.62% | +1.79% |
|    12 | +0.98% | +1.99% | +0.84% |
|    13 | +1.27% | +1.19% | +1.98% |
|    14 | +0.71% | +1.03% | +0.82% |
|    15 | +0.81% | +3.02% | +0.85% |
|    16 | −0.02% | −1.09% | +2.21% |
|    17 | +1.20% | −1.19% | +2.81% |
|    18 | +2.77% | +1.32% | +1.39% |
|    19 | +0.41% | +1.54% | +1.87% |
|    20 | +2.52% | +0.84% | +3.71% |
|    21 | +1.23% | +0.36% | +1.29% |
|    22 | +1.15% | +2.63% | +2.32% |
|    23 | +0.22% | +2.59% | +1.89% |
|    24 | +0.73% | +1.31% | +0.49% |

**repeat, cst, recovery off** (05:04:58 UTC, 166.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −1.57% | −0.45% | +2.08% |
|     2 | −1.44% | +1.63% | +0.45% |
|     3 | −0.78% | +1.01% | +0.37% |
|     4 | −2.01% | +0.60% | +1.67% |
|     5 | −0.39% | +0.72% | +0.10% |
|     6 | −0.63% | +0.81% | +3.14% |
|     7 | +1.96% | +0.79% | +1.67% |
|     8 | +1.42% | −1.02% | +0.21% |
|     9 | −0.83% | +0.21% | +1.16% |
|    10 | +1.41% | −1.29% | +7.24% |
|    11 | +0.87% | +1.07% | +1.24% |
|    12 | −1.97% | −1.75% | +1.82% |
|    13 | −0.04% | −1.00% | −0.10% |
|    14 | −0.19% | +0.97% | −0.12% |
|    15 | −0.74% | +0.57% | −1.09% |
|    16 | +0.79% | +0.93% | +1.26% |
|    17 | −0.88% | +0.23% | +0.38% |
|    18 | +1.48% | +0.09% | +2.20% |
|    19 | +0.13% | +0.80% | +1.19% |
|    20 | −1.28% | +0.71% | +0.32% |
|    21 | −1.41% | −0.43% | +1.31% |
|    22 | +1.61% | +0.52% | +0.27% |
|    23 | +0.12% | −0.29% | +0.93% |
|    24 | +0.79% | +2.30% | +0.99% |

**repeat, cst, recovery on** (05:08:04 UTC, 166.3 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.78% | +0.19% |  −0.40% |
|     2 | −1.92% | −0.01% |  +0.36% |
|     3 | −1.00% | +0.15% |  +0.42% |
|     4 | +0.09% | +0.88% |  +1.27% |
|     5 | −2.41% | +0.79% |  +0.96% |
|     6 | +3.59% | −0.30% |  −0.04% |
|     7 | −1.53% | +0.61% |  +2.41% |
|     8 | +2.16% | +0.93% |  +2.61% |
|     9 | −1.74% | +1.43% |  +0.79% |
|    10 | −0.21% | +0.75% | −33.06% |
|    11 | +2.82% | +0.34% |  +0.59% |
|    12 | −0.52% | +1.17% |  +1.42% |
|    13 | +0.22% | +1.61% |  +2.13% |
|    14 | −1.11% | +0.55% |  +0.82% |
|    15 | −1.27% | −0.11% |  +1.82% |
|    16 | +0.90% | +0.66% |  +0.11% |
|    17 | +0.18% | +2.36% |  −0.89% |
|    18 | −0.83% | +1.85% |  +2.27% |
|    19 | +2.19% | +0.96% |  −0.45% |
|    20 | +0.17% | +0.20% |  −2.10% |
|    21 | +0.19% | −0.89% |  +2.32% |
|    22 | +1.81% | −0.37% |  +1.24% |
|    23 | −0.24% | −2.00% |  +1.59% |
|    24 | −0.58% | −0.17% |  +0.45% |

**colon-screen, parse, recovery on** (05:10:50 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.26% | −1.20% | +1.25% |
|     2 | −0.32% | +1.45% | +0.50% |
|     3 | +0.79% | +0.10% | +0.50% |
|     4 | −0.19% | −1.09% | +1.38% |
|     5 | −0.35% | +0.21% | +0.42% |
|     6 | +0.11% | +1.06% | −0.17% |

**colon-screen, cst, recovery on** (05:11:32 UTC, 42.9 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +0.53% |  −0.94% | −1.15% |
|     2 | +1.34% |  +2.46% | +0.35% |
|     3 | +1.52% | +17.97% | −3.53% |
|     4 | −0.11% | +21.31% | −1.46% |
|     5 | +0.51% |  +0.66% | +0.05% |
|     6 | +0.09% |  +1.01% | +4.98% |

**prefix-screen, parse, recovery on** (05:12:15 UTC, 41.4 s)

| Round |   JSON |      CSS |  ECMA5 |
| ----: | -----: | -------: | -----: |
|     1 | −0.21% | +0.0029% | +1.01% |
|     2 | +0.83% |   +0.44% | +1.94% |
|     3 | +0.71% |   +0.75% | +0.60% |
|     4 | −0.24% |   +0.54% | +1.25% |
|     5 | −0.37% |   +0.95% | +1.04% |
|     6 | +0.12% |   +0.24% | +0.37% |

**prefix-screen, cst, recovery on** (05:12:56 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.04% | +2.18% | −0.03% |
|     2 | +1.33% | +1.46% | −0.14% |
|     3 | −0.46% | +0.40% | +0.91% |
|     4 | −0.86% | +1.25% | −0.87% |
|     5 | +1.28% | −0.42% | −1.20% |
|     6 | +0.58% | +0.11% | +1.73% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/decision-cache/occurrence-first.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
