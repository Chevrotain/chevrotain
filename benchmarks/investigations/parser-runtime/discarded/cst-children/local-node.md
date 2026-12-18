# Keep the new CST node in the rule wrapper

[Patch](local-node.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the current stack lookup. None of the intervals exclude zero.

The node constructor returns the node after it pushes it onto the stack.
The wrapper reuses this reference after the grammar action. Error recovery still reads the stack.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |         6,003.73 |         6,005.34 | −0.41% | −1.43% to +1.36% |  2/6 |
| CSS     |         2,579.73 |         2,600.30 | +0.72% | −0.46% to +2.52% |  5/6 |
| ECMA5   |           472.05 |           472.05 | −0.32% | −1.18% to +0.94% |  3/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `5a91f4f16aa772f93f8e812c362d23d69f4fe159b3a09c132afd657d9b676f38`.

**cst, 6 rounds, recovery off** (20:49:28 UTC, 42.1 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +2.02% | +0.46% | +1.34% |
|     2 | Candidate   | −1.66% | +3.88% | −1.10% |
|     3 | Reference   | +0.71% | +0.99% | −1.25% |
|     4 | Candidate   | −0.64% | +1.17% | +0.25% |
|     5 | Reference   | −1.20% | +0.12% | −0.90% |
|     6 | Candidate   | −0.19% | −1.04% | +0.54% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-children/local-node.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
