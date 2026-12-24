import {
  countingVisitor,
  type RuleChildren,
  type VisitorParser,
} from "../visitor.ts";

export function defineVisitor(parser: VisitorParser) {
  return class Ecma5Visitor extends countingVisitor(parser) {
    PrimaryExpression(ctx: RuleChildren) {
      this.count++;
      const child =
        ctx.ArrayLiteral ?? ctx.ObjectLiteral ?? ctx.ParenthesisExpression;
      if (child) this.visit(child);
    }

    ParenthesisExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
    }

    ArrayLiteral(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.ElementList);
      this.visitAll(ctx.Elision);
    }

    ElementList(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.AssignmentExpression);
      this.visitAll(ctx.Elision);
    }

    Elision() {
      this.count++;
    }

    ObjectLiteral(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.PropertyAssignment);
    }

    PropertyAssignment(ctx: RuleChildren) {
      this.count++;
      this.visit(
        ctx.RegularPropertyAssignment ??
          ctx.GetPropertyAssignment ??
          ctx.SetPropertyAssignment,
      );
    }

    RegularPropertyAssignment(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.PropertyName);
      this.visit(ctx.AssignmentExpression);
    }

    GetPropertyAssignment(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.PropertyName);
      this.visit(ctx.SourceElements);
    }

    SetPropertyAssignment(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.PropertyName);
      this.visit(ctx.SourceElements);
    }

    PropertyName() {
      this.count++;
    }

    MemberCallNewExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.PrimaryExpression ?? ctx.FunctionExpression);
      this.visitAll(ctx.BoxMemberExpression);
      this.visitAll(ctx.DotMemberExpression);
      this.visitAll(ctx.Arguments);
    }

    BoxMemberExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
    }

    DotMemberExpression() {
      this.count++;
    }

    Arguments(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.AssignmentExpression);
    }

    PostfixExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.MemberCallNewExpression);
    }

    UnaryExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.PostfixExpression ?? ctx.UnaryExpression);
    }

    BinaryExpression(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.UnaryExpression);
    }

    BinaryExpressionNoIn(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.UnaryExpression);
    }

    AssignmentExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.BinaryExpression);
      this.visitAll(ctx.AssignmentExpression);
    }

    AssignmentExpressionNoIn(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.BinaryExpressionNoIn);
      if (ctx.AssignmentExpression) this.visit(ctx.AssignmentExpression);
      if (ctx.AssignmentExpressionNoIn)
        this.visit(ctx.AssignmentExpressionNoIn);
    }

    Expression(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.AssignmentExpression);
    }

    ExpressionNoIn(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.AssignmentExpressionNoIn);
    }

    Statement(ctx: RuleChildren) {
      this.count++;
      this.visit(
        ctx.Block ??
          ctx.VariableStatement ??
          ctx.EmptyStatement ??
          ctx.LabelledStatement ??
          ctx.ExpressionStatement ??
          ctx.IfStatement ??
          ctx.IterationStatement ??
          ctx.ContinueStatement ??
          ctx.BreakStatement ??
          ctx.ReturnStatement ??
          ctx.WithStatement ??
          ctx.SwitchStatement ??
          ctx.ThrowStatement ??
          ctx.TryStatement ??
          ctx.DebuggerStatement,
      );
    }

    Block(ctx: RuleChildren) {
      this.count++;
      if (ctx.StatementList) this.visit(ctx.StatementList);
    }

    StatementList(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.Statement);
    }

    VariableStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.VariableDeclarationList);
    }

    VariableDeclarationList(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.VariableDeclaration);
    }

    VariableDeclarationListNoIn(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.VariableDeclarationNoIn);
    }

    VariableDeclaration(ctx: RuleChildren) {
      this.count++;
      if (ctx.Initialiser) this.visit(ctx.Initialiser);
    }

    VariableDeclarationNoIn(ctx: RuleChildren) {
      this.count++;
      if (ctx.InitialiserNoIn) this.visit(ctx.InitialiserNoIn);
    }

    Initialiser(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.AssignmentExpression);
    }

    InitialiserNoIn(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.AssignmentExpressionNoIn);
    }

    EmptyStatement() {
      this.count++;
    }

    ExpressionStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
    }

    IfStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
      this.visitAll(ctx.Statement);
    }

    IterationStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.DoIteration ?? ctx.WhileIteration ?? ctx.ForIteration);
    }

    DoIteration(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Statement);
      this.visit(ctx.Expression);
    }

    WhileIteration(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
      this.visit(ctx.Statement);
    }

    ForIteration(ctx: RuleChildren) {
      this.count++;
      const init = ctx.VariableDeclarationListNoIn ?? ctx.ExpressionNoIn;
      if (init) this.visit(init);
      this.visit(ctx.ForHeaderParts);
      this.visit(ctx.Statement);
    }

    ForHeaderParts(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.Expression);
    }

    ContinueStatement() {
      this.count++;
    }

    BreakStatement() {
      this.count++;
    }

    ReturnStatement(ctx: RuleChildren) {
      this.count++;
      if (ctx.Expression) this.visit(ctx.Expression);
    }

    WithStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
      this.visit(ctx.Statement);
    }

    SwitchStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
      this.visit(ctx.CaseBlock);
    }

    CaseBlock(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.CaseClauses);
      if (ctx.DefaultClause) this.visit(ctx.DefaultClause);
    }

    CaseClauses(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.CaseClause);
    }

    CaseClause(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
      if (ctx.StatementList) this.visit(ctx.StatementList);
    }

    DefaultClause(ctx: RuleChildren) {
      this.count++;
      if (ctx.StatementList) this.visit(ctx.StatementList);
    }

    LabelledStatement(ctx: RuleChildren) {
      this.count++;
      if (ctx.Statement) this.visit(ctx.Statement);
    }

    ThrowStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Expression);
    }

    TryStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Block);
      if (ctx.Catch) this.visit(ctx.Catch);
      if (ctx.Finally) this.visit(ctx.Finally);
    }

    Catch(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Block);
    }

    Finally(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.Block);
    }

    DebuggerStatement() {
      this.count++;
    }

    FunctionDeclaration(ctx: RuleChildren) {
      this.count++;
      if (ctx.FormalParameterList) this.visit(ctx.FormalParameterList);
      this.visit(ctx.SourceElements);
    }

    FunctionExpression(ctx: RuleChildren) {
      this.count++;
      if (ctx.FormalParameterList) this.visit(ctx.FormalParameterList);
      this.visit(ctx.SourceElements);
    }

    FormalParameterList() {
      this.count++;
    }

    Program(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.SourceElements);
    }

    SourceElements(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.FunctionDeclaration);
      this.visitAll(ctx.Statement);
    }
  };
}
