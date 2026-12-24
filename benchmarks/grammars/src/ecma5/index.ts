import type * as Chevrotain from "@chevrotain/types";
import { createLexer } from "./lexer.ts";
import { defineParser } from "./parser.ts";
import { createVocabulary } from "./tokens.ts";
import { defineVisitor } from "./visitor.ts";

export const input = {
  url: "https://unpkg.com/benchmark@2.1.4/benchmark.js",
  sha256: "3b042f0765d543b76ea5eef320dddbc0ee8b7f6a1f899db933539571e9d6a8bd",
};

export function createGrammar(
  runtime: typeof Chevrotain,
  outputCst: boolean,
  parserConfig: Chevrotain.IParserConfig,
) {
  const vocabulary = createVocabulary(runtime);
  return {
    defineVisitor,
    lexer: createLexer(vocabulary),
    Parser: defineParser(runtime, vocabulary, outputCst, parserConfig),
  };
}
