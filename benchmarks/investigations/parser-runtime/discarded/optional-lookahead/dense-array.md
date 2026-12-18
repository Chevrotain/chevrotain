# Fill membership tables for optional productions

[Patch](dense-array.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the sparse table. All intervals include zero. The extra space can grow with unrelated grammars.

The patch fills the table with `false` before it registers the valid token IDs.
An unsuccessful lookup for a known token stays inside the array. This affects optional productions and repetitions with multiple possible tokens.
Each table uses space for every token ID in the process at construction time.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,909.70 |        20,926.43 | +0.03% | −0.18% to +0.82% |  3/6 |
| CSS     |         6,254.86 |         6,250.41 | −0.22% | −0.91% to +0.27% |  2/6 |
| ECMA5   |           943.48 |           956.80 | +1.52% | −0.46% to +2.68% |  5/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `3316558a54168d4765eb07828c3df94c7d8e714c43c27372ebf934a0f0d02c9c`.

**parse, 6 rounds, recovery off** (20:52:06 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | −0.09% | −0.02% | +3.07% |
|     2 | Candidate   | −0.16% | +0.26% | +0.06% |
|     3 | Reference   | +0.58% | −0.41% | −0.97% |
|     4 | Candidate   | +0.15% | +0.28% | +2.29% |
|     5 | Reference   | −0.20% | −0.82% | +1.98% |
|     6 | Candidate   | +1.06% | −1.00% | +1.07% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/optional-lookahead/dense-array.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
