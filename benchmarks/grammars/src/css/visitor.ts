import {
  countingVisitor,
  type RuleChildren,
  type VisitorParser,
} from "../visitor.ts";

export function defineVisitor(parser: VisitorParser) {
  return class CssVisitor extends countingVisitor(parser) {
    stylesheet(ctx: RuleChildren) {
      this.count++;
      if (ctx.charsetHeader) this.visit(ctx.charsetHeader);
      this.visitAll(ctx.cdcCdo);
      this.visitAll(ctx.cssImport);
      this.visitAll(ctx.contents);
    }

    charsetHeader() {
      this.count++;
    }

    contents(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.ruleset ?? ctx.media ?? ctx.page);
      this.visit(ctx.cdcCdo);
    }

    cdcCdo() {
      this.count++;
    }

    cssImport(ctx: RuleChildren) {
      this.count++;
      if (ctx.media_list) this.visit(ctx.media_list);
    }

    media(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.media_list);
      this.visit(ctx.ruleset);
    }

    media_list(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.medium);
    }

    medium() {
      this.count++;
    }

    page(ctx: RuleChildren) {
      this.count++;
      if (ctx.pseudo_page) this.visit(ctx.pseudo_page);
      this.visit(ctx.declarationsGroup);
    }

    declarationsGroup(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.declaration);
    }

    pseudo_page() {
      this.count++;
    }

    operator() {
      this.count++;
    }

    combinator() {
      this.count++;
    }

    unary_operator() {
      this.count++;
    }

    property() {
      this.count++;
    }

    ruleset(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.selector);
      this.visit(ctx.declarationsGroup);
    }

    selector(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.simple_selector);
      if (ctx.combinator) this.visit(ctx.combinator);
      if (ctx.selector) this.visit(ctx.selector);
    }

    simple_selector(ctx: RuleChildren) {
      this.count++;
      if (ctx.element_name) this.visit(ctx.element_name);
      this.visitAll(ctx.simple_selector_suffix);
    }

    simple_selector_suffix(ctx: RuleChildren) {
      this.count++;
      const child = ctx.class ?? ctx.attrib ?? ctx.pseudo;
      if (child) this.visit(child);
    }

    class() {
      this.count++;
    }

    element_name() {
      this.count++;
    }

    attrib() {
      this.count++;
    }

    pseudo() {
      this.count++;
    }

    declaration(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.property);
      this.visit(ctx.expr);
      if (ctx.prio) this.visit(ctx.prio);
    }

    prio() {
      this.count++;
    }

    expr(ctx: RuleChildren) {
      this.count++;
      this.visitAll(ctx.term);
      this.visitAll(ctx.operator);
    }

    term(ctx: RuleChildren) {
      this.count++;
      if (ctx.unary_operator) this.visit(ctx.unary_operator);
      const child = ctx.hexcolor ?? ctx.cssFunction;
      if (child) this.visit(child);
    }

    cssFunction(ctx: RuleChildren) {
      this.count++;
      this.visit(ctx.expr);
    }

    hexcolor() {
      this.count++;
    }
  };
}
