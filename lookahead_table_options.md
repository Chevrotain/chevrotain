# Four ways to select a rule's lookahead table

**Keep direct access (option 2).** It was fastest in 30 of 36 rounds with `EmbeddedActionsParser` on Node.js 26.15.0.
It beat eager caching in all 36 rounds. Median throughput increased by 5.14% for JSON, 4.90% for CSS, and 3.24% for ECMAScript 5.

## Parser-only results

The table compares each option with direct access in the same round.
A negative change means lower throughput. A win means that the option parsed the input faster than direct access.

| Grammar      | Option       | Median µs/document | Throughput vs. direct | Middle 50% of changes | Wins vs. direct |
| ------------ | ------------ | -----------------: | --------------------: | --------------------: | --------------: |
| JSON         | 1. Eager     |              50.87 |                −4.89% |      −5.76% to −4.65% |            0/12 |
| JSON         | 2. Direct    |              48.37 |             Reference |                     — |               — |
| JSON         | 3. Lazy      |              49.09 |                −1.96% |      −2.36% to −1.52% |            1/12 |
| JSON         | 4. Last-used |              48.26 |                −0.06% |      −0.28% to +0.75% |            5/12 |
| CSS          | 1. Eager     |             168.13 |                −4.67% |      −4.85% to −4.40% |            0/12 |
| CSS          | 2. Direct    |             160.67 |             Reference |                     — |               — |
| CSS          | 3. Lazy      |             165.77 |                −1.41% |      −1.76% to −1.03% |            0/12 |
| CSS          | 4. Last-used |             165.20 |                −1.23% |      −1.56% to −0.84% |            0/12 |
| ECMAScript 5 | 1. Eager     |           1,103.11 |                −3.14% |      −3.75% to −2.46% |            0/12 |
| ECMAScript 5 | 2. Direct    |           1,062.47 |             Reference |                     — |               — |
| ECMAScript 5 | 3. Lazy      |           1,084.92 |                −1.78% |      −2.04% to −1.12% |            1/12 |
| ECMAScript 5 | 4. Last-used |           1,092.81 |                −2.90% |      −3.23% to −2.08% |            0/12 |

**Lazy caching** lost 34 of 36 comparisons with direct access. It still clears the reference on each rule transition.

**Last-used caching** avoided 52.6% of JSON table lookups but showed no consistent gain.
Its median time was slightly lower, but direct access won seven of the 12 paired comparisons.
On CSS and ECMAScript 5, direct access won all 24 comparisons.
These results do not justify the extra cache state for these inputs.

## How the options differ

All four options use the same lookahead functions that Chevrotain builds during self-analysis.
Each option selects the table at a different point or retains the reference for a different period.
In the examples, `currRuleShortName` identifies the active rule. `key` identifies the DSL method and its occurrence within that rule.

## 1. Eager caching

The [baseline](https://github.com/Chevrotain/chevrotain/commit/5780f280) selects the table on rule entry.
On return from a subrule, it restores the parent table. After backtracking, it restores the table for the active rule.

```typescript
// On rule entry or restoration
this.currRuleLookaheadFuncs = this.lookAheadFuncsCache[this.currRuleShortName];

// At a decision
const laFunc = this.currRuleLookaheadFuncs[key];
```

Several consecutive decisions can share one table lookup. A rule with no decisions still pays for the assignment.
In the JSON sample, the parser never read 2,090 of 3,215 assignments.

## 2. Direct access on demand

The parser selects the table at each decision. Rule entry and return update only the rule index for this lookup.

```typescript
const laFunc = this.lookAheadFuncsCache[this.currRuleShortName][key];
```

This removes the cached reference and its maintenance. Each decision adds an array lookup.
`MANY` still selects its lookahead function once per invocation and reuses it across iterations.

## 3. Lazy caching until the next rule transition

The parser clears the reference on rule entry, return, state restoration, and reset.
The first decision after each transition loads the table.

```typescript
// On each transition or reset
this.currRuleLookaheadFuncs = undefined;

// At a decision
const table = (this.currRuleLookaheadFuncs ??=
  this.lookAheadFuncsCache[this.currRuleShortName]);
const laFunc = table[key];
```

Rules with no decisions avoid a table lookup. Each transition still requires a write, and each decision tests the reference.
Even a subrule with no decisions clears the parent's cached reference.

## 4. Cache the last rule that used lookahead

The parser stores one rule index and one table reference. It initializes `cachedRuleIdx` to `-1`.
Rule transitions leave both fields intact. Each decision compares the active rule index with the cached index.

```typescript
if (this.cachedRuleIdx !== this.currRuleShortName) {
  this.cachedTable = this.lookAheadFuncsCache[this.currRuleShortName];
  this.cachedRuleIdx = this.currRuleShortName;
}
const laFunc = this.cachedTable[key];
```

This option can reuse a table across separate invocations of the same rule.
Each miss costs two writes. Each hit still costs a comparison.
The cache belongs to one parser instance and depends on stable rule tables.

## Reuse in the benchmark inputs

Separate traces counted table lookups during one parse per grammar with an initially empty cache.
A hit avoids the outer array lookup. The denominator counts table reads, not calls to the selected function.

| Grammar      | Table reads | Option 3 hits | Option 4 hits |
| ------------ | ----------: | ------------: | ------------: |
| JSON         |       1,125 |        0 (0%) |   592 (52.6%) |
| CSS          |       4,848 | 1,003 (20.7%) | 1,059 (21.8%) |
| ECMAScript 5 |      26,512 | 4,069 (15.3%) | 4,425 (16.7%) |

For example, consider two adjacent scalar properties in the [JSON grammar](packages/chevrotain/benchmark_web/parsers/json/json_parser.js).
The `object` loop retains its comma test. `objectItem` consumes a key and a colon without a table lookup.
The next `value` invocation therefore requests the same table as the previous `value` invocation.
Option 3 discards that reference. Option 4 reuses it. All 592 JSON hits come from `value`.

## Benchmark method

The run took **162.6 seconds** on an Apple M1 Max with macOS ARM64.
It used the [same inputs and build configuration](parser_performance.md#benchmark-plan) as the earlier two-option benchmark.
This run used only `EmbeddedActionsParser` with `maxLookahead: 2` and CST output off.
All four builds passed all 793 tests in `packages/chevrotain`. Each build consumed all tokens without errors.

The benchmark ran 12 rounds per grammar, with four fresh Node.js processes per round.
It ran all 144 processes sequentially. Each option occupied each position three times per grammar.
Each process reused one parser and one token array.
Timing included input assignment, the root rule, and the test for errors. It excluded lexing, parser construction, and tracing.

After at least 300 ms of warmup, each process ran nine batches of at least 80 ms each.
The process reported the median time per document across those batches.
The time column gives the median across 12 processes for each option and grammar.
The throughput column gives the median of `100 × (direct time / option time − 1)` across 12 rounds.
This paired calculation can differ from the ratio of the two median times.
