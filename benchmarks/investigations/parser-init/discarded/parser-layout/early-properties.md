# Prepare fast properties before the grammar registers rules

[Patch](early-properties.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Discard this change. ECMA5 parsing won 12 pairs, but JSON lost all 12 at −2.67% and −2.63%.

The [CST stack test](../../../parser-runtime/discarded/cst-stack/clear-array.md) showed a change in the V8 description of a parser field.
The JSON parser still had fast properties before its second `RULE` call. The next call saw dictionary storage.
`performSelfAnalysis` already calls `toFastProperties` after registration. This patch adds a call at the end of the base constructor.
The original call and its timing trace stay in place.

The [property probe](../../../README.md#parser-properties) found the token vector, token index and five decision caches inside the JSON parser object.
The reference stored them in a separate property array. The new layout also changed CSS and ECMA5.
The six CST intervals include zero. The change did not help both JSON and ECMA5 parsing.
The [construction test](../../../README.md#parser-construction) also showed no gain at startup.

The [registration cases](../../../README.md#parser-properties), 12 wide CST cases and four [rule name cases](../../../parser-runtime/discarded/cst-stack/truncate.md#rule-name-conflict) passed.
The [192 occurrence cases](../../../README.md#occurrence-indexes), [234 recovery comparisons](../../../README.md#recovery-comparisons) and [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        21,110.85 |        20,566.17 | −2.67% | −4.60% to −1.89% |  0/6 |
| screen | parse    | off      |     6 | CSS     |         6,306.37 |         6,359.01 | +0.83% | −0.06% to +1.53% |  5/6 |
| screen | parse    | off      |     6 | ECMA5   |           960.48 |           972.16 | +0.90% | +0.15% to +1.58% |  6/6 |
| screen | parse    | on       |     6 | JSON    |        20,873.99 |        20,275.53 | −2.63% | −4.16% to −1.86% |  0/6 |
| screen | parse    | on       |     6 | CSS     |         5,942.56 |         5,964.17 | +0.01% | −0.16% to +0.78% |  3/6 |
| screen | parse    | on       |     6 | ECMA5   |           921.83 |           931.22 | +1.11% | +0.57% to +2.72% |  6/6 |
| screen | cst      | off      |     6 | JSON    |         6,146.20 |         6,185.18 | +0.62% | −0.27% to +4.21% |  4/6 |
| screen | cst      | off      |     6 | CSS     |         2,631.05 |         2,639.59 | −0.14% | −0.88% to +2.63% |  2/6 |
| screen | cst      | off      |     6 | ECMA5   |           477.65 |           479.30 | +0.37% | −0.67% to +1.51% |  3/6 |
| screen | cst      | on       |     6 | JSON    |         6,057.85 |         6,064.14 | −0.34% | −1.83% to +1.58% |  3/6 |
| screen | cst      | on       |     6 | CSS     |         2,583.64 |         2,581.68 | +0.01% | −1.21% to +0.73% |  3/6 |
| screen | cst      | on       |     6 | ECMA5   |           463.78 |           469.06 | +1.23% | −0.28% to +1.83% |  5/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `2752c7417a28ebc0f3636e8bb72ff4ceab552db941b36f4706f70f5b484719d0`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (06:44:12 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −3.39% | −0.50% | +1.33% |
|     2 | −5.80% | +1.55% | +0.20% |
|     3 | −2.39% | +0.39% | +0.46% |
|     4 | −2.95% | +0.87% | +1.36% |
|     5 | −1.88% | +0.80% | +1.79% |
|     6 | −1.89% | +1.51% | +0.10% |

**screen, parse, recovery on** (06:44:53 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −5.60% | +0.79% | +3.85% |
|     2 | −2.62% | +0.14% | +0.80% |
|     3 | −2.63% | +0.78% | +1.43% |
|     4 | −2.72% | −0.12% | +1.58% |
|     5 | −1.99% | −0.18% | +0.77% |
|     6 | −1.73% | −0.14% | +0.37% |

**screen, cst, recovery off** (06:45:35 UTC, 42.0 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.49% | +2.06% | −0.62% |
|     2 | −0.37% | −0.67% | +1.51% |
|     3 | +0.74% | −0.09% | −0.73% |
|     4 | −0.16% | +3.20% | +0.99% |
|     5 | +7.50% | −0.20% | +1.50% |
|     6 | +0.92% | −1.10% | −0.25% |

**screen, cst, recovery on** (06:46:17 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −1.30% | −0.85% | +1.25% |
|     2 | +1.81% | −0.41% | +1.57% |
|     3 | +1.35% | +0.43% | −0.77% |
|     4 | −2.35% | +1.00% | +2.09% |
|     5 | +0.62% | −1.57% | +0.20% |
|     6 | −1.31% | +0.46% | +1.21% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-init/discarded/parser-layout/early-properties.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
