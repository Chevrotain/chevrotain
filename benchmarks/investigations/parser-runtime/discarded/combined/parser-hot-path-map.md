# Use maps in the combined parser patch

[Patch](parser-hot-path-map.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Reject this version. Reset overwrites a rule named `CST_NODE` in both parser types. See the [corrected patch](symbol-and-lookahead.md).

This patch uses [bounded maps](../alternative-lookahead/bounded-map.md) in the [five-change combination](parser-hot-path.md).
All five changes and their regression tests are in this patch.
The maps trade additional lookups for a smaller table on sparse token IDs.

The package passed 798 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

A separate test defined a rule named `CST_NODE` and assigned input. The parser replaced that rule with `undefined` before the call.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,875.70 |        22,942.12 | +10.00% |  +9.60% to +11.31% |  6/6 |
| CSS     |         6,239.49 |         6,671.55 |  +7.18% |   +6.48% to +7.57% |  6/6 |
| ECMA5   |           952.38 |         1,272.51 | +33.91% | +32.99% to +34.95% |  6/6 |

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |         6,062.32 |         6,276.60 |  +3.20% |   +2.11% to +4.54% |  6/6 |
| CSS     |         2,589.02 |         2,703.29 |  +4.13% |   +2.18% to +6.01% |  6/6 |
| ECMA5   |           472.87 |           546.85 | +15.55% | +11.03% to +16.74% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `841e28ead697b8ea15c628aeff3eaf6bbad589b36fa095c5205a87cac673be85`.

**parse, 6 rounds, recovery off** (21:03:46 UTC, 41.4 s)

| Round | First build |    JSON |    CSS |   ECMA5 |
| ----: | ----------- | ------: | -----: | ------: |
|     1 | Reference   | +10.19% | +7.24% | +33.51% |
|     2 | Candidate   |  +9.41% | +6.73% | +33.05% |
|     3 | Reference   |  +9.81% | +7.41% | +32.94% |
|     4 | Candidate   | +10.29% | +6.24% | +35.45% |
|     5 | Reference   | +12.33% | +7.73% | +34.31% |
|     6 | Candidate   |  +9.79% | +7.12% | +34.44% |

**cst, 6 rounds, recovery off** (21:04:27 UTC, 42.0 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | +3.12% | +4.46% |  +8.32% |
|     2 | Candidate   | +3.28% | +5.63% | +15.51% |
|     3 | Reference   | +4.59% | +6.40% | +16.98% |
|     4 | Candidate   | +4.48% | +3.55% | +13.75% |
|     5 | Reference   | +2.75% | +3.81% | +15.59% |
|     6 | Candidate   | +1.47% | +0.81% | +16.51% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/parser-hot-path-map.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
