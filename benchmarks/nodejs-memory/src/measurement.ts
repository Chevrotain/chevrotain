import assert from "node:assert/strict";

function liveHeap() {
  assert(global.gc, "Start the memory worker with --expose-gc");
  global.gc();
  return process.memoryUsage().heapUsed;
}

export function measureRetainedHeap<T>(allocate: () => T, iterations: number) {
  const retained = new Array<T>(iterations);
  const before = liveHeap();
  for (let i = 0; i < iterations; i++) retained[i] = allocate();
  const after = liveHeap();
  // The caller inspects every result after GC to keep the whole batch reachable.
  return { retained, bytes: after - before };
}
