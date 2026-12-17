# Plan: Split the repetition recovery cache by DSL method

## Goal and scope

With recovery enabled, the parser consults the recovery cache after a repetition, even on valid input.
The cache stores information about the token that can follow the repetition.
The current layout uses a bit-packed key that combines the DSL method with the occurrence index.

The proposed layout uses one recovery cache per repetition method.
Each cache uses the same `[rule][occurrence]` layout as the six lookahead caches.
This removes the bitwise operation and the large array offsets for each method.
The trade-off is three additional outer arrays per parser instance.
The effect on throughput is unknown.

The cache split requires an estimated 40–60 lines of changes across four source files, plus one test file.
Paths in sections 1–5 are relative to `packages/chevrotain/`.
The public Chevrotain API stays the same.

## 1. Split the cache in `src/parse/parser/traits/recoverable.ts`

Replace `firstAfterRepMap` with four arrays of type `IFirstAfterRepetition[][]`:

| DSL method         | Recovery cache                 |
| ------------------ | ------------------------------ |
| `MANY`             | `firstAfterManyCache`          |
| `MANY_SEP`         | `firstAfterManySepCache`       |
| `AT_LEAST_ONE`     | `firstAfterAtLeastOneCache`    |
| `AT_LEAST_ONE_SEP` | `firstAfterAtLeastOneSepCache` |

1. Initialize the outer arrays in `initRecoverable`.
2. Allocate each rule array on first use.
3. Compute recovery metadata only on a cache miss.
4. If recovery is disabled, keep the no-op implementation of `attemptInRepetitionRecovery`.

## 2. Simplify `attemptInRepetitionRecovery`

Replace `dslMethodIdx` with the selected cache in both the no-op method and the recovery function.
Use the occurrence index directly for reads and writes.

```ts
const ruleCache = (cache[this.currRuleShortName] ??= []);
let firstAfterRepInfo = ruleCache[prodOccurrence];
```

On a cache miss, store the result of `walker.startWalking()` in `ruleCache[prodOccurrence]`.

## 3. Update `src/parse/parser/traits/recognizer_engine.ts`

The two separator methods share `repetitionSepSecondInternal`.
This function currently uses `AT_LEAST_ONE_SEP_IDX` even for recovery that starts in `MANY_SEP`.
Those methods can share an occurrence index but require different recovery metadata.

1. Pass the corresponding cache at the four initial calls to `attemptInRepetitionRecovery`.
2. Pass the same cache to `repetitionSepSecondInternal` through the recovery arguments.
3. At the fifth call, reuse that cache for each recursive recovery attempt.

## 4. Remove the bit-packed keys

1. Restore `const MAX_METHOD_IDX = 255` in `src/parse/parser/traits/gast_recorder.ts` to preserve the DSL limit.
2. Remove all imports of `keys.js` from the source and test files.
3. Remove `src/parse/grammar/keys.ts`.

## 5. Test recovery

1. Update the cache isolation test in `test/parse/recognizer_spec.ts` for `MANY` and `AT_LEAST_ONE` at occurrence zero.
2. From `packages/chevrotain/`, run `bun run compile`.
3. Run `bun run unit-tests`.
4. Make sure that the regression test for recursive `MANY_SEP` recovery passes with both separator methods at occurrence zero.

## 6. Add a permanent `--recovery-enabled` benchmark option

The benchmark uses `recoveryEnabled: false` by default.
The CLI flag and the `recoveryEnabled: true` configuration option enable parser recovery for both benchmark targets.

1. In `benchmarks/nodejs-parser/src/arguments.ts`, add `--recovery-enabled` as a flag without a value.
2. Accept an optional boolean `recoveryEnabled` in `.mjs` configuration files.
3. If the command includes `--config`, reject all other flags.
4. Pass `recoveryEnabled` from the worker through each grammar factory to the parser constructor.
5. Preserve each grammar's existing `maxLookahead` value.
6. Show the recovery mode in the benchmark report.
7. Document both forms in `benchmarks/nodejs-parser/README.md`.

Test both recovery modes for each grammar in the `parse` and `cst` scenarios:

- JSON
- CSS
- ECMAScript 5

Make sure that existing presets still run with recovery disabled.
Make sure that the CLI flag and `recoveryEnabled: true` produce the same parser configuration.

## 7. Measure throughput

The standard presets compare the local build with an npm release.
That comparison cannot isolate the effect of this change.

1. Use the branch with the lookahead changes and the original recovery cache as the baseline.
2. Compare that baseline with the proposed implementation on identical valid inputs.
3. Run the benchmark without `--recovery-enabled`.
4. Repeat the same benchmark with `--recovery-enabled`.
5. Compare throughput and 95% confidence intervals for each grammar across builds within each recovery mode.

If the results are inconclusive, repeat the measurements before claiming a speed increase.

## Commit decision (pending)

After the review of the implementation and benchmark results, the reviewer will decide how to group the changes into commits.
