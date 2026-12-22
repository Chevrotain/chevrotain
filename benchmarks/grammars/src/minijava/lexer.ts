import type * as Chevrotain from "@chevrotain/types";

export function createVocabulary({ createToken, Lexer }: typeof Chevrotain) {
  const Identifier = createToken({
    name: "Identifier",
    pattern: /[a-zA-Z_][a-zA-Z0-9_]*/,
  });
  const Modifier = createToken({ name: "Modifier", pattern: Lexer.NA });
  const BinaryOperator = createToken({
    name: "BinaryOperator",
    pattern: Lexer.NA,
  });

  function keyword(name: string, category?: Chevrotain.TokenType) {
    return createToken({
      name,
      pattern: name.toLowerCase(),
      longer_alt: Identifier,
      categories: category ?? [],
    });
  }

  function binary(name: string, pattern: string) {
    return createToken({ name, pattern, categories: BinaryOperator });
  }

  return {
    WhiteSpace: createToken({
      name: "WhiteSpace",
      pattern: /\s+/,
      group: Lexer.SKIPPED,
      line_breaks: true,
    }),
    Modifier,
    BinaryOperator,
    Class: keyword("Class"),
    Extends: keyword("Extends"),
    Public: keyword("Public", Modifier),
    Private: keyword("Private", Modifier),
    Protected: keyword("Protected", Modifier),
    Static: keyword("Static", Modifier),
    Final: keyword("Final", Modifier),
    Int: keyword("Int"),
    Boolean: keyword("Boolean"),
    Void: keyword("Void"),
    If: keyword("If"),
    Else: keyword("Else"),
    While: keyword("While"),
    Return: keyword("Return"),
    New: keyword("New"),
    This: keyword("This"),
    True: keyword("True"),
    False: keyword("False"),
    Null: keyword("Null"),
    Identifier,
    IntegerLiteral: createToken({ name: "IntegerLiteral", pattern: /\d+/ }),
    StringLiteral: createToken({ name: "StringLiteral", pattern: /"[^"]*"/ }),
    Or: binary("Or", "||"),
    And: binary("And", "&&"),
    Equal: binary("Equal", "=="),
    NotEqual: binary("NotEqual", "!="),
    LessEqual: binary("LessEqual", "<="),
    GreaterEqual: binary("GreaterEqual", ">="),
    Less: binary("Less", "<"),
    Greater: binary("Greater", ">"),
    Plus: binary("Plus", "+"),
    Minus: binary("Minus", "-"),
    Multiply: binary("Multiply", "*"),
    Divide: binary("Divide", "/"),
    Modulo: binary("Modulo", "%"),
    Assign: createToken({ name: "Assign", pattern: "=" }),
    Not: createToken({ name: "Not", pattern: "!" }),
    LCurly: createToken({ name: "LCurly", pattern: "{" }),
    RCurly: createToken({ name: "RCurly", pattern: "}" }),
    LParen: createToken({ name: "LParen", pattern: "(" }),
    RParen: createToken({ name: "RParen", pattern: ")" }),
    LSquare: createToken({ name: "LSquare", pattern: "[" }),
    RSquare: createToken({ name: "RSquare", pattern: "]" }),
    Comma: createToken({ name: "Comma", pattern: "," }),
    Dot: createToken({ name: "Dot", pattern: "." }),
    Semicolon: createToken({ name: "Semicolon", pattern: ";" }),
  } satisfies Chevrotain.TokenTypeDictionary;
}
