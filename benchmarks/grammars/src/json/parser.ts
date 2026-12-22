import type * as Chevrotain from "@chevrotain/types";
import type { createVocabulary } from "./lexer.ts";

export function defineParser(
  runtime: typeof Chevrotain,
  vocabulary: ReturnType<typeof createVocabulary>,
  outputCst: boolean,
  parserConfig: Chevrotain.IParserConfig,
) {
  const {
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
  } = vocabulary;
  // Both parsers use the same DSL here. Only the root result escapes the grammar.
  const Parser = (
    outputCst ? runtime.CstParser : runtime.EmbeddedActionsParser
  ) as typeof runtime.EmbeddedActionsParser;

  const tokens = Object.values(vocabulary);
  class JsonParser extends Parser {
    readonly rootRuleName = "json";
    declare json: () => Chevrotain.CstNode | undefined;
    readonly parse;
    declare object: () => void;
    declare objectItem: () => void;
    declare array: () => void;
    declare value: () => void;
    private rootAlternatives?: Chevrotain.IOrAlt<void>[];
    private valueAlternatives?: Chevrotain.IOrAlt<void>[];

    constructor() {
      super(tokens, { maxLookahead: 2, ...parserConfig });
      const $ = this;
      $.RULE(this.rootRuleName, () => {
        $.OR(
          ($.rootAlternatives ||= [
            {
              ALT: () => {
                $.SUBRULE($.object);
              },
            },
            {
              ALT: () => {
                $.SUBRULE($.array);
              },
            },
          ]),
        );
      });
      this.parse = this[this.rootRuleName];
      $.RULE("object", () => {
        $.CONSUME(LCurly);
        $.OPTION(() => {
          $.SUBRULE($.objectItem);
          $.MANY(() => {
            $.CONSUME(Comma);
            $.SUBRULE2($.objectItem);
          });
        });
        $.CONSUME(RCurly);
      });
      $.RULE("objectItem", () => {
        $.CONSUME(StringLiteral);
        $.CONSUME(Colon);
        $.SUBRULE($.value);
      });
      $.RULE("array", () => {
        $.CONSUME(LSquare);
        $.OPTION(() => {
          $.SUBRULE($.value);
          $.MANY(() => {
            $.CONSUME(Comma);
            $.SUBRULE2($.value);
          });
        });
        $.CONSUME(RSquare);
      });
      $.RULE("value", () => {
        $.OR(
          ($.valueAlternatives ||= [
            { ALT: () => $.CONSUME(StringLiteral) },
            { ALT: () => $.CONSUME(NumberLiteral) },
            { ALT: () => $.SUBRULE($.object) },
            { ALT: () => $.SUBRULE($.array) },
            { ALT: () => $.CONSUME(True) },
            { ALT: () => $.CONSUME(False) },
            { ALT: () => $.CONSUME(Null) },
          ]),
        );
      });
      this.performSelfAnalysis();
    }

    atEnd() {
      return this.LA(1).tokenType === runtime.EOF;
    }
  }
  return JsonParser;
}
