import type * as Chevrotain from "@chevrotain/types";
import { createLexer } from "./lexer.ts";
import { createParser } from "./parser.ts";
import { createVocabulary } from "./tokens.ts";

export const input = {
  url: "https://unpkg.com/benchmark@2.1.4/benchmark.js",
  sha256: "3b042f0765d543b76ea5eef320dddbc0ee8b7f6a1f899db933539571e9d6a8bd",
};

export function createGrammar(
  runtime: typeof Chevrotain,
  outputCst: boolean,
  recoveryEnabled: boolean,
) {
  const vocabulary = createVocabulary(runtime);
  return {
    lexer: createLexer(vocabulary),
    parser: createParser(runtime, vocabulary, outputCst, recoveryEnabled),
  };
}
