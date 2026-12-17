import type * as Chevrotain from "@chevrotain/types";
import { createVocabulary } from "./lexer.ts";
import { createParser } from "./parser.ts";

export const input = new URL("./inputs/31kib.json", import.meta.url);

export function createGrammar(
  runtime: typeof Chevrotain,
  outputCst: boolean,
  recoveryEnabled: boolean,
) {
  const vocabulary = createVocabulary(runtime);
  const lexer = new runtime.Lexer(Object.values(vocabulary), {
    positionTracking: "onlyOffset",
  });
  return {
    lexer,
    parser: createParser(runtime, vocabulary, outputCst, recoveryEnabled),
  };
}
