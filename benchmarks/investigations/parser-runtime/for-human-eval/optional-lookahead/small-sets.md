# Compare the next token with two or three IDs

[Patch](small-sets.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for small sets. ECMA5 gained 1.13% in 24 parse pairs with recovery off. The JSON intervals include zero.

The parser reads one token. The patch compares its ID with two or three possible IDs in sequence.
This change applies to optional productions and repetitions without category members or dynamic tokens. Other decisions keep the original code.
The [earlier table experiment](../../discarded/optional-lookahead/dense-array.md) changed array storage. This version removes the array for these small sets.

The ECMA5 `MemberCallNewExpression` loop tested three possible IDs 3,659 times per document.
The `PostfixExpression` option tested two IDs 2,585 times. Only four of those tests matched.
The JSON grammar uses neither case.

The ECMA5 parse result with recovery off held in both execution orders. The medians were +1.00% with the reference first and +1.23% with the candidate first.
With recovery on, the corresponding changes were −0.18% and +1.46%. That interval includes zero.
The small CSS and CST changes need a separate repeat on other inputs. The identical bundles also produced small apparent gains.

The [additional decision tests](../../../README.md#optional-decisions) and the [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.
The [nested JSON test](../../../README.md#nested-input) reached depth 781 in both parsers for both builds.
The [234 recovery comparisons](../../../README.md#recovery-comparisons) matched the reference. The public strategy also passed 16 gate cases.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |   Change |       95% interval |  Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -------: | -----------------: | ----: |
| screen | parse    | off      |     6 | JSON    |        20,910.34 |        21,016.48 |   +0.09% |   −0.24% to +1.60% |   3/6 |
| screen | parse    | off      |     6 | CSS     |         6,252.68 |         6,281.44 |   +0.53% |   +0.34% to +6.72% |   6/6 |
| screen | parse    | off      |     6 | ECMA5   |           954.99 |           965.84 |   +1.13% |   +0.85% to +1.64% |   6/6 |
| screen | parse    | on       |     6 | JSON    |        20,679.51 |        20,635.83 |   −0.05% |   −1.09% to +0.35% |   3/6 |
| screen | parse    | on       |     6 | CSS     |         5,867.78 |         5,924.20 |   +0.95% |   −0.25% to +1.50% |   5/6 |
| screen | parse    | on       |     6 | ECMA5   |           906.43 |           922.12 |   +1.75% |   +1.09% to +2.02% |   6/6 |
| screen | cst      | off      |     6 | JSON    |         6,026.99 |         6,022.90 |   −0.30% |   −4.69% to +1.19% |   3/6 |
| screen | cst      | off      |     6 | CSS     |         2,530.50 |         2,540.37 |   −0.07% |   −2.95% to +4.00% |   3/6 |
| screen | cst      | off      |     6 | ECMA5   |           462.30 |           467.41 |   +1.16% |   +0.29% to +2.10% |   5/6 |
| screen | cst      | on       |     6 | JSON    |         5,904.15 |         5,920.06 |   +0.33% |   −0.61% to +1.97% |   4/6 |
| screen | cst      | on       |     6 | CSS     |         2,489.80 |         2,506.98 |   +0.28% |   −0.88% to +2.22% |   3/6 |
| screen | cst      | on       |     6 | ECMA5   |           455.65 |           451.66 |   −1.10% |  −32.88% to +0.67% |   1/6 |
| repeat | parse    | off      |    24 | JSON    |        20,831.75 |        20,836.43 | +0.0042% |   −0.23% to +0.18% | 12/24 |
| repeat | parse    | off      |    24 | CSS     |         6,200.16 |         6,223.21 |   +0.31% | −0.0039% to +0.57% | 16/24 |
| repeat | parse    | off      |    24 | ECMA5   |           949.78 |           961.02 |   +1.13% |   +0.65% to +1.70% | 20/24 |
| repeat | parse    | on       |    24 | JSON    |        20,608.93 |        20,564.79 |   −0.20% |   −0.43% to +0.06% |  8/24 |
| repeat | parse    | on       |    24 | CSS     |         5,867.21 |         5,904.13 |   +0.42% |   +0.31% to +1.05% | 22/24 |
| repeat | parse    | on       |    24 | ECMA5   |           896.46 |           907.92 |   +1.18% |   −0.08% to +1.52% | 16/24 |
| repeat | cst      | off      |    24 | JSON    |         6,017.31 |         6,009.75 |   −0.02% |   −0.66% to +0.98% | 12/24 |
| repeat | cst      | off      |    24 | CSS     |         2,556.34 |         2,562.07 |   +0.73% |   +0.03% to +1.27% | 18/24 |
| repeat | cst      | off      |    24 | ECMA5   |           471.30 |           475.45 |   +0.67% |   −0.33% to +1.30% | 15/24 |
| repeat | cst      | on       |    24 | JSON    |         6,042.90 |         6,050.66 |   +0.06% |   −0.36% to +0.57% | 13/24 |
| repeat | cst      | on       |    24 | CSS     |         2,558.09 |         2,573.69 |   +0.40% |   −0.23% to +0.89% | 16/24 |
| repeat | cst      | on       |    24 | ECMA5   |           462.27 |           468.74 |   +0.61% |   +0.19% to +2.66% | 17/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `447aed5cd90f7402408b516aeee75192feebea24e29ff7eecc440edbab7a7616`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (01:44:28 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.17% | +9.48% | +1.15% |
|     2 | −0.30% | +0.43% | +0.63% |
|     3 | −0.03% | +0.64% | +1.07% |
|     4 | +0.21% | +0.26% | +1.11% |
|     5 | +1.16% | +0.43% | +1.91% |
|     6 | +2.05% | +3.97% | +1.38% |

**screen, parse, recovery on** (01:45:10 UTC, 41.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.32% | +1.81% | +1.10% |
|     2 | −1.25% | −0.71% | +2.00% |
|     3 | +0.38% | +0.76% | +2.04% |
|     4 | −0.93% | +0.22% | +1.84% |
|     5 | −0.15% | +1.18% | +1.66% |
|     6 | +0.05% | +1.15% | +1.07% |

**screen, cst, recovery off** (01:45:51 UTC, 42.4 s)

| Round |   JSON |    CSS |    ECMA5 |
| ----: | -----: | -----: | -------: |
|     1 | −1.02% | +5.47% |   +1.75% |
|     2 | +0.33% | −5.09% |   +0.58% |
|     3 | +0.13% | +0.18% |   +0.78% |
|     4 | −0.73% | −0.81% |   +2.44% |
|     5 | +2.04% | +2.52% | −0.0024% |
|     6 | −8.36% | −0.31% |   +1.54% |

**screen, cst, recovery on** (01:46:34 UTC, 42.7 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +0.10% | +3.22% | −31.20% |
|     2 | +0.56% | +1.03% |  −0.49% |
|     3 | +1.25% | −0.47% |  −1.69% |
|     4 | −1.09% | −0.94% |  +1.84% |
|     5 | +2.69% | +1.21% |  −0.52% |
|     6 | −0.12% | −0.81% | −34.57% |

**repeat, parse, recovery off** (01:50:19 UTC, 163.9 s)

| Round |   JSON |      CSS |  ECMA5 |
| ----: | -----: | -------: | -----: |
|     1 | +0.07% |   +1.15% | +0.95% |
|     2 | −0.13% |   −0.87% | +0.65% |
|     3 | −0.03% |   +1.10% | +1.58% |
|     4 | −0.42% |   +0.57% | +0.27% |
|     5 | +4.50% |   +4.14% | +3.61% |
|     6 | −0.27% |   +0.13% | +1.70% |
|     7 | −0.27% |   −0.71% | +2.31% |
|     8 | +0.68% |   +1.22% | +0.31% |
|     9 | +0.88% |   −0.69% | +1.05% |
|    10 | −0.57% |   −0.90% | +1.20% |
|    11 | −0.29% |   −1.22% | +2.03% |
|    12 | −0.17% |   +0.52% | +1.26% |
|    13 | +0.22% |   +0.26% | +0.79% |
|    14 | +0.17% |   +0.35% | +3.11% |
|    15 | −7.95% |   +0.26% | −0.39% |
|    16 | +0.46% |   −0.90% | −1.17% |
|    17 | +0.04% |   +0.11% | +0.47% |
|    18 | +0.20% | −0.0039% | +1.70% |
|    19 | +0.18% |   −0.01% | +1.73% |
|    20 | +0.12% |   +0.54% | +1.66% |
|    21 | +0.23% |   +0.93% | −2.28% |
|    22 | −0.23% |   +0.89% | −1.49% |
|    23 | −0.32% |   +0.58% | +0.66% |
|    24 | −0.15% |   +0.36% | +2.52% |

**repeat, parse, recovery on** (01:53:03 UTC, 164.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.27% | +0.31% | −1.38% |
|     2 | −1.26% | +0.81% | +1.52% |
|     3 | −0.38% | −0.39% | −0.08% |
|     4 | −2.33% | +0.07% | +1.40% |
|     5 | −0.11% | +0.26% | +0.47% |
|     6 | −0.19% | +0.42% | +3.31% |
|     7 | +0.47% | +0.34% | −1.06% |
|     8 | +0.08% | +0.42% | +3.57% |
|     9 | +0.21% | +0.35% | −0.27% |
|    10 | −0.20% | +1.05% | −1.33% |
|    11 | −0.56% | +0.31% | −1.82% |
|    12 | −1.22% | +0.74% | +1.59% |
|    13 | −0.14% | +0.30% | +3.23% |
|    14 | +0.13% | +2.89% | +0.92% |
|    15 | −0.18% | +0.68% | +1.94% |
|    16 | +0.08% | +1.22% | +1.19% |
|    17 | −2.21% | +2.47% | −0.39% |
|    18 | +0.06% | +2.72% | +1.16% |
|    19 | −0.43% | +0.35% | +1.52% |
|    20 | −0.21% | +1.05% | +4.45% |
|    21 | −0.72% | +1.47% | +0.73% |
|    22 | +0.07% | +1.96% | +1.62% |
|    23 | +0.27% | +0.27% | −3.20% |
|    24 | −0.77% | −0.53% | +1.33% |

**repeat, cst, recovery off** (01:55:57 UTC, 166.7 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +1.20% | +1.27% | −30.43% |
|     2 | −0.98% | +0.01% |  −0.18% |
|     3 | +1.36% | −0.44% |  +1.77% |
|     4 | +1.82% | +1.97% |  −1.65% |
|     5 | −0.34% | −3.31% |  −0.57% |
|     6 | +1.37% | +0.03% |  +0.70% |
|     7 | +0.36% | −1.69% |  +1.30% |
|     8 | +0.93% | +1.84% |  −0.55% |
|     9 | −2.08% | +6.51% |  −2.72% |
|    10 | −2.63% | +4.33% |  −0.50% |
|    11 | +0.05% | +0.14% |  +2.36% |
|    12 | −1.75% | +1.07% |  +3.91% |
|    13 | −3.88% | +1.37% |  +1.65% |
|    14 | +1.78% | +9.97% |  +0.86% |
|    15 | +0.05% | +0.10% |  +0.67% |
|    16 | +1.96% | +1.93% |  +0.15% |
|    17 | +0.98% | +0.63% |  +1.25% |
|    18 | −0.45% | +0.82% |  +0.67% |
|    19 | −0.28% | −0.51% |  −0.33% |
|    20 | −0.08% | +1.05% | −38.14% |
|    21 | −0.46% | −0.79% |  +0.36% |
|    22 | −1.57% | −0.34% |  +2.23% |
|    23 | +1.40% | +0.31% |  +2.50% |
|    24 | −2.10% | +1.16% |  +1.56% |

**repeat, cst, recovery on** (01:58:44 UTC, 166.8 s)

| Round |     JSON |    CSS |   ECMA5 |
| ----: | -------: | -----: | ------: |
|     1 |   +0.38% | +0.89% |  +0.36% |
|     2 |   +1.86% | +0.57% | +46.39% |
|     3 |   −2.98% | +0.88% |  +0.32% |
|     4 |   +0.48% | −0.34% | +49.40% |
|     5 |   +2.35% | −1.32% | −31.50% |
|     6 |   +1.19% | +1.14% | −35.45% |
|     7 |   −0.24% | +0.46% | +47.75% |
|     8 | −0.0006% | −0.23% |  +2.69% |
|     9 |   −1.25% | +0.97% |  +2.64% |
|    10 |   +0.65% | −0.38% | −31.41% |
|    11 |   +1.01% | +1.07% |  +1.08% |
|    12 |   +0.67% | +1.08% | −36.54% |
|    13 |   −1.62% | +0.06% | +51.27% |
|    14 |   −1.47% | −0.91% |  +0.97% |
|    15 |   +2.15% | −0.30% | −31.17% |
|    16 |   +0.36% | +0.16% |  +0.35% |
|    17 |   +0.07% | +0.77% | −36.81% |
|    18 |   +0.66% | +1.67% |  +2.76% |
|    19 |   +0.05% | −0.97% |  +0.19% |
|    20 |   −1.28% | +0.34% |  +2.66% |
|    21 |   −0.30% | +0.34% | −31.25% |
|    22 |   −0.36% | +0.90% |  +0.85% |
|    23 |   −0.70% | +1.97% |  +0.36% |
|    24 |   −0.40% | −0.52% |  +5.43% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/optional-lookahead/small-sets.patch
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
