# Clear the CST stack after testing for an array

[Patch](clear-array.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Reject this guard. It won 143 of 144 default CST pairs, but reset can erase an array that belongs to a subclass.

Reset normally creates a new array for each document. This patch sets the existing array length to zero.
If a rule shadows the field, reset replaces the rule with an empty array as before.
This avoids the [input assignment error](truncate.md#rule-name-conflict) in the first version.
The rule named `CST_STACK` remains unavailable after reset, as on `master`. Other rules work.

The [earlier parent experiment](../../for-human-eval/cst-children/parent.md) removed the stack. This patch keeps all pushes, pops and node reads.
The [storage probe](../../../README.md#cst-reuse) showed that V8 released the backing array even with the same stack object.
The [version that kept the storage](keep-empty.md) gave smaller gains against the reference.
Extensions that retain the private stack across input assignments can observe the change in identity.

### Array name conflict

A subclass can assign its own array to `CST_STACK`. The public declarations do not reserve this name.
The reference replaces the field at reset. Its assignment leaves the original array intact.
The candidate empties the array in place. With a frozen array, the input setter throws a `TypeError`.

```js
const items = ["item"];
parser.CST_STACK = items;
parser.input = [];
// Reference: items.length === 1. Candidate: items.length === 0.
```

The test used both parser types and both recovery modes.
It assigned an array during construction or after an initial parse. Each case used zero, one or three elements.
Of the 48 cases, all 24 frozen arrays caused an exception. All 16 nonempty mutable arrays lost their contents.
The reference preserved all 48 arrays. The rule name test alone did not expose this problem.
The [ownership test](../../for-human-eval/cst-stack/owned-array.md) compares references before it clears an array.

### Throughput and other tests

The six default CST repeats gained 5.48–7.22%. Both execution orders showed gains. All six parse intervals include zero.
With [missing colons](../../../README.md#invalid-inputs), the CST gains ranged from 1.28% to 2.87% over 24 pairs.
The first half of each input gave gains of 4.61–5.11%.
The [location fixture](../../../README.md#cst-locations) tests both location modes separately.
With full locations, five of the six repeats showed gains of 4.43–5.85%.
ECMA5 with recovery on gave +2.46%. The interval of −19.33% to +7.42% leaves the direction open.
With offsets alone, all six initial intervals showed gains.

In a V8 probe after 256 parses of `[1]`, `%DebugPrint` reported `CST_STACK` as a constant field on the candidate.
The reference had a mutable field. This observation does not isolate the cause of the speed difference.

The patch includes tests for reuse after an exception and a rule that shadows the stack.
The [126 reuse cases](../../../README.md#cst-reuse), 12 wide CST cases and 14 nested recovery cases passed.
The [nested input test](../../../README.md#nested-input) reached depths 1,037, 781 and 781 in parse mode. Each CST run reached 781.
The [234 recovery comparisons](../../../README.md#recovery-comparisons), [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) and 32,856 [separator cases](../repetition-recovery/matched-separator.md) matched the reference.

The package passed 798 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run               | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ----------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| screen            | parse    | off      |     6 | JSON    |        21,188.33 |        21,182.84 |  −0.03% |   −0.58% to +0.50% |   2/6 |
| screen            | parse    | off      |     6 | CSS     |         6,316.96 |         6,296.96 |  −0.32% |   −0.43% to +0.81% |   2/6 |
| screen            | parse    | off      |     6 | ECMA5   |           961.49 |           960.98 |  +0.10% |   −1.80% to +0.62% |   3/6 |
| screen            | parse    | on       |     6 | JSON    |        20,651.69 |        20,737.24 |  +0.26% |   −0.34% to +0.87% |   3/6 |
| screen            | parse    | on       |     6 | CSS     |         5,925.80 |         5,927.03 |  −0.40% |   −0.84% to +0.67% |   2/6 |
| screen            | parse    | on       |     6 | ECMA5   |           921.76 |           916.87 |  −0.36% |   −1.12% to +0.58% |   2/6 |
| screen            | cst      | off      |     6 | JSON    |         6,051.87 |         6,393.55 |  +5.29% |   +3.96% to +8.35% |   6/6 |
| screen            | cst      | off      |     6 | CSS     |         2,597.95 |         2,789.53 |  +7.46% |   +6.27% to +8.99% |   6/6 |
| screen            | cst      | off      |     6 | ECMA5   |           472.42 |           501.62 |  +6.06% |  −15.67% to +6.89% |   5/6 |
| screen            | cst      | on       |     6 | JSON    |         6,045.28 |         6,389.04 |  +5.78% |   +4.18% to +7.72% |   6/6 |
| screen            | cst      | on       |     6 | CSS     |         2,567.46 |         2,755.93 |  +7.34% |   +6.18% to +8.01% |   6/6 |
| screen            | cst      | on       |     6 | ECMA5   |           466.21 |           489.37 |  +4.82% |  −1.24% to +32.65% |   5/6 |
| onlyOffset-screen | cst      | off      |     6 | JSON    |         5,615.80 |         5,964.82 |  +6.29% |   +4.95% to +7.51% |   6/6 |
| onlyOffset-screen | cst      | off      |     6 | CSS     |         2,406.56 |         2,526.57 |  +4.65% |   +3.06% to +7.66% |   6/6 |
| onlyOffset-screen | cst      | off      |     6 | ECMA5   |           434.10 |           457.64 |  +5.42% |   +4.63% to +6.27% |   6/6 |
| onlyOffset-screen | cst      | on       |     6 | JSON    |         5,124.10 |         5,317.05 |  +3.38% |   +0.75% to +5.92% |   5/6 |
| onlyOffset-screen | cst      | on       |     6 | CSS     |         2,287.79 |         2,392.87 |  +5.02% |   +4.10% to +6.26% |   6/6 |
| onlyOffset-screen | cst      | on       |     6 | ECMA5   |           427.99 |           448.79 |  +4.86% |   +4.10% to +6.07% |   6/6 |
| full-screen       | cst      | off      |     6 | JSON    |         5,721.80 |         5,991.32 |  +5.10% |   +1.98% to +6.71% |   6/6 |
| full-screen       | cst      | off      |     6 | CSS     |         2,299.14 |         2,415.31 |  +5.35% |   +4.79% to +6.36% |   6/6 |
| full-screen       | cst      | off      |     6 | ECMA5   |           340.43 |           428.46 | +25.99% |  +3.73% to +50.43% |   6/6 |
| full-screen       | cst      | on       |     6 | JSON    |         5,007.10 |         5,198.25 |  +4.35% |   +3.57% to +7.36% |   6/6 |
| full-screen       | cst      | on       |     6 | CSS     |         2,178.49 |         2,267.76 |  +4.47% |  −14.98% to +4.73% |   5/6 |
| full-screen       | cst      | on       |     6 | ECMA5   |           293.90 |           349.38 |  +3.17% | −16.53% to +26.71% |   4/6 |
| repeat            | cst      | off      |    24 | JSON    |         6,026.32 |         6,398.14 |  +6.17% |   +5.78% to +6.69% | 24/24 |
| repeat            | cst      | off      |    24 | CSS     |         2,592.06 |         2,774.37 |  +7.22% |   +6.63% to +7.39% | 24/24 |
| repeat            | cst      | off      |    24 | ECMA5   |           472.55 |           498.88 |  +5.62% |   +5.16% to +6.09% | 24/24 |
| repeat            | cst      | on       |    24 | JSON    |         6,021.41 |         6,351.55 |  +5.48% |   +4.81% to +6.01% | 24/24 |
| repeat            | cst      | on       |    24 | CSS     |         2,552.48 |         2,727.98 |  +6.81% |   +6.32% to +7.41% | 24/24 |
| repeat            | cst      | on       |    24 | ECMA5   |           462.21 |           488.77 |  +5.75% |   +4.55% to +6.60% | 23/24 |
| colon-repeat      | cst      | on       |    24 | JSON    |           795.80 |           805.36 |  +1.28% |   +0.38% to +1.57% | 21/24 |
| colon-repeat      | cst      | on       |    24 | CSS     |           914.42 |           936.73 |  +2.47% |   +1.60% to +3.03% | 22/24 |
| colon-repeat      | cst      | on       |    24 | ECMA5   |           202.12 |           206.76 |  +2.87% |   +1.60% to +4.53% | 21/24 |
| full-repeat       | cst      | off      |    24 | JSON    |         5,698.98 |         5,987.37 |  +5.07% |   +4.20% to +5.78% | 23/24 |
| full-repeat       | cst      | off      |    24 | CSS     |         2,283.11 |         2,405.93 |  +5.85% |   +4.55% to +6.55% | 24/24 |
| full-repeat       | cst      | off      |    24 | ECMA5   |           408.65 |           430.83 |  +5.26% |   +4.45% to +6.37% | 24/24 |
| full-repeat       | cst      | on       |    24 | JSON    |         4,944.42 |         5,203.06 |  +5.25% |   +4.39% to +6.11% | 24/24 |
| full-repeat       | cst      | on       |    24 | CSS     |         2,179.22 |         2,272.15 |  +4.43% |   +3.88% to +4.67% | 23/24 |
| full-repeat       | cst      | on       |    24 | ECMA5   |           292.41 |           296.47 |  +2.46% |  −19.33% to +7.42% | 14/24 |
| prefix-repeat     | cst      | on       |    24 | JSON    |         9,130.68 |         9,550.56 |  +4.73% |   +3.63% to +5.29% | 24/24 |
| prefix-repeat     | cst      | on       |    24 | CSS     |         3,855.41 |         4,034.83 |  +5.11% |   +4.50% to +5.31% | 24/24 |
| prefix-repeat     | cst      | on       |    24 | ECMA5   |           678.19 |           710.54 |  +4.61% |   +4.12% to +5.23% | 23/24 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `b8f26b392f808a74aa5705f59a9b648193e4234a17a7091e34d573fd71ae694b`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (06:16:15 UTC, 41.5 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | −0.03% | −0.45% | +0.81% |
|     2 | +0.51% | +0.33% | −2.74% |
|     3 | +0.49% | −0.24% | −0.85% |
|     4 | −0.70% | −0.40% | +0.43% |
|     5 | −0.02% | +1.29% | −0.20% |
|     6 | −0.45% | −0.42% | +0.40% |

**screen, parse, recovery on** (06:16:56 UTC, 41.7 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +0.72% | +1.00% | +1.07% |
|     2 | −0.16% | −0.45% | −0.31% |
|     3 | +0.69% | −0.40% | −1.21% |
|     4 | +1.03% | −0.41% | +0.08% |
|     5 | −0.42% | −1.22% | −1.03% |
|     6 | −0.26% | +0.34% | −0.41% |

**screen, cst, recovery off** (06:17:38 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +9.73% | +5.71% |  +6.14% |
|     2 | +4.23% | +6.83% |  +7.41% |
|     3 | +3.69% | +8.86% |  +6.38% |
|     4 | +5.81% | +9.12% |  +4.22% |
|     5 | +4.77% | +7.82% | −35.57% |
|     6 | +6.97% | +7.10% |  +5.99% |

**screen, cst, recovery on** (06:18:20 UTC, 42.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +3.04% | +6.95% |  +4.85% |
|     2 | +8.92% | +7.38% |  +3.10% |
|     3 | +5.98% | +8.60% |  −5.57% |
|     4 | +6.53% | +7.30% |  +6.72% |
|     5 | +5.32% | +5.41% | +58.57% |
|     6 | +5.58% | +7.42% |  +4.78% |

**onlyOffset-screen, cst, recovery off** (06:19:02 UTC, 42.3 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +5.44% | +7.77% | +5.57% |
|     2 | +6.58% | +3.01% | +4.01% |
|     3 | +6.01% | +7.55% | +5.28% |
|     4 | +4.46% | +4.15% | +6.02% |
|     5 | +6.94% | +3.12% | +6.52% |
|     6 | +8.07% | +5.16% | +5.25% |

**onlyOffset-screen, cst, recovery on** (06:19:44 UTC, 42.4 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +6.34% | +4.65% | +5.35% |
|     2 | +3.16% | +5.40% | +4.78% |
|     3 | −1.52% | +3.61% | +4.94% |
|     4 | +3.60% | +6.92% | +6.79% |
|     5 | +3.03% | +4.58% | +3.97% |
|     6 | +5.50% | +5.60% | +4.22% |

**full-screen, cst, recovery off** (06:20:27 UTC, 42.5 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +6.08% | +5.57% | +46.92% |
|     2 | +3.49% | +6.03% | +50.64% |
|     3 | +5.98% | +4.87% |  +3.68% |
|     4 | +0.47% | +4.70% |  +3.79% |
|     5 | +4.23% | +6.69% | +50.21% |
|     6 | +7.35% | +5.13% |  +5.05% |

**full-screen, cst, recovery on** (06:21:09 UTC, 42.7 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 |  +3.88% |  +3.60% | −17.73% |
|     2 |  +4.49% |  +4.83% |  +4.03% |
|     3 |  +3.26% |  +4.63% | −15.33% |
|     4 |  +4.32% |  +4.57% |  +4.47% |
|     5 |  +4.37% | −33.57% | +48.95% |
|     6 | +10.23% |  +4.38% |  +2.31% |

**repeat, cst, recovery off** (06:23:01 UTC, 166.1 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +4.51% | +8.82% | +10.87% |
|     2 | +6.05% | +6.83% |  +6.29% |
|     3 | +5.80% | +8.34% |  +5.07% |
|     4 | +5.80% | +7.23% |  +5.16% |
|     5 | +6.95% | +5.76% |  +6.63% |
|     6 | +4.55% | +7.39% |  +5.87% |
|     7 | +7.49% | +7.67% |  +6.09% |
|     8 | +7.21% | +7.63% |  +5.28% |
|     9 | +5.78% | +7.37% | +63.46% |
|    10 | +6.01% | +7.80% |  +5.05% |
|    11 | +7.48% | +6.40% |  +6.31% |
|    12 | +7.77% | +6.63% |  +3.73% |
|    13 | +7.33% | +7.19% |  +6.10% |
|    14 | +6.69% | +7.22% |  +4.57% |
|    15 | +4.62% | +6.57% |  +6.03% |
|    16 | +6.54% | +5.94% |  +5.12% |
|    17 | +4.54% | +7.50% |  +4.15% |
|    18 | +6.54% | +5.76% |  +5.08% |
|    19 | +4.80% | +9.68% |  +5.95% |
|    20 | +4.67% | +7.33% |  +5.80% |
|    21 | +7.10% | +6.78% |  +5.38% |
|    22 | +5.18% | +6.31% |  +5.18% |
|    23 | +6.58% | +5.06% |  +6.53% |
|    24 | +6.29% | +7.33% |  +5.44% |

**repeat, cst, recovery on** (06:25:47 UTC, 166.4 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +4.73% | +6.74% |  +5.98% |
|     2 | +5.42% | +6.72% |  +7.97% |
|     3 | +6.04% | +6.45% |  +4.22% |
|     4 | +4.55% | +4.87% |  +7.02% |
|     5 | +4.73% | +6.09% |  +4.39% |
|     6 | +2.96% | +7.59% |  +6.60% |
|     7 | +4.80% | +7.37% |  +5.71% |
|     8 | +4.86% | +6.11% |  +5.10% |
|     9 | +5.58% | +5.40% | −35.87% |
|    10 | +4.90% | +8.47% |  +6.83% |
|    11 | +6.38% | +6.32% |  +3.22% |
|    12 | +4.81% | +7.50% |  +5.80% |
|    13 | +5.60% | +5.87% |  +6.67% |
|    14 | +8.10% | +7.31% |  +6.11% |
|    15 | +7.98% | +7.41% | +63.68% |
|    16 | +4.07% | +8.41% |  +5.12% |
|    17 | +5.55% | +5.13% |  +3.02% |
|    18 | +6.01% | +6.89% |  +4.38% |
|    19 | +8.68% | +6.70% | +63.22% |
|    20 | +5.96% | +7.45% |  +4.55% |
|    21 | +2.80% | +7.73% | +57.42% |
|    22 | +5.15% | +7.26% |  +3.33% |
|    23 | +7.00% | +6.32% |  +5.85% |
|    24 | +6.77% | +7.58% |  +5.60% |

**colon-repeat, cst, recovery on** (06:28:33 UTC, 169.1 s)

| Round |   JSON |     CSS |   ECMA5 |
| ----: | -----: | ------: | ------: |
|     1 | +0.72% |  +1.60% |  +4.53% |
|     2 | −1.61% |  +2.64% |  +2.96% |
|     3 | −0.18% |  +4.09% |  +4.99% |
|     4 | +1.18% |  +4.22% |  +0.93% |
|     5 | +0.74% |  +0.61% |  −2.14% |
|     6 | +0.18% | +27.64% |  +1.29% |
|     7 | +2.09% |  −0.43% | +12.55% |
|     8 | −0.32% | +22.36% |  +4.53% |
|     9 | +3.22% |  +2.47% |  +0.04% |
|    10 | +0.25% |  +3.37% |  +4.57% |
|    11 | +0.31% |  +2.51% |  +2.76% |
|    12 | +2.14% |  +0.83% |  +0.91% |
|    13 | +2.22% |  +3.03% |  −4.87% |
|    14 | +1.53% |  +2.22% |  +3.70% |
|    15 | +2.05% | −14.40% |  +4.62% |
|    16 | +0.22% |  +1.10% |  +4.62% |
|    17 | +0.38% |  +1.57% |  +1.85% |
|    18 | +4.70% |  +2.62% |  +3.20% |
|    19 | +1.11% |  +1.92% |  +1.83% |
|    20 | +1.37% |  +3.27% | +10.00% |
|    21 | +2.97% |  +2.47% |  +1.60% |
|    22 | +1.57% |  +1.62% |  +2.78% |
|    23 | +1.42% |  +0.93% |  +4.90% |
|    24 | +1.43% |  +3.91% | −22.32% |

**full-repeat, cst, recovery off** (06:33:26 UTC, 167.5 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 |  +3.58% |  +4.44% |  +3.90% |
|     2 |  +2.67% |  +3.14% |  +4.25% |
|     3 |  +4.23% |  +4.55% |  +4.07% |
|     4 |  +4.80% |  +3.68% |  +5.93% |
|     5 |  +3.95% |  +8.39% |  +4.74% |
|     6 |  +4.40% |  +5.69% | +54.39% |
|     7 |  +5.66% |  +4.04% |  +4.77% |
|     8 |  +0.36% |  +6.47% | +46.62% |
|     9 |  +4.29% |  +3.77% |  +9.90% |
|    10 |  +2.52% |  +4.28% |  +8.24% |
|    11 |  +5.35% |  +8.42% |  +6.70% |
|    12 | +14.06% | +10.22% | +47.33% |
|    13 |  +5.78% |  +3.57% |  +5.26% |
|    14 |  −1.18% |  +6.55% |  +2.81% |
|    15 |  +7.71% |  +6.71% |  +6.37% |
|    16 |  +4.00% |  +5.27% | +49.29% |
|    17 |  +8.32% |  +5.07% |  +6.23% |
|    18 |  +5.88% |  +6.69% |  +4.79% |
|    19 |  +4.21% |  +6.01% |  +3.23% |
|    20 |  +5.60% |  +6.24% |  +5.56% |
|    21 |  +5.68% |  +4.99% |  +4.00% |
|    22 |  +6.51% |  +6.04% |  +4.45% |
|    23 |  +6.81% |  +7.58% |  +5.26% |
|    24 |  +6.83% |  +6.97% |  +3.86% |

**full-repeat, cst, recovery on** (06:36:14 UTC, 168.5 s)

| Round |    JSON |     CSS |   ECMA5 |
| ----: | ------: | ------: | ------: |
|     1 |  +6.11% |  +4.45% | +10.21% |
|     2 |  +3.14% |  +5.79% | −41.19% |
|     3 |  +4.63% |  +5.16% | −25.80% |
|     4 |  +6.24% |  +4.34% | +70.42% |
|     5 |  +4.51% |  +4.45% | +23.38% |
|     6 |  +5.96% |  +4.67% |  +4.91% |
|     7 |  +6.25% |  +3.52% | +32.54% |
|     8 |  +2.96% | +11.14% |  +0.66% |
|     9 |  +5.90% |  +3.82% | −24.19% |
|    10 |  +6.70% |  +3.88% | −24.40% |
|    11 |  +1.29% |  +4.49% | −18.26% |
|    12 |  +5.41% |  −3.76% | −16.54% |
|    13 |  +4.14% |  +3.31% |  +4.63% |
|    14 |  +1.67% |  +6.13% | +48.97% |
|    15 |  +2.95% |  +3.38% | −14.26% |
|    16 |  +8.22% |  +4.48% | −24.95% |
|    17 |  +5.08% |  +3.16% |  +5.77% |
|    18 |  +7.59% |  +5.74% | −25.75% |
|    19 |  +5.92% |  +4.42% | +18.30% |
|    20 |  +7.19% |  +4.32% | +77.71% |
|    21 |  +2.01% |  +5.74% |  +3.19% |
|    22 |  +4.86% |  +2.78% | −26.22% |
|    23 | +11.28% |  +4.14% |  +1.74% |
|    24 |  +5.00% |  +4.71% |  +6.86% |

**prefix-repeat, cst, recovery on** (06:39:02 UTC, 165.2 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +3.63% | +5.88% | +4.65% |
|     2 | +4.56% | +5.45% | +5.01% |
|     3 | +6.21% | +6.54% | +4.37% |
|     4 | +3.40% | +5.46% | +6.97% |
|     5 | +3.10% | +5.67% | +4.44% |
|     6 | +6.20% | +3.36% | +7.00% |
|     7 | +4.72% | +4.57% | −0.83% |
|     8 | +2.48% | +4.97% | +4.58% |
|     9 | +3.38% | +4.50% | +4.07% |
|    10 | +6.28% | +5.31% | +3.84% |
|    11 | +5.12% | +5.86% | +3.95% |
|    12 | +4.60% | +3.40% | +3.43% |
|    13 | +2.55% | +5.17% | +4.99% |
|    14 | +6.04% | +3.75% | +4.46% |
|    15 | +4.73% | +5.09% | +7.80% |
|    16 | +5.42% | +4.09% | +4.71% |
|    17 | +6.88% | +5.12% | +4.12% |
|    18 | +3.68% | +4.34% | +2.58% |
|    19 | +2.43% | +2.94% | +6.85% |
|    20 | +5.15% | +5.12% | +5.23% |
|    21 | +5.72% | +5.30% | +6.16% |
|    22 | +5.29% | +4.82% | +6.50% |
|    23 | +1.70% | +5.95% | +5.31% |
|    24 | +4.95% | +3.53% | +2.19% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/cst-stack/clear-array.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
git apply benchmarks/investigations/fixtures/cst-locations.diff
cd benchmarks/nodejs-parser
LOCATION=onlyOffset bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=onlyOffset bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/cst-locations.diff
```
