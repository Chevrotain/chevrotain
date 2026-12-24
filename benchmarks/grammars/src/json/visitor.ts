import {
  countingVisitor,
  type RuleChildren,
  type VisitorParser,
} from "../visitor.ts";

export function defineVisitor(parser: VisitorParser) {
  return class JsonVisitor extends countingVisitor(parser) {
    json(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.object ?? ctx.array);
    }

    object(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.objectItem);
    }

    objectItem(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.value);
    }

    array(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.value);
    }

    value(ctx: RuleChildren) {
      this.count++;
      const child = ctx.object ?? ctx.array;
      if (child) this.visit(child);
    }
  };
}
