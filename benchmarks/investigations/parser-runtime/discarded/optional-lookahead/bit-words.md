# Pack optional token membership into 32-bit words

[Patch](bit-words.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the boolean table. CSS lost all 12 pairs across both recovery modes.

This change groups 32 token IDs per array slot. The high part of the ID selects a word.
The low five bits select a bit. The old [dense array](dense-array.md) stored one boolean per ID.
The patch changes only static, single-token membership tests. It leaves the direct equality case and multi-token decisions intact.

The fixtures make 45 such membership tests per JSON document, 3,010 per CSS document and 10,655 per ECMA5 document.
The package test covers IDs across word boundaries. The [additional decision tests](../../../README.md#optional-decisions) matched the reference.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) also matched.

The bit calculation assumes integer token IDs. Fractional IDs can select the same bit as another token.

The package passed 795 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        20,812.33 |        20,808.87 | +0.01% | −0.69% to +0.50% |  3/6 |
| screen | parse    | off      |     6 | CSS     |         6,228.90 |         6,030.60 | −2.93% | −4.32% to −2.54% |  0/6 |
| screen | parse    | off      |     6 | ECMA5   |           946.95 |           932.26 | −1.48% | −3.61% to −0.07% |  1/6 |
| screen | parse    | on       |     6 | JSON    |        20,524.87 |        20,545.92 | +0.03% | −1.34% to +0.44% |  3/6 |
| screen | parse    | on       |     6 | CSS     |         5,872.30 |         5,698.52 | −3.03% | −3.79% to −2.32% |  0/6 |
| screen | parse    | on       |     6 | ECMA5   |           907.81 |           889.67 | −1.77% | −2.38% to −1.46% |  0/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `4e288502129e06f4a316f1307748ba61f782124e9c7c3ff356a6d55c3b60dd73`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (01:42:17 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −1.02% | −2.88% | +0.15% |
|     2 | +0.40% | −4.01% | −1.76% |
|     3 | −0.12% | −2.46% | −2.11% |
|     4 | +0.15% | −2.98% | −1.21% |
|     5 | −0.35% | −4.62% | −5.11% |
|     6 | +0.59% | −2.63% | −0.28% |

**screen, parse, recovery on** (01:42:59 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.07% | −2.52% | −1.70% |
|     2 | +0.61% | −3.25% | −1.71% |
|     3 | −0.01% | −2.80% | −1.21% |
|     4 | +0.27% | −3.87% | −1.83% |
|     5 | −0.01% | −2.12% | −2.89% |
|     6 | −2.66% | −3.70% | −1.87% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/optional-lookahead/bit-words.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
