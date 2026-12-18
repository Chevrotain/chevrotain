# Flatten each decision cache into one array

[Patch](flat-array.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Reject this patch. Fractional occurrence indexes can select a function from another rule.

The [occurrence-first cache](../../for-human-eval/decision-cache/occurrence-first.md) still needs two array reads.
This patch uses one array per method. It calculates the slot as `occurrence * ruleCount + ruleId`.
The six parse comparisons on the benchmark grammars won all 36 pairs. Each grammar uses integer indexes.
The [retained heap test](../../../README.md#decision-cache-size) also measured this layout.

### Fractional index test

The grammar recorder accepts numeric indexes from 0 through 255. It does not require an integer.
The following grammar produces two different lookahead functions for slot one:

```js
this.a = this.RULE("a", () => this.option(0.5, () => this.CONSUME(A)));
this.b = this.RULE("b", () => this.OPTION(() => this.CONSUME(B)));
```

The first key is `0.5 * 2 + 0`. The second is `0 * 2 + 1`.
On input `A`, the reference consumes the token in rule `a`. The candidate tests for `B` and reports `NotAllInputParsedException`.
Both parser types reproduced the error. The timing used only the integer indexes in the benchmark grammars.
The [corrected key](guarded-key.md) passed this test.

The [192 integer cases](../../../README.md#occurrence-indexes), 16 gate cases and [384 repetition cases](../../../README.md#repetition-gates) passed.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../repetition-recovery/matched-separator.md) also matched.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |       95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | -----------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        21,210.49 |        21,735.37 | +2.46% |   +1.88% to +2.85% |  6/6 |
| screen | parse    | off      |     6 | CSS     |         6,283.16 |         6,454.26 | +2.66% |   +2.04% to +3.33% |  6/6 |
| screen | parse    | off      |     6 | ECMA5   |           964.34 |           988.72 | +2.46% |   +1.37% to +2.87% |  6/6 |
| screen | parse    | on       |     6 | JSON    |        20,958.42 |        21,410.72 | +2.35% |   +1.92% to +3.17% |  6/6 |
| screen | parse    | on       |     6 | CSS     |         5,946.03 |         6,071.42 | +2.35% |   +1.14% to +3.11% |  6/6 |
| screen | parse    | on       |     6 | ECMA5   |           918.50 |           935.25 | +1.62% |   +0.91% to +2.65% |  6/6 |
| screen | cst      | off      |     6 | JSON    |         6,127.85 |         6,144.57 | +0.45% |  −27.08% to +3.35% |  4/6 |
| screen | cst      | off      |     6 | CSS     |         2,619.47 |         2,647.26 | +0.81% |   +0.22% to +2.37% |  6/6 |
| screen | cst      | off      |     6 | ECMA5   |           475.19 |           473.67 | −0.33% |   −1.10% to +0.54% |  2/6 |
| screen | cst      | on       |     6 | JSON    |         6,044.27 |         6,094.34 | +0.25% |   −0.29% to +2.52% |  5/6 |
| screen | cst      | on       |     6 | CSS     |         2,569.93 |         2,596.22 | +1.07% |   +0.40% to +2.94% |  6/6 |
| screen | cst      | on       |     6 | ECMA5   |           468.97 |           461.33 | −1.66% | −30.90% to +22.95% |  2/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `160b2eec004765d1f955c919a0fec5683f1fc5b7d6af6eb9e298f2dc98abbf0c`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (05:15:39 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +3.07% | +2.92% | +0.50% |
|     2 | +2.48% | +3.75% | +2.86% |
|     3 | +2.04% | +2.79% | +2.66% |
|     4 | +2.64% | +2.52% | +2.87% |
|     5 | +2.45% | +1.56% | +2.27% |
|     6 | +1.71% | +2.53% | +2.23% |

**screen, parse, recovery on** (05:16:21 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +2.42% | +2.66% | +0.90% |
|     2 | +1.69% | +2.45% | +0.93% |
|     3 | +3.92% | +3.57% | +2.73% |
|     4 | +2.34% | +0.86% | +2.06% |
|     5 | +2.36% | +2.24% | +1.17% |
|     6 | +2.15% | +1.42% | +2.58% |

**screen, cst, recovery off** (05:17:02 UTC, 42.2 s)

| Round |    JSON |    CSS |  ECMA5 |
| ----: | ------: | -----: | -----: |
|     1 | −54.01% | +0.45% | −0.77% |
|     2 |  +3.33% | +2.51% | −0.11% |
|     3 |  +3.36% | +0.08% | −0.55% |
|     4 |  +0.38% | +0.37% | +0.23% |
|     5 |  −0.16% | +1.17% | −1.43% |
|     6 |  +0.53% | +2.24% | +0.84% |

**screen, cst, recovery on** (05:17:45 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +3.41% | +0.42% | −30.78% |
|     2 | +0.22% | +0.38% | +45.63% |
|     3 | −0.77% | +4.28% |  −1.57% |
|     4 | +1.62% | +1.60% |  +0.26% |
|     5 | +0.29% | +0.98% | −31.03% |
|     6 | +0.20% | +1.17% |  −1.74% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/decision-cache/flat-array.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
