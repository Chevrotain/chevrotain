import { fileURLToPath } from "node:url";
import { build, resolveTargets } from "@chevrotain/benchmark-common/targets";
import { run } from "@chevrotain/benchmark-common/runner";
import { grammarNames } from "@chevrotain/benchmark-common/arguments";
import { lexerGrammarNames, parseOptions } from "./arguments.ts";
import { scenarios } from "./scenarios/index.ts";
import { report } from "./reports/index.ts";

function lookaheadTargets() {
  build();
  // Allstar's instanceof checks require both strategies to use the same GAST classes.
  const bundle = fileURLToPath(import.meta.resolve("chevrotain"));
  console.log(
    "[benchmark] LL(k) vs LL(*): using Chevrotain from the monorepo workspace",
  );
  return {
    baseline: { id: "LL(k)", bundle },
    candidate: { id: "LL(*)", bundle, llStar: true },
  };
}

const start = performance.now();
try {
  const options = await parseOptions(process.argv.slice(2));
  const targets =
    options.scenario === "parser" && options.compareLookahead
      ? lookaheadTargets()
      : await resolveTargets(options);
  const available =
    options.scenario === "lexer" ? lexerGrammarNames : grammarNames;
  const selected = options.grammar === "all" ? available : [options.grammar];
  const results = [];
  for (const grammar of selected) {
    const pairs = await run(
      { ...options, grammar },
      targets,
      [fileURLToPath(new URL("./worker.ts", import.meta.url))],
      scenarios[options.scenario],
    );
    results.push({ grammar, pairs });
  }
  report(options, targets, results, start);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
