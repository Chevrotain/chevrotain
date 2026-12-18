# Use an array for one-token choices

[Patch](one-token-array.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the object. All three intervals include zero. The array can also contain gaps for large token IDs.

The patch replaces the object in the single-token `OR` table with an array. The lookup still uses a numeric token ID and preserves category priority.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,808.61 |        20,885.13 | +0.54% | −0.02% to +3.21% |  5/6 |
| CSS     |         6,196.76 |         6,215.81 | +0.07% | −0.94% to +0.68% |  3/6 |
| ECMA5   |           953.55 |           953.21 | +0.11% | −0.47% to +0.63% |  3/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `432cee4c083d747df66451e3c86042aec1a09511705bfec86e07b1ee4a729def`.

**parse, 6 rounds, recovery off** (20:44:00 UTC, 41.5 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +4.44% | +0.31% | +0.92% |
|     2 | Candidate   | +0.28% | +0.40% | +0.33% |
|     3 | Reference   | +1.98% | −0.75% | −0.39% |
|     4 | Candidate   | +0.58% | −1.14% | −0.11% |
|     5 | Reference   | +0.50% | −0.17% | +0.34% |
|     6 | Candidate   | −0.33% | +0.97% | −0.54% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/alternative-lookahead/one-token-array.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
