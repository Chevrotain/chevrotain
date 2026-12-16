import type { grammars } from "@chevrotain/benchmark-grammars";
import type { Batch, RunOptions } from "./types.ts";

type Parser = ReturnType<
  (typeof grammars)[RunOptions["grammar"]]["createGrammar"]
>["parser"];

export function measure(
  parser: Parser,
  tokens: Parser["input"],
  options: RunOptions,
) {
  function batch(duration: number): Batch {
    let documents = 0;
    const start = performance.now();
    let elapsedMs: number;
    do {
      parser.input = tokens;
      parser.parse();
      if (parser.errors.length) throw Error(parser.errors[0].message);
      documents++;
      elapsedMs = performance.now() - start;
    } while (elapsedMs < duration);
    return { documents, elapsedMs };
  }
  batch(options.warmupMs);
  return Array.from({ length: options.batches }, (_, i) => {
    const result = batch(options.batchMs);
    process.stderr.write(i + 1 === options.batches ? ".\n" : ".");
    return result;
  });
}
