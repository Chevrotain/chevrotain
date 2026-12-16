import type * as Chevrotain from "@chevrotain/types";

export function createVocabulary({ createToken }: typeof Chevrotain) {
  const IdentifierName = createToken({ name: "IdentifierName" });
  const Identifier = createToken({
    name: "Identifier",
    categories: IdentifierName,
  });
  const AbsAnyKeyword = createToken({
    name: "AbsAnyKeyword",
    categories: IdentifierName,
  });
  const AbsKeyword = createToken({
    name: "AbsKeyword",
    categories: AbsAnyKeyword,
  });
  const AbsLiteral = createToken({ name: "AbsLiteral" });
  const AbsBooleanLiteral = createToken({
    name: "AbsBooleanLiteral",
    categories: AbsLiteral,
  });
  const AbsPunctuator = createToken({ name: "AbsPunctuator" });
  const operator = (name: string) =>
    createToken({ name, categories: AbsPunctuator });
  const AbsMultiplicativeOperator = operator("AbsMultiplicativeOperator");
  const AbsAdditiveOperator = operator("AbsAdditiveOperator");
  const AbsShiftOperator = operator("AbsShiftOperator");
  const AbsRelationalOperator = operator("AbsRelationalOperator");
  const AbsEqualityOperator = operator("AbsEqualityOperator");
  const AbsAssignmentOperator = operator("AbsAssignmentOperator");

  function token(name: string, pattern: string, categories = AbsPunctuator) {
    return createToken({ name, pattern, categories });
  }

  return {
    IdentifierName,
    Identifier,
    AbsAnyKeyword,
    AbsKeyword,
    AbsLiteral,
    AbsBooleanLiteral,
    AbsPunctuator,
    AbsMultiplicativeOperator,
    AbsAdditiveOperator,
    AbsShiftOperator,
    AbsRelationalOperator,
    AbsEqualityOperator,
    AbsAssignmentOperator,
    SetTok: token("SetTok", "set", Identifier),
    GetTok: token("GetTok", "get", Identifier),
    BreakTok: token("BreakTok", "break", AbsKeyword),
    DoTok: token("DoTok", "do", AbsKeyword),
    InstanceOfTok: token("InstanceOfTok", "instanceof", AbsKeyword),
    TypeOfTok: token("TypeOfTok", "typeof", AbsKeyword),
    CaseTok: token("CaseTok", "case", AbsKeyword),
    ElseTok: token("ElseTok", "else", AbsKeyword),
    NewTok: token("NewTok", "new", AbsKeyword),
    VarTok: token("VarTok", "var", AbsKeyword),
    CatchTok: token("CatchTok", "catch", AbsKeyword),
    FinallyTok: token("FinallyTok", "finally", AbsKeyword),
    ReturnTok: token("ReturnTok", "return", AbsKeyword),
    VoidTok: token("VoidTok", "void", AbsKeyword),
    ContinueTok: token("ContinueTok", "continue", AbsKeyword),
    ForTok: token("ForTok", "for", AbsKeyword),
    SwitchTok: token("SwitchTok", "switch", AbsKeyword),
    WhileTok: token("WhileTok", "while", AbsKeyword),
    DebuggerTok: token("DebuggerTok", "debugger", AbsKeyword),
    FunctionTok: token("FunctionTok", "function", AbsKeyword),
    ThisTok: token("ThisTok", "this", AbsKeyword),
    WithTok: token("WithTok", "with", AbsKeyword),
    DefaultTok: token("DefaultTok", "default", AbsKeyword),
    IfTok: token("IfTok", "if", AbsKeyword),
    ThrowTok: token("ThrowTok", "throw", AbsKeyword),
    DeleteTok: token("DeleteTok", "delete", AbsKeyword),
    InTok: token("InTok", "in", AbsKeyword),
    TryTok: token("TryTok", "try", AbsKeyword),
    NullTok: token("NullTok", "null", AbsLiteral),
    TrueTok: token("TrueTok", "true", AbsBooleanLiteral),
    FalseTok: token("FalseTok", "false", AbsBooleanLiteral),
    NumericLiteral: createToken({
      name: "NumericLiteral",
      categories: AbsLiteral,
    }),
    StringLiteral: createToken({
      name: "StringLiteral",
      categories: AbsLiteral,
    }),
    RegularExpressionLiteral: createToken({
      name: "RegularExpressionLiteral",
      categories: AbsLiteral,
    }),
    LCurly: token("LCurly", "{"),
    RCurly: token("RCurly", "}"),
    LParen: token("LParen", "("),
    RParen: token("RParen", ")"),
    LBracket: token("LBracket", "["),
    RBracket: token("RBracket", "]"),
    Dot: token("Dot", "."),
    Semicolon: token("Semicolon", ";"),
    Comma: token("Comma", ","),
    PlusPlus: token("PlusPlus", "++"),
    MinusMinus: token("MinusMinus", "--"),
    Ampersand: token("Ampersand", "&"),
    VerticalBar: token("VerticalBar", "|"),
    Circumflex: token("Circumflex", "^"),
    Exclamation: token("Exclamation", "!"),
    Tilde: token("Tilde", "~"),
    AmpersandAmpersand: token("AmpersandAmpersand", "&&"),
    VerticalBarVerticalBar: token("VerticalBarVerticalBar", "||"),
    Question: token("Question", "?"),
    Colon: token("Colon", ":"),
    Asterisk: token("Asterisk", "*", AbsMultiplicativeOperator),
    Slash: token("Slash", "/", AbsMultiplicativeOperator),
    Percent: token("Percent", "%", AbsMultiplicativeOperator),
    Plus: token("Plus", "+", AbsAdditiveOperator),
    Minus: token("Minus", "-", AbsAdditiveOperator),
    LessLess: token("LessLess", "<<", AbsShiftOperator),
    MoreMore: token("MoreMore", ">>", AbsShiftOperator),
    MoreMoreMore: token("MoreMoreMore", ">>>", AbsShiftOperator),
    Less: token("Less", "<", AbsRelationalOperator),
    Greater: token("Greater", ">", AbsRelationalOperator),
    LessEq: token("LessEq", "<=", AbsRelationalOperator),
    GreaterEq: token("GreaterEq", ">=", AbsRelationalOperator),
    EqEq: token("EqEq", "==", AbsEqualityOperator),
    NotEq: token("NotEq", "!=", AbsEqualityOperator),
    EqEqEq: token("EqEqEq", "===", AbsEqualityOperator),
    NotEqEq: token("NotEqEq", "!==", AbsEqualityOperator),
    Eq: token("Eq", "=", AbsAssignmentOperator),
    PlusEq: token("PlusEq", "+=", AbsAssignmentOperator),
    MinusEq: token("MinusEq", "-=", AbsAssignmentOperator),
    AsteriskEq: token("AsteriskEq", "*=", AbsAssignmentOperator),
    PercentEq: token("PercentEq", "%=", AbsAssignmentOperator),
    LessLessEq: token("LessLessEq", "<<=", AbsAssignmentOperator),
    MoreMoreEq: token("MoreMoreEq", ">>=", AbsAssignmentOperator),
    MoreMoreMoreEq: token("MoreMoreMoreEq", ">>>=", AbsAssignmentOperator),
    AmpersandEq: token("AmpersandEq", "&=", AbsAssignmentOperator),
    VerticalBarEq: token("VerticalBarEq", "|=", AbsAssignmentOperator),
    CircumflexEq: token("CircumflexEq", "^=", AbsAssignmentOperator),
    SlashEq: token("SlashEq", "/=", AbsAssignmentOperator),
  };
}
