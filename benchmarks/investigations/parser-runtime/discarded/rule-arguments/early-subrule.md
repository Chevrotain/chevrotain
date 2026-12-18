# Return early for a subrule without options

[Patch](early-subrule.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the current path. The three changes were smaller than 1%. All intervals include zero.

The patch calls `coreRule` directly for an embedded action without options.
It skips the handler for partial CST nodes in this case. The rule wrapper still handles recognition errors.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,776.22 |        20,898.49 | +0.71% | −0.05% to +0.84% |  5/6 |
| CSS     |         6,186.30 |         6,198.50 | +0.27% | −0.76% to +1.06% |  4/6 |
| ECMA5   |           947.47 |           952.83 | +0.71% | −0.67% to +0.82% |  4/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `a4da63018fd0f82adf33f5f19ce8ab7cc4f51971bb6fc8831be4a398fbc00da1`.

**parse, 6 rounds, recovery off** (20:47:09 UTC, 41.5 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +0.73% | +0.29% | −0.65% |
|     2 | Candidate   | −0.10% | −0.24% | +0.64% |
|     3 | Reference   | +0.79% | +0.24% | −0.70% |
|     4 | Candidate   | +0.01% | +0.40% | +0.82% |
|     5 | Reference   | +0.69% | +1.73% | +0.82% |
|     6 | Candidate   | +0.89% | −1.28% | +0.79% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-arguments/early-subrule.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
