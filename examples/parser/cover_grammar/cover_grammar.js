/*
 * A parenthesized sequence expression and an arrow function can start
 * with the same list of identifiers:
 *
 * - `(a, b)`
 * - `(a, b) => a + b`
 *
 * The list can be arbitrarily long, so no fixed LL(k) lookahead can
 * always distinguish the alternatives at the opening parenthesis.
 *
 * The cover grammar parses the list once. The CST visitor then uses the
 * presence of `=>` to distinguish parameter names from expressions.
 *
 * Acorn and Babel make the same decision during parsing, after `)`:
 * - https://github.com/acornjs/acorn/blob/8.14.1/acorn/src/expression.js#L617-L689
 * - https://github.com/babel/babel/blob/v7.26.0/packages/babel-parser/src/parser/expression.ts#L1720-L1810
 */
import { createToken, CstParser, Lexer } from "chevrotain";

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

class CoverParser extends CstParser {
  constructor() {
    super(tokens);
    const $ = this;

    $.RULE("cover", () => {
      // Shared list: `(a, b)`, `(a + b)`, or even `()` as in `() => 42`.
      $.CONSUME(LParen);
      $.MANY_SEP({
        SEP: Comma,
        DEF: () => $.SUBRULE($.expression, { LABEL: "item" }),
      });
      $.CONSUME(RParen);
      // Optional suffix: `=> a + b` in `(a, b) => a + b`.
      $.OPTION(() => {
        $.CONSUME(Arrow);
        $.SUBRULE2($.expression, { LABEL: "body" });
      });
    });

    $.RULE("expression", () => {
      // A list item or an arrow body: `a`, `42`, or `a + b`.
      $.AT_LEAST_ONE_SEP({
        SEP: Plus,
        DEF: () => $.SUBRULE($.atom),
      });
    });

    $.RULE("atom", () => {
      $.OR([
        { ALT: () => $.CONSUME(Identifier) },
        { ALT: () => $.CONSUME(Integer) },
      ]);
    });

    this.performSelfAnalysis();
  }
}

const parser = new CoverParser();
const BaseVisitor = parser.getBaseCstVisitorConstructor();

class AstVisitor extends BaseVisitor {
  cover(ctx, errors) {
    const items = ctx.item ?? [];

    // If `=>` follows `)`, validate the items we already parsed as expressions.
    // Each item must be a parameter name.
    if (ctx.Arrow) {
      // `(a + b)` is valid on its own, but `(a + b) => a` fails at `+`.
      for (const item of items) {
        const { atom, Plus } = item.children;
        const invalid = atom[0].children.Integer?.[0] ?? Plus?.[0];
        if (invalid) {
          errors.push({ message: "Expected a parameter name", token: invalid });
        }
      }
      if (errors.length > 0) return;
      return {
        type: "ArrowFunction",
        params: items.map((item) => this.visit(item)),
        body: this.visit(ctx.body),
      };
    }

    // Without `=>`, the parentheses must contain at least one expression.
    if (items.length === 0) {
      errors.push({ message: "Expected an expression", token: ctx.RParen[0] });
      return;
    }

    // In `(a + b)`, the parentheses wrap a single expression.
    if (items.length === 1) return this.visit(items[0]);

    // In `(a, b)`, the comma combines the expressions into a sequence.
    // ECMAScript example:
    //   let count = 0;
    //   const result = (count++, count * 2);
    // The first expression increments `count` to 1. The second returns 2.
    return {
      type: "Sequence",
      expressions: items.map((item) => this.visit(item)),
    };
  }

  expression(ctx) {
    return ctx.atom
      .map((atom) => this.visit(atom))
      .reduce((left, right) => ({
        type: "Add",
        left,
        right,
      }));
  }

  atom(ctx) {
    if (ctx.Identifier) {
      return { type: "Identifier", name: ctx.Identifier[0].image };
    }
    return { type: "Integer", value: Number(ctx.Integer[0].image) };
  }
}

const visitor = new AstVisitor();
visitor.validateVisitor();

export function parse(text) {
  const { tokens, errors: lexErrors } = lexer.tokenize(text);
  parser.input = tokens;
  const cst = parser.cover();
  const parseErrors = parser.errors;
  const validationErrors = [];
  let ast;
  if (lexErrors.length === 0 && parseErrors.length === 0) {
    ast = visitor.visit(cst, validationErrors);
  }
  return { ast, lexErrors, parseErrors, validationErrors };
}
