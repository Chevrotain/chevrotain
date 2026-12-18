# Read each CST child list once

[Patch](reuse-list.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Consider this change for repeated child names. All six JSON rounds were faster. The CSS and ECMA5 intervals include zero.

The patch saves the child list in a local variable for each terminal and subrule.
For repeated keys, the parser appends to the list without a second lookup.
For a new key, the parser still creates the list with one child.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |         5,947.04 |         6,197.48 | +3.65% | +2.59% to +5.34% |  6/6 |
| CSS     |         2,582.00 |         2,612.64 | +0.71% | −1.61% to +2.43% |  5/6 |
| ECMA5   |           470.64 |           474.94 | +0.71% | −0.68% to +2.15% |  4/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `90a2a6f10097c52f06a912acec7f3f8933b04b21c35e53265ab3d0c521d6bf61`.

**cst, 6 rounds, recovery off** (20:48:41 UTC, 42.2 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +2.41% | −3.24% | −0.54% |
|     2 | Candidate   | +2.77% | +0.93% | −0.82% |
|     3 | Reference   | +3.32% | +2.39% | +0.57% |
|     4 | Candidate   | +4.78% | +0.02% | +1.73% |
|     5 | Reference   | +5.89% | +2.48% | +2.58% |
|     6 | Candidate   | +3.97% | +0.48% | +0.85% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/cst-children/reuse-list.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
