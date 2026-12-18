# Forward the arguments object to the grammar action

[Patch](arguments-object.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the rest parameter. The intervals include zero for all inputs.

The patch passes the JavaScript `arguments` object directly to `apply`. The public rule signature and the call sites stay the same.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,881.62 |        20,892.49 | +0.11% | −0.09% to +0.36% |  4/6 |
| CSS     |         6,226.78 |         6,268.56 | +0.56% | −0.23% to +1.14% |  4/6 |
| ECMA5   |           952.76 |           952.81 | −0.17% | −0.90% to +1.16% |  2/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `f00c686e89b37bb3c94d6b6c49c43b824efde70d3adbc34017f213585c9d00a9`.

**parse, 6 rounds, recovery off** (20:52:51 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +0.08% | +0.73% | −1.41% |
|     2 | Candidate   | −0.18% | +0.40% | +0.99% |
|     3 | Reference   | +0.34% | −0.03% | −0.14% |
|     4 | Candidate   | +0.14% | +1.16% | −0.20% |
|     5 | Reference   | +0.37% | −0.43% | −0.40% |
|     6 | Candidate   | −0.01% | +1.12% | +1.33% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-arguments/arguments-object.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
