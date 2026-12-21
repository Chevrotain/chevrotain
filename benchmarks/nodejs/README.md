# Node.js benchmarks

Compare two Chevrotain builds or two lookahead strategies.

## Scenarios

### `lexer` — Throughput

This scenario measures how many documents the Chevrotain lexer tokenizes per second. The benchmark reads the input and constructs the lexer before it starts the timer.

For this scenario, `--grammar all` selects JSON and CSS. The ECMA5 grammar uses Acorn for tokenization.

### `parser` — Throughput

This scenario measures how many documents a parser processes per second. The benchmark reuses the parser and tokens, so it excludes parser construction and lexing.

### `parser-init` — Cold initialization

This scenario measures only the time to construct the first parser in a fresh process. It includes rule registration and grammar self-analysis. It excludes Node.js startup and module loading.

## Run a benchmark

Use a Node.js version that supports TypeScript. Some grammars need network access on the first run.

From the repository root, run these commands to compare the latest npm release with your working tree:

```sh
bun install
cd benchmarks/nodejs
bun run bench:lexer
bun run bench:parser
bun run bench:parser-init
```

- See [package.json](package.json) for presets and [configs/](configs/) for their configurations.
- Run `bun run benchmark --help` to see the CLI options.

## Compare lookahead strategies

From `benchmarks/nodejs`, run `bun run bench:parser-llk-vs-llstar`.

The benchmark compares the default `LL(k)` strategy with `LL(*)` from `chevrotain-allstar` on the same local build.
Both parsers use the same JSON, CSS, and ECMA5 inputs.
These grammars work with bounded lookahead.

If **Relative** exceeds 100%, `LL(*)` processed more documents per second than `LL(k)`.

## Configuration

The optional `lexer` and `parser` sections have these defaults:

```js
const defaults = {
  lexer: { positionTracking: "onlyOffset" },
  parser: { outputCst: false, recoveryEnabled: false },
};
```

For JSON and CSS, `lexer.positionTracking` also accepts `onlyStart` and `full`. The CLI option is `--position-tracking`.

Existing configurations can keep `outputCst` and `recoveryEnabled` at the top level. Specify each option only once.

## Read the results

The benchmark prints the path to a Markdown report in `results/`. Each grammar has a separate section.

- **Throughput:** Higher **Ops/s** is faster. A **Relative** value of 107% means the candidate processes 7% more documents per second than the baseline.
- **Initialization:** Lower **ms/instance** is faster. A **Time reduction** of 7% means the candidate takes 7% less time.
- **Candidate wins:** 5/6 means the candidate ran faster in five of six rounds. Ties do not count as wins.

The [95% confidence interval](https://en.wikipedia.org/wiki/Confidence_interval) applies to the percentage change. If it includes 0%, the run does not clearly identify a faster build.

| 95% confidence interval | Interpretation              |
| ----------------------- | --------------------------- |
| +3% to +5%              | The candidate is faster.    |
| −2% to +4%              | The result is inconclusive. |
| −6% to −3%              | The baseline is faster.     |

## Calibration

1. Compare the same build against itself to measure noise for each scenario.
2. Repeat the comparison with increasing round counts, such as 6, 12, and 24. Keep all other options fixed.
3. Choose the smallest round count that consistently keeps noise below the change you want to detect.
