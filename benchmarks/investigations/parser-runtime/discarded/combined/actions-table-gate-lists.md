# Combine four parser changes

[Patch](actions-table-gate-lists.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Prefer the [revised CST implementation](symbol-and-lookahead.md). This version lost all six JSON rounds with CST construction.

This patch combines the [direct action](../../for-human-eval/rule-arguments/inline-action.md), [bounded table](../alternative-lookahead/bounded-table.md), [direct gate](../../for-human-eval/option-gate/early-return.md), and [child list lookup](../../for-human-eval/cst-children/reuse-list.md).
The parser still uses the original CST stack. The subrule bypass applies only in `parse` mode with recovery off.

The package passed 797 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,891.70 |        22,932.01 |  +9.68% |  +8.59% to +10.15% |  6/6 |
| CSS     |         6,215.31 |         6,678.93 |  +7.22% |   +6.89% to +8.77% |  6/6 |
| ECMA5   |           947.76 |         1,310.86 | +37.80% | +37.39% to +38.97% |  6/6 |

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |         6,047.23 |         5,988.74 |  −0.97% |   −2.61% to −0.43% |  0/6 |
| CSS     |         2,579.52 |         2,636.37 |  +2.15% |   +0.99% to +3.08% |  6/6 |
| ECMA5   |           471.25 |           540.40 | +14.50% | +13.89% to +16.29% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `a95f844a8aec6576e9d4e66f64dae39cf9fc001aacbffd5a71e6ada5769056a4`.

**parse, 6 rounds, recovery off** (20:59:47 UTC, 41.4 s)

| Round | First build |    JSON |    CSS |   ECMA5 |
| ----: | ----------- | ------: | -----: | ------: |
|     1 | Reference   |  +9.98% | +6.76% | +37.94% |
|     2 | Candidate   |  +7.90% | +7.22% | +37.51% |
|     3 | Reference   |  +9.70% | +9.90% | +38.40% |
|     4 | Candidate   |  +9.28% | +7.65% | +37.27% |
|     5 | Reference   |  +9.65% | +7.02% | +39.54% |
|     6 | Candidate   | +10.31% | +7.23% | +37.66% |

**cst, 6 rounds, recovery off** (21:00:28 UTC, 42.1 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −2.35% | +3.62% | +14.69% |
|     2 | Candidate   | −0.70% | +2.54% | +14.31% |
|     3 | Reference   | −2.88% | +1.07% | +14.27% |
|     4 | Candidate   | −0.63% | +2.02% | +16.60% |
|     5 | Reference   | −1.24% | +2.28% | +15.97% |
|     6 | Candidate   | −0.24% | +0.92% | +13.52% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/actions-table-gate-lists.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
