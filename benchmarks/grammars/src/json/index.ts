import type * as Chevrotain from "@chevrotain/types";
import { createVocabulary } from "./lexer.ts";
import { createParser } from "./parser.ts";

export const input = new URL("./inputs/31kib.json", import.meta.url);

export function createJsonGrammar(
  runtime: typeof Chevrotain,
  outputCst: boolean,
) {
  const vocabulary = createVocabulary(runtime);
  const lexer = new runtime.Lexer(Object.values(vocabulary), {
    positionTracking: "onlyOffset",
  });
  return { input, lexer, parser: createParser(runtime, vocabulary, outputCst) };
}
