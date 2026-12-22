import type * as Chevrotain from "@chevrotain/types";
import type { createVocabulary } from "./tokens.ts";

// Adapted from benchmark_web/parsers/ecma5/ecma5_parser.js (ECMA-262, edition 5.1).
export function defineParser(
  runtime: typeof Chevrotain,
  t: ReturnType<typeof createVocabulary>,
  outputCst: boolean,
  parserConfig: Chevrotain.IParserConfig,
) {
  const Parser = (
    outputCst ? runtime.CstParser : runtime.EmbeddedActionsParser
  ) as typeof runtime.EmbeddedActionsParser;

  class Ecma5Parser extends Parser {
    readonly rootRuleName = "Program";
    readonly parse;
    private primaryAlternatives?: Chevrotain.IOrAlt<void>[];
    private arrayLiteralAlternatives?: Chevrotain.IOrAlt<void>[];
    private propertyAssignmentAlternatives?: Chevrotain.IOrAlt<void>[];
    private propertyNameAlternatives?: Chevrotain.IOrAlt<void>[];
    private memberBaseAlternatives?: Chevrotain.IOrAlt<void>[];
    private memberSuffixAlternatives?: Chevrotain.IOrAlt<void>[];
    private postfixAlternatives?: Chevrotain.IOrAlt<void>[];
    private unaryExpressionAlternatives?: Chevrotain.IOrAlt<void>[];
    private unaryAlternatives?: Chevrotain.IOrAlt<void>[];
    private statementAlternatives?: Chevrotain.IOrAlt<void>[];
    private binaryAlternatives?: Chevrotain.IOrAlt<void>[];
    private binaryNoInAlternatives?: Chevrotain.IOrAlt<void>[];
    private iterationAlternatives?: Chevrotain.IOrAlt<void>[];
    private tryAlternatives?: Chevrotain.IOrAlt<void>[];
    private sourceElementAlternatives?: Chevrotain.IOrAlt<void>[];
    declare PrimaryExpression: () => void;
    declare ParenthesisExpression: () => void;
    declare ArrayLiteral: () => void;
    declare ElementList: () => void;
    declare Elision: () => void;
    declare ObjectLiteral: () => void;
    declare PropertyAssignment: () => void;
    declare RegularPropertyAssignment: () => void;
    declare GetPropertyAssignment: () => void;
    declare SetPropertyAssignment: () => void;
    declare PropertyName: () => void;
    declare MemberCallNewExpression: () => void;
    declare BoxMemberExpression: () => void;
    declare DotMemberExpression: () => void;
    declare Arguments: () => void;
    declare PostfixExpression: () => void;
    declare UnaryExpression: () => void;
    declare BinaryExpression: () => void;
    declare BinaryExpressionNoIn: () => void;
    declare AssignmentExpression: () => void;
    declare AssignmentExpressionNoIn: () => void;
    declare Expression: () => void;
    declare ExpressionNoIn: () => void;
    declare Statement: () => void;
    declare Block: () => void;
    declare StatementList: () => void;
    declare VariableStatement: () => void;
    declare VariableDeclarationList: () => void;
    declare VariableDeclarationListNoIn: () => number | Chevrotain.CstNode;
    declare VariableDeclaration: () => void;
    declare VariableDeclarationNoIn: () => void;
    declare Initialiser: () => void;
    declare InitialiserNoIn: () => void;
    declare EmptyStatement: () => void;
    declare ExpressionStatement: () => void;
    declare IfStatement: () => void;
    declare IterationStatement: () => void;
    declare DoIteration: () => void;
    declare WhileIteration: () => void;
    declare ForIteration: () => void;
    declare ForHeaderParts: (inPossible: boolean) => void;
    declare ContinueStatement: () => void;
    declare BreakStatement: () => void;
    declare ReturnStatement: () => void;
    declare WithStatement: () => void;
    declare SwitchStatement: () => void;
    declare CaseBlock: () => void;
    declare CaseClauses: () => void;
    declare CaseClause: () => void;
    declare DefaultClause: () => void;
    declare LabelledStatement: () => void;
    declare ThrowStatement: () => void;
    declare TryStatement: () => void;
    declare Catch: () => void;
    declare Finally: () => void;
    declare DebuggerStatement: () => void;
    declare FunctionDeclaration: () => void;
    declare FunctionExpression: () => void;
    declare FormalParameterList: () => void;
    declare Program: () => Chevrotain.CstNode | undefined;
    declare SourceElements: () => void;

    constructor() {
      super(t, { maxLookahead: 2, ...parserConfig });
      const $ = this;
      $.RULE("PrimaryExpression", () => {
        $.OR(
          ($.primaryAlternatives ||= [
            { ALT: () => $.CONSUME(t.ThisTok) },
            { ALT: () => $.CONSUME(t.Identifier) },
            { ALT: () => $.CONSUME(t.AbsLiteral) },
            { ALT: () => $.SUBRULE($.ArrayLiteral) },
            { ALT: () => $.SUBRULE($.ObjectLiteral) },
            { ALT: () => $.SUBRULE($.ParenthesisExpression) },
          ]),
        );
      });

      $.RULE("ParenthesisExpression", () => {
        $.CONSUME(t.LParen);
        $.SUBRULE($.Expression);
        $.CONSUME(t.RParen);
      });

      $.RULE("ArrayLiteral", () => {
        $.CONSUME(t.LBracket);
        $.MANY(() => {
          $.OR(
            ($.arrayLiteralAlternatives ||= [
              { ALT: () => $.SUBRULE($.ElementList) },
              { ALT: () => $.SUBRULE($.Elision) },
            ]),
          );
        });
        $.CONSUME(t.RBracket);
      });

      $.RULE("ElementList", () => {
        $.SUBRULE($.AssignmentExpression);
        $.MANY(() => {
          $.SUBRULE2($.Elision);
          $.SUBRULE2($.AssignmentExpression);
        });
      });

      $.RULE("Elision", () => {
        $.AT_LEAST_ONE(() => {
          $.CONSUME(t.Comma);
        });
      });

      $.RULE("ObjectLiteral", () => {
        $.CONSUME(t.LCurly);
        $.OPTION(() => {
          $.SUBRULE($.PropertyAssignment);
          $.MANY(() => {
            $.CONSUME(t.Comma);
            $.SUBRULE2($.PropertyAssignment);
          });
          $.OPTION2(() => {
            $.CONSUME2(t.Comma);
          });
        });
        $.CONSUME(t.RCurly);
      });

      $.RULE("PropertyAssignment", () => {
        $.OR(
          ($.propertyAssignmentAlternatives ||= [
            { ALT: () => $.SUBRULE($.RegularPropertyAssignment) },
            { ALT: () => $.SUBRULE($.GetPropertyAssignment) },
            { ALT: () => $.SUBRULE($.SetPropertyAssignment) },
          ]),
        );
      });

      $.RULE("RegularPropertyAssignment", () => {
        $.SUBRULE($.PropertyName);
        $.CONSUME(t.Colon);
        $.SUBRULE($.AssignmentExpression);
      });

      $.RULE("GetPropertyAssignment", () => {
        $.CONSUME(t.GetTok);
        $.SUBRULE($.PropertyName);
        $.CONSUME(t.LParen);
        $.CONSUME(t.RParen);
        $.CONSUME(t.LCurly);
        $.SUBRULE($.SourceElements);
        $.CONSUME(t.RCurly);
      });

      $.RULE("SetPropertyAssignment", () => {
        $.CONSUME(t.SetTok);
        $.SUBRULE($.PropertyName);
        $.CONSUME2(t.LParen);
        $.CONSUME(t.Identifier);
        $.CONSUME(t.RParen);
        $.CONSUME(t.LCurly);
        $.SUBRULE($.SourceElements);
        $.CONSUME(t.RCurly);
      });

      $.RULE("PropertyName", () => {
        $.OR(
          ($.propertyNameAlternatives ||= [
            { ALT: () => $.CONSUME(t.IdentifierName) },
            { ALT: () => $.CONSUME(t.StringLiteral) },
            { ALT: () => $.CONSUME(t.NumericLiteral) },
          ]),
        );
      });

      $.RULE("MemberCallNewExpression", () => {
        $.MANY(() => {
          $.CONSUME(t.NewTok);
        });

        $.OR(
          ($.memberBaseAlternatives ||= [
            { ALT: () => $.SUBRULE($.PrimaryExpression) },
            { ALT: () => $.SUBRULE($.FunctionExpression) },
          ]),
        );

        $.MANY2(() => {
          $.OR2(
            ($.memberSuffixAlternatives ||= [
              { ALT: () => $.SUBRULE($.BoxMemberExpression) },
              { ALT: () => $.SUBRULE($.DotMemberExpression) },
              { ALT: () => $.SUBRULE($.Arguments) },
            ]),
          );
        });
      });

      $.RULE("BoxMemberExpression", () => {
        $.CONSUME(t.LBracket);
        $.SUBRULE($.Expression);
        $.CONSUME(t.RBracket);
      });

      $.RULE("DotMemberExpression", () => {
        $.CONSUME(t.Dot);
        $.CONSUME(t.IdentifierName);
      });

      $.RULE("Arguments", () => {
        $.CONSUME(t.LParen);
        $.OPTION(() => {
          $.SUBRULE($.AssignmentExpression);
          $.MANY(() => {
            $.CONSUME(t.Comma);
            $.SUBRULE2($.AssignmentExpression);
          });
        });
        $.CONSUME(t.RParen);
      });

      $.RULE("PostfixExpression", () => {
        $.SUBRULE($.MemberCallNewExpression);
        $.OPTION({
          GATE: this.noLineTerminatorHere,
          DEF: () => {
            $.OR(
              ($.postfixAlternatives ||= [
                { ALT: () => $.CONSUME(t.PlusPlus) },
                { ALT: () => $.CONSUME(t.MinusMinus) },
              ]),
            );
          },
        });
      });

      $.RULE("UnaryExpression", () => {
        $.OR(
          ($.unaryExpressionAlternatives ||= [
            { ALT: () => $.SUBRULE($.PostfixExpression) },
            {
              ALT: () => {
                $.OR2(
                  ($.unaryAlternatives ||= [
                    { ALT: () => $.CONSUME(t.DeleteTok) },
                    { ALT: () => $.CONSUME(t.VoidTok) },
                    { ALT: () => $.CONSUME(t.TypeOfTok) },
                    { ALT: () => $.CONSUME(t.PlusPlus) },
                    { ALT: () => $.CONSUME(t.MinusMinus) },
                    { ALT: () => $.CONSUME(t.Plus) },
                    { ALT: () => $.CONSUME(t.Minus) },
                    { ALT: () => $.CONSUME(t.Tilde) },
                    { ALT: () => $.CONSUME(t.Exclamation) },
                  ]),
                );
                $.SUBRULE($.UnaryExpression);
              },
            },
          ]),
        );
      });

      $.RULE("BinaryExpression", () => {
        $.SUBRULE($.UnaryExpression);
        $.MANY(() => {
          $.OR(
            ($.binaryAlternatives ||= [
              { ALT: () => $.CONSUME(t.AbsAssignmentOperator) },
              { ALT: () => $.CONSUME(t.VerticalBarVerticalBar) },
              { ALT: () => $.CONSUME(t.AmpersandAmpersand) },
              { ALT: () => $.CONSUME(t.VerticalBar) },
              { ALT: () => $.CONSUME(t.Circumflex) },
              { ALT: () => $.CONSUME(t.Ampersand) },
              { ALT: () => $.CONSUME(t.AbsEqualityOperator) },
              { ALT: () => $.CONSUME(t.AbsRelationalOperator) },
              { ALT: () => $.CONSUME(t.InstanceOfTok) },
              { ALT: () => $.CONSUME(t.InTok) },
              { ALT: () => $.CONSUME(t.AbsShiftOperator) },
              {
                ALT: () => $.CONSUME(t.AbsMultiplicativeOperator),
              },
              { ALT: () => $.CONSUME(t.AbsAdditiveOperator) },
            ]),
          );
          $.SUBRULE2($.UnaryExpression);
        });
      });

      $.RULE("BinaryExpressionNoIn", () => {
        $.SUBRULE($.UnaryExpression);
        $.MANY(() => {
          $.OR(
            ($.binaryNoInAlternatives ||= [
              { ALT: () => $.CONSUME(t.AbsAssignmentOperator) },
              { ALT: () => $.CONSUME(t.VerticalBarVerticalBar) },
              { ALT: () => $.CONSUME(t.AmpersandAmpersand) },
              { ALT: () => $.CONSUME(t.VerticalBar) },
              { ALT: () => $.CONSUME(t.Circumflex) },
              { ALT: () => $.CONSUME(t.Ampersand) },
              { ALT: () => $.CONSUME(t.AbsEqualityOperator) },
              { ALT: () => $.CONSUME(t.AbsRelationalOperator) },
              { ALT: () => $.CONSUME(t.InstanceOfTok) },
              { ALT: () => $.CONSUME(t.AbsShiftOperator) },
              {
                ALT: () => $.CONSUME(t.AbsMultiplicativeOperator),
              },
              { ALT: () => $.CONSUME(t.AbsAdditiveOperator) },
            ]),
          );
          $.SUBRULE2($.UnaryExpression);
        });
      });

      $.RULE("AssignmentExpression", () => {
        $.SUBRULE($.BinaryExpression);
        $.OPTION(() => {
          $.CONSUME(t.Question);
          $.SUBRULE($.AssignmentExpression);
          $.CONSUME(t.Colon);
          $.SUBRULE2($.AssignmentExpression);
        });
      });

      $.RULE("AssignmentExpressionNoIn", () => {
        $.SUBRULE($.BinaryExpressionNoIn);
        $.OPTION(() => {
          $.CONSUME(t.Question);
          $.SUBRULE($.AssignmentExpression);
          $.CONSUME(t.Colon);
          $.SUBRULE2($.AssignmentExpressionNoIn);
        });
      });

      $.RULE("Expression", () => {
        $.SUBRULE($.AssignmentExpression);
        $.MANY(() => {
          $.CONSUME(t.Comma);
          $.SUBRULE2($.AssignmentExpression);
        });
      });

      $.RULE("ExpressionNoIn", () => {
        $.SUBRULE($.AssignmentExpressionNoIn);
        $.MANY(() => {
          $.CONSUME(t.Comma);
          $.SUBRULE2($.AssignmentExpressionNoIn);
        });
      });

      $.RULE("Statement", () => {
        $.OR(
          ($.statementAlternatives ||= [
            { ALT: () => $.SUBRULE($.Block), IGNORE_AMBIGUITIES: true },
            { ALT: () => $.SUBRULE($.VariableStatement) },
            { ALT: () => $.SUBRULE($.EmptyStatement) },

            { ALT: () => $.SUBRULE($.LabelledStatement) },
            { ALT: () => $.SUBRULE($.ExpressionStatement) },
            { ALT: () => $.SUBRULE($.IfStatement) },
            { ALT: () => $.SUBRULE($.IterationStatement) },
            { ALT: () => $.SUBRULE($.ContinueStatement) },
            { ALT: () => $.SUBRULE($.BreakStatement) },
            { ALT: () => $.SUBRULE($.ReturnStatement) },
            { ALT: () => $.SUBRULE($.WithStatement) },
            { ALT: () => $.SUBRULE($.SwitchStatement) },
            { ALT: () => $.SUBRULE($.ThrowStatement) },
            { ALT: () => $.SUBRULE($.TryStatement) },
            { ALT: () => $.SUBRULE($.DebuggerStatement) },
          ]),
        );
      });

      $.RULE("Block", () => {
        $.CONSUME(t.LCurly);
        $.OPTION(() => {
          $.SUBRULE($.StatementList);
        });
        $.CONSUME(t.RCurly);
      });

      $.RULE("StatementList", () => {
        $.AT_LEAST_ONE(() => {
          $.SUBRULE($.Statement);
        });
      });

      $.RULE("VariableStatement", () => {
        $.CONSUME(t.VarTok);
        $.SUBRULE($.VariableDeclarationList);
        $.semicolon();
      });

      $.RULE("VariableDeclarationList", () => {
        $.SUBRULE($.VariableDeclaration);
        $.MANY(() => {
          $.CONSUME(t.Comma);
          $.SUBRULE2($.VariableDeclaration);
        });
      });

      $.RULE("VariableDeclarationListNoIn", () => {
        let numOfVars = 1;
        $.SUBRULE($.VariableDeclarationNoIn);
        $.MANY(() => {
          $.CONSUME(t.Comma);
          $.SUBRULE2($.VariableDeclarationNoIn);
          numOfVars++;
        });
        return numOfVars;
      });

      $.RULE("VariableDeclaration", () => {
        $.CONSUME(t.Identifier);
        $.OPTION(() => {
          $.SUBRULE($.Initialiser);
        });
      });

      $.RULE("VariableDeclarationNoIn", () => {
        $.CONSUME(t.Identifier);
        $.OPTION(() => {
          $.SUBRULE($.InitialiserNoIn);
        });
      });

      $.RULE("Initialiser", () => {
        $.CONSUME(t.Eq);
        $.SUBRULE($.AssignmentExpression);
      });

      $.RULE("InitialiserNoIn", () => {
        $.CONSUME(t.Eq);
        $.SUBRULE($.AssignmentExpressionNoIn);
      });

      $.RULE("EmptyStatement", () => {
        $.CONSUME(t.Semicolon);
      });

      $.RULE("ExpressionStatement", () => {
        $.SUBRULE($.Expression);
        // Statement lookahead must accept a lone identifier without a trailing semicolon.
        const explicit = $.OPTION(() => $.CONSUME(t.Semicolon));
        if (!$.RECORDING_PHASE && !explicit && !$.canInsertSemicolon())
          throw Error("Missing semicolon after expression");
      });

      $.RULE("IfStatement", () => {
        $.CONSUME(t.IfTok);
        $.CONSUME(t.LParen);
        $.SUBRULE($.Expression);
        $.CONSUME(t.RParen);
        $.SUBRULE($.Statement);

        $.OPTION(() => {
          $.CONSUME(t.ElseTok);
          $.SUBRULE2($.Statement);
        });
      });

      $.RULE("IterationStatement", () => {
        $.OR(
          ($.iterationAlternatives ||= [
            { ALT: () => $.SUBRULE($.DoIteration) },
            { ALT: () => $.SUBRULE($.WhileIteration) },
            { ALT: () => $.SUBRULE($.ForIteration) },
          ]),
        );
      });

      $.RULE("DoIteration", () => {
        $.CONSUME(t.DoTok);
        $.SUBRULE($.Statement);
        $.CONSUME(t.WhileTok);
        $.CONSUME(t.LParen);
        $.SUBRULE($.Expression);
        $.CONSUME(t.RParen);
        $.semicolon();
      });

      $.RULE("WhileIteration", () => {
        $.CONSUME(t.WhileTok);
        $.CONSUME(t.LParen);
        $.SUBRULE($.Expression);
        $.CONSUME(t.RParen);
        $.SUBRULE($.Statement);
      });

      $.RULE("ForIteration", () => {
        let inPossible = false;

        $.CONSUME(t.ForTok);
        $.CONSUME(t.LParen);
        // Do not cache: both alternatives update this call's local inPossible flag.
        $.OR([
          {
            ALT: () => {
              $.CONSUME(t.VarTok);
              const declarations = $.SUBRULE($.VariableDeclarationListNoIn);
              // A for-in header permits exactly one declaration in either parser mode.
              inPossible = $.ACTION(() =>
                typeof declarations === "number"
                  ? declarations === 1
                  : declarations.children.VariableDeclarationNoIn.length === 1,
              );
              $.SUBRULE($.ForHeaderParts, { ARGS: [inPossible] });
            },
          },
          {
            ALT: () => {
              $.OPTION(() => {
                $.SUBRULE($.ExpressionNoIn);
                inPossible = true;
              });
              $.SUBRULE2($.ForHeaderParts, { ARGS: [inPossible] });
            },
          },
        ]);
        $.CONSUME(t.RParen);
        $.SUBRULE($.Statement);
      });

      $.RULE("ForHeaderParts", (inPossible: boolean) => {
        // Do not cache: the gate must read the current call's inPossible argument.
        $.OR([
          {
            ALT: () => {
              $.CONSUME(t.Semicolon);
              $.OPTION(() => {
                $.SUBRULE($.Expression);
              });

              $.CONSUME2(t.Semicolon);
              $.OPTION2(() => {
                $.SUBRULE2($.Expression);
              });
            },
          },
          {
            GATE: () => inPossible,
            ALT: () => {
              $.CONSUME(t.InTok);
              $.SUBRULE3($.Expression);
            },
          },
        ]);
      });

      $.RULE("ContinueStatement", () => {
        $.CONSUME(t.ContinueTok);
        $.OPTION({
          GATE: this.noLineTerminatorHere,
          DEF: () => {
            $.CONSUME(t.Identifier);
          },
        });
        $.semicolon();
      });

      $.RULE("BreakStatement", () => {
        $.CONSUME(t.BreakTok);
        $.OPTION({
          GATE: this.noLineTerminatorHere,
          DEF: () => {
            $.CONSUME(t.Identifier);
          },
        });
        $.semicolon();
      });

      $.RULE("ReturnStatement", () => {
        $.CONSUME(t.ReturnTok);
        $.OPTION({
          GATE: this.noLineTerminatorHere,
          DEF: () => {
            $.SUBRULE($.Expression);
          },
        });
        $.semicolon();
      });

      $.RULE("WithStatement", () => {
        $.CONSUME(t.WithTok);
        $.CONSUME(t.LParen);
        $.SUBRULE($.Expression);
        $.CONSUME(t.RParen);
        $.SUBRULE($.Statement);
      });

      $.RULE("SwitchStatement", () => {
        $.CONSUME(t.SwitchTok);
        $.CONSUME(t.LParen);
        $.SUBRULE($.Expression);
        $.CONSUME(t.RParen);
        $.SUBRULE($.CaseBlock);
      });

      $.RULE("CaseBlock", () => {
        $.CONSUME(t.LCurly);
        $.OPTION(() => {
          $.SUBRULE($.CaseClauses);
        });
        $.OPTION2(() => {
          $.SUBRULE($.DefaultClause);
        });
        $.OPTION3(() => {
          $.SUBRULE2($.CaseClauses);
        });
        $.CONSUME(t.RCurly);
      });

      $.RULE("CaseClauses", () => {
        $.AT_LEAST_ONE(() => {
          $.SUBRULE($.CaseClause);
        });
      });

      $.RULE("CaseClause", () => {
        $.CONSUME(t.CaseTok);
        $.SUBRULE($.Expression);
        $.CONSUME(t.Colon);
        $.OPTION(() => {
          $.SUBRULE($.StatementList);
        });
      });

      $.RULE("DefaultClause", () => {
        $.CONSUME(t.DefaultTok);
        $.CONSUME(t.Colon);
        $.OPTION(() => {
          $.SUBRULE($.StatementList);
        });
      });

      $.RULE("LabelledStatement", () => {
        $.CONSUME(t.Identifier);
        $.CONSUME(t.Colon);
        $.OPTION(() => {
          $.SUBRULE($.Statement);
        });
      });

      $.RULE("ThrowStatement", () => {
        $.CONSUME(t.ThrowTok);
        $.ACTION(() => {
          if (!this.noLineTerminatorHere())
            throw Error("A line terminator cannot follow throw");
        });
        $.SUBRULE($.Expression);
        $.semicolon();
      });

      $.RULE("TryStatement", () => {
        $.CONSUME(t.TryTok);
        $.SUBRULE($.Block);

        $.OR(
          ($.tryAlternatives ||= [
            {
              ALT: () => {
                $.SUBRULE($.Catch);
                $.OPTION(() => {
                  $.SUBRULE($.Finally);
                });
              },
            },
            { ALT: () => $.SUBRULE2($.Finally) },
          ]),
        );
      });

      $.RULE("Catch", () => {
        $.CONSUME(t.CatchTok);
        $.CONSUME(t.LParen);
        $.CONSUME(t.Identifier);
        $.CONSUME(t.RParen);
        $.SUBRULE($.Block);
      });

      $.RULE("Finally", () => {
        $.CONSUME(t.FinallyTok);
        $.SUBRULE($.Block);
      });

      $.RULE("DebuggerStatement", () => {
        $.CONSUME(t.DebuggerTok);
        $.semicolon();
      });

      $.RULE("FunctionDeclaration", () => {
        $.CONSUME(t.FunctionTok);
        $.CONSUME(t.Identifier);
        $.CONSUME(t.LParen);
        $.OPTION(() => {
          $.SUBRULE($.FormalParameterList);
        });
        $.CONSUME(t.RParen);
        $.CONSUME(t.LCurly);
        $.SUBRULE($.SourceElements);
        $.CONSUME(t.RCurly);
      });

      $.RULE("FunctionExpression", () => {
        $.CONSUME(t.FunctionTok);
        $.OPTION1(() => {
          $.CONSUME(t.Identifier);
        });
        $.CONSUME(t.LParen);
        $.OPTION2(() => {
          $.SUBRULE($.FormalParameterList);
        });
        $.CONSUME(t.RParen);
        $.CONSUME(t.LCurly);
        $.SUBRULE($.SourceElements);
        $.CONSUME(t.RCurly);
      });

      $.RULE("FormalParameterList", () => {
        $.CONSUME(t.Identifier);
        $.MANY(() => {
          $.CONSUME(t.Comma);
          $.CONSUME2(t.Identifier);
        });
      });

      $.RULE("Program", () => {
        $.SUBRULE($.SourceElements);
      });

      $.RULE("SourceElements", () => {
        $.MANY(() => {
          $.OR(
            ($.sourceElementAlternatives ||= [
              {
                ALT: () => $.SUBRULE($.FunctionDeclaration),
                IGNORE_AMBIGUITIES: true,
              },
              { ALT: () => $.SUBRULE($.Statement) },
            ]),
          );
        });
      });

      this.parse = this.Program;
      this.performSelfAnalysis();
    }

    private noLineTerminatorHere() {
      return this.LA(0).endLine === this.LA(1).startLine;
    }

    private canInsertSemicolon() {
      const next = this.LA(1).tokenType;
      return (
        next === t.RCurly ||
        next === runtime.EOF ||
        !this.noLineTerminatorHere()
      );
    }

    // Empty statements and for-loop headers consume mandatory semicolons directly.
    private semicolon() {
      if (
        this.RECORDING_PHASE ||
        this.LA(1).tokenType === t.Semicolon ||
        !this.canInsertSemicolon()
      )
        this.CONSUME(t.Semicolon);
    }

    atEnd() {
      return this.LA(1).tokenType === runtime.EOF;
    }
  }
  return Ecma5Parser;
}
