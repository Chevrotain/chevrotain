# Capture the parser in each lookahead closure

[Patch](closure.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Reject the extra call. The candidate lost 71 of 72 pairs.

The [bound function](bind-parser.md) experiment improved JSON parsing but slowed ECMA5.
This patch uses an arrow function per decision. The DSL calls that function directly.
The arrow function then supplies the parser to the original lookahead function.
This arrangement gives the cached functions a common body for choices and another for optional decisions.

The extra layer reduced throughput on all three grammars. The benchmark excludes the extra allocation during grammar analysis.
Code that replaces a private cache entry must supply its own receiver.
The public strategy passed 16 gate cases. The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        21,111.60 |        17,974.47 | −15.07% | −16.15% to −13.76% |  0/6 |
| screen | parse    | off      |     6 | CSS     |         6,270.57 |         5,775.61 |  −8.05% |   −8.23% to −6.91% |  0/6 |
| screen | parse    | off      |     6 | ECMA5   |           961.31 |           841.04 | −12.70% | −14.35% to −12.07% |  0/6 |
| screen | parse    | on       |     6 | JSON    |        20,830.74 |        17,942.90 | −13.88% | −16.09% to −13.59% |  0/6 |
| screen | parse    | on       |     6 | CSS     |         5,904.83 |         5,441.99 |  −7.83% |   −8.57% to −7.09% |  0/6 |
| screen | parse    | on       |     6 | ECMA5   |           900.09 |           779.66 | −13.76% | −14.47% to −12.05% |  0/6 |
| screen | cst      | off      |     6 | JSON    |         5,969.27 |         5,651.97 |  −4.44% |   −6.80% to −2.06% |  0/6 |
| screen | cst      | off      |     6 | CSS     |         2,600.01 |         2,508.83 |  −3.31% |   −4.48% to −2.68% |  0/6 |
| screen | cst      | off      |     6 | ECMA5   |           472.59 |           433.43 |  −8.31% |  −24.80% to −7.07% |  0/6 |
| screen | cst      | on       |     6 | JSON    |         5,974.31 |         5,787.73 |  −3.17% |   −4.36% to −1.41% |  0/6 |
| screen | cst      | on       |     6 | CSS     |         2,541.83 |         2,416.47 |  −4.83% |   −5.23% to −4.18% |  0/6 |
| screen | cst      | on       |     6 | ECMA5   |           459.86 |           427.07 |  −6.77% |  −8.18% to +19.66% |  1/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `03c226311cd659f7f4f6b7dd2e20edc2c0d390fe778351d8ce903726512aa2d9`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:51:39 UTC, 41.5 s)

| Round |    JSON |    CSS |   ECMA5 |
| ----: | ------: | -----: | ------: |
|     1 | −16.34% | −8.11% | −12.96% |
|     2 | −14.18% | −7.99% | −12.31% |
|     3 | −14.52% | −8.15% | −12.70% |
|     4 | −13.34% | −8.32% | −11.82% |
|     5 | −15.61% | −6.62% | −15.74% |
|     6 | −15.96% | −7.21% | −12.69% |

**screen, parse, recovery on** (02:52:21 UTC, 41.6 s)

| Round |    JSON |    CSS |   ECMA5 |
| ----: | ------: | -----: | ------: |
|     1 | −16.14% | −7.17% | −14.33% |
|     2 | −13.76% | −8.34% | −12.89% |
|     3 | −13.89% | −8.37% | −11.22% |
|     4 | −16.03% | −8.78% | −14.62% |
|     5 | −13.87% | −7.31% | −13.66% |
|     6 | −13.43% | −7.01% | −13.86% |

**screen, cst, recovery off** (02:53:02 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −4.71% | −4.85% |  −7.46% |
|     2 | −5.91% | −3.09% | −40.35% |
|     3 | −2.78% | −4.12% |  −7.91% |
|     4 | −4.17% | −2.53% |  −8.72% |
|     5 | −7.69% | −2.83% |  −9.25% |
|     6 | −1.34% | −3.53% |  −6.67% |

**screen, cst, recovery on** (02:53:45 UTC, 42.3 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −3.52% | −4.71% |  −4.73% |
|     2 | −5.10% | −4.96% |  −8.63% |
|     3 | −2.82% | −5.26% |  −6.03% |
|     4 | −1.44% | −4.13% | +44.05% |
|     5 | −3.63% | −5.20% |  −7.50% |
|     6 | −1.37% | −4.22% |  −7.72% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/decision-calls/closure.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
