import {
  createToken,
  EmbeddedActionsParser,
  Lexer,
  tokenMatcher,
} from "chevrotain";

const AnyToken = createToken({ name: "AnyToken", pattern: Lexer.NA });
function token(name, pattern) {
  // Use token categories so every emitted token matches the fallback's AnyToken.
  // See https://chevrotain.io/docs/features/token_categories.html
  return createToken({ name, pattern, categories: AnyToken });
}

const Space = createToken({
  name: "Space",
  pattern: /\s+/,
  group: Lexer.SKIPPED,
});
const Comment = createToken({
  name: "Comment",
  pattern: /\/\/[^\r\n]*|\/\*[\s\S]*?\*\//,
  group: Lexer.SKIPPED,
  line_breaks: true,
});
// Keep each string intact so its contents cannot start a dependency.
const QuotedString = token(
  "QuotedString",
  /"(?:\\.|[^"\\\r\n])*"|'(?:\\.|[^'\\\r\n])*'/,
);
const Import = token("Import", /import(?![\w$])/);
const Require = token("Require", /require(?![\w$])/);
const Identifier = token("Identifier", /[a-zA-Z_$][\w$]*/);
const LParen = token("LParen", /\(/);
const RParen = token("RParen", /\)/);
// We omit most JavaScript tokens. Without this fallback, lexer recovery
// would skip operators like `+`, so the parser would mistake `require(+"foo")`
// for a dependency on "foo".
const Other = token("Other", /./);

const tokens = [
  AnyToken,
  Space,
  Comment,
  QuotedString,
  Import,
  Require,
  Identifier,
  LParen,
  RParen,
  Other,
];
const lexer = new Lexer(tokens);

class DependencyParser extends EmbeddedActionsParser {
  constructor() {
    super(tokens);
    const $ = this;

    $.RULE("dependencies", () => {
      const names = [];
      $.MANY(() => {
        // At every token, one of the three alternatives must match so we can
        // consume the entire input without a parse error. Each GATE looks ahead
        // for a complete subrule match. Otherwise, the AnyToken fallback always matches.
        const module = $.OR([
          {
            GATE: () =>
              tokenMatcher($.LA(1), Import) &&
              tokenMatcher($.LA(2), QuotedString),
            ALT: () => $.SUBRULE($.sideEffectImport),
          },
          {
            GATE: () =>
              (tokenMatcher($.LA(1), Require) ||
                tokenMatcher($.LA(1), Import)) &&
              tokenMatcher($.LA(2), LParen) &&
              tokenMatcher($.LA(3), QuotedString) &&
              tokenMatcher($.LA(4), RParen),
            ALT: () => $.SUBRULE($.moduleCall),
          },
          {
            ALT: () => {
              // Skip only one token: the next one could start a match.
              $.CONSUME(AnyToken);
            },
          },
        ]);
        $.ACTION(() => {
          if (module) names.push(module.image.slice(1, -1));
        });
      });
      return names;
    });

    // import "pkg"
    $.RULE("sideEffectImport", () => {
      $.CONSUME(Import);
      return $.CONSUME(QuotedString);
    });

    // require("pkg") or import("pkg")
    $.RULE("moduleCall", () => {
      $.OR([
        { ALT: () => $.CONSUME(Require) },
        { ALT: () => $.CONSUME(Import) },
      ]);
      $.CONSUME(LParen);
      const module = $.CONSUME(QuotedString);
      $.CONSUME(RParen);
      return module;
    });

    this.performSelfAnalysis();
  }
}

const parser = new DependencyParser();

export function parse(text) {
  const { tokens, errors } = lexer.tokenize(text);
  parser.input = tokens;
  const dependencies = parser.dependencies();
  return { dependencies, lexErrors: errors, parseErrors: parser.errors };
}
