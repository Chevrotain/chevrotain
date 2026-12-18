# Stop the enclosing grammar walks after a match

[Patch](stop-walk.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for recovery. With missing colons, parse throughput improved 3.22–11.99% over 24 pairs.

`NextAfterTokenWalker` stops entering new productions after it finds a terminal.
The enclosing loops still create suffix arrays and temporary alternatives for the remaining siblings.
The patch moves the `found` flag to `RestWalker`. Both loops use `some` to stop after a match.
Other walkers leave the flag false and still visit all siblings.
The [direct walk](walk-alternatives.md) removed the temporary wrapper from each visit. This patch keeps that wrapper and reduces the number of visits.

The counter used one warmup parse before each [invalid input](../../../README.md#invalid-inputs).
The table counts temporary `Alternative` objects from `walkOr` in one parse.

| Grammar | Missing colons, reference | Candidate | First half, reference | Candidate |
| ------- | ------------------------: | --------: | --------------------: | --------: |
| JSON    |                       577 |       312 |                     4 |         4 |
| CSS     |                        75 |        25 |                     6 |         2 |
| ECMA5   |                     1,708 |       948 |                    95 |        45 |

Neither build created these wrappers during a valid parse after warmup.
The counts during analysis stayed at 9, 66 and 105 for JSON, CSS and ECMA5.
The candidate won 141 of 144 repeat pairs with missing colons.
On the first half of ECMA5, the parse gain was 1.70% and the CST gain was 1.14%.

The new unit test counts visits after a match inside a choice.
All [387 resynchronization cases](../../../README.md#resynchronization) matched the reference.
All [4,530 grammar comparisons](../../../README.md#grammar-paths), [234 recovery comparisons](../../../README.md#recovery-comparisons) and 14 nested recovery cases passed.
The [optional decisions](../../../README.md#optional-decisions), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) matched the reference.

The package passed 795 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| colon-screen  | parse    | on       |     6 | JSON    |           934.33 |           994.93 |  +6.79% |   +5.89% to +7.42% |   6/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,244.63 |         1,290.04 |  +3.47% |   +2.44% to +4.38% |   6/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           366.21 |           412.10 | +12.61% | +11.52% to +13.42% |   6/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           802.54 |           855.09 |  +6.33% |   +4.65% to +6.79% |   6/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           911.75 |           944.22 |  +3.78% |   +1.46% to +4.88% |   6/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           204.46 |           218.56 |  +6.51% |  +3.12% to +27.78% |   6/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,799.59 |        20,792.96 |  −0.23% |   −0.85% to +0.69% |   2/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,859.50 |         6,889.55 |  +0.73% |   −1.25% to +1.67% |   4/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,144.21 |         1,159.45 |  +1.27% |   +0.90% to +2.59% |   6/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,196.82 |         9,206.17 |  +0.07% |   −0.63% to +1.30% |   3/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,849.51 |         3,872.80 |  +0.71% |   −0.56% to +1.65% |   4/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           683.53 |           693.22 |  +1.43% |   +0.77% to +2.32% |   6/6 |
| colon-repeat  | parse    | on       |    24 | JSON    |           928.03 |           993.80 |  +7.03% |   +6.48% to +7.28% | 24/24 |
| colon-repeat  | parse    | on       |    24 | CSS     |         1,238.33 |         1,277.94 |  +3.22% |   +2.68% to +3.72% | 24/24 |
| colon-repeat  | parse    | on       |    24 | ECMA5   |           364.61 |           407.88 | +11.99% | +11.58% to +12.51% | 24/24 |
| colon-repeat  | cst      | on       |    24 | JSON    |           798.76 |           849.91 |  +6.54% |   +5.71% to +6.94% | 23/24 |
| colon-repeat  | cst      | on       |    24 | CSS     |           917.35 |           935.36 |  +2.18% |   +1.70% to +2.55% | 23/24 |
| colon-repeat  | cst      | on       |    24 | ECMA5   |           202.66 |           217.06 |  +7.18% |  +6.00% to +10.87% | 23/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,125.48 |         1,145.80 |  +1.70% |   +1.40% to +2.17% | 24/24 |
| prefix-repeat | cst      | on       |    24 | ECMA5   |           681.09 |           689.54 |  +1.14% |   +0.74% to +2.09% | 20/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `f126580374e0e5b95830a87fffd49569b3b94231ba0453a12018c53826e2fda8`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (07:29:18 UTC, 41.8 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +7.47% | +4.66% | +12.42% |
|     2 | +7.36% | +3.02% | +13.00% |
|     3 | +6.34% | +3.78% | +12.79% |
|     4 | +5.58% | +1.85% | +13.83% |
|     5 | +6.19% | +3.15% | +11.81% |
|     6 | +7.25% | +4.10% | +11.23% |

**colon-screen, cst, recovery on** (07:30:00 UTC, 42.9 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +6.28% | +1.84% |  +4.17% |
|     2 | +6.02% | +3.19% | +20.80% |
|     3 | +3.28% | +5.33% |  +2.44% |
|     4 | +7.18% | +4.38% |  +3.79% |
|     5 | +6.38% | +1.08% |  +8.84% |
|     6 | +6.40% | +4.42% | +34.75% |

**prefix-screen, parse, recovery on** (07:30:43 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.18% | −1.64% | +0.62% |
|     2 | −0.27% | +1.83% | +1.19% |
|     3 | +1.00% | +1.51% | +2.90% |
|     4 | +0.37% | +0.57% | +1.26% |
|     5 | −1.29% | −0.86% | +2.28% |
|     6 | −0.41% | +0.90% | +1.29% |

**prefix-screen, cst, recovery on** (07:31:24 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.80% | +2.09% | +1.06% |
|     2 | +0.20% | +1.11% | +1.68% |
|     3 | −0.06% | −0.53% | +2.25% |
|     4 | −0.69% | +0.30% | +2.38% |
|     5 | −0.57% | +1.21% | +0.48% |
|     6 | +0.81% | −0.59% | +1.19% |

**colon-repeat, parse, recovery on** (07:39:28 UTC, 165.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +7.90% | +1.63% | +11.60% |
|     2 | +7.34% | +3.31% | +10.22% |
|     3 | +7.23% | +4.35% | +12.51% |
|     4 | +8.43% | +2.04% | +10.72% |
|     5 | +6.02% | +1.22% | +10.94% |
|     6 | +5.63% | +3.17% | +12.74% |
|     7 | +7.24% | +4.07% | +12.12% |
|     8 | +7.07% | +2.52% | +11.90% |
|     9 | +7.66% | +2.83% | +13.49% |
|    10 | +7.38% | +3.72% | +10.91% |
|    11 | +9.49% | +2.54% | +12.97% |
|    12 | +5.90% | +3.86% | +13.21% |
|    13 | +6.82% | +2.34% | +11.70% |
|    14 | +6.52% | +2.74% | +11.67% |
|    15 | +6.99% | +4.11% | +11.49% |
|    16 | +7.19% | +4.38% | +10.83% |
|    17 | +7.21% | +4.01% | +12.56% |
|    18 | +9.94% | +1.16% | +13.84% |
|    19 | +6.48% | +3.38% | +12.34% |
|    20 | +5.94% | +3.10% | +10.82% |
|    21 | +5.30% | +3.53% | +11.66% |
|    22 | +6.44% | +4.39% | +12.15% |
|    23 | +5.58% | +2.97% | +16.56% |
|    24 | +6.82% | +3.26% | +12.07% |

**colon-repeat, cst, recovery on** (07:42:14 UTC, 168.9 s)

| Round |   JSON |     CSS |   ECMA5 |
| ----: | -----: | ------: | ------: |
|     1 | +6.39% |  +7.34% | +35.66% |
|     2 | +6.56% | +22.22% |  +6.83% |
|     3 | +2.71% |  +1.70% |  +5.42% |
|     4 | +9.44% |  +2.11% |  +6.57% |
|     5 | +6.71% |  +2.27% |  +6.20% |
|     6 | +7.92% |  +1.75% | +38.35% |
|     7 | +7.00% |  −0.30% | +32.42% |
|     8 | +5.17% |  +2.55% | +13.69% |
|     9 | +5.71% |  +0.66% |  +7.90% |
|    10 | +5.52% |  +2.23% |  +7.45% |
|    11 | +5.38% |  +5.07% |  +4.79% |
|    12 | +6.59% |  +2.13% |  −2.53% |
|    13 | +6.94% |  +0.59% | +35.04% |
|    14 | +6.74% |  +3.85% | +10.87% |
|    15 | +6.09% |  +1.14% |  +4.30% |
|    16 | −2.14% |  +3.69% | +44.56% |
|    17 | +5.95% |  +2.35% |  +7.42% |
|    18 | +7.82% |  +0.70% |  +6.00% |
|    19 | +7.01% |  +1.23% |  +5.10% |
|    20 | +4.02% |  +3.28% | +10.01% |
|    21 | +7.72% |  +1.91% |  +3.41% |
|    22 | +6.52% |  +2.28% |  +3.18% |
|    23 | +4.66% | +23.86% |  +6.94% |
|    24 | +7.40% |  +1.04% | +37.17% |

**prefix-repeat, parse, recovery on** (07:45:03 UTC, 55.1 s)

| Round |  ECMA5 |
| ----: | -----: |
|     1 | +1.19% |
|     2 | +2.12% |
|     3 | +2.89% |
|     4 | +1.74% |
|     5 | +1.09% |
|     6 | +1.54% |
|     7 | +1.65% |
|     8 | +1.37% |
|     9 | +1.27% |
|    10 | +1.22% |
|    11 | +2.44% |
|    12 | +1.91% |
|    13 | +1.03% |
|    14 | +1.91% |
|    15 | +1.62% |
|    16 | +2.72% |
|    17 | +1.51% |
|    18 | +2.17% |
|    19 | +2.69% |
|    20 | +2.20% |
|    21 | +1.35% |
|    22 | +1.40% |
|    23 | +2.46% |
|    24 | +2.50% |

**prefix-repeat, cst, recovery on** (07:45:58 UTC, 56.3 s)

| Round |  ECMA5 |
| ----: | -----: |
|     1 | +1.04% |
|     2 | +0.74% |
|     3 | +2.97% |
|     4 | +1.11% |
|     5 | −0.10% |
|     6 | +5.16% |
|     7 | +1.69% |
|     8 | +0.90% |
|     9 | +1.16% |
|    10 | +0.39% |
|    11 | +1.00% |
|    12 | +2.58% |
|    13 | +1.58% |
|    14 | +2.09% |
|    15 | −1.44% |
|    16 | +3.92% |
|    17 | +0.19% |
|    18 | +0.25% |
|    19 | +2.09% |
|    20 | +1.51% |
|    21 | −0.21% |
|    22 | +2.82% |
|    23 | +2.80% |
|    24 | −0.86% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/stop-walk.patch
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
