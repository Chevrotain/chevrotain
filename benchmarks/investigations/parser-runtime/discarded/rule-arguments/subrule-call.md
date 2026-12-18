# Call a subrule directly without arguments

[Patch](subrule-call.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep `apply`. CSS lost all six rounds. The other two intervals include zero.

The patch uses `coreRule.call(this)` for an absent `ARGS` value. An explicit array still goes through `apply`, even for an empty array.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        21,014.93 |        21,080.25 | +0.23% | −0.33% to +0.49% |  4/6 |
| CSS     |         6,289.04 |         6,206.79 | −1.31% | −1.85% to −0.63% |  0/6 |
| ECMA5   |           960.29 |           966.49 | +0.55% | −0.27% to +2.12% |  5/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `6c7554b4ef811882552e7e396ce84102beb477a5a87754c074d430716c1e487b`.

**parse, 6 rounds, recovery off** (20:39:00 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | −0.25% | −0.85% | +0.35% |
|     2 | Candidate   | +0.35% | −1.34% | +0.31% |
|     3 | Reference   | −0.40% | −1.82% | +1.29% |
|     4 | Candidate   | +0.27% | −1.87% | +0.74% |
|     5 | Reference   | +0.64% | −0.40% | +2.95% |
|     6 | Candidate   | +0.18% | −1.27% | −0.84% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-arguments/subrule-call.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
