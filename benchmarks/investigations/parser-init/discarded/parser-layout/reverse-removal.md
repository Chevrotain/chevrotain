# Remove temporary grammar methods in reverse order

[Patch](reverse-removal.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Prefer the change to property preparation. Reverse removal gained 0.94–1.72% on three construction repeats. The fourth interval includes zero.

The [property preparation experiment](../../for-human-eval/parser-layout/after-recording.md) found a large cost in the removal of temporary recording methods.
This patch keeps `toFastProperties` in its original position.
It removes the 89 temporary methods in reverse order. The last method that the recorder adds is the first one that it removes.

A proxy recorded the order of property creation and removal for both parser types.
In the reference, one removal matched its position in the reverse sequence. The candidate matched all 89 positions.
A proxy that intercepts `deleteProperty` can observe the change.

The timer around `Deleting Recording methods` used the last 51 of 80 constructions per grammar with recovery off.
These medians in microseconds came from one process. The paired results below use separate processes without the extra timer.

| Grammar | Reference | Candidate |
| ------- | --------: | --------: |
| JSON    |       949 |       879 |
| CSS     |     1,207 |     1,158 |
| ECMA5   |     1,612 |     1,592 |

All 24 initial intervals include zero. Four [construction repeats](../../../README.md#new-parser-per-document) used 24 pairs each.
JSON gained 1.72% in parse mode with recovery on and 0.94% in CST mode with recovery off.
CSS parsing gained 0.95% with recovery off. These three gains held in both execution orders.
ECMA5 CST throughput with recovery on gave −0.54% with an interval of −1.33% to +0.68%.
With parser reuse, the initial JSON CST loss did not repeat.
The larger gains from the other construction patch and the need to maintain two opposite sequences weigh against this version.

The [eight recording cases](../../../README.md#grammar-recording), [registration and property cases](../../../README.md#parser-properties) and four [rule name cases](../../../parser-runtime/discarded/cst-stack/truncate.md#rule-name-conflict) passed.
The [192 occurrence cases](../../../README.md#occurrence-indexes), [234 recovery comparisons](../../../README.md#recovery-comparisons) and [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run          | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |   Change |      95% interval |  Wins |
| ------------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -------: | ----------------: | ----: |
| fresh-screen | parse    | off      |     6 | JSON    |           591.77 |           592.35 |   −0.11% |  −1.64% to +2.20% |   3/6 |
| fresh-screen | parse    | off      |     6 | CSS     |           304.23 |           307.10 |   +1.11% |  −0.14% to +2.42% |   4/6 |
| fresh-screen | parse    | off      |     6 | ECMA5   |            94.83 |            95.08 |   +0.12% |  −0.90% to +1.27% |   3/6 |
| fresh-screen | parse    | on       |     6 | JSON    |           569.62 |           589.36 |   +2.43% |  −0.84% to +3.98% |   5/6 |
| fresh-screen | parse    | on       |     6 | CSS     |           285.26 |           284.89 |   −0.22% |  −0.73% to +0.69% |   3/6 |
| fresh-screen | parse    | on       |     6 | ECMA5   |            90.55 |            90.51 | −0.0047% |  −0.99% to +2.09% |   3/6 |
| fresh-screen | cst      | off      |     6 | JSON    |           504.83 |           508.16 |   +1.20% |  −0.66% to +2.27% |   5/6 |
| fresh-screen | cst      | off      |     6 | CSS     |           264.88 |           266.46 |   +0.71% |  −0.38% to +1.76% |   4/6 |
| fresh-screen | cst      | off      |     6 | ECMA5   |            78.73 |            78.57 |   −0.62% |  −1.11% to +0.34% |   2/6 |
| fresh-screen | cst      | on       |     6 | JSON    |           493.41 |           496.72 |   +0.45% |  −0.31% to +1.36% |   4/6 |
| fresh-screen | cst      | on       |     6 | CSS     |           249.10 |           249.90 |   +0.66% |  −0.32% to +1.70% |   5/6 |
| fresh-screen | cst      | on       |     6 | ECMA5   |            75.14 |            75.78 |   +0.87% |  −0.81% to +1.21% |   4/6 |
| screen       | parse    | off      |     6 | JSON    |        21,026.34 |        20,951.49 |   −0.30% |  −0.98% to +0.45% |   1/6 |
| screen       | parse    | off      |     6 | CSS     |         6,283.64 |         6,282.91 |   +0.18% |  −1.25% to +0.40% |   4/6 |
| screen       | parse    | off      |     6 | ECMA5   |           962.79 |           962.19 |   −0.05% |  −0.45% to +0.12% |   2/6 |
| screen       | parse    | on       |     6 | JSON    |        20,636.69 |        20,684.14 |   +0.28% |  −1.09% to +0.72% |   4/6 |
| screen       | parse    | on       |     6 | CSS     |         5,941.92 |         5,922.02 |   −0.08% |  −0.61% to +0.62% |   3/6 |
| screen       | parse    | on       |     6 | ECMA5   |           921.01 |           909.97 |   −0.82% |  −1.48% to +0.73% |   2/6 |
| screen       | cst      | off      |     6 | JSON    |         6,109.04 |         6,026.66 |   −1.05% |  −2.53% to +0.32% |   2/6 |
| screen       | cst      | off      |     6 | CSS     |         2,618.26 |         2,608.53 |   −0.23% |  −1.07% to +0.79% |   3/6 |
| screen       | cst      | off      |     6 | ECMA5   |           472.33 |           471.15 |   −0.06% |  −3.24% to +0.78% |   3/6 |
| screen       | cst      | on       |     6 | JSON    |         6,009.70 |         6,059.92 |   +0.63% |  −0.20% to +1.85% |   4/6 |
| screen       | cst      | on       |     6 | CSS     |         2,575.14 |         2,556.91 |   −0.23% |  −0.97% to +0.31% |   3/6 |
| screen       | cst      | on       |     6 | ECMA5   |           466.70 |           466.89 |   −0.42% | −1.07% to +27.83% |   2/6 |
| fresh-repeat | parse    | on       |    24 | JSON    |           574.99 |           582.56 |   +1.72% |  +0.44% to +2.59% | 18/24 |
| fresh-repeat | parse    | off      |    24 | CSS     |           305.15 |           307.20 |   +0.95% |  +0.17% to +1.28% | 18/24 |
| fresh-repeat | cst      | off      |    24 | JSON    |           504.77 |           509.83 |   +0.94% |  +0.10% to +1.69% | 17/24 |
| fresh-repeat | cst      | on       |    24 | ECMA5   |            75.72 |            75.23 |   −0.54% |  −1.33% to +0.68% | 11/24 |
| repeat       | cst      | off      |    24 | JSON    |         6,020.83 |         6,035.87 |   +0.25% |  −0.54% to +0.88% | 14/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `c8411ea92fe92446a17078c4fc9ec257a6db77c87a4a1291296d53517410f24d`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**fresh-screen, parse, recovery off** (09:04:31 UTC, 42.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.19% | −0.16% | +1.16% |
|     2 | −1.73% | −0.11% | −0.75% |
|     3 | +0.11% | +0.58% | +0.64% |
|     4 | −1.54% | +2.41% | −1.05% |
|     5 | +3.21% | +2.42% | +1.37% |
|     6 | −0.33% | +1.64% | −0.40% |

**fresh-screen, parse, recovery on** (09:05:14 UTC, 42.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +4.19% | −0.46% | +1.23% |
|     2 | +1.84% | +1.07% | +0.42% |
|     3 | +0.43% | −0.75% | −0.71% |
|     4 | +3.76% | +0.32% | −0.43% |
|     5 | +3.03% | −0.71% | +2.95% |
|     6 | −2.11% | +0.01% | −1.26% |

**fresh-screen, cst, recovery off** (09:05:57 UTC, 43.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +2.09% | +0.93% | +0.29% |
|     2 | +0.25% | +0.49% | −0.62% |
|     3 | +1.62% | +2.11% | −1.14% |
|     4 | +2.44% | −0.22% | −1.07% |
|     5 | +0.78% | +1.41% | +0.39% |
|     6 | −1.56% | −0.54% | −0.63% |

**fresh-screen, cst, recovery on** (09:06:41 UTC, 43.8 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.66% | +0.89% | +0.93% |
|     2 | +0.10% | +0.20% | +0.80% |
|     3 | +0.81% | +1.30% | −0.21% |
|     4 | −0.36% | +2.09% | +1.33% |
|     5 | +1.06% | +0.44% | +1.09% |
|     6 | −0.25% | −0.83% | −1.40% |

**screen, parse, recovery off** (09:07:24 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.22% | +0.44% | +0.04% |
|     2 | −1.16% | −1.70% | −0.01% |
|     3 | +0.99% | +0.29% | −0.48% |
|     4 | −0.80% | +0.07% | +0.19% |
|     5 | −0.08% | −0.80% | −0.08% |
|     6 | −0.38% | +0.36% | −0.42% |

**screen, parse, recovery on** (09:08:06 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.43% | −0.31% | −1.10% |
|     2 | −0.51% | +0.80% | −0.54% |
|     3 | +0.45% | +0.15% | +0.66% |
|     4 | +0.12% | −0.64% | +0.80% |
|     5 | +0.98% | −0.57% | −1.28% |
|     6 | −1.68% | +0.44% | −1.68% |

**screen, cst, recovery off** (09:08:48 UTC, 42.1 s)

| Round |   JSON |    CSS |    ECMA5 |
| ----: | -----: | -----: | -------: |
|     1 | −1.32% | −0.92% | +0.0008% |
|     2 | +0.59% | −0.72% |   +0.09% |
|     3 | −1.95% | +1.29% |   −0.11% |
|     4 | −0.77% | −1.21% |   +1.48% |
|     5 | −3.10% | +0.29% |   −5.27% |
|     6 | +0.05% | +0.25% |   −1.20% |

**screen, cst, recovery on** (09:09:30 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.35% | +0.17% |  −0.80% |
|     2 | +1.91% | +0.40% |  −0.82% |
|     3 | +1.80% | +0.22% |  +0.14% |
|     4 | +0.23% | −1.00% | +55.52% |
|     5 | +1.04% | −0.64% |  −1.31% |
|     6 | −0.06% | −0.94% |  −0.04% |

**fresh-repeat, parse, recovery on** (09:10:40 UTC, 55.2 s)

| Round |   JSON |
| ----: | -----: |
|     1 | +3.40% |
|     2 | −0.66% |
|     3 | +2.53% |
|     4 | +1.71% |
|     5 | +2.59% |
|     6 | +5.47% |
|     7 | +3.34% |
|     8 | +0.59% |
|     9 | +3.31% |
|    10 | −1.76% |
|    11 | +1.73% |
|    12 | +5.44% |
|    13 | −1.10% |
|    14 | +3.77% |
|    15 | +1.18% |
|    16 | −1.02% |
|    17 | +3.20% |
|    18 | −1.53% |
|    19 | +1.65% |
|    20 | +1.85% |
|    21 | +2.06% |
|    22 | +0.75% |
|    23 | −1.98% |
|    24 | +0.13% |

**fresh-repeat, parse, recovery off** (09:11:36 UTC, 55.7 s)

| Round |    CSS |
| ----: | -----: |
|     1 | +3.63% |
|     2 | −0.61% |
|     3 | +1.85% |
|     4 | +0.82% |
|     5 | −2.09% |
|     6 | +0.71% |
|     7 | +1.70% |
|     8 | +1.08% |
|     9 | −0.71% |
|    10 | +0.14% |
|    11 | +0.48% |
|    12 | +1.84% |
|    13 | −0.94% |
|    14 | +2.14% |
|    15 | +1.28% |
|    16 | −0.83% |
|    17 | +1.96% |
|    18 | +1.10% |
|    19 | +1.32% |
|    20 | +0.20% |
|    21 | +1.16% |
|    22 | +1.18% |
|    23 | −0.13% |
|    24 | +0.17% |

**fresh-repeat, cst, recovery off** (09:12:31 UTC, 55.2 s)

| Round |   JSON |
| ----: | -----: |
|     1 | +1.59% |
|     2 | +1.72% |
|     3 | −0.63% |
|     4 | +1.40% |
|     5 | +0.93% |
|     6 | +2.38% |
|     7 | −3.49% |
|     8 | +1.69% |
|     9 | +0.31% |
|    10 | +0.31% |
|    11 | −5.70% |
|    12 | −0.25% |
|    13 | +5.38% |
|    14 | −2.16% |
|    15 | −1.82% |
|    16 | +2.04% |
|    17 | +0.94% |
|    18 | +2.89% |
|    19 | +2.27% |
|    20 | +0.45% |
|    21 | +0.16% |
|    22 | +1.04% |
|    23 | +2.10% |
|    24 | −0.75% |

**fresh-repeat, cst, recovery on** (09:13:26 UTC, 60.5 s)

| Round |  ECMA5 |
| ----: | -----: |
|     1 | +0.03% |
|     2 | −1.43% |
|     3 | +1.32% |
|     4 | −0.39% |
|     5 | +3.56% |
|     6 | −1.78% |
|     7 | −1.40% |
|     8 | +2.37% |
|     9 | −0.68% |
|    10 | −2.74% |
|    11 | −1.09% |
|    12 | +1.50% |
|    13 | −1.51% |
|    14 | +6.06% |
|    15 | −4.87% |
|    16 | −1.25% |
|    17 | +0.68% |
|    18 | +0.62% |
|    19 | −1.30% |
|    20 | +0.59% |
|    21 | +1.37% |
|    22 | −1.31% |
|    23 | −1.65% |
|    24 | +3.66% |

**repeat, cst, recovery off** (09:14:27 UTC, 54.3 s)

| Round |   JSON |
| ----: | -----: |
|     1 | −0.73% |
|     2 | −0.54% |
|     3 | −0.72% |
|     4 | +0.27% |
|     5 | +1.04% |
|     6 | +0.93% |
|     7 | +0.23% |
|     8 | +0.20% |
|     9 | +1.97% |
|    10 | +1.35% |
|    11 | +0.88% |
|    12 | −0.04% |
|    13 | −1.56% |
|    14 | −0.85% |
|    15 | −0.55% |
|    16 | +1.50% |
|    17 | +2.77% |
|    18 | −3.43% |
|    19 | +2.35% |
|    20 | +0.59% |
|    21 | +0.55% |
|    22 | −1.42% |
|    23 | −0.25% |
|    24 | +0.60% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-init/discarded/parser-layout/reverse-removal.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/new-parser.diff
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/new-parser.diff
```
