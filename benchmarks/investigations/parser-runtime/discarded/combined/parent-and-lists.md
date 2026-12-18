# Combine the parent node and child list changes

[Patch](parent-and-lists.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Reject this version despite the 18 wins. Reset overwrites a rule named `CST_NODE`. Use the [symbol variant](../cst-children/symbol.md).

This patch keeps the [parent node](../../for-human-eval/cst-children/parent.md) in the rule wrapper.
It also [reads each child list once](../../for-human-eval/cst-children/reuse-list.md) per append.
These changes affect different parts of CST construction.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

A separate test defined a rule named `CST_NODE` and assigned input. The parser replaced that rule with `undefined` before the call.

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ----------------: | ---: |
| JSON    |         5,994.89 |         6,563.47 | +9.55% | +7.93% to +12.84% |  6/6 |
| CSS     |         2,600.06 |         2,730.72 | +5.59% |  +3.08% to +6.51% |  6/6 |
| ECMA5   |           471.08 |           486.25 | +3.37% |  +2.58% to +4.80% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `4ad7f5a8dd351eaf5a3218b446bda944b31a60719ac0c63f8e831f1306e1c526`.

**cst, 6 rounds, recovery off** (20:57:55 UTC, 42.0 s)

| Round | First build |    JSON |    CSS |  ECMA5 |
| ----: | ----------- | ------: | -----: | -----: |
|     1 | Reference   |  +7.97% | +3.10% | +3.17% |
|     2 | Candidate   |  +7.88% | +5.28% | +3.57% |
|     3 | Reference   | +10.46% | +6.20% | +2.72% |
|     4 | Candidate   | +10.53% | +3.06% | +5.45% |
|     5 | Reference   | +15.14% | +6.82% | +2.44% |
|     6 | Candidate   |  +8.63% | +5.90% | +4.14% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/parent-and-lists.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
