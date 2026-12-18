# Index alternatives by the first two tokens

[Patch](two-token-table.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Prefer the [bounded table](bounded-table.md). It limits the size of the index. JSON and CSS do not use this branch.

The ECMA5 `Statement` rule tests 88 paths. The patch builds tables for static alternatives with one or two tokens per path.
The parser reads the second token only for a first token with a pair entry.
The tables preserve the first match across categories and shorter paths.
Predicates, dynamic tokens, empty paths, and longer paths keep their existing logic.

The patch adds a test for overlapping categories and prefixes.
A separate comparison used 1,000 sets of alternatives and all 121 input pairs from 11 token types.
All 121,000 choices matched the original function.

The ECMA5 parse used 41,003 calls to `LA_FAST` in place of 82,867.
The count for `Statement` fell from 39,730 to 1,206.
The three decisions used 80 single-token entries and 305 pair entries in 37 rows.
Two broad token categories can require a table entry for each pair of their members.
The throughput test excludes the cost of table construction.

The package passed 795 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,992.28 |        20,859.87 |  −0.48% |   −1.12% to +0.27% |  1/6 |
| CSS     |         6,246.55 |         6,230.92 |  −0.31% |   −0.94% to +0.24% |  2/6 |
| ECMA5   |           947.08 |         1,143.57 | +20.17% | +18.69% to +21.78% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `1b170d2aff7a7e1fb8d99b4ad00619cbf2746cc315408458e43c7c28ef9f9c7f`.

**parse, 6 rounds, recovery off** (20:40:55 UTC, 41.5 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | +0.61% | −0.86% | +21.55% |
|     2 | Candidate   | −1.20% | −0.30% | +17.87% |
|     3 | Reference   | −0.08% | −1.02% | +20.41% |
|     4 | Candidate   | −0.52% | +0.06% | +19.50% |
|     5 | Reference   | −0.44% | +0.42% | +19.94% |
|     6 | Candidate   | −1.04% | −0.31% | +22.00% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/alternative-lookahead/two-token-table.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
