# Parser performance on Node.js 24

The two investigations cover 70 experiments. Each experiment pairs a Markdown report with a source patch in the same topic folder.

| Target                                |                             For human evaluation |                                   Discarded |
| ------------------------------------- | -----------------------------------------------: | ------------------------------------------: |
| [Parser runtime](parser-runtime/)     | [17 experiments](parser-runtime/for-human-eval/) | [49 experiments](parser-runtime/discarded/) |
| [Parser initialization](parser-init/) |      [1 experiment](parser-init/for-human-eval/) |     [3 experiments](parser-init/discarded/) |

The runtime reports cover parsing, CST construction and error recovery.
The initialization reports cover parser construction, rule registration and grammar recording.
Each report links to its measurements. The [reproduction instructions](#reproduce-a-comparison) use the [shared fixtures](fixtures/) as needed.

## December 18 investigation

The eight-hour investigation covers 01:23:27–09:23:27 UTC on 18 December 2026.
Each patch tests one new idea against `master` at `987bda1e`. Apply only one patch at a time.
The [previous investigation](#december-17-investigation) covers 32 earlier patches. The five earlier candidates retain their original status.
This run excludes combinations and the two-token lookahead work in PR #2199.

### Which patch to examine first

#### Parser runtime

For a reused parser on valid input, start with the first two rows.
The table gives median throughput changes on Node.js 24. Each row uses one independent patch.
The first row uses 16 pairs per cell. The other rows use 24 pairs per cell.

| Workload                | Patch                                                                                           | Recovery |    JSON |     CSS |   ECMA5 |
| ----------------------- | ----------------------------------------------------------------------------------------------- | -------- | ------: | ------: | ------: |
| Valid input, `cst`      | [Reuse the parser's own CST stack](parser-runtime/for-human-eval/cst-stack/owned-array.md)      | off      |  +5.39% |  +7.21% |  +5.87% |
| Valid input, `parse`    | [Index by occurrence first](parser-runtime/for-human-eval/decision-cache/occurrence-first.md)   | off      |  +0.53% |  +0.96% |  +1.54% |
| First half, `parse`     | [Return the EOF sentinel early](parser-runtime/for-human-eval/error-recovery/eof-sentinel.md)   | on       |  +2.86% |  +1.53% | +26.87% |
| Missing colons, `parse` | [Use the native error stack](parser-runtime/for-human-eval/error-recovery/native-stack.md)      | on       | +36.30% | +23.19% |  +4.42% |
| Missing colons, `cst`   | [Walk alternatives directly](parser-runtime/for-human-eval/error-recovery/walk-alternatives.md) | on       | +16.39% |  +1.71% | +42.96% |

With recovery on, stack reuse improved CST throughput by 5.14–7.10%.
The occurrence index improved parse throughput by 0.85–1.34% across the three valid inputs with recovery on.

**Do not use the [array guard](parser-runtime/discarded/cst-stack/clear-array.md#array-name-conflict).**
It won 143 of 144 pairs on valid input, but it can erase data in a subclass field named `CST_STACK`.
The [ownership test](parser-runtime/for-human-eval/cst-stack/owned-array.md#array-ownership) preserved all 48 subclass arrays.
Extensions that modify the internal stack directly need a [separate review](parser-runtime/for-human-eval/cst-stack/owned-array.md#limits).

The [invalid inputs](#invalid-inputs) model two different error patterns.
For repeated errors on the same path, the [repair cache](parser-runtime/for-human-eval/error-recovery/path-cache.md) gave a 44.72% CSS parse gain.
On truncated ECMA5, it cost 0.64%. The cache also retains up to 32 entries per input.
The [failed repair patch](parser-runtime/for-human-eval/error-recovery/failed-repair.md) changes the treatment of a callback error with a specific name.

#### Parser initialization

Start with [fast properties after grammar recording](parser-init/for-human-eval/parser-layout/after-recording.md).
After warmup, [parser construction alone](#parser-construction) was 5.74× faster for JSON, 2.54× faster for CSS and 1.57× faster for ECMA5.
Parser reuse showed no consistent gain in parsing throughput.

The [new parser per document](#new-parser-per-document) test timed initialization and parsing together.
These throughput changes cover 24 pairs per grammar.

| Workload                         | Recovery |     JSON |     CSS |   ECMA5 |
| -------------------------------- | -------- | -------: | ------: | ------: |
| New parser per document, `parse` | off      | +197.27% | +86.15% | +22.98% |

### Experiment status for December 18

Each report gives intervals, individual pairs and commands. The measurements cover one input per grammar on one host.
The shortlist identifies candidates for further tests. The effects can overlap. Do not add the percentages.

The tables below cover 38 new experiments and 9,778 paired rounds across 863 comparisons.
The total includes 848 pairs with [identical bundles](#identical-bundles).

#### For human evaluation (13)

| Experiment                                                                                                                 | Decision                                                                                                                              |
| -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| [Reuse only the CST stack that the parser created](parser-runtime/for-human-eval/cst-stack/owned-array.md)                 | Investigate first for CST throughput. The six repeats gained 5.14–7.21% and won 95 of 96 pairs. All 48 subclass arrays stayed intact. |
| [Index each decision cache by occurrence before rule](parser-runtime/for-human-eval/decision-cache/occurrence-first.md)    | Investigate on valid input. All six parse intervals show gains of 0.53–1.54% at the median over 24 pairs.                             |
| [Copy defined options directly into grammar nodes](parser-runtime/for-human-eval/error-recovery/assign-defined.md)         | Investigate for recovery. With missing colons, all six repeats gained 2.49–9.01%. The candidate won 142 of 144 pairs.                 |
| [Return EOF before building the resynchronization set](parser-runtime/for-human-eval/error-recovery/eof-sentinel.md)       | Investigate for truncated input. ECMA5 gained 26.87% in parse mode and 13.65% in CST mode over 24 pairs.                              |
| [Return a failure value after an unsuccessful token repair](parser-runtime/for-human-eval/error-recovery/failed-repair.md) | Investigate failed repairs. Truncated JSON gained 11.57% in parse mode. Truncated CSS gained 4.42%.                                   |
| [Collect the first token types in one set](parser-runtime/for-human-eval/error-recovery/first-set.md)                      | Investigate for recovery. With missing colons, parse throughput rose 4.59% on JSON, 7.23% on CSS and 4.86% on ECMA5.                  |
| [Use the native stack trace for recognition errors](parser-runtime/for-human-eval/error-recovery/native-stack.md)          | Investigate for invalid input. Missing colons cost less to recover. JSON gained 36.30%, CSS 23.19% and ECMA5 4.42% in parse mode.     |
| [Cache token repair results by grammar path within one input](parser-runtime/for-human-eval/error-recovery/path-cache.md)  | Investigate for repeated errors. Missing colons gave gains of 10.73–44.72% in parse mode. A single ECMA5 error cost 0.64%.            |
| [Stop the enclosing grammar walks after a match](parser-runtime/for-human-eval/error-recovery/stop-walk.md)                | Investigate for recovery. With missing colons, parse throughput improved 3.22–11.99% over 24 pairs.                                   |
| [Walk each grammar alternative directly](parser-runtime/for-human-eval/error-recovery/walk-alternatives.md)                | Investigate for recovery. With missing colons, ECMA5 gained 22.49% in parse mode and 42.96% in CST mode over 24 pairs.                |
| [Compare the next token with two or three IDs](parser-runtime/for-human-eval/optional-lookahead/small-sets.md)             | Investigate for small sets. ECMA5 gained 1.13% in 24 parse pairs with recovery off. The JSON intervals include zero.                  |
| [Prepare fast properties after grammar recording](parser-init/for-human-eval/parser-layout/after-recording.md)             | Investigate for construction. With a new parser per document, all 288 repeat pairs improved. Reuse showed no consistent gain.         |
| [Compare token IDs before calling the matcher](parser-runtime/for-human-eval/token-matching/exact-id.md)                   | Investigate for embedded parsers. JSON gained 1.46% with recovery off and 1.27% with recovery on over 24 pairs.                       |

#### Discarded (25)

| Experiment                                                                                                                  | Decision                                                                                                                                       |
| --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| [Create the child dictionary with a null prototype literal](parser-runtime/discarded/cst-children/null-literal.md)          | Keep `Object.create(null)`. The literal lost all 18 pairs.                                                                                     |
| [Set the prototype of each child dictionary to null](parser-runtime/discarded/cst-children/set-prototype.md)                | Reject for throughput. The trees took 37–42% less heap, but parsing lost all 36 pairs.                                                         |
| [Reserve a location field on each tracked CST node](parser-runtime/discarded/cst-locations/reserve-slot.md)                 | Keep the current layout for throughput. Trees used 6.65–8.21% less heap, but JSON lost up to 6.08% in the repeats.                             |
| [Clear the CST stack after testing for an array](parser-runtime/discarded/cst-stack/clear-array.md)                         | Reject this guard. It won 143 of 144 default CST pairs, but reset can erase an array that belongs to a subclass.                               |
| [Keep the empty CST stack and its storage](parser-runtime/discarded/cst-stack/keep-empty.md)                                | Discard this version. It gained 1.53–3.22% in the six default CST repeats, but it can reuse an unrelated empty array.                          |
| [Read the current CST node at the rule depth](parser-runtime/discarded/cst-stack/rule-depth.md)                             | Keep the lookup by stack length. JSON lost all 12 pairs across the two recovery modes.                                                         |
| [Clear the CST stack on every reset](parser-runtime/discarded/cst-stack/truncate.md)                                        | Reject this version. It won 142 of 144 valid CST pairs in the repeat, but an unused rule can break input assignment.                           |
| [Flatten each decision cache into one array](parser-runtime/discarded/decision-cache/flat-array.md)                         | Reject this patch. Fractional occurrence indexes can select a function from another rule.                                                      |
| [Use a separate key for fractional occurrences](parser-runtime/discarded/decision-cache/guarded-key.md)                     | Keep the two indexes. The correction passed the collision test, but JSON CST throughput fell 1.25% with recovery off.                          |
| [Bind cached lookahead functions to the parser](parser-runtime/discarded/decision-calls/bind-parser.md)                     | Reject this version. JSON gained 4.64–6.92% in parse mode, but ECMA5 lost 6.86–7.21%.                                                          |
| [Capture the parser in each lookahead closure](parser-runtime/discarded/decision-calls/closure.md)                          | Reject the extra call. The candidate lost 71 of 72 pairs.                                                                                      |
| [Pack optional token membership into 32-bit words](parser-runtime/discarded/optional-lookahead/bit-words.md)                | Keep the boolean table. CSS lost all 12 pairs across both recovery modes.                                                                      |
| [Use one table lookup for all static single-token decisions](parser-runtime/discarded/optional-lookahead/single-table.md)   | Keep the equality test for one ID. The JSON parse lost all 12 pairs.                                                                           |
| [Prepare fast properties before the grammar registers rules](parser-init/discarded/parser-layout/early-properties.md)       | Discard this change. ECMA5 parsing won 12 pairs, but JSON lost all 12 at −2.67% and −2.63%.                                                    |
| [Remove temporary grammar methods in reverse order](parser-init/discarded/parser-layout/reverse-removal.md)                 | Prefer the change to property preparation. Reverse removal gained 0.94–1.72% on three construction repeats. The fourth interval includes zero. |
| [Define each new rule with an explicit descriptor](parser-init/discarded/parser-layout/rule-descriptor.md)                  | Discard the extra definition path. JSON parsing lost 3.10% with recovery off and 2.67% with recovery on.                                       |
| [Capture the parser only inside the repetition gate](parser-runtime/discarded/repetition-recovery/gate-context.md)          | Keep the original code. All parse intervals include zero. The CSS CST gain did not repeat over 24 pairs.                                       |
| [Consume each separator after one match](parser-runtime/discarded/repetition-recovery/matched-separator.md)                 | Keep the original separator loop. CSS parsing lost 1.53% with recovery off. The other intervals included zero.                                 |
| [Compute recovery data for repetitions during grammar analysis](parser-runtime/discarded/repetition-recovery/precompute.md) | Keep the current timing. ECMA5 gained 1.27% in parse mode, but CSS lost 0.70% in CST mode with recovery on.                                    |
| [Enter the rule before installing the cleanup handler](parser-runtime/discarded/rule-state/enter-before-try.md)             | Discard for throughput. No interval shows a gain. The change preserved the original exception in a separate rule entry test.                   |
| [Store each rule ID beside its occurrence](parser-runtime/discarded/rule-state/interleaved.md)                              | Discard this layout. It improved CSS across all four modes, but JSON CST throughput fell 1.34% with recovery off.                              |
| [Read the current rule ID from the stack on demand](parser-runtime/discarded/rule-state/read-current.md)                    | Keep the cached ID. All 12 intervals show a loss with the getter.                                                                              |
| [Skip a repeated occurrence at the same depth](parser-runtime/discarded/rule-state/skip-write.md)                           | Keep the unconditional assignment. The candidate lost 69 of 72 pairs despite fewer writes.                                                     |
| [Move successful rule cleanup outside the finally block](parser-runtime/discarded/rule-state/success-cleanup.md)            | Keep the original cleanup. All parse intervals include zero. The JSON CST result changed direction with recovery.                              |
| [Store the next token index](parser-runtime/discarded/token-access/next-index.md)                                           | Keep the current token index. The candidate median fell in all 12 comparisons.                                                                 |

### December 18 measurements

The reference build passed 794 package tests. Its SHA-256 digest matched the `13.4.0` bundle in the [measurement method](#measurement-method).
The investigation used the same hardware, tools, inputs and statistical method.
Every candidate ran the package tests, the 144 input comparisons and the 48 action and CST cases before timing.
Each comparison used a separate sample. Each row gives the median throughput change and its 95% bootstrap interval.
Six pairs help select ideas for further tests. Small gains can also occur with identical bundles.
The measurements used one benchmark comparison at a time. Other activity on the host can affect a pair.
During the last CST experiment, some documentation work and fixture tests ran alongside the benchmark.
The three fixtures passed TypeScript compilation in a separate directory. Each fixture patch reproduced the corresponding benchmark sources byte for byte.

The host ran on battery power during the initial controls. A JSON reference process fell to 8,890 documents per second with recovery on.
Other reference processes in that comparison exceeded 19,500. The ECMA5 `cst` control also showed large variation with recovery on.
The tables include all pairs.
The host switched to AC power during the first experiments. A worker failed to load `acorn` during the rule stack experiment.
After dependency installation, the run repeated the incomplete ECMA5 comparison from the start. It retained the complete JSON and CSS results.
The remaining builds ran the same local TypeScript, esbuild and Mocha commands directly. The reference digest stayed the same.
One ECMA5 worker exited in the first pair of a [construction repeat](parser-runtime/for-human-eval/error-recovery/assign-defined.md).
It gave no diagnostic. Three direct runs of the same worker finished all nine batches.
The repeat restarted from the first pair. The totals include only complete comparisons.

The new CPU profiles used the same sampling method as the [previous profiles](#where-the-parser-spent-time).
The rule wrapper accounted for 18.12% of JSON samples, 20.12% of CSS samples and 17.88% of ECMA5 samples in `parse` mode.
The garbage collector accounted for 29.49% of samples in one ECMA5 `cst` profile. A profile can change garbage collection behavior.

#### Optional decisions

A separate test compared 1,017 path sets with `master`. The test used 17 fixed sets and 1,000 generated sets with seed 18273.
Each set ran with 129 possible first tokens. These included EOF and members of overlapping categories.
The test ran with dynamic tokens on and off.
The 262,386 comparisons included empty paths, repeated types, category members and paths with two tokens.
The test compared the boolean results from `buildSingleAlternativeLookaheadFunction`.

#### Invalid inputs

Only rows with a `colon-` or `prefix-` label use invalid input. Both cases use recovery.
The [benchmark fixture](fixtures/recovery-inputs.diff) changes the worker and the error count test in a separate copy of `benchmarks/nodejs-parser`.
The candidate and reference use the same fixture. The fixture does not change the parser.

- `colon`: After lexing, remove every 13th token with the image `:`. Start the count at one.
- `prefix`: Keep the first half of the token vector. Round the length down.

| Grammar | Tokens with missing colons | Errors | Tokens in first half | Errors |
| ------- | -------------------------: | -----: | -------------------: | -----: |
| JSON    |                      2,902 |     47 |                1,474 |      1 |
| CSS     |                      3,214 |     25 |                1,617 |      1 |
| ECMA5   |                      9,420 |     22 |                4,721 |      1 |

Before timing, the worker requires the expected error count and a complete parse.
The comparison covers the tokens, the result, insertion flags, error names, messages, contexts and resynchronization tokens.
During timing, each parse must return the same error count. The timing excludes the change to the input.
The `screen` and `repeat` labels without a prefix use the original valid input.
Each report gives the commands to apply and remove the fixture in a temporary checkout.

#### Recovery comparisons

An additional test used 39 successive inputs per parser. The test covered both parser types and all three grammars with recovery on.
The 234 parses produced 3,794 parser errors. Fourteen parses also threw exceptions.
The comparison included each CST, error details, exception names and messages, and the final token position.
It also tested input token identity and order.

1. Remove every 13th colon with each of the 13 possible starting positions.
2. Keep the first `i/16` of the tokens for each `i` from 1 through 15. Round down.
3. Remove every `n`th token for `n` in `17, 37, 53, 79, 101, 137, 173, 257`.
4. Parse the full input, the first colon case and the full input again.

#### Grammar paths

The grammar path test used each benchmark rule as an entry point. It followed calls to a depth of four rules.
For each terminal path, the test compared the possible next token types in order.
It also compared each resynchronization key and its token types after grammar analysis.

| Grammar | Terminal paths | Resynchronization keys |
| ------- | -------------: | ---------------------: |
| JSON    |            198 |                      9 |
| CSS     |            428 |                     38 |
| ECMA5   |          3,740 |                    117 |

The test covered 4,366 paths and 164 keys. The results use token names because each bundle assigns its own numeric IDs.

#### Repetition gates

A separate test ran 384 cases with `MANY` and `AT_LEAST_ONE`.
It used 12 inputs, four gate behaviors, both parser types and both recovery modes.
The gates threw an exception or allowed zero, one or up to 100 tokens.
The test compared the order of gates, lookahead calls and actions. It also compared CSTs, exceptions, parser errors and final positions.

#### Occurrence indexes

Each of 12 rules used `option`, `or`, `many` and `atLeastOne` with the same occurrence index.
Two rules used each index from the list `0, 1, 9, 10, 55, 255`. The two rules reversed their token roles.
The test used four valid inputs per rule and both parser types with recovery on and off.
All 192 parses had to consume the full input without an error.

#### Decision cache size

The test ran `preComputeLookaheadFunctions` on the same grammar with new tables each time.
A custom strategy returned the same function for every decision. This isolated the containers from the function bodies.
Each sample included the six tables and one array of references to them.
The sparse case used 256 rules. Rule `i` had one `OPTION` at occurrence `i`.

| Layout                                                                               | JSON, KiB | CSS, KiB | ECMA5, KiB | Sparse, KiB |
| ------------------------------------------------------------------------------------ | --------: | -------: | ---------: | ----------: |
| Reference                                                                            |      1.85 |     7.69 |      12.34 |      428.70 |
| [Occurrence first](parser-runtime/for-human-eval/decision-cache/occurrence-first.md) |      1.32 |     4.28 |       6.37 |      428.74 |
| [Flat array](parser-runtime/discarded/decision-cache/flat-array.md)                  |      0.78 |     4.02 |       6.99 |       12.22 |
| [Guarded key](parser-runtime/discarded/decision-cache/guarded-key.md)                |      0.92 |     4.15 |       7.13 |       12.42 |

The table gives the median of six new Node.js processes with `--expose-gc`.
Each process built 200 warmup sets and kept 2,048 sets per benchmark grammar. The sparse case used 60 warmup sets and kept 128 sets.
The estimate divides the increase in `heapUsed` after garbage collection by the number of retained sets.

#### CST locations

The [location fixture](fixtures/cst-locations.diff) changes the benchmark worker in a temporary checkout.
It supplies `nodeLocationTracking` to `CstParser` in both builds. The worker requires a root location and compares the trees before timing.
The fixture uses the original inputs, lexers and timer.

- `onlyOffset-` rows request `onlyOffset`.
- `full-` rows request `full`.
- Other rows use the default value `none`.

The JSON and CSS lexers supply only the start offset. The ECMA5 lexer supplies both offsets and line numbers.
None of the three lexers supply columns. The `full` results measure the parser mode with these tokens.

ECMA5 showed high variation with full locations and recovery on. The identical bundles gave a 95% interval of −29.43% to +1.72% over 24 pairs.
A separate trace used `--trace-gc --trace-deopt` on ten reference workers. It counted events from startup through process exit.
Four workers recorded one `Mark-Compact` each and processed 405–412 documents per second.
The other six recorded 12–14 each and processed 234–307 documents per second.
These rates divide the document count by the total time across the nine batches. The trace does not establish the cause.

#### Location comparisons

The location test placed empty rules before, between and after two tokens. The first token was optional.
It compared property names, location values and the `enumerable` flag during grammar actions.
It also compared the resulting tree, error details and final position.

The 768 cases used these variations:

- The three location modes and three spellings with different capitalization.
- Both recovery modes and `maxLookahead` values 1 and 3.
- Eight token sequences with start offsets of −1, 0, 71 and 10,000,000,000.

#### Retained trees

The heap test reused one token vector and a parser with recovery off. Each process ran 200 warmup parses.
It kept 100 trees for JSON, 48 for CSS or 12 for ECMA5.
The test called `global.gc()` twice before and after the parses that produced these trees.
It divided the change in `heapUsed` by the number of trees.
Each estimate gives the median of six new processes per build with `--expose-gc`. The starting build alternated.
These estimates exclude the token vector. They measure retained heap space on this V8 build.

#### CST reuse

Each benchmark parser ran seven times with each location mode and both recovery modes.
The test alternated four complete inputs with the first half, the missing-colon input and an empty input.
It compared the 126 results with the reference. The comparison included tree content, parser errors and the end position.
The test also required all of the following:

- Each parse restored the input tokens and left the CST stack empty.
- No two returned nodes shared a child dictionary, child array or location object.
- The hashes of the earlier trees stayed the same after the last parse.

The stack test used `%DebugPrint` with `--allow-natives-syntax` after 128 valid parses with recovery off.
Each cell gives the backing array capacity before and after the next input assignment. The stack length was zero at both points.

| Reset                                                                          |    JSON |     CSS |     ECMA5 |
| ------------------------------------------------------------------------------ | ------: | ------: | --------: |
| Reference                                                                      |  17 → 0 |  17 → 0 |   140 → 0 |
| [Clear without a guard](parser-runtime/discarded/cst-stack/truncate.md)        |  17 → 0 |  17 → 0 |   140 → 0 |
| [Keep an empty array](parser-runtime/discarded/cst-stack/keep-empty.md)        | 17 → 17 | 17 → 17 | 158 → 158 |
| [Clear with an array guard](parser-runtime/discarded/cst-stack/clear-array.md) |  17 → 0 |  17 → 0 |   140 → 0 |

The reference replaced the array at reset. Each candidate kept the same array object across 32 valid parses per grammar.
The capacity values describe this V8 build. They do not measure total allocations.

#### Parser properties

The property probe used V8's `%DebugPrint` with `--allow-natives-syntax` after 100 valid parses with recovery off.
Each cell gives the number of slots inside the parser and the length of its separate property array.

| Registration                                                                     |    JSON |     CSS |   ECMA5 |
| -------------------------------------------------------------------------------- | ------: | ------: | ------: |
| Reference                                                                        |  0 / 57 |  0 / 80 | 0 / 117 |
| [Early fast properties](parser-init/discarded/parser-layout/early-properties.md) | 16 / 41 | 16 / 64 | 21 / 96 |
| [Rule descriptors](parser-init/discarded/parser-layout/rule-descriptor.md)       | 16 / 41 | 16 / 64 | 21 / 96 |
| [After recording](parser-init/for-human-eval/parser-layout/after-recording.md)   |  0 / 57 |  0 / 80 | 0 / 117 |

The registration test created two instances per class for both parser types with recovery on and off.
The grammars had 1, 2, 10, 40, 100 or 300 rules. Each grammar used `OVERRIDE_RULE` for the first rule.
The test compared the 48 sets of enumerable property names with the reference.
It also examined the prototypes, the grammar size, 3,624 rule calls, their output and each rule descriptor.

The 24 property cases covered new and existing names, nonenumerable fields, read-only fields and own or inherited setters.
The test used both parser types with recovery on and off.

#### Parser construction

The standard throughput benchmark excludes construction. A separate measurement used each grammar's `createParser` and a fixed vocabulary.
It included grammar analysis. Each worker created an embedded parser with recovery off.

1. Measure the first call after the imports and vocabulary creation.
2. Create 30 more parsers for warmup.
3. Measure nine batches of 15 new parsers. Divide each duration by 15.
4. Take the median for each worker.

Each build ran in six new Node.js processes per grammar. The starting build rotated between runs.
Each cell gives two medians across processes: the first call in milliseconds and the warm call in microseconds.
These timings help identify setup costs. They have no paired intervals.

| Registration                                                                     |    JSON, ms / µs |     CSS, ms / µs |    ECMA5, ms / µs |
| -------------------------------------------------------------------------------- | ---------------: | ---------------: | ----------------: |
| Reference                                                                        | 4.567 / 1,422.13 | 8.315 / 2,444.66 | 13.690 / 5,139.73 |
| [Early fast properties](parser-init/discarded/parser-layout/early-properties.md) | 4.650 / 1,431.76 | 8.401 / 2,490.74 | 14.213 / 5,310.71 |
| [Rule descriptors](parser-init/discarded/parser-layout/rule-descriptor.md)       | 4.590 / 1,426.92 | 8.350 / 2,512.19 | 13.738 / 5,257.88 |
| Reference, second run                                                            | 4.577 / 1,433.63 | 8.319 / 2,472.39 | 13.615 / 5,153.93 |
| [After recording](parser-init/for-human-eval/parser-layout/after-recording.md)   |   3.483 / 249.64 |   7.104 / 972.05 | 11.977 / 3,285.23 |

#### New parser per document

Only rows with a `fresh-` label use the [construction fixture](fixtures/new-parser.diff).
It creates a parser instance inside the loop before each input assignment. Each worker reuses the class, vocabulary and token vector.
The timer includes grammar analysis and input assignment. It also includes the parse and the error count. The unit remains documents per second.
These measurements describe applications that instantiate a parser for each document.
The standard rows measure applications that reuse a parser.

#### Grammar recording

The recording test covered 89 temporary methods on each parser.
It examined all numbered DSL methods and the six methods that accept an occurrence argument.
It also examined `ACTION`, `BACKTRACK` and `LA`.
Each parser type used both recovery modes. The test ran once with a normal rule and once with an exception during recording.
These eight cases compared the temporary methods with the prototype methods.
They also examined the prototype and own properties after recording. Each successful case executed the action once during a parse.

#### Resynchronization

A recursive grammar tested depths 1, 2, 5, 25, 80 and 160. Each level expected an opening token, a nested expression or a leaf, and a closing token.
The eight endings included valid input and incomplete input.
They also included a category member, an explicit EOF token and unexpected tokens.
The test used both parser types, `maxLookahead` values 1 and 3, and both values of `resyncEnabled` for the nested rule.

The 384 recursive cases and three half documents gave 387 comparisons.
The test compared results, error details, resynchronization tokens, exceptions and final positions. It also examined the input order and identity.

#### Identical bundles

| Run             | Scenario | Recovery | Pairs | Grammar | Reference docs/s | Candidate docs/s |   Change |       95% interval |  Wins |
| --------------- | -------- | -------- | ----: | ------- | ---------------: | ---------------: | -------: | -----------------: | ----: |
| initial         | parse    | off      |     6 | JSON    |        19,962.28 |        20,103.82 |   +0.28% |   −0.29% to +1.65% |   4/6 |
| initial         | parse    | off      |     6 | CSS     |         5,946.40 |         5,972.77 |   +0.04% |   −1.28% to +1.47% |   4/6 |
| initial         | parse    | off      |     6 | ECMA5   |           916.00 |           919.83 |   +0.42% |   −0.59% to +1.98% |   4/6 |
| initial         | parse    | on       |     6 | JSON    |        19,796.23 |        19,890.18 |   +0.56% |  +0.15% to +60.01% |   6/6 |
| initial         | parse    | on       |     6 | CSS     |         5,512.16 |         5,585.85 |   +1.14% |   −1.84% to +2.88% |   4/6 |
| initial         | parse    | on       |     6 | ECMA5   |           852.15 |           856.49 |   +1.42% |   −0.24% to +2.52% |   4/6 |
| initial         | cst      | off      |     6 | JSON    |         5,739.27 |         5,720.26 |   +0.24% |   −4.01% to +1.83% |   3/6 |
| initial         | cst      | off      |     6 | CSS     |         2,436.61 |         2,439.19 |   −0.23% |   −2.60% to +4.17% |   2/6 |
| initial         | cst      | off      |     6 | ECMA5   |           436.25 |           435.52 |   −0.84% |   −7.18% to +1.95% |   2/6 |
| initial         | cst      | on       |     6 | JSON    |         5,806.20 |         5,670.40 |   −2.84% |  −10.70% to +0.24% |   1/6 |
| initial         | cst      | on       |     6 | CSS     |         2,416.99 |         2,425.60 |   +0.67% |   −1.34% to +5.18% |   4/6 |
| initial         | cst      | on       |     6 | ECMA5   |           357.03 |           434.70 |   +0.50% |  −7.74% to +63.06% |   3/6 |
| ac              | parse    | off      |     6 | JSON    |        20,904.66 |        20,843.92 |   −0.35% |   −0.60% to −0.18% |   0/6 |
| ac              | parse    | off      |     6 | CSS     |         6,146.39 |         6,166.09 |   +0.45% |   +0.04% to +2.32% |   5/6 |
| ac              | parse    | off      |     6 | ECMA5   |           937.81 |           941.86 |   +0.59% |   −0.30% to +1.89% |   5/6 |
| ac              | parse    | on       |     6 | JSON    |        20,375.93 |        20,427.01 |   +0.23% |   −7.71% to +0.62% |   4/6 |
| ac              | parse    | on       |     6 | CSS     |         5,812.50 |         5,832.83 |   +0.04% |   −0.38% to +1.18% |   4/6 |
| ac              | parse    | on       |     6 | ECMA5   |           905.89 |           901.90 |   −0.48% |   −1.04% to +0.65% |   3/6 |
| ac              | cst      | off      |     6 | JSON    |         5,997.39 |         6,035.85 |   +0.57% |   +0.04% to +1.03% |   5/6 |
| ac              | cst      | off      |     6 | CSS     |         2,568.65 |         2,583.98 |   +0.47% |   −0.41% to +2.31% |   3/6 |
| ac              | cst      | off      |     6 | ECMA5   |           469.55 |           469.98 |   +0.07% |   −1.19% to +0.41% |   4/6 |
| ac              | cst      | on       |     6 | JSON    |         5,961.40 |         6,007.14 |   +0.61% |   −1.05% to +1.92% |   3/6 |
| ac              | cst      | on       |     6 | CSS     |         2,546.01 |         2,545.94 |   −0.11% |   −0.71% to +1.17% |   3/6 |
| ac              | cst      | on       |     6 | ECMA5   |           460.80 |           460.92 |   +0.07% | −19.40% to +27.75% |   5/6 |
| calibrate       | parse    | off      |    24 | JSON    |        20,399.67 |        20,409.89 | −0.0009% |   −0.31% to +0.32% | 12/24 |
| calibrate       | parse    | off      |    24 | CSS     |         6,189.81 |         6,194.23 |   +0.06% |   −0.23% to +0.34% | 15/24 |
| calibrate       | parse    | off      |    24 | ECMA5   |           946.96 |           947.25 |   +0.14% |   −0.30% to +0.51% | 14/24 |
| colon-control   | parse    | on       |     6 | JSON    |           930.29 |           933.37 |   +0.06% |   −0.27% to +0.80% |   4/6 |
| colon-control   | parse    | on       |     6 | CSS     |         1,242.73 |         1,249.59 |   +0.83% |   −1.13% to +1.30% |   4/6 |
| colon-control   | parse    | on       |     6 | ECMA5   |           368.41 |           367.40 |   −0.20% |   −0.90% to +0.19% |   2/6 |
| colon-control   | cst      | on       |     6 | JSON    |           804.23 |           802.34 |   −0.31% |   −3.26% to +1.38% |   2/6 |
| colon-control   | cst      | on       |     6 | CSS     |           918.11 |           918.96 |   −0.09% |   −7.39% to +0.80% |   3/6 |
| colon-control   | cst      | on       |     6 | ECMA5   |           205.67 |           205.54 |   −0.43% |   −1.90% to +1.82% |   2/6 |
| prefix-control  | parse    | on       |     6 | JSON    |        20,974.13 |        21,029.37 |   +0.18% |   −0.29% to +1.06% |   4/6 |
| prefix-control  | parse    | on       |     6 | CSS     |         6,927.17 |         6,889.46 |   −0.77% |   −2.73% to −0.14% |   0/6 |
| prefix-control  | parse    | on       |     6 | ECMA5   |         1,136.41 |         1,140.53 |   +0.25% |   −0.78% to +1.03% |   4/6 |
| prefix-control  | cst      | on       |     6 | JSON    |         9,246.93 |         9,244.84 |   −0.11% |   −2.29% to +1.02% |   3/6 |
| prefix-control  | cst      | on       |     6 | CSS     |         3,891.50 |         3,927.41 |   +0.49% |   +0.26% to +1.27% |   6/6 |
| prefix-control  | cst      | on       |     6 | ECMA5   |           687.14 |           684.08 |   −0.09% |   −1.43% to +1.65% |   3/6 |
| calibrate       | parse    | on       |    24 | JSON    |        20,629.88 |        20,610.97 |   −0.10% |   −0.25% to +0.29% |  9/24 |
| calibrate       | parse    | on       |    24 | CSS     |         5,887.73 |         5,894.02 |   +0.15% |   −0.42% to +0.90% | 13/24 |
| calibrate       | parse    | on       |    24 | ECMA5   |           912.75 |           912.17 |   −0.03% |   −0.33% to +0.34% | 12/24 |
| calibrate       | cst      | on       |    24 | JSON    |         6,048.51 |         6,041.82 |   +0.03% |   −0.71% to +0.62% | 12/24 |
| calibrate       | cst      | on       |    24 | CSS     |         2,562.52 |         2,559.45 |   +0.16% |   −0.45% to +0.33% | 13/24 |
| calibrate       | cst      | on       |    24 | ECMA5   |           464.91 |           466.14 |   +0.27% |   −0.45% to +0.57% | 14/24 |
| calibrate       | cst      | off      |    24 | JSON    |         6,027.80 |         6,025.04 |   +0.03% |   −0.27% to +0.51% | 13/24 |
| calibrate       | cst      | off      |    24 | CSS     |         2,599.96 |         2,598.07 |   −0.04% |   −0.55% to +0.26% | 10/24 |
| calibrate       | cst      | off      |    24 | ECMA5   |           473.01 |           472.27 |   −0.14% |   −0.56% to +0.48% | 10/24 |
| colon-calibrate | cst      | on       |    24 | JSON    |           797.27 |           796.40 |   +0.11% |   −0.78% to +1.05% | 13/24 |
| colon-calibrate | cst      | on       |    24 | CSS     |           912.56 |           916.43 |   +0.14% |   −0.28% to +0.84% | 13/24 |
| colon-calibrate | cst      | on       |    24 | ECMA5   |           204.72 |           203.79 |   −0.30% |   −1.61% to +1.20% | 12/24 |
| colon-long      | cst      | on       |    16 | ECMA5   |           203.84 |           202.80 |   −0.44% |   −3.12% to +0.40% |  5/16 |
| colon-calibrate | parse    | on       |    24 | JSON    |           917.01 |           917.00 |   −0.33% |   −0.60% to +0.33% |  9/24 |
| colon-calibrate | parse    | on       |    24 | CSS     |         1,234.51 |         1,234.34 | −0.0036% |   −0.36% to +0.38% | 12/24 |
| colon-calibrate | parse    | on       |    24 | ECMA5   |           364.14 |           364.76 |   +0.06% |   −0.09% to +0.57% | 13/24 |
| long            | cst      | off      |    24 | JSON    |         6,078.26 |         6,057.18 |   −0.29% |   −0.80% to +0.28% |  8/24 |
| full-repeat     | cst      | on       |    24 | ECMA5   |           292.89 |           285.63 |   −1.05% |  −29.43% to +1.72% | 11/24 |
| fresh-screen    | parse    | off      |     6 | JSON    |           591.86 |           591.84 |   −0.77% |   −1.62% to +2.11% |   2/6 |
| fresh-screen    | parse    | off      |     6 | CSS     |           305.34 |           305.01 |   +0.03% |   −0.98% to +0.82% |   3/6 |
| fresh-screen    | parse    | off      |     6 | ECMA5   |            94.80 |            94.77 |   +0.21% |   −0.39% to +1.75% |   5/6 |
| fresh-screen    | parse    | on       |     6 | JSON    |           585.33 |           577.85 |   −0.83% |   −2.68% to +0.09% |   2/6 |
| fresh-screen    | parse    | on       |     6 | CSS     |           284.87 |           283.73 |   −0.19% |   −0.74% to +0.52% |   1/6 |
| fresh-screen    | parse    | on       |     6 | ECMA5   |            90.50 |            90.91 |   +0.64% |   −0.91% to +1.52% |   5/6 |
| fresh-screen    | cst      | off      |     6 | JSON    |           509.00 |           505.12 |   −0.64% |   −1.99% to +0.98% |   1/6 |
| fresh-screen    | cst      | off      |     6 | CSS     |           265.57 |           266.31 |   +0.33% |   −0.53% to +0.86% |   4/6 |
| fresh-screen    | cst      | off      |     6 | ECMA5   |            78.88 |            78.46 |   −0.95% |   −3.18% to +2.27% |   2/6 |
| fresh-screen    | cst      | on       |     6 | JSON    |           496.44 |           495.21 |   −0.07% |   −0.90% to +1.47% |   3/6 |
| fresh-screen    | cst      | on       |     6 | CSS     |           248.76 |           248.80 |   −0.34% |   −0.82% to +1.13% |   2/6 |
| fresh-screen    | cst      | on       |     6 | ECMA5   |            75.74 |            75.52 |   −0.26% |   −1.87% to +1.11% |   2/6 |
| long            | cst      | off      |    24 | CSS     |         2,605.04 |         2,604.14 |   −0.15% |   −0.44% to +0.44% | 10/24 |
| long            | cst      | on       |    24 | CSS     |         2,566.82 |         2,564.13 |   −0.07% |   −0.36% to +0.43% | 11/24 |
| full-long       | cst      | on       |    16 | ECMA5   |           403.96 |           290.56 |   +0.26% |  −28.48% to +1.25% |  9/16 |

<details>
<summary>Reproduce these controls from the repository root</summary>

```sh
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --grammar json --rounds 24 --warmup-ms 900 --batch-ms 200 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --grammar css --rounds 24 --warmup-ms 900 --batch-ms 200 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --grammar css --rounds 24 --warmup-ms 900 --batch-ms 200 --batches 9
cd ../..
git apply benchmarks/investigations/fixtures/recovery-inputs.diff
cd benchmarks/nodejs-parser
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=prefix bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --grammar ecma5 --rounds 16 --warmup-ms 1200 --batch-ms 240 --batches 9
DAMAGE=colon bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --recovery-enabled --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/recovery-inputs.diff
git apply benchmarks/investigations/fixtures/cst-locations.diff
cd benchmarks/nodejs-parser
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --grammar ecma5 --rounds 24 --warmup-ms 300 --batch-ms 80 --batches 9
LOCATION=full bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --grammar ecma5 --rounds 16 --warmup-ms 900 --batch-ms 200 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/cst-locations.diff
git apply benchmarks/investigations/fixtures/new-parser.diff
cd benchmarks/nodejs-parser
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --recovery-enabled --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
cd ../..
git apply -R benchmarks/investigations/fixtures/new-parser.diff
```

</details>

## December 17 investigation

The one-hour investigation started at 20:33:11 UTC on 17 December 2026.
The experiments compared 32 separate patches with Chevrotain `13.4.0`.
The study used 1,140 paired rounds across all grammars, scenarios, and controls.
Each [six-round experiment](#six-round-experiments) includes the source patch and the measurements.

## Experiment status

The December 17 investigation identified five runtime experiments [for human evaluation](parser-runtime/for-human-eval/):

- [Evaluate an OPTION gate directly](parser-runtime/for-human-eval/option-gate/early-return.md)
- [Read each CST child list once](parser-runtime/for-human-eval/cst-children/reuse-list.md)
- [Restore the caller from a local variable](parser-runtime/for-human-eval/rule-state/caller.md)
- [Invoke a nested grammar action directly](parser-runtime/for-human-eval/rule-arguments/inline-action.md) — investigate the slowdown with recovery on.
- [Keep the parent CST node in the rule wrapper](parser-runtime/for-human-eval/cst-children/parent.md) — **deferred** because reset overwrites a rule named `CST_NODE`.

The other 27 [runtime experiments from December 17](parser-runtime/discarded/) include all combinations and the lookahead variants.
The reports retain the original results and decisions. The folders indicate the current priorities.

## Combined result

**Hold the combined patch.** With recovery on, the embedded parser lost all 24 rounds on JSON and CSS.
Throughput fell 8.04% on JSON and 2.82% on CSS.
The 95% intervals were −8.35% to −7.80% and −3.08% to −2.36%, respectively.

The [combined patch](parser-runtime/discarded/combined/symbol-and-lookahead.patch) improved ECMA5 throughput by **37.60%** with recovery off in `parse` mode.
The 95% interval was +37.06% to +38.06%. The same patch improved JSON and CSS in all 24 rounds.

The table shows the median change in documents per second over 24 paired rounds per cell.
The [experiment report](parser-runtime/discarded/combined/symbol-and-lookahead.md) gives the rates, confidence intervals, and results for each round.

| Scenario | Recovery |   JSON |    CSS |   ECMA5 |
| -------- | -------- | -----: | -----: | ------: |
| `parse`  | Off      | +9.67% | +7.11% | +37.60% |
| `cst`    | Off      | +2.65% | +2.94% | +16.05% |
| `parse`  | On       | −8.04% | −2.82% | +21.72% |
| `cst`    | On       | +3.62% | +3.13% | +15.19% |

The timed runs used valid input in both recovery modes.
The [input comparisons](#input-comparisons) tested invalid input separately.

Two six-round tests narrowed down the regression with recovery on:

- The [direct action alone](parser-runtime/for-human-eval/rule-arguments/inline-action.md) reproduced the JSON loss at −8.27% (−8.62% to −7.55%).
- The [bounded table and gate](parser-runtime/discarded/combined/bounded-table-and-gate.md) gained 26.60% on ECMA5 (+25.77% to +27.08%). The JSON and CSS intervals included zero.

The direct action test covered only JSON with recovery on. The cause of the CSS regression remains open.

The patch combines the direct subrule call, bounded lookahead table, direct `OPTION` gate, and two changes to CST construction.
Each percentage above comes from a comparison of the complete patch against the reference.
The effects of the individual changes can overlap.

The patch uses a symbol to avoid a conflict with a rule named `CST_NODE`.
It removes the internal `CST_STACK` array. Examine extensions that use this array before adoption.

A clean Turbo build of the [combined patch](parser-runtime/discarded/combined/symbol-and-lookahead.patch) reproduced the SHA-256 digest of the measured bundle.
The rebuilt package passed 800 tests. See [Reproduce a comparison](#reproduce-a-comparison) for the build and benchmark commands.

## Individual changes

Two changes improved throughput over 24 paired rounds in `parse` mode with recovery off.

| Change                                                                                                   |    JSON |    CSS |   ECMA5 |
| -------------------------------------------------------------------------------------------------------- | ------: | -----: | ------: |
| [Invoke a nested grammar action directly](parser-runtime/for-human-eval/rule-arguments/inline-action.md) | +10.31% | +6.44% |  +7.15% |
| [Bounded two-token table](parser-runtime/discarded/alternative-lookahead/bounded-table.md)               |  −0.13% | −0.02% | +20.63% |

The direct call won all 72 comparisons. This path requires an embedded parser, no recovery, and no explicit subrule options.
The [change to `call` alone](parser-runtime/discarded/rule-arguments/subrule-call.md) lost all six CSS rounds.
The direct action also removes the nested wrapper and its error handler from the common path.

The [bounded table](parser-runtime/discarded/alternative-lookahead/bounded-table.patch) won all 24 ECMA5 comparisons. The 95% interval was +19.89% to +21.09%.
The JSON and CSS intervals included zero.
ECMA5 used 41,003 calls to `LA_FAST` per document with the table. The reference used 82,867 calls.
The table used about [47 KiB of extra heap](#cost-of-lookahead-tables) for three decisions in a separate measurement.

The largest regression came from [using a Set for optional lookahead](parser-runtime/discarded/optional-lookahead/set.md).
CSS lost 10.18% and ECMA5 lost 8.12% over six rounds.

## Measurement method

The reference was Chevrotain `13.4.0` at commit `987bda1e41245d50ee0cbccef1e9e9c14a82063e`.
The clean build and the npm bundle had the same SHA-256 digest:
`35536e1d53c10ffb384b72072727711bf700db421bb7cf15343538a760b61860`.

The host used an Apple M1 Max, Darwin 25.6.0 (arm64), Node.js 24.22.1, V8 13.6.233.17-node.58, and Bun 1.3.11.
Each experiment started from the same commit in a temporary checkout.
TypeScript compiled the package. The `bundle:esm:regular` script produced the candidate bundle.
Each patch passed the package tests before the timed comparison.
Each report gives the test count and the SHA-256 digest of the candidate bundle.

The experiments used [`run`](../nodejs-parser/src/runner.ts) and [`summarize`](../nodejs-parser/src/statistics.ts) directly with fixed copies of the bundles.
The comparisons ran one at a time. The six-round tests and the 24-round tests used separate samples.
The commands in each report use the equivalent [benchmark CLI](../nodejs-parser/README.md).

- Each round ran each build in a separate Node.js process. The starting build alternated.
- Each process used a 300 ms warmup and nine batches of at least 80 ms each.
- The timer covered input assignment, the parse, and the error count. It excluded lexing, grammar construction, and warmup.
- `parse` used `EmbeddedActionsParser`. `cst` used `CstParser` to construct a concrete syntax tree (CST).
- Each worker tested for errors and complete input consumption before timing. It compared token content and the result with the reference.

Each process produced a median time per document from the nine batches.
Each pair gave a throughput change of `100 × (reference time / candidate time − 1)` percent.
The reported change is the median of these paired changes. The two document rates use separate medians.
The 95% interval uses 10,000 bootstrap samples of the paired changes with seed 42.
Positive changes indicate higher throughput. An interval that includes zero leaves the direction uncertain.
The intervals describe individual comparisons. They include no correction for multiple comparisons.
The repository benchmark uses one input per grammar. Results apply to these inputs on this host.

| Grammar | Input                                                | Parser                                           |
| ------- | ---------------------------------------------------- | ------------------------------------------------ |
| JSON    | [31kib.json](../grammars/src/json/inputs/31kib.json) | [JSON grammar](../grammars/src/json/parser.ts)   |
| CSS     | [14kib.css](../grammars/src/css/inputs/14kib.css)    | [CSS grammar](../grammars/src/css/parser.ts)     |
| ECMA5   | [benchmark.js 2.1.4](../grammars/src/ecma5/index.ts) | [ECMA5 grammar](../grammars/src/ecma5/parser.ts) |

## Control: identical bundles

Each row covers six paired rounds with recovery off.

| Scenario | Grammar | Reference docs/s | Candidate docs/s | Change |     95% interval | Wins |
| -------- | ------- | ---------------: | ---------------: | -----: | ---------------: | ---: |
| `parse`  | JSON    |           21,032 |           21,025 | +0.25% | −0.60% to +2.22% |  4/6 |
| `parse`  | CSS     |            6,255 |            6,244 | −0.24% | −1.22% to +0.23% |  1/6 |
| `parse`  | ECMA5   |              951 |              955 | −0.26% | −1.41% to +1.44% |  2/6 |
| `cst`    | JSON    |            6,006 |            6,072 | +1.07% | +0.07% to +3.39% |  5/6 |
| `cst`    | CSS     |            2,569 |            2,599 | +1.76% | −0.85% to +4.15% |  4/6 |
| `cst`    | ECMA5   |              470 |              468 | −0.11% | −1.20% to +1.33% |  2/6 |

The JSON `cst` interval excluded zero for identical code. Six rounds can help select experiments for longer runs.
Small changes in a single run can come from measurement noise.

To reproduce the control, run these commands from `benchmarks/nodejs-parser`:

```sh
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario parse --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
bun run benchmark --baseline 13.4.0 --candidate 13.4.0 --scenario cst --rounds 6 --warmup-ms 300 --batch-ms 80 --batches 9
```

## Where the parser spent time

The Node.js CPU profiler sampled each grammar for 2.4 seconds after a 450 ms warmup.
The sampling interval was 200 µs. A separate parse counted calls per document.
V8 can attribute work from an inline function to its caller.

| `parse` | Tokens | Rule calls | Calls to `LA_FAST` | Rule wrapper samples | Multi-token `OR` samples |
| ------- | -----: | ---------: | -----------------: | -------------------: | -----------------------: |
| JSON    |  2,949 |      1,608 |              4,799 |               17.88% |                       0% |
| CSS     |  3,235 |      4,123 |              9,643 |               19.49% |                       0% |
| ECMA5   |  9,442 |     20,302 |             82,867 |               16.82% |                   18.49% |

The ECMA5 `Statement` decision alone made 39,730 calls to `LA_FAST` for 758 choices across 88 paths.
All its paths used one or two tokens. The JSON and CSS alternatives used one token.
The ECMA5 input exercised 2,711 `OPTION` gates. No input supplied explicit `ARGS` to `SUBRULE`.

The [corrected combination](parser-runtime/discarded/combined/symbol-and-lookahead.md) reduced the number of ECMA5 lookahead calls by 50.52%.
The `Statement` decision accounted for 92% of the reduction.

| ECMA5 decision       | Choices per document | Reference `LA_FAST` calls | Candidate `LA_FAST` calls |
| -------------------- | -------------------: | ------------------------: | ------------------------: |
| `Statement`          |                  758 |                    39,730 |                     1,206 |
| `SourceElements`     |                  367 |                     3,761 |                       421 |
| `PropertyAssignment` |                  248 |                       248 |                       248 |

The table left the number of lookahead calls unchanged in JSON and CSS.

The CST profiles attributed 15.17% of JSON samples to `addTerminalToCst`.
This function also accounted for 9.05% of CSS samples and 4.54% of ECMA5 samples.
The corresponding values for `addNoneTerminalToCst` were 4.13%, 6.50%, and 5.81%.

## Input comparisons

The extra tests ran outside the timer. Each candidate and the reference parsed 144 cases.
The cases covered three grammars and both scenarios with recovery on and off.
Each combination used the following 12 token vectors:

- An empty vector, the first token, the first half, and all tokens except the last.
- The full vector with another copy of the last token.
- Three vectors with one token removed at the start, midpoint, or penultimate position.
- Three vectors with one token repeated at the same positions.
- The full vector after all the other cases on the same parser.

The comparison covered the CST, the end position relative to EOF, error messages, rule stacks, error tokens, and exceptions.
The test also examined the length, order, and object identity of the input tokens after each parse.
The reference reported parser errors in 80 cases.
Four ECMA5 cases threw the grammar error `Missing semicolon after expression` after a repeated token.
The comparison required the same exception from each candidate.

The subrule tests used a small grammar with actions and labeled CST nodes for each candidate.
The tests ran with each location mode and with recovery on and off.
The 48 cases covered:

- An exception from an action and reuse of the same parser.
- Failed and successful backtracking before a nested call.
- Argument order, return values, token identity, and node locations.
- Redundant input and a token mismatch in the root rule.

The tests for the new lookahead indexes compared 1,000 sets of alternatives against the reference.
Each set used all 121 ordered pairs from 11 token types. These types included EOF and overlapping categories.
The generator used seed 13579. Every tenth set included an empty alternative. Every eleventh set enabled dynamic tokens.
The comparison examined the chosen alternative index. A missing match returned `undefined`.

### Table size limit

The boundary test counted calls to `LA_FAST` for `A B` and `A` in that order.
The categories had 15 and 30 members. Each category also matches its own token ID.
The estimate was `16 × 31 + 16 = 512` entries.
The input contained a member of `A` and an unrelated token `Z`.

The bounded table, bounded maps, and corrected combination all selected the second alternative in two calls.
The reference took three calls. A third alternative `Z` increased the estimate to 513 entries.
All four builds then took three calls. The original search also ran with predicates or dynamic tokens.

### Additional tests for the combined patch

The reference and the combined patch matched on 24,552 parses of short token vectors.
The parsers accepted 324 cases without errors and reported errors in 24,228 cases.
The comparison covered return values, CSTs, errors, token positions, and input preservation.

The tests used three grammars with these choices:

- `A B`, `A C`, or `D`, where `A` is a token category.
- `A B C`, `A B D`, or `D`, to exercise the search for longer paths.
- The first grammar with dynamic tokens and a new member of `A` after grammar analysis.

Each grammar allowed a final `D` under an `OPTION` gate.
The inputs covered all 341 vectors of length zero through four over four token types.
The tests used both gate results, each parser type, each recovery mode, and all three location modes.

## Nested input

A separate stress test parsed a zero inside nested JSON arrays.
Each process ran 3,000 warmup parses at depth 16. A binary search found the maximum depth before a stack overflow.
Three fresh processes per cell gave the same result on this host.

| Variant                                                                               | `parse` depth | `cst` depth |
| ------------------------------------------------------------------------------------- | ------------: | ----------: |
| Reference                                                                             |           781 |         781 |
| [Direct nested action](parser-runtime/for-human-eval/rule-arguments/inline-action.md) |         2,833 |       1,037 |
| [Action and local caller](parser-runtime/discarded/combined/action-and-caller.md)     |         2,710 |       1,037 |
| [CST symbol](parser-runtime/discarded/cst-children/symbol.md)                         |           781 |         781 |
| [Corrected combination](parser-runtime/discarded/combined/symbol-and-lookahead.md)    |         2,833 |       1,037 |

V8 compilation decisions can affect the depth even outside the changed branch.
These values apply to this stress test. They do not define supported nesting limits.

## Reproduce a comparison

1. Start from a clean checkout of `987bda1e` with a copy of `benchmarks/investigations/`.
2. Run `bun install` from the repository root.
3. From the root, run the command block in the experiment report.
4. After the build, run `bun run unit-tests --reporter dot` from `packages/chevrotain`.
5. Before the next experiment, run `git apply -R <patch-path>` from the repository root.

The CLI builds the local package before it starts the comparison.
The first run can require network access for the reference bundle and the ECMA5 input.
The CLI writes the raw batches to `benchmarks/nodejs-parser/results/`.

## Cost of lookahead tables

The table moves work into parser construction. The following measurements isolate `buildAlternativesLookAheadFunc` after path discovery.
They exclude grammar analysis and lexing.

| Implementation                                                                       | Three ECMA5 decisions, µs | Retained KiB | Broad category, µs | Retained KiB |
| ------------------------------------------------------------------------------------ | ------------------------: | -----------: | -----------------: | -----------: |
| Reference                                                                            |                      0.33 |         0.69 |               0.21 |         0.65 |
| [First token](parser-runtime/discarded/alternative-lookahead/first-token-index.md)   |                     18.05 |        30.12 |              11.95 |        13.36 |
| [Two-token table](parser-runtime/discarded/alternative-lookahead/two-token-table.md) |                     31.25 |        47.68 |              73.31 |        61.20 |
| [Bounded table](parser-runtime/discarded/alternative-lookahead/bounded-table.md)     |                     36.38 |        47.67 |               0.37 |         0.65 |
| [Bounded maps](parser-runtime/discarded/alternative-lookahead/bounded-map.md)        |                     37.03 |        22.46 |               0.36 |         0.65 |

Each ECMA5 set contained the paths for `PropertyAssignment`, `Statement`, and `SourceElements`.
The bounded table took 35.34 to 46.55 µs per set across the six processes.
The reference took 0.30 to 0.38 µs.

The second case used a category `C` with 64 members and an unrelated token `T`.
Its alternatives were `C C` and `C T`. Counting category IDs gives 4,290 possible entries.
Both bounded implementations used the original search in this case.

Each result is the median of six fresh Node.js processes with `--expose-gc`.
Each process built 200 warmup sets. It then kept 400 ECMA5 sets or 180 broad-category sets.
The heap estimate divides the change in `heapUsed` after garbage collection by the number of sets.
These estimates depend on V8 and the distribution of token IDs. The 512-entry limit applies to each decision.
The byte count can vary for the same number of entries.

## Six-round experiments

Each link opens a separate report with paired results, confidence intervals, and a source patch.
The tables show the median change in documents per second against `13.4.0`. All rows use recovery off.
The combined patches include their component changes. Apply only one patch to a clean base.

**Rejected** marks a correctness failure. The parser reset overwrote a rule named `CST_NODE` in both parser types.
The symbol variant preserves that rule. The tests for valid benchmark inputs alone did not detect the collision.

### Parsing

| Experiment                                                                                                         |    JSON |     CSS |   ECMA5 |
| ------------------------------------------------------------------------------------------------------------------ | ------: | ------: | ------: |
| [Skip the terminal CST hook](parser-runtime/discarded/cst-hooks/terminal.md)                                       |  −1.23% |  −0.30% |  +0.01% |
| [Skip the subrule CST hook](parser-runtime/discarded/cst-hooks/nonterminal.md)                                     |  −0.45% |  +0.47% |  −0.09% |
| [Call a subrule without arguments](parser-runtime/discarded/rule-arguments/subrule-call.md)                        |  +0.23% |  −1.31% |  +0.55% |
| [Skip recovery setup after repetition](parser-runtime/discarded/repetition-recovery/skip-arguments.md)             |  +0.55% |  −0.68% |  −0.46% |
| [Index two-token choices](parser-runtime/discarded/alternative-lookahead/two-token-table.md)                       |  −0.48% |  −0.31% | +20.17% |
| [Evaluate an OPTION gate directly](parser-runtime/for-human-eval/option-gate/early-return.md)                      |  +0.12% |  +0.71% |  +4.10% |
| [Call an action with an empty argument list](parser-runtime/discarded/rule-arguments/action-call.md)               |  +0.61% |  +0.36% |  −0.01% |
| [Pass the argument array through the rule wrapper](parser-runtime/discarded/rule-arguments/forward-array.md)       |  −0.17% |  −0.99% |  +0.09% |
| [Use an array for one-token choices](parser-runtime/discarded/alternative-lookahead/one-token-array.md)            |  +0.54% |  +0.07% |  +0.11% |
| [Combine the two-token table and gate](parser-runtime/discarded/combined/two-token-and-gate.md)                    |  −0.44% |  +1.12% | +29.18% |
| [Restore the caller from a local variable](parser-runtime/for-human-eval/rule-state/caller.md)                     |  +0.66% |  +1.18% |  +1.72% |
| [Return early from a subrule without options](parser-runtime/discarded/rule-arguments/early-subrule.md)            |  +0.71% |  +0.27% |  +0.71% |
| [Separate the MANY loop for a plain action](parser-runtime/discarded/repetition-recovery/many-loop.md)             |  +0.31% |  +0.56% |  −0.03% |
| [Invoke a nested action without its wrapper](parser-runtime/for-human-eval/rule-arguments/inline-action.md)        |  +9.72% |  +6.09% |  +8.21% |
| [Index paths by the first token](parser-runtime/discarded/alternative-lookahead/first-token-index.md)              |  −0.23% |  +0.10% | +17.93% |
| [Fill membership tables for optional productions](parser-runtime/discarded/optional-lookahead/dense-array.md)      |  +0.03% |  −0.22% |  +1.52% |
| [Forward the arguments object](parser-runtime/discarded/rule-arguments/arguments-object.md)                        |  +0.11% |  +0.56% |  −0.17% |
| [Limit the size of the two-token table](parser-runtime/discarded/alternative-lookahead/bounded-table.md)           |  −0.02% |  −0.05% | +19.62% |
| [Combine the bounded table and gate](parser-runtime/discarded/combined/bounded-table-and-gate.md)                  |  +0.28% |  +1.00% | +27.42% |
| [Restore the caller and its depth](parser-runtime/discarded/rule-state/caller-depth.md)                            |  +0.16% |  +2.12% |  +0.58% |
| [Use a Set for optional lookahead](parser-runtime/discarded/optional-lookahead/set.md)                             |  +0.80% | −10.18% |  −8.12% |
| [Save the caller and invoke the action directly](parser-runtime/discarded/combined/action-and-caller.md)           | +11.32% |  +8.15% |  +8.66% |
| [Combine four parser changes](parser-runtime/discarded/combined/actions-table-gate-lists.md)                       |  +9.68% |  +7.22% | +37.80% |
| [Five changes with a string field](parser-runtime/discarded/combined/parser-hot-path.md) **Rejected**              |  +9.54% |  +7.72% | +37.53% |
| [Use maps for sparse token pairs](parser-runtime/discarded/alternative-lookahead/bounded-map.md)                   |  −0.20% |  −0.37% | +17.57% |
| [Five changes with maps and a string field](parser-runtime/discarded/combined/parser-hot-path-map.md) **Rejected** | +10.00% |  +7.18% | +33.91% |
| [Five changes with a symbol](parser-runtime/discarded/combined/symbol-and-lookahead.md)                            |  +9.97% |  +7.27% | +38.78% |

### Parsing with CST construction

| Experiment                                                                                                         |   JSON |    CSS |   ECMA5 |
| ------------------------------------------------------------------------------------------------------------------ | -----: | -----: | ------: |
| [Read each CST child list once](parser-runtime/for-human-eval/cst-children/reuse-list.md)                          | +3.65% | +0.71% |  +0.71% |
| [Keep the new CST node in the wrapper](parser-runtime/discarded/cst-children/local-node.md)                        | −0.41% | +0.72% |  −0.32% |
| [Keep the parent node in the wrapper](parser-runtime/for-human-eval/cst-children/parent.md) **Rejected**           | +2.27% | +4.45% |  +2.51% |
| [Combine the parent and child list changes](parser-runtime/discarded/combined/parent-and-lists.md) **Rejected**    | +9.55% | +5.59% |  +3.37% |
| [Combine four parser changes](parser-runtime/discarded/combined/actions-table-gate-lists.md)                       | −0.97% | +2.15% | +14.50% |
| [Five changes with a string field](parser-runtime/discarded/combined/parser-hot-path.md) **Rejected**              | +3.55% | +4.07% | +17.59% |
| [Five changes with maps and a string field](parser-runtime/discarded/combined/parser-hot-path-map.md) **Rejected** | +3.20% | +4.13% | +15.55% |
| [Use a symbol for the active CST node and reuse child lists](parser-runtime/discarded/cst-children/symbol.md)      | +6.44% | +5.49% |  +2.13% |
| [Five changes with a symbol](parser-runtime/discarded/combined/symbol-and-lookahead.md)                            | +2.24% | +2.76% | +16.95% |
