# Restore the caller and its depth from local variables

[Patch](caller-depth.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Prefer the direct subrule change for further tests. Only CSS showed a clear gain with this variant.

The [caller experiment](../../for-human-eval/rule-state/caller.md) saves the rule ID on entry. This patch also saves the depth.
The wrapper restores both values on return or on an exception. This removes the decrement at rule exit.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        21,014.19 |        21,071.18 | +0.16% | −0.45% to +1.21% |  3/6 |
| CSS     |         6,251.90 |         6,358.54 | +2.12% | +1.47% to +3.22% |  6/6 |
| ECMA5   |           958.97 |           960.10 | +0.58% | −0.51% to +0.91% |  4/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `fd737e16b0e87e75104ef6d88f44b69c97bd1da5e3d0baaba45125a4a9afff36`.

**parse, 6 rounds, recovery off** (20:55:37 UTC, 41.4 s)

| Round | First build |   JSON |    CSS |  ECMA5 |
| ----: | ----------- | -----: | -----: | -----: |
|     1 | Reference   | −0.51% | +2.01% | +0.67% |
|     2 | Candidate   | −0.30% | +2.25% | +0.62% |
|     3 | Reference   | +1.40% | +2.23% | +1.15% |
|     4 | Candidate   | −0.39% | +1.57% | −0.73% |
|     5 | Reference   | +1.01% | +1.37% | −0.28% |
|     6 | Candidate   | +0.62% | +4.18% | +0.55% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/rule-state/caller-depth.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
