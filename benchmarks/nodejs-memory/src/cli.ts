import { fileURLToPath } from "node:url";
import { grammarNames } from "@chevrotain/benchmark-common/arguments";
import { writeReport } from "@chevrotain/benchmark-common/reports";
import { run } from "@chevrotain/benchmark-common/runner";
import { resolveTargets } from "@chevrotain/benchmark-common/targets";
import { parseOptions } from "./arguments.ts";
import { formatCst } from "./report.ts";
import { scenarios } from "./scenarios/index.ts";

const start = performance.now();
try {
  const options = await parseOptions(process.argv.slice(2));
  const targets = await resolveTargets(options);

  const selected = options.grammar === "all" ? grammarNames : [options.grammar];
  const worker = fileURLToPath(new URL("./worker.ts", import.meta.url));

  const sections = [];
  for (const grammar of selected) {
    const pairs = await run(
      { ...options, grammar },
      targets,
      // Expose global.gc() so the worker can trigger garbage collection explicitly.
      ["--expose-gc", worker],
      scenarios[options.scenario],
    );
    sections.push(formatCst(grammar, pairs, targets, options.iterations));
  }

  writeReport({
    dir: fileURLToPath(new URL("../results", import.meta.url)),
    scenario: options.scenario,
    title: "# Retained heap: CST structure",
    sections,
    targets,
    details: `- CSTs per worker: ${options.iterations}\n- Paired rounds: ${options.rounds}\n- Lexer position tracking: ${options.lexer.positionTracking}`,
    start,
  });
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
}
