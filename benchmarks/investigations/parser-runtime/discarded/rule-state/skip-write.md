# Skip a repeated occurrence at the same depth

[Patch](skip-write.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the unconditional assignment. The candidate lost 69 of 72 pairs despite fewer writes.

The [interleaved stack](interleaved.md) changed the layout of the rule stack.
This patch keeps both arrays. It reads the previous occurrence at the current depth before each write.
`Object.is` distinguishes `0` from `-0` in the error context.

A proxy counted writes to `RULE_OCCURRENCE_STACK` after one warmup parse.
The test used valid input in parse mode with recovery on. Each stored occurrence matched the argument to the rule.

| Grammar | Reference writes | Candidate writes |
| ------- | ---------------: | ---------------: |
| JSON    |            1,608 |              266 |
| CSS     |            4,123 |              776 |
| ECMA5   |           20,302 |            1,462 |

The timed builds used the original arrays without the proxy. All six parse medians fell by 2.88–4.05%.
The extra reads and comparisons gave no speed advantage on these inputs.

The patch adds a test for signed zero in the error context.
A separate test switched between all pairs of `0`, `-0`, `1`, `0.5`, `9`, `10` and `255`.
It ran five inputs per pair for both parser types and both recovery modes. All 980 transitions matched the reference.
The [384 gate cases](../../../README.md#repetition-gates), [126 reuse cases](../../../README.md#cst-reuse) and [234 recovery comparisons](../../../README.md#recovery-comparisons) also passed.
The [387 resynchronization cases](../../../README.md#resynchronization), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch), 14 nested recovery cases and 32,856 [separator cases](../repetition-recovery/matched-separator.md) matched the reference.

The package passed 795 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |       95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | -----------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        20,341.26 |        19,646.51 | −3.36% |   −3.73% to −2.94% |  0/6 |
| screen | parse    | off      |     6 | CSS     |         6,064.40 |         5,858.83 | −3.39% |   −4.03% to −2.93% |  0/6 |
| screen | parse    | off      |     6 | ECMA5   |           925.72 |           896.65 | −2.91% |   −5.53% to −2.27% |  0/6 |
| screen | parse    | on       |     6 | JSON    |        19,978.40 |        19,311.57 | −3.59% |   −4.06% to −1.66% |  0/6 |
| screen | parse    | on       |     6 | CSS     |         5,718.19 |         5,463.63 | −4.05% |   −4.50% to −3.36% |  0/6 |
| screen | parse    | on       |     6 | ECMA5   |           883.28 |           855.59 | −2.88% |   −3.41% to −2.27% |  0/6 |
| screen | cst      | off      |     6 | JSON    |         5,891.90 |         5,617.19 | −4.33% |   −7.23% to −3.59% |  0/6 |
| screen | cst      | off      |     6 | CSS     |         2,519.00 |         2,460.73 | −2.23% |   −3.23% to −1.65% |  0/6 |
| screen | cst      | off      |     6 | ECMA5   |           459.35 |           450.47 | −2.03% |   −2.73% to −0.68% |  0/6 |
| screen | cst      | on       |     6 | JSON    |         5,869.25 |         5,746.61 | −2.45% |   −3.87% to −1.25% |  0/6 |
| screen | cst      | on       |     6 | CSS     |         2,482.31 |         2,441.99 | −1.78% |   −3.99% to −0.71% |  1/6 |
| screen | cst      | on       |     6 | ECMA5   |           424.16 |           441.52 | −1.06% | −16.37% to +28.14% |  2/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `de1000d149cb9a5d0875c5f894068fe73a02d77a791bb87d59498e45a0b127f2`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (08:27:08 UTC, 41.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −3.40% | −2.65% | −3.08% |
|     2 | −3.62% | −4.06% | −2.55% |
|     3 | −3.19% | −3.33% | −2.75% |
|     4 | −3.31% | −3.20% | −4.29% |
|     5 | −2.68% | −4.00% | −6.77% |
|     6 | −3.83% | −3.45% | −1.99% |

**screen, parse, recovery on** (08:27:49 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −3.32% | −3.00% | −2.65% |
|     2 | −4.04% | −4.59% | −3.51% |
|     3 | −3.85% | −4.40% | −1.90% |
|     4 | −4.09% | −3.76% | −2.96% |
|     5 | −1.21% | −4.34% | −2.81% |
|     6 | −2.10% | −3.72% | −3.31% |

**screen, cst, recovery off** (08:28:30 UTC, 42.0 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −3.27% | −3.81% | −2.70% |
|     2 | −7.04% | −2.66% | −2.65% |
|     3 | −4.25% | −2.27% | −0.64% |
|     4 | −3.91% | −2.20% | −0.72% |
|     5 | −4.41% | −1.69% | −2.76% |
|     6 | −7.42% | −1.61% | −1.42% |

**screen, cst, recovery on** (08:29:12 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −1.63% | −1.74% | −30.76% |
|     2 | −2.48% | +0.18% |  +8.66% |
|     3 | −3.75% | −1.81% |  −1.84% |
|     4 | −2.42% | −2.84% |  −0.29% |
|     5 | −3.99% | −1.60% | +47.62% |
|     6 | −0.86% | −5.13% |  −1.98% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-state/skip-write.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
