# Cache token repair results by grammar path within one input

[Patch](path-cache.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for repeated errors. Missing colons gave gains of 10.73–44.72% in parse mode. A single ECMA5 error cost 0.64%.

The [first set experiment](first-set.md) reduced the cost of one grammar walk.
This patch skips repeated walks in `getFollowsForInRuleRecovery`. It saves the possible next token types for up to 32 paths per input.
The key includes all rule names, their occurrences, the token name and its occurrence.
The key uses JSON to preserve boundaries between names. The symbol keeps the cache separate from rule names.
Each input assignment clears the cache. Repeated benchmark documents start with an empty cache.

A separate count on the [invalid inputs](../../../README.md#invalid-inputs) gave these results:

| Grammar | Walks for missing colons, reference | Candidate | Walks for first half, reference | Candidate |
| ------- | ----------------------------------: | --------: | ------------------------------: | --------: |
| JSON    |                                  47 |         8 |                               2 |         1 |
| CSS     |                                  25 |         2 |                               2 |         1 |
| ECMA5   |                                  22 |        16 |                               1 |         1 |

The patch won 143 of 144 pairs with missing colons in the repeat.
The first half of ECMA5 offered no reuse. It lost 0.64% in `parse` and 0.46% in `cst`.
On valid JSON with recovery on, the parse median fell 0.16%. Its interval ends close to zero.
The key cost grows with the rule depth. The entry limit does not bound the number of bytes per key.
Measure memory and the frequency of repeated paths on editor inputs before adoption.

All [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) matched the reference.
Fourteen additional parses used a recursive rule named `repairFollows`. The tests ran both parser types at depths through 80.
The tests examined inserted tokens, error contexts, the 32-entry limit and the next reset.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| colon-screen  | parse    | on       |     6 | JSON    |           929.93 |         1,293.93 | +39.13% |  +3.97% to +41.04% |   5/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,251.28 |         1,758.64 | +41.63% | +39.19% to +49.22% |   6/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           368.50 |           407.23 | +10.47% |  +9.75% to +11.11% |   6/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           801.89 |         1,078.69 | +34.30% | +32.90% to +35.20% |   6/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           881.11 |         1,213.15 | +37.72% | +32.88% to +58.04% |   6/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           200.79 |           272.14 | +32.76% | +10.26% to +36.96% |   6/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,770.62 |        21,096.03 |  +1.38% |   +1.19% to +2.71% |   6/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,835.56 |         7,610.88 | +11.50% | +10.82% to +11.84% |   6/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,132.73 |         1,128.22 |  −0.35% |   −1.34% to +0.37% |   1/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         9,126.22 |         9,267.62 |  +1.14% |   −0.05% to +2.22% |   5/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,871.55 |         4,090.81 |  +5.69% |   +4.91% to +7.14% |   6/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           683.30 |           673.27 |  −0.89% |   −1.57% to −0.37% |   0/6 |
| screen        | parse    | off      |     6 | JSON    |        20,927.20 |        20,920.59 |  +0.12% |   −0.37% to +0.53% |   4/6 |
| screen        | parse    | off      |     6 | CSS     |         6,219.24 |         6,208.03 |  −0.32% |   −0.88% to +1.44% |   2/6 |
| screen        | parse    | off      |     6 | ECMA5   |           958.98 |           954.56 |  −0.42% |   −1.07% to +0.22% |   2/6 |
| screen        | parse    | on       |     6 | JSON    |        20,583.60 |        20,633.66 |  −0.07% |   −0.89% to +0.66% |   3/6 |
| screen        | parse    | on       |     6 | CSS     |         5,918.26 |         5,843.71 |  −0.52% |   −2.68% to +0.03% |   2/6 |
| screen        | parse    | on       |     6 | ECMA5   |           914.51 |           906.52 |  −0.75% |   −2.39% to +0.28% |   1/6 |
| screen        | cst      | off      |     6 | JSON    |         6,063.80 |         6,054.00 |  +0.03% |   −1.30% to +1.34% |   3/6 |
| screen        | cst      | off      |     6 | CSS     |         2,603.92 |         2,589.75 |  −0.32% |   −1.23% to +0.11% |   1/6 |
| screen        | cst      | off      |     6 | ECMA5   |           475.89 |           472.90 |  −0.59% |   −1.58% to +0.63% |   2/6 |
| screen        | cst      | on       |     6 | JSON    |         6,048.41 |         6,026.15 |  −0.34% |   −1.38% to +0.74% |   3/6 |
| screen        | cst      | on       |     6 | CSS     |         2,551.48 |         2,559.00 |  +0.74% |   −0.19% to +1.98% |   5/6 |
| screen        | cst      | on       |     6 | ECMA5   |           466.02 |           465.25 |  +0.13% |   −1.07% to +1.81% |   3/6 |
| colon-repeat  | parse    | on       |    24 | JSON    |           917.00 |         1,277.60 | +39.16% | +38.79% to +40.25% | 24/24 |
| colon-repeat  | parse    | on       |    24 | CSS     |         1,236.39 |         1,792.76 | +44.72% | +39.76% to +50.12% | 24/24 |
| colon-repeat  | parse    | on       |    24 | ECMA5   |           363.61 |           401.73 | +10.73% | +10.40% to +10.92% | 24/24 |
| colon-repeat  | cst      | on       |    24 | JSON    |           800.91 |         1,070.80 | +33.93% | +32.77% to +34.54% | 24/24 |
| colon-repeat  | cst      | on       |    24 | CSS     |           918.36 |         1,209.11 | +31.96% | +30.64% to +32.75% | 24/24 |
| colon-repeat  | cst      | on       |    24 | ECMA5   |           203.11 |           269.26 | +30.86% |  +5.78% to +33.44% | 23/24 |
| prefix-repeat | cst      | on       |    24 | JSON    |         9,138.22 |         9,136.95 |  +0.06% |   −0.30% to +0.31% | 14/24 |
| prefix-repeat | cst      | on       |    24 | CSS     |         3,863.06 |         4,051.08 |  +5.03% |   +4.41% to +5.52% | 24/24 |
| prefix-repeat | cst      | on       |    24 | ECMA5   |           681.60 |           677.31 |  −0.46% |   −1.02% to −0.09% |  5/24 |
| prefix-repeat | parse    | on       |    24 | JSON    |        20,808.55 |        21,204.03 |  +1.99% |   +1.61% to +2.22% | 23/24 |
| prefix-repeat | parse    | on       |    24 | CSS     |         6,837.05 |         7,623.81 | +11.29% | +10.99% to +11.88% | 24/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,128.75 |         1,123.15 |  −0.64% |   −0.88% to −0.23% |  3/24 |
| repeat        | parse    | on       |    24 | JSON    |        20,627.58 |        20,580.56 |  −0.16% | −0.50% to −0.0027% |  7/24 |
| repeat        | parse    | on       |    24 | CSS     |         5,869.38 |         5,853.76 |  −0.22% |   −0.46% to +0.13% |  9/24 |
| repeat        | parse    | on       |    24 | ECMA5   |           910.45 |           908.14 |  −0.08% |   −0.49% to +0.46% | 11/24 |
| repeat        | cst      | on       |    24 | JSON    |         6,049.87 |         6,017.46 |  −0.58% |   −1.25% to +0.12% |  8/24 |
| repeat        | cst      | on       |    24 | CSS     |         2,553.16 |         2,560.74 |  +0.25% | −0.0021% to +0.51% | 16/24 |
| repeat        | cst      | on       |    24 | ECMA5   |           464.09 |           465.18 |  +0.32% |   −0.62% to +1.22% | 14/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `98e344173274d8b47ff17d7b39bb75302042a8b637118858884f0ea7dc59ef2c`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (04:27:01 UTC, 41.8 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | +38.57% | +39.28% |  +9.35% |
|     2 | −30.62% | +49.19% | +10.17% |
|     3 | +42.55% | +40.16% | +10.16% |
|     4 | +39.15% | +43.09% | +10.78% |
|     5 | +39.52% | +39.10% | +10.82% |
|     6 | +39.12% | +49.25% | +11.39% |

**colon-screen, cst, recovery on** (04:27:43 UTC, 42.7 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | +32.19% | +57.08% | +35.13% |
|     2 | +33.61% | +35.75% |  +8.32% |
|     3 | +34.97% | +35.53% | +30.39% |
|     4 | +34.45% | +39.69% | +12.20% |
|     5 | +35.43% | +59.00% | +35.25% |
|     6 | +34.15% | +30.22% | +38.66% |

**prefix-screen, parse, recovery on** (04:28:26 UTC, 41.3 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +1.41% | +11.48% | −0.67% |
|     2 | +1.35% | +11.79% | +0.76% |
|     3 | +1.12% | +11.17% | −1.42% |
|     4 | +1.25% | +10.47% | −1.27% |
|     5 | +3.32% | +11.88% | −0.02% |
|     6 | +2.10% | +11.52% | −0.03% |

**prefix-screen, cst, recovery on** (04:29:07 UTC, 41.9 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.47% | +5.89% | −0.54% |
|     2 | −0.12% | +4.95% | −0.64% |
|     3 | +1.80% | +8.39% | −1.86% |
|     4 | +2.21% | +4.88% | −0.19% |
|     5 | +2.22% | +5.58% | −1.13% |
|     6 | +0.02% | +5.80% | −1.28% |

**screen, parse, recovery off** (04:29:49 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.10% | −1.20% | −0.98% |
|     2 | −0.62% | −0.29% | +0.21% |
|     3 | −0.13% | +1.34% | +0.23% |
|     4 | +0.47% | −0.56% | −0.49% |
|     5 | +0.58% | +1.54% | −0.36% |
|     6 | +0.14% | −0.34% | −1.17% |

**screen, parse, recovery on** (04:30:30 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.56% | −1.04% | −1.60% |
|     2 | +0.76% | −3.12% | −0.69% |
|     3 | −0.28% | +0.04% | −3.17% |
|     4 | +0.14% | −2.23% | −0.56% |
|     5 | −1.12% | +0.02% | +1.12% |
|     6 | −0.66% | −0.01% | −0.80% |

**screen, cst, recovery off** (04:31:12 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.57% | −1.97% | −1.47% |
|     2 | −0.60% | −0.50% | −0.90% |
|     3 | −0.52% | −0.28% | −1.69% |
|     4 | +0.72% | −0.26% | −0.28% |
|     5 | −2.00% | −0.36% | +0.94% |
|     6 | +1.95% | +0.48% | +0.33% |

**screen, cst, recovery on** (04:31:54 UTC, 42.1 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.79% | +0.74% | +1.45% |
|     2 | −1.10% | −0.61% | +0.68% |
|     3 | −1.22% | +0.74% | −0.41% |
|     4 | +0.42% | +0.23% | −1.44% |
|     5 | +0.70% | +0.84% | +2.17% |
|     6 | −1.54% | +3.11% | −0.71% |

**colon-repeat, parse, recovery on** (04:32:45 UTC, 165.2 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | +40.29% | +55.92% |  +9.47% |
|     2 | +37.68% | +38.48% | +10.78% |
|     3 | +39.73% | +39.42% |  +7.40% |
|     4 | +39.38% | +38.90% | +10.63% |
|     5 | +40.25% | +40.69% | +10.83% |
|     6 | +38.69% | +40.75% | +16.21% |
|     7 | +39.21% | +50.14% | +12.60% |
|     8 | +40.46% | +49.94% | +10.63% |
|     9 | +38.95% | +39.97% | +10.70% |
|    10 | +30.57% | +51.91% | +10.76% |
|    11 | +42.12% | +50.72% | +10.90% |
|    12 | +36.99% | +50.12% | +11.32% |
|    13 | +40.66% | +39.91% | +11.41% |
|    14 | +35.47% | +38.89% | +10.49% |
|    15 | +37.91% | +51.68% | +10.40% |
|    16 | +39.18% | +49.71% | +10.33% |
|    17 | +39.03% | +35.84% | +10.92% |
|    18 | +38.53% | +37.65% | +11.01% |
|    19 | +41.94% | +39.10% | +10.34% |
|    20 | +39.13% | +51.81% |  +9.26% |
|    21 | +40.72% | +49.27% | +10.09% |
|    22 | +41.03% | +50.87% |  +9.67% |
|    23 | +38.79% | +40.09% | +11.50% |
|    24 | +39.09% | +48.69% | +13.40% |

**colon-repeat, cst, recovery on** (04:35:30 UTC, 168.7 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 | +31.96% | +38.72% |  +5.78% |
|     2 | +32.99% | +32.20% | +34.54% |
|     3 | +32.85% | +34.67% | +10.29% |
|     4 | +32.83% | +33.02% | +31.81% |
|     5 | +32.55% | +29.63% |  +4.69% |
|     6 | +34.43% | +32.75% | +35.06% |
|     7 | +30.92% | +30.45% |  +2.07% |
|     8 | +32.61% | +32.05% |  +1.29% |
|     9 | +33.66% | +33.05% | +32.23% |
|    10 | +31.56% | +31.98% | +34.25% |
|    11 | +34.54% | +31.81% | +29.90% |
|    12 | +34.32% | +30.61% | +36.01% |
|    13 | +35.88% | +30.64% | +35.33% |
|    14 | +32.77% | +30.32% | +37.28% |
|    15 | +35.65% | +31.14% |  +2.26% |
|    16 | +34.59% | +32.87% |  +1.67% |
|    17 | +31.69% | +30.38% | +39.37% |
|    18 | +36.49% | +34.54% |  +5.08% |
|    19 | +34.21% | +29.83% | +32.95% |
|    20 | +34.56% | +59.62% |  +6.99% |
|    21 | +34.21% | +31.39% |  −3.04% |
|    22 | +32.18% | +29.52% | +28.30% |
|    23 | +35.59% | +32.10% | +33.40% |
|    24 | +34.57% | +31.93% | +32.63% |

**prefix-repeat, cst, recovery on** (04:38:19 UTC, 165.5 s)

| Round |     JSON |    CSS |  ECMA5 |
| ----: | -------: | -----: | -----: |
|     1 |   +0.62% | +2.26% | −1.10% |
|     2 |   −0.99% | +5.56% | −0.62% |
|     3 |   +1.21% | +6.63% | −0.31% |
|     4 |   −0.07% | +4.41% | −1.07% |
|     5 |   +1.67% | +3.70% | −1.41% |
|     6 |   +0.13% | +6.07% | +0.51% |
|     7 |   +2.19% | +4.31% | −0.46% |
|     8 |   −0.60% | +5.26% | −0.71% |
|     9 |   +0.07% | +5.52% | −1.02% |
|    10 |   −1.05% | +5.62% | +0.26% |
|    11 |   −0.20% | +5.12% | −0.20% |
|    12 |   +0.06% | +3.69% | −1.31% |
|    13 |   +1.31% | +6.03% | −0.01% |
|    14 |   −1.62% | +5.43% | +0.79% |
|    15 |   −0.14% | +6.22% | −0.03% |
|    16 |   −1.36% | +4.33% | −0.91% |
|    17 |   −1.03% | +3.89% | +1.16% |
|    18 |   +1.37% | +4.85% | −2.11% |
|    19 |   +0.41% | +5.59% | −0.46% |
|    20 |   +0.25% | +4.48% | +0.36% |
|    21 | +0.0004% | +5.07% | −2.07% |
|    22 |   +0.31% | +3.71% | −0.09% |
|    23 |   +0.09% | +5.00% | −2.41% |
|    24 |   −1.62% | +4.74% | −0.14% |

**prefix-repeat, parse, recovery on** (04:41:33 UTC, 163.6 s)

| Round |   JSON |     CSS |  ECMA5 |
| ----: | -----: | ------: | -----: |
|     1 | +1.99% | +10.91% | −0.61% |
|     2 | +0.34% | +11.80% | −0.42% |
|     3 | +3.16% | +12.94% | −0.67% |
|     4 | +1.61% | +11.10% | +0.59% |
|     5 | +2.19% | +10.21% | −0.04% |
|     6 | +1.99% | +11.53% | −0.23% |
|     7 | +1.55% | +11.33% | −0.78% |
|     8 | +1.99% | +11.25% | −1.63% |
|     9 | +0.09% |  +9.84% | −1.23% |
|    10 | +2.66% | +13.12% | −1.04% |
|    11 | +2.06% | +10.16% | −1.12% |
|    12 | +2.44% | +11.95% | −0.40% |
|    13 | +3.13% | +10.86% | +0.36% |
|    14 | −1.10% | +12.15% | +0.56% |
|    15 | +1.66% | +10.77% | −0.51% |
|    16 | +0.63% | +12.23% | −0.09% |
|    17 | +1.29% | +11.04% | −2.06% |
|    18 | +3.00% | +11.12% | −0.15% |
|    19 | +1.84% | +11.63% | −0.17% |
|    20 | +2.47% | +14.75% | −0.73% |
|    21 | +3.05% | +10.99% | −1.51% |
|    22 | +0.94% | +12.41% | −0.72% |
|    23 | +2.16% | +11.88% | −1.71% |
|    24 | +1.75% | +10.48% | −0.83% |

**repeat, parse, recovery on** (04:44:16 UTC, 163.8 s)

| Round |     JSON |    CSS |  ECMA5 |
| ----: | -------: | -----: | -----: |
|     1 |   −0.07% | −0.08% | +1.87% |
|     2 |   −0.13% | −1.54% | −0.41% |
|     3 |   −0.09% | −0.13% | −2.30% |
|     4 |   +0.19% | +0.34% | −0.54% |
|     5 |   −0.90% | −0.48% | −1.42% |
|     6 |   −0.31% | −0.31% | +0.46% |
|     7 |   −0.30% | −2.10% | −0.49% |
|     8 |   +0.71% | +0.13% | +2.51% |
|     9 |   −0.73% | +0.36% | +0.48% |
|    10 |   −0.19% | +0.04% | +0.50% |
|    11 |   −0.29% | +0.30% | −0.25% |
|    12 |   +0.60% | +0.57% | +1.98% |
|    13 |   −2.07% | −0.73% | −0.75% |
|    14 | −0.0027% | −0.71% | −0.12% |
|    15 |   +0.09% | −0.38% | +0.29% |
|    16 |   −4.82% | −2.10% | +0.03% |
|    17 |   −0.50% | +0.51% | −0.04% |
|    18 |   −1.19% | −0.32% | −3.66% |
|    19 |   −4.91% | −0.07% | −0.63% |
|    20 |   −0.01% | −0.46% | +0.16% |
|    21 |   +0.09% | −0.63% | −0.37% |
|    22 |   +0.03% | +0.71% | +0.50% |
|    23 |   −0.66% | −0.39% | +2.63% |
|    24 |   +0.74% | +1.23% | −1.11% |

**repeat, cst, recovery on** (04:47:00 UTC, 166.6 s)

| Round |     JSON |      CSS |   ECMA5 |
| ----: | -------: | -------: | ------: |
|     1 |   −0.07% |   +2.17% |  −0.30% |
|     2 | +113.28% |   +0.48% |  +0.53% |
|     3 |   +0.80% |   +0.51% |  +0.79% |
|     4 |   −1.74% |   +0.22% |  +0.09% |
|     5 |   −1.15% |   +0.30% |  +3.00% |
|     6 |   +1.21% |   +0.55% |  +0.46% |
|     7 |   −1.81% |   +0.78% |  +0.75% |
|     8 |   −2.46% |   +1.14% |  +3.30% |
|     9 |   −0.77% |   +0.77% |  +1.72% |
|    10 |   −0.52% |   −0.65% | −36.38% |
|    11 |   −0.65% |   −0.92% |  −0.68% |
|    12 |   +1.98% |   +0.20% |  +1.80% |
|    13 |   −1.25% |   −0.01% |  −1.45% |
|    14 |   −1.41% |   +0.29% | −35.98% |
|    15 |   +0.12% |   −0.01% |  −0.62% |
|    16 |   −1.94% |   +0.33% |  −0.33% |
|    17 |   −2.52% |   −0.60% |  −1.12% |
|    18 |   +0.47% |   −0.25% |  −2.33% |
|    19 |   −1.33% |   +1.59% |  +1.22% |
|    20 |   −0.13% | −0.0021% |  +0.18% |
|    21 |   +0.45% |   +0.19% | +49.80% |
|    22 |   +0.73% | +0.0043% | +60.69% |
|    23 |   −1.04% |   −0.44% |  −0.91% |
|    24 |   −0.37% |   +0.70% | +44.42% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/path-cache.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
```
