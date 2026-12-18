# Combine the bounded table and direct OPTION gates

[Patch](bounded-table-and-gate.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Prioritize this combination for a longer test. ECMA5 gained 27.42% with recovery off and 26.60% with recovery on. The recovery intervals for JSON and CSS include zero. The patch preserves the original rule wrappers.

This patch combines the [bounded two-token table](../alternative-lookahead/bounded-table.md) and [direct gate](../../for-human-eval/option-gate/early-return.md).
The table limits the initial expansion to 512 entries per decision. The gate change removes the temporary function in `OPTION`.
The patch passed 121,000 generated choices and 16 gate cases.

The package passed 796 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,867.68 |        20,951.34 |  +0.28% |   −0.11% to +0.74% |  4/6 |
| CSS     |         6,211.23 |         6,279.94 |  +1.00% |   +0.44% to +1.42% |  6/6 |
| ECMA5   |           954.62 |         1,218.60 | +27.42% | +26.53% to +28.16% |  6/6 |

## parse, 6 rounds, recovery on

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,629.70 |        20,625.16 |  −0.13% |   −0.60% to +0.64% |  3/6 |
| CSS     |         5,875.51 |         5,867.60 |  −0.38% |   −1.20% to +1.09% |  2/6 |
| ECMA5   |           909.19 |         1,150.15 | +26.60% | +25.77% to +27.08% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `dc0724180ae634e7ba7f406324ad9405ab1f2aeca6119697f1f8fc622fbb2c8c`.

**parse, 6 rounds, recovery off** (20:54:22 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −0.06% | +1.15% | +25.97% |
|     2 | Candidate   | −0.17% | +0.85% | +27.51% |
|     3 | Reference   | +0.06% | +1.49% | +28.03% |
|     4 | Candidate   | +0.65% | +1.35% | +27.10% |
|     5 | Reference   | +0.50% | +0.70% | +28.30% |
|     6 | Candidate   | +0.82% | +0.18% | +27.32% |

**parse, 6 rounds, recovery on** (21:31:27 UTC, 41.5 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −0.64% | +1.37% | +25.78% |
|     2 | Candidate   | −0.56% | −0.66% | +26.89% |
|     3 | Reference   | +0.08% | −1.73% | +25.76% |
|     4 | Candidate   | −0.33% | +0.82% | +26.53% |
|     5 | Reference   | +0.46% | −0.38% | +26.67% |
|     6 | Candidate   | +0.83% | −0.39% | +27.27% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/bounded-table-and-gate.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
