# Read the current CST node at the rule depth

[Patch](rule-depth.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the lookup by stack length. JSON lost all 12 pairs across the two recovery modes.

The [local node experiment](../cst-children/local-node.md) saved a reference to the new node.
This patch keeps the CST stack and changes the index in three reads.
After a successful rule and during child insertion, the parser uses `RULE_STACK_IDX` to read the current node.
The error handler and the public getter still use the stack length.

A test compared the rule index with the last CST index at each of the three calls.
It also compared the node with `currCSTNode` and the argument to `cstPostRule`.
Each build passed 170,231 comparisons across the valid inputs and both [invalid inputs](../../../README.md#invalid-inputs).
The test used recovery and all three grammars.

The [126 reuse cases](../../../README.md#cst-reuse), [234 recovery comparisons](../../../README.md#recovery-comparisons) and [387 resynchronization cases](../../../README.md#resynchronization) matched the reference.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch), 12 wide CST cases and 32,856 [separator cases](../repetition-recovery/matched-separator.md) also passed.
Both JSON intervals fell below zero. The other four intervals included zero.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ---: |
| screen | cst      | off      |     6 | JSON    |         6,137.04 |         6,105.92 | −0.54% |  −1.71% to −0.27% |  0/6 |
| screen | cst      | off      |     6 | CSS     |         2,635.26 |         2,626.49 | −0.55% |  −2.56% to +0.68% |  1/6 |
| screen | cst      | off      |     6 | ECMA5   |           475.32 |           472.21 | −0.18% |  −2.33% to +0.18% |  3/6 |
| screen | cst      | on       |     6 | JSON    |         6,157.72 |         6,055.55 | −1.45% |  −2.27% to −0.49% |  0/6 |
| screen | cst      | on       |     6 | CSS     |         2,588.88 |         2,594.06 | +0.20% |  −0.07% to +0.33% |  5/6 |
| screen | cst      | on       |     6 | ECMA5   |           463.93 |           463.20 | −0.16% | −15.98% to +1.39% |  3/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `f0238c8bc6ac35699af38ae973b7891041c82dd9f015e04d0b5115edae5c2efc`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, cst, recovery off** (08:02:47 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.10% | −0.66% | +0.21% |
|     2 | −1.88% | −0.79% | +0.15% |
|     3 | −0.57% | −4.34% | −3.68% |
|     4 | −1.55% | +1.61% | −0.49% |
|     5 | −0.50% | −0.45% | −0.98% |
|     6 | −0.44% | −0.25% | +0.13% |

**screen, cst, recovery on** (08:03:29 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −2.81% | +0.34% | −30.83% |
|     2 | −1.73% | +0.16% |  +2.16% |
|     3 | −1.70% | +0.10% |  −0.61% |
|     4 | −0.88% | +0.31% |  +0.63% |
|     5 | −1.21% | +0.24% |  −1.14% |
|     6 | −0.11% | −0.23% |  +0.29% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-stack/rule-depth.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
