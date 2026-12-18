# Pass the argument array through the rule wrapper

[Patch](forward-array.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the current internal signature. All three intervals include zero. The fixtures exercise the case without explicit subrule arguments.

The patch passes the array as one argument to `coreRule`. This removes an array expansion and a rest parameter.
The patch updates the root rule, subrules, and backtracking. A new test covers nested values and an explicit `undefined`.

The package passed 795 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,697.89 |        20,691.45 | −0.17% | −0.77% to +0.21% |  3/6 |
| CSS     |         6,168.88 |         6,135.43 | −0.99% | −1.37% to +0.69% |  2/6 |
| ECMA5   |           941.32 |           946.51 | +0.09% | −0.60% to +0.79% |  4/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `40e990f50e9e6c10ecee023c5b799ad3ac6477fb6c4dcc1a860b78f601eeeb86`.

**parse, 6 rounds, recovery off** (20:43:14 UTC, 41.7 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +0.24% | −1.20% | +0.06% |
|     2 | Candidate   | +0.01% | +0.90% | +0.27% |
|     3 | Reference   | −0.50% | −0.94% | −0.55% |
|     4 | Candidate   | +0.18% | +0.48% | +0.12% |
|     5 | Reference   | −0.35% | −1.05% | +1.30% |
|     6 | Candidate   | −1.04% | −1.53% | −0.66% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-arguments/forward-array.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
