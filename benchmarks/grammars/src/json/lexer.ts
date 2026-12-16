import type * as Chevrotain from "@chevrotain/types";

export function createVocabulary({ createToken, Lexer }: typeof Chevrotain) {
  const True = createToken({ name: "True", pattern: "true" });
  const False = createToken({ name: "False", pattern: "false" });
  const Null = createToken({ name: "Null", pattern: "null" });
  const LCurly = createToken({ name: "LCurly", pattern: "{" });
  const RCurly = createToken({ name: "RCurly", pattern: "}" });
  const LSquare = createToken({ name: "LSquare", pattern: "[" });
  const RSquare = createToken({ name: "RSquare", pattern: "]" });
  const Comma = createToken({ name: "Comma", pattern: "," });
  const Colon = createToken({ name: "Colon", pattern: ":" });
  const StringLiteral = createToken({
    name: "StringLiteral",
    pattern: /"(?:[^\\"]|\\(?:[bfnrtv"\\/]|u[0-9a-fA-F]{4}))*"/,
  });
  const NumberLiteral = createToken({
    name: "NumberLiteral",
    pattern: /-?(?:0|[1-9]\d*)(?:\.\d+)?(?:[eE][+-]?\d+)?/,
  });
  const WhiteSpace = createToken({
    name: "WhiteSpace",
    pattern: /[ \t\n\r]+/,
    group: Lexer.SKIPPED,
  });

  return {
    WhiteSpace,
    StringLiteral,
    NumberLiteral,
    Comma,
    Colon,
    LCurly,
    RCurly,
    LSquare,
    RSquare,
    True,
    False,
    Null,
  };
}
