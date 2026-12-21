import { pathToFileURL } from "node:url";
import { grammars } from "@chevrotain/benchmark-grammars";
import { scenarios } from "./scenarios/index.ts";
import type { RunOptions, Target } from "./types.ts";

interface WorkerRequest {
  target: Target;
  options: RunOptions;
  inputPath: string;
  expected?: string;
}

const { target, options, inputPath, expected }: WorkerRequest = JSON.parse(
  process.argv[2],
);
const runtime = await import(pathToFileURL(target.bundle).href);
const { createGrammar } = grammars[options.grammar];
const parserConfig: Parameters<typeof createGrammar>[2] = {
  recoveryEnabled: options.parser.recoveryEnabled,
};
let diagnostics = 0;
if (target.llStar) {
  const { LLStarLookaheadStrategy } = await import("chevrotain-allstar");
  parserConfig.lookaheadStrategy = new LLStarLookaheadStrategy({
    logging: () => diagnostics++,
  });
}
const grammar = createGrammar(
  runtime,
  options.parser.outputCst,
  parserConfig,
  options.lexer,
);
const result = scenarios[options.scenario].run(
  grammar,
  options,
  inputPath,
  expected,
);
if (expected === undefined && diagnostics) {
  console.error(
    `[benchmark] ${options.grammar}: ${diagnostics} LL(*) warnings`,
  );
}
console.log(JSON.stringify(result));
