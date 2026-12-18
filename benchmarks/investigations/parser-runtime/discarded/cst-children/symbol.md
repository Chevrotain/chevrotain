# Keep the active CST node under a symbol

[Patch](symbol.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Use the symbol to avoid a conflict with user rule names. This version won all 18 comparisons in the short run.

This patch changes the [parent and child list experiment](../combined/parent-and-lists.md).
It stores the active node under a module symbol. A grammar rule name cannot overwrite that property.
The patch adds a test for two consecutive parses with a rule named `CST_NODE`.
The protected `currCSTNode` getter remains available. This patch removes the internal `CST_STACK` array.

The package passed 796 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |         6,099.09 |         6,493.22 | +6.44% | +5.64% to +7.44% |  6/6 |
| CSS     |         2,611.54 |         2,750.25 | +5.49% | +4.05% to +6.54% |  6/6 |
| ECMA5   |           474.86 |           485.51 | +2.13% | +1.54% to +2.82% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `387145779c61b9de4f5025111cb15adee1665b4150de7e42455565ad813dcc13`.

**cst, 6 rounds, recovery off** (21:17:22 UTC, 42.1 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +6.61% | +6.26% | +1.75% |
|     2 | Candidate   | +7.20% | +5.12% | +1.33% |
|     3 | Reference   | +5.72% | +5.86% | +1.74% |
|     4 | Candidate   | +5.56% | +3.67% | +2.86% |
|     5 | Reference   | +6.26% | +4.44% | +2.51% |
|     6 | Candidate   | +7.69% | +6.83% | +2.77% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-children/symbol.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
