# Separate the MANY loop for a plain action

[Patch](many-loop.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Avoid the extra loop. Only the small CSS gain had an interval above zero. The other two inputs showed no clear gain.

The extra loop handles a function argument with recovery off. It keeps the progress test and the order of lookahead calls.
The original loop handles gates and recovery.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,756.71 |        20,815.62 | +0.31% | −1.05% to +0.75% |  4/6 |
| CSS     |         6,183.68 |         6,213.49 | +0.56% | +0.02% to +1.85% |  5/6 |
| ECMA5   |           948.58 |           948.69 | −0.03% | −0.75% to +0.32% |  3/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `af727869f7758bae871a1df6b626667c35e1ee8a690e326ce2d2d6e4c813fe20`.

**parse, 6 rounds, recovery off** (20:47:55 UTC, 41.5 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | −1.24% | +0.37% | +0.14% |
|     2 | Candidate   | +0.77% | +1.59% | −0.23% |
|     3 | Reference   | −0.86% | +2.11% | +0.09% |
|     4 | Candidate   | +0.15% | −0.09% | −1.27% |
|     5 | Reference   | +0.47% | +0.12% | +0.51% |
|     6 | Candidate   | +0.73% | +0.76% | −0.16% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/repetition-recovery/many-loop.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
