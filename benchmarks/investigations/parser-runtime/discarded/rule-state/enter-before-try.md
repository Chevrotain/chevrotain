# Enter the rule before installing the cleanup handler

[Patch](enter-before-try.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Discard for throughput. No interval shows a gain. The change preserved the original exception in a separate rule entry test.

The [successful cleanup experiment](success-cleanup.md) moved the exit code. This version changes only the entry point of the protected block.
It runs `ruleInvocationStateUpdate` before `try`. This narrows the protected region in both wrappers.
The ECMA5 parse median fell 0.59% with recovery on. All other intervals include zero.

The [cache experiment](../../for-human-eval/decision-cache/occurrence-first.md#stack-exhaustion) exposed a failure near stack exhaustion.
A separate test made the internal rule entry method throw a `RangeError` before the first nested update.
The input was `[0]`. Both parser types showed the same difference:

- The reference ran cleanup for a rule that never entered. The final rule index was −2.
- The reference threw `Invalid array length` during redundant input reporting. The input still contained three EOF sentinels.
- The candidate propagated the original exception. The final rule index was −1. The input length returned to three.

Both builds accepted new input after the exception. This injection tests a specific failure point. It does not guarantee cleanup after all stack overflows.
The [nested input test](../../../README.md#nested-input) reached depth 781 in both parses.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [384 repetition cases](../../../README.md#repetition-gates) and [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        21,214.53 |        21,170.38 | −0.03% | −0.45% to +1.16% |  3/6 |
| screen | parse    | off      |     6 | CSS     |         6,302.35 |         6,297.91 | −0.10% | −0.64% to +0.18% |  2/6 |
| screen | parse    | off      |     6 | ECMA5   |           958.94 |           962.26 | +0.35% | −0.80% to +1.35% |  4/6 |
| screen | parse    | on       |     6 | JSON    |        20,905.40 |        20,923.48 | +0.11% | −0.31% to +0.40% |  4/6 |
| screen | parse    | on       |     6 | CSS     |         5,947.82 |         5,942.31 | +0.01% | −0.42% to +0.47% |  3/6 |
| screen | parse    | on       |     6 | ECMA5   |           925.03 |           918.91 | −0.59% | −0.68% to −0.39% |  0/6 |
| screen | cst      | off      |     6 | JSON    |         6,117.24 |         6,113.92 | −0.08% | −1.07% to +0.39% |  3/6 |
| screen | cst      | off      |     6 | CSS     |         2,637.19 |         2,637.48 | +0.30% | −0.57% to +0.84% |  4/6 |
| screen | cst      | off      |     6 | ECMA5   |           475.57 |           474.23 | −0.47% | −1.24% to +0.61% |  2/6 |
| screen | cst      | on       |     6 | JSON    |         6,062.19 |         6,037.07 | −0.75% | −1.26% to +0.92% |  2/6 |
| screen | cst      | on       |     6 | CSS     |         2,589.17 |         2,568.26 | −0.77% | −1.36% to +0.38% |  2/6 |
| screen | cst      | on       |     6 | ECMA5   |           463.86 |           464.09 | +0.53% | −1.68% to +1.20% |  4/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `1df310f92e15e8b8c7f2d6a1231b2aca2bcb19d145fc6c18b02d2def59a0da6a`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (05:42:13 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +2.16% | −0.44% | −1.48% |
|     2 | +0.17% | −0.11% | −0.12% |
|     3 | −0.11% | +0.04% | +0.43% |
|     4 | +0.04% | −0.09% | +1.69% |
|     5 | −0.74% | +0.32% | +1.02% |
|     6 | −0.16% | −0.85% | +0.27% |

**screen, parse, recovery on** (05:42:54 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.01% | +0.32% | −0.58% |
|     2 | +0.12% | +0.62% | −0.59% |
|     3 | +0.43% | −0.36% | −0.73% |
|     4 | −0.60% | −0.22% | −0.56% |
|     5 | +0.10% | +0.24% | −0.22% |
|     6 | +0.36% | −0.49% | −0.64% |

**screen, cst, recovery off** (05:43:36 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.23% | +0.14% | −1.85% |
|     2 | +0.44% | −0.12% | −0.47% |
|     3 | +0.34% | −1.02% | +0.93% |
|     4 | −1.67% | +0.46% | +0.29% |
|     5 | −0.47% | +0.89% | −0.47% |
|     6 | +0.07% | +0.78% | −0.63% |

**screen, cst, recovery on** (05:44:18 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −1.23% | +0.20% | −1.32% |
|     2 | −0.52% | −1.28% | −2.05% |
|     3 | −0.98% | +0.55% | +1.73% |
|     4 | +0.15% | −1.39% | +0.67% |
|     5 | −1.29% | −0.27% | +0.39% |
|     6 | +1.69% | −1.32% | +0.66% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-state/enter-before-try.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
