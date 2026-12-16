import type * as Chevrotain from "@chevrotain/types";

export function createVocabulary({ createToken, Lexer }: typeof Chevrotain) {
  const ident =
    /-?(?:[_a-zA-Z\u0240-\uffff]|\\[^\r\n\f])(?:[\w\u0240-\uffff-]|\\[^\r\n\f])*/;
  const number = /(?:\d*\.\d+|\d+)/;
  const Uri = createToken({ name: "Uri", pattern: Lexer.NA });
  const Length = createToken({ name: "Length", pattern: Lexer.NA });
  const Angle = createToken({ name: "Angle", pattern: Lexer.NA });
  const Time = createToken({ name: "Time", pattern: Lexer.NA });
  const Freq = createToken({ name: "Freq", pattern: Lexer.NA });

  function unit(name: string, categories: Chevrotain.TokenType) {
    return createToken({
      name,
      pattern: new RegExp(number.source + name, "i"),
      categories,
    });
  }

  return {
    Whitespace: createToken({
      name: "Whitespace",
      pattern: /[ \t\r\n\f]+/,
      group: Lexer.SKIPPED,
    }),
    Comment: createToken({
      name: "Comment",
      pattern: /\/\*[\s\S]*?\*\//,
      group: Lexer.SKIPPED,
    }),
    Uri,
    UriString: createToken({
      name: "UriString",
      pattern: /url\(\s*(?:"[^"]*"|'[^']*')\s*\)/,
      categories: Uri,
    }),
    UriUrl: createToken({
      name: "UriUrl",
      pattern: /url\(\s*[^)\s]*\s*\)/,
      categories: Uri,
    }),
    Func: createToken({
      name: "Func",
      pattern: new RegExp(ident.source + "\\("),
    }),
    Cdo: createToken({ name: "Cdo", pattern: "<!--" }),
    Cdc: createToken({ name: "Cdc", pattern: "-->" }),
    Includes: createToken({ name: "Includes", pattern: "~=" }),
    Dasmatch: createToken({ name: "Dasmatch", pattern: "|=" }),
    Dot: createToken({ name: "Dot", pattern: "." }),
    LCurly: createToken({ name: "LCurly", pattern: "{" }),
    RCurly: createToken({ name: "RCurly", pattern: "}" }),
    LSquare: createToken({ name: "LSquare", pattern: "[" }),
    RSquare: createToken({ name: "RSquare", pattern: "]" }),
    RParen: createToken({ name: "RParen", pattern: ")" }),
    Comma: createToken({ name: "Comma", pattern: "," }),
    Colon: createToken({ name: "Colon", pattern: ":" }),
    SemiColon: createToken({ name: "SemiColon", pattern: ";" }),
    Equals: createToken({ name: "Equals", pattern: "=" }),
    Star: createToken({ name: "Star", pattern: "*" }),
    Plus: createToken({ name: "Plus", pattern: "+" }),
    GreaterThan: createToken({ name: "GreaterThan", pattern: ">" }),
    Slash: createToken({ name: "Slash", pattern: "/" }),
    StringLiteral: createToken({
      name: "StringLiteral",
      pattern: /"[^"]*"|'[^']*'/,
    }),
    Hash: createToken({ name: "Hash", pattern: /#[\w-]+/ }),
    ImportSym: createToken({ name: "ImportSym", pattern: /@import/i }),
    PageSym: createToken({ name: "PageSym", pattern: /@page/i }),
    MediaSym: createToken({ name: "MediaSym", pattern: /@media/i }),
    CharsetSym: createToken({ name: "CharsetSym", pattern: /@charset/i }),
    ImportantSym: createToken({
      name: "ImportantSym",
      pattern: /!?important/i,
    }),
    Ems: createToken({
      name: "Ems",
      pattern: new RegExp(number.source + "em", "i"),
    }),
    Exs: createToken({
      name: "Exs",
      pattern: new RegExp(number.source + "ex", "i"),
    }),
    Length,
    Px: unit("Px", Length),
    Cm: unit("Cm", Length),
    Mm: unit("Mm", Length),
    In: unit("In", Length),
    Pt: unit("Pt", Length),
    Pc: unit("Pc", Length),
    Angle,
    Deg: unit("Deg", Angle),
    Rad: unit("Rad", Angle),
    Grad: unit("Grad", Angle),
    Time,
    Ms: unit("Ms", Time),
    Sec: unit("Sec", Time),
    Freq,
    Hz: unit("Hz", Freq),
    Khz: unit("Khz", Freq),
    Percentage: createToken({
      name: "Percentage",
      pattern: new RegExp(number.source + "%"),
    }),
    Num: createToken({ name: "Num", pattern: number }),
    Ident: createToken({ name: "Ident", pattern: ident }),
    Minus: createToken({ name: "Minus", pattern: "-" }),
  };
}
