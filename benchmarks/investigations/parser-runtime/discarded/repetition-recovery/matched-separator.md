# Consume each separator after one match

[Patch](matched-separator.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the original separator loop. CSS parsing lost 1.53% with recovery off. The other intervals included zero.

The [earlier recovery experiment](skip-arguments.md) delayed construction of recovery arguments.
This patch changes the loop itself. After a successful separator match, the loop advances the cursor and adds the token to the CST.
The existing recovery path still uses `CONSUME`.

The CSS fixture calls `MANY_SEP` 222 times. This patch reduced matcher calls per document from 3,794 to 3,458.
The JSON and ECMA5 fixtures make no calls to the separator methods. Only CSS ran in the timed comparison.

A separate test compared 32,856 parses with `master`. Each grammar used a separator category with a concrete member.
The test used all token vectors through length five over four types and four longer vectors.
It covered both separator methods, both parser types, both recovery modes and all three location modes.
The results, error details and token positions matched. The test also examined separator identity in the CST.
The new loop bypasses overrides of `CONSUME` for separators. That change needs a compatibility review.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| screen | parse    | off      |     6 | CSS     |         6,289.01 |         6,195.92 | −1.53% | −1.62% to −0.32% |  1/6 |
| screen | parse    | on       |     6 | CSS     |         5,919.28 |         5,934.84 | +0.38% | −1.80% to +1.18% |  3/6 |
| screen | cst      | off      |     6 | CSS     |         2,600.97 |         2,632.34 | +1.21% | −5.49% to +2.23% |  4/6 |
| screen | cst      | on       |     6 | CSS     |         2,586.74 |         2,572.62 | −0.47% | −2.61% to +0.19% |  1/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `eae0c04e4d2365b0ecbc55c1362e3358c7ad583ed881fe513d88681969c50d5c`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:55:28 UTC, 13.8 s)

| Round |    CSS |
| ----: | -----: |
|     1 | −1.03% |
|     2 | −1.46% |
|     3 | −1.64% |
|     4 | −1.60% |
|     5 | −1.60% |
|     6 | +0.39% |

**screen, parse, recovery on** (02:55:41 UTC, 13.8 s)

| Round |    CSS |
| ----: | -----: |
|     1 | −0.43% |
|     2 | +0.86% |
|     3 | −3.16% |
|     4 | −0.10% |
|     5 | +1.07% |
|     6 | +1.29% |

**screen, cst, recovery off** (02:55:55 UTC, 13.9 s)

| Round |    CSS |
| ----: | -----: |
|     1 | −6.64% |
|     2 | +2.68% |
|     3 | +1.76% |
|     4 | +0.66% |
|     5 | −4.35% |
|     6 | +1.78% |

**screen, cst, recovery on** (02:56:09 UTC, 13.9 s)

| Round |    CSS |
| ----: | -----: |
|     1 | −2.51% |
|     2 | −2.70% |
|     3 | −0.21% |
|     4 | −0.40% |
|     5 | −0.55% |
|     6 | +0.59% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/repetition-recovery/matched-separator.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --grammar css --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar css --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --grammar css --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
