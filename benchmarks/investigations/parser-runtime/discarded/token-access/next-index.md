# Store the next token index

[Patch](next-index.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the current token index. The candidate median fell in all 12 comparisons.

`LA_FAST(1)` normally adds one to the current position. This patch stores the next position under a symbol instead.
For a constant distance of one, the offset becomes zero.
Accessors preserve the value of `currIdx` for actions that read it. The property moves from the instance to its prototype.

The new profile counted 82,867 calls to `LA_FAST` per ECMA5 document. A simpler offset for one case did not improve throughput.
Twenty extra cases covered `SKIP_TOKEN`, initial lookahead and position restoration after backtracking.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        21,136.13 |        20,677.40 | −2.26% | −2.95% to −0.29% |  1/6 |
| screen | parse    | off      |     6 | CSS     |         6,282.17 |         6,188.27 | −1.31% | −1.78% to +0.59% |  1/6 |
| screen | parse    | off      |     6 | ECMA5   |           960.79 |           945.49 | −1.70% | −2.83% to −0.68% |  0/6 |
| screen | parse    | on       |     6 | JSON    |        20,768.65 |        20,323.03 | −2.17% | −2.47% to −1.53% |  0/6 |
| screen | parse    | on       |     6 | CSS     |         5,927.12 |         5,772.17 | −2.74% | −4.67% to −1.78% |  0/6 |
| screen | parse    | on       |     6 | ECMA5   |           912.19 |           897.28 | −1.50% | −2.04% to −1.29% |  0/6 |
| screen | cst      | off      |     6 | JSON    |         6,053.61 |         5,994.47 | −1.06% | −2.24% to −0.10% |  0/6 |
| screen | cst      | off      |     6 | CSS     |         2,585.47 |         2,561.55 | −0.66% | −1.58% to −0.19% |  0/6 |
| screen | cst      | off      |     6 | ECMA5   |           470.36 |           462.64 | −1.41% | −2.82% to −0.78% |  0/6 |
| screen | cst      | on       |     6 | JSON    |         6,002.61 |         5,928.38 | −0.96% | −2.20% to −0.13% |  1/6 |
| screen | cst      | on       |     6 | CSS     |         2,551.86 |         2,547.64 | −0.43% | −0.71% to +1.33% |  2/6 |
| screen | cst      | on       |     6 | ECMA5   |           465.80 |           456.20 | −2.14% | −2.92% to −0.52% |  1/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `17d393897c4646eb39f7d22572a1e5b8fe89b947cae6cb24fd2850643bf73fdb`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:25:49 UTC, 41.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −2.76% | −1.91% | −1.62% |
|     2 | −1.38% | −1.20% | −3.83% |
|     3 | −2.08% | −0.36% | −1.12% |
|     4 | −2.43% | −1.65% | −0.24% |
|     5 | −3.13% | −1.42% | −1.78% |
|     6 | +0.80% | +1.54% | −1.83% |

**screen, parse, recovery on** (02:26:31 UTC, 41.8 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −2.38% | −1.27% | −1.49% |
|     2 | −1.74% | −3.09% | −1.50% |
|     3 | −1.96% | −6.01% | −1.10% |
|     4 | −2.38% | −2.29% | −1.48% |
|     5 | −1.33% | −3.33% | −2.00% |
|     6 | −2.56% | −2.38% | −2.08% |

**screen, cst, recovery off** (02:27:12 UTC, 42.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.06% | −1.62% | −1.31% |
|     2 | −2.35% | −0.14% | −1.03% |
|     3 | −0.14% | −0.76% | −2.68% |
|     4 | −0.88% | −1.53% | −1.51% |
|     5 | −1.24% | −0.57% | −2.96% |
|     6 | −2.14% | −0.25% | −0.53% |

**screen, cst, recovery on** (02:27:55 UTC, 42.2 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.11% | −0.53% | −1.79% |
|     2 | −0.59% | +2.62% | −1.46% |
|     3 | −1.70% | −0.34% | −2.51% |
|     4 | −2.69% | +0.04% | +0.41% |
|     5 | −0.36% | −0.52% | −3.33% |
|     6 | −1.32% | −0.88% | −2.49% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/token-access/next-index.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
