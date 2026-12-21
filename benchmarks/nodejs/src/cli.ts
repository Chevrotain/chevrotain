import { CommanderError } from "commander";
import {
  grammarNames,
  lexerGrammarNames,
  parseOptions,
  usage,
} from "./arguments.ts";
import { resolveTargets } from "./targets/resolve.ts";
import { run } from "./runner.ts";
import { report } from "./reports/index.ts";

const start = performance.now();
try {
  const options = await parseOptions(process.argv.slice(2)).catch((error) => {
    if (error instanceof CommanderError && error.exitCode === 0)
      process.exit(0);
    throw Error(`${error.message}\n${usage}`);
  });
  const targets = await resolveTargets(options);
  const available =
    options.scenario === "lexer" ? lexerGrammarNames : grammarNames;
  const selected = options.grammar === "all" ? available : [options.grammar];
  const results = [];
  for (const grammar of selected) {
    const pairs = await run({ ...options, grammar }, targets);
    results.push({ grammar, pairs });
  }
  report(options, targets, results, start);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
