import type { Batch, Measurements, RunOptions } from "./types.ts";

export const progressSuffix = " | Batches: ";

export function validMeasurements(samples: Measurements, options: RunOptions) {
  return (
    options.scenario !== "parser-init" &&
    Array.isArray(samples) &&
    samples.length === options.batches &&
    samples.every(
      ({ count, elapsedMs }) =>
        Number.isInteger(count) &&
        count > 0 &&
        Number.isFinite(elapsedMs) &&
        elapsedMs >= options.batchMs,
    )
  );
}

export function measure(
  operation: () => void,
  options: Exclude<RunOptions, { scenario: "parser-init" }>,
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
