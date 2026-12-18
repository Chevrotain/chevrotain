# Skip recovery setup after repetition

[Patch](skip-arguments.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Keep the current code. CSS lost five rounds. JSON and ECMA5 had wide intervals. The extra branches gave no consistent gain.

With recovery off, the patch returns before it builds the argument arrays for repetition recovery. It also defers both separator functions until the recovery path.

The package passed 794 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,850.86 |        20,972.04 | +0.55% | −6.17% to +0.97% |  4/6 |
| CSS     |         6,280.64 |         6,240.89 | −0.68% | −3.15% to −0.18% |  1/6 |
| ECMA5   |           951.36 |           947.87 | −0.46% | −2.09% to +7.13% |  2/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `00334691da9b6401e122e4283e357658baf204817e16268632b89e97456cf0ed`.

**parse, 6 rounds, recovery off** (20:39:45 UTC, 41.7 s)

| Round | First build |    JSON |    CSS |   ECMA5 |
| ----: | ----------- | ------: | -----: | ------: |
|     1 | Reference   |  +0.65% | −0.38% |  −0.63% |
|     2 | Candidate   |  +0.96% | −0.47% |  −0.42% |
|     3 | Reference   | −11.69% | −2.17% |  −0.51% |
|     4 | Candidate   |  +0.46% | +0.03% |  +0.44% |
|     5 | Reference   |  +0.97% | −4.14% | +13.82% |
|     6 | Candidate   |  −0.64% | −0.89% |  −3.55% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/repetition-recovery/skip-arguments.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
