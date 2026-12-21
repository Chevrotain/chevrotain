import assert from "node:assert/strict";
import { hash } from "node:crypto";
import type { grammars } from "@chevrotain/benchmark-grammars";
import type { RunOptions } from "../types.ts";

export type Grammar = ReturnType<
  (typeof grammars)[RunOptions["grammar"]]["createGrammar"]
>;

export function fingerprintOutput(output: unknown, expected?: string) {
  // Runtime-specific token IDs can differ between builds.
  const normalized = JSON.stringify(output, (_, value) =>
    value?.tokenType
      ? [
          value.tokenType.name,
          value.image,
          value.startOffset,
          value.endOffset,
          value.startLine,
          value.endLine,
          value.startColumn,
          value.endColumn,
        ]
      : value,
  );
  const fingerprint = hash("sha256", normalized);
  if (expected !== undefined)
    assert.equal(fingerprint, expected, "Output changed");
  return fingerprint;
}
