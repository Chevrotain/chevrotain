# Define each new rule with an explicit descriptor

[Patch](rule-descriptor.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Discard the extra definition path. JSON parsing lost 3.10% with recovery off and 2.67% with recovery on.

The [early property experiment](early-properties.md) called `toFastProperties` before rule registration.
This patch keeps the original call schedule. It uses `Object.defineProperty` for each new rule name.
Assignment still handles existing names and inherited setters. New properties stay enumerable, writable and configurable.

V8 reported fast properties before each of the five JSON `RULE` calls.
After 100 parses, both candidates showed the same [field counts](../../../README.md#parser-properties).
CSS and ECMA5 gained in parse mode. The JSON loss repeated across both changes.
The [construction test](../../../README.md#parser-construction) showed no reduction in the median cost of a warm call.

The [registration and property cases](../../../README.md#parser-properties), 12 wide CST cases and four [rule name cases](../../../parser-runtime/discarded/cst-stack/truncate.md#rule-name-conflict) passed.
The [192 occurrence cases](../../../README.md#occurrence-indexes), [234 recovery comparisons](../../../README.md#recovery-comparisons) and [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        21,183.39 |        20,472.43 | −3.10% |  −4.55% to −2.58% |  0/6 |
| screen | parse    | off      |     6 | CSS     |         6,308.97 |         6,355.70 | +0.72% |  +0.60% to +0.92% |  6/6 |
| screen | parse    | off      |     6 | ECMA5   |           962.71 |           972.46 | +1.02% |  +0.34% to +1.98% |  5/6 |
| screen | parse    | on       |     6 | JSON    |        20,879.31 |        20,290.51 | −2.67% |  −3.86% to −2.28% |  0/6 |
| screen | parse    | on       |     6 | CSS     |         5,932.56 |         5,973.59 | +0.84% |  +0.39% to +1.28% |  6/6 |
| screen | parse    | on       |     6 | ECMA5   |           916.99 |           928.15 | +1.59% |  +0.69% to +5.36% |  6/6 |
| screen | cst      | off      |     6 | JSON    |         6,056.13 |         6,147.80 | +0.76% |  −0.59% to +2.07% |  5/6 |
| screen | cst      | off      |     6 | CSS     |         2,608.24 |         2,624.33 | +0.52% |  +0.04% to +6.54% |  5/6 |
| screen | cst      | off      |     6 | ECMA5   |           472.26 |           477.36 | +1.31% |  −0.72% to +3.58% |  4/6 |
| screen | cst      | on       |     6 | JSON    |         6,045.42 |         6,101.72 | +0.99% |  −0.48% to +1.34% |  4/6 |
| screen | cst      | on       |     6 | CSS     |         2,560.13 |         2,594.10 | +1.52% |  +0.88% to +1.74% |  6/6 |
| screen | cst      | on       |     6 | ECMA5   |           465.39 |           468.37 | +1.07% | −0.51% to +32.52% |  4/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `9ef14221d2bfd12cee55f41e0cb695a11c28fa6e70ea97550f714df4c004233f`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (06:49:39 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −4.53% | +0.95% | −0.33% |
|     2 | −4.56% | +0.68% | +2.19% |
|     3 | −3.12% | +0.63% | +1.03% |
|     4 | −2.68% | +0.77% | +1.78% |
|     5 | −2.48% | +0.57% | +1.02% |
|     6 | −3.08% | +0.90% | +1.00% |

**screen, parse, recovery on** (06:50:20 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −2.71% | +0.01% | +7.65% |
|     2 | −2.20% | +0.85% | +1.65% |
|     3 | −4.20% | +1.63% | +1.52% |
|     4 | −2.36% | +0.82% | +3.06% |
|     5 | −2.63% | +0.78% | +0.98% |
|     6 | −3.52% | +0.93% | +0.40% |

**screen, cst, recovery off** (06:51:02 UTC, 42.1 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +3.01% |  +0.32% | +4.01% |
|     2 | +0.70% |  +1.14% | +1.59% |
|     3 | +0.39% |  −0.24% | −0.80% |
|     4 | +0.83% | +11.94% | +3.14% |
|     5 | −1.57% |  +0.65% | +1.03% |
|     6 | +1.13% |  +0.39% | −0.63% |

**screen, cst, recovery on** (06:51:44 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +1.53% | +1.67% |  −0.51% |
|     2 | +1.14% | +1.80% |  +1.66% |
|     3 | +0.84% | +1.06% |  +1.37% |
|     4 | −0.84% | +1.40% |  +0.77% |
|     5 | −0.13% | +0.69% | +63.38% |
|     6 | +1.16% | +1.64% |  −0.52% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-init/discarded/parser-layout/rule-descriptor.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
