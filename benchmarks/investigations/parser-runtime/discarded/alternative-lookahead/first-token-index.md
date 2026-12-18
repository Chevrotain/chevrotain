# Index candidate paths by the first token

[Patch](first-token-index.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Consider this index for longer paths. The ECMA5 gain was close to the two-token table result. These inputs do not measure longer paths.

The patch groups paths in grammar order by the first token and its category members.
The parser tests only the remaining tokens of matching paths. This works for paths longer than two tokens.
It avoids a table entry per pair of category members. It still scans suffixes with a common first token.
Dynamic tokens, empty paths, and predicates retain the original search.
All 121,000 generated choices matched the reference.

The package passed 795 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,910.78 |        20,842.42 |  −0.23% |   −0.53% to +0.30% |  2/6 |
| CSS     |         6,225.01 |         6,230.82 |  +0.10% |   −0.31% to +0.59% |  3/6 |
| ECMA5   |           953.39 |         1,125.76 | +17.93% | +16.60% to +19.36% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `cbb5e2aaf5c90cd6036dc914f865316f7ec477dcf23c1adf87d2704e95cd56a5`.

**parse, 6 rounds, recovery off** (20:51:21 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −0.34% | −0.14% | +19.88% |
|     2 | Candidate   | +0.33% | +0.78% | +17.67% |
|     3 | Reference   | −0.70% | −0.49% | +17.95% |
|     4 | Candidate   | +0.27% | +0.39% | +18.85% |
|     5 | Reference   | −0.36% | −0.01% | +17.91% |
|     6 | Candidate   | −0.13% | +0.20% | +15.54% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/alternative-lookahead/first-token-index.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
