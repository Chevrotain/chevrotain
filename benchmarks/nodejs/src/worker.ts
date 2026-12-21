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
const grammar = grammars[options.grammar].createGrammar(
  runtime,
  options.parser.outputCst,
  options.parser.recoveryEnabled,
  options.lexer,
);
const result = scenarios[options.scenario].run(
  grammar,
  options,
  inputPath,
  expected,
);
console.log(JSON.stringify(result));
