# Skip CST work after a subrule

[Patch](nonterminal.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the existing call. JSON lost all six rounds. The other grammars showed no clear gain.

The patch skips the label lookup and `cstPostNonTerminal` after a successful subrule in `parse` mode. The error path stays intact.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        21,050.26 |        20,940.43 | −0.45% | −1.66% to −0.26% |  0/6 |
| CSS     |         6,285.31 |         6,312.19 | +0.47% | −0.28% to +0.62% |  4/6 |
| ECMA5   |           961.02 |           963.60 | −0.09% | −0.56% to +0.32% |  1/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `0130a389dd2a564a1ebab49fee6a7111886a9ba9e11941323ebbfed33f04567c`.

**parse, 6 rounds, recovery off** (20:38:15 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | −2.56% | +0.58% | −0.05% |
|     2 | Candidate   | −0.34% | +0.45% | −0.04% |
|     3 | Reference   | −0.76% | −0.15% | −0.28% |
|     4 | Candidate   | −0.18% | −0.41% | +0.67% |
|     5 | Reference   | −0.37% | +0.66% | −0.14% |
|     6 | Candidate   | −0.54% | +0.48% | −0.85% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-hooks/nonterminal.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
