# Skip CST work for consumed tokens

[Patch](terminal.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the existing call. All three intervals include zero. JSON lost five of six rounds.

The parser normally calls an empty `cstPostTerminal` function in `parse` mode. The patch tests `outputCst` before it reads a label or a token name.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        21,119.22 |        20,895.84 | −1.23% | −1.47% to +0.08% |  1/6 |
| CSS     |         6,277.69 |         6,255.68 | −0.30% | −2.41% to +0.45% |  1/6 |
| ECMA5   |           963.67 |           959.65 | +0.01% | −1.45% to +2.22% |  3/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `424f1efd3e195a4a25798ae70a9e16b2a58f962c68cdd59623a7fecf27f43bc4`.

**parse, 6 rounds, recovery off** (20:37:29 UTC, 41.5 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | −1.40% | +1.07% | −2.13% |
|     2 | Candidate   | +0.87% | −1.46% | −0.77% |
|     3 | Reference   | −1.07% | −0.31% | +0.11% |
|     4 | Candidate   | −1.40% | −0.30% | +0.33% |
|     5 | Reference   | −0.72% | −3.37% | +4.10% |
|     6 | Candidate   | −1.53% | −0.17% | −0.09% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-hooks/terminal.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
