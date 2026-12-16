# Lookahead keys: four table layouts

## Combined implementation versus master

**The local implementation combines direct access with separate tables (D).**
It also removes five methods that passed calculated keys to the lookup sites.
Compared with [`master` at `5780f280`](https://github.com/Chevrotain/chevrotain/commit/5780f280), it increased parser throughput in all six cases.
It reduced retained heap per parser by 44–52%. JSON parser construction took about 5% longer.

### Parser throughput

Times are medians in microseconds per document. Each win means that the local build ran faster than `master` in the same round.

| Parser           | Grammar      | `master` (µs) | Local (µs) | Throughput change | 95% bootstrap interval |  Wins |
| ---------------- | ------------ | ------------: | ---------: | ----------------: | ---------------------: | ----: |
| Embedded actions | JSON         |         51.35 |      47.75 |            +7.54% |       +7.29% to +7.72% | 24/24 |
| Embedded actions | CSS          |        172.11 |     162.66 |            +6.23% |       +5.12% to +6.58% | 24/24 |
| Embedded actions | ECMAScript 5 |      1,111.55 |   1,049.60 |            +5.77% |       +5.43% to +6.59% | 24/24 |
| CST              | JSON         |        166.42 |     163.39 |            +1.63% |       +1.29% to +2.02% | 22/24 |
| CST              | CSS          |        661.69 |     650.84 |            +1.24% |       +0.40% to +1.97% | 18/24 |
| CST              | ECMAScript 5 |      3,343.20 |   3,272.61 |            +2.02% |       +1.01% to +3.12% | 21/24 |

### Initialization and retained heap

Positive time changes mean slower construction. Heap values estimate the JavaScript heap that each initialized parser retains before its first parse.

| Parser           | Grammar      | `master` (µs) | Local (µs) | Time change | `master` (KiB) | Local (KiB) | Heap change |
| ---------------- | ------------ | ------------: | ---------: | ----------: | -------------: | ----------: | ----------: |
| Embedded actions | JSON         |      1,133.00 |   1,198.96 |      +5.26% |          44.60 |       21.54 |     −51.71% |
| Embedded actions | CSS          |      2,152.90 |   2,171.21 |      +0.83% |         215.32 |      113.76 |     −47.17% |
| Embedded actions | ECMAScript 5 |      4,949.14 |   4,918.76 |      −0.84% |         551.92 |      307.03 |     −44.37% |
| CST              | JSON         |      1,151.39 |   1,207.92 |      +4.84% |          44.69 |       21.63 |     −51.60% |
| CST              | CSS          |      2,164.54 |   2,205.78 |      +1.62% |         215.41 |      113.86 |     −47.15% |
| CST              | ECMAScript 5 |      4,978.34 |   4,964.89 |      −0.18% |         552.00 |      307.12 |     −44.36% |

JSON construction took longer in all 12 pairs for each parser type.
For embedded actions, the median extra cost was 59.96 µs per parser. The median saving was 3.61 µs per document.
For CST, the corresponding values were 55.89 µs and 2.67 µs.
At these rates, reuse offsets the extra cost after about 17 JSON documents with embedded actions or 21 with CST.
These estimates apply to the benchmark input and a warmed process.

### Combined benchmark method

The run took **502.3 seconds** on an Apple M1 Max with macOS ARM64 and Node.js 26.15.0.
It used the [same inputs and build configuration](parser_performance.md#benchmark-plan) for both builds with `maxLookahead: 2`.
The benchmark alternated the build order in each case and ran all 432 fresh processes sequentially.

- **Throughput:** Each case used 24 pairs. Each process reused one parser and one token array.
  Timing included input assignment, the root rule, and the test for errors. It excluded lexing and parser construction.
- **Initialization:** Each case used 12 pairs. Timing covered repeated parser construction and self-analysis without lexing or parsing.
- **Retained heap:** After initialization timing, each process retained 256 JSON, 64 CSS, or 32 ECMAScript 5 parsers.
  It measured `heapUsed` with the parsers alive and again after releasing them. It forced garbage collection twice before each reading.
  The difference divided by the instance count estimates retained heap per parser. It excludes output trees and shared process memory.

Each process warmed up for at least 300 ms. It reported the median of nine batches.
Each batch lasted at least 80 ms for parsing or 60 ms for construction.
The tables show median paired changes. Throughput uses `100 × (master time / local time − 1)`.
Time and heap changes use `100 × (local value / master value − 1)`.
The throughput intervals use 30,000 bootstrap samples of 24 pairs each.

Package CI passed all 793 tests. The local build selected the correct function for all 1,536 method and occurrence combinations.
Both builds consumed every token without errors and produced identical serialized CSTs for all three inputs.

## Earlier comparison of four layouts

**Separate method tables (D) gave the best parser throughput for JSON and ECMAScript 5.**
D was fastest in 23 of 24 rounds for each of these grammars.
It also beat direct access with the original keys (A) in 21 of 24 CSS rounds.
CSS favored reversed bits (B) and arithmetic (C).

The benchmark measured `master` ([`5780f280`](https://github.com/Chevrotain/chevrotain/commit/5780f280)) again in every round.
`master` caches the active table on rule entry and return.
A uses the same keys with [direct access on demand](lookahead_table_options.md).
B, C, and D retain direct access. The comparison with A isolates the effect of the layout.

### Median time per document (µs)

| Grammar      | `master` | A: Current keys | B: Reversed bits | C: Arithmetic | D: Separate tables |
| ------------ | -------: | --------------: | ---------------: | ------------: | -----------------: |
| JSON         |    51.08 |           48.47 |            48.35 |         48.33 |          **47.38** |
| CSS          |   172.17 |          164.68 |       **160.80** |        161.17 |             162.86 |
| ECMAScript 5 | 1,110.94 |        1,077.01 |         1,071.85 |      1,066.61 |       **1,039.71** |

### Paired throughput change

The two change columns give the median throughput gain over each reference.
The last three columns describe the comparison with A. A win means that the layout ran faster than A in the same round.

| Grammar      | Layout | vs. `master` |      vs. A | Middle 50% vs. A | 95% bootstrap interval vs. A | Wins vs. A |
| ------------ | ------ | -----------: | ---------: | ---------------: | ---------------------------: | ---------: |
| JSON         | A      |       +5.53% |          — |                — |                            — |          — |
| JSON         | B      |       +5.61% |     +0.04% | −0.59% to +0.89% |             −0.40% to +0.64% |      13/24 |
| JSON         | C      |       +5.71% |     +0.34% | +0.05% to +0.63% |             +0.08% to +0.54% |      19/24 |
| JSON         | D      |       +7.62% | **+2.19%** | +1.63% to +2.50% |             +1.71% to +2.47% |      24/24 |
| CSS          | A      |       +4.33% |          — |                — |                            — |          — |
| CSS          | B      |       +6.88% | **+2.38%** | +1.85% to +2.78% |             +2.05% to +2.60% |      22/24 |
| CSS          | C      |       +6.96% |     +2.22% | +1.77% to +2.74% |             +1.91% to +2.54% |      24/24 |
| CSS          | D      |       +5.89% |     +1.52% | +0.63% to +2.37% |             +0.83% to +2.16% |      21/24 |
| ECMAScript 5 | A      |       +2.85% |          — |                — |                            — |          — |
| ECMAScript 5 | B      |       +3.79% |     +0.79% | +0.03% to +1.19% |             +0.28% to +1.18% |      18/24 |
| ECMAScript 5 | C      |       +3.96% |     +0.55% | +0.00% to +1.55% |             +0.08% to +1.34% |      18/24 |
| ECMAScript 5 | D      |       +6.70% | **+3.60%** | +2.64% to +4.13% |             +2.81% to +4.01% |      24/24 |

D beat `master` in all 72 comparisons. It beat A in 69 of 72 comparisons.
On CSS, B was fastest in 13 rounds, C in 10, and D in one.
For C versus B on CSS, the median change was −0.06% with a 95% interval from −0.44% to +0.11%.
These results show no clear CSS advantage for either B or C.

On JSON, B reduced the sum of array lengths from 2,052 to 8 without a clear throughput gain.
The results favor D for parser throughput across these inputs. The experiment did not measure initialization time or retained memory.

## A. Original layout: method first

The [original keys](https://github.com/Chevrotain/chevrotain/blob/5780f280/packages/chevrotain/src/parse/grammar/keys.ts) assign each method a block of 256 indexes.
The low eight bits hold the occurrence. Method numbers start at 1, so the first block stays empty.

```typescript
const OPTION_IDX = 2 << 8;
const key = OPTION_IDX | occurrence;
const laFunc = this.lookAheadFuncsCache[this.currRuleShortName][key];
```

The JSON `object` rule uses only `OPTION` and `MANY`. Both have occurrence 0.
Their keys are 512 and 768, so the array has length 769 for two functions.

## B. Reversed bits: occurrence first

The low three bits hold a method ID from 0 to 5. The next eight bits hold the occurrence.
Each occurrence has eight slots, of which six correspond to DSL methods.

```typescript
const OR_IDX = 0;
const OPTION_IDX = 1;
const MANY_IDX = 2;
const AT_LEAST_ONE_IDX = 3;
const MANY_SEP_IDX = 4;
const AT_LEAST_ONE_SEP_IDX = 5;

const key = (occurrence << 3) | methodIdx;
const laFunc = this.lookAheadFuncsCache[this.currRuleShortName][key];
```

| DSL call           | Occurrence | A: Current key | B: Reversed key |
| ------------------ | ---------: | -------------: | --------------: |
| `OR`               |          0 |            256 |               0 |
| `OPTION`           |          0 |            512 |               1 |
| `MANY`             |          0 |            768 |               2 |
| `AT_LEAST_ONE`     |          0 |          1,024 |               3 |
| `MANY_SEP`         |          0 |          1,280 |               4 |
| `AT_LEAST_ONE_SEP` |          0 |          1,536 |               5 |
| `OR2`              |          2 |            258 |              16 |
| `OPTION2`          |          2 |            514 |              17 |

The JSON `object` table now needs length 3. The trade-off is an extra shift for variable occurrences.
Large occurrences can still produce sparse arrays. At occurrence 255, the largest key is 2,045 for B and 1,791 for A.

## C. Arithmetic: six slots per occurrence

This layout uses the same method IDs as B. Multiplication by six removes the two unused slots per occurrence.

```typescript
const key = occurrence * 6 + methodIdx;
const laFunc = this.lookAheadFuncsCache[this.currRuleShortName][key];
```

The largest key is 1,535. The benchmark can show whether the smaller arrays offset the cost of the arithmetic.

## D. Separate tables for each method

Each DSL method selects its own cache. The rule index and occurrence identify the function directly.

```typescript
const laFunc = this.orCache[this.currRuleShortName][occurrence];
```

This removes key calculation from the lookup. It adds parser fields and can require several arrays per rule.

## Array lengths and earlier V8 observations

The measurements used the [three benchmark grammars](parser_performance.md#benchmark-plan) with `EmbeddedActionsParser` and `maxLookahead: 2`.
The length totals for B and C come from recalculating the keys for the same functions as A.
Each total sums the highest key plus one for each nonempty rule table.

| Grammar      | Rule tables | Functions | Highest occurrence | A: Current | B: Reversed | C: Arithmetic |
| ------------ | ----------: | --------: | -----------------: | ---------: | ----------: | ------------: |
| JSON         |           4 |         6 |                  0 |      2,052 |           8 |             8 |
| CSS          |          20 |        34 |                  2 |     11,800 |         108 |            92 |
| ECMAScript 5 |          41 |        60 |                  3 |     24,372 |         198 |           172 |

**Array length does not measure allocated bytes.** V8 can store sparse indexes in a dictionary instead of allocating a slot for every index.
The following counts describe layout A only.

| Grammar      | Arrays with holes | Dictionary arrays | Reads from dictionary arrays per parse | Total table reads per parse |
| ------------ | ----------------: | ----------------: | -------------------------------------: | --------------------------: |
| JSON         |                 4 |                 0 |                                      0 |                       1,125 |
| CSS          |                18 |                 2 |                                    222 |                       4,848 |
| ECMAScript 5 |                38 |                 3 |                                    562 |                      26,512 |

V8 reported the storage types through `%HasHoleyElements` and `%HasDictionaryElements` with `--allow-natives-syntax`.
The CSS `ruleset` rule accounted for all 222 dictionary reads.
In ECMAScript 5, `StatementList` accounted for 155 reads and `Elision` accounted for 407.
JSON had no dictionary reads, so removing dictionary lookups cannot explain the JSON gain for D.

## Implementation constraints

[looksahead.ts](packages/chevrotain/src/parse/parser/traits/looksahead.ts) writes the tables during self-analysis.
[recognizer_engine.ts](packages/chevrotain/src/parse/parser/traits/recognizer_engine.ts) reads them at six DSL decision sites.
Both paths must use the same layout.

[recoverable.ts](packages/chevrotain/src/parse/parser/traits/recoverable.ts) also uses `dslMethodIdx | prodOccurrence` for `firstAfterRepMap`.
With the method IDs from B and C, this expression can produce collisions. For example, `2 | 1` and `3 | 0` both equal 3.
D keeps the original repetition keys for recovery.

## Benchmark method for the earlier comparison

The run took **407.4 seconds** on an Apple M1 Max with macOS ARM64 and Node.js 26.15.0.
It used the [same inputs and build configuration](parser_performance.md#benchmark-plan) for all five builds.
Each process used `EmbeddedActionsParser` with `maxLookahead: 2` and CST output off.
Timing included input assignment, the root rule, and the test for errors. It excluded lexing, parser construction, and instrumentation.

Each grammar ran 24 rounds. The benchmark used every permutation of A through D once per grammar.
Each round included a fresh measurement of `master`. Each build preceded each other build in exactly 12 rounds per grammar.
The benchmark ran all 360 processes sequentially.
After at least 300 ms of warmup, each process ran nine batches of at least 80 ms each.
Each process reported the median time per document across its nine batches.

For each round, the throughput change was `100 × (reference time / layout time − 1)`.
The median of those changes can differ from the ratio of the median times.
The middle 50% spans the medians of the lower and upper halves of the 24 changes.
The 95% confidence intervals use the percentile method with 50,000 bootstrap samples of 24 paired rounds each.
These intervals describe variation within this run on this machine.

All five builds passed all 793 package tests. A separate test exercised all six methods at each occurrence from 0 through 255.
Each build selected the correct lookahead function for all 1,536 combinations. All benchmark parses consumed every token without errors.

## Related work

- [#2179](https://github.com/Chevrotain/chevrotain/pull/2179) reported a regression with one global array. Its keys included the rule index.
- [#2196](https://github.com/Chevrotain/chevrotain/pull/2196) introduced per-rule tables. Layouts A, B, and C retain that structure.
- [#2173](https://github.com/Chevrotain/chevrotain/pull/2173) used five occurrence bits on an experimental branch. Layout B retains all eight.
