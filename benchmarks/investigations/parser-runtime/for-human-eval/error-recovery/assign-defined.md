# Copy defined options directly into grammar nodes

[Patch](assign-defined.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Investigate for recovery. With missing colons, all six repeats gained 2.49–9.01%. The candidate won 142 of 144 pairs.

The [alternative walker](walk-alternatives.md) removed a temporary node during a grammar walk.
This patch keeps all the nodes. It changes the ten constructors in `@chevrotain/gast`.
Each constructor reads the enumerable string properties with `Object.entries` and assigns each defined value to the node.
This avoids the filtered array and the intermediate object from `Object.fromEntries`.
The constructors still read the entire set of values before the first assignment.

### Calls and throughput

With missing colons, `pickOnlyDefined` accounted for 8.85% of JSON parse samples, 4.18% of CSS samples and 10.66% of ECMA5 samples.
The table counts calls to that helper or its replacement. Both builds gave the same counts with recovery on.
The counter ran during construction and once per input after a warmup parse.

| Grammar | Parser construction | Valid input | Missing colons | First half |
| ------- | ------------------: | ----------: | -------------: | ---------: |
| JSON    |                  74 |           0 |            740 |          8 |
| CSS     |                 416 |           0 |            225 |         18 |
| ECMA5   |                 891 |           0 |          2,179 |        117 |

With [missing colons](../../../README.md#invalid-inputs), parse throughput improved 7.36% on JSON, 3.50% on CSS and 9.01% on ECMA5.
Both execution orders showed gains on each grammar. The CST gains were 6.58%, 2.49% and 5.63%.
On the first half of CSS and ECMA5, the parse gains were 1.37% and 1.12%.

With [a new parser per document](../../../README.md#new-parser-per-document) and recovery on, CSS parsing gained 1.74%.
ECMA5 gained 0.73% in parse mode and 0.91% in CST mode.
Reused parsers made no calls on valid input after warmup. The initial JSON CST gain did not repeat.

### Correctness

The reference passed 67 tests in `@chevrotain/gast`. The candidate passed 69.
The patch adds tests for property selection and the order of getters and setters.
For the additional package tests, run `bun run test` from `packages/gast` after the build.

The 1,500 constructor comparisons used ten classes, five occurrence values, six option values and five kinds of input object.
The inputs included frozen objects, proxies, getters and objects with a null prototype.
The test compared property names, values and calls to accessors. Undefined values kept the defaults. Symbols and inherited properties stayed absent.
The tests cover ordinary JavaScript built-ins. Custom setters can see a different call stack.

A separate test used a proxy with extra keys outside the constructor interface.
Its `ownKeys` trap returned `extra`, `1`, `0` and `definition` in that order.
The intermediate object in the reference placed integer keys first. A subclass saw setter calls for `0`, `1` and `extra`.
The candidate called the setters for `extra`, `1` and `0`. No declared option uses an integer key.

The [4,530 grammar comparisons](../../../README.md#grammar-paths), [192 occurrence cases](../../../README.md#occurrence-indexes), [384 gate cases](../../../README.md#repetition-gates) and [optional decisions](../../../README.md#optional-decisions) passed.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [387 resynchronization cases](../../../README.md#resynchronization), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../../discarded/repetition-recovery/matched-separator.md) matched the reference.
The [recording cases](../../../README.md#grammar-recording), [registration cases](../../../README.md#parser-properties) and [126 reuse cases](../../../README.md#cst-reuse) also passed.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run           | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |       95% interval |  Wins |
| ------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | -----------------: | ----: |
| colon-screen  | parse    | on       |     6 | JSON    |           906.13 |           968.77 | +6.77% |   +5.55% to +8.64% |   6/6 |
| colon-screen  | parse    | on       |     6 | CSS     |         1,216.01 |         1,257.64 | +3.29% |   +2.75% to +3.99% |   6/6 |
| colon-screen  | parse    | on       |     6 | ECMA5   |           361.20 |           390.78 | +7.97% |   +7.81% to +8.63% |   6/6 |
| colon-screen  | cst      | on       |     6 | JSON    |           786.09 |           834.33 | +6.27% |   +3.72% to +7.31% |   6/6 |
| colon-screen  | cst      | on       |     6 | CSS     |           899.13 |           917.24 | +0.72% |   −8.53% to +3.29% |   5/6 |
| colon-screen  | cst      | on       |     6 | ECMA5   |           199.37 |           211.77 | +5.88% |  +3.93% to +11.54% |   6/6 |
| prefix-screen | parse    | on       |     6 | JSON    |        20,370.09 |        20,714.46 | +1.92% |   −0.51% to +2.44% |   5/6 |
| prefix-screen | parse    | on       |     6 | CSS     |         6,672.38 |         6,780.48 | +1.35% |   +0.15% to +2.53% |   5/6 |
| prefix-screen | parse    | on       |     6 | ECMA5   |         1,108.91 |         1,113.81 | +0.74% |   +0.25% to +1.53% |   6/6 |
| prefix-screen | cst      | on       |     6 | JSON    |         8,962.52 |         8,994.76 | +0.34% |   −1.08% to +1.96% |   3/6 |
| prefix-screen | cst      | on       |     6 | CSS     |         3,804.66 |         3,808.97 | +0.03% |   −0.97% to +1.06% |   3/6 |
| prefix-screen | cst      | on       |     6 | ECMA5   |           667.92 |           672.58 | +0.58% |   −0.19% to +3.08% |   5/6 |
| fresh-screen  | parse    | off      |     6 | JSON    |           569.45 |           571.98 | +0.79% |   −0.76% to +2.42% |   5/6 |
| fresh-screen  | parse    | off      |     6 | CSS     |           297.25 |           301.37 | +1.37% |   +0.31% to +2.49% |   5/6 |
| fresh-screen  | parse    | off      |     6 | ECMA5   |            90.91 |            93.01 | +2.14% |   −0.19% to +5.71% |   5/6 |
| fresh-screen  | parse    | on       |     6 | JSON    |           557.75 |           560.73 | +0.37% |   −1.27% to +1.02% |   3/6 |
| fresh-screen  | parse    | on       |     6 | CSS     |           278.41 |           282.38 | +1.70% |   +0.10% to +2.54% |   5/6 |
| fresh-screen  | parse    | on       |     6 | ECMA5   |            87.80 |            88.71 | +0.84% |   +0.02% to +2.58% |   5/6 |
| fresh-screen  | cst      | off      |     6 | JSON    |           496.39 |           495.92 | −0.21% |   −1.44% to +2.31% |   3/6 |
| fresh-screen  | cst      | off      |     6 | CSS     |           257.58 |           261.33 | +1.34% |   +0.71% to +2.57% |   6/6 |
| fresh-screen  | cst      | off      |     6 | ECMA5   |            76.45 |            77.06 | +0.98% |   −0.54% to +1.75% |   4/6 |
| fresh-screen  | cst      | on       |     6 | JSON    |           482.57 |           483.54 | +0.14% |   −1.14% to +2.64% |   3/6 |
| fresh-screen  | cst      | on       |     6 | CSS     |           242.34 |           244.40 | +1.14% |   −1.74% to +1.62% |   5/6 |
| fresh-screen  | cst      | on       |     6 | ECMA5   |            73.31 |            74.65 | +1.35% |   +0.78% to +1.96% |   6/6 |
| screen        | parse    | on       |     6 | JSON    |        20,275.81 |        20,242.72 | −0.16% |   −1.01% to +0.95% |   3/6 |
| screen        | parse    | on       |     6 | CSS     |         5,778.00 |         5,740.05 | −0.54% |   −1.24% to +0.53% |   2/6 |
| screen        | parse    | on       |     6 | ECMA5   |           891.34 |           892.21 | +0.17% |   −0.40% to +1.32% |   4/6 |
| screen        | cst      | on       |     6 | JSON    |         5,907.29 |         5,953.36 | +1.07% |   +0.57% to +1.43% |   6/6 |
| screen        | cst      | on       |     6 | CSS     |         2,510.14 |         2,505.01 | −0.34% |   −1.71% to +0.96% |   2/6 |
| screen        | cst      | on       |     6 | ECMA5   |           455.73 |           454.74 | +0.23% | −15.01% to +23.68% |   4/6 |
| colon-repeat  | parse    | on       |    24 | JSON    |           893.88 |           959.17 | +7.36% |   +6.72% to +8.10% | 24/24 |
| colon-repeat  | parse    | on       |    24 | CSS     |         1,196.79 |         1,238.44 | +3.50% |   +2.94% to +3.87% | 24/24 |
| colon-repeat  | parse    | on       |    24 | ECMA5   |           354.84 |           385.89 | +9.01% |   +8.22% to +9.44% | 24/24 |
| colon-repeat  | cst      | on       |    24 | JSON    |           773.29 |           824.19 | +6.58% |   +6.05% to +7.20% | 24/24 |
| colon-repeat  | cst      | on       |    24 | CSS     |           881.54 |           902.83 | +2.49% |   +1.73% to +2.84% | 22/24 |
| colon-repeat  | cst      | on       |    24 | ECMA5   |           196.88 |           208.23 | +5.63% |   +5.00% to +6.58% | 24/24 |
| fresh-repeat  | parse    | on       |    24 | CSS     |           272.75 |           275.79 | +1.74% |   +1.40% to +2.17% | 20/24 |
| fresh-repeat  | parse    | on       |    24 | ECMA5   |            85.82 |            86.55 | +0.73% |   +0.32% to +1.51% | 17/24 |
| fresh-repeat  | cst      | on       |    24 | ECMA5   |            73.14 |            74.03 | +0.91% |   +0.51% to +1.41% | 21/24 |
| repeat        | cst      | on       |    24 | JSON    |         6,137.93 |         6,121.67 | −0.23% |   −0.75% to +0.70% | 10/24 |
| prefix-repeat | parse    | on       |    24 | CSS     |         6,900.82 |         6,999.52 | +1.37% |   +1.05% to +1.54% | 22/24 |
| prefix-repeat | parse    | on       |    24 | ECMA5   |         1,139.94 |         1,150.33 | +1.12% |   +0.69% to +1.51% | 23/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `eaa11ae38e66557586a6ffc4d75b0481efbd085b87f104ef0d486a76fe710b7c`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**colon-screen, parse, recovery on** (08:43:45 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +9.27% | +2.74% | +7.88% |
|     2 | +5.76% | +2.76% | +8.04% |
|     3 | +8.01% | +3.28% | +7.75% |
|     4 | +5.34% | +3.92% | +7.90% |
|     5 | +6.54% | +3.30% | +8.82% |
|     6 | +6.99% | +4.06% | +8.45% |

**colon-screen, cst, recovery on** (08:44:27 UTC, 42.7 s)

| Round |   JSON |     CSS |   ECMA5 |
| ----: | -----: | ------: | ------: |
|     1 | +5.89% |  +3.60% | +12.59% |
|     2 | +6.64% |  +2.98% |  +3.92% |
|     3 | +1.80% |  +0.90% |  +7.54% |
|     4 | +6.81% |  +0.54% |  +3.94% |
|     5 | +7.81% | −17.30% | +10.49% |
|     6 | +5.63% |  +0.25% |  +4.22% |

**prefix-screen, parse, recovery on** (08:45:09 UTC, 41.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.84% | +1.17% | +0.58% |
|     2 | −1.86% | +1.52% | +0.30% |
|     3 | +2.22% | +2.86% | +1.20% |
|     4 | +2.03% | +0.81% | +1.87% |
|     5 | +2.65% | −0.50% | +0.90% |
|     6 | +1.81% | +2.20% | +0.20% |

**prefix-screen, cst, recovery on** (08:45:51 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.52% | −1.27% | +3.67% |
|     2 | −1.65% | +1.09% | −0.46% |
|     3 | +0.76% | +1.03% | +0.59% |
|     4 | +1.92% | −0.67% | +0.56% |
|     5 | −0.08% | +0.12% | +0.08% |
|     6 | +2.00% | −0.07% | +2.50% |

**fresh-screen, parse, recovery off** (08:46:32 UTC, 42.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.19% | −0.06% | +0.66% |
|     2 | +0.39% | +1.24% | +7.68% |
|     3 | +0.04% | +1.50% | +3.38% |
|     4 | +1.76% | +2.72% | +3.73% |
|     5 | +3.08% | +0.68% | +0.90% |
|     6 | −1.56% | +2.25% | −1.05% |

**fresh-screen, parse, recovery on** (08:47:15 UTC, 42.8 s)

| Round |     JSON |    CSS |  ECMA5 |
| ----: | -------: | -----: | -----: |
|     1 |   +1.03% | −0.19% | +3.78% |
|     2 | −0.0030% | +0.39% | +1.27% |
|     3 |   −1.04% | +1.29% | +1.39% |
|     4 |   +1.01% | +2.11% | −0.10% |
|     5 |   −1.51% | +2.18% | +0.14% |
|     6 |   +0.75% | +2.91% | +0.42% |

**fresh-screen, cst, recovery off** (08:47:58 UTC, 43.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +2.20% | +0.92% | +0.64% |
|     2 | −0.54% | +2.98% | −0.35% |
|     3 | +2.43% | +2.16% | −0.72% |
|     4 | −2.22% | +1.27% | +1.32% |
|     5 | −0.65% | +1.41% | +1.70% |
|     6 | +0.13% | +0.50% | +1.81% |

**fresh-screen, cst, recovery on** (08:48:41 UTC, 43.0 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.76% | +0.16% | +1.63% |
|     2 | −0.64% | +1.83% | +0.58% |
|     3 | −1.25% | +1.40% | +0.98% |
|     4 | +3.51% | +1.41% | +1.06% |
|     5 | −1.03% | −3.64% | +1.68% |
|     6 | +0.92% | +0.88% | +2.23% |

**screen, parse, recovery on** (08:49:24 UTC, 41.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +1.41% | +0.37% | +2.26% |
|     2 | −0.51% | −0.70% | +0.14% |
|     3 | +0.18% | −1.49% | −0.67% |
|     4 | −1.34% | −0.98% | +0.38% |
|     5 | −0.69% | +0.69% | −0.14% |
|     6 | +0.50% | −0.39% | +0.20% |

**screen, cst, recovery on** (08:50:06 UTC, 42.0 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +0.97% | +0.47% |  +0.64% |
|     2 | +1.47% | −0.46% |  +0.14% |
|     3 | +0.96% | −0.76% | +46.73% |
|     4 | +0.18% | +1.44% |  −0.25% |
|     5 | +1.16% | −0.23% | −29.78% |
|     6 | +1.39% | −2.66% |  +0.33% |

**colon-repeat, parse, recovery on** (08:50:58 UTC, 164.8 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +6.51% | +4.38% |  +8.22% |
|     2 | +8.45% | +4.25% |  +4.29% |
|     3 | +7.34% | +3.29% |  +9.52% |
|     4 | +8.10% | +3.94% | +13.40% |
|     5 | +0.92% | +2.24% | +10.49% |
|     6 | +6.51% | +3.87% |  +7.85% |
|     7 | +8.15% | +4.99% |  +6.21% |
|     8 | +7.53% | +1.94% | +10.66% |
|     9 | +7.85% | +3.45% | +11.91% |
|    10 | +8.64% | +3.89% |  +8.75% |
|    11 | +8.32% | +2.79% |  +9.08% |
|    12 | +8.27% | +2.94% |  +7.07% |
|    13 | +5.64% | +4.08% |  +9.40% |
|    14 | +7.79% | +3.95% |  +8.25% |
|    15 | +6.55% | +3.86% |  +9.44% |
|    16 | +6.99% | +2.53% |  +8.11% |
|    17 | +7.33% | +2.95% |  +9.00% |
|    18 | +9.02% | +3.54% |  +7.86% |
|    19 | +7.38% | +3.67% |  +9.82% |
|    20 | +6.72% | +1.43% |  +9.02% |
|    21 | +6.14% | +2.52% |  +4.17% |
|    22 | +8.93% | +3.70% | +11.47% |
|    23 | +5.73% | +3.27% |  +9.40% |
|    24 | +6.90% | +2.80% |  +8.50% |

**colon-repeat, cst, recovery on** (08:53:43 UTC, 168.4 s)

| Round |   JSON |     CSS |   ECMA5 |
| ----: | -----: | ------: | ------: |
|     1 | +6.81% |  +1.29% |  +5.18% |
|     2 | +6.05% |  +2.80% |  +7.54% |
|     3 | +6.41% |  +2.84% |  +6.07% |
|     4 | +5.04% |  +4.54% |  +5.02% |
|     5 | +5.54% |  +1.05% |  +6.09% |
|     6 | +8.73% |  +2.50% |  +6.26% |
|     7 | +6.99% |  −0.37% |  +2.93% |
|     8 | +5.94% |  +0.81% |  +0.86% |
|     9 | +8.69% |  +2.17% |  +6.58% |
|    10 | +6.72% |  +3.66% |  +5.58% |
|    11 | +5.12% |  +0.64% |  +6.76% |
|    12 | +7.98% |  −0.92% |  +5.68% |
|    13 | +6.33% |  +2.59% |  +7.73% |
|    14 | +6.45% |  +7.50% |  +3.67% |
|    15 | +7.19% |  +3.37% |  +5.41% |
|    16 | +8.13% |  +0.05% |  +3.99% |
|    17 | +7.60% |  +3.26% |  +4.82% |
|    18 | +5.59% |  +2.48% |  +2.44% |
|    19 | +8.18% | +21.78% |  +4.58% |
|    20 | +5.78% |  +1.85% |  +7.63% |
|    21 | +6.24% |  +2.59% |  +7.23% |
|    22 | +8.67% |  +2.31% | +10.06% |
|    23 | +7.20% |  +2.85% |  +7.11% |
|    24 | +5.51% |  +2.22% |  +5.15% |

**fresh-repeat, parse, recovery on** (08:56:32 UTC, 113.8 s)

| Round |    CSS |  ECMA5 |
| ----: | -----: | -----: |
|     1 | +2.24% | +0.60% |
|     2 | +2.07% | +2.47% |
|     3 | −0.15% | +2.79% |
|     4 | +2.17% | +0.32% |
|     5 | +1.78% | +2.90% |
|     6 | +0.21% | +1.50% |
|     7 | −0.18% | +0.55% |
|     8 | +1.95% | −1.84% |
|     9 | +3.71% | +1.44% |
|    10 | +1.65% | +2.04% |
|    11 | +1.62% | +0.36% |
|    12 | +1.71% | +0.85% |
|    13 | −1.96% | +1.73% |
|    14 | +2.37% | −0.22% |
|    15 | +2.04% | −1.52% |
|    16 | +0.96% | +3.05% |
|    17 | +2.64% | +0.51% |
|    18 | +1.30% | +1.51% |
|    19 | +4.33% | +1.39% |
|    20 | +1.69% | −0.05% |
|    21 | +1.40% | −0.28% |
|    22 | −1.65% | +1.58% |
|    23 | +2.60% | −0.31% |
|    24 | +2.28% | −0.14% |

**fresh-repeat, cst, recovery on** (08:59:11 UTC, 59.1 s)

| Round |  ECMA5 |
| ----: | -----: |
|     1 | −0.30% |
|     2 | +0.86% |
|     3 | −0.95% |
|     4 | +2.62% |
|     5 | +2.01% |
|     6 | −1.23% |
|     7 | +0.99% |
|     8 | +0.49% |
|     9 | +0.51% |
|    10 | +0.26% |
|    11 | +0.44% |
|    12 | +1.41% |
|    13 | +1.69% |
|    14 | +0.78% |
|    15 | +2.91% |
|    16 | +1.37% |
|    17 | +1.55% |
|    18 | +0.52% |
|    19 | +0.48% |
|    20 | +0.87% |
|    21 | +1.01% |
|    22 | +3.25% |
|    23 | +0.94% |
|    24 | +4.18% |

**repeat, cst, recovery on** (09:00:10 UTC, 54.4 s)

| Round |   JSON |
| ----: | -----: |
|     1 | −0.05% |
|     2 | +2.86% |
|     3 | −0.25% |
|     4 | −1.50% |
|     5 | +0.14% |
|     6 | +1.27% |
|     7 | −0.75% |
|     8 | +2.52% |
|     9 | +0.07% |
|    10 | +0.88% |
|    11 | −1.83% |
|    12 | +1.20% |
|    13 | −1.63% |
|    14 | −0.21% |
|    15 | −2.30% |
|    16 | +0.86% |
|    17 | −3.20% |
|    18 | −0.51% |
|    19 | +0.70% |
|    20 | −0.61% |
|    21 | −0.38% |
|    22 | −1.34% |
|    23 | +1.63% |
|    24 | −2.62% |

**prefix-repeat, parse, recovery on** (09:01:04 UTC, 109.6 s)

| Round |    CSS |  ECMA5 |
| ----: | -----: | -----: |
|     1 | +1.50% | +1.53% |
|     2 | +1.05% | +1.35% |
|     3 | +2.10% | +1.78% |
|     4 | +1.57% | +1.51% |
|     5 | +0.81% | +1.87% |
|     6 | +2.26% | +1.46% |
|     7 | +0.33% | +1.07% |
|     8 | +1.47% | +0.56% |
|     9 | −0.26% | +1.56% |
|    10 | +0.37% | +0.45% |
|    11 | +1.22% | +1.58% |
|    12 | +0.69% | +0.64% |
|    13 | +2.33% | +1.02% |
|    14 | +1.95% | +0.69% |
|    15 | +1.22% | +1.80% |
|    16 | +0.37% | +1.26% |
|    17 | +1.25% | +0.80% |
|    18 | +1.54% | +3.34% |
|    19 | +2.79% | −2.22% |
|    20 | −0.01% | +1.18% |
|    21 | +1.33% | +0.65% |
|    22 | +1.41% | +0.85% |
|    23 | +1.49% | +0.29% |
|    24 | +1.73% | +0.46% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/error-recovery/assign-defined.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar json --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
git apply benchmarks/investigations/fixtures/new-parser.diff
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar css --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/new-parser.diff
```
