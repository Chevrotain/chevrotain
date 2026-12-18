# Keep the parent CST node in the rule wrapper

[Patch](parent.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Status: Deferred — rule name collision.** Do not use this patch as written.

## Why this experiment is deferred

The patch stores the active CST node in `this.CST_NODE`. A separate test defined a grammar rule named `CST_NODE`.
The test assigned `parser.input`. This reset the parser and replaced the rule with `undefined`.
The next call to `parser.CST_NODE()` fails in both `CstParser` and `EmbeddedActionsParser`.

The [symbol variant](../../discarded/cst-children/symbol.md) avoids the collision, but it also changes how the parser appends children.
Its measurements cannot isolate the effect of parent tracking. The results below describe the original patch with the collision.

## Work to resume the experiment

1. Extract the symbol-based parent tracking change without the child-list change.
2. Add a regression test for two consecutive parses with a rule named `CST_NODE` in both parser types.
3. Benchmark the corrected patch independently against `master`.

## Original experiment

The wrapper stores the parent node in a local variable and restores it in `finally`.
The parser needs only the active node for output and recovery. The patch removes the internal `CST_STACK` array.
The existing `currCSTNode` test also examines the parent after a nested call.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |         6,058.10 |         6,192.50 | +2.27% | +1.82% to +4.52% |  6/6 |
| CSS     |         2,582.56 |         2,701.41 | +4.45% | +2.97% to +5.69% |  6/6 |
| ECMA5   |           472.69 |           484.40 | +2.51% | +1.66% to +3.88% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `87c6b49440c49b3244b9ccdde9dae468d3f5d6ef54dd761865048c1c176d6c31`.

**cst, 6 rounds, recovery off** (20:57:09 UTC, 42.0 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +4.66% | +3.70% | +4.82% |
|     2 | Candidate   | +1.60% | +5.20% | +1.81% |
|     3 | Reference   | +2.45% | +2.78% | +2.25% |
|     4 | Candidate   | +2.04% | +3.17% | +2.76% |
|     5 | Reference   | +4.38% | +5.38% | +2.94% |
|     6 | Candidate   | +2.09% | +6.00% | +1.50% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/cst-children/parent.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
