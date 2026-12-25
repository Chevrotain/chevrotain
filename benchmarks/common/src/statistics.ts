import { median, quantile } from "d3-array";
import { randomInt, randomLcg } from "d3-random";
import type { Pair } from "./runner.ts";

export function summarize<T>(
  pairs: Pair<T>[],
  value: (samples: T) => number,
  metric: "reduction" | "throughput",
) {
  const baseline = pairs.map((p) => value(p.baseline));
  const candidate = pairs.map((p) => value(p.candidate));
  const changes = baseline.map((base, i) =>
    metric === "reduction"
      ? (100 * (base - candidate[i])) / base
      : 100 * (base / candidate[i] - 1),
  );
  const seed = 42,
    samples = 10000;
  const sampleIndex = randomInt.source(randomLcg(seed))(changes.length);
  const medians = Array.from(
    { length: samples },
    () => median(changes.map(() => changes[sampleIndex()]))!,
  );
  return {
    baseline: median(baseline)!,
    candidate: median(candidate)!,
    changePercent: median(changes)!,
    ci95: [quantile(medians, 0.025)!, quantile(medians, 0.975)!],
    wins: changes.filter((change) => change > 0).length,
    bootstrap: { seed, samples },
  };
}
