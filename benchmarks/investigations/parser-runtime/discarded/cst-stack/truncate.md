# Clear the CST stack on every reset

[Patch](truncate.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Reject this version. It won 142 of 144 valid CST pairs in the repeat, but an unused rule can break input assignment.

The [earlier parent experiment](../../for-human-eval/cst-children/parent.md) removed `CST_STACK`.
This patch keeps the stack and all node operations. It sets the length to zero at reset.
In a V8 trace, the reference reported `wrong map` at the stack push during JSON warmup.
This patch kept the object elements after the first parse. A second trace showed no such event.
The traces do not explain the size of the throughput change.

The median gains across the six valid CST repeats ranged from 5.35% to 7.63%.
The [missing-colon input](../../../README.md#invalid-inputs) gave gains of 0.84–2.05%.
The [126 reuse cases](../../../README.md#cst-reuse) and 12 wide CST cases passed.
The [nested input test](../../../README.md#nested-input) reached depth 781 in both parser types.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../repetition-recovery/matched-separator.md) matched the reference.

### Rule name conflict

Define two rules named `CST_STACK` and `top`. Assign the input for `top` without calling `CST_STACK`.
The reference replaces the first rule with an empty stack at reset. The other rule still works.
This patch tries to write the read-only `length` property of the first rule. The input setter throws a `TypeError`.
Both parser types reproduced this result with recovery on and off.
The [array guard](clear-array.md) preserves the reference behavior for a rule but fails for an array that belongs to a subclass.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run          | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval |  Wins |
| ------------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ----: |
| screen       | parse    | off      |     6 | JSON    |        21,139.68 |        21,152.89 | −0.14% |  −0.79% to +0.65% |   2/6 |
| screen       | parse    | off      |     6 | CSS     |         6,310.38 |         6,298.15 | −0.18% |  −0.39% to +0.25% |   1/6 |
| screen       | parse    | off      |     6 | ECMA5   |           963.97 |           962.63 | −0.24% |  −0.62% to +0.11% |   1/6 |
| screen       | parse    | on       |     6 | JSON    |        20,865.38 |        20,867.29 | +0.20% | −0.40% to +41.47% |   3/6 |
| screen       | parse    | on       |     6 | CSS     |         5,908.02 |         5,915.82 | +0.07% |  −3.88% to +1.06% |   3/6 |
| screen       | parse    | on       |     6 | ECMA5   |           917.88 |           916.79 | +0.25% |  −2.13% to +1.87% |   4/6 |
| screen       | cst      | off      |     6 | JSON    |         6,092.86 |         6,421.36 | +5.39% |  +4.94% to +5.80% |   6/6 |
| screen       | cst      | off      |     6 | CSS     |         2,639.38 |         2,822.54 | +7.05% |  +5.86% to +7.48% |   6/6 |
| screen       | cst      | off      |     6 | ECMA5   |           475.36 |           501.68 | +5.27% |  +3.97% to +6.51% |   6/6 |
| screen       | cst      | on       |     6 | JSON    |         6,040.19 |         6,397.67 | +5.64% |  +4.53% to +7.85% |   6/6 |
| screen       | cst      | on       |     6 | CSS     |         2,583.60 |         2,770.30 | +7.18% |  +6.39% to +8.15% |   6/6 |
| screen       | cst      | on       |     6 | ECMA5   |           467.18 |           489.41 | +4.54% | −15.31% to +5.79% |   5/6 |
| repeat       | cst      | off      |    24 | JSON    |         6,100.37 |         6,447.62 | +5.54% |  +4.84% to +6.91% | 24/24 |
| repeat       | cst      | off      |    24 | CSS     |         2,605.00 |         2,796.16 | +7.11% |  +6.57% to +7.71% | 24/24 |
| repeat       | cst      | off      |    24 | ECMA5   |           472.45 |           496.99 | +5.35% |  +4.87% to +6.15% | 24/24 |
| repeat       | cst      | on       |    24 | JSON    |         6,018.18 |         6,348.59 | +5.91% |  +4.32% to +6.24% | 24/24 |
| repeat       | cst      | on       |    24 | CSS     |         2,543.18 |         2,729.00 | +7.63% |  +6.83% to +8.00% | 24/24 |
| repeat       | cst      | on       |    24 | ECMA5   |           462.76 |           491.46 | +6.25% |  +5.71% to +6.56% | 22/24 |
| colon-repeat | cst      | on       |    24 | JSON    |           798.19 |           806.33 | +0.84% |  +0.35% to +1.63% | 19/24 |
| colon-repeat | cst      | on       |    24 | CSS     |           916.13 |           935.39 | +2.05% |  +1.56% to +2.67% | 20/24 |
| colon-repeat | cst      | on       |    24 | ECMA5   |           202.40 |           205.63 | +1.75% |  +0.52% to +2.78% | 19/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `ddbf5414e6bfd95f55f6e3d864bf26e4a820dadef2a60f23f618b2d66cd57ee2`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (05:46:09 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.17% | −0.05% | +0.25% |
|     2 | −0.35% | +0.51% | −0.02% |
|     3 | +0.14% | −0.45% | −0.36% |
|     4 | −0.15% | −0.33% | −0.81% |
|     5 | −0.14% | −0.31% | −0.12% |
|     6 | −1.22% | −0.01% | −0.44% |

**screen, parse, recovery on** (05:46:51 UTC, 41.5 s)

| Round |    JSON |    CSS |  ECMA5 |
| ----: | ------: | -----: | -----: |
|     1 |  +0.84% | −6.27% | +0.17% |
|     2 |  −0.48% | +0.99% | +3.25% |
|     3 |  −0.31% | +1.13% | +0.50% |
|     4 |  +0.51% | −1.48% | +0.33% |
|     5 |  −0.11% | +0.95% | −2.63% |
|     6 | +82.09% | −0.81% | −1.63% |

**screen, cst, recovery off** (05:47:32 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +5.21% | +7.72% | +6.76% |
|     2 | +5.91% | +6.98% | +5.72% |
|     3 | +4.71% | +7.24% | +4.82% |
|     4 | +5.16% | +7.13% | +4.77% |
|     5 | +5.69% | +5.13% | +6.25% |
|     6 | +5.57% | +6.60% | +3.16% |

**screen, cst, recovery on** (05:48:15 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +5.01% | +8.51% |  +5.23% |
|     2 | +5.44% | +6.32% |  +4.59% |
|     3 | +4.06% | +7.42% |  +4.49% |
|     4 | +7.40% | +6.47% |  +4.43% |
|     5 | +5.83% | +7.79% |  +6.35% |
|     6 | +8.30% | +6.95% | −35.06% |

**repeat, cst, recovery off** (05:49:10 UTC, 166.0 s)

| Round |   JSON |     CSS |   ECMA5 |
| ----: | -----: | ------: | ------: |
|     1 | +4.84% |  +6.03% |  +6.23% |
|     2 | +4.70% |  +7.32% |  +5.91% |
|     3 | +4.19% | +10.64% |  +4.13% |
|     4 | +7.10% |  +6.30% |  +4.68% |
|     5 | +5.48% |  +9.12% |  +3.54% |
|     6 | +5.15% |  +8.22% |  +5.98% |
|     7 | +3.42% |  +6.57% |  +9.81% |
|     8 | +3.39% |  +7.58% |  +8.57% |
|     9 | +8.55% |  +7.15% |  +4.73% |
|    10 | +6.45% |  +7.97% |  +6.19% |
|    11 | +4.22% |  +8.66% |  +5.10% |
|    12 | +7.73% |  +7.55% |  +6.45% |
|    13 | +5.48% |  +1.76% |  +4.54% |
|    14 | +7.28% |  +3.58% |  +6.80% |
|    15 | +7.33% |  +6.83% |  +5.52% |
|    16 | +3.86% |  +6.07% |  +5.62% |
|    17 | +4.23% |  +8.26% |  +4.88% |
|    18 | +5.84% |  +7.71% | +74.11% |
|    19 | +7.05% |  +5.89% |  +6.15% |
|    20 | +7.11% |  +7.08% |  +5.19% |
|    21 | +6.91% |  +6.85% |  +4.42% |
|    22 | +5.59% |  +6.86% |  +4.87% |
|    23 | +6.68% |  +8.66% |  +5.12% |
|    24 | +5.09% |  +5.37% |  +4.27% |

**repeat, cst, recovery on** (05:51:56 UTC, 166.4 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 |  +5.89% |  +8.55% |  +5.71% |
|     2 |  +5.32% |  +8.94% |  +5.61% |
|     3 |  +6.61% |  +4.88% |  +6.07% |
|     4 |  +3.46% |  +9.33% |  +7.28% |
|     5 |  +5.92% |  +6.83% |  +7.77% |
|     6 |  +6.78% |  +5.47% | −33.00% |
|     7 |  +6.10% |  +7.63% |  +7.60% |
|     8 |  +6.57% |  +2.74% |  +4.75% |
|     9 |  +1.80% |  +5.13% |  +4.58% |
|    10 |  +5.16% |  +8.31% |  +6.40% |
|    11 |  +4.01% |  +7.90% |  +6.27% |
|    12 |  +3.04% |  +6.33% |  +6.99% |
|    13 |  +6.20% | +10.49% |  +6.45% |
|    14 |  +2.05% |  +6.82% |  +5.91% |
|    15 |  +3.53% |  +7.29% | −36.35% |
|    16 |  +4.32% |  +7.28% |  +6.23% |
|    17 |  +6.52% |  +6.93% |  +4.58% |
|    18 |  +3.05% |  +7.92% |  +6.41% |
|    19 |  +5.25% |  +5.51% |  +6.27% |
|    20 | +11.82% |  +7.63% |  +7.17% |
|    21 |  +6.24% |  +8.79% |  +5.93% |
|    22 |  +9.23% |  +7.90% | +10.33% |
|    23 |  +6.37% |  +7.70% |  +6.71% |
|    24 |  +6.22% |  +8.29% |  +4.40% |

**colon-repeat, cst, recovery on** (05:54:43 UTC, 169.0 s)

| Round |   JSON |     CSS |   ECMA5 |
| ----: | -----: | ------: | ------: |
|     1 | +2.86% |  +2.46% |  +1.13% |
|     2 | +0.42% |  +1.19% |  +2.66% |
|     3 | −2.07% |  +3.22% |  +1.81% |
|     4 | −0.01% |  +2.63% |  +3.87% |
|     5 | −1.00% |  +5.20% |  +4.65% |
|     6 | +0.78% | −19.58% |  +0.52% |
|     7 | +1.72% |  +3.06% |  −3.79% |
|     8 | −0.08% | −13.40% |  −1.14% |
|     9 | +0.07% |  +6.41% |  +2.78% |
|    10 | −0.70% |  +1.70% |  −1.14% |
|    11 | +0.90% |  −2.30% |  +1.01% |
|    12 | +1.37% | −12.16% |  +5.05% |
|    13 | +0.77% |  +2.89% | −56.43% |
|    14 | +0.56% |  +1.88% |  +3.99% |
|    15 | +2.52% |  +2.38% |  +1.62% |
|    16 | +1.63% |  +3.68% |  +5.02% |
|    17 | +1.94% |  +2.02% |  −0.12% |
|    18 | +1.35% |  +2.08% |  +2.51% |
|    19 | +1.06% |  +2.49% |  +1.69% |
|    20 | +0.09% |  +1.56% |  +2.98% |
|    21 | +2.64% |  +3.22% |  +5.47% |
|    22 | +0.60% |  +0.97% |  +0.27% |
|    23 | +2.13% |  +1.42% |  +2.58% |
|    24 | +1.69% |  +1.95% |  +0.07% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-stack/truncate.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
