/**
 * MiniJava benchmark grammar.
 *
 * Original MiniJava specification (Appel & Palsberg):
 * https://www.cs.tufts.edu/~sguyer/classes/comp181-2006/minijava.html
 *
 * Warpstone's parser implementation serves as the specification for its
 * extended MiniJava dialect:
 * https://github.com/CptWesley/Warpstone/blob/85fb8a26faae2c575fbfd5c9ee88aa0195a31e46/src/Warpstone.Benchmarks/MiniJava/Warpstone3MiniJava.cs
 *
 * Unlike Warpstone, this benchmark parses binary expressions without
 * operator precedence.
 */
import type { CstNode, IOrAlt, IParserConfig } from "@chevrotain/types";
import type { createVocabulary } from "./lexer.ts";

export function defineParser(
  runtime: typeof import("@chevrotain/types"),
  t: ReturnType<typeof createVocabulary>,
  outputCst: boolean,
  parserConfig: IParserConfig,
) {
  const Parser = (
    outputCst ? runtime.CstParser : runtime.EmbeddedActionsParser
  ) as typeof runtime.EmbeddedActionsParser;
  const tokens = Object.values(t);

  class MiniJavaParser extends Parser {
    readonly rootRuleName = "compilationUnit";
    private memberAlternatives?: IOrAlt<void>[];
    private typeAlternatives?: IOrAlt<void>[];
    private statementAlternatives?: IOrAlt<void>[];
    private declarationOrExpression?: IOrAlt<void>[];
    private unaryAlternatives?: IOrAlt<void>[];
    private postfixAlternatives?: IOrAlt<void>[];
    private primaryAlternatives?: IOrAlt<void>[];
    private newTypeAlternatives?: IOrAlt<void>[];
    private newSuffixAlternatives?: IOrAlt<void>[];

    constructor() {
      super(tokens, { maxLookahead: 3, ...parserConfig });
      this.performSelfAnalysis();
    }

    // Original MiniJava requires a main class first, then allows more classes.
    // Warpstone allows one or more classes, and any of them can define main.
    public compilationUnit = this.RULE(this.rootRuleName, () => {
      this.AT_LEAST_ONE(() => this.SUBRULE(this.classDeclaration));
    }) as () => CstNode | undefined;

    readonly parse = this.compilationUnit;

    private classDeclaration = this.RULE("classDeclaration", () => {
      this.CONSUME(t.Class);
      this.CONSUME(t.Identifier);
      this.OPTION(() => {
        this.CONSUME(t.Extends);
        this.CONSUME2(t.Identifier);
      });
      this.CONSUME(t.LCurly);
      this.MANY(() => this.SUBRULE(this.member));
      this.CONSUME(t.RCurly);
    });

    private member = this.RULE("member", () => {
      this.MANY(() => this.CONSUME(t.Modifier));
      this.SUBRULE(this.typedName);
      this.OR(
        (this.memberAlternatives ||= [
          { ALT: () => this.SUBRULE(this.methodDeclarationRest) },
          { ALT: () => this.SUBRULE(this.initializer) },
        ]),
      );
    });

    private methodDeclarationRest = this.RULE("methodDeclarationRest", () => {
      this.CONSUME(t.LParen);
      this.MANY_SEP({
        SEP: t.Comma,
        DEF: () => this.SUBRULE(this.typedName),
      });
      this.CONSUME(t.RParen);
      this.SUBRULE(this.block);
    });

    private typedName = this.RULE("typedName", () => {
      this.OR(
        (this.typeAlternatives ||= [
          { ALT: () => this.CONSUME(t.Int) },
          { ALT: () => this.CONSUME(t.Boolean) },
          { ALT: () => this.CONSUME(t.Void) },
          { ALT: () => this.CONSUME(t.Identifier) },
        ]),
      );
      this.OPTION(() => {
        this.CONSUME(t.LSquare);
        this.CONSUME(t.RSquare);
      });
      this.CONSUME2(t.Identifier);
    });

    private block = this.RULE("block", () => {
      this.CONSUME(t.LCurly);
      this.MANY(() => this.SUBRULE(this.statement));
      this.CONSUME(t.RCurly);
    });

    private statement = this.RULE("statement", () => {
      this.OR(
        (this.statementAlternatives ||= [
          { ALT: () => this.SUBRULE(this.block) },
          { ALT: () => this.SUBRULE(this.ifStatement) },
          { ALT: () => this.SUBRULE(this.whileStatement) },
          { ALT: () => this.SUBRULE(this.returnStatement) },
          { ALT: () => this.SUBRULE(this.declarationOrExpressionStatement) },
        ]),
      );
    });

    private ifStatement = this.RULE("ifStatement", () => {
      this.CONSUME(t.If);
      this.SUBRULE(this.parenthesized);
      this.SUBRULE(this.statement);
      this.OPTION(() => {
        this.CONSUME(t.Else);
        this.SUBRULE2(this.statement);
      });
    });

    private whileStatement = this.RULE("whileStatement", () => {
      this.CONSUME(t.While);
      this.SUBRULE(this.parenthesized);
      this.SUBRULE(this.statement);
    });

    private returnStatement = this.RULE("returnStatement", () => {
      this.CONSUME(t.Return);
      this.OPTION(() => this.SUBRULE(this.expression));
      this.CONSUME(t.Semicolon);
    });

    private declarationOrExpressionStatement = this.RULE(
      "declarationOrExpressionStatement",
      () => {
        // Requires K=3 lookahead to distinguish array declarations from array access.
        this.OR(
          (this.declarationOrExpression ||= [
            { ALT: () => this.SUBRULE(this.typedName) },
            { ALT: () => this.SUBRULE(this.expression) },
          ]),
        );
        this.SUBRULE(this.initializer);
      },
    );

    private initializer = this.RULE("initializer", () => {
      this.OPTION(() => {
        this.CONSUME(t.Assign);
        this.SUBRULE(this.expression);
      });
      this.CONSUME(t.Semicolon);
    });

    private parenthesized = this.RULE("parenthesized", () => {
      this.CONSUME(t.LParen);
      this.SUBRULE(this.expression);
      this.CONSUME(t.RParen);
    });

    // Like Swift, we parse infix expressions as a flat list. Swift applies
    // precedence in a later step, which this benchmark omits.
    // https://docs.swift.org/swift-book/documentation/the-swift-programming-language/expressions/#Infix-Expressions
    private expression = this.RULE("expression", () => {
      this.SUBRULE(this.unaryExpression);
      this.MANY(() => {
        this.CONSUME(t.BinaryOperator);
        this.SUBRULE2(this.unaryExpression);
      });
    });

    private unaryExpression = this.RULE("unaryExpression", () => {
      this.MANY(() => {
        this.OR(
          (this.unaryAlternatives ||= [
            { ALT: () => this.CONSUME(t.Not) },
            { ALT: () => this.CONSUME(t.Minus) },
          ]),
        );
      });
      this.SUBRULE(this.postfixExpression);
    });

    private postfixExpression = this.RULE("postfixExpression", () => {
      this.SUBRULE(this.primaryExpression);
      this.MANY(() => {
        this.OR(
          (this.postfixAlternatives ||= [
            {
              ALT: () => {
                this.CONSUME(t.Dot);
                this.CONSUME(t.Identifier);
              },
            },
            { ALT: () => this.SUBRULE(this.argumentsList) },
            { ALT: () => this.SUBRULE(this.index) },
          ]),
        );
      });
    });

    private primaryExpression = this.RULE("primaryExpression", () => {
      this.OR(
        (this.primaryAlternatives ||= [
          { ALT: () => this.CONSUME(t.IntegerLiteral) },
          { ALT: () => this.CONSUME(t.StringLiteral) },
          { ALT: () => this.CONSUME(t.True) },
          { ALT: () => this.CONSUME(t.False) },
          { ALT: () => this.CONSUME(t.Null) },
          { ALT: () => this.CONSUME(t.This) },
          { ALT: () => this.CONSUME(t.Identifier) },
          { ALT: () => this.SUBRULE(this.parenthesized) },
          { ALT: () => this.SUBRULE(this.newExpression) },
        ]),
      );
    });

    private newExpression = this.RULE("newExpression", () => {
      this.CONSUME(t.New);
      this.OR(
        (this.newTypeAlternatives ||= [
          { ALT: () => this.CONSUME(t.Int) },
          { ALT: () => this.CONSUME(t.Identifier) },
        ]),
      );
      this.OR2(
        (this.newSuffixAlternatives ||= [
          { ALT: () => this.SUBRULE(this.index) },
          { ALT: () => this.SUBRULE(this.argumentsList) },
        ]),
      );
    });

    private argumentsList = this.RULE("argumentsList", () => {
      this.CONSUME(t.LParen);
      this.MANY_SEP({ SEP: t.Comma, DEF: () => this.SUBRULE(this.expression) });
      this.CONSUME(t.RParen);
    });

    private index = this.RULE("index", () => {
      this.CONSUME(t.LSquare);
      this.SUBRULE(this.expression);
      this.CONSUME(t.RSquare);
    });

    atEnd() {
      return this.LA(1).tokenType === runtime.EOF;
    }
  }
  return MiniJavaParser;
}
