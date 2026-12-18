# Use maps for sparse token pairs

[Patch](bounded-map.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Consider maps for memory-sensitive applications. The ECMA5 table used less than half the heap of the object version. The ECMA5 gain was smaller. CSS lost all six rounds.

This variant uses nested JavaScript maps for the [bounded two-token table](bounded-table.md).
The goal is to reduce the space for sparse numeric token IDs. The same limit of 512 entries applies.

The package passed 796 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,879.55 |        20,844.38 |  −0.20% |   −1.96% to +2.00% |  3/6 |
| CSS     |         6,238.96 |         6,212.46 |  −0.37% |   −0.71% to −0.22% |  0/6 |
| ECMA5   |           950.52 |         1,115.98 | +17.57% | +16.76% to +18.63% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `435a0d8889608f8b1950fb2dc1d75097d0be112750b3b513e203c882e34bfa20`.

**parse, 6 rounds, recovery off** (21:03:00 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −0.63% | −0.79% | +18.38% |
|     2 | Candidate   | +0.64% | −0.39% | +17.69% |
|     3 | Reference   | −1.33% | −0.20% | +18.89% |
|     4 | Candidate   | −2.58% | −0.24% | +16.53% |
|     5 | Reference   | +3.36% | −0.36% | +16.98% |
|     6 | Candidate   | +0.22% | −0.63% | +17.45% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/alternative-lookahead/bounded-map.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
