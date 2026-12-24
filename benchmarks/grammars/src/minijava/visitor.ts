import {
  countingVisitor,
  type RuleChildren,
  type VisitorParser,
} from "../visitor.ts";

export function defineVisitor(parser: VisitorParser) {
  return class MiniJavaVisitor extends countingVisitor(parser) {
    compilationUnit(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.classDeclaration);
    }

    classDeclaration(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.member);
    }

    member(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.typedName);
      this.visit(ctx.methodDeclarationRest ?? ctx.initializer);
    }

    methodDeclarationRest(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.typedName);
      this.visit(ctx.block);
    }

    typedName() {
      this.count++;
    }

    block(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.statement);
    }

    statement(ctx: RuleChildren) {
      this.count++;
      this.visit(
        ctx.block ??
          ctx.ifStatement ??
          ctx.whileStatement ??
          ctx.returnStatement ??
          ctx.declarationOrExpressionStatement,
      );
    }

    ifStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.parenthesized);
      this.visitAll(ctx.statement);
    }

    whileStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.parenthesized);
      this.visit(ctx.statement);
    }

    returnStatement(ctx: RuleChildren) {
      this.count++;
      if (ctx.expression) this.visit(ctx.expression);
    }

    declarationOrExpressionStatement(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.typedName ?? ctx.expression);
      this.visit(ctx.initializer);
    }

    initializer(ctx: RuleChildren) {
      this.count++;
      if (ctx.expression) this.visit(ctx.expression);
    }

    parenthesized(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.expression);
    }

    expression(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.unaryExpression);
    }

    unaryExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.postfixExpression);
    }

    postfixExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.primaryExpression);
      this.visitAll(ctx.argumentsList);
      this.visitAll(ctx.index);
    }

    primaryExpression(ctx: RuleChildren) {
      this.count++;
      const child = ctx.parenthesized ?? ctx.newExpression;
      if (child) this.visit(child);
    }

    newExpression(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.index ?? ctx.argumentsList);
    }

    argumentsList(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.expression);
    }

    index(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.expression);
    }
  };
}
