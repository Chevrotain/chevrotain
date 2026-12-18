# Call the rule action directly for an empty argument list

[Patch](action-call.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the current wrapper. The small JSON change falls within the variation from the controls. CSS and ECMA5 show no clear gain.

The rule wrapper tests the length of the rest array. With zero arguments, it calls the grammar action through `call`. Other invocations retain `apply`.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,754.95 |        20,919.03 | +0.61% | +0.10% to +1.54% |  5/6 |
| CSS     |         6,191.73 |         6,198.18 | +0.36% | −1.29% to +0.89% |  4/6 |
| ECMA5   |           938.66 |           939.74 | −0.01% | −1.20% to +0.96% |  3/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `384e3aeeeadf3c95ed508b22ac45308668e641ce3a31b7eca925f6522c8302e1`.

**parse, 6 rounds, recovery off** (20:42:27 UTC, 41.6 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | +0.83% | +0.84% | −2.16% |
|     2 | Candidate   | −0.11% | −0.08% | −0.15% |
|     3 | Reference   | +0.31% | +0.52% | −0.24% |
|     4 | Candidate   | +2.25% | −2.49% | +0.14% |
|     5 | Reference   | +0.79% | +0.21% | +1.34% |
|     6 | Candidate   | +0.43% | +0.93% | +0.58% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-arguments/action-call.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
