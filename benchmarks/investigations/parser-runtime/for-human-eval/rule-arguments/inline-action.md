# Invoke a nested grammar action without its wrapper

[Patch](inline-action.patch) · [Method and controls](../../../README.md) · Base: `987bda1e`

**Decision:** Hold this version. It won all 72 pairs in the repeat with recovery off. With recovery on, JSON lost all six rounds. The direct path stays inactive in this mode, but the parser still tests the condition.

The patch stores the numeric rule ID on each rule.
For a nested rule without options, an embedded parser with recovery off invokes the original grammar action directly.
The subrule retains stack updates and a `finally` block. The root still handles recognition errors.
A new test examines nested errors and parser reuse.
The shortcut excludes CST construction, recovery, and any explicit subrule options.

Twelve extra cases combined `OVERRIDE_RULE`, nested backtracking, and parser reuse.
Only the root invocation called `onBeforeParse` and `onAfterParse`. Each hook ran once per parse.
The error case retained the names of all three active rules.

The package passed 795 tests. All benchmark workers passed the output comparisons. The [input comparisons](../../../README.md#input-comparisons) also matched the reference.

## parse, 6 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ----------------: | ---: |
| JSON    |        20,913.29 |        22,961.39 | +9.72% | +9.27% to +10.43% |  6/6 |
| CSS     |         6,261.12 |         6,641.34 | +6.09% |  +4.35% to +7.04% |  6/6 |
| ECMA5   |           953.97 |         1,027.90 | +8.21% | +5.96% to +10.99% |  6/6 |

## parse, 24 rounds, recovery off

| Grammar | Reference docs/s | Candidate docs/s |  Change |      95% interval |  Wins |
| ------- | ---------------: | ---------------: | ------: | ----------------: | ----: |
| JSON    |        20,935.60 |        23,082.18 | +10.31% | +9.76% to +11.08% | 24/24 |
| CSS     |         6,243.55 |         6,642.94 |  +6.44% |  +6.30% to +6.65% | 24/24 |
| ECMA5   |           953.67 |         1,024.00 |  +7.15% |  +6.89% to +7.71% | 24/24 |

## parse, 6 rounds, recovery on

| Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| JSON    |        20,603.59 |        18,904.70 | −8.27% | −8.62% to −7.55% |  0/6 |

<details>
<summary>Throughput changes in round order</summary>

Candidate bundle SHA-256: `c5e98894e096c5f8b35014fe67e889827c28961168e8f1d7b6790e18102e3587`.

**parse, 6 rounds, recovery off** (20:50:35 UTC, 41.5 s)

| Round | First build |    JSON |    CSS |   ECMA5 |
| ----: | ----------- | ------: | -----: | ------: |
|     1 | Reference   |  +9.11% | +2.88% |  +8.00% |
|     2 | Candidate   |  +9.84% | +5.95% |  +6.01% |
|     3 | Reference   | +10.42% | +5.82% |  +5.90% |
|     4 | Candidate   |  +9.42% | +6.45% | +13.05% |
|     5 | Reference   | +10.44% | +6.24% |  +8.94% |
|     6 | Candidate   |  +9.60% | +7.62% |  +8.42% |

**parse, 24 rounds, recovery off** (21:11:02 UTC, 164.3 s)

| Round | First build |    JSON |     CSS |  ECMA5 |
| ----: | ----------- | ------: | ------: | -----: |
|     1 | Reference   | +10.45% |  +7.19% | +6.81% |
|     2 | Candidate   |  +9.34% |  +6.54% | +7.92% |
|     3 | Reference   |  +9.82% |  +6.58% | +8.12% |
|     4 | Candidate   | +10.15% | +10.51% | +8.41% |
|     5 | Reference   |  +9.57% |  +7.80% | +6.54% |
|     6 | Candidate   | +10.98% |  +7.10% | +6.89% |
|     7 | Reference   | +10.31% |  +6.30% | +7.44% |
|     8 | Candidate   | +11.31% |  +6.33% | +7.12% |
|     9 | Reference   |  +8.96% |  +6.26% | +8.05% |
|    10 | Candidate   | +11.17% |  +6.34% | +7.22% |
|    11 | Reference   | +10.75% |  +5.69% | +6.89% |
|    12 | Candidate   | +12.57% |  +5.09% | +6.72% |
|    13 | Reference   |  +9.76% |  +6.65% | +6.73% |
|    14 | Candidate   | +12.90% |  +6.40% | +7.17% |
|    15 | Reference   | +11.08% |  +6.02% | +6.76% |
|    16 | Candidate   |  +9.65% |  +5.73% | +7.48% |
|    17 | Reference   |  +9.32% |  +6.49% | +8.99% |
|    18 | Candidate   |  +9.21% |  +6.32% | +9.39% |
|    19 | Reference   | +11.30% |  +6.04% | +6.96% |
|    20 | Candidate   | +15.33% |  +8.76% | +6.22% |
|    21 | Reference   | +10.31% |  +3.44% | +7.08% |
|    22 | Candidate   | +10.12% |  +8.90% | +7.77% |
|    23 | Reference   |  +9.44% |  +6.52% | +4.91% |
|    24 | Candidate   | +27.29% |  +6.86% | +7.71% |

**parse, 6 rounds, recovery on** (21:32:09 UTC, 13.7 s)

| Round | First build |   JSON |
| ----: | ----------- | -----: |
|     1 | Reference   | −8.18% |
|     2 | Candidate   | −8.14% |
|     3 | Reference   | −6.96% |
|     4 | Candidate   | −8.77% |
|     5 | Reference   | −8.36% |
|     6 | Candidate   | −8.48% |

</details>

## Reproduce

Start in a clean checkout of `987bda1e` with the workspace dependencies installed.
Apply this patch alone.

```sh
git apply benchmarks/investigations/parser-runtime/for-human-eval/rule-arguments/inline-action.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --grammar json --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```
