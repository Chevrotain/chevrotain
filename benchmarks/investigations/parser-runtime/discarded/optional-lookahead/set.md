# Use a Set for optional lookahead

[Patch](set.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Reject this version. CSS and ECMA5 lost all six rounds. The small JSON gain does not compensate for those losses.

The patch uses `Set.has` in place of a sparse boolean array for a choice of several token IDs. Each set contains only valid IDs.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |      95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | ----------------: | ---: |
| JSON    |        20,933.66 |        21,037.12 |  +0.80% |  +0.36% to +1.02% |  6/6 |
| CSS     |         6,250.73 |         5,608.14 | −10.18% | −11.09% to −8.18% |  0/6 |
| ECMA5   |           954.64 |           882.10 |  −8.12% |  −9.77% to −6.62% |  0/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `a9a19c15664d49e44dae538ef99ab6db911faa0bc210869969499c1f4306f14d`.

**parse, 6 rounds, recovery off** (20:56:23 UTC, 41.4 s)

| Round | First build |   JSON |     CSS |   ECMA5 |
| ----: | ----------- | -----: | ------: | ------: |
|     1 | Reference   | +0.90% |  −6.64% |  −5.48% |
|     2 | Candidate   | +0.85% |  −9.71% |  −8.42% |
|     3 | Reference   | +1.13% | −10.70% |  −7.76% |
|     4 | Candidate   | +0.25% | −10.32% |  −7.82% |
|     5 | Reference   | +0.47% | −11.48% |  −8.55% |
|     6 | Candidate   | +0.76% | −10.04% | −10.98% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/optional-lookahead/set.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
