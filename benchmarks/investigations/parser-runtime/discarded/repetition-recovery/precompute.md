# Compute recovery data for repetitions during grammar analysis

[Patch](precompute.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the current timing. ECMA5 gained 1.27% in parse mode, but CSS lost 0.70% in CST mode with recovery on.

The [earlier argument experiment](skip-arguments.md) skipped recovery setup with recovery off.
This patch runs the four repetition walkers during grammar analysis with recovery on.
The parser builds all cache entries, even for rules that the input never uses.
After each repetition, the parser reads the entry directly. The call no longer needs a walker or a cache miss test.

The table counts calls to `attemptInRepetitionRecovery` in one valid document per grammar with recovery on.
The reference cached each entry after the first call. It used 2 entries for JSON, 8 for CSS and 13 for ECMA5.
The table shows all entries in the candidate. V8 also inlined the reference function into `manyInternal` in an ECMA5 trace.

| Grammar | Cache entries | Calls | Followed by a terminal | End of a nested rule | End of the root rule | Other |
| ------- | ------------: | ----: | ---------------------: | -------------------: | -------------------: | ----: |
| JSON    |             2 |   133 |                    133 |                    0 |                    0 |     0 |
| CSS     |             9 | 1,449 |                    222 |                1,003 |                    1 |   223 |
| ECMA5   |            17 | 9,297 |                    368 |                6,240 |                    0 | 2,689 |

In the 24-pair repeats, ECMA5 won 22 parse pairs. CSS lost 18 CST pairs. Both results held in both execution orders.
The initial JSON CST loss did not repeat.
With [a new parser per document](../../../README.md#new-parser-per-document), the JSON parse lost 0.51% and the CSS CST lost 0.42%.
All these repeats used recovery.

The test compared 28 entries per parser type with the reference walkers. It compared token names, occurrence indexes and end flags.
The entries retained their identities after a parse. With recovery off, the four caches stayed empty after construction.
The patch also tests the separate entries for `MANY` and `AT_LEAST_ONE` before the first parse.

The [384 gate cases](../../../README.md#repetition-gates), [192 occurrence cases](../../../README.md#occurrence-indexes), [126 reuse cases](../../../README.md#cst-reuse) and [4,530 grammar comparisons](../../../README.md#grammar-paths) passed.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [387 resynchronization cases](../../../README.md#resynchronization), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](matched-separator.md) matched the reference.
Extensions that replace the internal recovery methods need to account for the change to the argument list.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run          | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |       95% interval |  Wins |
| ------------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | -----------------: | ----: |
| screen       | parse    | off      |     6 | JSON    |        20,379.77 |        20,272.15 | −0.50% |   −0.83% to +0.10% |   1/6 |
| screen       | parse    | off      |     6 | CSS     |         6,073.54 |         6,076.04 | +0.16% |   −0.26% to +0.27% |   4/6 |
| screen       | parse    | off      |     6 | ECMA5   |           922.79 |           922.72 | −0.36% |   −1.40% to +2.22% |   2/6 |
| screen       | parse    | on       |     6 | JSON    |        19,929.06 |        19,980.15 | +0.11% |   −3.06% to +1.63% |   4/6 |
| screen       | parse    | on       |     6 | CSS     |         5,691.63 |         5,722.90 | +0.39% |   −0.65% to +2.41% |   4/6 |
| screen       | parse    | on       |     6 | ECMA5   |           882.17 |           891.25 | +1.15% |   +0.63% to +1.99% |   6/6 |
| screen       | cst      | off      |     6 | JSON    |         5,805.88 |         5,869.34 | +0.05% |   −1.32% to +1.88% |   3/6 |
| screen       | cst      | off      |     6 | CSS     |         2,492.43 |         2,500.03 | +0.23% |   −0.79% to +1.46% |   4/6 |
| screen       | cst      | off      |     6 | ECMA5   |           450.17 |           449.17 | −0.33% |   −1.03% to +0.45% |   3/6 |
| screen       | cst      | on       |     6 | JSON    |         5,808.37 |         5,757.33 | −0.87% |   −1.17% to −0.56% |   0/6 |
| screen       | cst      | on       |     6 | CSS     |         2,456.17 |         2,441.26 | −0.72% |   −2.05% to −0.15% |   1/6 |
| screen       | cst      | on       |     6 | ECMA5   |           437.77 |           443.75 | +0.72% | −15.11% to +45.74% |   3/6 |
| fresh-screen | parse    | on       |     6 | JSON    |           551.58 |           545.95 | −0.85% |   −2.53% to −0.48% |   0/6 |
| fresh-screen | parse    | on       |     6 | CSS     |           271.00 |           269.99 | −0.22% |   −1.63% to +0.57% |   1/6 |
| fresh-screen | parse    | on       |     6 | ECMA5   |            86.97 |            86.74 | −0.10% |   −1.35% to +1.25% |   2/6 |
| fresh-screen | cst      | on       |     6 | JSON    |           474.73 |           470.54 | −0.45% |   −2.58% to +1.25% |   2/6 |
| fresh-screen | cst      | on       |     6 | CSS     |           236.93 |           235.43 | −1.15% |   −1.90% to −0.19% |   1/6 |
| fresh-screen | cst      | on       |     6 | ECMA5   |            71.53 |            71.98 | +0.47% |   −6.22% to +1.21% |   5/6 |
| repeat       | parse    | on       |    24 | ECMA5   |           873.79 |           886.51 | +1.27% |   +0.90% to +1.96% | 22/24 |
| repeat       | cst      | on       |    24 | JSON    |         5,840.45 |         5,875.95 | +0.26% |   −0.52% to +1.18% | 13/24 |
| repeat       | cst      | on       |    24 | CSS     |         2,493.90 |         2,477.63 | −0.70% |   −1.18% to −0.32% |  6/24 |
| fresh-repeat | parse    | on       |    24 | JSON    |           562.04 |           561.54 | −0.51% |   −0.75% to −0.07% |  6/24 |
| fresh-repeat | cst      | on       |    24 | CSS     |           243.43 |           242.66 | −0.42% |   −0.63% to −0.19% |  6/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `4b2adbf7450d274a95fce464c720d8b355e5fb92f08e79429de5f9a702d679b1`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (08:32:01 UTC, 41.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.57% | −0.51% | −1.79% |
|     2 | −0.69% | +0.19% | +2.17% |
|     3 | −0.42% | +0.28% | −0.01% |
|     4 | −0.12% | +0.27% | +2.28% |
|     5 | +0.33% | +0.13% | −1.01% |
|     6 | −0.97% | −0.01% | −0.72% |

**screen, parse, recovery on** (08:32:43 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.04% | −0.41% | +0.84% |
|     2 | +1.24% | +3.21% | +2.41% |
|     3 | +0.19% | +1.62% | +0.42% |
|     4 | +2.02% | −0.90% | +1.56% |
|     5 | −1.31% | +0.38% | +1.24% |
|     6 | −4.82% | +0.41% | +1.06% |

**screen, cst, recovery off** (08:33:24 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.52% | −0.37% | −0.89% |
|     2 | +1.06% | −1.20% | −1.08% |
|     3 | −1.84% | +0.41% | −0.98% |
|     4 | +0.62% | +0.04% | +0.31% |
|     5 | +2.69% | +2.39% | +0.59% |
|     6 | −0.80% | +0.54% | +0.23% |

**screen, cst, recovery on** (08:34:06 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.92% | −0.34% |  −0.49% |
|     2 | −0.42% | −1.06% | +43.83% |
|     3 | −1.27% | −0.73% |  +1.93% |
|     4 | −0.82% | +0.04% | −28.15% |
|     5 | −0.70% | −3.05% | +47.64% |
|     6 | −1.06% | −0.72% |  −2.07% |

**fresh-screen, parse, recovery on** (08:34:48 UTC, 42.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −1.42% | −0.09% | +2.03% |
|     2 | −3.64% | −0.35% | +0.46% |
|     3 | −0.34% | −1.42% | −0.39% |
|     4 | −0.63% | −1.83% | −2.31% |
|     5 | −0.61% | −0.10% | −0.08% |
|     6 | −1.08% | +1.22% | −0.11% |

**fresh-screen, cst, recovery on** (08:35:31 UTC, 43.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −3.23% | −1.89% |  +1.20% |
|     2 | +0.39% | −0.97% |  +0.46% |
|     3 | −1.92% | −1.91% |  +0.47% |
|     4 | −0.88% | −1.33% | −12.85% |
|     5 | −0.01% | +0.13% |  +1.22% |
|     6 | +2.11% | −0.51% |  +0.42% |

**repeat, parse, recovery on** (08:36:24 UTC, 55.3 s)

| Round |  ECMA5 |
| ----: | -----: |
|     1 | +2.97% |
|     2 | +0.24% |
|     3 | +0.17% |
|     4 | +1.36% |
|     5 | +0.44% |
|     6 | +2.84% |
|     7 | −0.51% |
|     8 | −0.60% |
|     9 | +1.63% |
|    10 | +0.75% |
|    11 | +2.07% |
|    12 | +1.08% |
|    13 | +3.84% |
|    14 | +1.17% |
|    15 | +1.48% |
|    16 | +0.85% |
|    17 | +1.96% |
|    18 | +2.94% |
|    19 | +2.35% |
|    20 | +1.13% |
|    21 | +1.53% |
|    22 | +2.41% |
|    23 | +0.90% |
|    24 | +1.01% |

**repeat, cst, recovery on** (08:37:19 UTC, 109.2 s)

| Round |   JSON |    CSS |
| ----: | -----: | -----: |
|     1 | +3.33% | −0.88% |
|     2 | −0.68% | +4.43% |
|     3 | +1.19% | −0.60% |
|     4 | −0.13% | −1.37% |
|     5 | −0.43% | +1.32% |
|     6 | −7.89% | −1.05% |
|     7 | +2.95% | −1.20% |
|     8 | −0.52% | +1.03% |
|     9 | +1.18% | +0.84% |
|    10 | −0.74% | −0.59% |
|    11 | −3.49% | −0.49% |
|    12 | −0.13% | −1.18% |
|    13 | +0.53% | −1.18% |
|    14 | +0.42% | −2.19% |
|    15 | +0.91% | −0.32% |
|    16 | +1.81% | −1.19% |
|    17 | +1.19% | −3.80% |
|    18 | +2.56% | −2.47% |
|    19 | −1.24% | +0.64% |
|    20 | −0.67% | −0.41% |
|    21 | +0.11% | −0.79% |
|    22 | +1.74% | −0.01% |
|    23 | +0.71% | −0.92% |
|    24 | −9.01% | +1.00% |

**fresh-repeat, parse, recovery on** (08:39:08 UTC, 54.8 s)

| Round |   JSON |
| ----: | -----: |
|     1 | −0.11% |
|     2 | −0.92% |
|     3 | +0.37% |
|     4 | −0.11% |
|     5 | +2.53% |
|     6 | −1.46% |
|     7 | −0.75% |
|     8 | −0.47% |
|     9 | −0.55% |
|    10 | −0.55% |
|    11 | −0.69% |
|    12 | +1.62% |
|    13 | −0.01% |
|    14 | +1.02% |
|    15 | −1.17% |
|    16 | −0.60% |
|    17 | −0.07% |
|    18 | −1.18% |
|    19 | −0.13% |
|    20 | +0.01% |
|    21 | −0.89% |
|    22 | +1.21% |
|    23 | −1.27% |
|    24 | −1.49% |

**fresh-repeat, cst, recovery on** (08:40:03 UTC, 56.0 s)

| Round |    CSS |
| ----: | -----: |
|     1 | −0.52% |
|     2 | +1.27% |
|     3 | −1.48% |
|     4 | −0.21% |
|     5 | +2.90% |
|     6 | −0.63% |
|     7 | −0.78% |
|     8 | −0.60% |
|     9 | −0.22% |
|    10 | −1.42% |
|    11 | −0.25% |
|    12 | −0.59% |
|    13 | −0.35% |
|    14 | +1.25% |
|    15 | +0.04% |
|    16 | +0.01% |
|    17 | −0.19% |
|    18 | −1.28% |
|    19 | −0.06% |
|    20 | −1.06% |
|    21 | +0.39% |
|    22 | −0.98% |
|    23 | −0.49% |
|    24 | −1.68% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/repetition-recovery/precompute.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/new-parser.diff
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/new-parser.diff
```
