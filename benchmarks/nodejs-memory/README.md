# Node.js memory benchmarks

Compare the JavaScript heap that two Chevrotain builds retain for the same inputs.

## Scenarios

### `cst` — Concrete syntax tree

This scenario measures retained memory per concrete syntax tree (CST) and per node.
It excludes token objects and does not measure peak memory.

## Run a benchmark

The first run can download inputs and the npm bundle.

From the repository root, run these commands to compare the latest npm release with your local build:

```sh
pnpm install --frozen-lockfile
cd benchmarks/nodejs-memory
pnpm run bench:cst
```

- See [package.json](package.json) for presets and [configs/](configs/) for their configurations.
- Run `pnpm run benchmark --help` to see the CLI options.

## Configuration

The following options apply to all memory benchmark scenarios:

- `scenario` selects the benchmark to run. Currently, `"cst"` is the only supported value.
- `rounds` sets the number of paired comparisons per grammar. Use a positive even number.
- `iterations` sets how many results each build retains per round. Use a positive integer.

## Read the results

The CLI prints a summary and saves the full report in `results/`.

- **Bytes/CST** shows the median retained bytes per tree across rounds.
- **Bytes/node** shows the average retained bytes per CST node.
- **Reduction** is the median percentage decrease across paired rounds. A positive value means the candidate retains less memory.

If the 95% confidence interval includes zero, the run does not establish a difference.

## Calibration

Run `pnpm run bench:cst:calibration` to compare the local build with itself.
In one six-round run on Node.js 27 alpha, median differences stayed below 0.03% across all four grammars.
