# Keep the empty CST stack and its storage

[Patch](keep-empty.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Discard this version. It gained 1.53–3.22% in the six default CST repeats, but it can reuse an unrelated empty array.

The rule wrapper normally removes every node before reset. This patch keeps an empty stack without writing its length.
It replaces a nonempty stack or a field that contains a rule. This preserves the reference result for the [rule name conflict](truncate.md#rule-name-conflict).
The [storage probe](../../../README.md#cst-reuse) showed that V8 kept the backing array across input assignments.
The [array guard](clear-array.md) released that storage and gave larger gains against the same reference.

If a subclass sets `CST_STACK` to `Object.freeze([])`, this version keeps the frozen array.
Both CST cases threw a `TypeError` during the parse. The embedded parser kept the array but did not use it.
The reference replaced the array. It parsed the valid token in both parser types with recovery on and off.

The first JSON parse result with recovery on was −0.08%. A repeat gave −0.01% with an interval across zero.
The [full location](../../../README.md#cst-locations) result for ECMA5 with recovery on changed from +26.58% to −12.16%.
Both intervals include zero. The identical bundles also gave a wide interval in that case.

The patch includes tests for reuse after an exception and a rule that shadows the stack.
The [126 reuse cases](../../../README.md#cst-reuse), 12 wide CST cases and 14 nested recovery cases passed.
The [nested input test](../../../README.md#nested-input) reached depth 781 in both parser types.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../repetition-recovery/matched-separator.md) matched the reference.

The package passed 798 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run               | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ----------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| screen            | parse    | off      |     6 | JSON    |        21,097.01 |        21,165.86 |  −0.02% |   −1.01% to +2.66% |   3/6 |
| screen            | parse    | off      |     6 | CSS     |         6,285.93 |         6,298.43 |  +0.23% |   −0.78% to +0.62% |   4/6 |
| screen            | parse    | off      |     6 | ECMA5   |           965.46 |           960.12 |  −0.40% |   −1.03% to +0.47% |   3/6 |
| screen            | parse    | on       |     6 | JSON    |        20,934.53 |        20,907.83 |  −0.08% |   −0.54% to −0.02% |   0/6 |
| screen            | parse    | on       |     6 | CSS     |         5,939.02 |         5,917.02 |  −0.50% |   −1.55% to +0.75% |   2/6 |
| screen            | parse    | on       |     6 | ECMA5   |           913.79 |           918.19 |  +0.48% |   −0.66% to +1.43% |   4/6 |
| screen            | cst      | off      |     6 | JSON    |         6,119.04 |         6,236.20 |  +1.50% |   +0.73% to +3.24% |   6/6 |
| screen            | cst      | off      |     6 | CSS     |         2,632.35 |         2,703.92 |  +2.60% |   +1.97% to +3.78% |   6/6 |
| screen            | cst      | off      |     6 | ECMA5   |           474.43 |           487.87 |  +2.80% |   +2.05% to +3.67% |   6/6 |
| screen            | cst      | on       |     6 | JSON    |         6,074.48 |         6,068.86 |  −0.78% |   −4.94% to +2.42% |   3/6 |
| screen            | cst      | on       |     6 | CSS     |         2,568.56 |         2,654.95 |  +3.40% |   +2.49% to +3.70% |   6/6 |
| screen            | cst      | on       |     6 | ECMA5   |           464.16 |           476.33 |  +1.93% |   +1.11% to +3.40% |   6/6 |
| onlyOffset-screen | cst      | off      |     6 | JSON    |         5,667.96 |         5,826.77 |  +3.35% |   +1.22% to +4.08% |   6/6 |
| onlyOffset-screen | cst      | off      |     6 | CSS     |         2,408.03 |         2,458.78 |  +2.28% |   −0.70% to +3.41% |   5/6 |
| onlyOffset-screen | cst      | off      |     6 | ECMA5   |           435.84 |           443.96 |  +1.95% |   +0.86% to +3.22% |   6/6 |
| onlyOffset-screen | cst      | on       |     6 | JSON    |         5,123.47 |         5,231.33 |  +2.85% |   +1.08% to +5.77% |   6/6 |
| onlyOffset-screen | cst      | on       |     6 | CSS     |         2,281.71 |         2,330.74 |  +2.09% |   +1.26% to +2.97% |   6/6 |
| onlyOffset-screen | cst      | on       |     6 | ECMA5   |           425.23 |           436.61 |  +3.41% |  −20.97% to +4.64% |   5/6 |
| full-screen       | cst      | off      |     6 | JSON    |         5,707.47 |         5,791.17 |  +1.55% |   +0.88% to +3.31% |   6/6 |
| full-screen       | cst      | off      |     6 | CSS     |         2,279.40 |         2,328.78 |  +2.33% |   +0.44% to +3.58% |   6/6 |
| full-screen       | cst      | off      |     6 | ECMA5   |           408.74 |           419.02 |  +2.70% |  +0.62% to +21.77% |   6/6 |
| full-screen       | cst      | on       |     6 | JSON    |         4,975.91 |         5,088.10 |  +1.90% |   +1.19% to +4.20% |   6/6 |
| full-screen       | cst      | on       |     6 | CSS     |         2,175.33 |         2,230.64 |  +2.28% |   +2.01% to +2.84% |   6/6 |
| full-screen       | cst      | on       |     6 | ECMA5   |           280.88 |           412.17 | +26.58% | −14.19% to +76.97% |   5/6 |
| repeat            | cst      | off      |    24 | JSON    |         6,059.86 |         6,192.90 |  +2.22% |   +1.23% to +2.79% | 23/24 |
| repeat            | cst      | off      |    24 | CSS     |         2,601.83 |         2,670.07 |  +2.58% |   +2.20% to +2.90% | 22/24 |
| repeat            | cst      | off      |    24 | ECMA5   |           474.41 |           482.61 |  +1.53% |   +1.27% to +2.27% | 24/24 |
| repeat            | cst      | on       |    24 | JSON    |         6,012.62 |         6,121.05 |  +1.69% |   +1.29% to +2.12% | 24/24 |
| repeat            | cst      | on       |    24 | CSS     |         2,555.64 |         2,634.85 |  +3.22% |   +2.90% to +3.46% | 23/24 |
| repeat            | cst      | on       |    24 | ECMA5   |           462.70 |           474.43 |  +2.37% |   +1.79% to +3.10% | 20/24 |
| full-repeat       | cst      | on       |    24 | ECMA5   |           291.81 |           285.91 | −12.16% |  −19.51% to +2.49% | 10/24 |
| repeat            | parse    | on       |    24 | JSON    |        20,552.15 |        20,567.61 |  −0.01% |   −0.34% to +0.23% | 12/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `57bd439f5e2cceb5c5c9f5e2f8cb675880443bb38dd9d7182ba483df452fafe0`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (06:00:12 UTC, 41.4 s)

| Round |   JSON |      CSS |  ECMA5 |
| ----: | -----: | -------: | -----: |
|     1 | −0.05% | +0.0020% | −1.13% |
|     2 | −1.50% |   −1.51% | +0.02% |
|     3 | −0.53% |   −0.04% | +0.02% |
|     4 | +0.01% |   +0.46% | −0.81% |
|     5 | +4.16% |   +0.61% | −0.93% |
|     6 | +1.16% |   +0.62% | +0.92% |

**screen, parse, recovery on** (06:00:53 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.06% | −0.54% | −0.77% |
|     2 | −0.02% | +0.26% | −0.55% |
|     3 | −0.01% | −0.46% | +0.91% |
|     4 | −0.96% | +1.24% | +0.06% |
|     5 | −0.10% | −2.48% | +1.62% |
|     6 | −0.12% | −0.61% | +1.24% |

**screen, cst, recovery off** (06:01:34 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.53% | +4.16% | +2.57% |
|     2 | +4.52% | +2.11% | +3.04% |
|     3 | +0.92% | +3.09% | +4.25% |
|     4 | +1.34% | +3.40% | +2.57% |
|     5 | +1.66% | +2.01% | +3.08% |
|     6 | +1.96% | +1.93% | +1.54% |

**screen, cst, recovery on** (06:02:17 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +2.70% | +2.77% | +3.11% |
|     2 | −4.09% | +3.50% | +1.23% |
|     3 | −2.27% | +3.72% | +2.22% |
|     4 | +0.72% | +2.21% | +0.98% |
|     5 | +2.14% | +3.69% | +3.68% |
|     6 | −5.78% | +3.29% | +1.65% |

**onlyOffset-screen, cst, recovery off** (06:02:59 UTC, 42.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +3.32% | +0.77% | +2.14% |
|     2 | +2.17% | +4.15% | +1.07% |
|     3 | +3.37% | −2.17% | +3.16% |
|     4 | +0.27% | +2.57% | +3.27% |
|     5 | +4.62% | +2.00% | +0.65% |
|     6 | +3.55% | +2.67% | +1.77% |

**onlyOffset-screen, cst, recovery on** (06:03:41 UTC, 42.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +2.70% | +2.12% |  +4.16% |
|     2 | +8.48% | +3.37% |  +2.25% |
|     3 | +1.13% | +1.22% |  +5.12% |
|     4 | +3.05% | +2.07% |  +3.00% |
|     5 | +3.00% | +2.57% |  +3.82% |
|     6 | +1.02% | +1.30% | −44.19% |

**full-screen, cst, recovery off** (06:04:23 UTC, 42.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +1.08% | +3.06% |  +0.61% |
|     2 | +1.50% | +0.62% | +40.59% |
|     3 | +4.88% | +4.11% |  +2.95% |
|     4 | +0.68% | +0.25% |  +2.58% |
|     5 | +1.61% | +2.47% |  +0.63% |
|     6 | +1.75% | +2.19% |  +2.81% |

**full-screen, cst, recovery on** (06:05:06 UTC, 42.6 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +1.54% | +2.39% | +74.26% |
|     2 | +4.29% | +2.17% |  +1.57% |
|     3 | +1.03% | +1.91% | +79.68% |
|     4 | +1.35% | +2.11% | −29.95% |
|     5 | +2.26% | +2.82% | +45.62% |
|     6 | +4.10% | +2.86% |  +7.53% |

**repeat, cst, recovery off** (06:06:07 UTC, 166.1 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +2.56% |  +5.12% | +0.99% |
|     2 | +1.72% | −42.13% | +2.76% |
|     3 | +1.23% |  +3.22% | +1.32% |
|     4 | +0.63% |  +3.02% | +0.41% |
|     5 | +2.21% |  +2.20% | +2.43% |
|     6 | +0.56% |  +3.01% | +2.06% |
|     7 | +1.32% |  −0.33% | +1.30% |
|     8 | +2.89% |  +2.65% | +2.27% |
|     9 | +6.22% |  +1.32% | +2.05% |
|    10 | +1.01% |  +2.90% | +1.45% |
|    11 | +3.35% |  +4.16% | +0.92% |
|    12 | +2.85% |  +2.77% | +1.77% |
|    13 | +3.24% |  +0.66% | +1.34% |
|    14 | −1.93% |  +2.58% | +0.57% |
|    15 | +1.42% |  +1.71% | +2.34% |
|    16 | +0.79% |  +2.11% | +0.95% |
|    17 | +2.40% |  +2.51% | +3.34% |
|    18 | +3.24% |  +2.40% | +1.19% |
|    19 | +2.46% |  +2.71% | +3.35% |
|    20 | +2.22% |  +3.72% | +2.62% |
|    21 | +2.98% |  +2.33% | +1.37% |
|    22 | +2.79% |  +1.25% | +2.66% |
|    23 | +1.02% |  +2.58% | +1.61% |
|    24 | +0.61% |  +4.18% | +0.88% |

**repeat, cst, recovery on** (06:08:53 UTC, 166.5 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +1.29% | +3.01% | −36.57% |
|     2 | +1.84% | +3.43% |  +3.32% |
|     3 | +1.51% | +3.21% |  +2.33% |
|     4 | +4.33% | +3.01% | −30.18% |
|     5 | +0.40% | +3.63% |  +2.15% |
|     6 | +2.01% | +2.59% |  +0.11% |
|     7 | +0.12% | +1.86% |  +2.40% |
|     8 | +2.77% | +2.86% |  +3.17% |
|     9 | +1.65% | +3.44% |  +6.26% |
|    10 | +3.22% | +3.15% |  +3.10% |
|    11 | +1.03% | +3.22% |  +1.79% |
|    12 | +1.21% | +2.90% |  +1.30% |
|    13 | +5.01% | −1.33% |  +2.91% |
|    14 | +0.16% | +4.12% |  +2.68% |
|    15 | +3.18% | +4.51% |  +2.55% |
|    16 | +0.63% | +3.90% | −35.16% |
|    17 | +2.28% | +3.44% |  +2.33% |
|    18 | +1.96% | +0.63% |  +2.09% |
|    19 | +2.07% | +3.49% | −32.77% |
|    20 | +2.48% | +3.43% |  +5.60% |
|    21 | +1.68% | +3.68% |  +3.59% |
|    22 | +1.42% | +2.25% |  +4.37% |
|    23 | +1.05% | +2.89% |  +1.72% |
|    24 | +1.71% | +3.49% | +45.50% |

**full-repeat, cst, recovery on** (06:11:40 UTC, 58.6 s)

| Round |   ECMA5 |
| ----: | ------: |
|     1 | −25.97% |
|     2 |  +2.24% |
|     3 | −39.79% |
|     4 |  +3.70% |
|     5 | −40.02% |
|     6 | −16.37% |
|     7 |  −0.93% |
|     8 |  +6.07% |
|     9 | +43.01% |
|    10 | −19.51% |
|    11 |  +4.65% |
|    12 |  +1.28% |
|    13 |  +2.23% |
|    14 |  +8.47% |
|    15 | −13.16% |
|    16 | −11.17% |
|    17 | −27.73% |
|    18 | −19.05% |
|    19 | −31.27% |
|    20 | −30.65% |
|    21 | −25.68% |
|    22 |  +7.23% |
|    23 | +44.55% |
|    24 | −15.51% |

**repeat, parse, recovery on** (06:12:38 UTC, 54.1 s)

| Round |   JSON |
| ----: | -----: |
|     1 | −0.48% |
|     2 | −0.17% |
|     3 | −1.35% |
|     4 | +0.18% |
|     5 | −0.70% |
|     6 | −0.21% |
|     7 | −1.04% |
|     8 | −0.60% |
|     9 | +3.66% |
|    10 | −0.31% |
|    11 | +0.23% |
|    12 | +0.54% |
|    13 | +1.50% |
|    14 | +0.02% |
|    15 | +0.89% |
|    16 | +0.16% |
|    17 | −0.03% |
|    18 | +0.58% |
|    19 | +0.02% |
|    20 | −0.61% |
|    21 | −0.31% |
|    22 | +0.44% |
|    23 | −0.77% |
|    24 | +0.52% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-stack/keep-empty.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/cst-locations.diff
cd benchmarks/nodejs-parser
LOCATION=onlyOffset bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=onlyOffset bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/cst-locations.diff
```
