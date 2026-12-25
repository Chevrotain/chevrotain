import { pathToFileURL } from "node:url";
import type { Target } from "@chevrotain/benchmark-common/targets";
import { grammars } from "@chevrotain/benchmark-grammars";
import type { RunOptions } from "./arguments.ts";
import { scenarios } from "./scenarios/index.ts";

const {
  target,
  options,
  inputPath,
  expected,
}: {
  target: Target;
  options: RunOptions;
  inputPath: string;
  expected?: string;
} = JSON.parse(process.argv[2]);

const runtime = await import(pathToFileURL(target.bundle).href);
const grammar = grammars[options.grammar].createGrammar(
  runtime,
  true,
  { recoveryEnabled: false },
  options.lexer,
);
const result = scenarios[options.scenario].run(
  grammar,
  options,
  inputPath,
  expected,
);
console.log(JSON.stringify(result));
