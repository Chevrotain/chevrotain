# Reserve a location field on each tracked CST node

[Patch](reserve-slot.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Keep the current layout for throughput. Trees used 6.65–8.21% less heap, but JSON lost up to 6.08% in the repeats.

The [child dictionary experiment](../cst-children/null-literal.md) changed the `children` object.
This patch changes the outer node. It reserves a field for `location` with `onlyOffset` or `full`.
The existing method then assigns the location. With `none`, the node still has only `name` and `children`.
The patch adds a test of the field names in both cases.

### Storage

V8 put `location` in a separate array with three slots on the reference.
The candidate used one extra slot inside the node. The object size rose from 40 to 48 bytes and the extra array disappeared.
With `none`, both builds used 40 bytes and no extra array.
The probe used `%DebugPrint` after 200 parses of `[1]` with recovery off.

The [heap test](../../../README.md#retained-trees) gives KiB per tree with recovery off.

| Tracking     | Grammar | Reference | Candidate | Change |
| ------------ | ------- | --------: | --------: | -----: |
| `onlyOffset` | JSON    |    705.21 |    654.77 | −7.15% |
| `onlyOffset` | CSS     |  1,635.44 |  1,505.63 | −7.94% |
| `onlyOffset` | ECMA5   |  7,733.01 |  7,097.82 | −8.21% |
| `full`       | JSON    |    755.27 |    705.02 | −6.65% |
| `full`       | CSS     |  1,763.43 |  1,635.48 | −7.26% |
| `full`       | ECMA5   |  8,366.07 |  7,736.25 | −7.53% |

### Throughput

With full locations and recovery off, CSS gained 1.43% and ECMA5 gained 1.91% over 24 pairs.
JSON lost 2.24% in this mode. It also lost 1.92% with the default location mode.
With recovery on, JSON lost 6.08% with offsets and CSS lost 3.21% with full locations.

ECMA5 with full locations and recovery on showed [large variations](../../../README.md#cst-locations).
The candidate won all 24 repeat pairs and all 16 longer pairs. The longer runs used a 900 ms warmup and nine 200 ms batches.
The medians of +42.73% and +23.52% depend on how often the reference ran slowly.
In 25 of these 40 pairs, the reference processed fewer than 350 documents per second.
All 40 candidate processes exceeded 400 documents per second.
In the other 15 pairs, the changes ranged from +0.51% to +3.82%. The tables retain every pair.

A separate trace used `--trace-gc --trace-deopt` on ten processes per build.
Four reference workers recorded 11–14 `Mark-Compact` events and processed 241–287 documents per second.
The other six recorded one event each and processed 399–408 documents per second.
All ten candidate workers recorded one or two events and processed 408–415 documents per second.
The heap savings merit further study for large trees. The smaller inputs show a cost even without location tracking.

The [768 location comparisons](../../../README.md#location-comparisons), [126 reuse cases](../../../README.md#cst-reuse) and 12 wide CST cases passed.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [387 resynchronization cases](../../../README.md#resynchronization), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../repetition-recovery/matched-separator.md) matched the reference.
An override of the private `setInitialNodeLocation` method can see the new field before assignment.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run               | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ----------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| onlyOffset-screen | cst      | off      |     6 | JSON    |         5,786.44 |         5,650.06 |  −1.81% |   −3.20% to −1.38% |   0/6 |
| onlyOffset-screen | cst      | off      |     6 | CSS     |         2,416.84 |         2,408.30 |  +0.03% |   −3.27% to +0.31% |   3/6 |
| onlyOffset-screen | cst      | off      |     6 | ECMA5   |           425.52 |           431.58 |  +1.74% |  −1.49% to +44.03% |   4/6 |
| onlyOffset-screen | cst      | on       |     6 | JSON    |         5,137.12 |         4,794.17 |  −7.50% |   −7.95% to −6.39% |   0/6 |
| onlyOffset-screen | cst      | on       |     6 | CSS     |         2,287.75 |         2,191.02 |  −3.93% |   −5.09% to −2.30% |   0/6 |
| onlyOffset-screen | cst      | on       |     6 | ECMA5   |           426.63 |           426.56 |  +0.11% |   −1.57% to +0.35% |   4/6 |
| full-screen       | cst      | off      |     6 | JSON    |         5,707.37 |         5,581.25 |  −1.79% |   −4.84% to −0.83% |   0/6 |
| full-screen       | cst      | off      |     6 | CSS     |         2,282.26 |         2,319.57 |  +1.35% |   +0.98% to +3.94% |   6/6 |
| full-screen       | cst      | off      |     6 | ECMA5   |           410.24 |           420.31 |  +2.36% |   +1.63% to +3.01% |   6/6 |
| full-screen       | cst      | on       |     6 | JSON    |         4,965.26 |         4,868.67 |  −1.78% |   −3.34% to −0.92% |   0/6 |
| full-screen       | cst      | on       |     6 | CSS     |         2,176.11 |         2,122.44 |  −2.58% |   −3.68% to −2.09% |   0/6 |
| full-screen       | cst      | on       |     6 | ECMA5   |           406.81 |           416.02 |  +2.41% |  +1.46% to +63.48% |   6/6 |
| screen            | cst      | off      |     6 | JSON    |         6,087.25 |         5,966.04 |  −1.66% |   −3.09% to −0.71% |   0/6 |
| screen            | cst      | off      |     6 | CSS     |         2,608.17 |         2,604.61 |  +0.07% |   −1.07% to +2.28% |   3/6 |
| screen            | cst      | off      |     6 | ECMA5   |           476.86 |           473.76 |  −0.49% |   −1.77% to +0.30% |   2/6 |
| screen            | cst      | on       |     6 | JSON    |         6,025.35 |         6,022.81 |  −0.37% |   −1.16% to +1.12% |   2/6 |
| screen            | cst      | on       |     6 | CSS     |         2,562.22 |         2,578.59 |  +0.84% |   +0.12% to +1.58% |   6/6 |
| screen            | cst      | on       |     6 | ECMA5   |           466.17 |           467.72 |  +0.76% |  +0.27% to +23.52% |   6/6 |
| full-repeat       | cst      | off      |    24 | JSON    |         5,706.25 |         5,601.99 |  −2.24% |   −2.57% to −1.75% |  1/24 |
| full-repeat       | cst      | off      |    24 | CSS     |         2,285.47 |         2,314.96 |  +1.43% |   +0.92% to +1.89% | 21/24 |
| full-repeat       | cst      | off      |    24 | ECMA5   |           409.31 |           417.23 |  +1.91% |   +1.74% to +2.23% | 23/24 |
| onlyOffset-repeat | cst      | on       |    24 | JSON    |         5,091.81 |         4,813.62 |  −6.08% |   −6.80% to −4.98% |  0/24 |
| full-repeat       | cst      | on       |    24 | ECMA5   |           288.67 |           413.67 | +42.73% | +22.99% to +45.73% | 24/24 |
| full-long         | cst      | on       |    16 | ECMA5   |           336.46 |           416.61 | +23.52% |  +2.50% to +47.66% | 16/16 |
| repeat            | cst      | off      |    24 | JSON    |         6,017.30 |         5,918.97 |  −1.92% |   −2.21% to −1.49% |  2/24 |
| full-repeat       | cst      | on       |    24 | CSS     |         2,173.62 |         2,107.24 |  −3.21% |   −3.64% to −2.40% |  2/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `cac98da097a1ec2a459773a6b14e320a9ca9aa768cfbdd33a6431104219e93ae`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**onlyOffset-screen, cst, recovery off** (08:07:28 UTC, 42.3 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −1.58% | −0.59% |  −0.87% |
|     2 | −2.73% | +0.10% |  −2.11% |
|     3 | −1.93% | −5.96% | +43.33% |
|     4 | −3.67% | −0.04% |  +2.81% |
|     5 | −1.70% | +0.34% |  +0.66% |
|     6 | −1.18% | +0.29% | +44.73% |

**onlyOffset-screen, cst, recovery on** (08:08:10 UTC, 42.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −8.22% | −4.54% | +0.23% |
|     2 | −6.41% | −1.54% | −0.93% |
|     3 | −6.38% | −5.64% | +0.13% |
|     4 | −7.69% | −3.07% | +0.10% |
|     5 | −7.62% | −3.42% | −2.22% |
|     6 | −7.38% | −4.44% | +0.46% |

**full-screen, cst, recovery off** (08:08:53 UTC, 42.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −2.29% | +4.09% | +2.04% |
|     2 | −1.27% | +1.46% | +3.13% |
|     3 | −1.29% | +1.24% | +2.28% |
|     4 | −2.53% | +0.83% | +2.90% |
|     5 | −0.40% | +1.13% | +2.45% |
|     6 | −7.15% | +3.79% | +1.21% |

**full-screen, cst, recovery on** (08:09:35 UTC, 42.5 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −1.26% | −2.61% |  +2.34% |
|     2 | −1.11% | −4.17% |  +2.48% |
|     3 | −0.73% | −2.55% |  +2.22% |
|     4 | −2.30% | −3.19% | +82.05% |
|     5 | −3.79% | −1.91% |  +0.69% |
|     6 | −2.89% | −2.28% | +44.91% |

**screen, cst, recovery off** (08:10:18 UTC, 42.1 s)

| Round |   JSON |    CSS |    ECMA5 |
| ----: | -----: | -----: | -------: |
|     1 | −4.03% | −0.49% |   −1.33% |
|     2 | −0.92% | +2.59% |   +0.11% |
|     3 | −0.50% | −0.80% |   +0.48% |
|     4 | −2.14% | +0.63% | −0.0019% |
|     5 | −1.36% | +1.97% |   −2.22% |
|     6 | −1.96% | −1.34% |   −0.97% |

**screen, cst, recovery on** (08:11:00 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.05% | +0.11% | +45.49% |
|     2 | +1.28% | +0.91% |  +0.26% |
|     3 | +0.96% | +0.77% |  +0.28% |
|     4 | −0.69% | +1.91% |  +1.11% |
|     5 | −1.21% | +1.26% |  +0.41% |
|     6 | −1.11% | +0.14% |  +1.55% |

**full-repeat, cst, recovery off** (08:12:58 UTC, 167.3 s)

| Round |   JSON |     CSS |   ECMA5 |
| ----: | -----: | ------: | ------: |
|     1 | −0.19% |  +0.59% | −34.60% |
|     2 | −2.91% |  +2.23% |  +2.59% |
|     3 | −0.58% |  −1.42% |  +1.93% |
|     4 | −3.50% |  +0.87% |  +2.77% |
|     5 | −1.66% |  +1.52% |  +3.92% |
|     6 | −4.38% |  +3.33% |  +2.15% |
|     7 | −1.04% |  +1.53% |  +1.89% |
|     8 | −0.50% |  +1.41% |  +2.00% |
|     9 | −2.56% |  +2.11% |  +2.23% |
|    10 | −1.86% |  +2.55% |  +1.82% |
|    11 | +0.59% |  +0.92% |  +2.38% |
|    12 | −2.57% |  +1.01% |  +1.55% |
|    13 | −2.35% |  +1.44% |  +0.91% |
|    14 | −1.75% |  +0.88% |  +1.86% |
|    15 | −2.68% |  +2.33% |  +1.77% |
|    16 | −5.40% |  −0.88% | +40.02% |
|    17 | −1.28% |  +1.38% |  +1.47% |
|    18 | −2.33% |  +0.94% |  +0.41% |
|    19 | −2.14% |  +1.89% |  +1.07% |
|    20 | −3.20% | +46.63% | +42.52% |
|    21 | −1.85% |  +1.78% |  +1.62% |
|    22 | −2.90% |  −0.10% |  +1.98% |
|    23 | −2.40% |  +2.51% |  +1.89% |
|    24 | −1.90% |  +0.41% | +48.30% |

**onlyOffset-repeat, cst, recovery on** (08:15:45 UTC, 54.5 s)

| Round |   JSON |
| ----: | -----: |
|     1 | −0.01% |
|     2 | −6.69% |
|     3 | −5.04% |
|     4 | −4.98% |
|     5 | −0.53% |
|     6 | −8.49% |
|     7 | −5.82% |
|     8 | −7.34% |
|     9 | −6.88% |
|    10 | −4.27% |
|    11 | −7.80% |
|    12 | −3.20% |
|    13 | −2.63% |
|    14 | −7.29% |
|    15 | −5.85% |
|    16 | −6.65% |
|    17 | −6.81% |
|    18 | −3.56% |
|    19 | −6.31% |
|    20 | −2.20% |
|    21 | −5.20% |
|    22 | −7.35% |
|    23 | −6.80% |
|    24 | −6.34% |

**full-repeat, cst, recovery on** (08:16:40 UTC, 113.4 s)

| Round |   ECMA5 |    CSS |
| ----: | ------: | -----: |
|     1 | +45.66% | −3.40% |
|     2 | +52.13% | −4.91% |
|     3 | +42.38% | −3.88% |
|     4 | +43.08% | −3.69% |
|     5 |  +0.51% | +1.28% |
|     6 | +39.20% | −4.46% |
|     7 |  +2.25% | −4.38% |
|     8 | +51.99% | −3.19% |
|     9 | +76.82% | −2.20% |
|    10 |  +1.69% | −1.58% |
|    11 | +57.58% | −1.54% |
|    12 | +44.04% | −2.40% |
|    13 | +46.30% | −2.96% |
|    14 | +42.29% | −2.32% |
|    15 | +42.21% | −2.63% |
|    16 |  +1.94% | −3.64% |
|    17 | +68.19% | −5.47% |
|    18 | +46.17% | +1.46% |
|    19 | +45.73% | −4.09% |
|    20 |  +1.40% | −2.36% |
|    21 |  +1.21% | −3.60% |
|    22 | +41.83% | −3.51% |
|    23 | +45.02% | −3.24% |
|    24 |  +3.77% | −3.15% |

**full-long, cst, recovery on** (08:20:25 UTC, 92.5 s)

| Round |   ECMA5 |
| ----: | ------: |
|     1 | +72.01% |
|     2 |  +2.50% |
|     3 |  +2.27% |
|     4 |  +2.60% |
|     5 | +47.66% |
|     6 |  +2.26% |
|     7 |  +1.28% |
|     8 | +72.39% |
|     9 |  +2.65% |
|    10 | +52.24% |
|    11 | +45.32% |
|    12 | +44.04% |
|    13 |  +1.04% |
|    14 |  +3.82% |
|    15 | +43.22% |
|    16 | +82.01% |

**repeat, cst, recovery off** (08:21:57 UTC, 54.4 s)

| Round |   JSON |
| ----: | -----: |
|     1 | −4.91% |
|     2 | −2.15% |
|     3 | +0.99% |
|     4 | −2.21% |
|     5 | −4.85% |
|     6 | +0.42% |
|     7 | −0.35% |
|     8 | −2.28% |
|     9 | −1.86% |
|    10 | −3.98% |
|    11 | −1.80% |
|    12 | −1.47% |
|    13 | −2.10% |
|    14 | −1.54% |
|    15 | −0.44% |
|    16 | −2.74% |
|    17 | −0.17% |
|    18 | −1.74% |
|    19 | −2.55% |
|    20 | −0.36% |
|    21 | −1.97% |
|    22 | −2.42% |
|    23 | −2.06% |
|    24 | −1.49% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-locations/reserve-slot.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/cst-locations.diff
cd benchmarks/nodejs-parser
LOCATION=onlyOffset bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=onlyOffset bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=onlyOffset bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar ecma5 --rounds 16 --warmup-ms 900 --batch-ms 200 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/cst-locations.diff
```
