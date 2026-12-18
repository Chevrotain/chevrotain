# Combine the parser changes with a symbol for the CST node

[Patch](symbol-and-lookahead.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Hold this patch. With recovery on, the embedded parser lost all 24 rounds on JSON and CSS. Throughput fell 8.04% and 2.82%, respectively.

This patch contains all five changes. Apply it by itself.

1. [Invoke a nested action directly](../../for-human-eval/rule-arguments/inline-action.md) in an embedded parser without options or recovery.
2. [Index one-token and two-token choices](../alternative-lookahead/bounded-table.md) for eligible static alternatives.
3. [Evaluate OPTION gates directly](../../for-human-eval/option-gate/early-return.md) before lookahead.
4. [Store the active CST node under a symbol](../cst-children/symbol.md) and restore the parent in `finally`.
5. [Read each child list once](../../for-human-eval/cst-children/reuse-list.md) per append.

The symbol avoids the rule name collision in the [first combination](parser-hot-path.md).
The patch retains the protected `currCSTNode` getter. Extensions that read the internal `CST_STACK` array need review.
The table can [retain extra memory](../../../README.md#cost-of-lookahead-tables). The [512-entry limit](../../../README.md#table-size-limit) applies to each eligible decision.
The regular ESM bundle grew from 245,167 to 246,909 bytes before compression.
The recovery runs use valid input. They measure the cost of recovery mode on successful parses.

In the 24-round repeat with recovery off, the median time per ECMA5 document fell from 1,040.68 µs to 755.28 µs.
With CST construction, it fell from 2,143.76 µs to 1,845.08 µs.
Both execution orders gave a positive median change in throughput for each grammar and scenario with recovery off.

With recovery on, JSON and CSS lost throughput in `parse` mode in both execution orders.
The direct subrule path does not run in this mode. Its condition still runs on each subrule call.
The [rule experiment](../../for-human-eval/rule-arguments/inline-action.md) and [table and gate experiment](bounded-table-and-gate.md) include separate recovery measurements.

The package tests include new cases for nested errors, gates, categories, and the rule name conflict.
The candidate also passed these tests outside the benchmark:

- 121,000 generated lookahead choices.
- 48 cases for actions and CST behavior.
- 12 cases for overridden rules, nested backtracking, and root hooks.
- 16 gate cases.
- Two consecutive calls to a rule named `CST_NODE` in each parser type.
- [24,552 parses of short token vectors](../../../README.md#additional-tests-for-the-combined-patch) with static and dynamic tokens.

The package passed 800 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |        21,155.30 |        23,270.59 |  +9.97% |  +9.28% to +10.84% |  6/6 |
| CSS     |         6,292.94 |         6,751.01 |  +7.27% |   +7.13% to +8.01% |  6/6 |
| ECMA5   |           959.34 |         1,329.74 | +38.78% | +37.83% to +38.97% |  6/6 |

## cst, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval | Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ---: |
| JSON    |         6,093.34 |         6,230.09 |  +2.24% |   +0.23% to +3.35% |  5/6 |
| CSS     |         2,625.07 |         2,704.07 |  +2.76% |   +2.18% to +5.09% |  6/6 |
| ECMA5   |           473.81 |           553.77 | +16.95% | +16.26% to +20.88% |  6/6 |

## parse, 24 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| JSON    |        21,039.87 |        23,039.39 |  +9.67% |  +9.46% to +10.10% | 24/24 |
| CSS     |         6,290.02 |         6,728.63 |  +7.11% |   +6.79% to +7.30% | 24/24 |
| ECMA5   |           960.91 |         1,324.00 | +37.60% | +37.06% to +38.06% | 24/24 |

## cst, 24 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| JSON    |         5,998.41 |         6,157.67 |  +2.65% |   +2.30% to +3.23% | 23/24 |
| CSS     |         2,577.49 |         2,650.76 |  +2.94% |   +2.63% to +3.32% | 23/24 |
| ECMA5   |           466.47 |           541.98 | +16.05% | +15.86% to +16.52% | 23/24 |

## parse, 24 rounds, recovery on

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| JSON    |        20,548.75 |        18,879.75 |  −8.04% |   −8.35% to −7.80% |  0/24 |
| CSS     |         5,848.52 |         5,691.31 |  −2.82% |   −3.08% to −2.36% |  0/24 |
| ECMA5   |           909.15 |         1,108.08 | +21.72% | +21.46% to +21.93% | 24/24 |

## cst, 24 rounds, recovery on

| Grammar | Reference docs/s | Candidate docs/s |  Change |       95% interval |  Wins |
| ------- | ---------------: | ---------------: | ------: | -----------------: | ----: |
| JSON    |         6,027.85 |         6,247.57 |  +3.62% |   +3.12% to +4.22% | 24/24 |
| CSS     |         2,553.98 |         2,637.36 |  +3.13% |   +2.69% to +3.49% | 22/24 |
| ECMA5   |           460.50 |           532.85 | +15.19% | +14.19% to +16.92% | 22/24 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `60f4aabf5a6167c41dbc76f3c20a52ea0c09ac6d77ee27916c663af7bdda2632`.

**parse, 6 rounds, recovery off** (21:18:04 UTC, 41.4 s)

| Round | First build |    JSON |    CSS |   ECMA5 |
| ----: | ----------- | ------: | -----: | ------: |
|     1 | Reference   |  +9.40% | +7.85% | +38.90% |
|     2 | Candidate   | +11.21% | +7.28% | +38.87% |
|     3 | Reference   |  +9.86% | +8.17% | +38.70% |
|     4 | Candidate   |  +9.15% | +7.11% | +39.04% |
|     5 | Reference   | +10.47% | +7.15% | +38.59% |
|     6 | Candidate   | +10.08% | +7.25% | +37.06% |

**cst, 6 rounds, recovery off** (21:18:45 UTC, 42.1 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | +2.18% | +2.89% | +24.73% |
|     2 | Candidate   | −1.64% | +5.30% | +16.05% |
|     3 | Reference   | +2.70% | +2.45% | +16.94% |
|     4 | Candidate   | +4.00% | +1.91% | +16.47% |
|     5 | Reference   | +2.30% | +2.64% | +17.03% |
|     6 | Candidate   | +2.10% | +4.89% | +16.97% |

**parse, 24 rounds, recovery off** (21:19:41 UTC, 163.9 s)

| Round | First build |    JSON |    CSS |   ECMA5 |
| ----: | ----------- | ------: | -----: | ------: |
|     1 | Reference   |  +9.83% | +9.55% | +37.33% |
|     2 | Candidate   |  +9.46% | +7.42% | +38.44% |
|     3 | Reference   | +10.10% | +7.87% | +37.72% |
|     4 | Candidate   |  +9.56% | +6.90% | +37.43% |
|     5 | Reference   | +10.43% | +3.79% | +39.95% |
|     6 | Candidate   |  +9.88% | +8.59% | +38.06% |
|     7 | Reference   |  +9.95% | +7.25% | +36.72% |
|     8 | Candidate   | +10.39% | +7.64% | +38.04% |
|     9 | Reference   |  +9.41% | +6.23% | +38.53% |
|    10 | Candidate   |  +9.60% | +6.76% | +37.43% |
|    11 | Reference   |  +7.92% | +6.75% | +36.57% |
|    12 | Candidate   | +10.19% | +6.73% | +36.89% |
|    13 | Reference   |  +9.34% | +5.71% | +36.70% |
|    14 | Candidate   |  +9.47% | +7.20% | +36.64% |
|    15 | Reference   | +10.14% | +7.15% | +38.03% |
|    16 | Candidate   |  +9.74% | +7.01% | +37.06% |
|    17 | Reference   | +11.75% | +6.44% | +37.65% |
|    18 | Candidate   | +10.11% | +6.79% | +38.38% |
|    19 | Reference   |  +9.60% | +7.30% | +37.56% |
|    20 | Candidate   |  +7.76% | +7.07% | +35.67% |
|    21 | Reference   | +11.06% | +7.71% | +38.72% |
|    22 | Candidate   |  +8.37% | +7.50% | +40.49% |
|    23 | Reference   |  +8.32% | +7.05% | +16.46% |
|    24 | Candidate   |  +9.24% | +7.30% | +38.44% |

**cst, 24 rounds, recovery off** (21:22:25 UTC, 166.7 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | +1.30% | +2.97% | −31.23% |
|     2 | Candidate   | −0.14% | +2.63% | +16.08% |
|     3 | Reference   | +2.37% | +2.86% | +15.86% |
|     4 | Candidate   | +3.31% | +2.54% | +14.67% |
|     5 | Reference   | +3.48% | +3.40% | +15.74% |
|     6 | Candidate   | +6.71% | +3.32% | +15.79% |
|     7 | Reference   | +3.51% | +1.14% | +16.40% |
|     8 | Candidate   | +2.69% | +3.32% | +15.99% |
|     9 | Reference   | +2.62% | +4.24% | +16.93% |
|    10 | Candidate   | +2.30% | +2.98% | +17.49% |
|    11 | Reference   | +0.36% | +2.91% | +16.06% |
|    12 | Candidate   | +1.83% | +4.72% | +15.90% |
|    13 | Reference   | +1.41% | +4.37% | +16.04% |
|    14 | Candidate   | +3.64% | +2.48% | +17.62% |
|    15 | Reference   | +2.50% | +4.09% | +15.98% |
|    16 | Candidate   | +3.17% | +3.19% | +17.20% |
|    17 | Reference   | +2.40% | +2.80% | +16.11% |
|    18 | Candidate   | +3.14% | +3.22% | +14.49% |
|    19 | Reference   | +3.57% | +2.67% | +14.29% |
|    20 | Candidate   | +2.05% | −0.43% | +16.29% |
|    21 | Reference   | +5.40% | +2.49% | +90.34% |
|    22 | Candidate   | +3.16% | +2.23% | +18.30% |
|    23 | Reference   | +2.01% | +2.20% | +13.60% |
|    24 | Candidate   | +3.14% | +4.26% | +17.12% |

**parse, 24 rounds, recovery on** (21:25:43 UTC, 163.8 s)

| Round | First build |   JSON |    CSS |   ECMA5 |
| ----: | ----------- | -----: | -----: | ------: |
|     1 | Reference   | −8.35% | −2.03% | +23.93% |
|     2 | Candidate   | −7.80% | −2.43% | +21.84% |
|     3 | Reference   | −7.80% | −2.17% | +21.67% |
|     4 | Candidate   | −8.37% | −2.06% | +21.54% |
|     5 | Reference   | −8.01% | −3.48% | +21.87% |
|     6 | Candidate   | −8.08% | −1.18% | +21.32% |
|     7 | Reference   | −7.20% | −2.83% | +23.37% |
|     8 | Candidate   | −7.53% | −2.96% | +21.76% |
|     9 | Reference   | −7.71% | −2.36% | +21.93% |
|    10 | Candidate   | −8.80% | −4.45% | +22.19% |
|    11 | Reference   | −7.97% | −3.32% | +21.46% |
|    12 | Candidate   | −8.31% | −1.50% | +21.85% |
|    13 | Reference   | −7.95% | −3.42% | +20.56% |
|    14 | Candidate   | −9.13% | −2.96% | +21.04% |
|    15 | Reference   | −8.37% | −2.80% | +21.58% |
|    16 | Candidate   | −7.73% | −3.21% | +22.37% |
|    17 | Reference   | −8.24% | −3.08% | +18.39% |
|    18 | Candidate   | −6.88% | −1.35% | +22.83% |
|    19 | Reference   | −9.10% | −4.11% | +21.20% |
|    20 | Candidate   | −8.63% | −2.47% | +22.52% |
|    21 | Reference   | −6.95% | −1.78% | +21.52% |
|    22 | Candidate   | −7.94% | −3.66% | +21.27% |
|    23 | Reference   | −8.07% | −3.06% | +24.42% |
|    24 | Candidate   | −9.86% | −2.78% | +21.01% |

**cst, 24 rounds, recovery on** (21:28:27 UTC, 166.3 s)

| Round | First build |    JSON |    CSS |   ECMA5 |
| ----: | ----------- | ------: | -----: | ------: |
|     1 | Reference   |  +3.63% | +1.94% | +17.12% |
|     2 | Candidate   |  +4.28% | +3.98% | +14.97% |
|     3 | Reference   |  +2.57% | +3.70% | −25.93% |
|     4 | Candidate   |  +4.46% | +3.07% | +14.64% |
|     5 | Reference   |  +3.12% | +2.35% | +13.11% |
|     6 | Candidate   |  +2.16% | +4.43% | −33.92% |
|     7 | Reference   |  +4.60% | +3.31% | +15.07% |
|     8 | Candidate   |  +2.61% | +4.30% | +15.30% |
|     9 | Reference   |  +3.08% | +2.69% | +17.31% |
|    10 | Candidate   |  +2.73% | +3.38% | +16.92% |
|    11 | Reference   |  +3.39% | +3.00% | +88.47% |
|    12 | Candidate   |  +3.60% | −2.26% | +17.78% |
|    13 | Reference   |  +3.68% | +3.14% | +10.36% |
|    14 | Candidate   |  +4.19% | +5.19% | +15.31% |
|    15 | Reference   |  +2.78% | −2.81% | +17.04% |
|    16 | Candidate   |  +5.33% | +6.55% | +14.47% |
|    17 | Reference   |  +4.22% | +2.57% | +17.37% |
|    18 | Candidate   |  +4.05% | +2.41% | +14.19% |
|    19 | Reference   |  +3.58% | +3.49% | +16.33% |
|    20 | Candidate   | +10.78% | +3.22% | +74.86% |
|    21 | Reference   |  +6.20% | +2.95% | +13.61% |
|    22 | Candidate   |  +6.43% | +3.54% | +14.03% |
|    23 | Reference   |  +3.60% | +3.11% | +13.01% |
|    24 | Candidate   |  +0.27% | +2.25% | +15.81% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/discarded/combined/symbol-and-lookahead.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
```
