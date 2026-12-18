# Bind cached lookahead functions to the parser

[Patch](bind-parser.patch) · [Method and controls](../../../README.md#december-18-measurements) · Base: `987bda1e`

**Decision:** Reject this version. JSON gained 4.64–6.92% in parse mode, but ECMA5 lost 6.86–7.21%.

Grammar analysis calls `bind` once for each lookahead function. The DSL calls each bound function without a receiver.
This changes the call sites for choices and optional productions. It leaves the lookahead algorithms intact.
The patch allocates a bound function per decision during analysis. The benchmark excludes that cost.

A probe that replaced `optionCache[0][0]` after analysis failed. The replacement expected a receiver and got `undefined`.
An extension that writes directly to an internal cache must now store a bound function.
The public `lookaheadStrategy` interface preserved the receiver and call order in 16 gate cases.
The [24,552 short inputs](../../../README.md#additional-tests-for-the-combined-patch) matched the reference.

The package passed 794 tests. The [144 input comparisons](../../../README.md#input-comparisons) matched the reference. All 48 action and CST cases passed.

## Throughput

| Run    | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s | Change |      95% interval | Wins |
| ------ | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -----: | ----------------: | ---: |
| screen | parse    | off      |     6 | JSON    |        20,953.83 |        21,976.22 | +4.64% |  +4.22% to +5.35% |  6/6 |
| screen | parse    | off      |     6 | CSS     |         6,223.65 |         6,136.95 | −1.35% |  −2.16% to −0.69% |  0/6 |
| screen | parse    | off      |     6 | ECMA5   |           950.34 |           885.74 | −6.86% |  −7.31% to −6.40% |  0/6 |
| screen | parse    | on       |     6 | JSON    |        20,799.27 |        22,153.24 | +6.92% |  +5.22% to +7.16% |  6/6 |
| screen | parse    | on       |     6 | CSS     |         5,883.97 |         5,699.75 | −2.87% |  −4.59% to −0.92% |  1/6 |
| screen | parse    | on       |     6 | ECMA5   |           907.96 |           843.70 | −7.21% |  −7.65% to −6.80% |  0/6 |
| screen | cst      | off      |     6 | JSON    |         6,077.62 |         6,182.74 | +1.55% |  +0.73% to +4.61% |  6/6 |
| screen | cst      | off      |     6 | CSS     |         2,594.69 |         2,573.02 | −1.03% |  −1.48% to +0.27% |  1/6 |
| screen | cst      | off      |     6 | ECMA5   |           464.86 |           442.30 | −4.13% |  −6.76% to −2.77% |  0/6 |
| screen | cst      | on       |     6 | JSON    |         5,932.42 |         5,979.50 | +1.20% |  −1.24% to +2.45% |  4/6 |
| screen | cst      | on       |     6 | CSS     |         2,559.79 |         2,537.03 | −0.77% |  −1.77% to −0.43% |  0/6 |
| screen | cst      | on       |     6 | ECMA5   |           456.27 |           362.69 | −4.09% | −18.27% to +1.02% |  1/6 |

<details>
<summary>Paired changes in execution order</summary>

Candidate bundle SHA-256: `a340ad57a8b46e0ca315ce3db01362ae7fd26128c996b32ef41e60ca2416297a`.

The reference ran first in odd rounds. The candidate ran first in even rounds.

**screen, parse, recovery off** (02:48:01 UTC, 41.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +4.87% | −1.16% | −6.78% |
|     2 | +5.49% | −2.85% | −7.26% |
|     3 | +4.24% | −1.40% | −7.36% |
|     4 | +4.19% | −1.29% | −6.34% |
|     5 | +4.41% | −0.21% | −6.93% |
|     6 | +5.20% | −1.46% | −6.46% |

**screen, parse, recovery on** (02:48:43 UTC, 41.6 s)

| Round |   JSON |    CSS |  ECMA5 |
| ----: | -----: | -----: | -----: |
|     1 | +7.24% | −2.84% | −7.78% |
|     2 | +6.91% | −4.53% | −7.52% |
|     3 | +6.92% | +0.70% | −7.20% |
|     4 | +4.33% | −2.54% | −7.16% |
|     5 | +6.11% | −4.65% | −6.44% |
|     6 | +7.09% | −2.89% | −7.22% |

**screen, cst, recovery off** (02:49:24 UTC, 42.3 s)

| Round |     JSON |    CSS |  ECMA5 |
| ----: | -------: | -----: | -----: |
|     1 |   +1.59% | −1.36% | −2.34% |
|     2 |   +2.16% | −1.60% | −3.20% |
|     3 |   +1.51% | +1.12% | −5.40% |
|     4 | +0.0002% | −1.01% | −8.12% |
|     5 |   +7.05% | −1.06% | −3.37% |
|     6 |   +1.46% | −0.57% | −4.88% |

**screen, cst, recovery on** (02:50:07 UTC, 42.5 s)

| Round |   JSON |    CSS |   ECMA5 |
| ----: | -----: | -----: | ------: |
|     1 | +2.47% | −1.06% |  −4.46% |
|     2 | +0.72% | −0.48% |  −3.77% |
|     3 | −1.32% | −0.39% |  +5.70% |
|     4 | −1.16% | −0.48% |  −3.65% |
|     5 | +1.67% | −1.81% | −32.08% |
|     6 | +2.43% | −1.74% |  −4.41% |

</details>

## Reproduce

Apply this patch alone in a clean checkout of `987bda1e`. See the [build instructions](../../../README.md#reproduce-a-comparison).

```sh
git apply benchmarks/investigations/parser-runtime/discarded/decision-calls/bind-parser.patch
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate local --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
```
