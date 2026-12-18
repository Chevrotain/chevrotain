import type { Batch, RunOptions } from "./types.ts";

export function measure(
  operation: () => void,
  options: Extract<RunOptions, { scenario: "parser" }>,
) {
  function batch(duration: number): Batch {
    let count = 0;
    const start = performance.now();
    let elapsedMs: number;
    do {
      operation();
      count++;
      elapsedMs = performance.now() - start;
    } while (elapsedMs < duration);
    return { count, elapsedMs };
  }
  batch(options.warmupMs);
  return Array.from({ length: options.batches }, (_, i) => {
    const result = batch(options.batchMs);
    process.stderr.write(i + 1 === options.batches ? ".\n" : ".");
    return result;
  });
}
