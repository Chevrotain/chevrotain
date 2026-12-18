# Capture the parser only inside the repetition gate

[Patch](gate-context.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the original code. All parse intervals include zero. The CSS CST gain did not repeat over 24 pairs.

The [earlier loop experiment](many-loop.md) added a loop for plain actions. This patch retains one loop per method.
It keeps the gate closure and moves its reference to the parser inside the branch for a predicate.
It changes `MANY` and `AT_LEAST_ONE`. It leaves [OPTION](../../for-human-eval/option-gate/early-return.md) intact.

The reference bytecode starts both methods with `CreateFunctionContext`. The candidate starts with a property read.
Node.js `--print-bytecode` showed a reduction from 202 to 180 bytes for `manyInternal` and 264 to 234 bytes for `atLeastOneInternal`.
V8 can remove allocations during optimization. The bytecode alone does not measure the allocation cost.

The ECMA5 grammar made 8,735 calls to `manyInternal` and 562 to `atLeastOneInternal`. Each used a plain action.
With recovery on, CSS CST throughput gained 0.81% in the first six pairs. The 24-pair repeat gave −0.03%.
All [384 repetition cases](../../../README.md#repetition-gates), [234 recovery comparisons](../../../README.md#recovery-comparisons) and [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval |  Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ----: |
| screen | parse    | off      |     6 | JSON    |        21,106.47 |        21,145.66 | +0.09% |  −0.87% to +1.72% |   3/6 |
| screen | parse    | off      |     6 | CSS     |         6,303.66 |         6,294.99 | −0.10% |  −0.47% to +0.26% |   2/6 |
| screen | parse    | off      |     6 | ECMA5   |           963.11 |           964.97 | +0.18% |  −0.34% to +1.34% |   4/6 |
| screen | parse    | on       |     6 | JSON    |        20,862.89 |        20,868.31 | +0.18% |  −1.27% to +0.49% |   4/6 |
| screen | parse    | on       |     6 | CSS     |         5,946.86 |         5,957.53 | +0.03% |  −0.94% to +1.30% |   3/6 |
| screen | parse    | on       |     6 | ECMA5   |           920.64 |           915.99 | −0.60% |  −2.07% to +0.69% |   2/6 |
| screen | cst      | off      |     6 | JSON    |         5,910.24 |         5,988.15 | +0.50% |  −0.76% to +2.54% |   3/6 |
| screen | cst      | off      |     6 | CSS     |         2,605.74 |         2,594.80 | −0.57% |  −2.98% to +2.10% |   2/6 |
| screen | cst      | off      |     6 | ECMA5   |           475.78 |           481.58 | +0.82% | −18.91% to +1.73% |   5/6 |
| screen | cst      | on       |     6 | JSON    |         6,020.37 |         5,983.84 | −0.16% |  −2.14% to +1.01% |   3/6 |
| screen | cst      | on       |     6 | CSS     |         2,562.23 |         2,571.40 | +0.81% |  +0.29% to +1.59% |   6/6 |
| screen | cst      | on       |     6 | ECMA5   |           463.82 |           456.98 | −1.47% | −36.66% to +1.79% |   2/6 |
| repeat | cst      | on       |    24 | CSS     |         2,574.34 |         2,571.37 | −0.03% |  −0.41% to +0.50% | 12/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `5bffffe61f7d0370abc83b12e094b4d42d8913c70953e1b36a6ef820b95039ab`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (04:51:29 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +2.08% | +0.38% | +0.54% |
|     2 | +0.63% | −0.18% | +2.14% |
|     3 | −0.84% | −0.47% | +0.14% |
|     4 | −0.45% | −0.02% | +0.22% |
|     5 | +1.36% | −0.48% | −0.25% |
|     6 | −0.90% | +0.13% | −0.44% |

**screen, parse, recovery on** (04:52:11 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.35% | −1.45% | +0.09% |
|     2 | +0.51% | −0.27% | +1.29% |
|     3 | −0.83% | −0.42% | −1.19% |
|     4 | +0.46% | +0.85% | −1.07% |
|     5 | +0.02% | +1.75% | −0.12% |
|     6 | −1.71% | +0.33% | −2.94% |

**screen, cst, recovery off** (04:52:52 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.11% | +3.67% |  +2.13% |
|     2 | +3.67% | +0.53% |  +1.01% |
|     3 | +1.08% | −5.15% |  +0.54% |
|     4 | −0.07% | −0.81% | −38.37% |
|     5 | +1.42% | −0.48% |  +0.64% |
|     6 | −1.40% | −0.66% |  +1.33% |

**screen, cst, recovery on** (04:53:34 UTC, 42.2 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +0.60% | +0.40% |  +2.54% |
|     2 | +0.80% | +1.84% | −39.24% |
|     3 | −3.07% | +1.34% |  −1.95% |
|     4 | +1.21% | +0.19% |  +1.03% |
|     5 | −0.92% | +1.19% | −34.08% |
|     6 | −1.21% | +0.42% |  −1.00% |

**repeat, cst, recovery on** (04:54:28 UTC, 54.9 s)

| Round |    CSS |
| ----: | -----: |
|     1 | +0.61% |
|     2 | −0.07% |
|     3 | +1.08% |
|     4 | −0.26% |
|     5 | −2.00% |
|     6 | +0.80% |
|     7 | +0.77% |
|     8 | +0.02% |
|     9 | −1.56% |
|    10 | +0.50% |
|    11 | −1.33% |
|    12 | +2.22% |
|    13 | −1.66% |
|    14 | −0.73% |
|    15 | −1.82% |
|    16 | −0.25% |
|    17 | +0.05% |
|    18 | −1.03% |
|    19 | +1.76% |
|    20 | −0.37% |
|    21 | +0.44% |
|    22 | +0.42% |
|    23 | −0.08% |
|    24 | +1.32% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/repetition-recovery/gate-context.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
