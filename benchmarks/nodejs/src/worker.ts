import assert from "node:assert/strict";
import { hash } from "node:crypto";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { grammars } from "@chevrotain/benchmark-grammars";
import { measure } from "./measurement.ts";
import type { RunOptions, Target } from "./types.ts";

interface WorkerRequest {
  target: Target;
  options: RunOptions;
  inputPath: string;
  expected?: string;
}

const request: WorkerRequest = JSON.parse(process.argv[2]);
const result = await runWorker(request);
console.log(JSON.stringify(result));

async function runWorker(request: WorkerRequest) {
  const { options, expected } = request;
  const { parser, tokens, tree } = await prepareWorkload(request);
  const fingerprint = outputFingerprint({ tokens, tree });

  if (expected === undefined) return fingerprint;

  assert.equal(fingerprint, expected, "Parser output changed");
  return measure(parser, tokens, options);
}

async function prepareWorkload({ target, options, inputPath }: WorkerRequest) {
  const runtime = await import(pathToFileURL(target.bundle).href);
  const cst = options.scenario === "cst";
  const { parser, lexer } = grammars[options.grammar].createGrammar(
    runtime,
    cst,
    options.recoveryEnabled,
  );
  const { tokens, errors } = lexer.tokenize(readFileSync(inputPath, "utf8"));
  assert.deepEqual(errors, []);

  parser.input = tokens;
  const tree = parser.parse();
  assert.deepEqual(parser.errors, []);
  assert(parser.atEnd());
  if (cst) assert.equal(tree?.name, parser.rootRuleName);
  else assert.equal(tree, undefined);
  return { parser, tokens, tree };
}

// Compare public token content, independent of runtime-specific token IDs.
function outputFingerprint(output: unknown) {
  const normalized = JSON.stringify(output, (_, value) =>
    value?.tokenType
      ? [value.tokenType.name, value.image, value.startOffset, value.endOffset]
      : value,
  );
  return hash("sha256", normalized);
}
