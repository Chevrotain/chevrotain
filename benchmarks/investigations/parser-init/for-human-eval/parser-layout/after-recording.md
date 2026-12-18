# Prepare fast properties after grammar recording

[Patch](after-recording.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for construction. With a new parser per document, all 288 repeat pairs improved. Reuse showed no consistent gain.

The [early property experiment](../../discarded/parser-layout/early-properties.md) added a call before rule registration.
This patch moves the only `toFastProperties` call past grammar recording.
The recorder temporarily installs 89 DSL methods on the parser. It removes them before normal parsing.
The reference calls `toFastProperties` before these changes.
The candidate waits for a stable property set. Both builds had the same [property counts](../../../README.md#parser-properties) after 100 parses.

### Construction cost

In a separate run, a timer around `TRACE_INIT` measured 80 constructions per grammar and used the last 51 samples.
The median time to remove the temporary methods fell from 951 to 6 µs for JSON.
The same operation went from 1,211 to 6 µs for CSS and from 1,684 to 10 µs for ECMA5.
The [construction test](../../../README.md#parser-construction) also measured first calls and repeated factory calls without the extra timer.

The [fresh parser fixture](../../../README.md#new-parser-per-document) includes construction and parsing in each timed iteration.
The following changes apply only to this workload. Each cell represents 24 pairs.

| Scenario | Recovery |     JSON |     CSS |   ECMA5 |
| -------- | -------- | -------: | ------: | ------: |
| `parse`  | off      | +197.27% | +86.15% | +22.98% |
| `parse`  | on       | +195.45% | +77.52% | +22.00% |
| `cst`    | off      | +144.16% | +68.77% |  +4.57% |
| `cst`    | on       | +139.69% | +63.00% |  +4.69% |

All 12 identical-bundle intervals included zero in the six-pair controls for this workload.
Parser reuse still gave higher absolute throughput on every input.

### Parser reuse

All six parse intervals include zero in the repeats. The initial ECMA5 CST gains did not repeat.
CSS CST throughput fell 0.36% with recovery off and 0.31% with recovery on.
Both execution orders showed the CSS losses.
Another 24 pairs used a 900 ms warmup and nine 200 ms batches per process.
The CSS medians were +0.17% with recovery off and −0.31% with recovery on. Both intervals include zero.
The identical bundles gave −0.15% and −0.07%. The small loss with recovery on merits another test on other hosts.

### Compatibility

The initialization trace now shows `Grammar Recording` before `toFastProps`. The patch updates the trace test to expect this order.
If recording throws, the parser no longer reaches `toFastProperties`. Both builds still remove the recording methods.
Eight tests examined all 89 methods during recording and after success or an exception.
The tests used both parser types with recovery on and off. Four new parser instances per grammar and mode matched the original instance in 48 cases.
The [registration and property cases](../../../README.md#parser-properties), 12 wide CST cases and four [rule name cases](../../../parser-runtime/discarded/cst-stack/truncate.md#rule-name-conflict) passed.
The [192 occurrence cases](../../../README.md#occurrence-indexes), [234 recovery comparisons](../../../README.md#recovery-comparisons) and [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run          | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |   Change |         95% interval |  Wins |
| ------------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -------: | -------------------: | ----: |
| screen       | parse    | off      |     6 | JSON    |        21,135.40 |        21,209.82 |   +0.29% |     −0.47% to +1.04% |   4/6 |
| screen       | parse    | off      |     6 | CSS     |         6,308.85 |         6,295.75 |   −0.12% |     −0.48% to +0.15% |   1/6 |
| screen       | parse    | off      |     6 | ECMA5   |           964.12 |           959.19 |   −0.30% |     −1.42% to +0.49% |   2/6 |
| screen       | parse    | on       |     6 | JSON    |        20,855.56 |        20,772.60 |   −0.45% |     −1.39% to +0.31% |   1/6 |
| screen       | parse    | on       |     6 | CSS     |         5,915.74 |         5,944.74 |   +0.39% |     +0.15% to +0.99% |   6/6 |
| screen       | parse    | on       |     6 | ECMA5   |           919.84 |           920.03 |   +0.02% |     −0.63% to +0.51% |   3/6 |
| screen       | cst      | off      |     6 | JSON    |         6,100.66 |         6,102.05 |   −0.18% |     −0.65% to +1.02% |   2/6 |
| screen       | cst      | off      |     6 | CSS     |         2,625.65 |         2,612.42 |   +0.18% |     −1.21% to +2.61% |   4/6 |
| screen       | cst      | off      |     6 | ECMA5   |           463.90 |           473.06 |   +3.02% |    +0.51% to +27.88% |   5/6 |
| screen       | cst      | on       |     6 | JSON    |         6,091.66 |         6,062.24 |   −0.13% |     −2.28% to +1.85% |   3/6 |
| screen       | cst      | on       |     6 | CSS     |         2,578.19 |         2,578.69 |   −0.15% |     −0.71% to +1.60% |   3/6 |
| screen       | cst      | on       |     6 | ECMA5   |           448.12 |           469.29 |   +2.23% |    +0.52% to +50.81% |   6/6 |
| fresh-screen | parse    | off      |     6 | JSON    |           590.62 |         1,759.18 | +198.74% | +190.11% to +200.73% |   6/6 |
| fresh-screen | parse    | off      |     6 | CSS     |           305.31 |           565.23 |  +85.20% |   +83.60% to +86.20% |   6/6 |
| fresh-screen | parse    | off      |     6 | ECMA5   |            94.91 |           115.67 |  +21.82% |   +17.33% to +23.75% |   6/6 |
| fresh-screen | parse    | on       |     6 | JSON    |           574.80 |         1,708.39 | +199.51% | +192.97% to +200.19% |   6/6 |
| fresh-screen | parse    | on       |     6 | CSS     |           283.06 |           507.13 |  +78.18% |   +75.38% to +80.50% |   6/6 |
| fresh-screen | parse    | on       |     6 | ECMA5   |            91.02 |           109.27 |  +20.01% |   +19.76% to +21.05% |   6/6 |
| fresh-screen | cst      | off      |     6 | JSON    |           508.03 |         1,227.65 | +142.34% | +139.74% to +145.21% |   6/6 |
| fresh-screen | cst      | off      |     6 | CSS     |           264.83 |           448.35 |  +68.34% |   +65.81% to +71.25% |   6/6 |
| fresh-screen | cst      | off      |     6 | ECMA5   |            79.02 |            82.45 |   +4.70% |     +2.46% to +7.12% |   6/6 |
| fresh-screen | cst      | on       |     6 | JSON    |           495.48 |         1,183.94 | +138.85% | +134.23% to +140.71% |   6/6 |
| fresh-screen | cst      | on       |     6 | CSS     |           248.42 |           407.85 |  +63.20% |   +62.46% to +66.39% |   6/6 |
| fresh-screen | cst      | on       |     6 | ECMA5   |            75.82 |            82.98 |   +9.15% |    +3.50% to +18.44% |   6/6 |
| fresh-repeat | parse    | off      |    24 | JSON    |           590.83 |         1,762.54 | +197.27% | +195.68% to +199.84% | 24/24 |
| fresh-repeat | parse    | off      |    24 | CSS     |           305.66 |           567.73 |  +86.15% |   +84.74% to +86.77% | 24/24 |
| fresh-repeat | parse    | off      |    24 | ECMA5   |            94.64 |           116.35 |  +22.98% |   +22.07% to +23.63% | 24/24 |
| fresh-repeat | parse    | on       |    24 | JSON    |           577.01 |         1,710.25 | +195.45% | +193.34% to +198.82% | 24/24 |
| fresh-repeat | parse    | on       |    24 | CSS     |           283.64 |           503.60 |  +77.52% |   +76.73% to +78.49% | 24/24 |
| fresh-repeat | parse    | on       |    24 | ECMA5   |            90.20 |           109.62 |  +22.00% |   +21.27% to +23.03% | 24/24 |
| fresh-repeat | cst      | off      |    24 | JSON    |           504.44 |         1,228.35 | +144.16% | +143.10% to +145.75% | 24/24 |
| fresh-repeat | cst      | off      |    24 | CSS     |           264.10 |           448.01 |  +68.77% |   +68.36% to +69.99% | 24/24 |
| fresh-repeat | cst      | off      |    24 | ECMA5   |            78.39 |            81.60 |   +4.57% |     +3.66% to +5.59% | 24/24 |
| fresh-repeat | cst      | on       |    24 | JSON    |           496.39 |         1,187.18 | +139.69% | +138.12% to +141.93% | 24/24 |
| fresh-repeat | cst      | on       |    24 | CSS     |           249.31 |           407.17 |  +63.00% |   +62.40% to +64.01% | 24/24 |
| fresh-repeat | cst      | on       |    24 | ECMA5   |            75.45 |            78.47 |   +4.69% |     +3.36% to +6.55% | 24/24 |
| repeat       | parse    | off      |    24 | JSON    |        20,879.31 |        20,904.57 |   +0.11% |     −0.10% to +0.38% | 14/24 |
| repeat       | parse    | off      |    24 | CSS     |         6,214.72 |         6,214.53 |   −0.02% |     −0.26% to +0.35% | 10/24 |
| repeat       | parse    | off      |    24 | ECMA5   |           951.84 |           953.54 |   +0.01% |     −0.42% to +0.40% | 12/24 |
| repeat       | parse    | on       |    24 | JSON    |        20,605.05 |        20,604.49 |   −0.09% |     −0.43% to +0.16% | 10/24 |
| repeat       | parse    | on       |    24 | CSS     |         5,878.04 |         5,881.90 |   +0.14% |     −0.20% to +0.57% | 12/24 |
| repeat       | parse    | on       |    24 | ECMA5   |           909.44 |           910.52 |   +0.05% |     −0.06% to +0.34% | 14/24 |
| repeat       | cst      | off      |    24 | JSON    |         6,075.35 |         6,073.82 |   −0.32% |     −0.78% to +0.64% | 11/24 |
| repeat       | cst      | off      |    24 | CSS     |         2,603.34 |         2,596.62 |   −0.36% |     −0.56% to −0.07% |  7/24 |
| repeat       | cst      | off      |    24 | ECMA5   |           472.79 |           474.12 |   +0.24% |     −0.19% to +0.65% | 15/24 |
| repeat       | cst      | on       |    24 | JSON    |         6,021.79 |         6,018.70 |   −0.02% |     −0.51% to +0.25% | 12/24 |
| repeat       | cst      | on       |    24 | CSS     |         2,559.55 |         2,559.04 |   −0.31% |     −0.74% to −0.04% |  7/24 |
| repeat       | cst      | on       |    24 | ECMA5   |           462.57 |           464.15 |   +0.43% |     −0.28% to +1.11% | 15/24 |
| long         | cst      | off      |    24 | CSS     |         2,612.44 |         2,613.05 |   +0.17% |     −0.37% to +0.45% | 13/24 |
| long         | cst      | on       |    24 | CSS     |         2,569.08 |         2,558.22 |   −0.31% |   −0.55% to +0.0002% |  8/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `572d58aa6cef5ecfb90649973a58bbb769f574b60051dbba4b28f5547ba6e85c`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (06:54:17 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.33% | −0.03% | −1.49% |
|     2 | +0.64% | −0.05% | −0.08% |
|     3 | −0.61% | −0.55% | −0.52% |
|     4 | −0.33% | −0.42% | +0.08% |
|     5 | +1.45% | +0.33% | +0.90% |
|     6 | +0.26% | −0.19% | −1.35% |

**screen, parse, recovery on** (06:54:58 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.27% | +0.39% | −1.18% |
|     2 | +0.65% | +0.39% | +0.68% |
|     3 | −0.03% | +1.04% | −0.05% |
|     4 | −0.62% | +0.12% | +0.09% |
|     5 | −1.72% | +0.94% | −0.09% |
|     6 | −1.06% | +0.18% | +0.34% |

**screen, cst, recovery off** (06:55:40 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.11% | −1.08% |  +8.75% |
|     2 | −0.80% | +0.85% |  +1.32% |
|     3 | −0.50% | −1.33% | +47.01% |
|     4 | +2.00% | +4.38% |  +1.35% |
|     5 | +0.05% | +0.23% |  +4.70% |
|     6 | −0.25% | +0.14% |  −0.30% |

**screen, cst, recovery on** (06:56:22 UTC, 42.1 s)

| Round |     JSON |    CSS |   ECMA5 |
| ----: | -------: | -----: | ------: |
|     1 |   −0.27% | −0.44% | +45.96% |
|     2 | +0.0044% | −0.63% |  +1.52% |
|     3 |   +3.32% | +0.13% |  +2.95% |
|     4 |   +0.38% | +1.96% |  +0.56% |
|     5 |   −1.31% | −0.79% | +55.65% |
|     6 |   −3.25% | +1.25% |  +0.48% |

**fresh-screen, parse, recovery off** (06:58:32 UTC, 42.6 s)

| Round |     JSON |     CSS |   ECMA5 |
| ----: | -------: | ------: | ------: |
|     1 | +200.63% | +85.84% | +24.13% |
|     2 | +184.97% | +84.56% | +13.04% |
|     3 | +195.26% | +84.04% | +21.62% |
|     4 | +200.84% | +85.98% | +21.88% |
|     5 | +197.10% | +83.16% | +21.76% |
|     6 | +200.38% | +86.41% | +23.36% |

**fresh-screen, parse, recovery on** (06:59:14 UTC, 42.6 s)

| Round |     JSON |     CSS |   ECMA5 |
| ----: | -------: | ------: | ------: |
|     1 | +190.26% | +76.92% | +20.84% |
|     2 | +199.16% | +80.40% | +19.95% |
|     3 | +195.69% | +78.86% | +21.25% |
|     4 | +200.43% | +80.60% | +19.71% |
|     5 | +199.94% | +73.83% | +20.07% |
|     6 | +199.86% | +77.50% | +19.82% |

**fresh-screen, cst, recovery off** (06:59:57 UTC, 43.3 s)

| Round |     JSON |     CSS |  ECMA5 |
| ----: | -------: | ------: | -----: |
|     1 | +143.15% | +68.72% | +9.10% |
|     2 | +140.01% | +64.39% | +4.85% |
|     3 | +144.01% | +69.89% | +5.13% |
|     4 | +139.47% | +72.60% | +3.48% |
|     5 | +146.42% | +67.22% | +4.55% |
|     6 | +141.53% | +67.96% | +1.44% |

**fresh-screen, cst, recovery on** (07:00:40 UTC, 43.3 s)

| Round |     JSON |     CSS |   ECMA5 |
| ----: | -------: | ------: | ------: |
|     1 | +137.53% | +65.75% | +19.49% |
|     2 | +139.32% | +62.89% | +17.38% |
|     3 | +138.37% | +63.12% |  +3.15% |
|     4 | +130.94% | +63.29% |  +3.84% |
|     5 | +141.86% | +67.04% |  +4.10% |
|     6 | +139.56% | +62.03% | +14.19% |

**fresh-repeat, parse, recovery off** (07:04:30 UTC, 168.1 s)

| Round |     JSON |     CSS |   ECMA5 |
| ----: | -------: | ------: | ------: |
|     1 | +200.69% | +86.53% | +24.13% |
|     2 | +194.57% | +84.21% | +23.63% |
|     3 | +199.75% | +86.90% | +20.06% |
|     4 | +199.84% | +89.30% | +20.09% |
|     5 | +205.05% | +90.02% | +21.94% |
|     6 | +197.54% | +83.23% | +23.12% |
|     7 | +195.19% | +86.77% | +21.76% |
|     8 | +194.03% | +87.10% | +25.43% |
|     9 | +191.49% | +80.61% | +22.53% |
|    10 | +189.66% | +87.19% | +24.71% |
|    11 | +196.99% | +82.70% | +23.00% |
|    12 | +196.39% | +85.81% | +26.51% |
|    13 | +198.50% | +85.23% | +22.07% |
|    14 | +199.83% | +86.43% | +23.32% |
|    15 | +196.62% | +85.88% | +23.78% |
|    16 | +195.68% | +86.42% | +20.67% |
|    17 | +200.76% | +84.70% | +23.69% |
|    18 | +200.94% | +84.74% | +22.59% |
|    19 | +193.51% | +86.88% | +84.92% |
|    20 | +200.33% | +81.04% | +23.59% |
|    21 | +195.28% | +84.89% | +22.77% |
|    22 | +204.16% | +84.52% | +21.92% |
|    23 | +196.98% | +86.52% | +22.96% |
|    24 | +199.99% | +87.63% | +21.73% |

**fresh-repeat, parse, recovery on** (07:07:18 UTC, 168.6 s)

| Round |     JSON |     CSS |   ECMA5 |
| ----: | -------: | ------: | ------: |
|     1 | +199.50% | +77.07% | +23.08% |
|     2 | +194.41% | +76.03% | +18.70% |
|     3 | +193.34% | +75.99% | +20.53% |
|     4 | +195.44% | +78.08% | +17.94% |
|     5 | +198.46% | +78.49% | +22.93% |
|     6 | +199.58% | +76.97% | +21.50% |
|     7 | +198.82% | +74.89% | +23.21% |
|     8 | +192.58% | +82.65% | +23.70% |
|     9 | +195.46% | +74.55% | +21.98% |
|    10 | +199.79% | +86.44% | +23.03% |
|    11 | +192.96% | +78.88% | +21.31% |
|    12 | +211.18% | +75.94% | +21.03% |
|    13 | +215.64% | +79.59% | +22.85% |
|    14 | +195.30% | +73.83% | +23.87% |
|    15 | +189.24% | +77.95% | +23.07% |
|    16 | +194.56% | +76.48% | +20.26% |
|    17 | +191.59% | +77.66% | +21.27% |
|    18 | +191.10% | +81.25% | +24.74% |
|    19 | +196.75% | +78.79% | +21.96% |
|    20 | +190.24% | +76.96% | +22.02% |
|    21 | +199.01% | +77.78% | +22.87% |
|    22 | +203.86% | +76.78% | +24.44% |
|    23 | +198.58% | +79.33% | +18.84% |
|    24 | +190.14% | +77.39% | +19.47% |

**fresh-repeat, cst, recovery off** (07:10:07 UTC, 171.3 s)

| Round |     JSON |     CSS |  ECMA5 |
| ----: | -------: | ------: | -----: |
|     1 | +157.17% | +80.60% | +2.42% |
|     2 | +145.87% | +69.40% | +7.08% |
|     3 | +145.10% | +69.51% | +2.38% |
|     4 | +146.47% | +69.69% | +8.96% |
|     5 | +146.38% | +65.53% | +5.53% |
|     6 | +146.47% | +68.36% | +4.06% |
|     7 | +144.47% | +71.26% | +5.92% |
|     8 | +143.53% | +68.56% | +4.71% |
|     9 | +145.75% | +68.82% | +3.88% |
|    10 | +146.54% | +70.60% | +4.32% |
|    11 | +139.67% | +71.93% | +2.84% |
|    12 | +145.21% | +65.13% | +4.56% |
|    13 | +143.10% | +68.62% | +4.57% |
|    14 | +142.90% | +68.72% | +3.72% |
|    15 | +133.42% | +68.63% | +6.70% |
|    16 | +143.85% | +71.21% | +2.76% |
|    17 | +137.73% | +68.32% | +2.49% |
|    18 | +143.61% | +67.37% | +5.26% |
|    19 | +144.62% | +68.06% | +5.75% |
|    20 | +143.31% | +70.79% | +6.09% |
|    21 | +140.69% | +71.06% | +2.72% |
|    22 | +140.33% | +69.99% | +3.25% |
|    23 | +142.78% | +65.59% | +5.59% |
|    24 | +151.21% | +67.92% | +7.38% |

**fresh-repeat, cst, recovery on** (07:13:09 UTC, 171.5 s)

| Round |     JSON |     CSS |   ECMA5 |
| ----: | -------: | ------: | ------: |
|     1 | +141.93% | +64.40% | +17.56% |
|     2 | +142.48% | +64.27% | +18.55% |
|     3 | +137.27% | +70.19% |  +5.64% |
|     4 | +142.07% | +66.26% | +17.24% |
|     5 | +143.90% | +60.16% |  +3.90% |
|     6 | +140.05% | +63.61% |  +2.40% |
|     7 | +136.35% | +64.97% |  +2.52% |
|     8 | +134.66% | +60.26% |  +3.84% |
|     9 | +136.60% | +63.00% |  +4.77% |
|    10 | +141.01% | +63.94% |  +2.38% |
|    11 | +135.70% | +64.01% |  +4.60% |
|    12 | +143.23% | +61.37% |  +2.96% |
|    13 | +138.39% | +62.40% |  +6.55% |
|    14 | +142.18% | +62.90% |  +3.10% |
|    15 | +138.12% | +59.49% | +18.99% |
|    16 | +140.02% | +60.89% |  +5.05% |
|    17 | +136.23% | +62.99% |  +3.01% |
|    18 | +141.30% | +65.80% |  +3.14% |
|    19 | +136.67% | +60.04% |  +5.05% |
|    20 | +139.37% | +62.40% | +18.04% |
|    21 | +138.19% | +64.81% | +20.06% |
|    22 | +143.05% | +61.96% |  +4.47% |
|    23 | +138.39% | +62.41% |  +3.36% |
|    24 | +147.08% | +63.20% |  +6.84% |

**repeat, parse, recovery off** (07:16:00 UTC, 163.7 s)

| Round |     JSON |      CSS |  ECMA5 |
| ----: | -------: | -------: | -----: |
|     1 |   +2.08% |   −1.37% | +0.32% |
|     2 |   +0.38% | −0.0035% | −0.04% |
|     3 |   −1.75% |   +0.39% | +0.04% |
|     4 |   +1.61% |   −0.26% | +0.04% |
|     5 |   −0.47% | +103.27% | +0.82% |
|     6 |   −1.00% |   −0.28% | +2.58% |
|     7 |   +0.20% |   −0.59% | +0.27% |
|     8 |   −0.13% |   +3.33% | −0.42% |
|     9 |   −0.02% |   +0.19% | −0.68% |
|    10 |   −0.49% |   +0.95% | −0.03% |
|    11 |   +0.71% |   +1.50% | −0.81% |
|    12 |   +0.02% |   −0.03% | −0.62% |
|    13 |   −0.80% |   +0.38% | +2.14% |
|    14 |   +0.75% |   −0.01% | +0.80% |
|    15 |   +0.25% |   −0.32% | +1.60% |
|    16 |   −0.10% |   −0.77% | +0.40% |
|    17 |   +1.29% |   −1.20% | +0.40% |
|    18 |   +0.31% |   +0.17% | +1.11% |
|    19 |   +0.47% |   −0.70% | −0.23% |
|    20 |   +0.02% |   −0.14% | −0.54% |
|    21 | −0.0021% |   −0.20% | −0.99% |
|    22 |   +0.37% |   +2.04% | −0.35% |
|    23 |   −0.20% |   −0.04% | −0.83% |
|    24 |   +1.15% |   +0.35% | −0.58% |

**repeat, parse, recovery on** (07:18:44 UTC, 163.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.51% | +0.59% | +0.34% |
|     2 | +0.98% | −1.50% | −0.32% |
|     3 | +0.16% | +0.36% | −0.14% |
|     4 | −0.08% | +0.31% | −0.03% |
|     5 | −0.43% | −0.44% | +0.16% |
|     6 | −0.64% | −0.20% | −0.29% |
|     7 | +0.19% | −0.88% | +0.03% |
|     8 | −0.53% | −0.09% | +0.82% |
|     9 | −0.33% | +0.45% | +0.07% |
|    10 | +0.05% | +1.61% | +1.32% |
|    11 | +0.13% | −2.45% | −0.02% |
|    12 | +0.16% | −0.05% | +0.15% |
|    13 | −1.51% | +0.57% | +0.52% |
|    14 | −0.79% | −0.02% | +0.79% |
|    15 | −0.10% | −0.22% | −0.05% |
|    16 | −0.19% | +0.85% | −0.62% |
|    17 | −0.45% | +7.65% | +0.03% |
|    18 | +0.17% | −1.97% | −0.93% |
|    19 | −0.06% | −0.20% | +0.91% |
|    20 | +0.22% | +0.91% | +0.62% |
|    21 | +0.93% | +0.90% | +0.15% |
|    22 | −3.75% | −0.80% | −0.77% |
|    23 | +5.56% | +1.95% | −0.32% |
|    24 | −0.35% | +0.40% | +0.64% |

**repeat, cst, recovery off** (07:21:41 UTC, 166.1 s)

| Round |   JSON |    CSS |    ECMA5 |
| ----: | -----: | -----: | -------: |
|     1 | −1.94% | −0.35% |   +0.51% |
|     2 | −0.81% | −0.62% |   −0.29% |
|     3 | +0.67% | −0.36% |   +0.79% |
|     4 | −1.01% | −0.17% |   −0.19% |
|     5 | +1.08% | −0.07% |   −0.54% |
|     6 | −0.68% | −0.91% |   +0.16% |
|     7 | +0.01% | −0.18% |   +0.08% |
|     8 | +0.56% | +0.79% |   +0.31% |
|     9 | +0.64% | −1.24% |   −0.03% |
|    10 | +2.64% | −0.15% |   +0.54% |
|    11 | −0.66% | −5.39% |   −0.79% |
|    12 | −1.69% | +0.09% |   −1.30% |
|    13 | +1.82% | +0.25% |   +0.65% |
|    14 | −1.05% | −0.59% |   −0.66% |
|    15 | −0.52% | −0.51% |   +1.24% |
|    16 | −0.48% | −0.56% |   −1.49% |
|    17 | +0.24% | −1.94% |   +0.79% |
|    18 | −0.78% | +0.06% |   +0.66% |
|    19 | +2.11% | +0.19% |   +1.39% |
|    20 | −0.15% | −0.42% | +0.0039% |
|    21 | −1.84% | +0.74% |   +1.15% |
|    22 | +1.39% | +1.33% |   +0.39% |
|    23 | +0.85% | −1.28% |   −0.88% |
|    24 | −2.12% | −0.43% |   +1.05% |

**repeat, cst, recovery on** (07:24:27 UTC, 166.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | −0.51% | −1.18% |  +0.99% |
|     2 | −3.21% | −0.04% |  −0.46% |
|     3 | −0.40% | −0.32% |  +1.74% |
|     4 | +0.16% | +0.62% |  +1.15% |
|     5 | −1.18% | −3.33% |  −0.11% |
|     6 | +1.01% | +0.44% |  +0.83% |
|     7 | −2.27% | +0.69% | −38.92% |
|     8 | +0.06% | −0.30% |  +1.04% |
|     9 | +3.04% | −0.41% | +62.39% |
|    10 | −0.26% | −1.29% |  +0.56% |
|    11 | −1.85% | −0.07% |  +1.80% |
|    12 | +1.47% | −0.63% |  −1.26% |
|    13 | +1.96% | +1.95% |  +0.30% |
|    14 | −1.31% | +0.75% |  −0.28% |
|    15 | −0.11% | −0.16% |  +0.17% |
|    16 | +0.08% | −0.82% |  −1.32% |
|    17 | −0.11% | −1.94% |  −1.71% |
|    18 | −1.16% | +0.72% |  +1.11% |
|    19 | +0.25% | −1.43% | −31.84% |
|    20 | +0.13% | −0.51% |  −1.13% |
|    21 | −0.91% | −1.02% | +46.18% |
|    22 | +1.41% | −0.12% |  +1.66% |
|    23 | +1.75% | −0.74% |  +1.69% |
|    24 | +2.26% | +0.02% |  +0.18% |

**long, cst, recovery off** (07:32:06 UTC, 135.7 s)

| Round |    CSS |
| ----: | -----: |
|     1 | +0.98% |
|     2 | +0.38% |
|     3 | +0.51% |
|     4 | −1.26% |
|     5 | −0.82% |
|     6 | −0.65% |
|     7 | +0.19% |
|     8 | −0.34% |
|     9 | +0.27% |
|    10 | −0.19% |
|    11 | +0.16% |
|    12 | −0.68% |
|    13 | −0.36% |
|    14 | −0.09% |
|    15 | −0.81% |
|    16 | +0.30% |
|    17 | +0.47% |
|    18 | −0.55% |
|    19 | +0.63% |
|    20 | +0.69% |
|    21 | +0.74% |
|    22 | −1.29% |
|    23 | +0.65% |
|    24 | +0.45% |

**long, cst, recovery on** (07:34:22 UTC, 135.8 s)

| Round |      CSS |
| ----: | -------: |
|     1 |   +0.12% |
|     2 |   −0.23% |
|     3 |   −1.03% |
|     4 |   −0.47% |
|     5 |   +0.23% |
|     6 |   −0.86% |
|     7 |   −1.00% |
|     8 |   −0.40% |
|     9 |   −0.35% |
|    10 |   +0.22% |
|    11 |   −0.27% |
|    12 |   −0.80% |
|    13 |   −0.70% |
|    14 |   −1.36% |
|    15 |   −0.55% |
|    16 | +0.0002% |
|    17 |   +0.67% |
|    18 |   +0.01% |
|    19 |   −0.27% |
|    20 |   −0.38% |
|    21 |   +1.70% |
|    22 |   −0.21% |
|    23 |   −0.57% |
|    24 |   +0.73% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-init/for-human-eval/parser-layout/after-recording.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --grammar css --rounds 24 --warmup-ms 900 --batch-ms 200 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar css --rounds 24 --warmup-ms 900 --batch-ms 200 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/new-parser.diff
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/new-parser.diff
```
