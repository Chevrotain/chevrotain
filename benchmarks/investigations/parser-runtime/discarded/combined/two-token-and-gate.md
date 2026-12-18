# Combine the two-token table and the OPTION change

[Patch](two-token-and-gate.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** The combination won every ECMA5 round. Prefer the [bounded variant](bounded-table-and-gate.md) to limit category expansion.

This patch combines the [two-token table](../alternative-lookahead/two-token-table.md) and the [direct gate](../../for-human-eval/option-gate/early-return.md).
It includes both source changes and the test for category order.
The ECMA5 input exercises both changes. The other two grammars have no multi-token choices or gates.

The package passed 795 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        21,031.16 |        21,122.47 |  −0.44% |   −4.56% to +1.73% |  2/6 |
| CSS     |         6,169.61 |         6,281.03 |  +1.12% |   −0.15% to +3.55% |  5/6 |
| ECMA5   |           944.99 |         1,221.11 | +29.18% | +27.55% to +31.34% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `9a96a42f3cc3a722206e5ed6439b4b1304cbd19107bc945e34479fd73a1b2d49`.

**parse, 6 rounds, recovery off** (20:45:37 UTC, 41.6 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −0.38% | +1.03% | +31.77% |
|     2 | Candidate   | +1.16% | −0.64% | +30.92% |
|     3 | Reference   | +2.29% | +1.21% | +27.73% |
|     4 | Candidate   | −0.51% | +0.34% | +30.34% |
|     5 | Reference   | −8.39% | +3.34% | +28.02% |
|     6 | Candidate   | −0.73% | +3.75% | +27.38% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/two-token-and-gate.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
