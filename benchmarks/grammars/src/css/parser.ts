import type * as Chevrotain from "@chevrotain/types";
import type { createVocabulary } from "./lexer.ts";

// Adapted from the CSS 2.1 grammar in benchmark_web/parsers/css.
export function defineParser(
  runtime: typeof Chevrotain,
  vocabulary: ReturnType<typeof createVocabulary>,
  outputCst: boolean,
  parserConfig: Chevrotain.IParserConfig,
) {
  const {
    CharsetSym,
    StringLiteral,
    SemiColon,
    Cdo,
    Cdc,
    ImportSym,
    Uri,
    MediaSym,
    LCurly,
    RCurly,
    Comma,
    Ident,
    PageSym,
    Colon,
    Slash,
    Plus,
    GreaterThan,
    Minus,
    Hash,
    Dot,
    Star,
    LSquare,
    Equals,
    Includes,
    Dasmatch,
    RSquare,
    Func,
    RParen,
    ImportantSym,
    Num,
    Percentage,
    Length,
    Ems,
    Exs,
    Angle,
    Time,
    Freq,
  } = vocabulary;
  const Parser = (
    outputCst ? runtime.CstParser : runtime.EmbeddedActionsParser
  ) as typeof runtime.EmbeddedActionsParser;

  const tokens = Object.values(vocabulary);
  class CssParser extends Parser {
    readonly rootRuleName = "stylesheet";
    declare stylesheet: () => Chevrotain.CstNode | undefined;
    readonly parse;
    declare charsetHeader: () => void;
    declare contents: () => void;
    declare cdcCdo: () => void;
    declare cssImport: () => void;
    declare media: () => void;
    declare media_list: () => void;
    declare medium: () => void;
    declare page: () => void;
    declare declarationsGroup: () => void;
    declare pseudo_page: () => void;
    declare operator: () => void;
    declare combinator: () => void;
    declare unary_operator: () => void;
    declare property: () => void;
    declare ruleset: () => void;
    declare selector: () => void;
    declare simple_selector: () => void;
    declare simple_selector_suffix: () => void;
    declare class: () => void;
    declare element_name: () => void;
    declare attrib: () => void;
    declare pseudo: () => void;
    declare declaration: () => void;
    declare prio: () => void;
    declare expr: () => void;
    declare term: () => void;
    declare cssFunction: () => void;
    declare hexcolor: () => void;

    constructor() {
      super(tokens, parserConfig);
      const $ = this;
      $.RULE(this.rootRuleName, () => {
        $.OPTION(() => $.SUBRULE($.charsetHeader));
        $.SUBRULE($.cdcCdo);
        $.MANY(() => {
          $.SUBRULE($.cssImport);
          $.SUBRULE2($.cdcCdo);
        });
        $.MANY2(() => $.SUBRULE($.contents));
      });
      this.parse = this[this.rootRuleName];
      $.RULE("charsetHeader", () => {
        $.CONSUME(CharsetSym);
        $.CONSUME(StringLiteral);
        $.CONSUME(SemiColon);
      });
      $.RULE("contents", () => {
        $.OR([
          { ALT: () => $.SUBRULE($.ruleset) },
          { ALT: () => $.SUBRULE($.media) },
          { ALT: () => $.SUBRULE($.page) },
        ]);
        $.SUBRULE3($.cdcCdo);
      });
      $.RULE("cdcCdo", () => {
        $.MANY(() => {
          $.OR([{ ALT: () => $.CONSUME(Cdo) }, { ALT: () => $.CONSUME(Cdc) }]);
        });
      });
      $.RULE("cssImport", () => {
        $.CONSUME(ImportSym);
        $.OR([
          { ALT: () => $.CONSUME(StringLiteral) },
          { ALT: () => $.CONSUME(Uri) },
        ]);
        $.OPTION(() => $.SUBRULE($.media_list));
        $.CONSUME(SemiColon);
      });
      $.RULE("media", () => {
        $.CONSUME(MediaSym);
        $.SUBRULE($.media_list);
        $.CONSUME(LCurly);
        $.SUBRULE($.ruleset);
        $.CONSUME(RCurly);
      });
      $.RULE("media_list", () => {
        $.AT_LEAST_ONE_SEP({ SEP: Comma, DEF: () => $.SUBRULE($.medium) });
      });
      $.RULE("medium", () => {
        $.CONSUME(Ident);
      });
      $.RULE("page", () => {
        $.CONSUME(PageSym);
        $.OPTION(() => $.SUBRULE($.pseudo_page));
        $.SUBRULE($.declarationsGroup);
      });
      $.RULE("declarationsGroup", () => {
        $.CONSUME(LCurly);
        $.OPTION(() => $.SUBRULE($.declaration));
        $.MANY(() => {
          $.CONSUME(SemiColon);
          $.OPTION2(() => $.SUBRULE2($.declaration));
        });
        $.CONSUME(RCurly);
      });
      $.RULE("pseudo_page", () => {
        $.CONSUME(Colon);
        $.CONSUME(Ident);
      });
      $.RULE("operator", () => {
        $.OR([
          { ALT: () => $.CONSUME(Slash) },
          { ALT: () => $.CONSUME(Comma) },
        ]);
      });
      $.RULE("combinator", () => {
        $.OR([
          { ALT: () => $.CONSUME(Plus) },
          { ALT: () => $.CONSUME(GreaterThan) },
        ]);
      });
      $.RULE("unary_operator", () => {
        $.OR([{ ALT: () => $.CONSUME(Minus) }, { ALT: () => $.CONSUME(Plus) }]);
      });
      $.RULE("property", () => {
        $.CONSUME(Ident);
      });
      $.RULE("ruleset", () => {
        $.MANY_SEP({ SEP: Comma, DEF: () => $.SUBRULE($.selector) });
        $.SUBRULE($.declarationsGroup);
      });
      $.RULE("selector", () => {
        $.SUBRULE($.simple_selector);
        $.OPTION(() => {
          $.OPTION2(() => $.SUBRULE($.combinator));
          $.SUBRULE($.selector);
        });
      });
      $.RULE("simple_selector", () => {
        $.OR([
          {
            ALT: () => {
              $.SUBRULE($.element_name);
              $.MANY(() => $.SUBRULE($.simple_selector_suffix));
            },
          },
          {
            ALT: () => {
              $.AT_LEAST_ONE(() => $.SUBRULE2($.simple_selector_suffix));
            },
          },
        ]);
      });
      $.RULE("simple_selector_suffix", () => {
        $.OR([
          { ALT: () => $.CONSUME(Hash) },
          { ALT: () => $.SUBRULE($.class) },
          { ALT: () => $.SUBRULE($.attrib) },
          { ALT: () => $.SUBRULE($.pseudo) },
        ]);
      });
      $.RULE("class", () => {
        $.CONSUME(Dot);
        $.CONSUME(Ident);
      });
      $.RULE("element_name", () => {
        $.OR([{ ALT: () => $.CONSUME(Ident) }, { ALT: () => $.CONSUME(Star) }]);
      });
      $.RULE("attrib", () => {
        $.CONSUME(LSquare);
        $.CONSUME(Ident);
        $.OPTION(() => {
          $.OR([
            { ALT: () => $.CONSUME(Equals) },
            { ALT: () => $.CONSUME(Includes) },
            { ALT: () => $.CONSUME(Dasmatch) },
          ]);
          $.OR2([
            { ALT: () => $.CONSUME2(Ident) },
            { ALT: () => $.CONSUME(StringLiteral) },
          ]);
        });
        $.CONSUME(RSquare);
      });
      $.RULE("pseudo", () => {
        $.CONSUME(Colon);
        $.OR([
          { ALT: () => $.CONSUME(Ident) },
          {
            ALT: () => {
              $.CONSUME(Func);
              $.OPTION(() => $.CONSUME2(Ident));
              $.CONSUME(RParen);
            },
          },
        ]);
      });
      $.RULE("declaration", () => {
        $.SUBRULE($.property);
        $.CONSUME(Colon);
        $.SUBRULE($.expr);
        $.OPTION(() => $.SUBRULE($.prio));
      });
      $.RULE("prio", () => {
        $.CONSUME(ImportantSym);
      });
      $.RULE("expr", () => {
        $.SUBRULE($.term);
        $.MANY(() => {
          $.OPTION(() => $.SUBRULE($.operator));
          $.SUBRULE2($.term);
        });
      });
      $.RULE("term", () => {
        $.OPTION(() => $.SUBRULE($.unary_operator));
        $.OR([
          { ALT: () => $.CONSUME(Num) },
          { ALT: () => $.CONSUME(Percentage) },
          { ALT: () => $.CONSUME(Length) },
          { ALT: () => $.CONSUME(Ems) },
          { ALT: () => $.CONSUME(Exs) },
          { ALT: () => $.CONSUME(Angle) },
          { ALT: () => $.CONSUME(Time) },
          { ALT: () => $.CONSUME(Freq) },
          { ALT: () => $.CONSUME(StringLiteral) },
          { ALT: () => $.CONSUME(Ident) },
          { ALT: () => $.CONSUME(Uri) },
          { ALT: () => $.SUBRULE($.hexcolor) },
          { ALT: () => $.SUBRULE($.cssFunction) },
        ]);
      });
      $.RULE("cssFunction", () => {
        $.CONSUME(Func);
        $.SUBRULE($.expr);
        $.CONSUME(RParen);
      });
      $.RULE("hexcolor", () => {
        $.CONSUME(Hash);
      });
      this.performSelfAnalysis();
    }

    atEnd() {
      return this.LA(1).tokenType === runtime.EOF;
    }
  }
  return CssParser;
}
