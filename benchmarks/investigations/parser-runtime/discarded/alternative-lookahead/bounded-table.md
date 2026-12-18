# Limit the size of the two-token table

[Patch](bounded-table.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Prefer the bound to unrestricted category expansion. ECMA5 won all 24 rounds in the repeat. The other two intervals include zero.

The [first table](two-token-table.md) can expand two categories into many pairs.
This variant counts the possible entries before allocation. For more than 512 entries, it keeps the original search.
The estimate includes duplicates and matches that earlier alternatives hide.
The limit is an experimental choice. It covers the three ECMA5 decisions and excludes a pair of categories with 24 members each.
The patch includes tests for alternative order and the fallback.
All 121,000 generated choices matched the reference.
The [boundary test](../../../README.md#table-size-limit) exercised the table at 512 entries and the original search at 513.

The package passed 796 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,870.64 |        20,885.88 |  −0.02% |   −0.34% to +0.27% |  3/6 |
| CSS     |         6,218.39 |         6,217.12 |  −0.05% |   −0.38% to +0.56% |  3/6 |
| ECMA5   |           955.29 |         1,142.24 | +19.62% | +18.21% to +20.49% |  6/6 |

## parse, 24 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| JSON    |        20,940.87 |        20,950.84 |  −0.13% |   −0.62% to +0.29% |  9/24 |
| CSS     |         6,292.88 |         6,290.96 |  −0.02% |   −0.18% to +0.10% | 11/24 |
| ECMA5   |           961.28 |         1,155.08 | +20.63% | +19.89% to +21.09% | 24/24 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `a1fed838e13341ff4794266f2d6aa3550f1996e4e9b081f14081ae3a99a0c216`.

**parse, 6 rounds, recovery off** (20:53:37 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −0.05% | +0.19% | +20.85% |
|     2 | Candidate   | −0.60% | +0.83% | +19.29% |
|     3 | Reference   | +0.02% | −0.29% | +17.12% |
|     4 | Candidate   | +0.39% | +0.29% | +20.12% |
|     5 | Reference   | −0.08% | −0.45% | +19.81% |
|     6 | Candidate   | +0.14% | −0.31% | +19.44% |

**parse, 24 rounds, recovery off** (21:13:46 UTC, 163.9 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | +0.13% | −0.18% | +19.56% |
|     2 | Candidate   | +1.36% | −0.63% | +20.97% |
|     3 | Reference   | −0.91% | −1.62% | +22.03% |
|     4 | Candidate   | −0.53% | +0.19% | +20.63% |
|     5 | Reference   | −0.03% | +1.03% | +23.52% |
|     6 | Candidate   | +2.01% | −0.36% | +19.94% |
|     7 | Reference   | −2.17% | −0.30% | +20.62% |
|     8 | Candidate   | −1.91% | +0.06% | +19.38% |
|     9 | Reference   | +4.88% | −0.18% | +19.90% |
|    10 | Candidate   | +0.60% | +0.08% | +18.46% |
|    11 | Reference   | −0.07% | −0.50% | +19.89% |
|    12 | Candidate   | +0.76% | +0.82% | +22.01% |
|    13 | Reference   | +1.67% | +1.27% | +20.81% |
|    14 | Candidate   | −1.71% | −0.06% | +21.40% |
|    15 | Reference   | −0.64% | −0.10% | +21.21% |
|    16 | Candidate   | −4.69% | +0.86% | +21.36% |
|    17 | Reference   | −0.62% | +0.73% | +18.83% |
|    18 | Candidate   | −0.30% | −0.19% | +19.44% |
|    19 | Reference   | +0.13% | +0.10% | +20.27% |
|    20 | Candidate   | +0.65% | +0.01% | +20.95% |
|    21 | Reference   | −0.20% | −0.02% | +23.12% |
|    22 | Candidate   | −0.06% | −1.99% | +21.09% |
|    23 | Reference   | −0.33% | +0.10% | +19.61% |
|    24 | Candidate   | −1.17% | −0.01% | +18.75% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/alternative-lookahead/bounded-table.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
```
