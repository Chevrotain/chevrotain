import type * as Chevrotain from "@chevrotain/types";
import { createVocabulary } from "./lexer.ts";
import { defineParser } from "./parser.ts";
import { defineVisitor } from "./visitor.ts";

// MiniJava input: large.java from Warpstone, copyright (c) 2020 Wesley Baartman.
// MIT license: https://github.com/CptWesley/Warpstone/blob/85fb8a26faae2c575fbfd5c9ee88aa0195a31e46/LICENSE
export const input = {
  url: "https://raw.githubusercontent.com/CptWesley/Warpstone/85fb8a26faae2c575fbfd5c9ee88aa0195a31e46/src/Warpstone.Benchmarks/MiniJava/Inputs/large.java",
  sha256: "8a808950bd593da5d6c74b467b2787e2e8125aa4836536a87226287520631a27",
};

export function createGrammar(
  runtime: typeof Chevrotain,
  outputCst: boolean,
  parserConfig: Chevrotain.IParserConfig,
  lexerConfig: Pick<Chevrotain.ILexerConfig, "positionTracking">,
) {
  const vocabulary = createVocabulary(runtime);
  return {
    defineVisitor,
    lexer: new runtime.Lexer(Object.values(vocabulary), lexerConfig),
    Parser: defineParser(runtime, vocabulary, outputCst, parserConfig),
  };
}
