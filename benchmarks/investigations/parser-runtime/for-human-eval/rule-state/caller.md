# Restore the caller from a local variable

[Patch](caller.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** The three medians improved. The gains were close to the variation in the controls. See the [combined subrule test](../../discarded/combined/action-and-caller.md).

Each rule saves the current rule ID before it changes the rule stack. The `finally` block restores this ID without another array read.
The parser still records the rule and occurrence stacks for errors. It keeps the root ID for redundant input.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,834.93 |        20,937.41 | +0.66% | +0.02% to +1.15% |  5/6 |
| CSS     |         6,234.09 |         6,310.04 | +1.18% | +0.22% to +1.63% |  5/6 |
| ECMA5   |           948.05 |           962.09 | +1.72% | +0.40% to +2.60% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `8ce16b2d4b0c5bf17a09106878bc757e61aa8f4aac19a4509466ccdb98672242`.

**parse, 6 rounds, recovery off** (20:46:23 UTC, 41.5 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +0.07% | −0.25% | +0.74% |
|     2 | Candidate   | +0.77% | +1.19% | +2.39% |
|     3 | Reference   | +0.97% | +0.68% | +1.79% |
|     4 | Candidate   | +0.54% | +1.47% | +1.65% |
|     5 | Reference   | −0.04% | +1.79% | +2.80% |
|     6 | Candidate   | +1.33% | +1.17% | +0.07% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/rule-state/caller.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
