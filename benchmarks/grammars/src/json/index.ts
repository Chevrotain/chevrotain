import type * as Chevrotain from "@chevrotain/types";
import { createVocabulary } from "./lexer.ts";
import { defineParser } from "./parser.ts";
import { defineVisitor } from "./visitor.ts";

export const input = new URL("./inputs/31kib.json", import.meta.url);

export function createGrammar(
  runtime: typeof Chevrotain,
  outputCst: boolean,
  parserConfig: Chevrotain.IParserConfig,
  lexerConfig: Pick<Chevrotain.ILexerConfig, "positionTracking">,
) {
  const vocabulary = createVocabulary(runtime);
  const lexer = new runtime.Lexer(Object.values(vocabulary), lexerConfig);
  return {
    defineVisitor,
    lexer,
    Parser: defineParser(runtime, vocabulary, outputCst, parserConfig),
  };
}
