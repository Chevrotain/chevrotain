# Parser performance: on-demand lookahead tables

## Results

On-demand access increased median parser throughput by **5.09% for JSON** with `EmbeddedActionsParser`.
The candidate won all 36 pairs across the three grammars with this parser.
With `CstParser`, the gains were smaller. CSS showed no consistent improvement.

| Parser           | Grammar      | Baseline (µs) | Candidate (µs) | Throughput change | Middle 50% of changes |  Wins |
| ---------------- | ------------ | ------------: | -------------: | ----------------: | --------------------: | ----: |
| Embedded actions | JSON         |         51.06 |          48.50 |            +5.09% |      +4.82% to +5.79% | 12/12 |
| Embedded actions | CSS          |        171.84 |         163.64 |            +4.93% |      +4.19% to +5.69% | 12/12 |
| Embedded actions | ECMAScript 5 |      1,106.01 |       1,076.27 |            +2.71% |      +2.39% to +3.12% | 12/12 |
| CST              | JSON         |        165.30 |         163.10 |            +1.27% |      +0.65% to +1.67% | 11/12 |
| CST              | CSS          |        651.94 |         656.77 |            −0.41% |      −1.88% to +0.21% |  4/12 |
| CST              | ECMAScript 5 |      3,336.03 |       3,272.55 |            +1.58% |      +0.46% to +2.82% | 12/12 |

The run took 167.6 seconds. Each time column gives the median time per document across 12 processes.
The throughput column gives the median of the 12 paired changes. It can differ from the ratio of the two time columns.
The results include one outlier of +48.75% for CSS with embedded actions.
The middle 50% describes variation across pairs, not a confidence interval.

All 793 tests in `packages/chevrotain` passed. Both builds consumed every token without errors.
The serialized CSTs matched for all three inputs.

## Experiment

Does selecting the lookahead table only at a grammar decision improve parser throughput?

Baseline: [`5780f280`](https://github.com/Chevrotain/chevrotain/commit/5780f280) on `master`.
The parser builds one table per rule during self-analysis.
It assigns `currRuleLookaheadFuncs` on rule entry and restores the parent table on return.
Some rules make no decisions. Others return immediately after a subrule.
Also, `MANY` retains its lookahead function across iterations.

The candidate reads `this.lookAheadFuncsCache[this.currRuleShortName][key]` at each decision site.
It removes the table reference from parser state but retains `currRuleShortName`.
Each decision now needs one more array lookup. Rule entry and return no longer update the table reference.
The parser still computes lookahead functions once.

## Baseline observations

These counts come from one instrumented parse per fixture with CST output off.
An unused assignment means that the parser did not read the reference before the next assignment or the end of parsing.

| Per document                          |        JSON |         CSS | ECMAScript 5 |
| ------------------------------------- | ----------: | ----------: | -----------: |
| Tokens                                |       2,949 |       3,235 |        9,442 |
| Rule invocations                      |       1,608 |       4,123 |       20,302 |
| Table assignments on entry and return |       3,215 |       8,245 |       40,603 |
| Table reads                           |       1,125 |       4,848 |       26,512 |
| Unused assignments                    | 2,090 (65%) | 4,400 (53%) | 18,160 (45%) |
| Lookahead function calls              |       1,850 |       5,850 |       30,108 |

In JSON, the parser did not use 1,474 of 1,607 parent table restorations (92%).
The `objectItem` rule accounted for 616 unused entry assignments and 616 unused restorations.
All 1,850 JSON decisions used one token. The [public JSON benchmark](https://chevrotain.io/performance/) produced the same counts.
These counts describe work in the source code. They do not measure CPU time or predict a speedup.

## Previous work

- [#2158](https://github.com/Chevrotain/chevrotain/pull/2158) introduced indexed stacks, EOF padding, and the cached rule index.
  Separate no-options paths and guards around repetition recovery did not help.
- [#2196](https://github.com/Chevrotain/chevrotain/pull/2196) replaced a global map with per-rule tables. The project reported a 3.5–10% parser throughput gain.
  This experiment retains those tables.
- [#2179](https://github.com/Chevrotain/chevrotain/pull/2179) reported a regression with shorter keys.
  [#2159](https://github.com/Chevrotain/chevrotain/issues/2159) recorded unsuccessful experiments with CST caching and single-token dispatch arrays.
- [#2173](https://github.com/Chevrotain/chevrotain/pull/2173) merged into `mathhew_smart_parser`. Its results combine several changes.
- Draft [#2199](https://github.com/Chevrotain/chevrotain/pull/2199) supersedes [#2198](https://github.com/Chevrotain/chevrotain/pull/2198).
  Its dense DFA targets multi-token decisions. No JSON decision qualifies.

## Benchmark plan

1. Use Node.js 26.15.0 on macOS ARM64. Compile both versions with TypeScript 5.9.3 and the package configuration.
   Bundle `lib/src/api.js` as unminified ESM with esbuild 0.27.3.
2. Use the JSON, CSS, and ECMAScript 5 grammars from `packages/chevrotain/benchmark_web/parsers` with `maxLookahead: 2`.
   Run each grammar with `EmbeddedActionsParser` and `CstParser`. Keep the grammar, token definitions, and input fixed.
   Use `1K_json.js`, `1K_css.js`, and [Benchmark.js 2.1.4](https://unpkg.com/benchmark@2.1.4/benchmark.js) as inputs.
   Use the installed XRegExp 5.1.2 for CSS and Acorn 8.8.0 for ECMAScript.
3. Tokenize once per process. Reuse the parser and tokens. Time input assignment, the root rule, and the test for errors.
   Exclude lexing, parser construction, and instrumentation. Before timing, make sure that the parser consumes all tokens and produces the expected output.
4. Run 12 pairs per case in sequence. Alternate the baseline and candidate order. Start a fresh process for each measurement.
   Warm up for at least 300 ms. Take the median of nine batches of at least 80 ms each.
5. Report the median paired throughput change: `100 × (baseline time / candidate time − 1)`.
   Report the middle 50% of paired changes and the number of candidate wins. Stop the benchmark after eight minutes.

## Other experiments

Test these changes separately to isolate their effects:

- Read the rule index from `RULE_STACK[RULE_STACK_IDX]` instead of caching it. Preserve the root name for redundant-input errors.
- Pass the occurrence and argument array directly to `coreRule`. Test root calls, `SUBRULE` arguments, and `BACKTRACK`.
- Store the rule index and occurrence together. Test the eight-bit occurrence limit, rule index range, error context, and recovery.
- Test direct single-token comparisons in `MANY`. Preserve custom lookahead strategies, gates, and progress checks.
