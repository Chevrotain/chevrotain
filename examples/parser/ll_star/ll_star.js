/*
 * Both `(a, b)` and `(a, b) => a + b` start with the same list of identifiers.
 * The list can exceed any **fixed** lookahead limit.
 * Chevrotain Allstar uses unbounded LL(*) lookahead to see if `=>` follows `)`
 * and choose a rule before the parser consumes the list.
 * See https://github.com/langium/chevrotain-allstar
 */
import { createToken, CstParser, Lexer } from "chevrotain";
import { LLStarLookaheadStrategy } from "chevrotain-allstar";

const WhiteSpace = createToken({
  name: "WhiteSpace",
  pattern: /\s+/,
  group: Lexer.SKIPPED,
});
const Identifier = createToken({ name: "Identifier", pattern: /[a-zA-Z_]\w*/ });
const Integer = createToken({ name: "Integer", pattern: /\d+/ });
const LParen = createToken({ name: "LParen", pattern: /\(/ });
const RParen = createToken({ name: "RParen", pattern: /\)/ });
const Comma = createToken({ name: "Comma", pattern: /,/ });
const Plus = createToken({ name: "Plus", pattern: /\+/ });
const Arrow = createToken({ name: "Arrow", pattern: /=>/ });

const tokens = [
  WhiteSpace,
  Identifier,
  Integer,
  LParen,
  RParen,
  Comma,
  Plus,
  Arrow,
];
const lexer = new Lexer(tokens);

class LLStarParser extends CstParser {
  constructor() {
    // Set `lookaheadStrategy` to replace Chevrotain's default LL(k) lookahead
    // with LL(*) lookahead from https://www.npmjs.com/package/chevrotain-allstar
    super(tokens, { lookaheadStrategy: new LLStarLookaheadStrategy() });
    const $ = this;

    $.RULE("start", () => {
      $.OR([
        // (a, b, ..., z) => a + b
        { ALT: () => $.SUBRULE($.arrowFunction) },
        // (a, b, ..., z)
        { ALT: () => $.SUBRULE($.parenthesizedExpression) },
      ]);
    });

    $.RULE("arrowFunction", () => {
      $.CONSUME(LParen);
      $.MANY_SEP({ SEP: Comma, DEF: () => $.CONSUME(Identifier) });
      $.CONSUME(RParen);
      $.CONSUME(Arrow);
      $.SUBRULE($.expression);
    });

    $.RULE("parenthesizedExpression", () => {
      $.CONSUME(LParen);
      $.AT_LEAST_ONE_SEP({ SEP: Comma, DEF: () => $.SUBRULE($.expression) });
      $.CONSUME(RParen);
    });

    $.RULE("expression", () => {
      $.AT_LEAST_ONE_SEP({
        SEP: Plus,
        DEF: () =>
          $.OR([
            { ALT: () => $.CONSUME(Identifier) },
            { ALT: () => $.CONSUME(Integer) },
          ]),
      });
    });

    this.performSelfAnalysis();
  }
}

const parser = new LLStarParser();

export function parse(text) {
  const { tokens, errors: lexErrors } = lexer.tokenize(text);
  parser.input = tokens;
  const cst = parser.start();
  return { cst, lexErrors, parseErrors: parser.errors };
}
