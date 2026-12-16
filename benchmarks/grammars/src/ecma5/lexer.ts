import { tokenizer, tokTypes } from "acorn";
import type { IToken, TokenType } from "@chevrotain/types";
import type { createVocabulary } from "./tokens.ts";

export function createLexer(t: ReturnType<typeof createVocabulary>) {
  const fixed = new Map<string, TokenType>();
  for (const type of Object.values(t)) {
    if (typeof type.PATTERN === "string") fixed.set(type.PATTERN, type);
  }

  function tokenize(text: string) {
    const tokens: IToken[] = [];
    for (const { type, start, end, loc } of tokenizer(text, {
      ecmaVersion: 5,
      locations: true,
    })) {
      const image = text.slice(start, end);
      let tokenType;
      if (type === tokTypes.num) tokenType = t.NumericLiteral;
      else if (type === tokTypes.string) tokenType = t.StringLiteral;
      else if (type === tokTypes.regexp) tokenType = t.RegularExpressionLiteral;
      else if (type === tokTypes.name && image !== "get" && image !== "set")
        tokenType = t.Identifier;
      else tokenType = fixed.get(image);
      if (!tokenType)
        throw Error(`Unexpected ECMA5 token ${image} at ${start}`);

      tokens.push({
        tokenType,
        tokenTypeIdx: tokenType.tokenTypeIdx!,
        image,
        startOffset: start,
        endOffset: end - 1,
        startLine: loc!.start.line,
        endLine: loc!.end.line,
      });
    }
    return { tokens, errors: [] };
  }

  return { tokenize };
}
