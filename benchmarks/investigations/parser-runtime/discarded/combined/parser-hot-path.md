# Combine rule, lookahead, gate, and CST changes

[Patch](parser-hot-path.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Reject this version. Reset overwrites a rule named `CST_NODE` in both parser types. Use the [corrected patch](symbol-and-lookahead.md).

This first combination includes the following five changes and regression tests:

1. [Invoke nested actions directly](../../for-human-eval/rule-arguments/inline-action.md) without options, recovery, or CST output.
2. [Precompute two-token choices](../alternative-lookahead/bounded-table.md) up to a limit of 512 entries.
3. [Evaluate an OPTION gate directly](../../for-human-eval/option-gate/early-return.md).
4. [Keep the parent CST node in the rule wrapper](../../for-human-eval/cst-children/parent.md).
5. [Read a CST child list once](../../for-human-eval/cst-children/reuse-list.md) per append.

The patch retains the protected `currCSTNode` getter. It removes the internal `CST_STACK` array.

The package passed 798 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

A separate test defined a rule named `CST_NODE` and assigned input. The parser replaced that rule with `undefined` before the call.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,908.32 |        22,901.80 |  +9.54% |   +7.31% to +9.86% |  6/6 |
| CSS     |         6,239.19 |         6,716.03 |  +7.72% |   +6.02% to +9.46% |  6/6 |
| ECMA5   |           954.41 |         1,313.41 | +37.53% | +36.99% to +38.62% |  6/6 |

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |         6,045.54 |         6,250.62 |  +3.55% |   +2.61% to +4.32% |  6/6 |
| CSS     |         2,604.08 |         2,707.55 |  +4.07% |   +2.24% to +4.50% |  6/6 |
| ECMA5   |           472.08 |           557.32 | +17.59% | +16.51% to +19.08% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `9a42f1480f7def2eda63193588761d0680c97df13cd0d040e5ce09f0d133059d`.

**parse, 6 rounds, recovery off** (21:01:32 UTC, 41.5 s)

| Round | First build |    JSON |     CSS |   ECMA5 |
| ----: | ----------- | ------: | ------: | ------: |
|     1 | Reference   |  +8.69% |  +8.56% | +37.42% |
|     2 | Candidate   | +10.11% | +10.35% | +37.13% |
|     3 | Reference   |  +9.52% |  +4.56% | +37.65% |
|     4 | Candidate   |  +9.56% |  +7.59% | +37.98% |
|     5 | Reference   |  +5.93% |  +7.85% | +36.85% |
|     6 | Candidate   |  +9.60% |  +7.48% | +39.27% |

**cst, 6 rounds, recovery off** (21:02:13 UTC, 42.0 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | +4.55% | +4.71% | +15.98% |
|     2 | Candidate   | +3.08% | +4.26% | +17.51% |
|     3 | Reference   | +3.93% | +3.87% | +17.67% |
|     4 | Candidate   | +3.18% | +4.29% | +19.55% |
|     5 | Reference   | +4.10% | +3.60% | +17.05% |
|     6 | Candidate   | +2.13% | +0.88% | +18.60% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/parser-hot-path.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
