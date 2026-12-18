# Use one table lookup for all static single-token decisions

[Patch](single-table.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the equality test for one ID. The JSON parse lost all 12 pairs.

The parser normally builds a direct comparison for one possible ID and a table for several IDs.
This patch also builds a table for one ID. The two cases then share one function body at the call site.
The [earlier array experiment](dense-array.md) changed storage only for sets that already used tables.

The JSON grammar makes 946 direct comparisons and 45 table lookups per document.
The patch adds a table access to each of those 946 comparisons. All six CST intervals include zero.
The [optional decisions](../../../README.md#optional-decisions) and [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        21,153.73 |        20,805.65 | −1.69% | −3.56% to −1.40% |  0/6 |
| screen | parse    | off      |     6 | CSS     |         6,304.66 |         6,240.30 | −0.91% | −1.96% to −0.77% |  0/6 |
| screen | parse    | off      |     6 | ECMA5   |           962.60 |           951.33 | −1.39% | −2.25% to +0.92% |  1/6 |
| screen | parse    | on       |     6 | JSON    |        20,926.48 |        20,552.20 | −1.68% | −2.03% to −1.12% |  0/6 |
| screen | parse    | on       |     6 | CSS     |         5,942.58 |         5,912.29 | −0.65% | −0.91% to +0.29% |  1/6 |
| screen | parse    | on       |     6 | ECMA5   |           920.05 |           914.40 | −0.64% | −1.21% to +1.60% |  2/6 |
| screen | cst      | off      |     6 | JSON    |         6,054.60 |         6,127.26 | +1.35% | −0.62% to +2.35% |  5/6 |
| screen | cst      | off      |     6 | CSS     |         2,615.93 |         2,623.73 | +0.43% | −1.05% to +1.46% |  4/6 |
| screen | cst      | off      |     6 | ECMA5   |           472.93 |           471.72 | +0.01% | −1.97% to +0.83% |  3/6 |
| screen | cst      | on       |     6 | JSON    |         6,123.55 |         6,090.65 | −0.58% | −1.75% to +0.02% |  1/6 |
| screen | cst      | on       |     6 | CSS     |         2,585.57 |         2,569.86 | −0.23% | −1.12% to +0.07% |  1/6 |
| screen | cst      | on       |     6 | ECMA5   |           468.23 |           462.26 | −0.58% | −2.27% to +2.38% |  2/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `d02efb34fd38cdf6650ce044886470dbd39ebe926e8b743d4b65996589fb4fdd`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:02:37 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −4.01% | −0.71% | −1.70% |
|     2 | −1.69% | −1.21% | −2.79% |
|     3 | −1.68% | −2.72% | −1.48% |
|     4 | −1.67% | −0.82% | −1.31% |
|     5 | −3.12% | −0.84% | +2.11% |
|     6 | −1.14% | −0.98% | −0.27% |

**screen, parse, recovery on** (02:03:19 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −2.20% | −1.14% | −1.17% |
|     2 | −1.18% | −0.30% | −0.52% |
|     3 | −1.86% | +0.89% | +0.08% |
|     4 | −1.07% | −0.65% | −0.76% |
|     5 | −1.75% | −0.66% | −1.26% |
|     6 | −1.60% | −0.69% | +3.11% |

**screen, cst, recovery off** (02:04:00 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.83% | +0.42% | −0.50% |
|     2 | +2.85% | −1.36% | +0.93% |
|     3 | +0.09% | +0.46% | −2.36% |
|     4 | −1.33% | −0.75% | −1.58% |
|     5 | +0.88% | +0.45% | +0.74% |
|     6 | +1.86% | +2.46% | +0.52% |

**screen, cst, recovery on** (02:04:42 UTC, 42.2 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.40% | −0.18% | −0.09% |
|     2 | −0.53% | −0.28% | −3.33% |
|     3 | −0.63% | −1.73% | −1.08% |
|     4 | −0.36% | −0.15% | +4.59% |
|     5 | −0.79% | −0.50% | −1.21% |
|     6 | −2.70% | +0.28% | +0.16% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/optional-lookahead/single-table.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
