# Node.js parser benchmarks

Compare parser throughput across two Chevrotain builds. The `parse` scenario measures parsing alone. The `cst` scenario also measures construction of a concrete syntax tree.

## Prerequisites

1. Use a supported Node.js release with native TypeScript support.
2. From the repository root, run `bun install`.
3. Run `cd benchmarks/nodejs-parser`.

## Run a benchmark

Some grammars require network access on the first run.

### Using a preset

Each preset runs all available grammars by default. Each grammar gets the full number of rounds and batches.

The following presets use the latest npm release as the baseline. Edit [common.mjs](configs/common.mjs) to change the shared options.

| Command                     | Comparison                                                |
| --------------------------- | --------------------------------------------------------- |
| `bun run bench:calibration` | Compare the same release against itself for `parse`.      |
| `bun run bench:parse`       | Compare the release against the working tree for `parse`. |
| `bun run bench:cst`         | Compare the release against the working tree for `cst`.   |

### From the CLI

This command runs all available grammars. To run one grammar, add `--grammar <name>`.

```sh
bun run benchmark --baseline 13.3.0 --candidate local \
  --scenario parse --rounds 24 \
  --warmup-ms 300 --batch-ms 80 --batches 9
```

### From a configuration file

Save this example as `myConfig.mjs`:

```js
export default {
  baseline: "13.3.0",
  candidate: "local",
  grammar: "all",
  scenario: "cst",
  recoveryEnabled: false,
  rounds: 24,
  warmupMs: 300,
  batchMs: 80,
  batches: 9,
};
```

Use `--config` without other flags:

```sh
bun run benchmark --config ./myConfig.mjs
```

## Benchmark options

The `grammar` option accepts `all` (the default) or one grammar name. To list the available names, run `bun run benchmark --help`.

By default, both targets disable parser error recovery. To enable recovery for both targets, add `--recovery-enabled` to the CLI command or set `recoveryEnabled: true` in the configuration file. The report title shows the recovery mode.

For `baseline` and `candidate`, choose one of these targets:

- **`latest`:** Use the latest npm release. The report shows the exact version.
- **Exact npm version** (for example, `13.3.0`): Use a specific release.
- **`local`:** Use the current working tree with all uncommitted changes.

## Read the results

### Progress

Each progress line shows the grammar, round, and target. Each dot marks one completed batch. Each round measures both targets. The starting target alternates.

### Role and Target

**Role** identifies the reference build (`baseline`) and the build under test (`candidate`). **Target** shows the npm version or `local`.

### Ops/s

**Ops/s** shows how many documents the parser processes per second. **Higher is faster.**

### µs/doc

**µs/doc** shows the time per document in microseconds. **Lower is faster.** Both metrics exclude lexing and warmup.

### Relative

The baseline is **100.00%**. A candidate at **107.00%** parses 7% more documents per second. At **97.00%**, it parses 3% fewer.

**Relative** uses the median of the per-round throughput ratios. Dividing the two summary rates can give a different result.

### 95% confidence interval

The 95% confidence interval (CI) shows how precise the estimated throughput change is. A narrower interval means a more precise estimate.

| Relative | 95% CI for the change | Interpretation                                                  |
| -------: | --------------------: | --------------------------------------------------------------- |
|     110% |           +9% to +11% | The candidate is about 10% faster.                              |
|     110% |           +1% to +19% | The candidate is faster, but the size of the gain is uncertain. |
|     101% |            −2% to +4% | The result is inconclusive.                                     |

**100% relative throughput means 0% change.** If the interval includes 0%, the run does not clearly identify a faster target.

### Candidate wins

**5/6** means the candidate ran faster in five of six rounds. Ties do not count as wins.

### Total time

Total time covers all grammars in the run. It includes preparation, warmup, and timed batches.

### Report file

The runner writes one Markdown report under `results/`. Each grammar has a separate table, confidence interval, and win count.

Open the `.md` file at the path that the runner prints. Expand **Raw batches** for document counts and durations in execution order.

## Choose the number of rounds

1. For each scenario, compare the same target against itself (A/A).
2. Try increasing even round counts, such as 6, 12, and 24. Run each count three times with all other options fixed.
3. Choose the smallest count that keeps **Relative** between 99.5% and 100.5% for each grammar in all three runs.
