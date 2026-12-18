# Compare token IDs before calling the matcher

[Patch](exact-id.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for embedded parsers. JSON gained 1.46% with recovery off and 1.27% with recovery on over 24 pairs.

`consumeInternal` accepts equal token IDs immediately. Different IDs still pass through the current matcher for token categories.
The patch keeps token advancement, CST insertion and error handling intact.

A separate run counted calls to `parser.tokenMatcher` during one valid parse. The reference called it for every `CONSUME`.

| Grammar | Reference calls | Candidate calls | Category matches |
| ------- | --------------: | --------------: | ---------------: |
| JSON    |           2,950 |               1 |                0 |
| CSS     |           3,794 |             559 |                0 |
| ECMA5   |           9,443 |           1,858 |            1,857 |

Both builds still call the matcher for the final EOF test. CSS also tests separators.
The counts describe JavaScript calls before V8 inlining. They do not measure the number of machine calls.

The JSON parse gain held in both execution orders. With recovery off, the medians were +1.93% with the reference first and +0.82% with the candidate first.
The CSS parse medians improved by 0.60% and 0.78%. One CSS pair with recovery on lost 47.63%. The table retains this pair.
All six CST intervals in the 24-pair repeat include zero. The ECMA5 parse intervals also include zero.

The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.
The [nested JSON test](../../../README.md#nested-input) reached depth 781 in both parsers for both builds.
The [234 recovery comparisons](../../../README.md#recovery-comparisons) matched the reference.
Extensions that replace the internal matcher lose the call for equal IDs. Test this assumption before adoption.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |       95% interval |  Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | -----------------: | ----: |
| screen | parse    | off      |     6 | JSON    |        21,225.70 |        21,404.73 | +0.81% | +0.0043% to +1.41% |   5/6 |
| screen | parse    | off      |     6 | CSS     |         6,304.06 |         6,346.63 | +0.84% |   +0.18% to +1.15% |   6/6 |
| screen | parse    | off      |     6 | ECMA5   |           964.60 |           963.33 | −0.25% |   −0.77% to +0.43% |   2/6 |
| screen | parse    | on       |     6 | JSON    |        20,730.52 |        21,090.64 | +1.34% |   +0.37% to +1.93% |   5/6 |
| screen | parse    | on       |     6 | CSS     |         5,939.85 |         6,006.35 | +1.13% |   +0.61% to +1.59% |   6/6 |
| screen | parse    | on       |     6 | ECMA5   |           920.00 |           919.97 | +0.14% |   −0.79% to +1.17% |   3/6 |
| screen | cst      | off      |     6 | JSON    |         6,056.72 |         6,066.82 | +0.37% |   −0.97% to +1.28% |   5/6 |
| screen | cst      | off      |     6 | CSS     |         2,534.11 |         2,549.35 | +0.71% |   −0.21% to +4.80% |   4/6 |
| screen | cst      | off      |     6 | ECMA5   |           458.47 |           454.77 | −0.60% |   −3.14% to +0.74% |   2/6 |
| screen | cst      | on       |     6 | JSON    |         5,978.87 |         6,023.16 | +0.93% |   +0.16% to +2.15% |   5/6 |
| screen | cst      | on       |     6 | CSS     |         2,517.09 |         2,511.19 | +0.22% |   −0.92% to +1.14% |   4/6 |
| screen | cst      | on       |     6 | ECMA5   |           448.51 |           451.66 | +0.10% |  −0.82% to +23.69% |   4/6 |
| repeat | parse    | off      |    24 | JSON    |        20,644.12 |        20,824.76 | +1.46% |   +0.74% to +2.17% | 23/24 |
| repeat | parse    | off      |    24 | CSS     |         6,074.10 |         6,114.13 | +0.60% |   +0.03% to +1.09% | 17/24 |
| repeat | parse    | off      |    24 | ECMA5   |           918.22 |           916.72 | +0.02% |   −0.68% to +0.53% | 12/24 |
| repeat | parse    | on       |    24 | JSON    |        20,121.39 |        20,386.24 | +1.27% |   +0.95% to +1.69% | 21/24 |
| repeat | parse    | on       |    24 | CSS     |         5,730.93 |         5,764.12 | +0.78% |   +0.09% to +1.36% | 17/24 |
| repeat | parse    | on       |    24 | ECMA5   |           878.78 |           878.05 | −0.37% |   −0.71% to +0.43% | 11/24 |
| repeat | cst      | off      |    24 | JSON    |         5,857.15 |         5,852.02 | +0.19% |   −0.33% to +0.85% | 14/24 |
| repeat | cst      | off      |    24 | CSS     |         2,511.96 |         2,524.59 | +0.38% |   −0.31% to +0.79% | 14/24 |
| repeat | cst      | off      |    24 | ECMA5   |           449.46 |           451.89 | +0.52% |   −0.42% to +1.49% | 14/24 |
| repeat | cst      | on       |    24 | JSON    |         5,847.74 |         5,841.74 | +0.30% |   −0.30% to +1.23% | 15/24 |
| repeat | cst      | on       |    24 | CSS     |         2,447.57 |         2,463.05 | +0.36% |   −0.31% to +1.58% | 12/24 |
| repeat | cst      | on       |    24 | ECMA5   |           442.67 |           441.67 | −0.55% |   −1.08% to +0.32% |  9/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `e132fd961c4586ed8333bb95eaaa14c2417139978d10ddbcd51befa8eace967e`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:29:46 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.51% | +0.97% | +0.17% |
|     2 | +0.44% | +0.21% | +0.68% |
|     3 | −0.32% | +0.14% | −0.25% |
|     4 | +1.30% | +1.18% | −0.50% |
|     5 | +0.33% | +1.11% | −1.04% |
|     6 | +1.18% | +0.71% | −0.26% |

**screen, parse, recovery on** (02:30:27 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.04% | +0.84% | −0.40% |
|     2 | +2.01% | +0.38% | +1.21% |
|     3 | +1.63% | +1.58% | −1.03% |
|     4 | +0.88% | +1.16% | +0.68% |
|     5 | −0.15% | +1.09% | −0.56% |
|     6 | +1.84% | +1.60% | +1.13% |

**screen, cst, recovery off** (02:31:09 UTC, 42.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.27% | −0.26% | +0.03% |
|     2 | +0.12% | +0.07% | +1.45% |
|     3 | +1.29% | +7.43% | −3.76% |
|     4 | −2.05% | +2.17% | −2.51% |
|     5 | +0.58% | +1.36% | −0.35% |
|     6 | +0.17% | −0.16% | −0.85% |

**screen, cst, recovery on** (02:31:51 UTC, 42.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +0.61% | +1.77% |  +0.13% |
|     2 | −0.28% | +0.11% |  −0.39% |
|     3 | +0.62% | +0.33% |  +2.32% |
|     4 | +1.70% | −0.82% |  −1.24% |
|     5 | +1.24% | −1.01% | +45.06% |
|     6 | +2.60% | +0.51% |  +0.07% |

**repeat, parse, recovery off** (02:32:46 UTC, 165.1 s)

| Round |     JSON |    CSS |  ECMA5 |
| ----: | -------: | -----: | -----: |
|     1 |   +2.18% | +0.38% | +0.33% |
|     2 |   +0.20% | +0.78% | −0.46% |
|     3 |   +1.62% | +1.14% | −0.52% |
|     4 |   +0.74% | −2.30% | +3.10% |
|     5 |   +2.56% | +0.59% | +0.92% |
|     6 |   +2.13% | +2.73% | +1.35% |
|     7 |   +2.44% | −0.28% | +1.07% |
|     8 |   +0.37% | +0.61% | +1.20% |
|     9 |   +3.24% | −0.75% | +0.13% |
|    10 |   +1.34% | +0.88% | −0.71% |
|    11 |   +1.67% | −0.18% | +0.09% |
|    12 |   +0.90% | +0.15% | −0.73% |
|    13 |   +0.03% | +3.68% | +1.78% |
|    14 |   +2.17% | +0.03% | −0.33% |
|    15 |   +0.80% | +0.44% | −2.07% |
|    16 |   +2.19% | +1.09% | −1.51% |
|    17 | −0.0033% | −0.42% | +0.20% |
|    18 |   +1.59% | +1.49% | −1.27% |
|    19 |   +3.71% | +1.75% | +0.58% |
|    20 |   +0.65% | −0.27% | −1.42% |
|    21 |   +2.44% | +3.23% | −0.68% |
|    22 |   +0.68% | +1.60% | −0.95% |
|    23 |   +1.05% | +0.70% | +0.53% |
|    24 |   +0.71% | −0.50% | −0.06% |

**repeat, parse, recovery on** (02:35:31 UTC, 165.5 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | −0.75% |  +1.48% | +0.43% |
|     2 | +0.70% |  +0.54% | −0.53% |
|     3 | +1.72% |  +0.96% | −0.71% |
|     4 | +0.84% |  +1.36% | −1.36% |
|     5 | +1.17% |  +1.14% | +2.37% |
|     6 | +1.02% |  −1.43% | +0.35% |
|     7 | +1.62% |  +1.42% | −1.58% |
|     8 | +0.89% |  +4.44% | −1.20% |
|     9 | +1.69% |  +0.75% | −2.85% |
|    10 | +2.02% |  +0.79% | −0.78% |
|    11 | +1.16% |  −1.24% | −0.71% |
|    12 | +1.79% |  +0.76% | +0.20% |
|    13 | +1.68% |  +1.50% | +0.84% |
|    14 | +1.05% |  +0.09% | −1.05% |
|    15 | +3.62% |  +3.99% | +0.61% |
|    16 | +1.88% |  −0.56% | −0.59% |
|    17 | +1.64% | −47.63% | +0.44% |
|    18 | −0.74% |  −1.44% | −0.59% |
|    19 | −0.05% |  +1.31% | +1.36% |
|    20 | +1.37% |  +1.78% | +1.75% |
|    21 | +5.53% |  +1.72% | +1.28% |
|    22 | +1.92% |  −0.25% | −0.21% |
|    23 | +0.95% |  −0.63% | +0.21% |
|    24 | +0.04% |  +0.76% | −0.94% |

**repeat, cst, recovery off** (02:38:17 UTC, 167.8 s)

| Round |     JSON |    CSS |   ECMA5 |
| ----: | -------: | -----: | ------: |
|     1 |   −0.12% | +1.61% |  −0.35% |
|     2 |   −0.81% | +2.71% |  −0.28% |
|     3 |   +1.52% | +0.20% |  +1.34% |
|     4 |   +0.30% | −0.62% |  +2.35% |
|     5 |   +2.05% | +2.63% |  +1.49% |
|     6 |   +0.85% | −0.22% |  +1.83% |
|     7 | +0.0025% | −0.62% |  +0.09% |
|     8 |   −0.28% | +0.46% | −30.94% |
|     9 |   −0.02% | −1.07% |  −0.58% |
|    10 |   −1.93% | +0.32% |  +2.10% |
|    11 |   +0.56% | −0.04% |  +0.66% |
|    12 |   −1.46% | −0.38% |  +0.83% |
|    13 |   −1.63% | +0.79% |  −0.83% |
|    14 |   +0.08% | +0.79% |  +0.44% |
|    15 |   +1.61% | −3.63% |  +1.70% |
|    16 |   −1.66% | −0.31% |  −2.21% |
|    17 |   +0.48% | +1.43% |  −1.79% |
|    18 |   −0.64% | +0.71% |  +1.54% |
|    19 |   +1.64% | +1.55% |  +2.96% |
|    20 |   +0.39% | +1.12% |  +3.64% |
|    21 |   +1.54% | −1.23% |  −1.29% |
|    22 |   +1.16% | −1.55% |  +0.60% |
|    23 |   +2.03% | +0.50% |  −0.26% |
|    24 |   −1.05% | +0.43% |  −1.94% |

**repeat, cst, recovery on** (02:41:10 UTC, 168.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.77% | +1.58% |  −0.54% |
|     2 | +0.30% | −0.21% | +41.47% |
|     3 | −1.64% | +1.15% |  +2.83% |
|     4 | +0.08% | −2.31% |  −0.56% |
|     5 | +1.34% | −0.29% |  +0.16% |
|     6 | −0.37% | +1.80% |  −1.49% |
|     7 | −0.30% | −0.31% |  +2.09% |
|     8 | +2.58% | +3.41% |  −0.03% |
|     9 | +0.05% | −0.27% |  −0.72% |
|    10 | −1.01% | −0.45% |  −2.73% |
|    11 | +1.23% | −0.98% |  +4.84% |
|    12 | +3.56% | −1.16% |  −1.75% |
|    13 | +0.40% | +0.86% |  −1.08% |
|    14 | +2.27% | −2.10% |  +0.67% |
|    15 | +0.29% | +1.54% |  +0.31% |
|    16 | +1.02% | +1.66% |  −0.69% |
|    17 | −2.77% | −2.71% | −30.94% |
|    18 | +1.14% | +1.31% |  −2.49% |
|    19 | +2.26% | −0.35% |  −1.83% |
|    20 | −2.83% | +3.25% | +48.50% |
|    21 | +1.98% | +2.16% |  −3.12% |
|    22 | −0.04% | −0.14% |  +4.09% |
|    23 | −3.09% | +1.90% |  −0.24% |
|    24 | +1.63% | +1.68% |  −0.79% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/token-matching/exact-id.patch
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
```
