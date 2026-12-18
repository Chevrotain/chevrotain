# Save the caller and invoke the nested action directly

[Patch](action-and-caller.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** This combination won all six rounds on each input. The separate comparisons do not isolate the extra benefit of the local variable.

The [direct action](../../for-human-eval/rule-arguments/inline-action.md) keeps stack updates in the subrule.
This variant saves the [caller ID](../../for-human-eval/rule-state/caller.md) in that path and in both rule wrappers.

The package passed 795 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        20,919.65 |        23,310.94 | +11.32% | +10.82% to +13.08% |  6/6 |
| CSS     |         6,073.48 |         6,578.08 |  +8.15% |   +7.63% to +9.27% |  6/6 |
| ECMA5   |           951.45 |         1,035.19 |  +8.66% |   +8.29% to +9.34% |  6/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `58d09892d9dfc7f2db6387f86aa77946ba6c31fa73d63e281582f4714f4d8308`.

**parse, 6 rounds, recovery off** (20:59:01 UTC, 41.4 s)

| Round | First build |    JSON |    CSS |  ECMA5 |
| ----: | ----------- | ------: | -----: | -----: |
|     1 | Reference   | +10.53% | +7.77% | +8.29% |
|     2 | Candidate   | +11.22% | +8.25% | +9.18% |
|     3 | Reference   | +11.41% | +8.06% | +8.49% |
|     4 | Candidate   | +12.16% | +9.99% | +8.83% |
|     5 | Reference   | +14.00% | +8.55% | +8.29% |
|     6 | Candidate   | +11.11% | +7.48% | +9.51% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/action-and-caller.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
